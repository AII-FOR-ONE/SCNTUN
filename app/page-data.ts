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
export async function pageData(route: string, includeWeather = true) {
  let rows: Row[] = seed,
    years = [2569],
    ready = false;
  const extra: Data = {};
  const [user, sky] = await Promise.all([
    identity(),
    includeWeather && (!route || route === "policies/pm25")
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
      collect((offset) =>
        client
          .from("posts")
          .select("id,body,tag,created")
          .eq("status", "approved")
          .order("created", { ascending: false })
          .order("id")
          .range(offset, offset + 499)
          .throwOnError(),
      ),
    ]);
    if (content.data.some((r) => r.id === "site") && archive.data.length) {
      rows = content.data;
      years = archive.data.map((r) => r.year);
      extra.board = posts.data;
      ready = true;
    }
    if (route === "admin" && ready) {
      for (const k of ["profiles", "activity_logs", "tickets", "posts"]) {
        if (can(role, k)) {
          const { data } = await collect((offset) =>
            client
              .from(k)
              .select(
                k === "tickets"
                  ? "id,body,status,reply,created,submitter_id"
                  : "*",
              )
              .order(k === "profiles" ? "email" : "created", {
                ascending: k === "profiles",
              })
              .order("id")
              .range(offset, offset + 499)
              .throwOnError(),
          );
          extra[k] = data;
        }
      }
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
