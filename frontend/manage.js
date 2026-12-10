import * as db from "./client.js";
import { school, labels, themes, esc, settings } from "./data.js";
import { render, note, media } from "./app.js";
const board = ["lost", "found", "team"];
const staff = () =>
  ["root", "owner", "editor", "moderator", "demo"].includes(db.role);
const field = (name, label, value = "", extra = "") =>
  "<label>" +
  label +
  '<input name="' +
  name +
  '" value="' +
  esc(value) +
  '" ' +
  extra +
  "></label>";
const area = (name, label, value = "") =>
  "<label>" +
  label +
  '<textarea maxlength="12000" name="' +
  name +
  '">' +
  esc(value) +
  "</textarea></label>";
const opts = (list, current) =>
  list
    .map(
      ([k, n]) =>
        '<option value="' +
        esc(k) +
        '" ' +
        (current === k ? "selected" : "") +
        ">" +
        esc(n) +
        "</option>",
    )
    .join("");
const access = () =>
  '<button type="button" data-login>เข้าสู่ระบบด้วย Google</button>';
const rows = () =>
  db.entries().filter((v) => db.role !== "moderator" || board.includes(v.kind));
export function dashboard() {
  if (!staff())
    return (
      '<h1>พื้นที่จัดการเว็บ</h1><div class="panel">' +
      (db.role === "student"
        ? "<p>บัญชีนี้มีสิทธิ์นักเรียน สามารถส่งโพสต์ในบอร์ดคอมมูนิตี้ได้</p><button data-out>ออกจากระบบ</button>"
        : access()) +
      ' <button id="demo" class="light">ทดลองแก้ในเครื่องนี้</button><p>โหมดทดลองเก็บข้อมูลในเบราว์เซอร์ของคุณ สำหรับข้อมูลที่เพื่อนเห็นร่วมกันให้ใช้บัญชีผู้ดูแล</p></div>'
    );
  const role = {
    root: "ผู้ดูแลหลัก",
    owner: "ผู้ดูแลสูงสุด",
    editor: "บรรณาธิการ",
    moderator: "ผู้ดูแลบอร์ด",
    demo: "ผู้ทดลอง",
  }[db.role];
  return (
    "<h1>จัดการเว็บไซต์</h1><p>" +
    role +
    '</p><div class="actions"><a class="btn" href="#edit/new">＋ เพิ่มรายการ</a>' +
    (db.role !== "moderator"
      ? '<a class="btn light" href="#edit/' +
        (db.entries().find((v) => v.kind === "site")?.id || "site") +
        '">โลโก้และธีม</a>'
      : "") +
    '<button data-out class="light">ออกจากระบบ</button></div><div class="grid">' +
    rows()
      .map(
        (v) =>
          '<article class="card"><small>' +
          labels[v.kind] +
          " · " +
          (v.published ? "เผยแพร่" : "รอตรวจ") +
          "</small><h3>" +
          esc(v.title) +
          '</h3><a class="btn light" href="#edit/' +
          v.id +
          '">แก้ไข</a></article>',
      )
      .join("") +
    "</div>" +
    (["root", "owner"].includes(db.role)
      ? '<section class="panel"><h2>สิทธิ์ผู้ดูแล</h2><form id="members">' +
        field("email", "อีเมล Google", "", 'required type="email"') +
        '<label>ระดับ<select name="level">' +
        opts([
          ["moderator", "ผู้ดูแลบอร์ด"],
          ["editor", "บรรณาธิการ"],
          ...(db.role === "root" ? [["owner", "ผู้ดูแลสูงสุด"]] : []),
        ]) +
        '</select></label><button>บันทึกสิทธิ์</button></form><div id="memberlist"></div></section>'
      : "")
  );
}
function form(kind, v = {}, student = false) {
  const cfg = settings(v),
    site = kind === "site",
    quiz = kind === "quiz";
  let categoryLabel =
    {
      map: "อาคาร / ชั้น",
      person: "ฝ่ายบริหาร / ตำแหน่ง / คณะสี",
      portfolio: "สายการเรียน / คณะ",
      sheet: "รายวิชา",
      quiz: "รายวิชา",
      camp: "ในโรงเรียน / นอกโรงเรียน",
    }[kind] || "หมวดหมู่";
  return (
    '<form id="record" data-kind="' +
    kind +
    '" data-id="' +
    (v.id || "") +
    '">' +
    field(
      "title",
      site ? "ชื่อโรงเรียน" : "ชื่อเรื่อง",
      v.title || (site ? school : ""),
      'required maxlength="180"',
    ) +
    (site
      ? '<label>ธีม<select name="category">' +
        opts(
          Object.keys(themes).map((t) => [t, t]),
          v.category,
        ) +
        "</select></label>" +
        field(
          "hero",
          "สีพื้นธีมกำหนดเอง เช่น #182b43",
          cfg.hero,
          'pattern="#[a-fA-F0-9]{6}"',
        ) +
        field(
          "accent",
          "สีเน้นกำหนดเอง เช่น #c3ff90",
          cfg.accent,
          'pattern="#[a-fA-F0-9]{6}"',
        ) +
        field("heroTitle", "หัวเรื่องหน้าแรก", cfg.heroTitle) +
        field("subtitle", "คำโปรยหน้าแรก", cfg.subtitle) +
        field("status", "สถานะเว็บไซต์", cfg.status) +
        field("cover", "ลิงก์ภาพพื้นหลัง HTTPS", cfg.cover, 'type="url"')
      : (["template", "page"].includes(kind)
          ? '<label>รูปแบบหน้า<select name="category">' +
            opts(
              ["บทความ", "โปสเตอร์", "ภาพคู่ข้อความ"].map((t) => [t, t]),
              v.category,
            ) +
            "</select></label>"
          : field("category", categoryLabel, v.category, 'maxlength="120"')) +
        area(
          "body",
          quiz
            ? "คำถามบรรทัดแรก ตามด้วยตัวเลือกบรรทัดละข้อ ใส่ * นำหน้าคำตอบที่ถูก"
            : student
              ? "รายละเอียด จุดนัดรับ หรือช่องทางติดต่อที่ยินดีเผยแพร่"
              : "รายละเอียด",
          v.body,
        ) +
        field(
          "url",
          "ลิงก์ HTTPS เช่น ใบสมัคร เกม หรือช่องทางติดต่อ",
          v.url,
          'type="url" pattern="https://.*"',
        )) +
    "<label>" +
    (site ? "รูปโลโก้สภา" : "แนบรูป / QR หรือเอกสาร") +
    '<input type="file" name="file" accept="' +
    (board.includes(kind) || site
      ? "image/png,image/jpeg"
      : "image/png,image/jpeg,application/pdf") +
    '"></label>' +
    (v.media ? '<div id="attachment"></div>' : "") +
    (!student
      ? '<label>สถานะ<select name="published">' +
        opts(
          [
            ["true", "เผยแพร่"],
            ["false", "ฉบับร่าง / รอตรวจ"],
          ],
          String(v.published ?? true),
        ) +
        "</select></label>"
      : "") +
    "<button>" +
    (student ? "ส่งให้ผู้ดูแลตรวจ" : "บันทึก") +
    '</button><output aria-live="polite"></output></form>'
  );
}
export function postForm(k) {
  return (
    '<div class="panel"><h2>ลงโพสต์' +
    labels[k] +
    "</h2>" +
    (db.role === "guest" ? access() : form(k, {}, true)) +
    "</div>"
  );
}
export function editor(id) {
  if (!staff()) return dashboard();
  const v = rows().find((x) => x.id === id);
  if (!v && !["new", "site"].includes(id)) return "<p>ไม่พบรายการ</p>";
  if (id === "site" && db.role === "moderator") return dashboard();
  const k =
    v?.kind ||
    (id === "site" ? "site" : db.role === "moderator" ? "lost" : "sheet");
  return (
    '<a class="back" href="#admin">← กลับหน้าจัดการ</a><h1>' +
    (v ? "แก้ไขรายการ" : "เพิ่มรายการ") +
    '</h1><div class="panel">' +
    (!v && id === "new"
      ? '<label>ประเภท<select id="kind">' +
        opts(
          Object.entries(labels).filter(([x]) =>
            db.role === "moderator" ? board.includes(x) : x !== "site",
          ),
          k,
        ) +
        "</select></label>"
      : "") +
    '<div id="fields">' +
    form(k, v) +
    "</div></div>" +
    (v ? '<button id="delete" data-id="' + v.id + '">ลบรายการ</button>' : "")
  );
}
const run = (fn) => async (e) => {
  try {
    await fn(e);
  } catch (ex) {
    note(ex.message || "ทำรายการไม่สำเร็จ");
  }
};
function bindForm() {
  const f = document.querySelector("#record");
  if (!f) return;
  f.onsubmit = run(async (e) => {
    e.preventDefault();
    const d = new FormData(f),
      kind = f.dataset.kind,
      s = f.querySelector("button"),
      out = f.querySelector("output");
    s.disabled = true;
    try {
      let v = {
        id: f.dataset.id,
        kind,
        title: d.get("title").trim(),
        category: d.get("category") || "",
        body: d.get("body") || "",
        url: d.get("url") || "",
        published: d.get("published") === "true",
      };
      if (kind === "site")
        v.body = JSON.stringify(
          Object.fromEntries(
            ["heroTitle", "subtitle", "status", "cover", "hero", "accent"].map(
              (n) => [n, d.get(n)],
            ),
          ),
        );
      if (kind === "quiz") {
        let [q, ...a] = v.body.trim().split("\n");
        if (
          !q ||
          a.filter((x) => x.trim()).length < 2 ||
          a.filter((x) => x.startsWith("*")).length !== 1
        )
          throw Error(
            "ควิซต้องมีคำถาม อย่างน้อยสองตัวเลือก และคำตอบที่ถูกหนึ่งข้อ",
          );
      }
      await db.save(v, d.get("file"), f);
      if (location.hash.startsWith("#edit/")) location.hash = "admin";
      else {
        f.reset();
        render();
      }
      note(v.published ? "เผยแพร่แล้ว" : "บันทึกฉบับร่าง / รอตรวจแล้ว");
    } catch (ex) {
      out.textContent = ex.message;
    } finally {
      s.disabled = false;
    }
  });
}
export function bindAdmin() {
  document
    .querySelectorAll("[data-login]")
    .forEach((b) => (b.onclick = run(db.login)));
  document
    .querySelectorAll("[data-out]")
    .forEach((b) => (b.onclick = db.logout));
  const demo = document.querySelector("#demo");
  if (demo) demo.onclick = db.sandbox;
  const sel = document.querySelector("#kind");
  if (sel)
    sel.onchange = () => {
      let templates = db.entries().filter((v) => v.kind === "template");
      document.querySelector("#fields").innerHTML =
        (sel.value === "page" && templates.length
          ? '<label>เริ่มจากเทมเพลต<select id="template"><option value="">หน้าว่าง</option>' +
            opts(templates.map((x) => [x.id, x.title])) +
            "</select></label>"
          : "") +
        '<div id="draft">' +
        form(sel.value) +
        "</div>";
      const t = document.querySelector("#template");
      if (t)
        t.onchange = () => {
          let v = templates.find((v) => v.id === t.value);
          document.querySelector("#draft").innerHTML = form("page", {
            ...v,
            id: "",
            published: false,
          });
          bindForm();
        };
      bindForm();
    };
  const del = document.querySelector("#delete");
  if (del)
    del.onclick = run(async () => {
      if (confirm("ยืนยันลบรายการนี้?")) {
        await db.remove(del.dataset.id);
        location.hash = "admin";
      }
    });
  const mem = document.querySelector("#members");
  if (mem) {
    const draw = async (list) => {
      document.querySelector("#memberlist").innerHTML = list
        .map(
          (v) =>
            "<p>" +
            esc(v.email) +
            " · " +
            esc(v.rank) +
            ' <button data-remove="' +
            esc(v.email) +
            '">ถอนสิทธิ์</button></p>',
        )
        .join("");
      document.querySelectorAll("[data-remove]").forEach(
        (b) =>
          (b.onclick = run(async () => {
            if (confirm("ยืนยันถอนสิทธิ์บัญชีนี้?"))
              await draw(await db.members("remove", b.dataset.remove));
          })),
      );
    };
    db.members("list")
      .then(draw)
      .catch((e) => note(e.message));
    mem.onsubmit = run(async (e) => {
      e.preventDefault();
      await draw(await db.members("save", mem.email.value, mem.level.value));
      mem.reset();
    });
  }
  const attachment = document.querySelector("#attachment");
  if (attachment) {
    let v = rows().find(
      (x) => x.id === document.querySelector("#record").dataset.id,
    );
    if (v?.media && media(v.media))
      attachment.innerHTML =
        '<button type="button" id="showfile">ดูไฟล์แนบ</button>';
    let b = document.querySelector("#showfile");
    if (b)
      b.onclick = run(async () => {
        const url = await db.attachment(v.media);
        attachment.innerHTML = "";
        let a = document.createElement("a");
        a.href = url;
        a.textContent = "เปิดไฟล์แนบ →";
        a.target = "_blank";
        a.rel = "noopener";
        attachment.append(a);
      });
  }
  bindForm();
}
