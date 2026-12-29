-- Lessons people make from a YouTube video and its transcript. Private: the words belong to the video's author.
create table public.video_lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  language_code text not null references public.languages (code),
  video_id text not null check (video_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null check (char_length(title) between 1 and 120),
  lines jsonb not null check (jsonb_typeof(lines) = 'array' and jsonb_array_length(lines) between 1 and 400 and octet_length(lines::text) <= 600000),
  created_at timestamptz not null default now()
);
create index video_lessons_user on public.video_lessons (user_id, created_at desc);
alter table public.video_lessons enable row level security;
revoke all on public.video_lessons from anon, authenticated;
grant select, delete on public.video_lessons to authenticated;
grant insert (user_id, language_code, video_id, title, lines) on public.video_lessons to authenticated;
create policy video_lessons_read_own on public.video_lessons for select to authenticated using (user_id = (select auth.uid()));
create policy video_lessons_insert_own on public.video_lessons for insert to authenticated with check (user_id = (select auth.uid()));
create policy video_lessons_delete_own on public.video_lessons for delete to authenticated using (user_id = (select auth.uid()));
create trigger limit_video_lessons before insert on public.video_lessons for each row execute function private.limit_rate('user_id', 'created_at', '30', '1 day');
