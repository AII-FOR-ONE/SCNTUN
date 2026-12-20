"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { councilPolicies, Row, Data, roles, copyLabels, fields, editors, can } from "./model";
import { api, login } from "./client";
import { PolicyPicker } from "./CouncilPolicies";
import { Plan } from "./tools";
const labels: Data = {
  ...copyLabels,
  title: "หัวข้อ / ชื่อ",
  number: "นโยบายข้อที่",
  name: "ชื่อย่อ",
  school: "โรงเรียน",
  body: "เนื้อหา / คำถาม",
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
  certified: "วิชาการรับรอง",
  choices: "ตัวเลือก ข้อละหนึ่งบรรทัด",
  answer: "ข้อถูก เริ่มจาก 1",
  explain: "เฉลย",
  track: "แผนการเรียน",
  faculty: "คณะ",
  consent: "ได้รับความยินยอมเผยแพร่ตาม PDPA แล้ว",
  redacted: "ปิดบังชื่อ ใบหน้า เบอร์ อีเมล และข้อมูลส่วนตัวใน PDF แล้ว",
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
async function change(payload: Data, refresh: () => void) {
  if (await api(payload)) refresh();
}
function Editor({ k, rows, year, refresh }: { k: string; rows: Row[]; year: number; refresh: () => void }) {
  const [id, I] = useState(""),
    [d, D] = useState<Data>({ year: String(year) }),
    [busy, B] = useState(false);
  const slots = k === "pledge" ? councilPolicies(rows, year) : [];
  const list = k === "pledge"
    ? slots.flatMap((slot) => slot.policy ?? [])
    : rows.filter((r) => r.kind === k);
  const gap = k === "pledge" ? list.findIndex((r, i) => +r.data.number !== i + 1) : -1;
  const nextNumber = String((gap < 0 ? list.length : gap) + 1);
  const keys = fields[k].split(" ");
  const options: Data = {
    theme: ["default", "newyear", "valentine", "songkran", "motherday", "halloween", "loykrathong", "christmas", "mourning"],
    ...(k === "person" ? { tag: ["สภา", "บริหาร"] } : {}),
  };
  async function upload(file: File, key: string) {
    B(true);
    try {
      const res = await fetch("/api/upload/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: k, size: file.size, type: file.type }),
      });
      if (!res.ok) {
        const detail = await res.json().catch(() => ({}));
        throw Error(detail.error || `ขอสิทธิ์อัปโหลดไม่สำเร็จ (HTTP ${res.status})`);
      }
      const { signed, url } = await res.json();
      const uploaded = await fetch(signed, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!uploaded.ok)
        throw Error(`R2 ปฏิเสธไฟล์ (HTTP ${uploaded.status}) กรุณาตรวจ Bucket และลิงก์อัปโหลด`);
      D((prev) => ({ ...prev, [key]: url }));
    } catch (error) {
      alert(error instanceof Error ? error.message : "อัปโหลดไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      B(false);
    }
  }
  return (
    <div className="gridcards">
      <div className="panel">
        <h3>{editors[k]}</h3>
        {k === "pledge" && (
          <p>กรอกเลขข้อ ชื่อ และรายละเอียด เลือกรูปสมาชิกได้หลายคนจากทำเนียบปี {year} เมื่อบันทึกแล้วจะแสดงบนหน้า <a href="/council-policies">นโยบาย</a> ทันที</p>
        )}
        {!["site", "policy"].includes(k) && (
          <button
            className="btn my-3"
            onClick={() => {
              I("");
              D({ year: String(year) });
            }}
          >
            + เพิ่มรายการ
          </button>
        )}
        {list.map((r) => (
          <button
            key={r.id}
            className={
              "block p-3 rounded-2xl w-full text-left " +
              (id === r.id ? "active" : "")
            }
            onClick={() => {
              I(r.id);
              D(k === "site" ? { ...copyLabels, ...r.data } : r.data);
            }}
          >
            {k === "pledge" && `ข้อ ${r.data.number} · `}{r.data.title} {r.data.year}
          </button>
        ))}
      </div>
      {(id || !["site", "policy"].includes(k)) && (
        <form
          key={id}
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            if (k === "pledge") {
              B(true);
              api({ op: "save", k, id, d: { ...d, number: d.number ?? nextNumber } })
                .then((result) => {
                  if (!result) return;
                  I("");
                  D({ year: String(year) });
                  refresh();
                }).finally(() => B(false));
              return;
            }
            change({
              op: "save",
              k,
              id,
              d: Object.fromEntries(
                keys.filter((f) => d[f] !== undefined).map((f) => [f, d[f]]),
              ),
            }, refresh);
          }}
        >
          <fieldset disabled={busy}>
            {k === "portfolio" && (
              <p>ไฟล์ R2 เป็นสาธารณะทันที ตรวจเอกสารและยืนยันทั้งสองข้อก่อนเลือกไฟล์</p>
            )}
            {keys.map((f) => {
              if (f === "memberIds") return <PolicyPicker key={f} rows={rows} year={year} value={d.memberIds} onChange={(memberIds) => D({ ...d, memberIds })} />;
              const set = (v: any) => D({ ...d, [f]: v });
              const props = {
                value: d[f] ?? (f === "number" ? nextNumber : ""),
                readOnly: k === "pledge" && (f === "year" || (f === "number" && !!id)),
                required:
                  ![
                    "logo",
                    "certified",
                    "start",
                    "image",
                    "url",
                    "body",
                  ].includes(f) ||
                  (k === "plan" && f === "image") ||
                  (["camp", "sheet", "portfolio"].includes(k) &&
                    f === "url") ||
                  (k === "quiz" && f === "body"),
                onChange: (e: any) => set(e.target.value),
              };
              const file =
                ["image", "logo"].includes(f) ||
                (f === "url" && ["sheet", "portfolio"].includes(k));
              if (["certified", "consent", "redacted"].includes(f))
                return (
                  <label key={f}>
                    <input
                      type="checkbox"
                      checked={!!d[f]}
                      required={f !== "certified"}
                      onChange={(e) => set(e.target.checked)}
                    />{" "}
                    {labels[f]}
                  </label>
                );
              return (
                <div key={f}>
                  <label>
                    {k === "pledge" && f === "title" ? "ชื่อนโยบาย" :
                      k === "pledge" && f === "body" ? "รายละเอียดนโยบาย" : labels[f]}
                    {options[f] ? (
                      <select {...props}>
                        <option value="">เลือก</option>
                        {options[f].map((o: string) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    ) : [
                        "body",
                        "choices",
                        "privacy",
                        "contact",
                        "explain",
                      ].includes(f) ? (
                      <textarea {...props} />
                    ) : (
                      <input
                        {...props}
                        pattern={f === "number" ? "[1-9][0-9]{0,2}" : undefined}
                        inputMode={f === "number" ? "numeric" : undefined}
                        list={f === "subject" ? "subjects" : undefined}
                        type={
                          ["date", "start", "end"].includes(f)
                            ? "date"
                            : f === "color"
                              ? "color"
                              : "text"
                        }
                      />
                    )}
                  </label>
                  {file && (
                    <input
                      type="file"
                      aria-label={"อัปโหลด" + labels[f]}
                      disabled={k === "portfolio" && !(d.consent && d.redacted)}
                      accept={
                        f === "url"
                          ? "application/pdf"
                          : "image/png,image/jpeg,image/webp"
                      }
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) upload(file, f);
                      }}
                    />
                  )}
                </div>
              );
            })}
            <datalist id="subjects">
              {rows
                .filter((r) => r.kind === "subject")
                .map((r) => (
                  <option key={r.id}>{r.data.title}</option>
                ))}
            </datalist>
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
            <button className="btn mt-4">{busy ? "กำลังอัปโหลด" : "บันทึก"}</button>{" "}
            {id && !["site", "policy"].includes(k) && (
              <button
                type="button"
                onClick={() =>
                  confirm("ลบรายการนี้?") && change({ op: "delete", k, id }, () => { I(""); D({ year: String(year) }); refresh(); })
                }
              >
                ลบ
              </button>
            )}
          </fieldset>
        </form>
      )}
    </div>
  );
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
  const router = useRouter();
  const refresh = () => router.refresh();
  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), 5000);
    return () => window.clearInterval(timer);
  }, [router]);
  const [k, K] = useState(available[0]),
    [copied, C] = useState(false);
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
      <button className="btn" onClick={() => login()}>
        เข้าสู่ระบบด้วย Google
      </button>
    ) : (
      <p>บัญชีนี้ไม่มีสิทธิ์ผู้ดูแล</p>
    );
  return (
    <>
      <p>
        {role} • ปีการศึกษา {years[0]}
      </p>
      {extra.error && <p>โหลดข้อมูลบางส่วนไม่สำเร็จ</p>}
      {role === "super_admin" && (
        <div className="tabs">
          <button
            onClick={() =>
              confirm("เก็บทำเนียบปีนี้และเริ่มปี " + (years[0] + 1) + "?") &&
              change({ op: "owner", k: "profiles", d: { role: "rollover" } }, refresh)
            }
          >
            เปิดปีการศึกษาใหม่
          </button>
          {[true, false].map((csv) => (
            <button
              key={String(csv)}
              disabled={extra.error}
              onClick={() =>
                backup(
                  {
                    content: rows,
                    years,
                    profiles: extra.profiles,
                    posts: extra.posts,
                    tickets: extra.tickets,
                    activity_logs: extra.activity_logs,
                  },
                  csv,
                )
              }
            >
              สำรอง {csv ? "CSV" : "JSON"}
            </button>
          ))}
        </div>
      )}
      <div className="tabs">
        {available.map((key) => (
          <button
            className={k === key ? "active" : ""}
            key={key}
            onClick={() => K(key)}
          >
            {editors[key]}
          </button>
        ))}
      </div>
      {fields[k] ? (
        <Editor key={k} k={k} rows={rows} year={years[0]} refresh={refresh} />
      ) : k === "analytics" ? (
        <div className="gridcards">
          {Object.keys(fields).map((f) => (
            <article key={f} className="panel">
              {editors[f]} • {rows.filter((r) => r.kind === f).length}
            </article>
          ))}
          <article className="panel">
            ผู้ใช้ {extra.students} • เรื่องร้องเรียน {extra.tickets?.length} •
            โพสต์เผยแพร่ {extra.board.length}
          </article>
        </div>
      ) : (
        <>
          {!extra[k]?.length && <p>ไม่มีรายการ</p>}
          {extra[k]?.map((item: Data) => (
            <article key={item.id} className="panel">
              <small>
                {item.created} {item.status} {item.tag}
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
                        change({ op: "owner", k, id: item.id, d: { role } }, refresh);
                    }}
                  >
                    {roles.map((r) => (
                      <option key={r}>{r}</option>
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
                          }, refresh);
                        }}
                      >
                        <select name="status" defaultValue={item.status}>
                          <option>รับเรื่องแล้ว</option>
                          <option>กำลังดำเนินการ</option>
                          <option>เสร็จสิ้น</option>
                        </select>
                        <textarea name="reply" defaultValue={item.reply} />
                        <button className="btn">ตอบกลับ</button>
                      </form>
                    )
                  ) : (
                    <div className="tabs">
                      {["approved", "rejected", "delete"].map((status, i) => (
                        <button
                          key={status}
                          onClick={() => {
                            if (i !== 2 || confirm("ลบโพสต์?"))
                              change({
                                op: i === 2 ? "delete" : "moderate",
                                k,
                                id: item.id,
                                d: { status },
                              }, refresh);
                          }}
                        >
                          {["อนุมัติ", "ปฏิเสธ", "ลบ"][i]}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </article>
          ))}
        </>
      )}
    </>
  );
}
