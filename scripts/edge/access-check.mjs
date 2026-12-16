import assert from "node:assert/strict";
import worker from "./worker.mjs";
import { roles } from "../../app/model.ts";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://mock.invalid";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test";
const host = "https://portal.invalid",
  headers = { Authorization: "Bearer test" };
let email = "external@gmail.com",
  role = "student",
  profileEmail,
  confirmed = true,
  provider = "google";
globalThis.fetch = async (url) => {
  const path = new URL(url).pathname;
  if (path === "/auth/v1/user")
    return Response.json({
      id: "test",
      email,
      email_confirmed_at: confirmed ? "2026-01-01" : null,
      app_metadata: { provider },
    });
  if (path === "/rest/v1/profiles")
    return Response.json({ id: "test", email: profileEmail || email, role });
  throw Error("unexpected request");
};
async function check(route, status, access = null) {
  const response = await worker.fetch(
    new Request(host + "/api/" + route, { headers }),
    {},
    {},
  );
  assert.equal(response.status, status, role + " " + route);
  assert.equal(response.headers.get("x-portal-access"), access);
}
await check("student", 403);
await check("staff", 403);
email = "person@ntun.ac.th";
await check("student", 204, "student");
await check("staff", 403);
for (const account of [
  "staff@gmail.com",
  "staff@ntun.ac.th",
  "staff@example.org",
]) {
  email = account;
  for (role of roles.slice(1)) {
    await check("student", 204, "staff");
    await check("staff", 204, "staff");
  }
}
role = "super_admin";
profileEmail = "changed@example.org";
await check("student", 403);
profileEmail = email;
confirmed = false;
await check("staff", 403);
confirmed = true;
provider = "email";
await check("student", 403);
provider = "google";
role = "unknown";
await check("staff", 403);
console.log(
  "Worker checks passed for verified students, invited roles, owner and denied accounts",
);
