// Run against the generated Worker only. No real requests or database writes.
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.invalid";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test";
const now = Date.parse("2026-12-20T16:59:59Z");
Date.now = () => now;
const requests = [];
globalThis.fetch = async (url, init) => {
  const u = new URL(url);
  assert.equal(u.host, "db.invalid");
  requests.push([init.method, u]);
  return Response.json([]);
};
const { default: app } = await import(pathToFileURL(process.argv[2]));
const row = (date, title, kind = "camp") => ({
  kind,
  data: { title, url: "https://example.org/" + title, checked: now, date },
});
const fresh = row("2026-12-20", "open"),
  event = row("2026-12-19", "calendar", "event");
const cache = {};
for (const key of [
  "CAMPHUB",
  "Contest Thailand",
  "สสวท.",
  "สอวน.",
  "NECTEC",
  "calendar",
])
  cache[key] = { at: now, rows: [] };
cache.CAMPHUB.rows = [
  fresh,
  row("2026-12-19", "past"),
  row("2026-12-24", "เต็มแล้ว"),
  row("2026-12-26", "ปิดรับสมัครแล้ว"),
];
cache.calendar.rows = [event];
let stored;
const env = {
  FILES: {
    get: async () => ({ json: async () => ({ checked: now, data: cache }) }),
    put: async (key, value) => {
      assert.equal(key, "scntun-site/discovery-v2.json");
      stored = JSON.parse(value).data;
    },
  },
};
await app.scheduled({ cron: "17 * * * *" }, env, {});
assert.deepEqual(stored.CAMPHUB.rows, [fresh]);
assert.deepEqual(stored.calendar.rows, [event]);
Date.now = () => now + 1000;
await app.scheduled({ cron: "0 17 * * *" }, env, {});
const removals = requests.filter(([method]) => method === "DELETE");
assert.equal(removals.length, 2);
for (const [i, [, url]] of removals.entries()) {
  assert.equal(url.pathname, "/rest/v1/content");
  assert.equal(url.searchParams.get("kind"), "eq.camp");
  assert.deepEqual(url.searchParams.getAll("data->>date"), [
    "gt.0000-00-00",
    "lt.2026-12-" + (20 + i),
  ]);
}
console.log(
  "Verified feed retention and Bangkok date rollover with mocked Supabase and R2.",
);
