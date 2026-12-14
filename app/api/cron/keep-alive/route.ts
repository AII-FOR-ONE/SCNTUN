import { db } from "../../../server";
export async function GET(req: Request) {
  if (
    process.env.CRON_SECRET &&
    req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
  )
    return new Response(null, { status: 401 });
  try {
    await db().from("years").select("year").limit(1).throwOnError();
    return Response.json({ ok: true });
  } catch {
    return new Response(null, { status: 503 });
  }
}
