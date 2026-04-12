alter table public.users
  add column if not exists auth0_sub text;

create unique index if not exists users_auth0_sub_idx
  on public.users (auth0_sub)
  where auth0_sub is not null;
