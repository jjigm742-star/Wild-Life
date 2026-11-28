-- Run once in Supabase SQL Editor. No browser access; server service-role only.
create table if not exists public.wild_life_state (
  id integer primary key check (id = 1),
  payload jsonb not null
);
alter table public.wild_life_state enable row level security;
revoke all on public.wild_life_state from anon, authenticated;
grant select, insert, update on public.wild_life_state to service_role;
insert into public.wild_life_state (id,payload)
values (1,'{"open":true,"accounts":{},"logs":[]}'::jsonb)
on conflict (id) do nothing;
