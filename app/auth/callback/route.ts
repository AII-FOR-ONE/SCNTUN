import { NextResponse } from "next/server";
import { auth } from "../../server";
export async function GET(req: Request) {
  const url = new URL(req.url);
  try {
    const code = url.searchParams.get("code");
    if (code) {
      const { error } = await (await auth()).auth.exchangeCodeForSession(code);
      if (!error)
        return NextResponse.redirect(
          new URL(url.searchParams.get("admin") ? "/" + "admin" : "/", url),
        );
    }
  } catch {}
  return NextResponse.redirect(new URL("/?auth=failed", url));
}
