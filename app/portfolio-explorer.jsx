"use client";
import { useEffect, useState } from "react";
import { Bookmark, BookOpen, ChevronRight, Search, X } from "lucide-react";

import sources from "./opportunity-sources.json";
import {
  facultyName,
  portfolioQuery,
  publishedPortfolio,
  universityName,
} from "./portfolio-search";
import { Reader } from "./reader";
import { useDiscovery } from "./discover";
import { interests, hasTopic } from "./topics";

const storage = "scntun-opportunities-v1";
const tabs = {
  portfolio: "พอร์ต",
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
function safe(url) {
  return (
    typeof url === "string" &&
    /^(?:https:\/\/[a-z0-9.-]+(?::443)?(?:[/?#]|$)|\/(?!\/))/i.test(url) &&
    !/[\s\\]/.test(url)
  );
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
function PortfolioShelf({ rows }) {
  const [selected, open] = useState(null);
  const [q, query] = useState("");
  const [faculty, choose] = useState("");
  const [university, setUniversity] = useState("");
  const books = rows.filter(publishedPortfolio);
  useEffect(() => {
    function fromLink() {
      const fragment = location.hash;
      open(
        fragment.startsWith("#portfolio-")
          ? fragment.slice("#portfolio-".length)
          : null,
      );
    }
    fromLink();
    window.addEventListener("hashchange", fromLink);
    return () => window.removeEventListener("hashchange", fromLink);
  }, []);
  const book = books.find((b) => encodeURIComponent(b.id) === selected);
  if (book)
    return (
      <Reader
        key={book.id}
        sheet={book}
        questions={0}
        close={() => {
          if (location.hash.startsWith("#portfolio-"))
            history.replaceState(
              history.state,
              "",
              location.pathname + location.search,
            );
          open(null);
          requestAnimationFrame(() =>
            document.getElementById("portfolio-" + book.id)?.focus(),
          );
        }}
      />
    );
  const matches = portfolioQuery(q);
  const options = (values) =>
    [...new Set(values.filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "th"),
    );
  const universities = options(
    books.map((b) => universityName(b.data.university)),
  );
  const faculties = options(books.map((b) => facultyName(b.data.faculty)));
  const results = books.filter(
    ({ data }) =>
      (!university || universityName(data.university) === university) &&
      (!faculty || facultyName(data.faculty) === faculty) &&
      matches(data),
  );
  const filtered = q || faculty || university;
  function reset() {
    query("");
    choose("");
    setUniversity("");
  }
  return (
    <section className="pf pf-shelf" aria-label="คลังพอร์ต">
      <div className="pf-filter">
        <label>
          <Search size={19} />
          <input
            type="search"
            value={q}
            onChange={(e) => query(e.target.value)}
            placeholder="ค้นหาพอร์ต เช่น จุฬา วิศวะ"
            aria-label="ค้นหาพอร์ต"
          />
        </label>
        {universities.length > 0 && (
          <select
            aria-label="ทุกมหาวิทยาลัย"
            value={university}
            onChange={(e) => setUniversity(e.target.value)}
          >
            <option value="">ทุกมหาวิทยาลัย</option>
            {universities.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        )}
        {faculties.length > 0 && (
          <select
            aria-label="ทุกคณะ"
            value={faculty}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">ทุกคณะ</option>
            {faculties.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        )}
      </div>
      <div className="pf-summary">
        <strong role="status">
          {filtered ? "พบ " : ""}
          {results.length} เล่ม
        </strong>
        {filtered && (
          <button onClick={reset} className="pf-reset">
            ล้างการค้นหา
          </button>
        )}
      </div>
      {!books.length && (
        <section className="panel pf-empty" role="status">
          <BookOpen size={32} aria-hidden="true" />
          <h2>ยังไม่มีพอร์ตที่เผยแพร่</h2>
          <p>เมื่อสภานักเรียนเพิ่มพอร์ตแล้ว จะเปิดอ่านจากปกได้ที่นี่</p>
        </section>
      )}
      <div className="pf-grid">
        {results.map(({ id, data }) => (
          <article className="pf-item" key={id}>
            <button
              id={"portfolio-" + id}
              className="pf-open"
              onClick={() => open(encodeURIComponent(id))}
              aria-label={[
                "เปิดอ่านพอร์ต " + data.title,
                data.university,
                data.faculty,
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span className="pf-jacket">
                <img src={data.image} loading="lazy" alt={""} />
              </span>
              <strong>{data.title}</strong>
              {data.university && (
                <span className="pf-university">
                  {universityName(data.university)}
                </span>
              )}
              {(data.faculty || data.track) && (
                <span className="pf-meta">
                  {[data.faculty, data.track].filter(Boolean).join(" · ")}
                </span>
              )}
              <span className="pf-read">
                <BookOpen size={16} />
                เปิดอ่าน PDF
                <ChevronRight size={16} />
              </span>
            </button>
          </article>
        ))}
      </div>
      {books.length > 0 && !results.length && (
        <p className="panel empty">ไม่พบพอร์ตที่ตรงกัน ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง</p>
      )}
    </section>
  );
}
export default function PortfolioExplorer({ rows }) {
  const [tab, setTab] = useState("portfolio"),
    [q, query] = useState(""),
    [filter, choose] = useState(""),
    [saved, setSaved] = useState([]),
    [limit, more] = useState(16),
    [closed, showClosed] = useState(false);
  const isEvent = tab === "camps" || tab === "contests";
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
  }
  useEffect(() => {
    function restore() {
      const key = location.hash.slice(1);
      switchTab(Object.hasOwn(tabs, key) ? key : "portfolio");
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
  const navigation = (
    <div className="pf-tabs" role="group" aria-label="หมวดหมู่">
      {Object.entries(tabs).map(([id, label]) => (
        <button
          key={id}
          aria-pressed={tab === id}
          onClick={() => {
            if (tab === id) return;
            history.replaceState(
              history.state,
              "",
              location.pathname +
                location.search +
                (id === "portfolio" ? "" : "#" + id),
            );
            switchTab(id);
          }}
        >
          {id === "saved" && <Bookmark size={16} />}
          {label}
        </button>
      ))}
    </div>
  );
  if (tab === "portfolio")
    return (
      <>
        {navigation}
        <PortfolioShelf rows={rows} />
      </>
    );
  const entries = [...opportunities(rows, feed?.rows || []), ...catalog].filter(
    (r) => (tab === "saved" ? saved.includes(r.id) : tab === r.tab),
  );
  const words = q.trim().toLowerCase().split(/\s+/);
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Bangkok",
  }).format(new Date());
  const filtered = entries.filter(
    (r) =>
      (!isEvent || closed || !r.date || r.date >= today) &&
      (!filter ||
        hasTopic(r.meta || { title: r.name, body: r.desc }, filter)) &&
      words.every((w) =>
        [r.name, r.desc, r.meta?.topics].join(" ").toLowerCase().includes(w),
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
      {navigation}
      <div className="pf-filter">
        <label>
          <Search size={19} />
          <input
            type="search"
            placeholder={"ค้นหาตามชื่อหรือหัวข้อ"}
            aria-label="ค้นหาในหมวดนี้"
            value={q}
            onChange={(e) => {
              query(e.target.value);
              more(16);
            }}
          />
        </label>
        {isEvent && (
          <select
            aria-label="ทุกสาขา"
            value={filter}
            onChange={(e) => {
              choose(e.target.value);
              more(16);
            }}
          >
            <option value="">ทุกสาขา</option>
            {interests.map((v) => (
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
        <strong role="status">{filtered.length} รายการ</strong>
      </div>
      {filtered.length ? (
        <div className="pf-grid">
          {filtered.slice(0, limit).map((r) => (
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
          ))}
        </div>
      ) : (
        <div className="panel empty">
          {q || filter
            ? "ไม่พบรายการที่ตรงกัน"
            : tab === "saved"
              ? "ยังไม่มีรายการที่บันทึกไว้"
              : "ยังไม่มีรายการในหมวดนี้"}
        </div>
      )}
      {filtered.length > limit && (
        <button className="btn" onClick={() => more(limit + 16)}>
          ดูเพิ่มเติม
        </button>
      )}
    </section>
  );
}
