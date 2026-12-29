-- The per-schema revoke in the first migration cannot undo Postgres' global default, which lets
-- everyone execute every new function. Only a revoke without `in schema` can.
alter default privileges for role postgres revoke execute on functions from public;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_valid_timezone(text), public.is_valid_display_name(text) to authenticated, supabase_auth_admin;
