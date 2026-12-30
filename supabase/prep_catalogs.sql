create table if not exists public.prep_catalogs (
  store text primary key check (store in ('gangnam', 'cheongjigi')),
  sections jsonb not null check (jsonb_typeof(sections) = 'array'),
  version integer not null check (version > 0)
);

alter table public.prep_catalogs enable row level security;
revoke all on public.prep_catalogs from public, anon, authenticated;
grant select on public.prep_catalogs to anon, authenticated;
grant select, insert, update on public.prep_catalogs to service_role;

drop policy if exists "Read preparation catalog" on public.prep_catalogs;
create policy "Read preparation catalog" on public.prep_catalogs
  for select to anon, authenticated using (true);
