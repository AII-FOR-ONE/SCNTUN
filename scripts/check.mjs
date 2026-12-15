import { PGlite } from "@electric-sql/pglite";
import { createHash } from "node:crypto";
import fs from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite(),
  sql = fs
    .readFileSync("supabase/schema.sql", "utf8")
    .replaceAll(
      /'[a-f0-9]{64}'/g,
      "'" +
        createHash("sha256").update("owner@example.com").digest("hex") +
        "'",
    );
await db.exec(
  "create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid default gen_random_uuid() primary key,email text,raw_app_meta_data jsonb,email_confirmed_at timestamptz);",
);
assert.ok(
  fs
    .readFileSync("supabase/schema.sql", "utf8")
    .includes(
      fs.readFileSync("supabase/migrations/20261216_community.sql", "utf8"),
    ),
);
await db.exec(sql);
await db.exec(
  `insert into auth.users(email,raw_app_meta_data,email_confirmed_at) values ('owner@example.com','{"provider":"google"}',now()),('student@example.com','{"provider":"google"}',now());set role service_role;select owner_change((select id from profiles where role='super_admin'),null,'rollover');select owner_change((select id from profiles where role='super_admin'),(select id from profiles where role='student'),'super_admin');reset role;`,
);
await db.exec(sql);
assert.equal(
  (await db.query("select email from profiles where role='super_admin'"))
    .rows[0].email,
  "student@example.com",
);
assert.equal(
  (await db.query("select year from years where current_year")).rows[0].year,
  2570,
);
await assert.rejects(db.query("delete from activity_logs"));
await assert.rejects(
  db.query("insert into content(kind,data) values ('portfolio','{}')"),
);
await db.exec(`set role service_role;
select set_staff_email((select id from profiles where role='super_admin'),' Staff@example.com ','pr_admin');
reset role;
insert into auth.users(email,raw_app_meta_data,email_confirmed_at) values ('staff@example.com','{"provider":"google"}',now());
`);
assert.equal(
  (await db.query("select role from profiles where email='staff@example.com'"))
    .rows[0].role,
  "pr_admin",
);
assert.equal((await db.query("select * from staff_invites")).rows.length, 0);
await assert.rejects(
  db.query(
    "select set_staff_email((select id from profiles where role='pr_admin'),'a@example.com','advisor')",
  ),
);
await assert.rejects(
  db.query(
    "select set_staff_email((select id from profiles where role='super_admin'),'a@example.com','super_admin')",
  ),
);
await db.exec(
  "select set_staff_email((select id from profiles where role='super_admin'),'staff@example.com','student')",
);
assert.equal(
  (await db.query("select role from profiles where email='staff@example.com'"))
    .rows[0].role,
  "student",
);
await db.exec(`insert into auth.users(email,raw_app_meta_data,email_confirmed_at)
select 'member'||i||'@example.com','{"provider":"google"}',now() from generate_series(1,4000) i;
insert into posts(tag,body,choices,counts,status) values('โพล','หัวข้อโพล',array['a','b'],array[0,0],'approved');
select cast_vote((select id from posts where tag='โพล'),id,1) from profiles where email like 'member%';
select cast_vote((select id from posts where tag='โพล'),id,2) from profiles where email='member1@example.com';
insert into posts(tag,body,photo,created) values('ของหาย','รายละเอียด','image',now()-interval '1 month');
insert into posts(tag,body,parent_id,created) select 'โพล','a',id,now()-interval '8 days' from posts where tag='โพล';
select clean_community();`);
assert.deepEqual(
  (await db.query("select counts from posts where tag='โพล'")).rows,
  [{ counts: [4000, 0] }],
);
assert.equal(
  (await db.query("select photo from posts where tag='ของหาย'")).rows[0].photo,
  null,
);
assert.equal(
  (
    await db.query(
      "select email from profiles where role='student' order by email limit 20 offset 3980",
    )
  ).rows.length,
  20,
);
await db.exec(
  "update posts set created=now()-interval '4 months' where tag='โพล'; select clean_community();",
);
assert.equal((await db.query("select * from poll_votes")).rows.length, 0);
console.log("4000 profiles, single vote, cleanup, pagination OK");
await db.exec(`insert into posts(tag,body,status) values('ของหาย','สิ่งของสีฟ้า','approved'),('ของหาย','นาฬิกาปิด','reported');
insert into posts(tag,body,status,parent_id) select 'ของหาย','นาฬิกาข้อมือ','approved',id from posts where body='สิ่งของสีฟ้า';
insert into posts(tag,body,status,parent_id) select 'ของหาย','นาฬิกาซ่อน','pending',id from posts where body='สิ่งของสีฟ้า';
insert into posts(tag,author,body,status,design) select 'กระทง',id,'จาก ฟ้า','approved',array[2,1,0,0] from profiles limit 1;`);
const matches = await db.query(
  "select body,excerpt from find_threads(array['ของหาย'],'นาฬิกา',0)",
);
assert.deepEqual(matches.rows, [{ body: "สิ่งของสีฟ้า", excerpt: "นาฬิกาข้อมือ" }]);
await assert.rejects(
  db.query(
    "insert into posts(tag,author,body) select tag,author,body from posts where tag='กระทง'",
  ),
);
await db.exec(
  "update posts set created=now()-interval '61 days' where tag='กระทง'; select clean_community()",
);
assert.equal(
  (await db.query("select * from posts where tag='กระทง'")).rows.length,
  0,
);
await db.exec("set role anon");
await assert.rejects(
  db.query("select * from find_threads(array['ของหาย'],'นาฬิกา',0)"),
);
await assert.rejects(db.query("select * from poll_votes"));
await assert.rejects(db.query("select * from staff_invites"));
await assert.rejects(db.query("select * from tickets"));
await assert.rejects(db.query("delete from content"));
console.log("schema OK");
