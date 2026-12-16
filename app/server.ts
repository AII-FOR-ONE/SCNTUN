import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { roles } from "./model";
import { schoolAddress } from "./access";
import { createHmac } from "node:crypto";
const e = process.env;
export function db() {
  return createClient(
    e.NEXT_PUBLIC_SUPABASE_URL!,
    e.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (url, opts) =>
          fetch(url, {
            ...opts,
            cache: "no-store",
            signal: AbortSignal.timeout(5500),
          }),
      },
    },
  );
}
export async function auth() {
  const jar = await cookies();
  return createServerClient(
    e.NEXT_PUBLIC_SUPABASE_URL!,
    e.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll(items) {
          try {
            items.forEach(({ name, value, options }) =>
              jar.set(name, value, options),
            );
          } catch {
            /* Read-only server component */
          }
        },
      },
    },
  );
}
export async function identity() {
  try {
    if (!(await cookies()).getAll().some((c) => c.name.startsWith("sb-")))
      return null;
    const {
      data: { user },
    } = await (await auth()).auth.getUser();
    if (
      !user ||
      user.app_metadata.provider !== "google" ||
      !user.email_confirmed_at
    )
      return null;
    const { data } = await db()
      .from("profiles")
      .select("id,role,email")
      .eq("id", user.id)
      .single();
    if (!user.email || data?.email?.toLowerCase() !== user.email.toLowerCase())
      return null;
    const school = schoolAddress(user.email);
    if (!roles.includes(data.role) || (data.role === "student" && !school)) return null;
    return { school, id: data.id as string, role: data.role as string };
  } catch {
    return null;
  }
}
export const digest = (s: string) =>
  createHmac("sha256", e.TICKET_SECRET || e.SUPABASE_SERVICE_ROLE_KEY!)
    .update(s)
    .digest("hex");
