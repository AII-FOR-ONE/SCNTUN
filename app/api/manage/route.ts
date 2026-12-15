import { themes } from "../../seasons";
import { db, identity, digest } from "../../server";
import {
  can,
  statuses,
  required,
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
    if (required(k, f) && !value?.trim()) return false;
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
    (!Object.hasOwn(themes,d.theme) ||
      !/^#[a-f0-9]{6}$/i.test(d.color) ||
      (d.start && d.end && d.end < d.start))
  )
    return false;
  if (
    (k === "plan" && !d.image) ||
    (["game", "camp"].includes(k) && !d.url) ||
    (k === "quiz" && !d.body)
  )
    return false;
  for (const key of ["url", "image", "logo", "crest", "crown"])
    if (d[key] && !/^(https:\/\/[^\s]+|\/(?![\/\\])[^\s]*)$/.test(d[key]))
      return false;
  if (k === "portfolio" && !(d.consent === true && d.redacted === true))
    return false;
  if (["sheet", "portfolio"].includes(k)) {
    const urls = [
      d.url,
      ...(d.more || "")
        .split("\n")
        .map((v: string) => v.trim())
        .filter(Boolean),
    ];
    if (
      urls.some(
        (url) =>
          !url.startsWith(process.env.R2_PUBLIC_URL + "/" + k + "/") ||
          !url.endsWith(".pdf") ||
          url.includes(".."),
      )
    )
      return false;
  }
  if (k === "social" && !/^https:\/\//.test(d.url)) return false;
  if (
    (d.zoom && !(+d.zoom >= 1 && +d.zoom <= 1.8)) ||
    (d.houseOrder && !(Number.isInteger(+d.houseOrder) && +d.houseOrder > 0)) ||
    (d.order && !(+d.order > 0))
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
          const { error } = await client.from("tickets").insert({
            digest: digest(key),
            status: statuses[0],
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
      if (op === "staff") {
        const address = String(d.email || "")
          .trim()
          .toLowerCase();
        if (
          !roles.includes(d.role) ||
          d.role === "super_admin" ||
          !/^\S+@\S+\.\S+$/.test(address)
        )
          return bad();
        const { error } = await client.rpc("set_staff_email", {
          actor_id: actor.id,
          address,
          new_role: d.role,
        });
        if (error) return bad("ตรวจอีเมลอีกครั้ง ห้ามเปลี่ยนสิทธิ์เจ้าของจากช่องนี้");
        return done();
      }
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
      if (
        !statuses.includes(d.status) ||
        typeof d.reply !== "string" ||
        d.reply.length > 5000
      )
        return bad();
      await client
        .from(k)
        .update({ reply: d.reply, status: d.status })
        .eq("id", id)
        .throwOnError();
    } else if (Object.hasOwn(fields, k)) {
      const table = client.from("content");
      if (k === "pin" && op === "bulk") {
        if (!Array.isArray(d)||!d.length||d.length>300||!d.every(item=>valid(k,item)&&item.building===d[0].building&&item.floor===d[0].floor))return bad();
        const {data:plan}=await client.from("content").select("id").eq("kind","plan").contains("data",{building:d[0].building,floor:d[0].floor}).limit(1).throwOnError();
        if(!plan?.length)return bad("ไม่พบผัง");
        await table.insert(d.map(data=>({kind:k,data}))).throwOnError();
        await client.from("activity_logs").insert({actor:actor.id,action:"bulk pin",target:plan[0].id+" / "+d.length}).throwOnError();
        return done();
      }
      if (k === "quiz" && op !== "delete") {
        const { data: sheet } = await client
          .from("content")
          .select("id")
          .eq("kind", "sheet")
          .eq("id", d.sheetId)
          .maybeSingle()
          .throwOnError();
        if (!sheet) return bad("เลือกชีทที่มีอยู่ก่อนเพิ่มข้อสอบ");
      }
      if (k === "sheet" && op === "delete") {
        const { data: questions } = await client
          .from("content")
          .select("id")
          .eq("kind", "quiz")
          .contains("data", { sheetId: id })
          .limit(1)
          .throwOnError();
        if (questions.length) return bad("กรุณาย้ายหรือลบข้อสอบที่ผูกกับชีทนี้ก่อน");
      }
      if (op === "delete" && !["site", "policy"].includes(k))
        await table.delete().eq("kind", k).eq("id", id).throwOnError();
      else if (valid(k, d)) {
        if (id)
          await table
            .update({ data: d, updated: new Date().toISOString() })
            .eq("kind", k)
            .eq("id", id)
            .select()
            .single()
            .throwOnError();
        else if (!["site", "policy"].includes(k))
          await table.insert({ kind: k, data: d }).throwOnError();
        else return bad();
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
