create schema ntun_private;
revoke all on schema ntun_private from public;
create table ntun_private.members(email text primary key, rank text not null check(rank in ('owner','editor','moderator')));
create table ntun_private.root_identity(email_hash text primary key);
-- Set the recovery identity privately during installation. Never commit its address.
create function ntun_private.email() returns text language sql stable security definer set search_path='' as $$
 select lower(i.identity_data->>'email') from auth.identities i join auth.users u on u.id=i.user_id
 where i.user_id=auth.uid() and i.provider='google' and i.identity_data->>'email_verified'='true'
 and u.email_confirmed_at is not null and lower(u.email)=lower(i.identity_data->>'email') limit 1
$$;
create function public.ntun_role() returns text language sql stable security definer set search_path='' as $$
 select case when exists(select 1 from ntun_private.root_identity where email_hash=encode(sha256(convert_to(ntun_private.email(),'UTF8')),'hex')) then 'root'
 else coalesce((select rank from ntun_private.members where email=ntun_private.email()),case when ntun_private.email() is not null then 'student' else 'guest' end) end
$$;
create function public.ntun_members(action text, target text default '', level text default '') returns jsonb language plpgsql security definer set search_path='' as $$
declare role_name text:=public.ntun_role(); addr text:=lower(trim(target));
begin
 if role_name not in ('root','owner') then raise exception 'Forbidden'; end if;
 if action<>'list' then
   perform pg_advisory_xact_lock(hashtext(addr));
   if addr !~ '^[^ @]+@[^ @]+[.][^ @]+$' or length(addr)>254 or exists(select 1 from ntun_private.root_identity where email_hash=encode(sha256(convert_to(addr,'UTF8')),'hex')) then raise exception 'Protected or invalid identity'; end if;
   if role_name='owner' and (level='owner' or exists(select 1 from ntun_private.members where email=addr and rank='owner')) then raise exception 'Root required'; end if;
   if action='save' then insert into ntun_private.members values(addr,level) on conflict(email) do update set rank=excluded.rank;
   elsif action='remove' then delete from ntun_private.members where email=addr;
   else raise exception 'Invalid action'; end if;
 end if;
 return coalesce((select jsonb_agg(to_jsonb(m) order by email) from ntun_private.members m),'[]');
end $$;
create table public.ntun_entries(
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('sheet','quiz','portfolio','camp','lost','found','team','map','game','person','contact','page','template','site')),
 title text not null check(length(trim(title)) between 1 and 180),
 category text not null default '' check(length(category)<=120),
 body text not null default '' check(length(body)<=12000),
 url text not null default '' check(url='' or url like 'https://%'),
 media text not null default '' check(media='' or media like '/media/%'),
 published boolean not null default false,
 created_at timestamptz not null default now(),
 creator uuid default auth.uid()
);
create unique index ntun_one_site on public.ntun_entries(kind) where kind='site';
create index ntun_public_feed on public.ntun_entries(published,kind,created_at desc);
alter table public.ntun_entries enable row level security;
revoke all on public.ntun_entries from anon,authenticated;
grant select(id,kind,title,category,body,url,media,published,created_at) on public.ntun_entries to anon,authenticated;
grant insert(kind,title,category,body,url,media,published), update(kind,title,category,body,url,media,published),delete on public.ntun_entries to authenticated;
create policy public_read on public.ntun_entries for select using(published and kind<>'template' and (kind not in ('lost','found','team') or created_at>now()-interval '3 months'));
create policy staff_read on public.ntun_entries for select to authenticated using(public.ntun_role() in ('root','owner','editor') or (public.ntun_role()='moderator' and kind in ('lost','found','team')));
create function public.ntun_edit(k text) returns boolean language sql stable as $$ select public.ntun_role() in ('root','owner','editor') or (public.ntun_role()='moderator' and k in ('lost','found','team')) $$;
create policy staff_insert on public.ntun_entries for insert to authenticated with check(public.ntun_edit(kind));
create policy staff_update on public.ntun_entries for update to authenticated using(public.ntun_edit(kind)) with check(public.ntun_edit(kind));
create policy staff_delete on public.ntun_entries for delete to authenticated using(public.ntun_edit(kind));
create policy school_posts on public.ntun_entries for insert to authenticated with check(public.ntun_role()='student' and kind in ('lost','found','team') and not published);
create function ntun_private.limit_posts() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if public.ntun_role()='student' then
 perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
 if (select count(*) from public.ntun_entries where creator=auth.uid() and created_at>now()-interval '1 day')>=5 then raise exception 'Daily post limit'; end if;
 end if;
 return new;
end $$;
create trigger ntun_limit before insert on public.ntun_entries for each row execute function ntun_private.limit_posts();
revoke all on function public.ntun_members(text,text,text) from public,anon;
grant execute on function public.ntun_members(text,text,text) to authenticated;
create extension if not exists pg_cron;
select cron.schedule('ntun-expired-board','17 19 * * *',$job$delete from public.ntun_entries where kind in ('lost','found','team') and created_at < now()-interval '3 months'$job$);
grant insert(id) on public.ntun_entries to authenticated;
create function public.ntun_uploadable(entry_id uuid) returns text language sql stable security definer set search_path='' as $$
 select kind from public.ntun_entries where id=entry_id and (public.ntun_edit(kind) or (creator=auth.uid() and kind in ('lost','found','team') and not published))
$$;
revoke all on function public.ntun_uploadable(uuid) from public,anon;
grant execute on function public.ntun_uploadable(uuid) to authenticated;
