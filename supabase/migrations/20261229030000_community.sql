-- Joining the community is a choice: without a row here nobody can find or contact the person.
create table public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null,
  bio text not null default '' check (char_length(bio) <= 200),
  avatar text not null default '🚉' check (char_length(avatar) between 1 and 8),
  created_at timestamptz not null default now()
);
create table public.moderators (user_id uuid primary key references auth.users (id) on delete cascade);

create table public.blocks (
  blocker_id uuid not null references public.members (user_id) on delete cascade,
  blocked_id uuid not null references public.members (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked on public.blocks (blocked_id);

create table public.friendships (
  requester_id uuid not null references public.members (user_id) on delete cascade,
  addressee_id uuid not null references public.members (user_id) on delete cascade,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);
create unique index friendships_one_per_pair on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee on public.friendships (addressee_id);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.members (user_id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  visibility text not null default 'friends' check (visibility in ('friends', 'everyone')),
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);
create index posts_recent on public.posts (created_at desc);
create index posts_author on public.posts (author_id, created_at desc);
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.members (user_id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);
create index comments_post on public.comments (post_id, created_at);
create index comments_author on public.comments (author_id, created_at desc);
create table public.reactions (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.members (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.members (user_id) on delete cascade,
  recipient_id uuid not null references public.members (user_id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index messages_pair on public.messages (least(sender_id, recipient_id), greatest(sender_id, recipient_id), created_at desc);
create index messages_sender on public.messages (sender_id, created_at desc);
create index messages_unread on public.messages (recipient_id) where read_at is null;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  actor_id uuid references public.members (user_id) on delete cascade,
  kind text not null check (kind in ('friend_request', 'friend_accepted', 'comment', 'reaction', 'duel_invite', 'duel_result')),
  target_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user on public.notifications (user_id, created_at desc);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.members (user_id) on delete cascade,
  target_kind text not null check (target_kind in ('post', 'comment', 'message', 'member')),
  target_id uuid not null,
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (reporter_id, target_kind, target_id)
);

create table public.duels (
  id uuid primary key default gen_random_uuid(),
  challenger_id uuid not null references public.members (user_id) on delete cascade,
  opponent_id uuid not null references public.members (user_id) on delete cascade,
  language_code text not null references public.languages (code),
  /** Questions with their answers; only the server reads this column. */
  questions jsonb not null,
  challenger_score smallint,
  opponent_score smallint,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  check (challenger_id <> opponent_id)
);
create index duels_challenger on public.duels (challenger_id, created_at desc);
create index duels_opponent on public.duels (opponent_id, created_at desc);

-- ---------- Policy helpers ----------
create function private.blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;
create function private.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.friendships where accepted_at is not null
    and ((requester_id = a and addressee_id = b) or (requester_id = b and addressee_id = a)))
    and not private.blocked_between(a, b);
$$;
create function private.is_moderator() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.moderators where user_id = (select auth.uid()));
$$;
grant execute on function private.blocked_between(uuid, uuid), private.are_friends(uuid, uuid), private.is_moderator() to authenticated;

-- ---------- Access ----------
do $$ declare t text; begin
  foreach t in array array['members','moderators','blocks','friendships','posts','comments','reactions','messages','notifications','reports','duels']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

grant select, delete on public.members to authenticated;
grant insert (user_id, handle, bio, avatar), update (handle, bio, avatar) on public.members to authenticated;
-- Members see each other only after joining themselves.
create function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where user_id = (select auth.uid()));
$$;
grant execute on function private.is_member() to authenticated;
create policy members_read on public.members for select to authenticated
  using (user_id = (select auth.uid()) or ((select private.is_member()) and not private.blocked_between((select auth.uid()), user_id)));
create policy members_insert_own on public.members for insert to authenticated with check (user_id = (select auth.uid()));
create policy members_update_own on public.members for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy members_delete_own on public.members for delete to authenticated using (user_id = (select auth.uid()));

grant select on public.moderators to authenticated;
create policy moderators_read_own on public.moderators for select to authenticated using (user_id = (select auth.uid()));

grant select, insert (blocker_id, blocked_id), delete on public.blocks to authenticated;
create policy blocks_read_own on public.blocks for select to authenticated using (blocker_id = (select auth.uid()));
create policy blocks_insert_own on public.blocks for insert to authenticated with check (blocker_id = (select auth.uid()));
create policy blocks_delete_own on public.blocks for delete to authenticated using (blocker_id = (select auth.uid()));

grant select, insert (requester_id, addressee_id), update (accepted_at), delete on public.friendships to authenticated;
create policy friendships_read_own on public.friendships for select to authenticated using ((select auth.uid()) in (requester_id, addressee_id));
create policy friendships_request on public.friendships for insert to authenticated
  with check (requester_id = (select auth.uid()) and not private.blocked_between(requester_id, addressee_id));
create policy friendships_accept on public.friendships for update to authenticated
  using (addressee_id = (select auth.uid()) and accepted_at is null and not private.blocked_between(requester_id, addressee_id))
  with check (addressee_id = (select auth.uid()));
create policy friendships_end on public.friendships for delete to authenticated using ((select auth.uid()) in (requester_id, addressee_id));

grant select, insert (author_id, body, visibility), delete on public.posts to authenticated;
create policy posts_read on public.posts for select to authenticated using (
  author_id = (select auth.uid())
  or (select private.is_moderator())
  or (hidden_at is null and (select private.is_member()) and (
    (visibility = 'everyone' and not private.blocked_between((select auth.uid()), author_id))
    or private.are_friends((select auth.uid()), author_id))));
create policy posts_insert_own on public.posts for insert to authenticated with check (author_id = (select auth.uid()));
create policy posts_delete_own on public.posts for delete to authenticated using (author_id = (select auth.uid()));

grant select, insert (post_id, author_id, body), delete on public.comments to authenticated;
create policy comments_read on public.comments for select to authenticated using (
  (author_id = (select auth.uid()) or (select private.is_moderator())
    or (hidden_at is null and not private.blocked_between((select auth.uid()), author_id)))
  and exists (select 1 from public.posts p where p.id = post_id));
create policy comments_insert_own on public.comments for insert to authenticated
  with check (author_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = post_id));
create policy comments_delete_own on public.comments for delete to authenticated using (author_id = (select auth.uid()));

grant select, insert (post_id, user_id), delete on public.reactions to authenticated;
create policy reactions_read on public.reactions for select to authenticated using (exists (select 1 from public.posts p where p.id = post_id));
create policy reactions_insert_own on public.reactions for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = post_id));
create policy reactions_delete_own on public.reactions for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert (sender_id, recipient_id, body), update (read_at) on public.messages to authenticated;
create policy messages_read_own on public.messages for select to authenticated using ((select auth.uid()) in (sender_id, recipient_id));
create policy messages_send on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and private.are_friends(sender_id, recipient_id));
create policy messages_mark_read on public.messages for update to authenticated
  using (recipient_id = (select auth.uid())) with check (recipient_id = (select auth.uid()));

grant select, update (read_at), delete on public.notifications to authenticated;
create policy notifications_read_own on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy notifications_update_own on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notifications_delete_own on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert (reporter_id, target_kind, target_id, reason) on public.reports to authenticated;
create policy reports_read on public.reports for select to authenticated using (reporter_id = (select auth.uid()) or (select private.is_moderator()));
create policy reports_insert_own on public.reports for insert to authenticated with check (reporter_id = (select auth.uid()));

grant select (id, challenger_id, opponent_id, language_code, challenger_score, opponent_score, created_at, finished_at) on public.duels to authenticated;
create policy duels_read_own on public.duels for select to authenticated using ((select auth.uid()) in (challenger_id, opponent_id));

-- ---------- Triggers ----------
create function private.copy_display_name() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select p.display_name into new.display_name from public.profiles p where p.id = new.user_id;
  return new;
end;
$$;
create trigger members_copy_name before insert on public.members for each row execute function private.copy_display_name();
create function private.push_display_name() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.members set display_name = new.display_name where user_id = new.id;
  return null;
end;
$$;
create trigger profiles_push_name after update of display_name on public.profiles for each row execute function private.push_display_name();

create function private.end_friendship_on_block() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.friendships where (requester_id = new.blocker_id and addressee_id = new.blocked_id)
    or (requester_id = new.blocked_id and addressee_id = new.blocker_id);
  delete from public.notifications where user_id = new.blocker_id and actor_id = new.blocked_id;
  return null;
end;
$$;
create trigger blocks_end_friendship after insert on public.blocks for each row execute function private.end_friendship_on_block();

create function private.notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  person uuid; actor uuid; what text; target uuid;
begin
  if tg_table_name = 'friendships' then
    if tg_op = 'INSERT' then
      person := new.addressee_id; actor := new.requester_id; what := 'friend_request';
    elsif old.accepted_at is null and new.accepted_at is not null then
      person := new.requester_id; actor := new.addressee_id; what := 'friend_accepted';
    end if;
  elsif tg_table_name = 'comments' then
    select author_id into person from public.posts where id = new.post_id;
    actor := new.author_id; what := 'comment'; target := new.post_id;
  elsif tg_table_name = 'reactions' then
    select author_id into person from public.posts where id = new.post_id;
    actor := new.user_id; what := 'reaction'; target := new.post_id;
  end if;
  if person is null or person = actor or private.blocked_between(person, actor) then return null; end if;
  -- Taking a reaction back and giving it again must not notify again.
  if exists (select 1 from public.notifications n where n.user_id = person and n.actor_id = actor and n.kind = what
    and n.target_id is not distinct from target and n.read_at is null) then return null; end if;
  insert into public.notifications (user_id, actor_id, kind, target_id) values (person, actor, what, target);
  return null;
end;
$$;
create trigger friendships_notify after insert or update on public.friendships for each row execute function private.notify();
create trigger comments_notify after insert on public.comments for each row execute function private.notify();
create trigger reactions_notify after insert on public.reactions for each row execute function private.notify();

create trigger limit_friendships before insert on public.friendships for each row execute function private.limit_rate('requester_id', 'created_at', '30', '1 day');
create trigger limit_posts before insert on public.posts for each row execute function private.limit_rate('author_id', 'created_at', '20', '1 hour');
create trigger limit_comments before insert on public.comments for each row execute function private.limit_rate('author_id', 'created_at', '60', '1 hour');
create trigger limit_messages before insert on public.messages for each row execute function private.limit_rate('sender_id', 'created_at', '120', '1 hour');
create trigger limit_reports before insert on public.reports for each row execute function private.limit_rate('reporter_id', 'created_at', '30', '1 day');
