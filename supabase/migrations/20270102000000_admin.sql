-- The admin area. Everything here is written by the server (service_role) after it has checked who is asking.
-- People can only see their own row in `admins`, announcements, and which announcements they have closed.

-- ---------- Roles ----------
-- Given only by `npm run db:admin` on the server computer, never through the website.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function private.is_moderator() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.moderators where user_id = (select auth.uid()))
      or exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- ---------- Who did what ----------
-- No foreign keys: a line must survive the account it is about, and the one who wrote it.
create table public.admin_log (
  id bigint generated always as identity primary key,
  actor_id uuid not null,
  actor_name text not null check (char_length(actor_name) <= 120),
  action text not null check (action ~ '^[a-z_]{1,40}$'),
  target_id text not null default '' check (char_length(target_id) <= 80),
  detail text not null default '' check (char_length(detail) <= 300),
  failed boolean not null default false,
  created_at timestamptz not null default now()
);
create function private.refuse_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'the admin log is append-only' using errcode = '42501';
end;
$$;
create trigger admin_log_append_only before update or delete on public.admin_log
  for each row execute function private.refuse_change();
create trigger admin_log_no_truncate before truncate on public.admin_log
  for each statement execute function private.refuse_change();

-- ---------- Hidden and hand-edited content ----------
-- `edited_at` means changed on the website: scripts/seed.mjs leaves such rows alone. `words_edited_at` means
-- words were added there: the seed then only adds to the deck's list and never removes from it.
alter table public.decks add column hidden_at timestamptz, add column edited_at timestamptz, add column words_edited_at timestamptz;
alter table public.words add column hidden_at timestamptz, add column edited_at timestamptz;
alter table public.exams add column hidden_at timestamptz;
alter table public.exam_passages add column edited_at timestamptz;
alter table public.exam_questions add column edited_at timestamptz;

drop policy decks_read on public.decks;
create policy decks_read on public.decks for select to authenticated
  using ((owner_id is null and hidden_at is null) or owner_id = (select auth.uid()));

-- Someone already learning a word keeps it, so hiding never breaks their review.
drop policy words_read on public.words;
create policy words_read on public.words for select to authenticated using (
  (owner_id is null and hidden_at is null)
  or owner_id = (select auth.uid())
  or (owner_id is null and exists (select 1 from public.review_cards c where c.word_id = words.id and c.user_id = (select auth.uid()))));

-- Someone who has started a paper keeps access to it and to their result.
drop policy exams_read on public.exams;
create policy exams_read on public.exams for select to authenticated using (
  hidden_at is null
  or exists (select 1 from public.exam_attempts a where a.exam_id = exams.id and a.user_id = (select auth.uid())));
drop policy exam_passages_read on public.exam_passages;
create policy exam_passages_read on public.exam_passages for select to authenticated
  using (exam_id in (select e.id from public.exams e));
drop policy exam_questions_read on public.exam_questions;
create policy exam_questions_read on public.exam_questions for select to authenticated
  using (exam_id in (select e.id from public.exams e));

-- ---------- Announcements ----------
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  body text not null check (char_length(btrim(body)) between 1 and 600),
  created_at timestamptz not null default now(),
  withdrawn_at timestamptz
);
create table public.announcement_reads (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  announcement_id uuid not null references public.announcements (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, announcement_id)
);

-- ---------- Backups ----------
-- The website cannot see the backup folder, so the backup command leaves a note here.
create table public.backup_log (
  id bigint generated always as identity primary key,
  bytes bigint not null,
  created_at timestamptz not null default now()
);

-- ---------- Access ----------
do $$ declare t text; begin
  foreach t in array array['admins', 'admin_log', 'announcements', 'announcement_reads', 'backup_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
-- The website itself cannot make anyone an admin, or change the log.
revoke insert, update, delete, truncate on public.admins from service_role;
revoke update, delete, truncate on public.admin_log from service_role;

grant select on public.admins to authenticated;
create policy admins_read_own on public.admins for select to authenticated using (user_id = (select auth.uid()));
grant select on public.announcements to authenticated;
create policy announcements_read on public.announcements for select to authenticated using (withdrawn_at is null);
grant select, insert (announcement_id) on public.announcement_reads to authenticated;
create policy announcement_reads_read_own on public.announcement_reads for select to authenticated using (user_id = (select auth.uid()));
create policy announcement_reads_insert_own on public.announcement_reads for insert to authenticated with check (user_id = (select auth.uid()));

-- ---------- Numbers and lists, for the server only ----------
create function public.admin_overview(day date, days int) returns jsonb
language sql stable security definer set search_path = '' as $$
  with
    -- Any day someone answered something or finished a session.
    active as (
      select user_id, local_day from public.attempts where local_day > day - days and local_day <= day
      union
      select user_id, local_day from public.study_sessions where finished_at is not null and local_day > day - days and local_day <= day),
    people as (
      select u.id, u.email_confirmed_at, u.created_at, (u.created_at at time zone 'Asia/Ho_Chi_Minh')::date as joined from auth.users u)
  select jsonb_build_object(
    'people', (select count(*) from people),
    'unconfirmed', (select count(*) from people where email_confirmed_at is null),
    'newWeek', (select count(*) from people where joined > day - 7),
    'learnersToday', (select count(distinct user_id) from active where local_day = day),
    'learnersWeek', (select count(distinct user_id) from active where local_day > day - 7),
    'sessionsToday', (select count(*) from public.study_sessions where finished_at is not null and local_day = day),
    'sessionsWeek', (select count(*) from public.study_sessions where finished_at is not null and local_day > day - 7 and local_day <= day),
    'openReports', (select count(*) from public.reports where resolved_at is null),
    'daily', (select jsonb_agg(jsonb_build_object(
        'day', d::date,
        'learners', (select count(*) from active where local_day = d::date),
        'joined', (select count(*) from people where joined = d::date)) order by d)
      from generate_series(day - days + 1, day, interval '1 day') d));
$$;

/** One page of people. `state`: all, unconfirmed or banned. `only` narrows it to one person. */
create function public.admin_people(search text, state text, only_id uuid, page_size int, skip int)
returns table (id uuid, email text, display_name text, handle text, created_at timestamptz, confirmed boolean,
  banned boolean, last_day date, levels jsonb, role text, total bigint)
language sql stable security definer set search_path = '' as $$
  with found as (
    select u.id, u.email::text as email, p.display_name, m.handle, u.created_at,
      u.email_confirmed_at is not null as confirmed, coalesce(u.banned_until > now(), false) as banned
    from auth.users u
    join public.profiles p on p.id = u.id
    left join public.members m on m.user_id = u.id
    where (only_id is null or u.id = only_id)
      and (search = '' or strpos(lower(normalize(p.display_name, nfc)), lower(search)) > 0
        or strpos(lower(u.email), lower(search)) > 0 or strpos(coalesce(m.handle, ''), lower(search)) > 0)
      and case state when 'unconfirmed' then u.email_confirmed_at is null when 'banned' then u.banned_until > now() else true end)
  select f.id, f.email, f.display_name, f.handle, f.created_at, f.confirmed, f.banned,
    greatest((select max(a.local_day) from public.attempts a where a.user_id = f.id),
             (select max(s.local_day) from public.study_sessions s where s.user_id = f.id and s.finished_at is not null)),
    (select coalesce(jsonb_agg(jsonb_build_object('language', l.language_code, 'level', l.level) order by l.is_primary desc), '[]')
      from public.user_languages l where l.user_id = f.id),
    case when exists (select 1 from public.admins a where a.user_id = f.id) then 'admin'
         when exists (select 1 from public.moderators o where o.user_id = f.id) then 'moderator' else '' end,
    (select count(*) from found)
  from found f order by f.created_at desc, f.id limit page_size offset skip;
$$;

/** Signs someone out everywhere. A ban alone only stops new sign-ins. */
create function public.admin_end_sessions(person uuid) returns void
language sql security definer set search_path = '' as $$
  delete from auth.sessions where user_id = person;
$$;

create function public.admin_system() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'bytes', pg_catalog.pg_database_size(pg_catalog.current_database()),
    'migration', (select max(version) from supabase_migrations.schema_migrations),
    'startedAt', pg_catalog.pg_postmaster_start_time(),
    'lastMailAt', (select max(greatest(confirmation_sent_at, recovery_sent_at)) from auth.users),
    'lastBackup', (select jsonb_build_object('at', created_at, 'bytes', bytes) from public.backup_log order by id desc limit 1));
$$;

-- ---------- Changes that must happen together ----------
/** Adds words at the end of a shared deck. A visible word with the same meaning is reused. Returns how many were added. */
create function public.admin_add_words(deck uuid, items jsonb) returns int
language plpgsql set search_path = '' as $$
declare
  home public.decks;
  item jsonb;
  base text;
  sense int;
  known uuid;
  place int;
  added int := 0;
begin
  select * into home from public.decks where id = deck and owner_id is null for update;
  if home.id is null then raise exception 'no such deck' using errcode = 'P0002'; end if;
  select coalesce(max(position), 0) into place from public.deck_words where deck_id = deck;
  for item in select value from jsonb_array_elements(items) loop
    known := null;
    base := home.language_code || ':' || (item ->> 'term') || ':';
    select w.id into known from public.words w
      where w.owner_id is null and w.hidden_at is null and w.language_code = home.language_code
        and lower(w.term) = lower(item ->> 'term') and lower(w.meaning_vi) = lower(item ->> 'meaning_vi')
      order by w.key limit 1;
    if known is null then
      sense := 1;
      while exists (select 1 from public.words w where w.key = base || sense) loop sense := sense + 1; end loop;
      insert into public.words (key, language_code, term, reading, meaning_vi, example, example_reading, example_vi, emoji, level, edited_at)
      values (base || sense, home.language_code, item ->> 'term', item ->> 'reading', item ->> 'meaning_vi', item ->> 'example',
        item ->> 'example_reading', item ->> 'example_vi', item ->> 'emoji', home.level, now())
      returning id into known;
    end if;
    insert into public.deck_words (deck_id, word_id, position) values (deck, known, place + 1) on conflict do nothing;
    if found then
      place := place + 1;
      added := added + 1;
    end if;
  end loop;
  if added > 0 then update public.decks set words_edited_at = now() where id = deck; end if;
  return added;
end;
$$;

create function public.admin_save_question(question uuid, new_prompt text, new_choices jsonb, new_accepted jsonb, new_explanation text) returns boolean
language plpgsql set search_path = '' as $$
begin
  update public.exam_questions set prompt = new_prompt, choices = new_choices, edited_at = now() where id = question;
  if not found then return false; end if;
  insert into public.exam_answers (question_id, accepted, explanation) values (question, new_accepted, new_explanation)
    on conflict (question_id) do update set accepted = excluded.accepted, explanation = excluded.explanation;
  return true;
end;
$$;

-- New functions are closed to everyone by default privileges; the image also grants them to service_role.
revoke execute on function public.admin_overview(date, int), public.admin_people(text, text, uuid, int, int), public.admin_end_sessions(uuid),
  public.admin_system(), public.admin_add_words(uuid, jsonb), public.admin_save_question(uuid, text, jsonb, jsonb, text) from public, anon, authenticated;
grant execute on function public.admin_overview(date, int), public.admin_people(text, text, uuid, int, int), public.admin_end_sessions(uuid),
  public.admin_system(), public.admin_add_words(uuid, jsonb), public.admin_save_question(uuid, text, jsonb, jsonb, text) to service_role;
