create table if not exists public.orders (
  id text primary key,
  quantity integer not null check (quantity between 1 and 100),
  total integer not null check (total = quantity * 20),
  customer jsonb not null,
  status text not null default 'Order request sent',
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;
-- Do not add anon/authenticated policies. The Express server uses the service-role key.
