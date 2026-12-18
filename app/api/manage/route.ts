import {examBatch,examLabel,keepLabel,grades} from "../../exam-sheets";
import { practiceSet } from "../../sheet-quiz";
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
  Data, Row,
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
    if (["consent", "redacted", "certified", "pinned"].includes(f)) {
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
    (!Object.hasOwn(themes, d.theme) ||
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
  for (const key of ["url", "image", "logo", "crest", "crown"])
    if (d[key] && !/^(https:\/\/[^\s]+|\/(?![\/\\])[^\s]*)$/.test(d[key]))
      return false;
  if (
    k === "site" &&
    d.video &&
    !/^https:\/\/[^\s]+\.(mp4|webm)(?:[?#][^\s]*)?$/i.test(d.video)
  )
    return false;
  if (k === "portfolio") {
    const prefix = process.env.R2_PUBLIC_URL + "/portfolio/";
    if (
      d.consent !== true || d.redacted !== true ||
      !d.image.startsWith(prefix) || !d.url.startsWith(prefix) ||
      !/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(d.image.slice(prefix.length)) ||
      !/^[a-f0-9-]+\.pdf$/i.test(d.url.slice(prefix.length))
    ) return false;
  }
  if (["sheet", "portfolio"].includes(k)) {
    const urls = [
      d.url,
      ...(d.more || "")
        .split("\n")
        .map((v: string) => v.trim())
        .filter(Boolean),
    ];
    if (k === "sheet") {
      if (d.collection!=null && ![examLabel,keepLabel].includes(d.collection)) return false;
      const quiz = practiceSet(d.practice);
      if (!quiz || quiz.some((q) => q.file > urls.length)) return false;
    }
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
    if (op === "float" || op === "myFloat") return bad("กิจกรรมปิดแล้ว", 410);
    const done = (out: Data = { ok: true }) => {
      revalidatePath("/", "layout");
      return Response.json(out);
    };
    if (["post", "vote", "replyBoard", "myPosts", "closePost"].includes(op)) {
      const person = await identity();
      if (!person) return bad("เข้าสู่ระบบด้วย Google ก่อน", 403);
      if (op === "myPosts") {
        let mine = client
          .from("posts")
          .select("id,tag,body,status,created")
          .neq("tag", "กระทง")
          .eq("author", person.id)
          .is("parent_id", null);
        if (d?.q)
          mine = mine.ilike(
            "body",
            "%" +
              String(d.q)
                .slice(0, 80)
                .replace(/[%_*\\]/g, "") +
              "%",
          );
        const n =
          Number.isInteger(d?.page) && d.page >= 0 && d.page < 10000
            ? d.page
            : 0;
        const { data } = await mine
          .order("created", { ascending: false })
          .range(10 * n, 10 * n + 10)
          .throwOnError();
        return Response.json({
          rows: data.slice(0, 10),
          more: data.length > 10,
        });
      }
      if (op === "closePost") {
        await client
          .from("posts")
          .delete()
          .eq("id", id)
          .eq("author", person.id)
          .throwOnError();
        return done();
      }
      const { data: ok } = await client
        .rpc("allow_hit", {
          k: digest(op + person.id + Math.floor(Date.now() / 600000)),
          lim: op === "post" ? 4 : 30,
        })
        .throwOnError();
      if (!ok) return bad("ส่งหลายครั้งแล้ว กรุณารอสักครู่", 429);
      if (op === "post" || op === "replyBoard") {
        const midnight =
          new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10) +
          "T00:00:00+07:00";
        const q = client
          .from("posts")
          .select("id", { head: true, count: "exact" })
          .eq("author", person.id)
          .gte("created", midnight);
        const { count } = await (
          op === "post"
            ? q.is("parent_id", null)
            : q.not("parent_id", "is", null)
        ).throwOnError();
        if ((count || 0) >= (op === "post" ? 6 : 40))
          return bad("ครบจำนวนที่ส่งได้วันนี้แล้ว", 429);
      }
      if (op === "vote") {
        if (!Number.isInteger(d?.pick)) return bad();
        const { data: counts, error } = await client.rpc("cast_vote", {
          p: id,
          actor: person.id,
          pick: d.pick,
        });
        if (error) return bad("โพลนี้ปิดแล้ว");
        const { data } = await client
          .from("poll_votes")
          .select("choice")
          .eq("post_id", id)
          .eq("voter", person.id)
          .single()
          .throwOnError();
        return done({ counts, pick: data.choice });
      }
      const body = typeof d?.body === "string" ? d.body.trim() : "";
      if (!body || !clean(body)) return bad("กรุณางดคำหยาบ ลิงก์ และข้อมูลติดต่อ");
      if (op === "replyBoard") {
        if (body.length > 180) return bad("พิมพ์ได้ไม่เกิน 180 ตัวอักษร");
        const { data: post } = await client
          .from("posts")
          .select("id,tag,author")
          .eq("id", id)
          .is("parent_id", null)
          .eq("status", "approved")
          .maybeSingle();
        if (!post || post.tag === "กระทง") return bad("ปิดการสนทนาแล้ว");
        const { data: message } = await client
          .from("posts")
          .insert({
            author: person.id,
            parent_id: id,
            tag: post.tag,
            body,
            owner_reply: post.author === person.id,
            status: "approved",
          })
          .select("id,body,created,owner_reply")
          .single()
          .throwOnError();
        return done({ message });
      }
      if (!boards.includes(d.tag) || body.length < 4 || body.length > 500)
        return bad("กรอกรายละเอียด 4–500 ตัวอักษร");
      const choices = d.tag === "โพล" ? d.choices : null;
      if (
        d.tag === "โพล" &&
        (!Array.isArray(choices) ||
          choices.length < 2 ||
          choices.length > 6 ||
          !choices.every(
            (v: unknown) =>
              typeof v === "string" &&
              v.trim() === v &&
              v.length > 0 &&
              v.length <= 60 &&
              clean(v),
          ) ||
          new Set(choices).size !== choices.length)
      )
        return bad("ระบุตัวเลือก 2–6 ข้อที่ไม่ซ้ำกัน และงดข้อมูลติดต่อ");
      let photo = null;
      if (d.photo) {
        if (
          !boards.slice(0, 2).includes(d.tag) ||
          typeof d.photo !== "string" ||
          d.photo.length > 45000 ||
          !/^data:image\/jpeg;base64,\/9j\/[a-z0-9+/]+=*$/i.test(d.photo)
        )
          return bad("ตรวจรูปอีกครั้ง");
        const jpeg = atob(d.photo.split(",")[1]);
        if (
          !jpeg.endsWith("\xff\xd9") ||
          jpeg.includes("Exif") ||
          jpeg.includes("http:")
        )
          return bad("กรุณาเลือกรูปใหม่");
        photo = d.photo;
      }
      const { error } = await client.from("posts").insert({
        author: person.id,
        tag: d.tag,
        body,
        choices,
        counts: choices?.map(() => 0),
        photo,
      });
      if (error)
        return bad(
          error.code === "23505"
            ? "แนบรูปได้ครั้งละหนึ่งประกาศ ปิดประกาศเดิมที่มีรูปก่อน"
            : "บันทึกโพสต์ไม่ได้",
        );
      return done();
    }
    if (["accounts", "moderation", "backupPage", "records"].includes(op)) {
      const person = await identity();
      const table =
        op === "accounts" ? "profiles" : op === "moderation" ? "posts" : k;
      if (
        (op === "records" && !["activity_logs", "tickets"].includes(k)) ||
        !person ||
        !["profiles", "posts", "activity_logs", "tickets"].includes(table) ||
        !can(person.role, table) ||
        (op === "backupPage" && person.role !== "super_admin")
      )
        return bad(undefined, 403);
      const n = d.page;
      if (!Number.isInteger(n) || n < 0 || n > 100000) return bad();
      const size = op === "backupPage" ? 400 : 20;
      let query = client
        .from(table)
        .select(
          op === "backupPage" && table === "posts"
            ? "id,author,tag,status,created,body,parent_id,choices,counts,design"
            : table === "tickets"
              ? "id,body,status,reply,created,submitter_id"
              : "*",
          { count: "exact" },
        );
      if (op === "accounts") {
        query =
          d.rank === "student"
            ? query.eq("role", "student")
            : d.rank === "staff"
              ? query.neq("role", "student")
              : query.eq("role", d.rank);
        if (d.search)
          query = query.ilike(
            "email",
            "%" + String(d.search).slice(0, 120).replace(/[%_]/g, "") + "%",
          );
      }
      if (op === "moderation") query = query.eq("status", d.status);
      const { data, count } = await query
        .order(table === "profiles" ? "email" : "created", {
          ascending: table === "profiles",
        })
        .order("id")
        .range(n * size, (n + 1) * size - 1)
        .throwOnError();
      return Response.json({
        rows: data,
        count,
        more: (n + 1) * size < (count || 0),
      });
    }
    if (["ticket", "lookup", "report"].includes(op)) {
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
    }
    const actor = await identity();
    if (!actor || !can(actor.role, k)) return bad(undefined, 403);
    if (op === "clearExam") {
      if (
        k !== "sheet" ||
        id ||
        d?.confirm !== examLabel ||
        typeof d.review !== "string"
      )
        return bad();
      const all: (Row & { updated: string })[] = [];
      for (let offset = 0; ; offset += 300) {
        const { data } = await client
          .from("content")
          .select("id,kind,updated,data")
          .in("kind", ["quiz", "sheet"])
          .order("id")
          .range(offset, offset + 299)
          .throwOnError();
        all.push(...data);
        if (data.length < 300) break;
      }
      const { sheets, review } = examBatch(all);
      if (!sheets.length || review !== d.review)
        return bad("รายการชีทเปลี่ยนไป กรุณาโหลดหน้าใหม่แล้วตรวจอีกครั้ง", 409);
      // Bind each deletion to the reviewed record version. Keep filters
      // below the gateway URL limit and never accept arbitrary IDs.
      if (
        sheets.some(
          (r) =>
            !/^[0-9a-f-]{36}$/i.test(r.id) ||
            !/^\d{4}-[\dT:.+Z-]+$/.test(r.updated),
        )
      )
        return bad();
      let removed = 0;
      for (let i = 0; i < sheets.length; i += 48) {
        const batch = sheets.slice(i, i + 48);
        const { data } = await client
          .from("content")
          .delete()
          .eq("kind", "sheet")
          .in("data->>grade", grades)
          .or(
            batch
              .map((r) => "and(id.eq." + r.id + ",updated.eq." + r.updated + ")")
              .join(","),
          )
          .select("id")
          .throwOnError();
        removed += data.length;
        await client
          .from("activity_logs")
          .insert({
            actor: actor.id,
            action: "clearExam sheet",
            target: data.map((r) => r.id).join(","),
          })
          .throwOnError();
        if (data.length !== batch.length)
          return bad(
            "ลบแล้ว " + removed + " รายการ ข้ามชีทที่เพิ่งแก้ไข กรุณาโหลดหน้าใหม่",
            409,
          );
      }
      return done({ ok: true, removed });
    }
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
          .update({
            status: d.status,
            ...(d.status === "rejected" ? { photo: null } : {}),
          })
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
        if (
          !Array.isArray(d) ||
          !d.length ||
          d.length > 300 ||
          !d.every(
            (item) =>
              valid(k, item) &&
              item.building === d[0].building &&
              item.floor === d[0].floor,
          )
        )
          return bad();
        const { data: plan } = await client
          .from("content")
          .select("id")
          .eq("kind", "plan")
          .contains("data", { building: d[0].building, floor: d[0].floor })
          .limit(1)
          .throwOnError();
        if (!plan?.length) return bad("ไม่พบผัง");
        await table.insert(d.map((data) => ({ kind: k, data }))).throwOnError();
        await client
          .from("activity_logs")
          .insert({
            actor: actor.id,
            action: "bulk pin",
            target: plan[0].id + " / " + d.length,
          })
          .throwOnError();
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
