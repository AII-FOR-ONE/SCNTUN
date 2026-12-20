import { db, identity } from "./server";
import { conditions } from "./weather";
import { can, Data, Row } from "./model";
import seed from "./seed.json";
async function collect<T>(
  read: (offset: number) => PromiseLike<{ data: T[] }>,
) {
  const data: T[] = [];
  while (true) {
    const page = await read(data.length);
    data.push(...page.data);
    if (page.data.length < 500) return { data };
  }
}
export async function readRevision() {
  const { data } = await db().from("portal_revision").select("version").eq("id",1).maybeSingle();
  return data?.version as string | undefined;
}
export async function pageData(route: string, includeWeather = true, version?:string) {
  let rows: Row[] = seed,
    years = [2569],
    ready = false;
  const extra: Data = { version: version || await readRevision() };
  const [user, sky] = await Promise.all([
    identity(),
    includeWeather && (route === "policies" || route === "policies/pm25")
      ? conditions()
      : null,
  ]);
  const pm = sky?.pm ?? null;
  extra.weather = sky?.weather ?? null;
  const role = user?.role || "guest";
  try {
    const client = db();
    const [content, archive, posts] = await Promise.all([
      collect((offset) =>
        client
          .from("content")
          .select("kind,id,data")
          .neq("kind", "game")
          .order("updated", { ascending: false })
          .order("id")
          .range(offset, offset + 499)
          .throwOnError(),
      ),
      client
        .from("years")
        .select("year")
        .order("year", { ascending: false })
        .throwOnError(),
      client
        .from("posts")
        .select("id", { head: true, count: "exact" })
        .is("parent_id", null)
        .neq("tag", "กระทง")
        .eq("status", "approved")
        .throwOnError(),
    ]);
    if (content.data.some((r) => r.id === "site") && archive.data.length) {
      rows = content.data;
      years = archive.data.map((r) => r.year);
      extra.boardCount = posts.count || 0;
      ready = true;
    }
    if (route === "admin" && ready) {
      if (can(role, "analytics"))
        extra.ticketCount = (
          await client
            .from("tickets")
            .select("id", { head: true, count: "exact" })
            .throwOnError()
        ).count;
      if (can(role, "profiles"))
        extra.invites = (
          await client
            .from("staff_invites")
            .select("email,role,created")
            .order("email")
            .throwOnError()
        ).data;
      if (can(role, "analytics"))
        extra.students = (
          await client
            .from("profiles")
            .select("*", { count: "exact", head: true })
            .throwOnError()
        ).count;
    }
  } catch {
    extra.error = true;
  }
  return { route, rows, extra, role, years, pm, ready };
}
