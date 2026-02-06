-- Fix: Allow users to update their own pool_claims (for initials update to propagate to all squares)
-- Run this in Supabase SQL Editor

drop policy if exists "Pool claims update only by pool creator" on public.pool_claims;
drop policy if exists "pool_claims_update_creator" on public.pool_claims;
drop policy if exists "pool_claims_update_own" on public.pool_claims;

create policy "pool_claims_update_creator" on public.pool_claims for update
  using (exists (select 1 from public.pools where pools.id = pool_claims.pool_id and pools.creator_id = auth.uid()));

create policy "pool_claims_update_own" on public.pool_claims for update
  using (auth.uid() = user_id);
