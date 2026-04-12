create table if not exists public.circle_invites (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  inviter_user_id uuid not null references public.users(id),
  invite_code text not null unique,
  role text not null check (role in ('validator', 'member')),
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  invitee_user_id uuid references public.users(id),
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);

create index if not exists circle_invites_circle_id_status_idx
  on public.circle_invites (circle_id, status);

