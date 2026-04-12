alter table public.commitments
  add column if not exists circle_id uuid references public.circles(id) on delete cascade;

create index if not exists commitments_circle_id_created_at_idx
  on public.commitments (circle_id, created_at desc);

alter table public.demo_escrows
  add column if not exists circle_id uuid references public.circles(id) on delete cascade;

create index if not exists demo_escrows_circle_id_idx
  on public.demo_escrows (circle_id);

alter table public.circles
  add column if not exists chain_sync_status text not null default 'pending'
    check (chain_sync_status in ('pending', 'synced', 'failed')),
  add column if not exists chain_sync_error text;

create table if not exists public.circle_wallets (
  circle_id uuid primary key references public.circles(id) on delete cascade,
  public_key text not null unique,
  encrypted_private_key text not null,
  vault_token_account text,
  environment text not null check (environment in ('devnet', 'localnet')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.circle_invite_acceptances (
  id uuid primary key default gen_random_uuid(),
  invite_id uuid not null references public.circle_invites(id) on delete cascade,
  circle_id uuid not null references public.circles(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  accepted_at timestamptz not null default now()
);

create unique index if not exists circle_invite_acceptances_invite_id_user_id_idx
  on public.circle_invite_acceptances (invite_id, user_id);

create index if not exists circle_invite_acceptances_circle_id_idx
  on public.circle_invite_acceptances (circle_id, accepted_at desc);

do $$
declare
  legacy_commitment record;
  legacy_circle_id uuid;
begin
  for legacy_commitment in
    select *
    from public.commitments
    where circle_id is null
  loop
    insert into public.circles (
      creator_user_id,
      title,
      description,
      stake_amount,
      deadline,
      status,
      resolution_mode,
      chain_sync_status,
      chain_sync_error
    )
    values (
      legacy_commitment.creator_id,
      'Legacy: ' || legacy_commitment.title,
      'Auto-created circle for a pact that existed before circle-scoped pacts.',
      legacy_commitment.stake_amount,
      legacy_commitment.deadline,
      'funding',
      'vote',
      'failed',
      'Legacy circle created by migration; create a new circle for wallet-backed pacts.'
    )
    returning id into legacy_circle_id;

    insert into public.circle_members (circle_id, user_id, role)
    values (legacy_circle_id, legacy_commitment.creator_id, 'creator')
    on conflict (circle_id, user_id) do nothing;

    insert into public.circle_members (circle_id, user_id, role)
    select legacy_circle_id, validator_id, 'validator'
    from public.commitment_validators
    where commitment_id = legacy_commitment.id
    on conflict (circle_id, user_id) do nothing;

    update public.commitments
    set circle_id = legacy_circle_id
    where id = legacy_commitment.id;
  end loop;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'proof-evidence',
  'proof-evidence',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
