import { db, identity, digest } from "../../server";
import {
  can,
  copyLabels,
  fields,
  clean,
  boards,
  roles,
  Data,
} from "../../model";
import { revalidatePath } from "next/cache";
import { randomInt } from "node:crypto";
const bad = (error = "ข้อมูลไม่ถูกต้องหรือไม่มีสิทธิ์", status = 400) =>
  Response.json({ error }, { status });
function valid(k: string, d: Data) {
  if (
    !d?.title?.trim() ||
    Object.keys(d).some(
      (key) =>
        !fields[k].split(" ").includes(key) ||
        !["string", "number", "boolean"].includes(typeof d[key]),
    )
  )
    return false;
  for (const f of fields[k].split(" ")) {
    const value = d[f];
    if (["consent", "redacted", "certified"].includes(f)) {
      if (value != null && typeof value !== "boolean") return false;
      continue;
    }
    if (["x", "y"].includes(f)) continue;
    if (value != null && typeof value !== "string") return false;
    const optional =
      (k === "pledge" && f === "date") ||
      f === "memberIds" ||
      Object.hasOwn(copyLabels, f) ||
      ["logo", "start", "body", "image", "url"].includes(f) ||
      (f === "end" && k === "site");
    if (!optional && !value?.trim()) return false;
    if (
      ["start", "date", "end"].includes(f) &&
      value &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        !Number.isFinite(Date.parse(value)))
    )
      return false;
  }
  if (
    k === "site" &&
    (!["default", "newyear", "valentine", "songkran", "motherday", "halloween", "loykrathong", "christmas", "mourning"].includes(d.theme) ||
      !/^#[a-f0-9]{6}$/i.test(d.color) ||
      (d.start && d.end && d.end < d.start))
  )
    return false;
  if (
    (k === "plan" && !d.image) ||
    (k === "camp" && !d.url) ||
    (k === "quiz" && !d.body)
  )
    return false;
  for (const key of ["url", "image", "logo"])
    if (d[key] && !/^(https:\/\/[^\s]+|\/(?![\/\\])[^\s]*)$/.test(d[key]))
      return false;
  if (k === "portfolio" && !(d.consent === true && d.redacted === true))
    return false;
  if (
    ["sheet", "portfolio"].includes(k) &&
    (!d.url?.endsWith(".pdf") ||
      !(
        d.url.startsWith(process.env.R2_PUBLIC_URL + "/") ||
        ["/math.pdf", "/portfolio.pdf"].includes(d.url)
      ))
  )
    return false;
  if (k === "pin" && ![d.x, d.y].every((v) => v !== "" && +v >= 0 && +v <= 100))
    return false;
  if (
    k === "quiz" &&
    !(
      d.choices?.split("\n").length >= 2 &&
      Number.isInteger(+d.answer) &&
      +d.answer >= 1 &&
      +d.answer <= d.choices.split("\n").length
    )
  )
    return false;
  if (k === "event" && (!d.date || d.end < d.date)) return false;
  return true;
}
export async function POST(req: Request) {
  try {
    if (
      !req.headers.get("content-type")?.startsWith("application/json") ||
      req.headers.get("sec-fetch-site") === "cross-site"
    )
      return bad();
    const { op, k, id, d, code } = await req.json(),
      client = db();
    const done = (out: Data = { ok: true }) => {
      revalidatePath("/", "layout");
      return Response.json(out);
    };
    if (["ticket", "lookup", "report", "post"].includes(op)) {
      const ip =
        req.headers.get("x-vercel-forwarded-for") ||
        req.headers.get("x-real-ip") ||
        "local";
      const { data: allowed } = await client
        .rpc("allow_hit", {
          k: digest(op + ip + Math.floor(Date.now() / 600000)),
          lim: op === "lookup" ? 15 : 8,
        })
        .throwOnError();
      if (!allowed) return bad("ลองใหม่อีกครั้งใน 10 นาที", 429);
      if (op === "lookup") {
        const { data } = await client
          .from("tickets")
          .select("status,reply")
          .eq("digest", digest(code.toUpperCase()))
          .maybeSingle()
          .throwOnError();
        return data ? Response.json(data) : bad("ไม่พบรหัส");
      }
      if (op === "ticket") {
        const person = d.anonymous ? null : await identity();
        if (!d.anonymous && !person) return bad();
        for (let i = 0; i < 5; i++) {
          const key =
            "SC-" +
            Array.from(
              { length: 4 },
              () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)],
            ).join("");
          const { error } = await client
            .from("tickets")
            .insert({
              digest: digest(key),
              body: d.body,
              submitter_id: person?.id ?? null,
            });
          if (!error) return done({ code: key });
          if (error.code !== "23505") throw error;
        }
        return bad();
      }
      if (op === "report") {
        await client
          .from("posts")
          .update({ status: "reported" })
          .eq("id", id)
          .eq("status", "approved")
          .throwOnError();
        return done();
      }
      const person = await identity();
      if (!person || !boards.includes(d.tag) || !clean(d.body))
        return bad("กรุณาเข้าสู่ระบบ งดคำหยาบและข้อมูลติดต่อ");
      await client
        .from("posts")
        .insert({ author: person.id, tag: d.tag, body: d.body })
        .throwOnError();
      return done();
    }
    const actor = await identity();
    if (!actor || !can(actor.role, k)) return bad(undefined, 403);
    if (k === "profiles") {
      if (!roles.includes(d.role) && d.role !== "rollover") return bad();
      await client
        .rpc("owner_change", {
          actor_id: actor.id,
          target_id: id || null,
          new_role: d.role,
        })
        .throwOnError();
      return done();
    }
    if (k === "posts") {
      if (op === "delete")
        await client.from(k).delete().eq("id", id).throwOnError();
      else if (["approved", "rejected"].includes(d.status))
        await client
          .from(k)
          .update({ status: d.status })
          .eq("id", id)
          .throwOnError();
      else return bad();
    } else if (k === "tickets" && actor.role !== "advisor") {
      await client
        .from(k)
        .update({ reply: d.reply, status: d.status })
        .eq("id", id)
        .throwOnError();
    } else if (Object.hasOwn(fields, k)) {
      const table = client.from("content");
      if (op === "delete" && !["site", "policy"].includes(k))
        await table.delete().eq("kind", k).eq("id", id).throwOnError();
      else if (valid(k, d)) {
        let key: string | undefined;
        if (k === "pledge") {
          if (!/^\d{4}$/.test(d.year) || !/^[1-9]\d{0,2}$/.test(d.number))
            return bad();
          if (d.memberIds && (d.memberIds.length > 8192 || !/^[a-zA-Z0-9_-]+(,[a-zA-Z0-9_-]+)*$/.test(d.memberIds))) return bad();
          key = `pledge-${d.year}-${d.number}`;
          if (d.date && new Date(d.date).toISOString().slice(0, 10) !== d.date) return bad();
        }
        if (id) {
          const { error } = await table
            .update({ ...(key ? { id: key } : {}), data: d, updated: new Date().toISOString() })
            .eq("kind", k)
            .eq("id", id)
            .select()
            .single();
          if (key && error?.code === "23505") return bad("เลขข้อนี้ถูกใช้แล้วในปีที่เลือก", 409);
          if (error) throw error;
        } else if (["site", "policy"].includes(k)) return bad();
        else {
          const { error } = await table.insert({ id: key, kind: k, data: d });
          if (k === "pledge" && error?.code === "23505")
            return bad("มีนโยบายข้อนี้แล้ว กรุณาเลือกแก้ไขรายการเดิม", 409);
          if (error) throw error;
        }
      } else return bad();
    } else return bad();
    await client
      .from("activity_logs")
      .insert({ actor: actor.id, action: op + " " + k, target: id || d?.title })
      .throwOnError();
    return done();
  } catch {
    return bad("ไม่สามารถเชื่อมต่อหรือบันทึกข้อมูลได้", 503);
  }
}
