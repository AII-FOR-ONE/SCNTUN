create table if not exists public.staff_invites(
 email text primary key check (email=lower(trim(email)) and length(email)<=254),
 role text not null check(role in ('president','advisor','pr_admin','activity_admin','academic_admin','board_mod')),
 created timestamptz not null default now()
);
alter table public.staff_invites enable row level security;
revoke all on public.staff_invites from public,anon,authenticated,service_role;
grant select on public.staff_invites to service_role;
drop policy if exists backend on public.staff_invites;
create policy backend on public.staff_invites for select to service_role using(true);
create or replace function public.set_staff_email(actor_id uuid, address text, new_role text)
returns void language plpgsql security definer set search_path='' as $$
declare addr text:=lower(trim(address)); target uuid;
begin
 if not exists(select from public.profiles where id=actor_id and role='super_admin' for update) then raise exception 'denied'; end if;
 if addr is null or addr !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' or length(addr)>254
   or new_role is null or new_role not in ('student','president','advisor','pr_admin','activity_admin','academic_admin','board_mod') then raise exception 'invalid'; end if;
 perform pg_advisory_xact_lock(hashtextextended(addr,0));
 select id into target from public.profiles where lower(email)=addr for update;
 if target=actor_id then raise exception 'owner'; end if;
 delete from public.staff_invites where email=addr;
 if target is not null then
   update public.profiles set role=new_role where id=target and role<>'super_admin';
 elsif new_role<>'student' then
   insert into public.staff_invites(email,role) values(addr,new_role);
 end if;
 insert into public.activity_logs(actor,action,target) values(actor_id,'staff '||new_role,coalesce(target::text,md5(addr)));
end $$;
revoke all on function public.set_staff_email(uuid,text,text) from public,anon,authenticated;
grant execute on function public.set_staff_email(uuid,text,text) to service_role;
create or replace function public.claim_staff_email() returns trigger language plpgsql security definer set search_path='' as $$
declare assigned text;
begin
 if new.role='student' and exists(select from auth.users u where u.id=new.id and u.email_confirmed_at is not null
   and u.raw_app_meta_data->>'provider'='google' and lower(u.email)=lower(new.email)) then
   perform pg_advisory_xact_lock(hashtextextended(lower(new.email),0));
   delete from public.staff_invites where email=lower(new.email) returning role into assigned;
   if assigned is not null then
     update public.profiles set role=assigned where id=new.id;
     insert into public.activity_logs(actor,action,target) values(new.id,'claim '||assigned,new.id::text);
   end if;
 end if;
 return new;
end $$;
revoke all on function public.claim_staff_email() from public,anon,authenticated;
drop trigger if exists staff_first_login on public.profiles;
create trigger staff_first_login after insert on public.profiles for each row execute function public.claim_staff_email();
update public.content set data=jsonb_set(data,'{policiesLabel}','"บริการนักเรียน"') where id='site' and data->>'policiesLabel'='นโยบาย';
update public.content set data=jsonb_set(data,'{policyTitle}','"บริการสำหรับนักเรียน"') where id='site' and data->>'policyTitle'='5 นโยบายของเรา';
update public.content set data=jsonb_set(data,'{explore}','"ดูบริการทั้งหมด"') where id='site' and data->>'explore'='สำรวจนโยบาย';
update public.content set data=jsonb_set(data,'{guide}',to_jsonb(replace(replace(data->>'guide','เปิดนโยบายติว','เปิดบริการติว'),'ในนโยบายแผนที่','ในแผนที่โรงเรียน'))) where id='site' and data->>'guide' like '%นโยบาย%';
