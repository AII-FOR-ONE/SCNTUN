import { createBrowserClient } from "@supabase/ssr";
import { schoolDomain } from "./access";
import { Data } from "./model";
export async function api(payload: Data) {
  try {
    const res = await fetch("/api/manage", {
      method: "POST",
      credentials:
        payload.d?.anonymous || payload.op === "lookup"
          ? "omit"
          : "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) return data;
    alert(data.error);
  } catch {
    alert("เชื่อมต่อไม่สำเร็จ");
  }
  return null;
}
export async function login(out = false, staff = false) {
  try {
    const client = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
    if (out) {
      await client.auth.signOut({ scope: "local" });
      location.reload();
      return;
    }
    const { error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: {
        queryParams: staff
          ? { prompt: "select_account" }
          : { hd: schoolDomain, prompt: "select_account" },
        redirectTo:
          location.origin +
          "/auth/callback" +
          (staff
            ? "?admin=1"
            : location.pathname === "/festival"
              ? "?festival=1"
              : "?student=1"),
      },
    });
    if (error) throw error;
  } catch {
    alert("เข้าสู่ระบบไม่ได้ กรุณาตรวจการตั้งค่า Google OAuth");
  }
}
export const dateText = (s: string) =>
  s
    ? new Date(s.slice(0, 10) + "T12:00:00Z").toLocaleDateString("th-TH", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Bangkok",
      })
    : "";
