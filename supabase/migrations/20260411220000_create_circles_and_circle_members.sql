create table if not exists public.circles (
  id uuid primary key default gen_random_uuid(),
  creator_user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  description text,
  stake_amount numeric not null check (stake_amount > 0),
  deadline timestamptz not null,
  status text not null check (status in ('funding')),
  resolution_mode text not null check (resolution_mode in ('vote', 'deadline')),
  onchain_circle_address text,
  onchain_vault_address text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.circle_members (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  role text not null check (role in ('creator', 'validator', 'member')),
  has_deposited boolean not null default false,
  deposited_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists circle_members_circle_id_user_id_idx
  on public.circle_members (circle_id, user_id);

create index if not exists circles_creator_user_id_created_at_idx
  on public.circles (creator_user_id, created_at desc);

create index if not exists circle_members_user_id_circle_id_idx
  on public.circle_members (user_id, circle_id);

create index if not exists circle_members_circle_id_idx
  on public.circle_members (circle_id);
