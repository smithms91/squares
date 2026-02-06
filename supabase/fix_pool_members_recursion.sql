-- Fix: infinite recursion in pool_members policy
-- Run this in Supabase SQL Editor

-- 1. Drop the recursive policy
drop policy if exists "pool_members_select" on public.pool_members;

-- 2. Create helper function (bypasses RLS, no recursion)
create or replace function public.is_pool_member(p_pool_id uuid, p_user_id uuid) returns boolean as $$
  select exists (
    select 1 from public.pool_members
    where pool_id = p_pool_id and user_id = p_user_id
  );
$$ language sql security definer;

-- 3. Recreate policy using the function
create policy "pool_members_select" on public.pool_members for select
  using (
    exists (select 1 from public.pools p where p.id = pool_members.pool_id and p.creator_id = auth.uid())
    or public.is_pool_member(pool_members.pool_id, auth.uid())
  );
