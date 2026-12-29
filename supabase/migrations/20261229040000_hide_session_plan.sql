-- A session's plan holds the right answers of items not answered yet, so only the server reads it.
revoke select on public.study_sessions from authenticated;
grant select (id, user_id, language_code, minutes, reason, points, seconds, local_day, started_at, finished_at) on public.study_sessions to authenticated;
