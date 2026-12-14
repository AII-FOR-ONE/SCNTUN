import { db, identity } from "../server";
import { conditions } from "../weather";
import { can, Data, Row } from "../model";
import seed from "../seed.json";
import Portal from "../portal";
import { notFound } from "next/navigation";
import { readFile } from "node:fs/promises";
export const dynamic = "force-dynamic";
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
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const route = (await params).path?.join("/") || "";
  if (
    ![
      "",
      "admin",
      "announcements",
      "calendar",
      "directory",
      "policies",
      "feedback",
      "contact",
      "pdpa",
      "guide",
      "terms",
      ...seed.filter((r) => r.kind === "policy").map((r) => "policies/" + r.id),
    ].includes(route)
  )
    notFound();
  let rows: Row[] = seed,
    years = [2569],
    ready = false;
  const extra: Data = {};
  const [user, sky] = await Promise.all([
    identity(),
    !route || route === "policies/pm25" ? conditions() : null,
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
  if (route === "admin" && !ready)
    extra.sql = await readFile("supabase/schema.sql", "utf8");
  return <Portal {...{ route, rows, extra, role, years, pm }} />;
}
