import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { identity } from "../../../server";
import { can, fields } from "../../../model";
export async function POST(req: Request) {
  try {
    const user = await identity(),
      { kind, type, size } = await req.json();
    const ext = new Map([
      ["application/pdf", "pdf"],
      ["image/png", "png"],
      ["image/jpeg", "jpg"],
      ["video/mp4", "mp4"],
      ["video/webm", "webm"],
      ["image/webp", "webp"],
    ]).get(type);
    if (
      !user ||
      !can(user.role, kind) ||
      !Object.hasOwn(fields, kind) ||
      !ext ||
      !Number.isInteger(size) ||
      size < 1 ||
      size > 104857600 ||
      (type.startsWith("video/") && kind !== "site") ||
      (ext === "pdf"
        ? !["sheet", "portfolio"].includes(kind)
        : !fields[kind].includes("image"))
    )
      return new Response(null, { status: 403 });
    const e = process.env,
      Key = kind + "/" + crypto.randomUUID() + "." + ext;
    const s3 = new S3Client({
      region: "auto",
      endpoint: e.R2_ENDPOINT,
      credentials: {
        accessKeyId: e.R2_ACCESS_KEY_ID!,
        secretAccessKey: e.R2_SECRET_ACCESS_KEY!,
      },
      requestChecksumCalculation: "WHEN_REQUIRED",
    });
    const signed = await getSignedUrl(
      s3,
      new PutObjectCommand({
        Bucket: e.R2_BUCKET_NAME,
        Key,
        ContentType: type,
        ContentLength: size,
      }),
      {
        expiresIn: 300,
        signableHeaders: new Set(["content-type", "content-length"]),
      },
    );
    return Response.json({ signed, url: e.R2_PUBLIC_URL + "/" + Key });
  } catch {
    return new Response(null, { status: 503 });
  }
}
