-- Reuse the community's reporting, owner deletion, and expiry for signed floats.
alter table public.posts add column if not exists design integer[];
create unique index if not exists one_krathong on public.posts(author) where tag='กระทง';
create or replace function public.find_threads(tags text[],term text,skip_rows integer)
returns table(id uuid,tag text,body text,created timestamptz,photo text,choices text[],counts integer[],excerpt text)
language sql stable set search_path='' as $$
 select p.id,p.tag,p.body,p.created,p.photo,p.choices,p.counts,m.excerpt
 from public.posts p
 left join lateral (
   select r.body as excerpt from public.posts r
   where r.parent_id=p.id and r.status='approved' and strpos(lower(r.body),lower(term))>0
   order by r.created desc limit 1
 ) m on true
 where p.parent_id is null and p.status='approved' and p.tag=any(tags)
 and (strpos(lower(p.body),lower(term))>0 or m.excerpt is not null)
 order by p.created desc,p.id limit 11 offset skip_rows
$$;
revoke all on function public.find_threads(text[],text,integer) from public,anon,authenticated;
grant execute on function public.find_threads(text[],text,integer) to service_role;

-- Only an invalidation signal leaves the database. No author IDs or chat text.
create or replace function public.refresh_thread() returns trigger language plpgsql security definer set search_path='' as $$
declare p public.posts;
begin
 if TG_OP='DELETE' then p:=old; else p:=new; end if;
 if (p.status='approved' or (TG_OP='UPDATE' and old.status='approved')) and
    (p.parent_id is not null or TG_OP<>'INSERT') and to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
   perform realtime.send('{}'::jsonb,'refresh','thread:'||coalesce(p.parent_id,p.id)::text,false);
 end if;
 return null;
exception when others then
 -- Realtime outages should not block posts. Readers also resync on a timer.
 return null;
end $$;
revoke all on function public.refresh_thread() from public, anon, authenticated;
drop trigger if exists thread_notification on public.posts;
create trigger thread_notification after insert or delete or update of status on public.posts
 for each row execute function public.refresh_thread();
