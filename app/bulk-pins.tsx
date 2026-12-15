"use client";
import { useState } from "react";
import { api } from "./client";
import type { Row } from "./model";
import { Plan } from "./tools";

export function BulkPins({ rows }: { rows: Row[] }) {
  const plans = rows.filter((r) => r.kind === "plan");
  const [id, set] = useState(plans[0]?.id || ""),
    [input, write] = useState(""),
    [busy, saving] = useState(false);
  const plan = plans.find((r) => r.id === id)?.data;
  if (!plan)
    return (
      <p className="panel">
        เพิ่มภาพในเมนูผังอาคารก่อน แล้วจึงวางรายชื่อห้องหลายห้องพร้อมกันได้
      </p>
    );
  const { building, floor } = plan;
  const lines = input
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim());
  const names = new Set(
    rows
      .filter(
        (r) =>
          r.kind === "pin" &&
          r.data.building === building &&
          r.data.floor === floor,
      )
      .map((r) => r.data.title),
  );
  const pins: Row[] = [],
    bad: number[] = [];
  lines.forEach((line, i) => {
    const [title, dep, x, y, ...rest] = line
      .split(/[\t,]/)
      .map((v) => v.trim());
    if (
      !title ||
      names.has(title) ||
      !dep ||
      !x ||
      !y ||
      rest.length ||
      ![x, y].every((n) => Number(n) >= 0 && Number(n) <= 100)
    ) {
      bad.push(i + 1);
      return;
    }
    names.add(title);
    pins.push({
      id: String(i),
      kind: "pin",
      data: { title, dep, building, floor, x, y },
    });
  });
  return (
    <details className="instructions">
      <summary>นำเข้าหลายห้องพร้อมกัน</summary>
      <label>
        เลือกผัง
        <select value={id} onChange={(e) => set(e.target.value)}>
          {plans.map((r) => (
            <option key={r.id} value={r.id}>
              {r.data.building} · {r.data.floor} · {r.data.title}
            </option>
          ))}
        </select>
      </label>
      <p>
        คัดลอก 4 คอลัมน์จากตาราง หรือเลือก CSV ที่ไม่มีหัวตาราง เรียงเป็น ชื่อห้อง, ฝ่าย, X, Y
        โดยวัดจากมุมซ้ายบนเป็นเปอร์เซ็นต์ ครั้งละไม่เกิน 300 ห้อง
      </p>
      <input
        type="file"
        accept=".csv,.tsv,.txt"
        aria-label="รายชื่อห้อง"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (file && file.size < 200000) write(await file.text());
          else if (file) alert("เลือกไฟล์ไม่เกิน 200 KB");
        }}
      />
      <textarea
        aria-label="พิกัดหลายห้อง"
        placeholder="ชื่อห้อง,ฝ่าย,X,Y"
        value={input}
        onChange={(e) => write(e.target.value)}
      />
      {bad.length > 0 && (
        <p role="alert">ข้อมูลไม่ครบ พิกัดผิด หรือชื่อซ้ำในบรรทัด {bad.join(", ")}</p>
      )}
      {pins.length > 300 ? (
        <p>แบ่งข้อมูลครั้งละ 300 ห้อง</p>
      ) : (
        <Plan src={plan.image} pins={pins} selected="" />
      )}
      <button
        className="btn mb-4"
        disabled={!pins.length || !!bad.length || pins.length > 300 || busy}
        onClick={async () => {
          if (!confirm("บันทึก " + pins.length + " ห้องลงผังนี้?")) return;
          saving(true);
          if (await api({ k: "pin", op: "bulk", d: pins.map((r) => r.data) })) {
            write("");
            window.dispatchEvent(new Event("scntun:saved"));
          }
          saving(false);
        }}
      >
        บันทึก {pins.length} ห้อง
      </button>
    </details>
  );
}
