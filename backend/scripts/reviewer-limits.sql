-- Optional, fresh isolated reviewer project only. Lifetime limits reserve enough
-- devnet fees for returns even when all account slots are taken.
create table public.reviewer_limits (
  resource text primary key,
  remaining integer not null check (remaining >= 0)
);
alter table public.reviewer_limits enable row level security;
revoke all on public.reviewer_limits from public, anon, authenticated;
grant select, update on public.reviewer_limits to service_role;
insert into public.reviewer_limits values ('wallets',24), ('circles',14), ('commitments',200);

create function public.reserve_reviewer_slot() returns trigger
language plpgsql set search_path = '' as $$
begin
  update public.reviewer_limits set remaining = remaining - 1
    where resource = tg_table_name and remaining > 0;
  if not found then
    raise exception using errcode = 'PT409', message = 'Reviewer demo capacity reached';
  end if;
  return new;
end;
$$;
revoke execute on function public.reserve_reviewer_slot() from public, anon, authenticated;
create trigger reserve_slot after insert on public.wallets
  for each row execute function public.reserve_reviewer_slot();
create trigger reserve_slot after insert on public.circles
  for each row execute function public.reserve_reviewer_slot();
create trigger reserve_slot after insert on public.commitments
  for each row execute function public.reserve_reviewer_slot();
