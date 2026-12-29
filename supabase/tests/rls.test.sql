begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"display_name":"  An  "}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"display_name":"Bình"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.local', '{}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@test.local', jsonb_build_object('display_name', repeat('x', 51)));

select is((select display_name from profiles where id = '00000000-0000-0000-0000-00000000000a'), 'An', 'sign-up creates a profile with a trimmed name');
select is((select timezone from profiles where id = '00000000-0000-0000-0000-00000000000a'), 'Asia/Ho_Chi_Minh', 'default timezone');
select is((select display_name from profiles where id = '00000000-0000-0000-0000-00000000000c'), 'Bạn học', 'missing name falls back');
select is((select display_name from profiles where id = '00000000-0000-0000-0000-00000000000d'), 'Bạn học', 'oversized name falls back');

-- Every table in public must have row level security.
select is_empty($$ select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r','p') and not relrowsecurity $$, 'RLS is on for every public table');

-- A new table must be closed until it is granted explicitly.
create table public.future_table (id int);
select ok(not has_table_privilege('authenticated', 'public.future_table', 'select'), 'new tables start closed for signed-in users');
select ok(not has_table_privilege('anon', 'public.future_table', 'select'), 'new tables start closed for guests');
drop table public.future_table;
create function public.future_function() returns int language sql as 'select 1';
select ok(not has_function_privilege('authenticated', 'public.future_function()', 'execute'), 'new functions start closed for signed-in users');
select ok(not has_function_privilege('anon', 'public.future_function()', 'execute'), 'new functions start closed for guests');
drop function public.future_function();
select is_empty($$ select p.oid::regprocedure from pg_proc p where pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'execute') $$, 'guests can call no function');
select is_empty($$ select p.oid::regprocedure from pg_proc p where pronamespace = 'public'::regnamespace and prosecdef and has_function_privilege('authenticated', p.oid, 'execute') $$, 'signed-in users can call no security definer function');

-- Guest
set local role anon;
select throws_ok('select * from profiles', '42501', null, 'guest cannot read profiles');
select throws_ok('select * from languages', '42501', null, 'guest cannot read languages');
reset role;

-- Person A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select results_eq('select display_name from profiles', array['An'], 'A sees only their own profile');
select results_eq('select code from languages order by position', array['en','zh'], 'A reads languages');
select lives_ok($$ update profiles set display_name = 'An Mới', timezone = 'Asia/Shanghai' $$, 'A edits their name and timezone');
select is((select display_name from profiles), 'An Mới', 'the edit is stored');
select is_empty($$ update profiles set display_name = 'Hack' where id = '00000000-0000-0000-0000-00000000000b' returning id $$, 'A cannot edit B');
select throws_ok($$ update profiles set id = '00000000-0000-0000-0000-00000000000b' $$, '42501', null, 'A cannot change id');
select throws_ok($$ update profiles set created_at = now() $$, '42501', null, 'A cannot change created_at');
select throws_ok($$ insert into profiles (id, display_name) values ('00000000-0000-0000-0000-00000000000a', 'X') $$, '42501', null, 'A cannot insert a profile');
select throws_ok('delete from profiles', '42501', null, 'A cannot delete a profile');
select throws_ok($$ insert into languages values ('xx', 'X', 'X', 9) $$, '42501', null, 'A cannot add a language');
select throws_ok($$ update profiles set display_name = '' $$, '23514', null, 'empty name rejected');
select throws_ok($$ update profiles set display_name = ' An' $$, '23514', null, 'untrimmed name rejected');
select throws_ok($$ update profiles set display_name = repeat('x', 51) $$, '23514', null, '51 characters rejected');
select lives_ok($$ update profiles set display_name = repeat('学', 50) $$, '50 characters accepted, counted as characters');
select throws_ok($$ update profiles set timezone = 'Mars/Base' $$, '23514', null, 'unknown timezone rejected');
reset role;

select is((select display_name from profiles where id = '00000000-0000-0000-0000-00000000000b'), 'Bình', 'B is unchanged');
select * from finish();
rollback;
