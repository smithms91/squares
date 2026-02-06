-- Fix: Invited users can insert into pool_members and see the user list
-- Run this in Supabase SQL Editor

-- 1. Drop existing policies
drop policy if exists "pool_members_select" on public.pool_members;
drop policy if exists "pool_members_insert" on public.pool_members;
drop policy if exists "profiles_select" on public.profiles;

-- 2. Pool members SELECT: creator, members, OR invited can read
create policy "pool_members_select" on public.pool_members for select
  using (
    exists (select 1 from public.pools p where p.id = pool_members.pool_id and p.creator_id = auth.uid())
    or public.is_pool_member(pool_members.pool_id, auth.uid())
    or public.is_invited_to_pool(pool_members.pool_id)
  );

-- 3. Pool members INSERT: use is_invited_to_pool (bypasses RLS, fixes insert for invited users)
create policy "pool_members_insert" on public.pool_members for insert with check (
  pool_members.user_id = auth.uid()
  and (
    exists (select 1 from public.pools p where p.id = pool_members.pool_id and p.creator_id = auth.uid())
    or public.is_invited_to_pool(pool_members.pool_id)
  )
);

-- 4. Profiles SELECT: invited users can read profiles of pool members
create policy "profiles_select" on public.profiles for select
  using (
    auth.uid() = id
    or exists (select 1 from public.pool_members pm1 join public.pool_members pm2 on pm1.pool_id = pm2.pool_id
      where pm1.user_id = auth.uid() and pm2.user_id = profiles.id)
    or exists (select 1 from public.pools p join public.pool_members pm on pm.pool_id = p.id
      where p.creator_id = auth.uid() and pm.user_id = profiles.id)
    or exists (select 1 from public.pool_members pm
      where pm.user_id = profiles.id and public.is_invited_to_pool(pm.pool_id))
  );
