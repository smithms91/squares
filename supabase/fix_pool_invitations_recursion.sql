-- Fix: infinite recursion in pool_invitations policy
-- Run this in Supabase SQL Editor

-- 1. Drop the recursive policy
drop policy if exists "pool_invitations_select_invited" on public.pool_invitations;

-- 2. Create helper function (bypasses RLS, no recursion)
create or replace function public.is_invited_to_pool(p_pool_id uuid) returns boolean as $$
  select exists (
    select 1 from public.pool_invitations
    where pool_id = p_pool_id and lower(email) = lower(public.get_my_email())
  );
$$ language sql security definer;

-- 3. Recreate policy using the function
create policy "pool_invitations_select_invited" on public.pool_invitations for select
  using (public.is_invited_to_pool(pool_id));
