-- Squares: Drop all tables and objects for full DB reset
-- Run this in Supabase SQL Editor, then run the migration (20250205000000_squares_schema.sql)

-- 1. Remove from Realtime publication (ignore errors if not in publication)
do $$
begin
  alter publication supabase_realtime drop table public.pool_claims;
exception when others then null;
end $$;
do $$
begin
  alter publication supabase_realtime drop table public.pool_members;
exception when others then null;
end $$;
do $$
begin
  alter publication supabase_realtime drop table public.pools;
exception when others then null;
end $$;

-- 2. Drop triggers
drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists pools_updated_at on public.pools;
drop trigger if exists profiles_updated_at on public.profiles;

-- 3. Drop tables (child tables first)
drop table if exists public.pool_claims cascade;
drop table if exists public.pool_members cascade;
drop table if exists public.pool_invitations cascade;
drop table if exists public.pools cascade;
drop table if exists public.profiles cascade;

-- 4. Drop functions
drop function if exists public.handle_new_user() cascade;
drop function if exists public.handle_updated_at() cascade;
drop function if exists public.get_my_email() cascade;
