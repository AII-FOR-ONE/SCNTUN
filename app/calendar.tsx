"use client";
import { useState, useEffect } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CalendarPlus,
} from "lucide-react";
import { Row, today } from "./model";
import { dateText } from "./client";
const iso = (d: Date) => d.toISOString().slice(0, 10);
const labels = ["กำลังจะมาถึง", "กำลังดำเนินการ", "ผ่านแล้ว"];
export function Calendar({
  rows,
  synced,
  compact = false,
}: {
  rows: Row[];
  synced?: number;
  compact?: boolean;
}) {
  const now = today();
  const status = ({ data: d }: Row) => (now < d.date ? 0 : now > d.end ? 2 : 1);
  const [day, setDay] = useState(now),
    [q, Q] = useState(""),
    [cat, C] = useState("ทุกหมวด"),
    [phase, P] = useState("ทุกสถานะ");
  useEffect(() => {
    const v = location.hash.slice(1);
    if (/^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)))
      setDay(v);
  }, []);
  const month = new Date(day.slice(0, 7) + "-01T00:00:00Z");
  const move = (n: number) => {
    month.setUTCMonth(month.getUTCMonth() + n);
    setDay(iso(month));
  };
  const period = day.slice(0, 7);
  const within = rows.filter(
    (r) =>
      r.data.date.slice(0, 7) <= period && r.data.end.slice(0, 7) >= period,
  );
  const list = (
    q.trim()
      ? rows.filter(
          (r) => !r.data.source || r.data.date.startsWith(day.slice(0, 4)),
        )
      : within
  )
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
  function card(row: Row) {
    const { id, data: d } = row;
    const end = iso(new Date(Date.parse(d.end) + 86400000));
    return (
      <article key={id} className="panel event">
        <span className="badge">{d.tag}</span>{" "}
        <span className="badge">{labels[status(row)]}</span>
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
          {d.url && (
            <a href={d.url}>
              รายละเอียด{" "}
              <ArrowUpRight aria-hidden="true" className="inline" size={16} />
            </a>
          )}
        </div>
      </article>
    );
  }
  const monthLabel = month.toLocaleDateString("th-TH", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const next = rows
    .filter((r) => r.data.end >= now)
    .sort((a, b) => a.data.date.localeCompare(b.data.date))
    .slice(0, 6);
  return (
    <>
      {!compact && (
        <>
          <div className="between calendar-note">
            <p>
              วันหยุดไทยจาก{" "}
              <a href="https://calendar.google.com/calendar/ical/th.th%23holiday%40group.v.calendar.google.com/public/basic.ics">
                Google Calendar
              </a>{" "}
              รวมวันชดเชย กำหนดหยุดเรียนให้ยึดประกาศโรงเรียน
            </p>
            {synced && (
              <small>
                อัปเดต {dateText(new Date(synced + 25200000).toISOString())}
              </small>
            )}
          </div>
          <div className="stats">
            {["เดือนนี้", ...labels].map((name, i) => (
              <button
                key={name}
                className="panel"
                onClick={() => P(i ? name : "ทุกสถานะ")}
              >
                <small>{name}</small>
                <b>
                  {i
                    ? within.filter((r) => status(r) === i - 1).length
                    : within.length}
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
                  {["ทุกหมวด", ...new Set(rows.map((r) => r.data.tag))].map(
                    (v) => (
                      <button
                        key={v}
                        className={cat === v ? "active" : ""}
                        onClick={() => C(v)}
                      >
                        {v}
                      </button>
                    ),
                  )}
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
        </>
      )}
      <div className="calendar-layout">
        <section className="panel">
          <div className="between">
            <h2>{compact ? monthLabel : "ปฏิทินรายเดือน"}</h2>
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
          {!compact && <h3>{monthLabel}</h3>}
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
                      dateText(date) +
                      " " +
                      events.map((r) => r.data.title).join(" ")
                    }
                    className={
                      (events.some((r) => r.data.source) ? "holiday " : "") +
                      (date === now ? "today " : "") +
                      (date === day ? "selected " : "") +
                      (date.slice(0, 7) !== day.slice(0, 7) ? "faded" : "")
                    }
                    onClick={() => setDay(date)}
                  >
                    <b>{Number(date.slice(-2))}</b>
                    {events.slice(0, compact ? 2 : 1).map((r) => (
                      <span
                        key={r.id}
                        className={
                          r.data.source
                            ? "off"
                            : /สอบ|วิชาการ/.test(r.data.tag)
                              ? "exam"
                              : "activity"
                        }
                      >
                        {r.data.title}
                      </span>
                    ))}
                  </button>
                );
              },
            )}
          </div>
          {compact && (
            <div className="day-info">
              <div>
                <span className="off">วันหยุด</span>
                <span className="exam">วิชาการ / สอบ</span>
                <span className="activity">กิจกรรม</span>
              </div>
              {chosen.map((r) => (
                <a key={r.id} href={"/calendar#" + day}>
                  {r.data.title} <ArrowUpRight size={15} />
                </a>
              ))}
              {!chosen.length && <small>{dateText(day)} · ไม่มีรายการ</small>}
            </div>
          )}
        </section>
        <section className="panel">
          {compact ? (
            <>
              <h3>กำหนดการที่ใกล้ถึง</h3>
              <small>ปฏิทินโรงเรียน</small>
            </>
          ) : (
            <>
              <small>วันที่เลือก</small>
              <h3>{dateText(day)}</h3>
              {chosen.length ? (
                chosen.map(card)
              ) : (
                <p>ไม่มีรายการในวันนี้ เลือกวันที่มีจุดสีเพื่อดูรายละเอียด</p>
              )}
              <hr />
              <h3>{q.trim() ? "ผลการค้นหา" : "กำหนดการเดือนนี้"}</h3>
            </>
          )}
          {compact && !next.length && <p>ยังไม่มีกำหนดการใหม่</p>}
          {(compact ? next : list).map(({ id, data: d }) => (
            <button
              key={id}
              className={
                d.source
                  ? "listing holiday off"
                  : /สอบ|วิชาการ/.test(d.tag)
                    ? "listing exam"
                    : "listing activity"
              }
              onClick={() => setDay(d.date)}
            >
              <div>
                {d.title}
                <small>{dateText(d.date)}</small>
                {compact && <small>{d.tag}</small>}
              </div>
              <ChevronRight size={15} />
            </button>
          ))}
        </section>
      </div>
      {!compact &&
        labels.map((v, i) => {
          const items = list.filter((r) => !r.data.source && status(r) === i);
          return (
            items.length > 0 && (
              <section key={v} className="event-list">
                <h2>{v}</h2>
                <div className="gridcards">{items.map(card)}</div>
              </section>
            )
          );
        })}
      {!compact && !list.length && <p>ไม่มีรายการในเดือนนี้</p>}
    </>
  );
}
