"use client";
import { useEditing } from "./DraftDesk";
import { useRef, useState } from "react";
import type { Data, Row } from "./model";
import { academicYearChoices } from "./academic-years";
import { PolicyPicker } from "./CouncilPolicies";
import "./policy-editor.css";

export function policyDate(date: string) {
  return new Date(date + "T00:00:00+07:00").toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function PolicyEditor({
  rows,
  years,
  submit,
}: {
  rows: Row[];
  years: number[];
  submit: (payload: Data) => Promise<boolean>;
}) {
  const list = rows
    .filter((r) => r.kind === "pledge")
    .sort(
      (a, b) => +b.data.year - +a.data.year || +a.data.number - +b.data.number,
    );
  const [draft, setDraft] = useState<Data | null>(null);
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const editing = useEditing("pledge", draft, busy);
  const top = useRef<HTMLDivElement>(null);
  const available = academicYearChoices(years, rows);
  function focusPanel() {
    requestAnimationFrame(() => {
      top.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ block: "start" });
    });
  }
  function open(row?: Row) {
    let number = 1;
    while (
      list.some((r) => +r.data.year === years[0] && +r.data.number === number)
    )
      number++;
    setMessage("");
    setId(row?.id || "");
    const initial = row
      ? { ...row.data }
      : {
          year: String(years[0]),
          number: String(number),
          title: "",
          body: "",
        };
    editing.mark(initial);
    setDraft(initial);
    focusPanel();
  }
  function close(text = "") {
    setDraft(null);
    setId("");
    setMessage(text);
    focusPanel();
  }
  const duplicate =
    draft &&
    list.some(
      (r) =>
        r.id !== id &&
        +r.data.year === +draft.year &&
        +r.data.number === +draft.number,
    );
  async function save(op: "save" | "delete") {
    if (busy || !draft) return;
    if (op === "delete" && !confirm("ลบนโยบาย “" + draft.title + "” หรือไม่?"))
      return;
    if (op === "save" && (duplicate || !draft.title.trim())) return;
    setBusy(true);
    try {
      const ok = await submit({
        op,
        k: "pledge",
        id,
        d: op === "save" ? { ...draft, title: draft.title.trim() } : undefined,
      });
      if (ok) close(op === "delete" ? "ลบนโยบายแล้ว" : "บันทึกนโยบายแล้ว");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="policy-manager panel" ref={top} tabIndex={-1}>
      {!draft ? (
        <>
          <div className="pm-head">
            <h3>นโยบายสภานักเรียน · {list.length}</h3>
            <button type="button" className="btn" onClick={() => open()}>
              + เพิ่มนโยบาย
            </button>
          </div>
          {message && <p role="status">{message}</p>}
          {!list.length && <p>ยังไม่มีนโยบายเผยแพร่</p>}
          {list.map(({ id, data }, index) => (
            <div className="pm-item" key={id}>
              <div>
                <small>
                  ข้อ {data.number} · ปีการศึกษา {data.year}
                  {data.date && " · " + policyDate(data.date)}
                </small>
                <strong>{data.title}</strong>
              </div>
              <button
                type="button"
                className="pm-edit"
                aria-label={"แก้ไขนโยบายข้อ " + data.number + " " + data.title}
                onClick={() => open(list[index])}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="m15 5 4 4M4 20l4.6-1L21 6.6a2.8 2.8 0 0 0-4-4L4.9 15.1 4 20Z" />
                </svg>
                แก้ไข
              </button>
            </div>
          ))}
        </>
      ) : (
        <form
          className="edit-form"
          onSubmit={(event) => {
            event.preventDefault();
            void save("save");
          }}
        >
          <fieldset disabled={busy}>
            <div className="pm-head">
              <h3>{id ? "แก้ไขนโยบาย" : "เพิ่มนโยบาย"}</h3>
              <button
                type="button"
                onClick={() => editing.canLeave() && close()}
              >
                ยกเลิก
              </button>
            </div>
            <div className="pm-meta">
              <label>
                ปีการศึกษา
                <select
                  value={draft.year}
                  onChange={(e) =>
                    setDraft({ ...draft, year: e.target.value, memberIds: "" })
                  }
                >
                  {available.map((year) => (
                    <option key={year}>{year}</option>
                  ))}
                </select>
              </label>
              <label>
                นโยบายข้อที่
                <input
                  value={draft.number}
                  required
                  pattern="[1-9][0-9]{0,2}"
                  inputMode="numeric"
                  onChange={(e) =>
                    setDraft({ ...draft, number: e.target.value })
                  }
                />
              </label>
              <label>
                วันที่นโยบาย (ไม่บังคับ)
                <input
                  type="date"
                  value={draft.date || ""}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                />
              </label>
            </div>
            {duplicate && (
              <p role="alert">มีนโยบายเลขข้อนี้ในปีที่เลือกแล้ว กรุณาใช้เลขอื่น</p>
            )}
            {+draft.year !== years[0] && (
              <p>
                ปีหลักคือ {years[0]} ·{" "}
                {+draft.year > years[0]
                  ? "นโยบายนี้จะปรากฏเมื่อเปิดปีการศึกษาที่เลือก"
                  : "นโยบายนี้จะแสดงในปีย้อนหลัง"}
              </p>
            )}
            <p className="pm-hint">
              วันที่จะแสดงใต้ชื่อนโยบาย เมื่อบันทึกแล้วการเปลี่ยนแปลงมีผลทันที
            </p>
            <label>
              ชื่อนโยบาย
              <input
                required
                pattern=".*\S.*"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>
            <label>
              รายละเอียดนโยบาย
              <textarea
                rows={9}
                value={draft.body || ""}
                onChange={(e) => setDraft({ ...draft, body: e.target.value })}
              />
            </label>
            <PolicyPicker
              rows={rows}
              year={+draft.year}
              value={draft.memberIds}
              onChange={(memberIds) => setDraft({ ...draft, memberIds })}
            />
            <div className="save-bar">
              <button type="submit" className="btn" disabled={!!duplicate}>
                {busy ? "กำลังบันทึก…" : id ? "บันทึกการแก้ไข" : "บันทึกนโยบาย"}
              </button>
              {id && (
                <button
                  className="danger"
                  type="button"
                  onClick={() => save("delete")}
                >
                  ลบรายการ
                </button>
              )}
            </div>
          </fieldset>
        </form>
      )}
    </div>
  );
}
