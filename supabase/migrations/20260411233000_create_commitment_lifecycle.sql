create table if not exists public.commitments (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  description text,
  stake_amount numeric not null check (stake_amount > 0 and stake_amount <= 1000),
  token_symbol text not null check (token_symbol in ('DEMO_USDC')),
  token_mint_address text not null,
  environment text not null check (environment in ('devnet', 'localnet')),
  deadline timestamptz not null,
  proof_type text not null check (proof_type in ('screenshot')),
  status text not null check (status in ('active', 'awaiting_proof', 'awaiting_votes', 'won', 'lost', 'cancelled')),
  escrow_mode text not null check (escrow_mode in ('mocked', 'spl_token')),
  escrow_reference text,
  resolution_rule text not null check (resolution_rule in ('majority_approval')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.commitment_validators (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null references public.commitments(id) on delete cascade,
  validator_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.proof_submissions (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null references public.commitments(id) on delete cascade,
  image_url text not null,
  note text,
  submitted_at timestamptz not null default now()
);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null references public.commitments(id) on delete cascade,
  validator_id uuid not null references public.users(id) on delete cascade,
  decision text not null check (decision in ('approve', 'reject')),
  voted_at timestamptz not null default now()
);

create table if not exists public.demo_wallet_balances (
  wallet_address text primary key,
  amount numeric not null default 0 check (amount >= 0),
  token_symbol text not null check (token_symbol in ('DEMO_USDC')),
  token_mint_address text not null,
  environment text not null check (environment in ('devnet', 'localnet')),
  updated_at timestamptz not null default now()
);

create table if not exists public.demo_escrows (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null references public.commitments(id) on delete cascade,
  wallet_address text not null,
  amount numeric not null check (amount > 0),
  token_symbol text not null check (token_symbol in ('DEMO_USDC')),
  token_mint_address text not null,
  environment text not null check (environment in ('devnet', 'localnet')),
  mode text not null check (mode in ('mocked', 'spl_token')),
  status text not null check (status in ('locked', 'released', 'forfeited')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists commitments_creator_id_idx
  on public.commitments (creator_id, created_at desc);

create index if not exists commitments_status_idx
  on public.commitments (status, created_at desc);

create index if not exists commitment_validators_commitment_id_idx
  on public.commitment_validators (commitment_id);

create index if not exists commitment_validators_validator_id_idx
  on public.commitment_validators (validator_id);

create unique index if not exists commitment_validators_commitment_id_validator_id_idx
  on public.commitment_validators (commitment_id, validator_id);

create unique index if not exists proof_submissions_commitment_id_idx
  on public.proof_submissions (commitment_id);

create index if not exists votes_commitment_id_idx
  on public.votes (commitment_id);

create unique index if not exists votes_commitment_id_validator_id_idx
  on public.votes (commitment_id, validator_id);

create index if not exists demo_escrows_commitment_id_idx
  on public.demo_escrows (commitment_id);
