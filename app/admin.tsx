"use client";
import { useState, useEffect } from "react";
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
import { Plan } from "./tools";
const labels: Data = {
  ...copyLabels,
  hero: "หัวข้อบนภาพปก",
  webTitle: "ชื่อเว็บไซต์บนแท็บ",
  subtitle: "ข้อความใต้โลโก้",
  crest: "ตรา สก.",
  crown: "พระเกี้ยว",
  terms: "ข้อกำหนดการใช้งาน",
  guide: "คู่มือการใช้งาน",
  sheetId: "ชีทที่ใช้กับข้อนี้",
  more: "PDF เพิ่มเติม เรียงตามลำดับการอ่าน",
  order: "ลำดับแสดงผล ใส่ 1 สำหรับหัวหน้าทำเนียบ",
  zoom: "ขยายภาพจากด้านบน 1 ถึง 1.8 เท่า",
  position: "ตำแหน่ง",
  benefits: "รายการบริการ แยกบรรทัดละข้อ",
  title: "หัวข้อ / ชื่อ",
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
async function change(payload: Data) {
  if (await api(payload)) location.reload();
}
function Editor({ k, rows, year }: { k: string; rows: Row[]; year: number }) {
  const [id, I] = useState(""),
    [d, D] = useState<Data>({ year: String(year) }),
    [busy, B] = useState(false);
  const list = rows.filter((r) => r.kind === k),
    keys = fields[k].split(" ");
  const options: Data = {
    theme: ["default", "songkran", "loykrathong", "mourning"],
    ...(k === "person" ? { tag: ["สภา", "บริหาร"] } : {}),
  };
  async function upload(file: File, key: string) {
    B(true);
    try {
      const res = await fetch("/api/upload/presign", {
        method: "POST",
        body: JSON.stringify({ kind: k, size: file.size, type: file.type }),
      });
      if (!res.ok) throw Error();
      const { signed, url } = await res.json();
      if (
        !(
          await fetch(signed, {
            method: "PUT",
            headers: { "Content-Type": file.type },
            body: file,
          })
        ).ok
      )
        throw Error();
      D((prev) => ({
        ...prev,
        [key]:
          key === "more" ? [prev.more, url].filter(Boolean).join("\n") : url,
      }));
    } catch {
      alert("อัปโหลดไม่ได้ ตรวจชนิดไฟล์ ขนาดไม่เกิน 100 MB และ CORS ของ R2");
    } finally {
      B(false);
    }
  }
  return (
    <div className="gridcards">
      <div className="panel">
        <h3>{editors[k]}</h3>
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
              D(k === "site" ? { ...copyLabels, ...docs, ...r.data } : r.data);
            }}
          >
            {r.data.title} {r.data.year}
          </button>
        ))}
      </div>
      {(id || !["site", "policy"].includes(k)) && (
        <form
          key={id}
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            change({
              op: "save",
              k,
              id,
              d: Object.fromEntries(
                keys.filter((f) => d[f] !== undefined).map((f) => [f, d[f]]),
              ),
            });
          }}
        >
          <fieldset disabled={busy}>
            {k === "site" && (
              <p>
                เปลี่ยนภาพหรือใส่ลิงก์ HTTPS ได้โดยตรง
                ในคู่มือและนโยบายให้พิมพ์หัวข้อแล้วขึ้นบรรทัดใหม่เพื่อเขียนเนื้อหา
                เว้นหนึ่งบรรทัดเมื่อเริ่มหัวข้อถัดไป
              </p>
            )}
            {k === "sheet" && (
              <p>
                อัปโหลดไฟล์แรกในช่องลิงก์ เพิ่ม PDF ต่อท้ายได้ทีละไฟล์
                บันทึกแล้วไปที่ข้อสอบเพื่อเลือกชีทนี้
              </p>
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
              <p>ไฟล์ R2 เป็นสาธารณะทันที ตรวจเอกสารและยืนยันทั้งสองข้อก่อนเลือกไฟล์</p>
            )}
            {keys.map((f) => {
              const set = (v: any) => D({ ...d, [f]: v });
              const props = {
                value: d[f] ?? "",
                required: required(k, f),
                onChange: (e: any) => set(e.target.value),
              };
              const file =
                ["image", "logo", "crest", "crown", "more"].includes(f) ||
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
                    {k === "site" && f === "body"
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
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    ) : [
                        "body",
                        "choices",
                        "privacy",
                        "terms",
                        "guide",
                        "more",
                        "benefits",
                        "contact",
                        "explain",
                      ].includes(f) ? (
                      <textarea {...props} />
                    ) : (
                      <input
                        {...props}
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
                  {file && d[f] && !["url", "more"].includes(f) && (
                    <div
                      className={
                        ["person", "house"].includes(k)
                          ? "portrait portrait-preview"
                          : "media-preview"
                      }
                    >
                      <div className="portrait-frame">
                        <img
                          src={d[f]}
                          alt="ตัวอย่างก่อนบันทึก"
                          style={{
                            transform:
                              "scale(" +
                              Math.min(1.8, Math.max(1, Number(d.zoom || 1))) +
                              ")",
                          }}
                        />
                      </div>
                    </div>
                  )}
                  {file && (
                    <input
                      type="file"
                      aria-label={"อัปโหลด" + labels[f]}
                      disabled={k === "portfolio" && !(d.consent && d.redacted)}
                      accept={
                        ["url", "more"].includes(f)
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
                  confirm("ลบรายการนี้?") && change({ op: "delete", k, id })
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
  const [k, K] = useState(available[0]),
    [copied, C] = useState(false);
  useEffect(() => {
    const key = location.hash.slice(1);
    if (available.includes(key)) K(key);
  }, [role]);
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
              change({ op: "owner", k: "profiles", d: { role: "rollover" } })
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
            onClick={() => {
              K(key);
              history.replaceState(null, "", "#" + key);
            }}
          >
            {editors[key]}
          </button>
        ))}
      </div>
      {fields[k] ? (
        <Editor key={k} k={k} rows={rows} year={years[0]} />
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
                        change({ op: "owner", k, id: item.id, d: { role } });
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
                              });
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
