"use client";
import {
  Trash2,
  Save,
  UserPlus,
  ShieldCheck,
  Palette,
  CalendarDays,
  UsersRound,
  BookOpen,
  MapPinned,
  MessagesSquare,
  CircleHelp,
  LayoutDashboard,
  UploadCloud,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { portfolioQuery } from "./portfolio-search";
import { Portrait } from "./portrait";
import { useState, useEffect, useRef } from "react";
import {
  Row,
  Data,
  roles,
  copyLabels,
  fields,
  editors,
  can,
  required,
  statuses,
} from "./model";
import { api, login } from "./client";
import docs from "./docs.json";
import { interests } from "./topics";
import { themes } from "./seasons";
import { BulkPins } from "./bulk-pins";
import {examBatch,examLabel,keepLabel,isExam,grades} from "./exam-sheets";
import BulkSheets from "./bulk-sheets";
import { practiceSet, maxPractice } from "./sheet-quiz";
import { readSheets, sheetDetails } from "./sheet-import";
import { Plan } from "./tools";
const labels: Data = {
  ...copyLabels,
  hero: "หัวข้อบนภาพปก",
  webTitle: "ชื่อเว็บไซต์บนแท็บ",
  subtitle: "ข้อความใต้โลโก้",
  crest: "ตรา สก. บนภาพปก",
  crown: "พระเกี้ยวบนภาพปก",
  terms: "ข้อกำหนดการใช้งาน",
  guide: "คู่มือการใช้งาน",
  collection: "รอบสอบ · เลือกเก็บไว้สำหรับชีทติวและเอกสารอื่น",
  sheetId: "ชีทที่ใช้กับข้อนี้",
  more: "PDF เพิ่มเติม เรียงตามลำดับการอ่าน",
  order: "ลำดับคน · เลข 1 อยู่บนสุด",
  room: "ชั้น / ห้อง",
  houseOrder: "ลำดับคณะสี",
  zoom: "ขยายภาพจากด้านบน 1 ถึง 1.8 เท่า",
  position: "ตำแหน่ง",
  benefits: "รายการบริการ แยกบรรทัดละข้อ",
  title: "หัวข้อ / ชื่อ",
  name: "ชื่อย่อ",
  school: "โรงเรียน",
  body: "เนื้อหา / คำถาม",
  headline: "คำโปรยตัวใหญ่บนหน้าปก (เว้นว่างเพื่อใช้ Your Voice. Our School.)",
  video: "คลิปพื้นหลังหน้าแรก (ไม่บังคับ)",
  image: "ภาพ",
  logo: "โลโก้",
  color: "สีหลัก",
  theme: "ธีม",
  start: "เริ่มธีม",
  end: "สิ้นสุด",
  contact: "ติดต่อ",
  url: "ลิงก์",
  privacy: "นโยบาย PDPA",
  date: "วันที่ / วันปิดรับ",
  tag: "ประเภท",
  dep: "ฝ่าย / คณะสี",
  year: "ปีการศึกษา",
  subject: "วิชา",
  grade: "ชั้นเรียน",
  pinned: "ปักหมุดบนหน้าแรก",
  certified: "วิชาการรับรอง",
  choices: "ตัวเลือก ข้อละหนึ่งบรรทัด",
  answer: "ข้อถูก เริ่มจาก 1",
  explain: "เฉลย",
  track: "แผนการเรียน",
  university: "มหาวิทยาลัยที่สอบติด",
  faculty: "คณะที่สอบติด",
  consent: "ได้รับความยินยอมเผยแพร่ตาม PDPA แล้ว",
  redacted: "ปิดบังชื่อ ใบหน้า เบอร์ อีเมล และข้อมูลส่วนตัวใน PDF และรูปปกแล้ว",
  building: "อาคาร",
  floor: "ชั้น",
  x: "ตำแหน่ง X (%)",
  y: "ตำแหน่ง Y (%)",
};
function backup(obj: Data, csv: boolean) {
  const quote = (s: string) =>
    '"' + (/^[=+@\-\t\r]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  const content = csv
    ? "\uFEFFtable,record\r\n" +
      Object.entries(obj)
        .flatMap(([k, v]) =>
          v.map((r: Data) => quote(k) + "," + quote(JSON.stringify(r))),
        )
        .join("\r\n")
    : JSON.stringify(obj, null, 2);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([content], { type: csv ? "text/csv" : "application/json" }),
  );
  a.download = "SCNTUN." + (csv ? "csv" : "json");
  a.click();
  URL.revokeObjectURL(a.href);
}
async function change(payload: Data) {
  const result = await api(payload);
  if (result) window.dispatchEvent(new Event("scntun:saved"));
  return !!result;
}
const ranks: Record<string, string> = {
  super_admin: "เจ้าของเว็บ",
  president: "ประธานสภา",
  pr_admin: "ประชาสัมพันธ์",
  academic_admin: "วิชาการ",
  activity_admin: "กิจกรรม",
  board_mod: "ผู้ดูแลบอร์ด",
  advisor: "ครูที่ปรึกษา",
  student: "นักเรียน",
};
const modules = [
  ["เว็บไซต์", Palette, ["site", "social", "policy"]],
  ["ข่าวและกิจกรรม", CalendarDays, ["news", "event", "camp"]],
  ["ทำเนียบ", UsersRound, ["person", "house"]],
  ["ห้องเรียน", BookOpen, ["sheet", "quiz", "subject", "portfolio"]],
  ["แผนที่โรงเรียน", MapPinned, ["plan", "pin"]],
  ["รับฟังนักเรียน", MessagesSquare, ["posts", "tickets"]],
  ["ข้อมูลและสิทธิ์", ShieldCheck, ["profiles", "analytics", "activity_logs"]],
] as const;
const tips: Record<string, string> = {
  site: "เลือกส่วนที่จะแก้ เปลี่ยนรูปหรือพิมพ์ข้อความใหม่ เลือกธีมและวันที่ถ้าต้องการตั้งเวลาล่วงหน้า",
  social: "ใส่ชื่อช่องทางและลิงก์ HTTPS ของสภา รายการจะอยู่ท้ายเว็บและหน้าติดต่อ",
  policy: "เลือกบริการจากรายการ แก้ชื่อ คำอธิบาย และภาพได้โดยลิงก์เดิมยังใช้ได้",
  person:
    "เลือกกลุ่มและปี ใส่ลำดับ 1 ให้คนที่อยู่บนสุด ตามด้วย 2 และ 3 ในแถวถัดไป ใช้ภาพโปร่งใสที่ได้รับอนุญาต",
  house:
    "ใช้ชื่อสีเดียวกันทั้งกลุ่ม ใส่ลำดับคณะสีที่ประธานเพื่อเรียงกลุ่ม ใส่ลำดับคนเป็น 1 ให้ประธาน ตามด้วยสมาชิกแถวละสามคน",
  sheet:
    "วาง PDF แล้วตรวจชื่อ วิชา ชั้น และคำถามที่เว็บเตรียมให้ ลบข้อที่ไม่ต้องการก่อนบันทึก เพิ่มข้อสอบเองได้อีกที่เมนูข้อสอบ",
  quiz: "เลือกชีท พิมพ์ตัวเลือกแยกบรรทัด ใส่เลขตัวเลือกที่ถูก เริ่มที่ 1 แล้วใส่เฉลย",
  subject: "เพิ่มวิชาที่ต้องใช้ ชื่อจะแสดงในตัวเลือกตอนลงชีท",
  portfolio:
    "ยืนยันทั้งสองข้อก่อนเลือกไฟล์ จากนั้นอัปโหลด PDF และรูปปก กดบันทึกเพื่อแสดงพอร์ตบนเว็บไซต์",
  profiles:
    "เพิ่มอีเมลที่ใช้กับ Google และเลือกบทบาทได้ล่วงหน้า เมื่อเข้าสู่ระบบครั้งแรกบัญชีจะได้รับสิทธิ์ เลือกนักเรียนเพื่อถอดสิทธิ์ โอนเจ้าของได้เฉพาะบัญชีที่เคยเข้าใช้แล้ว",
  analytics: "ดูจำนวนรายการและบัญชีที่ระบบบันทึกไว้",
  activity_logs: "ดูประวัติการจัดการข้อมูล เรียงจากล่าสุด รายการแก้ไขไม่ได้",
  tickets:
    "เก็บรายละเอียดไว้เฉพาะผู้รับผิดชอบ ตรวจสอบก่อนเปลี่ยนสถานะ ผู้ส่งอ่านคำตอบด้วยรหัสติดตาม",
  posts:
    "ตรวจคำหยาบ ข้อมูลส่วนตัว และความปลอดภัยก่อนอนุมัติ รายการที่มีคนรายงานจะถูกซ่อนไว้ก่อน",
  plan: "ใส่ชื่ออาคารและชั้น อัปโหลดแผนผังแล้วบันทึกก่อนเพิ่มหมุด",
  pin: "ใส่อาคารและชั้นให้ตรงกับผัง แตะตำแหน่งห้องในภาพ แล้วตรวจเลขห้องก่อนบันทึก",
  news: "เลือกประกาศหรือเพิ่มรายการ ติ๊ก “ปักหมุดบนหน้าแรก” แล้วบันทึก หน้าแรกแสดง 4 รายการ เรียงประกาศที่ปักหมุดตามวันที่ก่อน แล้วเติมด้วยประกาศล่าสุด",
  event:
    "เพิ่มเฉพาะกิจกรรมของโรงเรียน หากจัดวันเดียวเลือกวันเริ่มและวันจบเป็นวันเดียวกัน ระบบดึงวันหยุดไทยให้แล้ว",
  camp: "เลือกประเภท ค่าย กิจกรรม หรือการแข่งขัน เพื่อให้รายการอยู่ในหมวดที่ต้องการ ระบุวิชาในชื่อหรือรายละเอียดเพื่อให้ค้นหาได้",
};
function Staff({ invites }: { invites: Data[] }) {
  return (
    <div className="panel">
      <h3>ให้สิทธิ์ด้วยอีเมล Google</h3>
      <p>เพิ่มได้ก่อนเจ้าตัวเข้าสู่ระบบ ไม่ส่งอีเมลเชิญ</p>
      <form
        className="staff-form"
        onSubmit={(e) => {
          e.preventDefault();
          const d = Object.fromEntries(new FormData(e.currentTarget));
          if (
            confirm(
              "ยืนยันเปลี่ยนสิทธิ์ " + d.email + " เป็น " + ranks[String(d.role)] + "?",
            )
          )
            change({ op: "staff", k: "profiles", d });
        }}
      >
        <label>
          อีเมล
          <input
            name="email"
            type="email"
            required
            autoComplete="off"
            placeholder="name@example.com"
          />
        </label>
        <label>
          บทบาท
          <select name="role" required defaultValue="">
            <option value="">เลือกบทบาท</option>
            {roles
              .filter((r) => r !== "super_admin")
              .map((r) => (
                <option key={r} value={r}>
                  {ranks[r]}
                </option>
              ))}
          </select>
        </label>
        <button className="btn">
          <UserPlus size={17} /> บันทึกสิทธิ์
        </button>
      </form>
      {invites.map((inv) => (
        <div key={inv.email} className="between pending-staff">
          <div>
            {inv.email}
            <small>{ranks[inv.role]} · รอเข้าสู่ระบบครั้งแรก</small>
          </div>
          <button
            className="danger"
            onClick={() =>
              confirm("ยกเลิกสิทธิ์ของ " + inv.email + "?") &&
              change({
                op: "staff",
                k: "profiles",
                d: { email: inv.email, role: "student" },
              })
            }
          >
            <Trash2 size={16} />
            ยกเลิก
          </button>
        </div>
      ))}
    </div>
  );
}
const siteParts = [
  [
    "ชื่อและรูปภาพ",
    "title name school body hero headline webTitle subtitle image video logo crest crown",
  ],
  ["ธีมและสี", "theme color start end"],
  ["ติดต่อ", "contact url"],
  ["ข้อความในเมนู", Object.keys(copyLabels).join(" ")],
  ["คู่มือและข้อตกลง", "guide privacy terms"],
];
const rooms = Array.from(
  { length: 120 },
  (_, i) => "ม." + (1 + Math.floor(i / 20)) + "/" + (1 + (i % 20)),
);
const exams = [
  "สอวน.คอม",
  "สอวน.คณิต",
  "สอวน.ฟิสิกส์",
  "สอวน.เคมี",
  "สอวน.ชีววิทยา",
  "TGAT",
  "TPAT",
  "A-Level",
];
function ExamReset({ rows }: { rows: Row[] }) {
  const { sheets, blocked, review } = examBatch(rows);
  const [approved, setApproved] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, report] = useState("");
  const lock = useRef(false);
  async function clear() {
    if (lock.current || !sheets.length || approved !== review) return;
    lock.current = true;
    setBusy(true);
    report("");
    try {
      const result = await api({
        op: "clearExam",
        k: "sheet",
        d: { review, confirm: examLabel },
      });
      if (result) {
        report("ลบสรุปก่อนสอบแล้ว " + result.removed + " รายการ");
        window.dispatchEvent(new Event("scntun:saved"));
      }
    } finally {
      lock.current = false;
      setBusy(false);
      setApproved("");
    }
  }
  return (
    <section className="panel mb-4">
      <h2>เปลี่ยนรอบสอบ ม.1–6</h2>
      <p>
        ลบจากคลังเฉพาะสรุปก่อนสอบและแบบฝึกหัดในชีท เก็บไฟล์ต้นฉบับ ชีทติว
        และชีทที่เลือกเก็บข้ามรอบไว้
      </p>
      {blocked > 0 && (
        <p>ข้าม {blocked} ชีทที่ผูกกับข้อสอบแยก หากต้องการลบให้ย้ายข้อสอบก่อน</p>
      )}
      <details
        onToggle={(e) => {
          if (!e.currentTarget.open) setApproved("");
        }}
      >
        <summary style={{ cursor: "pointer", fontWeight: 700 }}>
          ตรวจรายการก่อนลบ ({sheets.length} ชีท)
        </summary>
        <div style={{ maxHeight: 240, overflow: "auto", margin: "12px 0" }}>
          {grades.map((g) => {
            const group = sheets.filter((s) => s.data.grade === g);
            return (
              <p key={g}>
                <b>
                  {g} · {group.length} ชีท
                </b>{" "}
                {group.map((s) => s.data.title).join(" · ")}
              </p>
            );
          })}
        </div>
        {!!sheets.length && (
          <>
            <button
              className="btn"
              disabled={busy}
              onClick={() => backup({ sheet: sheets }, false)}
            >
              สำรองรายการและลิงก์ PDF
            </button>
            <label
              style={{
                display: "flex",
                gap: 8,
                alignItems: "center",
                margin: "16px 0",
              }}
            >
              <input
                style={{ width: "auto" }}
                type="checkbox"
                disabled={busy}
                checked={approved === review}
                onChange={(e) => setApproved(e.target.checked ? review : "")}
              />
              ยืนยันลบ {sheets.length} ชีทตามรายการนี้ ออกจากคลังแล้วกู้คืนอัตโนมัติไม่ได้
            </label>
            <button
              className="btn"
              style={{
                background: "#a02831",
                color: "white",
                opacity: busy || approved !== review ? 0.5 : 1,
              }}
              disabled={busy || approved !== review}
              onClick={clear}
            >
              <Trash2 size={17} />
              {busy ? "กำลังลบ…" : "ลบสรุปก่อนสอบ ม.1–6"}
            </button>
          </>
        )}
      </details>
      <p role="status">{message}</p>
    </section>
  );
}
function Editor({ k, rows, year, selectEditor }: { k: string; rows: Row[]; year: number; selectEditor: (key: string) => void }) {
  const first = rows.find((r) => r.kind === k);
  const defaults =
    k === "site"
      ? { ...copyLabels, ...docs, ...first?.data }
      : k==="sheet" ? {collection:keepLabel} : { year: String(year) };
  const form = useRef<HTMLFormElement>(null);
  const [linksOpen, toggleLinks] = useState(false);
  const [part, section] = useState(0),
    [invalid, mark] = useState(false),
    [search, query] = useState("");
  const [id, I] = useState(k === "site" ? first?.id || "" : ""),
    [d, D] = useState<Data>(defaults),
    [busy, B] = useState(false),
    [over, drag] = useState(""),
    [uploadNote, notify] = useState({ key: "", message: "", error: false });
  const matchesPortfolio = portfolioQuery(search);
  const list = rows.filter((r) => r.kind === k),
    keys = fields[k].split(" ");
  const options: Data = {
    collection: [keepLabel,examLabel],
    theme: Object.keys(themes),
    ...(k === "person" ? { tag: ["สภา", "บริหาร"] } : {}),
  };
  function edit(data: Data, id = "") {
    if (busy) return;
    I(id);
    toggleLinks(false);
    D(k==="sheet" ? {...data,collection:isExam(id,data)?examLabel:keepLabel} : data);
    mark(false);
    notify({ key: "", message: "", error: false });
    section(0);
    requestAnimationFrame(() =>
      form.current?.scrollIntoView({ block: "start", behavior: "smooth" }),
    );
  }
  const choices: Record<string, string[]> = {
    room: rooms,
    grade: [
      "ทุกชั้น",
      ...Array.from({ length: 6 }, (_, i) => "ม." + (i + 1)),
      "ม.ต้น",
      "ม.ปลาย",
      ...rooms,
    ],
    subject: [
      ...rows.filter((r) => r.kind === "subject").map((r) => r.data.title),
      ...exams,
    ],
    dep: rows.filter((r) => r.kind === k).map((r) => r.data.dep),
    tag:
      k === "camp"
        ? ["ค่าย", "กิจกรรม", "การแข่งขัน", ...interests]
        : k === "event"
          ? ["กิจกรรมโรงเรียน", "กีฬาสี", "สอบ", "TCAS"]
          : ["ข่าวสภา", "ประกาศ", "กิจกรรม"],
    building: rows.filter((r) => r.kind === "plan").map((r) => r.data.building),
    floor: rows.filter((r) => r.kind === "plan").map((r) => r.data.floor),
    position:
      k === "house"
        ? ["ประธานสี", "รองประธานสี", "ประธานฟุตบอล", "เลขานุการ", "สมาชิก"]
        : ["ผู้อำนวยการ", "รองผู้อำนวยการ", "ประธานสภา", "รองประธานสภา", "กรรมการ"],
    year: [String(year), String(year - 1), String(year - 2)],
  };
  const practice = practiceSet(d.practice) || [];
  const pdfLinks = [d.url, ...(d.more || "").split("\n")]
    .map((v) => v?.trim())
    .filter(Boolean);
  async function rebuildPractice() {
    if (busy || !pdfLinks.length) return;
    B(true);
    notify({ key: "sheet", message: "กำลังอ่านเอกสาร…", error: false });
    try {
      const { questions } = await readSheets(pdfLinks, 0, [d.subject,d.grade].join(" "));
      if (!questions.length) throw Error();
      D((prev) => ({ ...prev, practice: JSON.stringify(questions) }));
      notify({
        key: "sheet",
        message: "ตรวจคำถามแล้วกดบันทึกเพื่อใช้ชุดใหม่",
        error: false,
      });
    } catch {
      notify({
        key: "sheet",
        message:
          "อ่านเนื้อหาได้ไม่พอสำหรับควิซ ลองใช้ PDF ที่เลือกข้อความได้ หรือเพิ่มข้อสอบเอง",
        error: true,
      });
    } finally {
      B(false);
    }
  }
  async function send(file: File) {
    const res = await fetch("/api/upload/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: k, size: file.size, type: file.type }),
    });
    if (!res.ok)
      throw Error(
        res.status === 403
          ? "ตรวจสิทธิ์อัปโหลดและชนิดไฟล์"
          : "ขอลิงก์อัปโหลดไม่สำเร็จ (" + res.status + ")",
      );
    const { signed, url } = await res.json();
    const uploaded = await fetch(signed, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!uploaded.ok)
      throw Error("ส่งไฟล์ไป R2 ไม่สำเร็จ (" + uploaded.status + ")");
    return url;
  }
  async function upload(files: File[], key: string) {
    if (
      busy ||
      !files.length ||
      (k === "portfolio" && !(d.consent && d.redacted))
    )
      return;
    const pdf = ["url", "more"].includes(key);
    if (k === "sheet" && key === "more" && !d.url) key = "url";
    const video = key === "video";
    const fail = (message: string) =>
      notify({ key: k === "sheet" ? "sheet" : key, message, error: true });
    if (files.length > 1 && k !== "sheet") return fail("เลือกครั้งละ 1 ไฟล์");
    if (files.some((file) => !file.size || file.size > 104857600))
      return fail("แต่ละไฟล์ต้องมีข้อมูลและขนาดไม่เกิน 100 MB");
    if (
      files.some((file) =>
        video
          ? !["video/mp4", "video/webm"].includes(file.type)
          : pdf
            ? file.type !== "application/pdf"
            : !["image/png", "image/jpeg", "image/webp"].includes(file.type),
      )
    )
      return fail(
        video
          ? "ใช้คลิป MP4 หรือ WebM เท่านั้น"
          : pdf
            ? "ใช้ไฟล์ PDF เท่านั้น"
            : "ใช้รูป PNG, JPG หรือ WebP",
      );
    B(true);
    notify({
      key: k === "sheet" ? "sheet" : key,
      message: "กำลังอัปโหลด " + files.length + " ไฟล์…",
      error: false,
    });
    try {
      const urls: string[] = [];
      for (let n = 0; n < files.length; n += 3)
        urls.push(...(await Promise.all(files.slice(n, n + 3).map(send))));
      if (k === "sheet") {
        notify({
          key: "sheet",
          message: "อัปโหลดแล้ว กำลังอ่านเนื้อหาเพื่อทำควิซ…",
          error: false,
        });
        const append = key === "more";
        const offset = append ? pdfLinks.length : 0;
        const scan = await readSheets(files, offset, [d.subject,d.grade].join(" ")).catch(() => ({
          questions: [],
          summary: "",
          failed: files.length,
          incomplete: files.length,
        }));
        const guessed = sheetDetails(
          files[0].name,
          scan.summary,
          choices.subject,
        );
        const questions = [
          ...(append ? practice : []),
          ...scan.questions,
        ].slice(0, maxPractice);
        D((prev) => ({
          ...prev,
          title: prev.title || guessed.title,
          subject: prev.subject || guessed.subject,
          grade: prev.grade || guessed.grade,
          url: append ? prev.url : urls[0],
          more: append
            ? [prev.more, ...urls].filter(Boolean).join("\n")
            : [...urls.slice(1), prev.more].filter(Boolean).join("\n"),
          practice: JSON.stringify(questions),
        }));
        notify({
          key: "sheet",
          message:
            "อัปโหลดแล้ว " +
            files.length +
            " ไฟล์ · " +
            (scan.questions.length &&
            questions.length > (append ? practice.length : 0)
              ? "มีควิซ " + questions.length + " ข้อ ตรวจแล้วกดบันทึก" +
                (scan.incomplete ? " · บางไฟล์สร้างโจทย์ไม่ครบ 10 ข้อ" : "") +
                (questions.length === maxPractice ? " · ครบ 60 ข้อแล้ว กรุณาแยกชีทสำหรับไฟล์ถัดไป" : "")
              : questions.length
                ? "เก็บควิซเดิมไว้แล้ว กดสร้างใหม่เพื่ออ่านรวมทุกไฟล์"
                : "ยังสร้างไม่ครบ 10 ข้อ ลองสร้างใหม่หรือใช้ PDF ที่เลือกข้อความได้") +
            (scan.failed
              ? " · เปิดอ่านไม่ได้ " + scan.failed + " ไฟล์ โปรดตรวจ PDF ก่อนบันทึก"
              : ""),
          error: scan.failed > 0,
        });
        return;
      }
      D((prev) =>
        key === "more"
          ? { ...prev, more: [prev.more, ...urls].filter(Boolean).join("\n") }
          : {
              ...prev,
              ...(k === "portfolio" && key === "url" && !prev.title
                ? { title: files[0].name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim() }
                : {}),
              [key]: urls[0],
              ...(urls.length > 1
                ? {
                    more: [...urls.slice(1), prev.more]
                      .filter(Boolean)
                      .join("\n"),
                  }
                : {}),
            },
      );
      notify({
        key,
        message: "อัปโหลดแล้ว " + files.length + " ไฟล์ กดบันทึกเพื่อเผยแพร่",
        error: false,
      });
    } catch (error) {
      fail(
        error instanceof TypeError
          ? "เชื่อมต่อพื้นที่เก็บไฟล์ไม่ได้ ตรวจเครือข่ายแล้วลองอีกครั้ง"
          : error instanceof Error
            ? error.message
            : "อัปโหลดไม่สำเร็จ",
      );
    } finally {
      B(false);
    }
  }
  return (
    <div className={"edit-work editor-" + k}>
      {k !== "site" && (
        <div className="panel records">
          <h3>
            {editors[k]} · {list.length}
          </h3>
          {list.length > 4 && (
            <input
              type="search"
              aria-label="ค้นหารายการ"
              placeholder="ค้นหารายการ"
              value={search}
              onChange={(e) => query(e.target.value)}
            />
          )}
          {!["site", "policy"].includes(k) && (
            <button
              className="btn my-3"
              onClick={() => {
                edit(defaults);
              }}
            >
              + เพิ่มรายการ
            </button>
          )}
          {list
            .filter((r) =>
              k === "portfolio" ? matchesPortfolio(r.data) : r.data.title.toLowerCase().includes(search.toLowerCase()),
            )
            .map((r) => (
              <button
                key={r.id}
                className={
                  "block p-3 rounded-2xl w-full text-left " +
                  (id === r.id ? "active" : "")
                }
                onClick={() => {
                  edit(r.data, r.id);
                }}
              >
                {k === "news" && r.data.pinned === true && (
                  <strong className="pin-label">ปักหมุด</strong>
                )}
                {r.data.title} {r.data.year}
                {k === "portfolio" && <small className="block">{[r.data.university, r.data.faculty].filter(Boolean).join(" · ")}</small>}
              </button>
            ))}
        </div>
      )}
      {!id && k === "policy" && <p className="panel">เลือกบริการเพื่อแก้ไข</p>}
      {(id || !["site", "policy"].includes(k)) && (
        <form
          ref={form}
          noValidate
          key={id}
          className={"panel edit-form " + (invalid ? "validated" : "")}
          onDragOver={
            k === "sheet"
              ? (e) => {
                  e.preventDefault();
                  if (!busy) drag("sheet");
                }
              : undefined
          }
          onDragLeave={k === "sheet" ? () => drag("") : undefined}
          onDrop={
            k === "sheet"
              ? (e) => {
                  e.preventDefault();
                  drag("");
                  void upload(
                    Array.from(e.dataTransfer.files),
                    d.url ? "more" : "url",
                  );
                }
              : undefined
          }
          onSubmit={(e) => {
            e.preventDefault();
            for (const area of e.currentTarget.querySelectorAll(
              "textarea[required]",
            )) {
              if (area instanceof HTMLTextAreaElement)
                area.setCustomValidity(area.value.trim() ? "" : "กรุณากรอกข้อมูล");
            }
            const el = e.currentTarget.querySelector<HTMLElement>(
              ":invalid:not(fieldset)",
            );
            if (el) {
              mark(true);
              const parent = el.closest<HTMLElement>("[data-section]");
              if (parent) section(Number(parent.dataset.section));
              if (k === "sheet" && parent?.hidden) toggleLinks(true);
              requestAnimationFrame(() => {
                el.focus({ preventScroll: true });
                el.scrollIntoView({ block: "center", behavior: "smooth" });
              });
              return;
            }
            B(true);
            change({
              op: "save",
              k,
              id,
              d: Object.fromEntries(
                keys.filter((f) => d[f] !== undefined).map((f) => [f, d[f]]),
              ),
            })
              .then((ok) => {
                if (ok && !id) {
                  D(defaults);
                  toggleLinks(false);
                  notify({ key: "", message: "", error: false });
                  mark(false);
                  query("");
                }
              })
              .finally(() => B(false));
          }}
        >
          <fieldset disabled={busy}>
            {k === "site" && (
              <div className="tabs sub-tabs">
                {siteParts.map(([title], i) => (
                  <button
                    type="button"
                    key={i}
                    className={part === i ? "active" : ""}
                    onClick={() => section(i)}
                  >
                    {title}
                  </button>
                ))}
              </div>
            )}
            {k !== "site" && (
              <h3>
                {id ? "แก้ไข" : "เพิ่ม"}
                {editors[k]}
              </h3>
            )}
            {k === "site" && part === 1 && (
              <div>
                <p>เลือกวันเริ่มต้น วันสิ้นสุด หรือเปิดตลอดไปเพื่อให้ธีมเริ่มตามวันที่เลือกโดยไม่มีวันหมดอายุ</p>
                <label><input type="checkbox" checked={!d.end} onChange={e => D(prev => ({ ...prev, end: e.target.checked ? "" : (prev.start || new Date().toLocaleDateString("sv-SE", {timeZone:"Asia/Bangkok"})) }))} /> ตลอดไป · ไม่กำหนดวันสิ้นสุด</label>
                <small>{!d.end ? "ไม่มีวันหมดอายุ · กดบันทึกเพื่อใช้งาน" : "กำหนดช่วงวันอยู่"}</small>
              </div>
            )}
            {k === "site" && part === 2 && (
              <div className="panel">
                <h3>ลิงก์ติดต่อเพิ่มเติม</h3>
                <p>เพิ่ม แก้ไข หรือลบช่องทางติดต่อได้หลายรายการ โดยจะแสดงที่หน้าติดต่อและท้ายเว็บไซต์ บันทึกข้อมูลในแท็บนี้ก่อนสลับไปจัดการลิงก์</p>
                <button type="button" className="btn" onClick={() => selectEditor("social")}>จัดการลิงก์ติดต่อเพิ่มเติม</button>
              </div>
            )}
            {invalid && (
              <p role="alert" className="field-error">
                ตรวจช่องที่มีขอบสีแดง แล้วกดบันทึกอีกครั้ง
              </p>
            )}
            {k === "site" && (
              <p>
                เปลี่ยนภาพหรือใส่ลิงก์ HTTPS ได้โดยตรง
                ในคู่มือและข้อตกลงให้พิมพ์หัวข้อแล้วขึ้นบรรทัดใหม่เพื่อเขียนเนื้อหา
                เว้นหนึ่งบรรทัดเมื่อเริ่มหัวข้อถัดไป
              </p>
            )}
            {k === "sheet" && (
              <div className="sheet-intake">
                <label className={"file-picker" + (over ? " over" : "")}>
                  <UploadCloud size={24} />
                  <strong>
                    {d.url ? "เพิ่มไฟล์ต่อท้าย" : "ลาก PDF มาวาง หรือแตะเลือกไฟล์"}
                  </strong>
                  <span>เลือกหลายไฟล์ได้ · ไฟล์ละไม่เกิน 100 MB</span>
                  <input
                    aria-label="เพิ่มไฟล์ชีท"
                    type="file"
                    accept="application/pdf"
                    multiple
                    onChange={(e) => {
                      void upload(
                        Array.from(e.target.files || []),
                        d.url ? "more" : "url",
                      );
                      e.target.value = "";
                    }}
                  />
                </label>
                <small>
                  ระบบคัดเนื้อหาจาก 60 หน้าแรกส่งให้ Cloudflare AI ร่างโจทย์ 10–12 ข้อต่อไฟล์ กรุณาใช้ชีทที่ไม่มีข้อมูลส่วนตัว
                  ตรวจให้เรียบร้อยก่อนบันทึก
                </small>
                {uploadNote.key === "sheet" && (
                  <p
                    className="upload-note"
                    role={uploadNote.error ? "alert" : "status"}
                  >
                    {uploadNote.message}
                  </p>
                )}
                {pdfLinks.length > 0 && (
                  <div className="sheet-links">
                    {pdfLinks.map((url, i) =>
                      /^https:\/\//.test(url) ? (
                        <a key={i} target="_blank" rel="noreferrer" href={url}>
                          เปิดไฟล์ {i + 1}
                        </a>
                      ) : null,
                    )}
                  </div>
                )}
                <button
                  type="button"
                  className="file-options"
                  aria-expanded={linksOpen}
                  onClick={() => toggleLinks(!linksOpen)}
                >
                  {linksOpen ? "ซ่อนการจัดการไฟล์" : "เปลี่ยนไฟล์หรือแก้ไขลิงก์ PDF"}
                </button>
                {d.url && (
                  <div className="practice-box">
                    <div className="between">
                      <b>ควิซท้ายชีท · {practice.length} ข้อ</b>
                      <button type="button" onClick={rebuildPractice}>
                        {practice.length ? "สร้างใหม่จากทุกไฟล์" : "สร้างควิซจาก PDF"}
                      </button>
                    </div>
                    {practice.map((q, i) => (
                      <details key={i + q.prompt}>
                        <summary>
                          ข้อ {i + 1} · ไฟล์ {q.file} หน้า {q.page} ·{" "}
                          {q.options[q.correct]}
                        </summary>
                        <p>{q.prompt}</p>
                        <p>{q.options.join(" · ")}</p>
                        {q.explain && <p>วิธีคิด · {q.explain}</p>}
                        <button
                          type="button"
                          className="remove-practice"
                          onClick={() =>
                            D({
                              ...d,
                              practice: JSON.stringify(
                                practice.filter((_, j) => j !== i),
                              ),
                            })
                          }
                        >
                          <Trash2 size={14} />
                          ลบข้อนี้
                        </button>
                      </details>
                    ))}
                  </div>
                )}
              </div>
            )}
            {k === "quiz" && (
              <p>แต่ละรายการคือหนึ่งคำถาม เลือกชีทเดียวกันเพื่อรวมข้อสอบไว้ท้ายบท</p>
            )}
            {["person", "house"].includes(k) && (
              <p>
                ใช้ไฟล์ PNG พื้นหลังโปร่งใสที่ได้รับอนุญาต จัดใบหน้าอยู่กึ่งกลางด้านบน
                ภาพส่วนล่างจะค่อย ๆ จางลง
              </p>
            )}
            {k === "portfolio" && (
              <p>ผู้ที่มีลิงก์เปิดไฟล์ได้ทันทีหลังอัปโหลด กรุณาตรวจทั้งเอกสารและรูปปกก่อนยืนยัน</p>
            )}
            {keys.map((f) => {
              if (f === "practice") return null;
              const set = (v: any) =>
                D({
                  ...d,
                  [f]: v,
                  ...(k === "sheet" && ["more", "url"].includes(f)
                    ? { practice: "" }
                    : {}),
                  ...(k === "event" &&
                  f === "date" &&
                  (!d.end || d.end === d.date)
                    ? { end: v }
                    : {}),
                });
              const group =
                k === "site"
                  ? siteParts.findIndex(([, names]) =>
                      names.split(" ").includes(f),
                    )
                  : 0;
              const props = {
                value: d[f] ?? "",
                required: required(k, f),
                "aria-describedby": "hint-" + f,
                onChange: (e: any) => set(e.target.value),
              };
              const file =
                ["image", "logo", "crest", "crown", "more", "video"].includes(
                  f,
                ) ||
                (f === "url" && ["sheet", "portfolio"].includes(k));
              if (k === "portfolio" && file) {
                const cover = f === "image";
                const label = cover ? "รูปปกพอร์ต" : "ไฟล์พอร์ต PDF";
                const missing = invalid && !d[f];
                const locked = !(d.consent && d.redacted);
                return (
                  <div key={f} className="pf-upload">
                    <strong>{label}</strong>
                    <small>{cover ? "JPG, PNG หรือ WebP แนะนำภาพแนวตั้งขนาด A4" : "หนึ่งไฟล์ต่อเล่ม ขนาดไม่เกิน 100 MB"}</small>
                    {d[f] && (cover
                      ? <img className="pf-preview" src={d.image} alt="ตัวอย่างรูปปกพอร์ต" />
                      : <a className="pf-file" href={d.url} target="_blank" rel="noreferrer">ตรวจไฟล์ PDF ก่อนเผยแพร่</a>)}
                    <label
                      className={"file-picker" + (over === f ? " over" : "")}
                      onDragOver={(event) => {
                        event.preventDefault();
                        if (!locked && !busy) drag(f);
                      }}
                      onDragLeave={() => drag("")}
                      onDrop={(event) => {
                        event.preventDefault();
                        drag("");
                        void upload(Array.from(event.dataTransfer.files), f);
                      }}
                    >
                      <UploadCloud size={20} />
                      {d[f] ? "เปลี่ยน" : "เลือก"}{label} หรือวางไฟล์ที่นี่
                      <input
                        type="file"
                        aria-label={"อัปโหลด" + label}
                        accept={cover ? "image/png,image/jpeg,image/webp" : "application/pdf"}
                        disabled={locked}
                        required={!d[f]}
                        aria-invalid={missing}
                        onChange={(event) => {
                          const files = Array.from(event.target.files || []);
                          event.target.value = "";
                          void upload(files, f);
                        }}
                      />
                    </label>
                    {uploadNote.key === f ? (
                      <small className="upload-note" role={uploadNote.error ? "alert" : "status"}>{uploadNote.message}</small>
                    ) : missing && !locked ? (
                      <small className="upload-note" role="alert">กรุณาอัปโหลด{label}</small>
                    ) : null}
                  </div>
                );
              }
              if (["certified", "consent", "redacted", "pinned"].includes(f))
                return (
                  <label key={f}>
                    <input
                      type="checkbox"
                      checked={!!d[f]}
                      required={f === "consent" || f === "redacted"}
                      onChange={(e) => set(e.target.checked)}
                    />{" "}
                    {labels[f]}
                    {f === "pinned" && (
                      <small>
                        หน้าแรกแสดง 4 ประกาศ ถ้าปักหมุดเกิน 4 จะเลือกตามวันที่ล่าสุด
                      </small>
                    )}
                  </label>
                );
              return (
                <div
                  key={f}
                  hidden={
                    (k === "site" && part !== group) ||
                    (k === "sheet" &&
                      (f === "url" || f === "more") &&
                      !linksOpen)
                  }
                  data-section={group}
                >
                  <label>
                    {props.required && (
                      <span className="req" aria-hidden="true">
                        *{" "}
                      </span>
                    )}
                    {k === "portfolio" ? (f === "title" ? "ชื่อพอร์ต" : labels[f] + " (ไม่บังคับ)") :
                    k === "sheet" && f === "url"
                      ? "ไฟล์หลัก · เลือกเพื่อแทนที่ไฟล์แรก"
                      : k === "house" && f === "dep"
                        ? "ชื่อคณะสี"
                        : k === "event" && f === "date"
                          ? "วันที่เริ่ม"
                          : k === "person" && f === "tag"
                            ? "กลุ่มบุคลากร"
                            : k === "site" && f === "body"
                              ? "สโลแกน"
                              : k === "site" && f === "image"
                                ? "ภาพปกหน้าแรก"
                                : k === "site" && f === "title"
                                  ? "ชื่อสภา"
                                  : labels[f]}
                    {f === "sheetId" ? (
                      <select {...props}>
                        <option value="">เลือกชีทเรียน</option>
                        {rows
                          .filter((r) => r.kind === "sheet")
                          .map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.data.title} · {r.data.grade}
                            </option>
                          ))}
                      </select>
                    ) : options[f] ? (
                      <select {...props}>
                        <option value="">เลือก</option>
                        {options[f].map((o: string) => (
                          <option key={o} value={o}>
                            {f === "theme" ? themes[o] : o}
                          </option>
                        ))}
                      </select>
                    ) : [
                        "body",
                        "headline",
                        "choices",
                        "privacy",
                        "terms",
                        "guide",
                        "more",
                        "benefits",
                        "contact",
                        "explain",
                      ].includes(f) ? (
                      <textarea
                        {...props}
                        onInput={(e) => e.currentTarget.setCustomValidity("")}
                      />
                    ) : (
                      <input
                        {...props}
                        list={k === "portfolio" && ["faculty", "university"].includes(f) ? "portfolio-" + f : undefined}
                        disabled={k === "site" && f === "end" && !d.end}
                        placeholder={
                          f === "university" ? "เช่น จุฬาลงกรณ์มหาวิทยาลัย"
                          : f === "faculty" ? "เช่น วิศวกรรมศาสตร์"
                          : f === "video"
                            ? "https://…/cover.mp4"
                            : f === "room"
                              ? "เลือกชั้น / ห้อง หรือพิมพ์เอง"
                              : choices[f]
                                ? "เลือกหรือพิมพ์เอง"
                                : undefined
                        }
                        pattern={
                          f === "video"
                            ? "https://[^\\s]+\\.(?:[Mm][Pp]4|[Ww][Ee][Bb][Mm])(?:[?#][^\\s]*)?"
                            : props.required &&
                                ![
                                  "date",
                                  "start",
                                  "end",
                                  "color",
                                  "order",
                                  "zoom",
                                  "houseOrder",
                                ].includes(f)
                              ? ".*\\S.*"
                              : undefined
                        }
                        min={
                          ["order", "zoom", "houseOrder"].includes(f)
                            ? 1
                            : f === "end"
                              ? d.date || d.start
                              : undefined
                        }
                        step={f === "zoom" ? 0.05 : undefined}
                        max={f === "zoom" ? 1.8 : undefined}
                        type={
                          ["order", "zoom", "houseOrder"].includes(f)
                            ? "number"
                            : ["date", "start", "end"].includes(f)
                              ? "date"
                              : f === "color"
                                ? "color"
                                : "text"
                        }
                      />
                    )}
                  </label>
                  {k === "portfolio" && ["university", "faculty"].includes(f) && (
                    <datalist id={"portfolio-" + f}>
                      {[...new Set(list.map(r => r.data[f]).filter(Boolean))].map(value => <option key={value} value={value} />)}
                    </datalist>
                  )}
                  {f === "university" && <small>ระบุเฉพาะที่ได้รับคัดเลือกแล้ว หากยังไม่ทราบผลให้เว้นว่าง</small>}
                  <small className="input-help" id={"hint-" + f}>
                    {f === "video"
                      ? "ใช้ลิงก์ HTTPS ไปยังไฟล์ MP4 หรือ WebM โดยตรง"
                      : f === "end"
                        ? "เลือกวันที่สิ้นสุดตั้งแต่วันเริ่มต้นขึ้นไป"
                        : f === "zoom"
                          ? "ระบุค่าระหว่าง 1 ถึง 1.8 ทีละ 0.05"
                          : ["order", "houseOrder"].includes(f)
                            ? "ใช้จำนวนเต็มตั้งแต่ 1 ขึ้นไป"
                            : options[f] || f === "sheetId"
                              ? "เลือกรายการที่ต้องการ"
                              : "กรอกข้อมูลให้ครบ ไม่เว้นว่าง"}
                  </small>
                  {choices[f] && (
                    <details style={{marginTop:8}}>
                      <summary>เลือกจากรายการ</summary>
                      <div className="tabs" style={{flexWrap:"wrap",maxHeight:220,overflowY:"auto",padding:6}}>
                        {Array.from(new Set(choices[f].filter(Boolean))).map(v => (
                          <button key={v} type="button" className={d[f] === v ? "active" : ""} onClick={e=>{set(v);e.currentTarget.closest("details")?.removeAttribute("open");}}>{v}</button>
                        ))}
                      </div>
                    </details>
                  )}
                  {f === "video" && (
                    <small>
                      แนะนำ MP4 (H.264) แนวนอน 10–20 วินาที ไม่เกิน 100 MB
                      คลิปจะเล่นวนแบบปิดเสียง ใช้ภาพปกเมื่อคลิปเล่นไม่ได้
                    </small>
                  )}
                  {f === "video" && d[f] && /^https:\/\//i.test(d[f]) && (
                    <div className="cover-preview">
                      <video
                        key={d[f]}
                        src={d[f]}
                        muted
                        controls
                        playsInline
                        preload="metadata"
                        aria-label="ดูตัวอย่างคลิปปก"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          set("");
                          notify({ key: "", message: "", error: false });
                        }}
                      >
                        เอาคลิปออกและใช้ภาพปก
                      </button>
                    </div>
                  )}
                  {file && d[f] && !["url", "more", "video"].includes(f) && (
                    <div
                      className={
                        ["person", "house"].includes(k)
                          ? "portrait portrait-preview"
                          : "media-preview"
                      }
                    >
                      {["house", "person"].includes(k) ? (
                        <Portrait
                          key={d[f]}
                          src={d[f]}
                          name="ตัวอย่างก่อนบันทึก"
                          zoom={d.zoom}
                        />
                      ) : (
                        <img src={d[f]} alt="ตัวอย่างก่อนบันทึก" />
                      )}
                    </div>
                  )}
                  {file && (
                    <label
                      className={"file-picker" + (over === f ? " over" : "")}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (!busy) drag(f);
                      }}
                      onDragLeave={() => drag("")}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        drag("");
                        void upload(Array.from(e.dataTransfer.files), f);
                      }}
                    >
                      <UploadCloud size={18} />
                      {f === "video"
                        ? "เลือกคลิป"
                        : ["url", "more"].includes(f)
                          ? "เลือก PDF"
                          : "เลือกรูป"}{" "}
                      หรือวางไฟล์ที่นี่
                      <input
                        multiple={k === "sheet"}
                        type="file"
                        aria-label={"อัปโหลด" + labels[f]}
                        accept={
                          f === "video"
                            ? "video/mp4,video/webm"
                            : ["url", "more"].includes(f)
                              ? "application/pdf"
                              : "image/png,image/jpeg,image/webp"
                        }
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          if (files.length) upload(files, f);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  )}
                  {uploadNote.key === f && (
                    <small
                      className="upload-note"
                      role={uploadNote.error ? "alert" : "status"}
                    >
                      {uploadNote.message}
                    </small>
                  )}
                </div>
              );
            })}
            {k === "pin" && (
              <>
                <p>แตะบนผังเพื่อวางหมุด</p>
                <Plan
                  src={
                    rows.find(
                      (r) =>
                        r.kind === "plan" &&
                        r.data.building === d.building &&
                        r.data.floor === d.floor,
                    )?.data.image
                  }
                  selected="pin"
                  pins={d.x == null ? [] : [{ kind: k, id: "pin", data: d }]}
                  place={(x, y) => D({ ...d, x, y })}
                />
              </>
            )}
            <div className="save-bar">
              <button className="btn">
                <Save size={17} />
                {busy ? "กำลังบันทึก…" : "บันทึก"}
              </button>
              {id && !["site", "policy"].includes(k) && (
                <button
                  type="button"
                  className="danger"
                  onClick={() =>
                    confirm("ลบรายการนี้?") &&
                    change({ op: "delete", k, id }).then((ok) => {
                      if (ok) edit(defaults);
                    })
                  }
                >
                  <Trash2 size={17} /> ลบรายการ
                </button>
              )}
            </div>
          </fieldset>
        </form>
      )}
    </div>
  );
}
async function fullBackup(
  rows: Row[],
  extra: Data,
  years: number[],
  csv: boolean,
) {
  const out: Data = { content: rows, years, invites: extra.invites || [] };
  for (const k of ["posts", "profiles", "tickets", "activity_logs"]) {
    out[k] = [];
    for (let page = 0; ; page++) {
      const result = await api({ op: "backupPage", k, d: { page } });
      if (!result) return;
      out[k].push(...result.rows);
      if (!result.more) break;
    }
  }
  backup(out, csv);
}
export default function Admin({
  extra,
  rows,
  years,
  role,
}: {
  extra: Data;
  rows: Row[];
  years: number[];
  role: string;
}) {
  const available = Object.keys(editors).filter((key) => can(role, key));
  const groups = modules
    .map(([name, Icon, keys]) => ({
      name,
      Icon,
      keys: keys.filter((v) => available.includes(v)),
    }))
    .filter((g) => g.keys.length);
  const [k, K] = useState(available[0]),
    [copied, C] = useState(false);
  useEffect(() => {
    const key = location.hash.slice(1);
    if (available.includes(key)) K(key);
  }, [role]);
  const [page, P] = useState(0),
    [rank, A] = useState("staff"),
    [search, S] = useState(""),
    [status, F] = useState("pending"),
    [batch, D] = useState<Data>();
  const router = useRouter();
  const [revision, tick] = useState(0),
    [success, setSuccess] = useState(false);
  useEffect(() => {
    let hide: ReturnType<typeof setTimeout>;
    const refresh = () => {
      if (document.hidden) return;
      router.refresh();
      tick((n) => n + 1);
    };
    function saved() {
      refresh();
      setSuccess(true);
      clearTimeout(hide);
      hide = setTimeout(() => setSuccess(false), 2900);
    }
    const timer = setInterval(refresh, 30000);
    window.addEventListener("scntun:saved", saved);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      clearTimeout(hide);
      window.removeEventListener("scntun:saved", saved);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
  const paged = ["profiles", "posts", "tickets", "activity_logs"].includes(k);
  useEffect(() => {
    if (!paged) return;
    let active = true;
    const timer = setTimeout(async () => {
      const result = await api({
        op:
          k === "posts"
            ? "moderation"
            : k === "profiles"
              ? "accounts"
              : "records",
        k,
        d: { page, rank, search, status },
      });
      if (active) D(result || { rows: [], count: 0, error: true });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [k, rank, page, search, status, paged, revision]);
  if (extra.sql)
    return (
      <section className="panel">
        <h3>ต้องตั้งค่า Supabase</h3>
        <p>ตรวจสอบการเชื่อมต่อและรัน supabase/schema.sql ใน SQL Editor</p>
        <button
          className="btn"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(extra.sql);
              C(true);
            } catch {
              alert("คัดลอกจากช่องด้านล่าง");
            }
          }}
        >
          {copied ? "คัดลอกแล้ว" : "คัดลอก SQL"}
        </button>
        <textarea readOnly value={extra.sql} />
      </section>
    );
  if (!k)
    return role === "guest" ? (
      <button className="btn" onClick={() => login(false, true)}>
        เข้าสู่ระบบด้วย Google
      </button>
    ) : (
      <p>บัญชีนี้ไม่มีสิทธิ์ผู้ดูแล</p>
    );
  const active =
    groups.find((g) => g.keys.some((key) => key === k)) || groups[0];
  const select = (key: string) => {
    D(undefined);
    P(0);
    K(key);
    history.replaceState(null, "", "#" + key);
    window.scrollTo({ top: 0 });
  };
  return (
    <div className="command">
      {success && (
        <div role="status" className="save-toast">
          บันทึกเรียบร้อยแล้ว
        </div>
      )}
      <div className="console-banner">
        <div>
          <small>
            <LayoutDashboard size={16} /> SCNTUN · {years[0]}
          </small>
          <h1>แผงผู้ดูแล</h1>
        </div>
        <span>
          <ShieldCheck size={17} />
          {ranks[role]}
        </span>
      </div>
      {extra.error && <p>โหลดข้อมูลบางส่วนไม่สำเร็จ</p>}
      <div className="console-grid">
        <div className="rail">
          {groups.map(({ name, Icon, keys }) => (
            <button
              key={name}
              className={active.name === name ? "chosen" : ""}
              onClick={() => select(keys[0])}
            >
              <Icon size={19} />
              {name}
            </button>
          ))}
        </div>
        <div className="workspace">
          <div className="tabs sub-tabs">
            {active.keys.map((key) => (
              <button
                key={key}
                className={k === key ? "active" : ""}
                onClick={() => select(key)}
              >
                {editors[key]}
              </button>
            ))}
          </div>
          <details className="instructions" key={k}>
            <summary>
              <CircleHelp size={17} /> วิธีใช้ · {editors[k]}
            </summary>
            <p>{tips[k]}</p>
          </details>
          {role === "super_admin" && k === "profiles" && (
            <>
              <Staff invites={extra.invites || []} />
              <details className="instructions">
                <summary>สำรองข้อมูลและเปลี่ยนปีการศึกษา</summary>
                <div className="tabs">
                  <button
                    onClick={() =>
                      confirm("เก็บทำเนียบปีนี้และเริ่มปี " + (years[0] + 1) + "?") &&
                      change({
                        op: "owner",
                        k: "profiles",
                        d: { role: "rollover" },
                      })
                    }
                  >
                    เปิดปีการศึกษาใหม่
                  </button>
                  {[true, false].map((csv) => (
                    <button
                      key={String(csv)}
                      disabled={extra.error}
                      onClick={() => fullBackup(rows, extra, years, csv)}
                    >
                      สำรอง {csv ? "CSV" : "JSON"}
                    </button>
                  ))}
                </div>
              </details>
            </>
          )}
          {k === "pin" && <BulkPins rows={rows} />}
          {k === "sheet" && <><ExamReset rows={rows}/><BulkSheets rows={rows} /></>}
          {fields[k] ? (
            <Editor key={k} k={k} rows={rows} year={years[0]} selectEditor={select} />
          ) : k === "analytics" ? (
            <div className="gridcards">
              {Object.keys(fields).map((f) => (
                <article key={f} className="panel">
                  {editors[f]} • {rows.filter((r) => r.kind === f).length}
                </article>
              ))}
              <article className="panel">
                ผู้ใช้ {extra.students} • เรื่องร้องเรียน {extra.ticketCount || 0} •
                โพสต์เผยแพร่ {extra.boardCount || 0}
              </article>
            </div>
          ) : (
            <>
              {k === "profiles" && (
                <div className="panel">
                  <div className="tabs">
                    <button
                      className={rank !== "student" ? "active" : ""}
                      onClick={() => {
                        A("staff");
                        P(0);
                        S("");
                      }}
                    >
                      ผู้ดูแล
                    </button>
                    <button
                      aria-pressed={rank === "student"}
                      className={rank === "student" ? "active" : ""}
                      onClick={() => {
                        A(rank === "student" ? "staff" : "student");
                        P(0);
                        S("");
                      }}
                    >
                      {rank === "student" ? "ซ่อนนักเรียน" : "แสดงนักเรียน"}
                    </button>
                  </div>
                  <div className="account-filters">
                    <input
                      aria-label="ค้นหาอีเมล"
                      placeholder="ค้นหาอีเมล"
                      type="search"
                      value={search}
                      onChange={(e) => {
                        S(e.target.value);
                        P(0);
                      }}
                    />
                    {rank !== "student" && (
                      <select
                        aria-label="กรองตามบทบาท"
                        value={rank}
                        onChange={(e) => {
                          A(e.target.value);
                          P(0);
                        }}
                      >
                        <option value="staff">ผู้ดูแลทุกบทบาท</option>
                        {roles
                          .filter((r) => r !== "student")
                          .map((r) => (
                            <option key={r} value={r}>
                              {ranks[r]}
                            </option>
                          ))}
                      </select>
                    )}
                  </div>
                </div>
              )}
              {k === "posts" && (
                <div className="tabs">
                  {["pending", "reported", "approved", "rejected"].map(
                    (s, i) => (
                      <button
                        key={s}
                        className={s === status ? "active" : ""}
                        onClick={() => {
                          F(s);
                          P(0);
                        }}
                      >
                        {["รอตรวจ", "ถูกรายงาน", "เผยแพร่แล้ว", "ไม่อนุมัติ"][i]}
                      </button>
                    ),
                  )}
                </div>
              )}
              {batch && (
                <div className="tabs">
                  <button disabled={!page} onClick={() => P(page - 1)}>
                    ก่อนหน้า
                  </button>
                  <small>
                    {batch.error
                      ? "โหลดไม่ได้"
                      : batch.count + " รายการ · หน้า " + (page + 1)}
                  </small>
                  <button disabled={!batch.more} onClick={() => P(page + 1)}>
                    ถัดไป
                  </button>
                </div>
              )}
              {batch?.rows.map((item: Data) => (
                <article key={item.id} className="panel">
                  <small>
                    {item.created &&
                      new Date(item.created).toLocaleString("th-TH", {
                        timeZone: "Asia/Bangkok",
                      })}{" "}
                    {item.tag} {item.parent_id ? "· แชท" : ""}
                  </small>
                  {k === "profiles" ? (
                    <label>
                      {item.email}
                      <select
                        disabled={item.role === "super_admin"}
                        value={item.role}
                        onChange={(e) => {
                          const role = e.target.value;
                          if (
                            confirm(
                              role === "super_admin"
                                ? "โอนสิทธิ์เจ้าของและลดสิทธิ์ของคุณเป็นนักเรียน?"
                                : "เปลี่ยนบทบาท?",
                            )
                          )
                            change({
                              op: "owner",
                              k,
                              id: item.id,
                              d: { role },
                            });
                        }}
                      >
                        {roles.map((r) => (
                          <option key={r} value={r}>
                            {ranks[r]}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : k === "activity_logs" ? (
                    <p>
                      {item.actor} • {item.action} • {item.target}
                    </p>
                  ) : (
                    <>
                      <p>{item.body}</p>
                      {item.photo && <img alt="รูปที่ส่งตรวจ" src={item.photo} />}
                      {item.choices && (
                        <ol>
                          {item.choices.map((v: string, i: number) => (
                            <li key={i}>
                              {i + 1}. {v} · {item.counts[i]} เสียง
                            </li>
                          ))}
                        </ol>
                      )}
                      {k === "tickets" ? (
                        role === "advisor" ? (
                          <p>{item.reply}</p>
                        ) : (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              change({
                                op: "reply",
                                k,
                                id: item.id,
                                d: Object.fromEntries(
                                  new FormData(e.currentTarget),
                                ),
                              });
                            }}
                          >
                            <select name="status" defaultValue={item.status}>
                              {statuses.map((v) => (
                                <option key={v}>{v}</option>
                              ))}
                            </select>
                            <textarea name="reply" defaultValue={item.reply} />
                            <button className="btn">บันทึกสถานะและคำตอบ</button>
                          </form>
                        )
                      ) : (
                        <div className="tabs">
                          {["approved", "rejected", "delete"].map(
                            (status, i) => (
                              <button
                                key={status}
                                className={i === 2 ? "danger" : ""}
                                onClick={() => {
                                  if (i !== 2 || confirm("ลบโพสต์?"))
                                    change({
                                      op: i === 2 ? "delete" : "moderate",
                                      k,
                                      id: item.id,
                                      d: { status },
                                    });
                                }}
                              >
                                {i === 2 && <Trash2 size={16} />}
                                {["อนุมัติ", "ปฏิเสธ", "ลบโพสต์"][i]}
                              </button>
                            ),
                          )}
                        </div>
                      )}
                    </>
                  )}
                </article>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
