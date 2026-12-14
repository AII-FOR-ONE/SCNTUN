import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { HttpsProxyAgent } from "https-proxy-agent";
import { NodeHttpHandler } from "@smithy/node-http-handler";
import fs from "node:fs";
process.loadEnvFile(".env.local");
const e = process.env,
  root = "scripts/edge/",
  prefix = "scntun-site/" + fs.readFileSync(root + "release", "utf8") + "/";
const client = new S3Client({
  requestHandler: e.HTTPS_PROXY
    ? new NodeHttpHandler({ httpsAgent: new HttpsProxyAgent(e.HTTPS_PROXY) })
    : undefined,
  region: "auto",
  endpoint: e.R2_ENDPOINT,
  credentials: {
    accessKeyId: e.R2_ACCESS_KEY_ID,
    secretAccessKey: e.R2_SECRET_ACCESS_KEY,
  },
});
const items = fs
  .readdirSync(root + "static", { recursive: true })
  .filter((f) => fs.statSync(root + "static/" + f).isFile());
for (const f of items) {
  const bytes = fs.readFileSync(root + "static/" + f);
  if (
    [
      "SUPABASE_SERVICE_ROLE_KEY",
      "R2_SECRET_ACCESS_KEY",
      "GOOGLE_CLIENT_SECRET",
      "R2_ACCESS_KEY_ID",
    ].some((k) => bytes.includes(e[k]))
  )
    throw Error("Secret detected");
}
await Promise.all(
  items.map(async (f) => {
    const ContentType = {
      css: "text/css",
      js: "application/javascript",
      woff2: "font/woff2",
      pdf: "application/pdf",
      png: "image/png",
      jpg: "image/jpeg",
      mjs: "application/javascript",
    }[f.split(".").pop()];
    try {
      await client.send(
        new PutObjectCommand({
          Bucket: e.R2_BUCKET_NAME,
          Key: prefix + f,
          Body: fs.readFileSync(root + "static/" + f),
          ContentType,
        }),
      );
      console.log(f, "OK");
    } catch (err) {
      console.error(f, err.name, err.$metadata?.httpStatusCode);
      process.exitCode = 1;
    }
  }),
);
