// Deploy the bundled ES module using the Cloudflare Workers Scripts API.
import "./build.js";
import { readFile } from "node:fs/promises";
const env = process.env;
for (const name of [
  "CF_ACCOUNT_ID",
  "CF_API_TOKEN",
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "R2_BUCKET",
]) {
  if (!env[name]) throw Error("Set " + name + " before deployment");
}
const name = env.WORKER_NAME || "ntun-student-station";
const endpoint =
  "https://api.cloudflare.com/client/v4/accounts/" +
  encodeURIComponent(env.CF_ACCOUNT_ID) +
  "/workers/scripts/" +
  encodeURIComponent(name);
const metadata = {
  main_module: "worker.mjs",
  compatibility_date: "2026-01-15",
  bindings: [
    { type: "plain_text", name: "SUPABASE_URL", text: env.SUPABASE_URL },
    {
      type: "plain_text",
      name: "SUPABASE_PUBLISHABLE_KEY",
      text: env.SUPABASE_PUBLISHABLE_KEY,
    },
    { type: "r2_bucket", name: "FILES", bucket_name: env.R2_BUCKET },
  ],
};
const form = new FormData();
form.append(
  "metadata",
  new Blob([JSON.stringify(metadata)], { type: "application/json" }),
);
form.append(
  "worker.mjs",
  new Blob([await readFile("dist/worker.mjs")], {
    type: "application/javascript+module",
  }),
  "worker.mjs",
);
const result = await fetch(endpoint, {
  method: "PUT",
  headers: { Authorization: "Bearer " + env.CF_API_TOKEN },
  body: form,
});
if (!result.ok)
  throw Error("Cloudflare deployment failed with HTTP " + result.status);
console.log("Deployed " + name);
