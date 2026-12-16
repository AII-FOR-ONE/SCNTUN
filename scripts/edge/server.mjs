import { PostgrestClient } from "@supabase/postgrest-js";
import { roles } from "../../app/model";
import { schoolAddress } from "../../app/access";
import { createHmac } from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
export const scope = new AsyncLocalStorage();
export function db() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return new PostgrestClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1",
    {
      headers: { apikey: key },
      fetch: (input, opts) =>
        fetch(input, { ...opts, signal: AbortSignal.timeout(7000) }),
    },
  );
}
export async function identity() {
  const auth = scope.getStore().headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  try {
    const res = await fetch(
      process.env.NEXT_PUBLIC_SUPABASE_URL + "/auth/v1/user",
      {
        headers: {
          Authorization: auth,
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        },
        signal: AbortSignal.timeout(6500),
      },
    );
    if (!res.ok) return null;
    const user = await res.json();
    if (user.app_metadata?.provider !== "google" || !user.email_confirmed_at)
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
    return { school, id: data.id, role: data.role };
  } catch {
    return null;
  }
}
export const digest = (s) =>
  createHmac(
    "sha256",
    process.env.TICKET_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY,
  )
    .update(s)
    .digest("hex");
