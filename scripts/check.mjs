import { PGlite } from "@electric-sql/pglite";
import {createHash} from "node:crypto";
import fs from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite(),
  sql = fs.readFileSync("supabase/schema.sql", "utf8").replaceAll(
    /'[a-f0-9]{64}'/g,
    "'" + createHash("sha256").update("aceaa372@gmail.com").digest("hex") + "'",
  );
await db.exec(
  "create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid default gen_random_uuid() primary key,email text,raw_app_meta_data jsonb,email_confirmed_at timestamptz);",
);
await db.exec(sql);
await db.exec(
  `insert into auth.users(email,raw_app_meta_data,email_confirmed_at) values ('aceaa372@gmail.com','{"provider":"google"}',now()),('student@ntun.ac.th','{"provider":"google"}',now());set role service_role;select owner_change((select id from profiles where role='super_admin'),null,'rollover');select owner_change((select id from profiles where role='super_admin'),(select id from profiles where role='student'),'super_admin');reset role;`,
);
await db.exec(sql);
assert.equal(
  (await db.query("select email from profiles where role='super_admin'"))
    .rows[0].email,
  "student@ntun.ac.th",
);
assert.equal(
  (await db.query("select year from years where current_year")).rows[0].year,
  2570,
);
await assert.rejects(db.query("delete from activity_logs"));
await assert.rejects(
  db.query("insert into content(kind,data) values ('portfolio','{}')"),
);
await db.exec("set role anon");
await assert.rejects(db.query("select * from tickets"));
await assert.rejects(db.query("delete from content"));
console.log("schema OK");
