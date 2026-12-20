-- A single public change marker, independent of the edited rows and user data.
create table if not exists public.portal_revision(
  id smallint primary key check (id=1),
  version uuid not null default gen_random_uuid()
);
alter table public.portal_revision enable row level security;
revoke all on public.portal_revision from public, anon, authenticated;
grant select on public.portal_revision to anon, authenticated, service_role;
drop policy if exists public_revision on public.portal_revision;
create policy public_revision on public.portal_revision for select to anon, authenticated, service_role using(true);
insert into public.portal_revision(id) values(1) on conflict do nothing;
create or replace function public.bump_portal_revision() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.portal_revision set version=gen_random_uuid() where id=1;
  return null;
end $$;
revoke all on function public.bump_portal_revision() from public, anon, authenticated;
drop trigger if exists portal_content_change on public.content;
create trigger portal_content_change after insert or update or delete or truncate on public.content
  for each statement execute function public.bump_portal_revision();
drop trigger if exists portal_year_change on public.years;
create trigger portal_year_change after insert or update or delete or truncate on public.years
  for each statement execute function public.bump_portal_revision();
do $$
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime' and not puballtables)
    and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='portal_revision')
  then
    alter publication supabase_realtime add table public.portal_revision;
  end if;
end $$;
