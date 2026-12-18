import worker from "./worker.mjs";
import assert from "node:assert/strict";
Object.assign(process.env, {
  NEXT_PUBLIC_SUPABASE_URL: "https://database.invalid",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "test",
  SUPABASE_SERVICE_ROLE_KEY: "test",
  R2_ENDPOINT: "https://mock.invalid",
  R2_BUCKET_NAME: "test",
  R2_PUBLIC_URL: "https://public.invalid",
  R2_ACCESS_KEY_ID: "test",
  R2_SECRET_ACCESS_KEY: "test",
});
let role = "academic_admin",
  deleted = [];
const sheet = (i, extra = {}) => ({
  id: "00000000-0000-0000-0000-" + String(i).padStart(12, "0"),
  kind: "sheet",
  updated: "2026-12-18T11:05:28.000123+00:00",
  data: {
    title: "คณิต",
    subject: "คณิต",
    grade: "ม." + ((i % 6) + 1),
    collection: "สรุปก่อนสอบ",
    ...extra,
  },
});
const allowed = Array.from({ length: 52 }, (_, i) => sheet(i));
const records = [
  ...allowed,
  sheet(60, { grade: "ทุกชั้น" }),
  sheet(61, { collection: undefined }),
  sheet(62, { title: "สอวน. คอม" }),
  sheet(63, { subject: "ติวเข้ามหาวิทยาลัย" }),
  sheet(64, { subject: "TGAT" }),
  sheet(65, { collection: "เก็บไว้ข้ามรอบสอบ" }),
  sheet(66),
  { kind: "quiz", id: "other", data: { sheetId: sheet(66).id } },
];
globalThis.fetch = async (url, init) => {
  const path = new URL(url).pathname;
  const user = { id: "test", email: "test@ntun.ac.th" };
  if (path === "/auth/v1/user")
    return Response.json({
      ...user,
      app_metadata: { provider: "google" },
      email_confirmed_at: "2026-01-01",
    });
  if (path === "/rest/v1/profiles") return Response.json({ ...user, role });
  if (path === "/rest/v1/content") {
    if (init.method === "GET") return Response.json(records);
    const params = new URL(url).searchParams;
    assert.equal(init.method, "DELETE");
    assert.equal(params.get("kind"), "eq.sheet");
    const where = params.get("or");
    const matches = records.filter((r) =>
      where.includes("and(id.eq." + r.id + ",updated.eq." + r.updated + ")"),
    );
    deleted.push(...matches.map((m) => m.id));
    return Response.json(matches.map(({ id }) => ({ id })));
  }
  if (path === "/rest/v1/activity_logs")
    return new Response(null, { status: 201 });
  throw Error(path);
};
const post = async (path, data) =>
  worker.fetch(
    new Request("https://test.invalid/api/" + path, {
      method: "POST",
      headers: {
        Authorization: "Bearer test",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }),
    {},
    {},
  );
const review = JSON.stringify(
  allowed.map(({ id, data: d }) => [
    id,
    d.grade,
    d.title,
    d.subject,
    null,
    null,
  ]),
);
const clear = (override = {}) =>
  post("manage", {
    k: "sheet",
    op: "clearExam",
    d: { confirm: "สรุปก่อนสอบ", review },
    ...override,
  });
role = "student";
assert.equal((await clear()).status, 403);
role = "academic_admin";
assert.equal((await clear({ k: "quiz" })).status, 400);
assert.equal((await clear({ d: {} })).status, 400);
assert.equal(
  (await clear({ d: { confirm: "สรุปก่อนสอบ", review: "[]" } })).status,
  409,
);
assert.deepEqual(deleted, []);
const result = await clear();
assert.equal(result.status, 200);
assert.equal((await result.json()).removed, allowed.length);
assert.deepEqual(
  deleted,
  allowed.map((s) => s.id),
);
console.log("Exam selection, roles, stale preview and protected library OK");
