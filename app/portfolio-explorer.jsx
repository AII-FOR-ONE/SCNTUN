"use client";
import { useEffect, useState } from "react";
import { Bookmark, BookOpen, ChevronRight, Search, X } from "lucide-react";
import samples from "./portfolio-samples.json";
import sources from "./opportunity-sources.json";
import Reader, { PdfPage } from "./portfolio-reader";
import Cover from "./portfolio-art";
import { useDiscovery } from "./discover";
import { interests, hasTopic } from "./topics";

const examples = samples.map((b, i) => ({
  ...b,
  no: String(i + 1).padStart(2, "0"),
  book: true,
  tab: "examples",
}));
const storage = "scntun-opportunities-v1";
const tabs = {
  examples: "พอร์ตตัวอย่าง",
  ntun: "พอร์ต NTUN",
  camps: "ค่ายและกิจกรรม",
  contests: "การแข่งขัน",
  universities: "มหาวิทยาลัย",
  saved: "บันทึกไว้",
};
const catalog = sources.map(([cat, name, url, desc], i) => ({
  id: "source-" + (i + 4),
  tab: Object.keys(tabs).find((k) => tabs[k] === cat),
  name,
  url,
  desc,
}));
const approved = (v) => v === true || v === "true" || v === 1;
function safe(url) {
  return (
    typeof url === "string" &&
    /^(?:https:\/\/[a-z0-9.-]+(?::443)?(?:[/?#]|$)|\/(?!\/))/i.test(url) &&
    !/[\s\\]/.test(url)
  );
}
function schoolBooks(rows) {
  return rows
    .filter(
      ({ kind, data: d }) =>
        kind === "portfolio" &&
        approved(d.consent) &&
        approved(d.redacted) &&
        safe(d.url) &&
        /\.pdf(?:$|[?#])/i.test(d.url),
    )
    .map(({ id, data: d }) => ({
      id: "ntun-" + id,
      tab: "ntun",
      book: true,
      name: d.title,
      faculty: d.faculty || "พอร์ต NTUN",
      subject: d.track,
      url: d.url,
    }));
}
function opportunities(rows, external) {
  const seen = new Set();
  return [...rows, ...external]
    .filter((r) => {
      if (r.kind !== "camp" || !safe(r.data.url) || seen.has(r.data.url))
        return false;
      seen.add(r.data.url);
      return true;
    })
    .map(({ id, data: d }) => ({
      id: "camp-" + id,
      tab: /แข่งขัน|ประกวด|contest|hackathon|competition/i.test(
        d.tag + " " + d.title,
      )
        ? "contests"
        : "camps",
      name: d.title,
      desc: String(d.body || "").slice(0, 215),
      date: d.date,
      url: d.url,
      meta: d,
    }));
}
function ShelfCard({ item, open, marked, toggle }) {
  return (
    <article className="pf-item">
      <button
        className="pf-open"
        onClick={() => open(item)}
        aria-label={"เปิดอ่านพอร์ต " + item.name}
      >
        <span className="pf-jacket">
          {item.url ? (
            <PdfPage thumbnail url={item.url} />
          ) : (
            <Cover book={item} />
          )}
        </span>
        <span className="pf-meta">{item.faculty}</span>
        <strong>{item.name}</strong>
        <span className="pf-read">
          <BookOpen size={16} />
          {item.url ? "เปิดอ่าน PDF" : "เปิดอ่าน · 5 หน้า"}
          <ChevronRight size={16} />
        </span>
      </button>
      <button
        className="pf-save"
        aria-label={"บันทึก " + item.name}
        aria-pressed={marked}
        onClick={toggle}
      >
        <Bookmark size={18} fill={marked ? "currentColor" : "none"} />
      </button>
    </article>
  );
}
export default function PortfolioExplorer({ rows }) {
  const [tab, setTab] = useState("examples"),
    [q, query] = useState(""),
    [filter, choose] = useState(""),
    [saved, setSaved] = useState([]),
    [limit, more] = useState(16),
    [closed, showClosed] = useState(false),
    [selected, open] = useState(null);
  const isShelf = tab === "examples" || tab === "ntun",
    isEvent = tab === "camps" || tab === "contests";
  const feed = useDiscovery(
    isEvent || (tab === "saved" && saved.some((id) => id.startsWith("camp-")))
      ? "policies/portfolio-camp"
      : "inactive",
  );
  function reset() {
    query("");
    choose("");
    more(16);
    showClosed(false);
  }
  function switchTab(t) {
    setTab(t);
    reset();
    open(null);
  }
  useEffect(() => {
    function restore() {
      const key = location.hash.slice(1);
      switchTab(Object.hasOwn(tabs, key) ? key : "examples");
    }
    restore();
    window.addEventListener("hashchange", restore);
    try {
      const value = JSON.parse(localStorage.getItem(storage) || "[]");
      if (Array.isArray(value))
        setSaved(value.filter((v) => typeof v === "string"));
    } catch {}
    return () => window.removeEventListener("hashchange", restore);
  }, []);
  const school = schoolBooks(rows);
  const resources = isShelf
    ? []
    : [...opportunities(rows, feed?.rows || []), ...catalog];
  const all = [...examples, ...school, ...resources];
  const entries = all.filter((r) =>
    tab === "saved" ? saved.includes(r.id) : tab === r.tab,
  );
  const faculties = [
    ...new Set(entries.map((r) => r.faculty).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, "th"));
  const words = q.trim().toLowerCase().split(/\s+/);
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Bangkok",
  }).format(new Date());
  const filtered = entries.filter(
    (r) =>
      (!isEvent || closed || !r.date || r.date >= today) &&
      (!filter ||
        (isEvent
          ? hasTopic(r.meta || { title: r.name, body: r.desc }, filter)
          : r.faculty === filter)) &&
      words.every((w) =>
        [r.name, r.faculty, r.subject, r.project, r.desc, r.meta?.topics]
          .join(" ")
          .toLowerCase()
          .includes(w),
      ),
  );
  function toggle(id) {
    const next = saved.includes(id)
      ? saved.filter((x) => x !== id)
      : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
    } catch {}
  }
  return (
    <section className="pf" aria-label="คลังพอร์ตและกิจกรรม">
      <div className="pf-tabs">
        {Object.entries(tabs).map(([id, label]) =>
          id === "ntun" && !school.length && tab !== id ? null : (
            <button
              key={id}
              aria-pressed={tab === id}
              onClick={() => {
                history.replaceState(
                  history.state,
                  "",
                  location.pathname +
                    location.search +
                    (id === "examples" ? "" : "#" + id),
                );
                switchTab(id);
              }}
            >
              {id === "saved" && <Bookmark size={16} />}
              {label}
            </button>
          ),
        )}
      </div>
      <div className="pf-filter">
        <label>
          <Search size={19} />
          <input
            type="search"
            placeholder={
              isShelf ? "ค้นหาคณะ สาขา หรือชื่อโครงงาน" : "ค้นหาตามชื่อหรือหัวข้อ"
            }
            aria-label="ค้นหาในหมวดนี้"
            value={q}
            onChange={(e) => {
              query(e.target.value);
              more(16);
            }}
          />
        </label>
        {(isEvent || (isShelf && faculties.length > 0)) && (
          <select
            aria-label={isEvent ? "ทุกสาขา" : "ทุกคณะ"}
            value={filter}
            onChange={(e) => {
              choose(e.target.value);
              more(16);
            }}
          >
            <option value="">{isEvent ? "ทุกสาขา" : "ทุกคณะ"}</option>
            {(isEvent ? interests : faculties).map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        )}
        {(q || filter) && (
          <button className="pf-reset" onClick={reset}>
            <X size={16} /> ล้าง
          </button>
        )}
      </div>
      {isEvent && (
        <label className="pf-check">
          <input
            type="checkbox"
            checked={closed}
            onChange={(e) => showClosed(e.target.checked)}
          />{" "}
          รวมรายการที่ปิดรับแล้ว
        </label>
      )}
      <div className="pf-summary">
        <strong role="status">
          {filtered.length} {isShelf ? "เล่ม" : "รายการ"}
        </strong>
        {tab === "examples" && (
          <span>ทุกเล่มใช้ข้อมูลสมมติเพื่อเป็นตัวอย่างการจัดพอร์ต</span>
        )}
      </div>
      {filtered.length ? (
        <div className="pf-grid">
          {filtered.slice(0, limit).map((r) =>
            r.book ? (
              <ShelfCard
                key={r.id}
                item={r}
                open={open}
                marked={saved.includes(r.id)}
                toggle={() => toggle(r.id)}
              />
            ) : (
              <article key={r.id} className="panel pf-resource">
                <h3>{r.name}</h3>
                <p>{r.desc}</p>
                {r.date && <small>ปิดรับ {r.date}</small>}
                <div>
                  <a href={r.url} target="_blank" rel="noopener noreferrer">
                    ดูรายละเอียด ↗
                  </a>
                  <button
                    aria-pressed={saved.includes(r.id)}
                    onClick={() => toggle(r.id)}
                  >
                    {saved.includes(r.id) ? "บันทึกแล้ว" : "บันทึก"}
                  </button>
                </div>
              </article>
            ),
          )}
        </div>
      ) : (
        <div className="panel empty">
          {q || filter
            ? "ไม่พบรายการที่ตรงกัน"
            : tab === "saved"
              ? "กดรูปที่คั่นหนังสือบนปกเพื่อเก็บไว้อ่านภายหลัง"
              : "ยังไม่มีรายการในหมวดนี้"}
        </div>
      )}
      {filtered.length > limit && (
        <button className="btn" onClick={() => more(limit + 16)}>
          ดูเพิ่มเติม
        </button>
      )}
      {selected && <Reader book={selected} close={() => open(null)} />}
    </section>
  );
}
