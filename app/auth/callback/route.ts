import { NextResponse } from "next/server";
import { auth, db } from "../../server";
export async function GET(req: Request) {
  const url = new URL(req.url);
  try {
    const code = url.searchParams.get("code");
    if (code) {
      const client = await auth();
      const { data, error } = await client.auth.exchangeCodeForSession(code);
      if (!error && data.user) {
        const staff = url.searchParams.has("admin");
        if (staff) {
          const row = await db()
            .from("profiles")
            .select("role,email")
            .eq("id", data.user.id)
            .maybeSingle();
          if (
            !row.data ||
            !data.user.email ||
            row.data.email.toLowerCase() !== data.user.email.toLowerCase() ||
            row.data.role === "student" ||
            data.user.app_metadata.provider !== "google" ||
            !data.user.email_confirmed_at
          ) {
            await client.auth.signOut({ scope: "local" });
            return NextResponse.redirect(new URL("/", url));
          }
        }
        return NextResponse.redirect(
          new URL(staff ? "/admin" : "/policies/community", url),
        );
      }
    }
  } catch {}
  return NextResponse.redirect(new URL("/?auth=failed", url));
}
