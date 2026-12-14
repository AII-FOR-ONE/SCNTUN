"use client";
import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, CalendarPlus } from "lucide-react";
import { Row, today } from "./model";
import { dateText } from "./client";
const iso = (d: Date) => d.toISOString().slice(0, 10);
const labels = ["กำลังจะมาถึง", "กำลังดำเนินการ", "ผ่านแล้ว"];
function status({ data: d }: Row) {
  return today() < d.date ? 0 : today() > d.end ? 2 : 1;
}
export function Calendar({ rows }: { rows: Row[] }) {
  const [day, setDay] = useState(today()),
    [q, Q] = useState(""),
    [cat, C] = useState("ทุกหมวด"),
    [phase, P] = useState("ทุกสถานะ");
  useEffect(() => {
    const v = location.hash.slice(1);
    if (rows.some((r) => r.data.date === v)) setDay(v);
  }, []);
  const month = new Date(day.slice(0, 7) + "-01T00:00:00Z");
  const move = (n: number) => {
    month.setUTCMonth(month.getUTCMonth() + n);
    setDay(iso(month));
  };
  const list = rows
    .filter(
      (r) =>
        (cat === "ทุกหมวด" || r.data.tag === cat) &&
        (phase === "ทุกสถานะ" || labels[status(r)] === phase) &&
        [r.data.title, r.data.body, r.data.tag]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort((a, b) => a.data.date.localeCompare(b.data.date));
  const matches = (v: string) =>
    list.filter((r) => r.data.date <= v && v <= r.data.end);
  const chosen = matches(day);
  function card({ id, data: d }: Row) {
    const end = iso(new Date(Date.parse(d.end) + 86400000));
    return (
      <article key={id} className="panel event">
        <span className="badge">{d.tag}</span>
        <h3>{d.title}</h3>
        <p>
          {dateText(d.date)}
          {d.date !== d.end && " – " + dateText(d.end)}
        </p>
        {d.body && <p>{d.body}</p>}
        <div className="flex gap-3 flex-wrap">
          <a
            href={
              "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
              encodeURIComponent(d.title) +
              "&dates=" +
              (d.date + "/" + end).replaceAll("-", "")
            }
          >
            <CalendarPlus size={16} /> เพิ่มใน Google Calendar
          </a>
          {d.url && <a href={d.url}>รายละเอียด ↗</a>}
        </div>
      </article>
    );
  }
  return (
    <>
      <div className="stats">
        {["ทั้งหมด", ...labels].map((name, i) => (
          <button
            key={name}
            className="panel"
            onClick={() => P(i ? name : "ทุกสถานะ")}
          >
            <small>{name}</small>
            <b>
              {i ? rows.filter((r) => status(r) === i - 1).length : rows.length}
            </b>
          </button>
        ))}
      </div>
      <section className="panel filters">
        <input
          aria-label="ค้นหากิจกรรม"
          placeholder="ค้นหา เช่น TCAS สอบ หรือกิจกรรม"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <div className="between">
          <div>
            <small>หมวด</small>
            <div className="tabs">
              {["ทุกหมวด", ...new Set(rows.map((r) => r.data.tag))].map((v) => (
                <button
                  key={v}
                  className={cat === v ? "active" : ""}
                  onClick={() => C(v)}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div>
            <small>สถานะ</small>
            <div className="tabs">
              {["ทุกสถานะ", ...labels].map((v) => (
                <button
                  key={v}
                  className={phase === v ? "active" : ""}
                  onClick={() => P(v)}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
      <div className="calendar-layout">
        <section className="panel">
          <div className="between">
            <h2>ปฏิทินรายเดือน</h2>
            <div className="tabs">
              <button aria-label="เดือนก่อนหน้า" onClick={() => move(-1)}>
                <ChevronLeft size={17} />
              </button>
              <button onClick={() => setDay(today())}>วันนี้</button>
              <button aria-label="เดือนถัดไป" onClick={() => move(1)}>
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
          <h3>
            {month.toLocaleDateString("th-TH", {
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            })}
          </h3>
          <div className="month">
            {"อา จ อ พ พฤ ศ ส".split(" ").map((v) => (
              <small key={v}>{v}</small>
            ))}
            {Array.from(
              {
                length:
                  Math.ceil(
                    (month.getUTCDay() +
                      new Date(
                        Date.UTC(
                          month.getUTCFullYear(),
                          month.getUTCMonth() + 1,
                          0,
                        ),
                      ).getUTCDate()) /
                      7,
                  ) * 7,
              },
              (_, i) => {
                const date = iso(
                  new Date(+month + (i - month.getUTCDay()) * 86400000),
                );
                const events = matches(date);
                return (
                  <button
                    key={date}
                    aria-label={
                      dateText(date) + " " + events.length + " รายการ"
                    }
                    className={
                      (date === day ? "selected " : "") +
                      (date.slice(0, 7) !== day.slice(0, 7) ? "faded" : "")
                    }
                    onClick={() => setDay(date)}
                  >
                    <b>{Number(date.slice(-2))}</b>
                    {events.length > 0 && <span>{events[0].data.title}</span>}
                  </button>
                );
              },
            )}
          </div>
        </section>
        <section className="panel">
          <small>วันที่เลือก</small>
          <h3>{dateText(day)}</h3>
          {chosen.length ? (
            chosen.map(card)
          ) : (
            <p>ไม่มีรายการในวันนี้ เลือกวันที่มีจุดสีเพื่อดูรายละเอียด</p>
          )}
          <hr />
          <h3>กำหนดการทั้งหมด</h3>
          {list.map(({ id, data: d }) => (
            <button key={id} className="listing" onClick={() => setDay(d.date)}>
              <div>
                {d.title}
                <small>{dateText(d.date)}</small>
              </div>
              <ChevronRight size={15} />
            </button>
          ))}
        </section>
      </div>
      {labels.map((v, i) => {
        const items = list.filter((r) => status(r) === i);
        return (
          items.length > 0 && (
            <section key={v} className="event-list">
              <h2>{v}</h2>
              <div className="gridcards">{items.map(card)}</div>
            </section>
          )
        );
      })}
      {!list.length && <p>ไม่พบกำหนดการที่ตรงกับเงื่อนไข</p>}
    </>
  );
}
