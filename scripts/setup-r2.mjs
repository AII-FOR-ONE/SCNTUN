import { HttpsProxyAgent } from "https-proxy-agent";
import { NodeHttpHandler } from "@smithy/node-http-handler";
import {
  S3Client,
  PutBucketCorsCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
process.loadEnvFile(".env.local");
const e = process.env,
  Bucket = e.R2_BUCKET_NAME;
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
  maxAttempts: 2,
});
const obj = { Bucket, Key: "_healthcheck.txt" };
async function send(command) {
  try {
    await client.send(command);
    console.log(command.constructor.name, "OK");
    return true;
  } catch (error) {
    console.error(
      command.constructor.name,
      error.name,
      error.$metadata?.httpStatusCode,
      error.code,
    );
    process.exitCode = 1;
  }
}
await send(
  new PutBucketCorsCommand({
    Bucket,
    CORSConfiguration: {
      CORSRules: [
        {
          AllowedOrigins: ["*"],
          AllowedMethods: ["GET", "PUT", "POST", "DELETE", "HEAD"],
          AllowedHeaders: ["*"],
          ExposeHeaders: ["ETag"],
          MaxAgeSeconds: 3600,
        },
      ],
    },
  }),
);
if (await send(new PutObjectCommand({ ...obj, IfNoneMatch: "*", Body: "ok" })))
  await send(new DeleteObjectCommand(obj));
