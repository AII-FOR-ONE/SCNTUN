import { EnvHttpProxyAgent, setGlobalDispatcher } from "undici";
import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
process.loadEnvFile(".env.local");
const env = process.env;
setGlobalDispatcher(new EnvHttpProxyAgent());
const db = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
);
const body = "Integration check " + crypto.randomUUID();
const post = async (payload) =>
  (
    await fetch("http://localhost:3000/api/manage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
  ).json();
try {
  const { code } = await post({ op: "ticket", d: { body, anonymous: true } });
  assert.ok(code?.startsWith("SC-"));
  const digest = createHmac(
    "sha256",
    env.TICKET_SECRET || env.SUPABASE_SERVICE_ROLE_KEY,
  )
    .update(code)
    .digest("hex");
  const { data } = await db
    .from("tickets")
    .select("submitter_id")
    .eq("digest", digest)
    .eq("body", body)
    .single()
    .throwOnError();
  assert.equal(data.submitter_id, null);
  assert.equal((await post({ op: "lookup", code })).status, "รอสภาตรวจสอบ");
  await db
    .from("tickets")
    .update({ status: "รับเรื่องแล้ว", reply: "Verified" })
    .eq("digest", digest)
    .eq("body", body)
    .throwOnError();
  assert.deepEqual(await post({ op: "lookup", code }), {
    status: "รับเรื่องแล้ว",
    reply: "Verified",
  });
  console.log("Anonymous submission and lookup passed");
} finally {
  await db.from("tickets").delete().eq("body", body).throwOnError();
}
