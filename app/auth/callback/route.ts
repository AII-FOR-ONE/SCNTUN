import { NextResponse } from "next/server";
import { auth, identity } from "../../server";
export async function GET(req: Request) {
  const url = new URL(req.url);
  try {
    const code = url.searchParams.get("code");
    if (code) {
      const client = await auth();
      const { data, error } = await client.auth.exchangeCodeForSession(code);
      if (!error && data.user) {
        const staff = url.searchParams.has("admin");
        const user = await identity();
        if (!user || (staff ? user.role === "student" : !user.school)) {
          await client.auth.signOut({ scope: "local" });
          return NextResponse.redirect(
            new URL(staff ? "/" : "/?auth=school", url),
          );
        }
        return NextResponse.redirect(
          new URL(
            staff
              ? "/admin"
              : url.searchParams.has("festival")
                ? "/festival#loykrathong"
                : "/policies/community",
            url,
          ),
        );
      }
    }
  } catch {}
  return NextResponse.redirect(new URL("/?auth=failed", url));
}
