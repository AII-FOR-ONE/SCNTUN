import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../backend/worker.js";
const base = "https://ntun.example";
const id = "11111111-1111-4111-8111-111111111111";
const env = {
  SUPABASE_URL: "https://db.example",
  SUPABASE_PUBLISHABLE_KEY: "test",
};
test("anonymous management request requires login", async () => {
  const r = await worker.fetch(
    new Request(base + "/api/members", {
      method: "POST",
      headers: { Origin: base },
    }),
    env,
    {},
  );
  assert.equal(r.status, 401);
});
test("stored media uses the permission result from the database", async (t) => {
  const bytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const req = () =>
    new Request(base + "/api/upload/" + id, {
      method: "PUT",
      headers: {
        Origin: base,
        Authorization: "Bearer test",
        "content-length": String(bytes.length),
      },
      body: bytes,
    });
  let stored;
  const opts = {
    ...env,
    FILES: {
      put: async (key, data, meta) =>
        (stored = {
          key,
          length: data.length,
          type: meta.httpMetadata.contentType,
        }),
    },
  };
  const external = t.mock.method(globalThis, "fetch", async () =>
    Response.json(null),
  );
  assert.equal((await worker.fetch(req(), opts, {})).status, 403);
  external.mock.mockImplementation(async () => Response.json("lost"));
  assert.equal((await worker.fetch(req(), opts, {})).status, 200);
  assert.deepEqual(stored, {
    key: "board/" + id,
    length: 8,
    type: "image/png",
  });
});
