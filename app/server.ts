import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { createHmac } from "node:crypto";
const e = process.env;
const ADMIN_EMAIL = "aceaa372@gmail.com";
const SCHOOL_DOMAIN = "@ntun.ac.th";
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
    const email = user?.email?.trim().toLowerCase() || "";
    const isAdmin = email === ADMIN_EMAIL;
    const providers = user?.app_metadata?.providers;
    const isGoogle =
      user?.app_metadata?.provider === "google" ||
      (Array.isArray(providers) && providers.includes("google"));
    if (
      !user ||
      !isGoogle ||
      !user.email_confirmed_at ||
      (!isAdmin && !email.endsWith(SCHOOL_DOMAIN))
    )
      return null;

    const client = db();
    // Repair the reserved admin profile on sign-in as well as via the SQL trigger.
    // This covers an already-existing Google Auth user whose profile was never seeded.
    if (isAdmin) {
      const { error: demoteError } = await client
        .from("profiles")
        .update({ role: "president" })
        .eq("role", "super_admin")
        .neq("id", user.id);
      if (demoteError) return null;
      const { error: profileError } = await client
        .from("profiles")
        .upsert(
          { id: user.id, email, role: "super_admin" },
          { onConflict: "id" },
        );
      if (profileError) return null;
    }

    const { data, error } = await client
      .from("profiles")
      .select("id,role")
      .eq("id", user.id)
      .maybeSingle();
    if (error || !data) return null;
    return {
      id: data.id,
      role: isAdmin ? "super_admin" : data.role,
    } as { id: string; role: string };
  } catch {
    return null;
  }
}
export const digest = (s: string) =>
  createHmac("sha256", e.TICKET_SECRET || e.SUPABASE_SERVICE_ROLE_KEY!)
    .update(s)
    .digest("hex");
export async function air() {
  try {
    const res = await fetch(
      "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=13.7845&longitude=100.7135&current=pm2_5&timezone=Asia%2FBangkok",
      {
        next: { revalidate: 900 },
        signal: AbortSignal.timeout(4500),
      } as RequestInit & { next: { revalidate: number } },
    );
    const { current } = await res.json();
    if (Number.isFinite(current?.pm2_5))
      return { value: current.pm2_5, time: current.time };
  } catch {}
  return null;
}
