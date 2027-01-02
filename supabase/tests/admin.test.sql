-- The admin area: who may see and change what. A is a learner, M a moderator, Q an admin, B someone else.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email, raw_user_meta_data, created_at, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000000a', 'a@admin-test.local', '{"display_name":"An Zzq"}', now(), now()),
  ('00000000-0000-0000-0000-00000000000b', 'b@admin-test.local', '{"display_name":"Bình Zzq"}', now(), null),
  ('00000000-0000-0000-0000-00000000000c', 'm@admin-test.local', '{"display_name":"Mai Zzq"}', now(), now()),
  ('00000000-0000-0000-0000-00000000000d', 'q@admin-test.local', '{"display_name":"Quân Zzq"}', now(), now());
create function pg_temp.act_as(who text) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-00000000000%s","role":"authenticated"}', who), true);
end; $$;

insert into moderators (user_id) values ('00000000-0000-0000-0000-00000000000c');
insert into admins (user_id) values ('00000000-0000-0000-0000-00000000000d');
insert into admin_log (actor_id, actor_name, action) values ('00000000-0000-0000-0000-00000000000d', 'Quân', 'ban');
insert into announcements (id, title, body) values ('00000000-0000-0000-0007-000000000001', 'Zzq mới', 'Nội dung');
insert into announcements (id, title, body, withdrawn_at) values ('00000000-0000-0000-0007-000000000002', 'Zzq gỡ', 'Nội dung', now());
insert into announcement_reads (user_id, announcement_id) values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0007-000000000001');
insert into members (user_id, handle) values ('00000000-0000-0000-0000-00000000000a', 'zzq_a'), ('00000000-0000-0000-0000-00000000000b', 'zzq_b'),
  ('00000000-0000-0000-0000-00000000000c', 'zzq_m'), ('00000000-0000-0000-0000-00000000000d', 'zzq_q');
insert into reports (reporter_id, target_kind, target_id, reason) values ('00000000-0000-0000-0000-00000000000b', 'member', '00000000-0000-0000-0000-00000000000a', 'Zzq');
insert into messages (sender_id, recipient_id, body) values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b', 'riêng tư');
insert into notes (user_id, kind, language_code, title) values ('00000000-0000-0000-0000-00000000000b', 'note', 'en', 'riêng tư');

insert into decks (id, slug, language_code, title, level, hidden_at) values
  ('00000000-0000-0000-0001-000000000001', 'zzq-open', 'en', 'Zzq mở', 'A1', null), ('00000000-0000-0000-0001-000000000002', 'zzq-hidden', 'en', 'Zzq ẩn', 'A1', now());
insert into words (id, key, language_code, term, meaning_vi, hidden_at) values
  ('00000000-0000-0000-0002-000000000001', 'en:zzqopen:1', 'en', 'zzqopen', 'mở', null),
  ('00000000-0000-0000-0002-000000000002', 'en:zzqhidden:1', 'en', 'zzqhidden', 'ẩn', now());
insert into deck_words (deck_id, word_id, position) values
  ('00000000-0000-0000-0001-000000000001', '00000000-0000-0000-0002-000000000001', 1), ('00000000-0000-0000-0001-000000000002', '00000000-0000-0000-0002-000000000001', 1);
insert into review_cards (user_id, word_id, language_code, due, state, card) values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0002-000000000002', 'en', now(), 0, '{}');
insert into exams (id, slug, kind, language_code, title, minutes, hidden_at) values ('00000000-0000-0000-0004-000000000001', 'zzq-exam', 'toeic', 'en', 'Zzq đề', 10, now());
insert into exam_passages (id, exam_id, key, skill, body, position) values ('00000000-0000-0000-0008-000000000001', '00000000-0000-0000-0004-000000000001', 'p1', 'reading', 'zzq', 1);
insert into exam_questions (id, exam_id, key, part, skill, kind, prompt, choices, position) values
  ('00000000-0000-0000-0005-000000000001', '00000000-0000-0000-0004-000000000001', 'q1', '5', 'reading', 'choice', 'zzq', '["A","B"]', 1);
insert into exam_answers (question_id, accepted) values ('00000000-0000-0000-0005-000000000001', '["A"]');
insert into exam_attempts (user_id, exam_id) values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0004-000000000001');

-- Nobody signed in, whatever their role, reaches the admin tables and functions directly.
create function pg_temp.closed(who text) returns setof text language plpgsql as $$
declare t text;
begin
  foreach t in array array[
    'select * from admin_log', 'select * from backup_log', $q$insert into admins (user_id) values (auth.uid())$q$, 'delete from admins', 'insert into moderators (user_id) values (auth.uid())',
    $q$insert into admin_log (actor_id, actor_name, action) values (auth.uid(), 'x', 'ban')$q$, 'delete from admin_log', $q$insert into announcements (title, body) values ('x', 'x')$q$,
    $q$update announcements set body = 'x'$q$, $q$update decks set hidden_at = now()$q$, $q$update decks set edited_at = now()$q$, $q$update words set hidden_at = null$q$, $q$update exams set hidden_at = null$q$,
    $q$update exam_questions set prompt = 'x'$q$, 'select * from exam_answers', $q$select admin_overview(current_date, 14)$q$, $q$select * from admin_people('', 'all', null, 10, 0)$q$,
    'select admin_end_sessions(auth.uid())', 'select admin_system()', $q$select admin_add_words('00000000-0000-0000-0001-000000000001', '[]')$q$,
    $q$select admin_save_question('00000000-0000-0000-0005-000000000001', 'x', '[]', '[]', '')$q$]
  loop
    return next throws_ok(t, '42501', null, who || ' is refused: ' || t);
  end loop;
end; $$;
-- Functions are closed to everyone by default, the tests' own included.
grant execute on all functions in schema pg_temp to public;
select pg_temp.act_as('a'); select * from pg_temp.closed('a learner');
reset role; select pg_temp.act_as('c'); select * from pg_temp.closed('a moderator');
reset role; select pg_temp.act_as('d'); select * from pg_temp.closed('an admin''s browser');

reset role; select pg_temp.act_as('a');
select is_empty('select 1 from admins', 'a learner cannot see who the admins are');
select is_empty($$ select 1 from reports where reason = 'Zzq' $$, 'a learner cannot read reports');
select results_eq($$ select title from announcements where title like 'Zzq%' $$, array['Zzq mới'], 'everyone reads announcements, except withdrawn ones');
select is_empty('select 1 from announcement_reads', 'A cannot see what B has closed');
select throws_ok($$ insert into announcement_reads (user_id, announcement_id) values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0007-000000000001') $$, '42501', null, 'A cannot close an announcement for B');
select lives_ok($$ insert into announcement_reads (announcement_id) values ('00000000-0000-0000-0007-000000000001') $$, 'A closes it for themselves');
select results_eq($$ select title from decks where title like 'Zzq%' $$, array['Zzq mở'], 'a hidden deck is gone for learners');
select results_eq($$ select deck_id from deck_words where word_id = '00000000-0000-0000-0002-000000000001' $$, array['00000000-0000-0000-0001-000000000001'::uuid], 'and so is its list of words');
select throws_ok($$ insert into user_decks (user_id, deck_id) values (auth.uid(), '00000000-0000-0000-0001-000000000002') $$, '42501', null, 'a hidden deck cannot be chosen');
select results_eq($$ select term from words where term like 'zzq%' $$, array['zzqopen'], 'a hidden word is gone for someone who never met it');
select is_empty($$ select 1 from exams where slug = 'zzq-exam' $$, 'a hidden paper is gone');
select is_empty($$ select 1 from exam_questions where prompt = 'zzq' $$, 'and so are its questions');
select is_empty($$ select 1 from exam_passages where body = 'zzq' $$, 'and its passages');
reset role; select pg_temp.act_as('b');
select is((select count(*) from words where term like 'zzq%')::int, 2, 'someone already learning a hidden word keeps it');
select is((select count(*) from exam_questions where prompt = 'zzq')::int, 1, 'someone who started a hidden paper keeps it');

-- Moderators and admins handle reports, and see nothing private with their own rights.
reset role; select pg_temp.act_as('c');
select is((select count(*) from reports where reason = 'Zzq')::int, 1, 'a moderator reads reports');
select is_empty('select 1 from messages', 'a moderator cannot read messages');
select is_empty('select 1 from admins', 'a moderator cannot see who the admins are');
reset role; select pg_temp.act_as('d');
select is((select count(*) from reports where reason = 'Zzq')::int, 1, 'an admin reads reports');
select is_empty('select 1 from messages', 'an admin cannot read messages');
select is_empty('select 1 from notes', 'an admin cannot read notes');
select is((select count(*) from admins)::int, 1, 'an admin sees only their own role');
reset role;

-- The website's own key: no new admins, no rewriting the log.
set local role service_role;
select throws_ok($$ insert into admins (user_id) values ('00000000-0000-0000-0000-00000000000a') $$, '42501', null, 'the website cannot make an admin');
select throws_ok($$ update admin_log set detail = 'x' $$, '42501', null, 'the website cannot change the log');
select throws_ok($$ delete from admin_log $$, '42501', null, 'the website cannot delete from the log');
select throws_ok($$ truncate admin_log $$, '42501', null, 'the website cannot empty the log');
select lives_ok($$ insert into admin_log (actor_id, actor_name, action) values ('00000000-0000-0000-0000-00000000000d', 'Quân', 'unban') $$, 'the website adds to the log');
select is((select count(*) from admin_people('zzq', 'all', null, 10, 0))::int, 4, 'people are found by name');
select is((select email from admin_people('zzq', 'unconfirmed', null, 10, 0)), 'b@admin-test.local', 'unconfirmed people can be listed');
select is((select count(*) from admin_people('%', 'all', null, 10, 0))::int, 0, 'a percent sign is not a wildcard');
select results_eq($$ select role from admin_people('', 'all', '00000000-0000-0000-0000-00000000000d', 10, 0) $$, array['admin'], 'one person, with their role');
select is(jsonb_array_length(admin_overview(current_date, 14) -> 'daily'), 14, 'the overview has every day');
select ok(admin_system() ? 'lastBackup', 'the system page has its facts');

-- Adding words: reuse the same meaning, keep a different one apart.
select is(admin_add_words('00000000-0000-0000-0001-000000000001', '[
  {"term":"zzqopen","reading":"","meaning_vi":"mở","example":"","example_reading":"","example_vi":"","emoji":""},
  {"term":"zzqopen","reading":"","meaning_vi":"nghĩa khác","example":"","example_reading":"","example_vi":"","emoji":""},
  {"term":"zzqnew","reading":"","meaning_vi":"mới","example":"","example_reading":"","example_vi":"","emoji":""}]'), 2, 'a word already in the deck is not added twice');
select results_eq($$ select key from words where key like 'en:zzq%' and edited_at is not null order by key $$, array['en:zzqnew:1', 'en:zzqopen:2'], 'a second meaning gets its own key');
select results_eq($$ select position from deck_words where deck_id = '00000000-0000-0000-0001-000000000001' order by position $$, array[1, 2, 3], 'new words go to the end');
select ok((select words_edited_at is not null and edited_at is null from decks where slug = 'zzq-open'), 'adding words does not freeze the title');
select is(admin_add_words('00000000-0000-0000-0001-000000000002', '[{"term":"zzqhidden","reading":"","meaning_vi":"ẩn","example":"","example_reading":"","example_vi":"","emoji":""}]'), 1, 'a word like a hidden one is added');
select is((select hidden_at from words where key = 'en:zzqhidden:2'), null, 'as a new, visible word');
select throws_ok($$ select admin_add_words('00000000-0000-0000-0001-0000000000ff', '[]') $$, 'P0002', null, 'no such deck');
select ok(admin_save_question('00000000-0000-0000-0005-000000000001', 'zzq 2', '["C","D"]', '["D"]', 'vì sao'), 'a question is saved');
select is((select accepted from exam_answers where question_id = '00000000-0000-0000-0005-000000000001'), '["D"]'::jsonb, 'together with its answer');
reset role;
select throws_ok($$ delete from admin_log $$, '42501', null, 'not even the owner of the table deletes a line');
select * from finish();
rollback;
