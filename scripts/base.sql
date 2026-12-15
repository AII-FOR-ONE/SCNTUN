begin;
create table if not exists public.profiles(id uuid primary key references auth.users on delete cascade,email text unique not null,role text not null default 'student' check(role in ('student','super_admin','president','advisor','pr_admin','activity_admin','academic_admin','board_mod')));
create unique index if not exists one_owner on public.profiles(role) where role='super_admin';
create table if not exists public.years(year int primary key,current_year boolean not null default false);
create unique index if not exists one_year on public.years(current_year) where current_year;
insert into public.years values(2569,not exists(select from public.years)) on conflict do nothing;
create table if not exists public.content(id text primary key default gen_random_uuid()::text,kind text not null,data jsonb not null,updated timestamptz default now(),check(kind!='portfolio' or (data @> '{"consent":true,"redacted":true}')));
create index if not exists content_kind on public.content(kind,updated desc);
create table if not exists public.posts(id uuid primary key default gen_random_uuid(),author uuid references public.profiles on delete set null,tag text not null,body text not null check(length(body) between 4 and 500),status text default 'pending' check(status in ('pending','approved','rejected','reported')),created timestamptz default now());
create index if not exists posts_status on public.posts(status,created desc);
create table if not exists public.tickets(id uuid primary key default gen_random_uuid(),digest text unique not null,submitter_id uuid references public.profiles on delete set null,body text not null check(length(body) between 5 and 3000),status text default 'รับเรื่องแล้ว',reply text default '',created timestamptz default now());
create index if not exists tickets_created on public.tickets(created desc);
create table if not exists public.activity_logs(id bigint generated always as identity primary key,actor uuid,action text,target text,created timestamptz default now());
create index if not exists logs_created on public.activity_logs(created desc);
create table if not exists public.throttle(token text primary key,hits int,expires timestamptz);
do $$
declare t text;
begin
foreach t in array array['profiles','years','content','posts','tickets','activity_logs','throttle'] loop
execute format('alter table public.%I enable row level security',t);
execute format('revoke all on public.%I from public,anon,authenticated',t);
execute format('grant select,insert,update,delete on public.%I to service_role',t);
execute format('drop policy if exists backend on public.%I',t);
execute format('create policy backend on public.%I for all to service_role using(true) with check(true)',t);
end loop;
end $$;
revoke update,delete,truncate on public.activity_logs from service_role;
grant select on public.content,public.years to anon,authenticated;
drop policy if exists published on public.content;
create policy published on public.content for select to anon,authenticated using(true);
drop policy if exists archive on public.years;
create policy archive on public.years for select to anon,authenticated using(true);
create or replace function public.log_readonly() returns trigger language plpgsql set search_path='' as $$ begin raise exception 'activity_logs is append-only'; end $$;
drop trigger if exists immutable_log on public.activity_logs;
create trigger immutable_log before update or delete or truncate on public.activity_logs for each statement execute function public.log_readonly();
revoke all on function public.log_readonly() from public,anon,authenticated;
create or replace function public.bootstrap_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
if new.raw_app_meta_data->>'provider'='google' and new.email_confirmed_at is not null then
if lower(new.email)='aceaa372@gmail.com' then
update public.profiles set role='president' where role='super_admin' and id<>new.id;
insert into public.profiles(id,email,role) values(new.id,new.email,'super_admin')
on conflict(id) do update set email=excluded.email,role='super_admin';
elsif lower(new.email) like '%@ntun.ac.th' then
insert into public.profiles(id,email,role) values(new.id,new.email,'student')
on conflict do nothing;
end if;
end if;return new;end $;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert or update of email_confirmed_at on auth.users for each row execute function public.bootstrap_profile();
update public.profiles set role='president' where role='super_admin' and lower(email)<>'aceaa372@gmail.com';
insert into public.profiles(id,email,role)
select id,email,'super_admin' from auth.users
where raw_app_meta_data->>'provider'='google' and email_confirmed_at is not null and lower(email)='aceaa372@gmail.com'
on conflict(id) do update set email=excluded.email,role='super_admin';
insert into public.profiles(id,email,role)
select id,email,'student' from auth.users
where raw_app_meta_data->>'provider'='google' and email_confirmed_at is not null and lower(email) like '%@ntun.ac.th'
on conflict do nothing;
create or replace function public.owner_change(actor_id uuid,target_id uuid,new_role text) returns void language plpgsql set search_path=public as $$
begin
if not exists(select from profiles where id=actor_id and role='super_admin' for update) then raise exception 'denied';end if;
if new_role='rollover' then
with prev as (update years set current_year=false where current_year returning year)
insert into years select year+1,true from prev;
else
if actor_id=target_id or not exists(select from profiles where id=target_id) then raise exception 'invalid';end if;
if new_role='super_admin' then update profiles set role='student' where id=actor_id;end if;
update profiles set role=new_role where id=target_id;
end if;
insert into activity_logs(actor,action,target) values(actor_id,new_role,target_id::text);
end $$;
create or replace function public.allow_hit(k text,lim int) returns boolean language plpgsql set search_path=public as $$
declare count_now int;
begin
delete from throttle where expires<now();
insert into throttle values(k,1,now()+interval '10 minutes') on conflict(token) do update set hits=throttle.hits+1 returning hits into count_now;
return count_now<=lim;end $$;
revoke all on function public.owner_change(uuid,uuid,text),public.allow_hit(text,int),public.bootstrap_profile() from public,anon,authenticated;
grant execute on function public.owner_change(uuid,uuid,text),public.allow_hit(text,int) to service_role;
