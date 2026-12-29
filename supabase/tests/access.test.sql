begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"display_name":"An"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"display_name":"Bình"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.local', '{"display_name":"Chi"}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@test.local', '{"display_name":"Dung"}');
create function pg_temp.act_as(who text) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-00000000000%s","role":"authenticated"}', who), true);
end; $$;

-- B's private data
insert into decks (id, owner_id, language_code, title) values ('00000000-0000-0000-0001-00000000000b', '00000000-0000-0000-0000-00000000000b', 'en', 'Bộ của B');
insert into decks (id, slug, language_code, title) values ('00000000-0000-0000-0001-000000000001', 'test-shared', 'en', 'Bộ chung');
insert into words (id, owner_id, language_code, term, meaning_vi) values ('00000000-0000-0000-0002-00000000000b', '00000000-0000-0000-0000-00000000000b', 'en', 'secret', 'bí mật');
insert into words (id, key, language_code, term, meaning_vi) values ('00000000-0000-0000-0002-000000000001', 'test:shared', 'en', 'server', 'máy chủ');
insert into notes (user_id, kind, language_code, title) values ('00000000-0000-0000-0000-00000000000b', 'note', 'en', 'Nhật ký của B');
insert into video_lessons (id, user_id, language_code, video_id, title, lines) values ('00000000-0000-0000-0006-00000000000b', '00000000-0000-0000-0000-00000000000b', 'en', 'abcdefghijk', 'Video của B', '[{"start":0,"end":1,"text":"hi"}]');
insert into study_sessions (id, user_id, language_code, minutes, plan, local_day) values ('00000000-0000-0000-0003-00000000000b', '00000000-0000-0000-0000-00000000000b', 'en', 2, '[]', current_date);
insert into attempts (user_id, session_id, item_index, language_code, activity, skill, correct, points, local_day)
  values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0003-00000000000b', 0, 'en', 'flashcard', 'vocab', true, 10, current_date);
insert into user_languages (user_id, language_code, is_primary, level, share) values ('00000000-0000-0000-0000-00000000000b', 'en', true, 'A1', 100), ('00000000-0000-0000-0000-00000000000a', 'en', true, 'A1', 100);
insert into review_cards (user_id, word_id, language_code, due, state, card) values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0002-000000000001', 'en', now(), 0, '{}');
insert into exams (id, slug, kind, language_code, title, minutes) values ('00000000-0000-0000-0004-000000000001', 'test-exam', 'toeic', 'en', 'Đề', 10);
insert into exam_questions (id, exam_id, key, part, skill, kind, prompt, position) values ('00000000-0000-0000-0005-000000000001', '00000000-0000-0000-0004-000000000001', 'q1', '5', 'reading', 'choice', '?', 1);
insert into exam_answers (question_id, accepted) values ('00000000-0000-0000-0005-000000000001', '["A"]');

reset role; select pg_temp.act_as('b');
select is((select minutes from study_sessions)::int, 2, 'B reads their own session');
select throws_ok('select plan from study_sessions', '42501', null, 'a session plan holds answers, so not even its owner reads it');
reset role; select pg_temp.act_as('a');
select results_eq($$ select title from decks where title in ('Bộ của B', 'Bộ chung') $$, array['Bộ chung'], 'A sees shared decks, not B''s');
select is_empty($$ select 1 from words where term = 'secret' $$, 'A cannot read B''s words');
select is_empty('select 1 from notes', 'A cannot read B''s notes');
select is_empty('select 1 from video_lessons', 'A cannot read B''s video lessons');
select is_empty('delete from video_lessons returning id', 'A cannot delete B''s video lessons');
select throws_ok($$ update video_lessons set title = 'x' $$, '42501', null, 'video lessons are not editable');
select throws_ok($$ insert into video_lessons (user_id, language_code, video_id, title, lines) values ('00000000-0000-0000-0000-00000000000b', 'en', 'abcdefghijk', 'x', '[1]') $$, '42501', null, 'A cannot add video lessons as B');
select throws_ok($$ insert into video_lessons (user_id, language_code, video_id, title, lines) values (auth.uid(), 'en', '"><script>', 'x', '[1]') $$, '23514', null, 'a video is only ever an 11 character id');
select lives_ok($$ insert into video_lessons (user_id, language_code, video_id, title, lines) values (auth.uid(), 'en', 'abcdefghijk', 'x', '[1]') $$, 'A adds their own video lesson');
select is_empty('select 1 from attempts', 'A cannot read B''s answers');
select is_empty('select 1 from study_sessions', 'A cannot read B''s sessions');
select is_empty('select 1 from review_cards', 'A cannot read B''s schedule');
select is_empty($$ select 1 from user_languages where user_id <> auth.uid() $$, 'A cannot read B''s level');
select throws_ok('select * from exam_answers', '42501', null, 'exam answers are never readable');
select throws_ok('select * from placement_tests', '42501', null, 'placement state is never readable');
select throws_ok($$ insert into attempts (user_id, language_code, activity, skill, correct, points, local_day) values (auth.uid(), 'en', 'x', 'x', true, 100, current_date) $$, '42501', null, 'nobody can give themselves points');
select throws_ok($$ update user_languages set level = 'C2' $$, '42501', null, 'nobody can set their own level directly');
select throws_ok($$ insert into review_cards (user_id, word_id, language_code, due, state, card) values (auth.uid(), '00000000-0000-0000-0002-000000000001', 'en', now(), 0, '{}') $$, '42501', null, 'schedules are written by the server');
select throws_ok($$ update profiles set timezone = 'Pacific/Pago_Pago' $$, '42501', null, 'nobody moves their day to earn points twice');
select throws_ok($$ select points_since(array[auth.uid()], now()) $$, '42501', null, 'totals are for the server');
select throws_ok($$ insert into words (owner_id, language_code, term, meaning_vi) values ('00000000-0000-0000-0000-00000000000b', 'en', 'x', 'x') $$, '42501', null, 'A cannot add words as B');
select throws_ok($$ insert into words (owner_id, language_code, term, meaning_vi) values (null, 'en', 'x', 'x') $$, null, null, 'A cannot add shared words');
select throws_ok($$ insert into deck_words (deck_id, word_id) values ('00000000-0000-0000-0001-000000000001', '00000000-0000-0000-0002-000000000001') $$, '42501', null, 'A cannot change a shared deck');
select throws_ok($$ insert into user_decks (user_id, deck_id) values (auth.uid(), '00000000-0000-0000-0001-00000000000b') $$, '42501', null, 'A cannot take B''s deck');
select throws_ok($$ insert into word_photos (word_id, user_id, mime, data) values ('00000000-0000-0000-0002-00000000000b', auth.uid(), 'image/webp', 'x') $$, '42501', null, 'A cannot attach a photo to B''s word');
select is_empty($$ update words set meaning_vi = 'hack' returning id $$, 'A cannot edit shared or other words');
select is_empty($$ delete from decks returning id $$, 'A cannot delete shared or other decks');
select lives_ok($$ insert into words (owner_id, language_code, term, meaning_vi) values (auth.uid(), 'en', 'mine', 'của tôi') $$, 'A adds their own word');

-- Community: not a member yet
select is_empty('select 1 from members', 'outsiders see no members');
select throws_ok($$ insert into posts (author_id, body) values (auth.uid(), 'x') $$, null, null, 'outsiders cannot post');
select lives_ok($$ insert into members (user_id, handle) values (auth.uid(), 'an_hoc') $$, 'A joins');
select is((select display_name from members where user_id = auth.uid()), 'An', 'the name comes from the profile');
select throws_ok($$ update members set display_name = 'Admin' $$, '42501', null, 'the community name cannot be faked');
select throws_ok($$ insert into moderators values (auth.uid()) $$, '42501', null, 'nobody can make themselves moderator');
reset role; select pg_temp.act_as('b'); insert into members (user_id, handle) values (auth.uid(), 'binh');
reset role; insert into posts (id, author_id, body, visibility) values ('00000000-0000-0000-0006-000000000001', '00000000-0000-0000-0000-00000000000b', 'cho bạn bè', 'friends'), ('00000000-0000-0000-0006-000000000002', '00000000-0000-0000-0000-00000000000b', 'cho mọi người', 'everyone');
reset role; select pg_temp.act_as('c'); insert into members (user_id, handle) values (auth.uid(), 'chi');

reset role; select pg_temp.act_as('d');
select is_empty('select 1 from posts', 'outsiders read no posts');
reset role; select pg_temp.act_as('a');
select results_eq($$ select body from posts where author_id = '00000000-0000-0000-0000-00000000000b' $$, array['cho mọi người'], 'a stranger sees only public posts');
select throws_ok($$ insert into comments (post_id, author_id, body) values ('00000000-0000-0000-0006-000000000001', auth.uid(), 'x') $$, '42501', null, 'cannot comment on a hidden post');
select throws_ok($$ insert into messages (sender_id, recipient_id, body) values (auth.uid(), '00000000-0000-0000-0000-00000000000b', 'hi') $$, '42501', null, 'strangers cannot message');
select throws_ok($$ insert into friendships (requester_id, addressee_id) values ('00000000-0000-0000-0000-00000000000b', auth.uid()) $$, '42501', null, 'cannot request as someone else');
select lives_ok($$ insert into friendships (requester_id, addressee_id) values (auth.uid(), '00000000-0000-0000-0000-00000000000b') $$, 'A asks B');
select is_empty($$ update friendships set accepted_at = now() returning 1 $$, 'A cannot accept their own request');
select throws_ok($$ insert into messages (sender_id, recipient_id, body) values (auth.uid(), '00000000-0000-0000-0000-00000000000b', 'hi') $$, '42501', null, 'a pending request is not friendship');
reset role; select pg_temp.act_as('b');
select is((select count(*)::int from notifications where kind = 'friend_request'), 1, 'B is notified');
select isnt_empty($$ update friendships set accepted_at = now() returning 1 $$, 'B accepts');
reset role; select pg_temp.act_as('a');
select is((select count(*)::int from posts where author_id = '00000000-0000-0000-0000-00000000000b'), 2, 'a friend sees friends-only posts');
select lives_ok($$ insert into messages (sender_id, recipient_id, body) values (auth.uid(), '00000000-0000-0000-0000-00000000000b', 'chào B') $$, 'friends can message');
select throws_ok($$ update messages set body = 'x' $$, '42501', null, 'messages cannot be rewritten');
select lives_ok($$ insert into comments (post_id, author_id, body) values ('00000000-0000-0000-0006-000000000001', auth.uid(), 'hay') $$, 'a friend comments');
select throws_ok('select questions from duels', '42501', null, 'duel answers are never readable');
reset role; insert into reactions (post_id, user_id) values ('00000000-0000-0000-0006-000000000002', '00000000-0000-0000-0000-00000000000a');
create temp table seen as select id from messages; grant select on seen to authenticated;
select pg_temp.act_as('c');
select is((select count(*)::int from reactions where post_id = '00000000-0000-0000-0006-000000000002'), 1, 'C sees who likes a public post');
select throws_ok($$ insert into reports (reporter_id, target_kind, target_id, reason) select auth.uid(), 'message', id, 'x' from seen $$, '42501', null, 'C cannot report a message C cannot see');
select lives_ok($$ insert into reports (reporter_id, target_kind, target_id, reason) values (auth.uid(), 'post', '00000000-0000-0000-0006-000000000002', 'x') $$, 'C reports a visible post');
select is_empty('select 1 from messages', 'C cannot read messages between A and B');
select is_empty('select 1 from friendships', 'C cannot see who is friends');
select is_empty($$ select 1 from comments where post_id = '00000000-0000-0000-0006-000000000001' $$, 'C cannot read comments on a post C cannot see');
select throws_ok($$ insert into notifications (user_id, kind) values (auth.uid(), 'comment') $$, '42501', null, 'notifications cannot be forged');

-- Blocking
reset role; select pg_temp.act_as('b');
insert into blocks (blocker_id, blocked_id) values (auth.uid(), '00000000-0000-0000-0000-00000000000a');
select is_empty('select 1 from friendships', 'blocking ends the friendship');
reset role; select pg_temp.act_as('a');
select is_empty($$ select 1 from posts where author_id = '00000000-0000-0000-0000-00000000000b' $$, 'a blocked person sees no posts');
select is_empty($$ select 1 from members where handle = 'binh' $$, 'a blocked person cannot find the blocker');
select is_empty('select 1 from blocks', 'a blocked person is not told');
select throws_ok($$ insert into friendships (requester_id, addressee_id) values (auth.uid(), '00000000-0000-0000-0000-00000000000b') $$, '42501', null, 'a blocked person cannot ask again');
select throws_ok($$ insert into messages (sender_id, recipient_id, body) values (auth.uid(), '00000000-0000-0000-0000-00000000000b', 'hi') $$, '42501', null, 'a blocked person cannot message');

-- Limits
select throws_ok($$ insert into posts (author_id, body) select auth.uid(), 'spam' || n from generate_series(1, 21) n $$, 'P0429', null, 'posting too fast is refused');

-- Moderation
reset role;
insert into reports (reporter_id, target_kind, target_id, reason) values ('00000000-0000-0000-0000-00000000000a', 'post', '00000000-0000-0000-0006-000000000002', 'spam');
reset role; select pg_temp.act_as('c');
select is_empty($$ select 1 from reports where reporter_id <> auth.uid() $$, 'others cannot read reports');
reset role; insert into moderators values ('00000000-0000-0000-0000-00000000000c');
reset role; select pg_temp.act_as('c');
select isnt_empty($$ select 1 from reports where reporter_id <> auth.uid() $$, 'a moderator reads reports');
select is_empty($$ select 1 from posts where visibility = 'friends' $$, 'a moderator gets no friends-only posts through the API');
insert into blocks (blocker_id, blocked_id) values (auth.uid(), '00000000-0000-0000-0000-00000000000a');
select is_empty($$ select 1 from reactions where post_id = '00000000-0000-0000-0006-000000000002' $$, 'a like is hidden after a block');
reset role;

-- Points
insert into attempts (user_id, language_code, activity, skill, word_id, correct, points, local_day) values ('00000000-0000-0000-0000-00000000000a', 'en', 'match', 'vocab', '00000000-0000-0000-0002-000000000001', true, 5, current_date);
select throws_ok($$ insert into attempts (user_id, language_code, activity, skill, word_id, correct, points, local_day) values ('00000000-0000-0000-0000-00000000000a', 'en', 'match', 'vocab', '00000000-0000-0000-0002-000000000001', true, 5, current_date) $$, '23505', null, 'one word is rewarded once a day');
insert into exam_attempts (user_id, exam_id) values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0004-000000000001');
select throws_ok($$ insert into exam_attempts (user_id, exam_id) values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0004-000000000001') $$, '23505', null, 'one paper is open once');

-- Every table is closed to guests, whatever is added later.
select is_empty($$ select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r','p','v','m') and has_table_privilege('anon', oid, 'select, insert, update, delete') $$, 'guests can touch no table');
select * from finish();
rollback;
