-- Rule for every table below: people read their own rows (or shared content) and write only plain
-- content of their own. Levels, scores, points and schedules are written by the server (service_role).

-- Helpers for policies. This schema is not exposed by the API.
create schema private;
grant usage on schema private to authenticated;

-- ---------- Content ----------
create table public.decks (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  owner_id uuid references auth.users (id) on delete cascade,
  language_code text not null references public.languages (code),
  title text not null check (char_length(title) between 1 and 80),
  description text not null default '' check (char_length(description) <= 300),
  level text not null default '' check (char_length(level) <= 10),
  topic text not null default '' check (char_length(topic) <= 40),
  position int not null default 0,
  reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  constraint decks_shared_has_slug check ((owner_id is null) = (slug is not null))
);
create index decks_owner on public.decks (owner_id);

create table public.words (
  id uuid primary key default gen_random_uuid(),
  key text unique,
  owner_id uuid references auth.users (id) on delete cascade,
  language_code text not null references public.languages (code),
  term text not null check (char_length(term) between 1 and 80),
  reading text not null default '' check (char_length(reading) <= 120),
  meaning_vi text not null check (char_length(meaning_vi) between 1 and 160),
  example text not null default '' check (char_length(example) <= 300),
  example_reading text not null default '' check (char_length(example_reading) <= 400),
  example_vi text not null default '' check (char_length(example_vi) <= 300),
  emoji text not null default '' check (char_length(emoji) <= 8),
  level text not null default '' check (char_length(level) <= 10),
  reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  constraint words_shared_has_key check ((owner_id is null) = (key is not null))
);
create index words_owner on public.words (owner_id);

create table public.deck_words (
  deck_id uuid not null references public.decks (id) on delete cascade,
  word_id uuid not null references public.words (id) on delete cascade,
  position int not null default 0,
  primary key (deck_id, word_id)
);
create index deck_words_word on public.deck_words (word_id);

create table public.word_photos (
  word_id uuid primary key references public.words (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  mime text not null check (mime in ('image/webp', 'image/jpeg')),
  data bytea not null check (octet_length(data) between 1 and 100000),
  created_at timestamptz not null default now()
);
create index word_photos_user on public.word_photos (user_id);

create table public.object_labels (
  class_index smallint primary key,
  name_en text not null,
  name_zh text not null,
  pinyin text not null,
  name_vi text not null
);

-- ---------- A person's plan ----------
create table public.user_languages (
  user_id uuid not null references auth.users (id) on delete cascade,
  language_code text not null references public.languages (code),
  is_primary boolean not null,
  level text not null check (char_length(level) between 1 and 10),
  /** Percent of weekly sessions. */
  share smallint not null check (share between 0 and 100),
  created_at timestamptz not null default now(),
  primary key (user_id, language_code)
);
create unique index user_languages_one_primary on public.user_languages (user_id) where is_primary;

create table public.learning_goals (
  user_id uuid primary key references auth.users (id) on delete cascade,
  days_per_week smallint not null default 4 check (days_per_week between 1 and 7),
  minutes_per_day smallint not null default 10 check (minutes_per_day in (2, 10, 20)),
  habit text not null default '' check (char_length(habit) <= 80),
  updated_at timestamptz not null default now()
);

create table public.user_decks (
  user_id uuid not null references auth.users (id) on delete cascade,
  deck_id uuid not null references public.decks (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (user_id, deck_id)
);

create table public.placement_tests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  language_code text not null references public.languages (code),
  state jsonb not null,
  result_level text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index placement_tests_user on public.placement_tests (user_id, created_at desc);

-- ---------- Studying ----------
create table public.review_cards (
  user_id uuid not null references auth.users (id) on delete cascade,
  word_id uuid not null references public.words (id) on delete cascade,
  language_code text not null references public.languages (code),
  due timestamptz not null,
  state smallint not null check (state between 0 and 3),
  /** The full ts-fsrs card. */
  card jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, word_id)
);
create index review_cards_due on public.review_cards (user_id, language_code, due);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  language_code text not null references public.languages (code),
  minutes smallint not null check (minutes in (2, 10, 20)),
  plan jsonb not null,
  reason text not null default '',
  points int not null default 0 check (points >= 0),
  seconds int not null default 0 check (seconds >= 0),
  local_day date not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index study_sessions_user on public.study_sessions (user_id, local_day desc);

create table public.attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid references public.study_sessions (id) on delete cascade,
  item_index smallint,
  language_code text not null references public.languages (code),
  activity text not null check (char_length(activity) <= 30),
  skill text not null check (char_length(skill) <= 60),
  word_id uuid references public.words (id) on delete set null,
  correct boolean not null,
  rating smallint check (rating between 1 and 4),
  points smallint not null default 0 check (points between 0 and 100),
  response_ms int check (response_ms between 0 and 600000),
  local_day date not null,
  answered_at timestamptz not null default now(),
  -- The same answer sent twice counts once.
  unique (session_id, item_index)
);
create index attempts_user on public.attempts (user_id, answered_at desc);

create table public.mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  language_code text not null references public.languages (code),
  source text not null check (source in ('exam', 'dictation', 'writing', 'word')),
  /** One open entry per source item. */
  source_key text not null check (char_length(source_key) <= 120),
  prompt text not null check (char_length(prompt) <= 1000),
  given text not null default '' check (char_length(given) <= 1000),
  expected text not null check (char_length(expected) <= 1000),
  note text not null default '' check (char_length(note) <= 1000),
  times int not null default 1,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (user_id, source_key)
);

-- Private writing: free notes, writing practice and speaking scripts.
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('note', 'writing', 'script')),
  language_code text not null references public.languages (code),
  title text not null check (char_length(title) between 1 and 120),
  prompt text not null default '' check (char_length(prompt) <= 1000),
  body text not null default '' check (char_length(body) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index notes_user on public.notes (user_id, kind, updated_at desc);
create trigger notes_set_updated_at before update on public.notes for each row execute function public.set_updated_at();

-- ---------- Exams ----------
create table public.exams (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  kind text not null check (kind in ('toeic', 'ielts', 'hsk')),
  language_code text not null references public.languages (code),
  title text not null,
  description text not null default '',
  minutes smallint not null check (minutes between 1 and 240),
  reviewed boolean not null default false,
  position int not null default 0
);
create table public.exam_passages (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams (id) on delete cascade,
  key text not null,
  skill text not null check (skill in ('listening', 'reading')),
  title text not null default '',
  /** Read aloud by the browser when skill is listening, shown when it is reading. */
  body text not null,
  position int not null,
  unique (exam_id, key)
);
create table public.exam_questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams (id) on delete cascade,
  passage_id uuid references public.exam_passages (id) on delete cascade,
  key text not null,
  part text not null,
  skill text not null check (skill in ('listening', 'reading')),
  kind text not null check (kind in ('choice', 'text')),
  prompt text not null,
  choices jsonb not null default '[]',
  position int not null,
  unique (exam_id, key)
);
create table public.exam_answers (
  question_id uuid primary key references public.exam_questions (id) on delete cascade,
  accepted jsonb not null,
  explanation text not null default ''
);
create table public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  exam_id uuid not null references public.exams (id) on delete cascade,
  responses jsonb not null default '{}',
  result jsonb,
  started_at timestamptz not null default now(),
  submitted_at timestamptz
);
create index exam_attempts_user on public.exam_attempts (user_id, started_at desc);

-- ---------- Access ----------
do $$ declare t text; begin
  foreach t in array array['decks','words','deck_words','word_photos','object_labels','user_languages','learning_goals','user_decks',
    'placement_tests','review_cards','study_sessions','attempts','mistakes','notes','exams','exam_passages','exam_questions','exam_answers','exam_attempts']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  -- Readable only by their owner.
  foreach t in array array['word_photos','user_languages','learning_goals','user_decks','review_cards','study_sessions','attempts','mistakes','notes','exam_attempts']
  loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t || '_read_own', t);
  end loop;
  -- Shared content. exam_answers and placement_tests are deliberately absent: only the server reads them.
  foreach t in array array['object_labels','exams','exam_passages','exam_questions']
  loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated using (true)', t || '_read', t);
  end loop;
end $$;

grant select on public.decks, public.words, public.deck_words to authenticated;
create policy decks_read on public.decks for select to authenticated using (owner_id is null or owner_id = (select auth.uid()));
create policy words_read on public.words for select to authenticated using (owner_id is null or owner_id = (select auth.uid()));
create policy deck_words_read on public.deck_words for select to authenticated
  using (exists (select 1 from public.decks d where d.id = deck_id));

-- People manage their own decks, words, photos, chosen decks and notes directly.
grant insert (owner_id, language_code, title, description), update (title, description), delete on public.decks to authenticated;
create policy decks_insert_own on public.decks for insert to authenticated with check (owner_id = (select auth.uid()));
create policy decks_update_own on public.decks for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy decks_delete_own on public.decks for delete to authenticated using (owner_id = (select auth.uid()));

grant insert (owner_id, language_code, term, reading, meaning_vi, example, example_reading, example_vi, emoji),
  update (term, reading, meaning_vi, example, example_reading, example_vi, emoji), delete on public.words to authenticated;
create policy words_insert_own on public.words for insert to authenticated with check (owner_id = (select auth.uid()));
create policy words_update_own on public.words for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy words_delete_own on public.words for delete to authenticated using (owner_id = (select auth.uid()));

grant insert, delete on public.deck_words to authenticated;
create policy deck_words_insert_own on public.deck_words for insert to authenticated with check (
  exists (select 1 from public.decks d where d.id = deck_id and d.owner_id = (select auth.uid()))
  and exists (select 1 from public.words w where w.id = word_id));
create policy deck_words_delete_own on public.deck_words for delete to authenticated using (
  exists (select 1 from public.decks d where d.id = deck_id and d.owner_id = (select auth.uid())));

grant insert (word_id, user_id, mime, data), delete on public.word_photos to authenticated;
create policy word_photos_insert_own on public.word_photos for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select 1 from public.words w where w.id = word_id and w.owner_id = (select auth.uid())));
create policy word_photos_delete_own on public.word_photos for delete to authenticated using (user_id = (select auth.uid()));

grant insert (user_id, deck_id), delete on public.user_decks to authenticated;
create policy user_decks_insert_own on public.user_decks for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select 1 from public.decks d where d.id = deck_id));
create policy user_decks_delete_own on public.user_decks for delete to authenticated using (user_id = (select auth.uid()));

grant insert (user_id, kind, language_code, title, prompt, body), update (title, prompt, body), delete on public.notes to authenticated;
create policy notes_insert_own on public.notes for insert to authenticated with check (user_id = (select auth.uid()));
create policy notes_update_own on public.notes for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notes_delete_own on public.notes for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- Limits ----------
-- Counts the caller's recent rows. Arguments: owner column, time column, maximum, interval.
create function private.limit_rate() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  owner uuid := (to_jsonb(new) ->> tg_argv[0])::uuid;
  recent int;
begin
  if owner is null then return new; end if;
  execute format('select count(*) from %I.%I where %I = $1 and %I > now() - $2::interval', tg_table_schema, tg_table_name, tg_argv[0], tg_argv[1])
    into recent using owner, tg_argv[3];
  if recent >= tg_argv[2]::int then
    raise exception 'rate limit' using errcode = 'P0429';
  end if;
  return new;
end;
$$;
create trigger limit_words before insert on public.words for each row execute function private.limit_rate('owner_id', 'created_at', '2000', '1 day');
create trigger limit_decks before insert on public.decks for each row execute function private.limit_rate('owner_id', 'created_at', '50', '1 day');
create trigger limit_photos before insert on public.word_photos for each row execute function private.limit_rate('user_id', 'created_at', '200', '1 day');
create trigger limit_notes before insert on public.notes for each row execute function private.limit_rate('user_id', 'created_at', '200', '1 day');

-- ---------- Totals for the server ----------
create function public.points_since(people uuid[], since timestamptz) returns table (user_id uuid, points bigint)
language sql stable set search_path = '' as $$
  select a.user_id, sum(a.points) from public.attempts a
  where a.user_id = any (people) and a.answered_at >= since group by a.user_id;
$$;
create function public.skill_stats(person uuid, since timestamptz)
returns table (language_code text, activity text, skill text, answered bigint, correct bigint, last_at timestamptz)
language sql stable set search_path = '' as $$
  select a.language_code, a.activity, a.skill, count(*), count(*) filter (where a.correct), max(a.answered_at)
  from public.attempts a where a.user_id = person and a.answered_at >= since group by 1, 2, 3;
$$;
