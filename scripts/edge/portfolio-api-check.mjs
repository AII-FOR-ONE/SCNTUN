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
  saved;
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
    saved = JSON.parse(init.body);
    return new Response(null, { status: 201 });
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
let d = { consent: true, redacted: true, title: "Test" };
for (const type of [
  "application/pdf",
  "image/png",
  "image/webp",
  "image/jpeg",
]) {
  const r = await post("upload/presign", {
    kind: "portfolio",
    size: 1024,
    type,
  });
  assert.equal(r.status, 200);
  d[type === "application/pdf" ? "url" : "image"] = (await r.json()).url;
}
const save = async (data) =>
  post("manage", { k: "portfolio", d: data, op: "save" });
assert.equal((await save(d)).status, 200);
assert.equal(saved.data.image, d.image);
d.university = "จุฬาลงกรณ์มหาวิทยาลัย";
d.faculty = "วิศวกรรมศาสตร์";
assert.equal((await save(d)).status, 200);
assert.equal(saved.data.university, d.university);
assert.equal(saved.data.faculty, d.faculty);
for (const bad of [
  { image: "" },
  { image: "https://external.invalid/sample.jpg" },
  { url: d.image },
  { redacted: false },
  { consent: false },
])
  assert.equal((await save({ ...d, ...bad })).status, 400);
role = "student";
assert.equal((await save(d)).status, 403);
assert.equal(
  (
    await post("upload/presign", {
      kind: "portfolio",
      size: 1024,
      type: "image/jpeg",
    })
  ).status,
  403,
);
console.log(
  "Worker: PDF and JPG, PNG, WebP accepted. Missing or external covers and student uploads denied.",
);
