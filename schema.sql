create table if not exists public.nba_daily (date date primary key, slate jsonb not null, results jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
alter table public.nba_daily enable row level security;
revoke all on public.nba_daily from anon, authenticated;
grant select, insert, update on public.nba_daily to service_role;
