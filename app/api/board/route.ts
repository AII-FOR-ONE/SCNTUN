import { db } from "../../server";
import { boards } from "../../model";

export async function GET(req: Request) {
  try {
    const query = new URL(req.url).searchParams;
    const id = query.get("thread"),
      tag = query.get("tag"),
      page = Number(query.get("page") || 0);
    if (!Number.isInteger(page) || page < 0 || page > 10000)
      return Response.json({ error: true }, { status: 400 });
    const client = db();
    const term = query.get("q")?.trim().slice(0, 80);
    if (query.has("lake")) {
      const size = 24;
      let lake = client
        .from("posts")
        .select("id,body,created,design", { count: "exact" })
        .eq("status", "approved")
        .eq("tag", "กระทง");
      if (term)
        lake = lake.ilike("body", "%" + term.replace(/[%_*\\]/g, "") + "%");
      const { data, count } = await lake
        .order("created", { ascending: false })
        .order("id")
        .range(page * size, (page + 1) * size - 1)
        .throwOnError();
      return Response.json({
        rows: data,
        count,
        more: (page + 1) * size < (count || 0),
      });
    }
    if (id) {
      const { data: parent } = await client
        .from("posts")
        .select("id")
        .neq("tag", "กระทง")
        .eq("id", id)
        .is("parent_id", null)
        .eq("status", "approved")
        .maybeSingle();
      if (!parent) return Response.json({ rows: [], closed: true });
      let thread = client
        .from("posts")
        .select("id,body,created,owner_reply")
        .eq("parent_id", id)
        .eq("status", "approved");
      if (term)
        thread = thread.ilike("body", "%" + term.replace(/[%_*\\]/g, "") + "%");
      const { data } = await thread
        .order("created", { ascending: false })
        .order("id")
        .range(30 * page, 30 * (page + 1))
        .throwOnError();
      return Response.json({
        rows: data.slice(0, 30).reverse(),
        more: data.length > 30,
      });
    }
    const tags =
      tag === "ทีม"
        ? boards.slice(2, 10)
        : tag === "คุย"
          ? boards.slice(10, -1)
          : boards.includes(tag || "")
            ? [tag!]
            : boards;
    const size = 10;
    if (term) {
      const { data } = await client
        .rpc("find_threads", { tags, term, skip_rows: size * page })
        .throwOnError();
      return Response.json({
        rows: data.slice(0, size),
        more: data.length > size,
      });
    }
    const { data } = await client
      .from("posts")
      .select("id,tag,body,created,photo,choices,counts")
      .eq("status", "approved")
      .is("parent_id", null)
      .in("tag", tags)
      .order("created", { ascending: false })
      .order("id")
      .range(size * page, size * (page + 1))
      .throwOnError();
    return Response.json({
      rows: data.slice(0, size),
      more: data.length > size,
    });
  } catch {
    return Response.json({ error: true }, { status: 503 });
  }
}
