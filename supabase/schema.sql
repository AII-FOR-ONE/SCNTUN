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
create table if not exists public.tickets(id uuid primary key default gen_random_uuid(),digest text unique not null,submitter_id uuid references public.profiles on delete set null,body text not null check(length(body) between 5 and 3000),status text default 'รอสภาตรวจสอบ',reply text default '',created timestamptz default now());
alter table public.tickets alter column status set default 'รอสภาตรวจสอบ';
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
insert into public.profiles(id,email,role) values(new.id,new.email,case when encode(sha256(convert_to(lower(new.email),'UTF8')),'hex')='d97fce80fb90dfe15b00590a52a3c5e2ba3214656e50d5fdaa7fafb01c150f43' and not exists(select from public.profiles where role='super_admin') then 'super_admin' else 'student' end) on conflict do nothing;
end if;return new;end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert or update of email_confirmed_at on auth.users for each row execute function public.bootstrap_profile();
insert into public.profiles(id,email,role) select id,email,case when encode(sha256(convert_to(lower(email),'UTF8')),'hex')='d97fce80fb90dfe15b00590a52a3c5e2ba3214656e50d5fdaa7fafb01c150f43' and not exists(select from public.profiles where role='super_admin') then 'super_admin' else 'student' end from auth.users where raw_app_meta_data->>'provider'='google' and email_confirmed_at is not null on conflict do nothing;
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
alter table public.posts add column if not exists parent_id uuid references public.posts(id) on delete cascade;
alter table public.posts add column if not exists choices text[];
alter table public.posts add column if not exists counts integer[];
alter table public.posts add column if not exists owner_reply boolean not null default false;
alter table public.posts add column if not exists photo text;
alter table public.posts drop constraint if exists posts_body_check;
alter table public.posts add constraint posts_body_check check (case when parent_id is null then length(body) between 4 and 500 else length(body) between 1 and 180 end);
alter table public.posts drop constraint if exists photo_limit;
alter table public.posts add constraint photo_limit check(photo is null or (tag in ('ของหาย','พบของ') and length(photo)<=45000));
create index if not exists posts_thread on public.posts(parent_id,status,created desc);
create index if not exists posts_category on public.posts(tag,status,created desc);
create index if not exists posts_author on public.posts(author,created desc);
create index if not exists profiles_role_email on public.profiles(role,email);
create unique index if not exists one_active_photo on public.posts(author) where photo is not null;
create table if not exists public.poll_votes (
 post_id uuid references public.posts(id) on delete cascade,
 voter uuid references public.profiles(id) on delete cascade,
 choice integer not null check(choice between 1 and 6),
 primary key(post_id,voter)
);
alter table public.poll_votes enable row level security;
revoke all on public.poll_votes from public,anon,authenticated,service_role;
grant select,insert on public.poll_votes to service_role;
drop policy if exists backend on public.poll_votes;
create policy backend on public.poll_votes for all to service_role using(true) with check(true);

create or replace function public.cast_vote(p uuid, actor uuid, pick integer) returns integer[]
language plpgsql set search_path='' as $$
declare tally integer[];
begin
 select counts into tally from public.posts where id=p and tag='โพล' and status='approved' and parent_id is null and created>now()-interval '4 months' for update;
 if tally is null or pick is null or pick not between 1 and cardinality(tally) then raise exception 'invalid poll'; end if;
 insert into public.poll_votes(post_id,voter,choice) values(p,actor,pick) on conflict do nothing;
 if found then
   update public.posts set counts[pick]=counts[pick]+1 where id=p returning counts into tally;
 end if;
 return tally;
end $$;
revoke all on function public.cast_vote(uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.cast_vote(uuid,uuid,integer) to service_role;

create or replace function public.clean_community() returns void language plpgsql set search_path='' as $$
begin
 update public.posts set photo=null where photo is not null and
 (created < (date_trunc('month',now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') or status='rejected');
 delete from public.posts where (parent_id is not null and created < now()-interval '7 days')
 or (parent_id is null and tag='โพล' and created <= now()-interval '4 months')
 or (parent_id is null and tag<>'โพล' and created < now()-interval '60 days');
 delete from public.throttle where expires<now();
end $$;
revoke all on function public.clean_community() from public,anon,authenticated;
grant execute on function public.clean_community() to service_role;
update public.content set data=jsonb_set(data,'{body}','"แจ้งของหาย หาเพื่อนร่วมทีม ตั้งโพล และคุยกัน"') where id='community' and data->>'body'='ตามหาของหายและหาเพื่อนร่วมทีม';
update public.content set data=jsonb_set(data,'{privacy}',to_jsonb(replace(data->>'privacy','โพสต์ผูกกับบัญชีและเปิดเผยข้อความเมื่อผ่านการตรวจ','โพสต์และโพลผูกกับบัญชี เผยแพร่หลังผู้ดูแลตรวจ แชทใต้โพสต์ผ่านตัวกรองอัตโนมัติแล้วแสดงต่อสาธารณะ แสดงป้ายเจ้าของเมื่อผู้ตั้งกระทู้ตอบ เก็บรหัสผู้โหวตเพื่อป้องกันการโหวตซ้ำและแสดงเฉพาะคะแนนรวม ระบบลบภาพของหายและพบของวันที่ 1 ของทุกเดือนตามเวลาไทย ลบแชทเมื่อครบ 7 วัน โพสต์ทั่วไป 60 วัน โพลและคะแนน 4 เดือน เจ้าของลบโพสต์ของตนได้ก่อนครบกำหนด'))) where id='site' and position('โพสต์ผูกกับบัญชีและเปิดเผยข้อความเมื่อผ่านการตรวจ' in data->>'privacy')>0;
update public.content set data=jsonb_set(data,'{terms}',to_jsonb(replace(data->>'terms','ข้อความบนบอร์ดต้องผ่านผู้ดูแลก่อนเผยแพร่','ผู้ดูแลตรวจโพสต์และโพลก่อนเผยแพร่ ส่วนแชทจะปรากฏหลังผ่านตัวกรองอัตโนมัติ ห้ามแนบรูปใบหน้าหรือข้อมูลส่วนตัว'))) where id='site' and position('ข้อความบนบอร์ดต้องผ่านผู้ดูแลก่อนเผยแพร่' in data->>'terms')>0;
update public.content set data=jsonb_set(data,'{guide}',to_jsonb(replace(data->>'guide','เปิดคอมมูนิตี้และลงชื่อเข้าใช้เพื่อส่งโพสต์','เปิดคอมมูนิตี้ เลือกของหาย พบของ หาเพื่อนร่วมทีม โพล หรือห้องพูดคุย ลงชื่อเข้าใช้เพื่อโพสต์หรือโหวต กดคุยใต้โพสต์เพื่อส่งข้อความสั้น ดูสถานะหรือลบโพสต์ได้ที่โพสต์ของฉัน'))) where id='site' and position('เปิดคอมมูนิตี้และลงชื่อเข้าใช้เพื่อส่งโพสต์' in data->>'guide')>0;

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

insert into public.content(id,kind,data) values
('site','site','{"title":"สภานักเรียน","name":"SCNTUN","school":"โรงเรียนนวมินทราชินูทิศ เตรียมอุดมศึกษาน้อมเกล้า","body":"เสียงของนักเรียน พลังของการเปลี่ยนแปลง","image":"/school.png","color":"#2458df","theme":"default","contact":"ห้องสภานักเรียน • 248/89 หมู่บ้านสัมมากร ถนนรามคำแหง แขวงสะพานสูง เขตสะพานสูง กรุงเทพมหานคร 10240","url":"https://www.ntun.ac.th/","privacy":"ข้อมูลที่เก็บและเหตุผล\nอ่านข่าว คำนวณเกรด อ่านชีท และทำแบบทดสอบได้โดยไม่ต้องสมัครบัญชี เกรด คำตอบ และภาพผลสอบประมวลผลในอุปกรณ์ รายการโปรดและโหมดสีอยู่ในเบราว์เซอร์ จึงลบได้จากการตั้งค่าข้อมูลเว็บไซต์\n\nเมื่อเข้าสู่ระบบ\nใช้รหัสผู้ใช้ อีเมล และสถานะยืนยันจาก Google ผ่าน Supabase เพื่อเข้าสู่ระบบ กำหนดสิทธิ์ และตรวจสอบการใช้งาน บัญชีใช้คุกกี้สำหรับเซสชัน บันทึกกิจกรรมผู้ดูแลเก็บรหัสผู้ดำเนินการ เวลา และรายการที่เปลี่ยนเพื่อความรับผิดชอบ\n\nบอร์ดและการส่งเรื่อง\nโพสต์และโพลผูกกับบัญชี เผยแพร่หลังผู้ดูแลตรวจ แชทใต้โพสต์ผ่านตัวกรองอัตโนมัติแล้วแสดงต่อสาธารณะ แสดงป้ายเจ้าของเมื่อผู้ตั้งกระทู้ตอบ เก็บรหัสผู้โหวตเพื่อป้องกันการโหวตซ้ำและแสดงเฉพาะคะแนนรวม ระบบลบภาพของหายและพบของวันที่ 1 ของทุกเดือนตามเวลาไทย ลบแชทเมื่อครบ 7 วัน โพสต์ทั่วไป 60 วัน โพลและคะแนน 4 เดือน เจ้าของลบโพสต์ของตนได้ก่อนครบกำหนด ชื่อบัญชีและอีเมลไม่แสดงต่อสาธารณะ เรื่องร้องเรียนอ่านได้เฉพาะผู้มีสิทธิ์รับผิดชอบและที่ปรึกษา โหมดไม่ระบุตัวตนไม่บันทึกรหัสบัญชีในเรื่อง ระบบใช้ค่าที่แปลงจาก IP ตามช่วงเวลาเพื่อจำกัดคำขอ ผู้ให้บริการอาจเก็บบันทึกเครือข่าย ข้อความที่คุณเขียนอาจระบุตัวคุณได้ ผู้ถือรหัสติดตามเห็นสถานะและคำตอบ จึงควรเก็บไว้เป็นความลับ\n\nไฟล์สาธารณะและการยินยอม\nภาพทำเนียบและเอกสารที่อัปโหลดไป Cloudflare R2 อาจเข้าถึงได้โดยตรงผ่านลิงก์ ผู้ดูแลต้องตรวจสิทธิ์และขออนุญาตก่อนเผยแพร่ รวมถึงจากผู้ปกครองเมื่อกฎหมายกำหนด ปิดข้อมูลที่ไม่จำเป็นในแฟ้มผลงานก่อนอัปโหลด การถอนรายการต้องนำไฟล์ออกจากที่เก็บด้วย สำเนาที่ผู้อื่นดาวน์โหลดแล้วอาจยังคงอยู่\n\nผู้ให้บริการและการเก็บรักษา\nCloudflare ให้บริการเว็บและไฟล์ Supabase จัดเก็บข้อมูลและจัดการบัญชี Google ให้บริการยืนยันตัวตน ผู้ให้บริการอาจประมวลผลข้อมูลในต่างประเทศ การขอสภาพอากาศใช้พิกัดโรงเรียน ไม่ใช้ตำแหน่งของคุณ ข้อมูลบัญชีและเรื่องร้องเรียนไม่มีการลบอัตโนมัติ ผู้รับผิดชอบควรทบทวนเมื่อปิดเรื่องและสิ้นปีการศึกษา ลบหรือทำให้ไม่สามารถระบุตัวบุคคลเมื่อหมดความจำเป็น เว้นแต่ต้องเก็บตามกฎหมาย\n\nสิทธิของคุณ\nติดต่อห้องสภานักเรียนหรือโรงเรียนเพื่อขอเข้าถึง สำเนา แก้ไข ลบ จำกัด คัดค้าน หรือโอนข้อมูล และถอนความยินยอมตามเงื่อนไขของกฎหมาย ระบุเฉพาะข้อมูลจำเป็นให้ตรวจสอบสิทธิ์ได้ การถอนความยินยอมไม่กระทบการใช้ข้อมูลก่อนถอน หากเห็นว่ามีการละเมิดสิทธิ สามารถร้องเรียนต่อสำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคลได้","terms":"ขอบเขตบริการ\nเว็บไซต์นี้เป็นพื้นที่สื่อสารของสภานักเรียน ใช้ติดตามข่าว เรียนรู้ และเสนอความคิดเห็น ใช้บัญชีของตนเองในการโพสต์และจัดการข้อมูล ออกจากระบบเมื่อใช้อุปกรณ์ร่วมกัน ห้ามให้ผู้อื่นใช้สิทธิ์ผู้ดูแลแทน\n\nเคารพกันและรักษาความปลอดภัย\nงดคุกคาม แอบอ้าง เผยแพร่ข้อมูลส่วนบุคคลของผู้อื่น ลิงก์อันตราย และสแปม อย่านัดพบคนแปลกหน้าลำพัง ประสานรับของผ่านห้องสภานักเรียน กรณีเร่งด่วนหรือไม่ปลอดภัย ให้แจ้งครูหรือผู้ใหญ่ที่ไว้ใจทันทีโดยไม่รอคำตอบจากเว็บไซต์\n\nการดูแลเนื้อหา\nผู้ดูแลตรวจโพสต์และโพลก่อนเผยแพร่ ส่วนแชทจะปรากฏหลังผ่านตัวกรองอัตโนมัติ ห้ามแนบรูปใบหน้าหรือข้อมูลส่วนตัว เมื่อมีรายงาน ระบบซ่อนโพสต์ไว้เพื่อตรวจสอบ สภาอาจปฏิเสธหรือลบเนื้อหาที่ผิดกติกา หากเห็นว่าตรวจผิดพลาด ให้ขอทบทวนผ่านช่องทางติดต่อ พร้อมระบุวันและหัวข้อของโพสต์\n\nสิทธิในรูปและเอกสาร\nใช้ชีทและพอร์ตเพื่อการศึกษา อ้างอิงเจ้าของผลงานและเคารพเงื่อนไขการใช้งาน ห้ามนำผลงานผู้อื่นไปอ้างเป็นของตน ผู้เผยแพร่ต้องมีสิทธิ์ในไฟล์และได้รับอนุญาตจากบุคคลในภาพหรือเอกสาร แจ้งขอนำเนื้อหาออกได้ที่ห้องสภานักเรียน\n\nตรวจสอบก่อนตัดสินใจ\nผลคำนวณและแบบทดสอบใช้ฝึกเรียน ไม่ใช่ผลการเรียนทางการ ค่าฝุ่นและอากาศเป็นข้อมูลจากแบบจำลอง อาจต่างจากพื้นที่จริง ตรวจประกาศโรงเรียนและแหล่งต้นทางก่อนสมัครกิจกรรมหรือเดินทาง ลิงก์ภายนอกมีนโยบายของผู้ให้บริการนั้นเอง","guide":"เริ่มจากหน้าแรก\nแตะทางลัดเพื่อดูข่าว ปฏิทิน ค่าย หรือชีท บนมือถือใช้เมนูด้านล่างและปุ่มเมนูด้านบน หากยังไม่มีรายการ แสดงว่าสภายังไม่ได้เผยแพร่ข้อมูลในหมวดนั้น\n\nอ่านชีทแล้วลองทำโจทย์\nเปิดบริการติว เลือกชีทเรียน กรองวิชาและระดับชั้น แตะอ่าน PDF แล้วเลื่อนหน้าด้วยปุ่มถัดไป หากมีหลายไฟล์ให้อ่านตามลำดับ เมื่อถึงหน้าสุดท้ายจะมีปุ่มทำแบบทดสอบถ้าครูหรือทีมวิชาการเพิ่มโจทย์ไว้ ดูเฉลยได้ทันทีและบันทึกภาพคะแนนหลังตอบครบ\n\nคำนวณเกรดและ GPAX\nกรอกคะแนนเก็บตามสัดส่วนจริงและเกณฑ์เป้าหมาย เครื่องมือจะแสดงคะแนนสอบที่ต้องทำ สำหรับ GPAX ให้เพิ่มเกรดและหน่วยกิตของแต่ละวิชา ใช้ปุ่มกากบาทเพื่อลบแถว\n\nตามข่าวและกิจกรรม\nเลือกวันในปฏิทินเพื่อดูกำหนดการ แตะเพิ่มใน Google Calendar เพื่อบันทึก เปิดหน้าค่ายเพื่อดูวันปิดรับและสแกน QR ตรวจรายละเอียดกับผู้จัดก่อนส่งข้อมูล\n\nค้นหาห้องและดูอากาศ\nค้นหาเลขห้องหรือฝ่ายในแผนที่โรงเรียน แล้วดูหมุดที่กะพริบ ก่อนออกสนามให้ดูอุณหภูมิ โอกาสฝนตกและค่าฝุ่นพร้อมเวลาอัปเดต\n\nตามหาของและเพื่อนร่วมทีม\nเปิดคอมมูนิตี้ เลือกของหาย พบของ หาเพื่อนร่วมทีม โพล หรือห้องพูดคุย ลงชื่อเข้าใช้เพื่อโพสต์หรือโหวต กดคุยใต้โพสต์เพื่อส่งข้อความสั้น ดูสถานะหรือลบโพสต์ได้ที่โพสต์ของฉัน รอผู้ดูแลตรวจสอบ อย่าใส่เบอร์โทรหรือไอดีส่วนตัว หากพบโพสต์ไม่เหมาะสมให้แตะรายงาน\n\nส่งเรื่องและติดตาม\nเลือกเสนอแนะ ระบุประเภทและรายละเอียด เลือกไม่ระบุตัวตนหากต้องการ บันทึกรหัสที่ได้ไว้ทันที ใช้รหัสในช่องติดตามเรื่องเพื่อดูสถานะและคำตอบ สถานะรอตรวจสอบหมายถึงส่งสำเร็จแล้วแต่สภายังไม่ได้กดรับเรื่อง","hero":"คณะกรรมการสภานักเรียน","webTitle":"สภานักเรียน SCNTUN","subtitle":"Student Council","crest":"/school-crest.png","crown":"/phra-kiao.jpg"}'),
('academic','policy','{"title":"ติวยังไงให้ได้ 4","body":"คำนวณเกรด ชีทสรุป และแบบทดสอบ"}'),
('portfolio-camp','policy','{"title":"เก็บพอร์ตเก็บค่าย","body":"รวมพอร์ตรุ่นพี่ ค่าย และการแข่งขัน"}'),
('community','policy','{"title":"คอมมูนิตี้ใกล้ฉัน","body":"แจ้งของหาย หาเพื่อนร่วมทีม ตั้งโพล และคุยกัน"}'),
('pm25','policy','{"title":"ฝุ่นตัวร้าย","body":"เช็กสภาพอากาศและค่าฝุ่นก่อนออกสนาม"}'),
('school-map','policy','{"title":"โรงเรียนในฝัน","body":"แผนที่ห้องเรียนและโลก Roblox"}'),
('subject9','subject','{"title":"คณิตศาสตร์"}'),
('subject10','subject','{"title":"วิทยาศาสตร์"}'),
('subject11','subject','{"title":"ภาษาอังกฤษ"}'),
('subject12','subject','{"title":"สอวน.คอม"}'),
('subject13','subject','{"title":"สอวน.คณิต"}'),
('subject14','subject','{"title":"TGAT/TPAT"}') on conflict do nothing;
commit;
-- Keep joins and account cleanup indexed as the school roster grows.
create index if not exists poll_votes_voter_idx on public.poll_votes (voter);
create index if not exists tickets_submitter_idx on public.tickets (submitter_id);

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
