-- Everything is closed by default: each table grants exactly what it needs.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;

create table public.languages (
  code text primary key check (code ~ '^[a-z]{2,3}$'),
  name_vi text not null check (name_vi <> ''),
  name_native text not null check (name_native <> ''),
  position smallint not null unique
);

insert into public.languages (code, name_vi, name_native, position) values
  ('en', 'Tiếng Anh', 'English', 1),
  ('zh', 'Tiếng Trung', '中文', 2);

create function public.is_valid_timezone(tz text) returns boolean
language plpgsql stable set search_path = '' as $$
begin
  if tz !~ '^(UTC|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$' then
    return false;
  end if;
  perform now() at time zone tz;
  return true;
exception when invalid_parameter_value then
  return false;
end;
$$;

create function public.is_valid_display_name(name text) returns boolean
language sql immutable set search_path = '' as $$
  select char_length(name) between 1 and 50
    and name = btrim(name)
    and name !~ '[[:cntrl:]]';
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  timezone text not null default 'Asia/Ho_Chi_Minh',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_valid check (public.is_valid_display_name(display_name)),
  constraint profiles_timezone_valid check (public.is_valid_timezone(timezone))
);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Sign-up metadata is user-controlled, so an invalid name falls back instead of failing the sign-up.
create function public.create_profile_for_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  requested text := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
begin
  insert into public.profiles (id, display_name)
  values (new.id, case when public.is_valid_display_name(requested) then requested else 'Bạn học' end);
  return new;
end;
$$;

create trigger create_profile_after_sign_up after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

alter table public.languages enable row level security;
alter table public.profiles enable row level security;

revoke all on public.languages, public.profiles from anon, authenticated;
grant select on public.languages to authenticated;
grant select on public.profiles to authenticated;
-- Row level security cannot limit columns, so column grants do.
grant update (display_name, timezone) on public.profiles to authenticated;
-- Check constraints run as the updating user.
grant execute on function public.is_valid_timezone(text), public.is_valid_display_name(text) to authenticated, supabase_auth_admin;

create policy languages_read on public.languages for select to authenticated using (true);
create policy profiles_read_own on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy profiles_update_own on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
