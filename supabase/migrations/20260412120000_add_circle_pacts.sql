alter table public.commitments
  add column if not exists circle_id uuid references public.circles(id) on delete cascade;

create index if not exists commitments_circle_id_created_at_idx
  on public.commitments (circle_id, created_at desc);

alter table public.demo_escrows
  add column if not exists circle_id uuid references public.circles(id) on delete cascade;

create index if not exists demo_escrows_circle_id_idx
  on public.demo_escrows (circle_id);
