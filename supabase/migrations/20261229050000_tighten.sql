-- One reward per word, activity and day, also when requests arrive together.
create unique index attempts_rewarded_once on public.attempts (user_id, word_id, activity, local_day) where points > 0 and word_id is not null;
create trigger limit_attempts before insert on public.attempts for each row execute function private.limit_rate('user_id', 'answered_at', '5000', '1 day');

-- One open attempt per paper, so only one can be the first.
create unique index exam_attempts_one_open on public.exam_attempts (user_id, exam_id) where submitted_at is null;

-- The day an answer counts for follows the time zone: nobody may move it to earn the same points again.
revoke update (timezone) on public.profiles from authenticated;

-- A like is as private as a comment between people who blocked each other.
drop policy reactions_read on public.reactions;
create policy reactions_read on public.reactions for select to authenticated using (
  not private.blocked_between((select auth.uid()), user_id) and exists (select 1 from public.posts p where p.id = post_id));

-- Only what the reporter can see can be reported. The subqueries run with the reporter's own rights.
drop policy reports_insert_own on public.reports;
create policy reports_insert_own on public.reports for insert to authenticated with check (
  reporter_id = (select auth.uid()) and case target_kind
    when 'post' then exists (select 1 from public.posts t where t.id = target_id)
    when 'comment' then exists (select 1 from public.comments t where t.id = target_id)
    when 'message' then exists (select 1 from public.messages t where t.id = target_id)
    when 'member' then exists (select 1 from public.members t where t.user_id = target_id)
    else false end);

-- Moderators work on the moderation page, where the server loads only what was reported.
drop policy posts_read on public.posts;
create policy posts_read on public.posts for select to authenticated using (
  author_id = (select auth.uid())
  or (hidden_at is null and (select private.is_member()) and (
    (visibility = 'everyone' and not private.blocked_between((select auth.uid()), author_id))
    or private.are_friends((select auth.uid()), author_id))));
drop policy comments_read on public.comments;
create policy comments_read on public.comments for select to authenticated using (
  (author_id = (select auth.uid()) or (hidden_at is null and not private.blocked_between((select auth.uid()), author_id)))
  and exists (select 1 from public.posts p where p.id = post_id));
