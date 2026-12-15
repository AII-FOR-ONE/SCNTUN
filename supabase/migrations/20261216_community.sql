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
