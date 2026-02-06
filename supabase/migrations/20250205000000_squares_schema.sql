-- Squares: Football squares pool - clean schema
-- Run: npx supabase db reset (or supabase db push on fresh DB)

-- ============ TABLES ============

-- Pools
create table public.pools (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  creator_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  event text not null,
  buy_in_suggestion numeric default 0,
  payout_rules jsonb default '{"q1": 20, "q2": 20, "q3": 20, "halftime": 30, "final": 10}'::jsonb,
  status text not null default 'open' check (status in ('open', 'locked', 'completed')),
  numbers_row int[],
  numbers_col int[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Pool claims (one per claimed square)
create table public.pool_claims (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references public.pools (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  position_x int not null check (position_x >= 0 and position_x <= 9),
  position_y int not null check (position_y >= 0 and position_y <= 9),
  display_name text not null,
  is_paid boolean not null default false,
  claimed_at timestamptz not null default now(),
  unique (pool_id, position_x, position_y)
);

-- Invitations (creator invites by email)
create table public.pool_invitations (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references public.pools (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);
create unique index pool_invitations_pool_email on public.pool_invitations (pool_id, lower(email));

-- Pool members (creator + invited users who have set initials/claimed)
-- User joins when they set initials or claim a square
create table public.pool_members (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references public.pools (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  initials text,
  joined_at timestamptz not null default now(),
  unique (pool_id, user_id)
);

-- Profiles (email for display in user list)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============ INDEXES ============
create index pools_slug_idx on public.pools (slug);
create index pool_claims_pool_id_idx on public.pool_claims (pool_id);

-- ============ TRIGGERS ============
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql security definer;

create trigger pools_updated_at before update on public.pools
  for each row execute function public.handle_updated_at();

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ RLS ============

alter table public.pools enable row level security;
alter table public.pool_claims enable row level security;
alter table public.pool_invitations enable row level security;
alter table public.pool_members enable row level security;
alter table public.profiles enable row level security;

-- Pools: read by anyone, insert/update/delete by creator
create policy "pools_select" on public.pools for select using (true);
create policy "pools_insert" on public.pools for insert with check (auth.uid() = creator_id);
create policy "pools_update" on public.pools for update using (auth.uid() = creator_id);
create policy "pools_delete" on public.pools for delete using (auth.uid() = creator_id);

-- Pool claims: read by anyone, insert by creator or invited
create policy "pool_claims_select" on public.pool_claims for select using (true);
create policy "pool_claims_insert" on public.pool_claims for insert with check (auth.uid() = user_id);

-- Pool claims: creator can update (e.g. is_paid), users can update own (e.g. display_name when changing initials)
create policy "pool_claims_update_creator" on public.pool_claims for update
  using (exists (select 1 from public.pools where pools.id = pool_claims.pool_id and pools.creator_id = auth.uid()));
create policy "pool_claims_update_own" on public.pool_claims for update
  using (auth.uid() = user_id);

-- Pool invitations: creator manages, invited can read their own
create policy "pool_invitations_all" on public.pool_invitations for all
  using (exists (select 1 from public.pools where pools.id = pool_invitations.pool_id and pools.creator_id = auth.uid()))
  with check (exists (select 1 from public.pools where pools.id = pool_invitations.pool_id and pools.creator_id = auth.uid()));

create or replace function public.get_my_email() returns text as $$
  select email from auth.users where id = auth.uid();
$$ language sql security definer;

-- Check if current user is invited to a pool (bypasses RLS to avoid recursion)
create or replace function public.is_invited_to_pool(p_pool_id uuid) returns boolean as $$
  select exists (
    select 1 from public.pool_invitations
    where pool_id = p_pool_id and lower(email) = lower(public.get_my_email())
  );
$$ language sql security definer;

-- Invited users can read all invitations for pools they're invited to
create policy "pool_invitations_select_invited" on public.pool_invitations for select
  using (public.is_invited_to_pool(pool_id));

-- Check if user is a member of a pool (bypasses RLS to avoid recursion)
create or replace function public.is_pool_member(p_pool_id uuid, p_user_id uuid) returns boolean as $$
  select exists (
    select 1 from public.pool_members
    where pool_id = p_pool_id and user_id = p_user_id
  );
$$ language sql security definer;

-- Pool members: creator, members, OR invited users can read (invited see list before joining)
create policy "pool_members_select" on public.pool_members for select
  using (
    exists (select 1 from public.pools p where p.id = pool_members.pool_id and p.creator_id = auth.uid())
    or public.is_pool_member(pool_members.pool_id, auth.uid())
    or public.is_invited_to_pool(pool_members.pool_id)
  );

-- Pool members: creator OR invited can insert themselves (use function to avoid RLS on pool_invitations)
create policy "pool_members_insert" on public.pool_members for insert with check (
  pool_members.user_id = auth.uid()
  and (
    exists (select 1 from public.pools p where p.id = pool_members.pool_id and p.creator_id = auth.uid())
    or public.is_invited_to_pool(pool_members.pool_id)
  )
);

-- Pool members: users can update their own row (for initials)
create policy "pool_members_update" on public.pool_members for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Profiles: read own, pool members, or profiles of members in pools we're invited to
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

create policy "profiles_update" on public.profiles for update using (auth.uid() = id);

-- ============ REALTIME ============
alter publication supabase_realtime add table public.pools;
alter publication supabase_realtime add table public.pool_claims;
alter publication supabase_realtime add table public.pool_members;

-- ============ BACKFILL ============
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;
