import { NextResponse } from "next/server";
import { auth, identity } from "../../server";
export async function GET(req: Request) {
  const url = new URL(req.url);
  try {
    const code = url.searchParams.get("code");
    if (code) {
      const client = await auth();
      const { error } = await client.auth.exchangeCodeForSession(code);
      if (!error) {
        const person = await identity();
        if (person) {
          return NextResponse.redirect(
            new URL(url.searchParams.get("admin") ? "/admin" : "/", url),
          );
        }
        await client.auth.signOut({ scope: "local" });
        return NextResponse.redirect(new URL("/?auth=domain", url));
      }
    }
  } catch {}
  return NextResponse.redirect(new URL("/?auth=failed", url));
}
