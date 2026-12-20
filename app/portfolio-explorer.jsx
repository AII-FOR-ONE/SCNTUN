"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  Check,
  GraduationCap,
  Compass,
  Clock3,
  ChevronDown,
  BookOpen,
  ChevronRight,
  CalendarDays,
  Tent,
  Trophy,
  Search,
  X,
} from "lucide-react";

import { QRCodeSVG } from "qrcode.react";
import { dateText } from "./client";
import sources from "./opportunity-sources.json";
import {
  facultyName,
  portfolioQuery,
  publishedPortfolio,
  universityName,
} from "./portfolio-search";
import { Reader } from "./reader";
import { useDiscovery, useOpenCamps } from "./discover";
import { interests, hasTopic } from "./topics";

const storage = "scntun-opportunities-v1";
const tabs = {
  portfolio: "พอร์ต",
  camps: "ค่ายและแข่งขัน",
  universities: "มหาวิทยาลัย",
  saved: "บันทึกไว้",
};
const tabIcons = {
  portfolio: BookOpen,
  camps: Compass,
  universities: GraduationCap,
  saved: Bookmark,
};
const categories = {
  camps: { label: "หาค่าย", type: "ค่าย", icon: Tent },
  activities: { label: "หากิจกรรม", type: "กิจกรรม", icon: CalendarDays },
  contests: { label: "หางานแข่ง", type: "การแข่งขัน", icon: Trophy },
};
function categoryOf({ tag, title, topics }) {
  // Explicit admin selections take precedence over keywords in the title.
  if (tag === "ค่าย" || tag === "กิจกรรม" || tag === "การแข่งขัน") return tag;
  if (
    /แข่งขัน|งานแข่ง|ประกวด|contest|hackathon|competition/i.test(title) ||
    /ประกวดแข่งขัน/.test(topics)
  )
    return "การแข่งขัน";
  if (/ค่าย|\b(?:boot[ -]?)?camp\b|camp\s*#|แคมป์/i.test(title)) return "ค่าย";
  return "กิจกรรม";
}
// Keep existing local bookmark IDs even for sources listed under both types.
const catalog = [];
const sourceIds = new Map();
sources.forEach(([category, name, url, desc], i) => {
  const id = "source-" + (i + 4);
  const existing = catalog.find((item) => item.url === url);
  sourceIds.set(id, existing?.id || id);
  if (existing) {
    existing.desc += " · " + desc;
    return;
  }
  catalog.push({
    id,
    name,
    url,
    desc,
    type: category,
    tab: category === "มหาวิทยาลัย" ? "universities" : "camps",
  });
});
const topicAliases = {
  คณิต: "คณิตศาสตร์",
  วิทย์: "วิทยาศาสตร์",
  วิทยาศาสตร์: "วิทยาศาสตร์",
  คอม: "คอมพิวเตอร์",
  วิศวะ: "วิศวกรรม",
  math: "คณิตศาสตร์",
  science: "วิทยาศาสตร์",
};
function matchesActivity(item, filter, words) {
  const data = item.meta || { title: item.name, body: item.desc };
  if (!hasTopic(data, filter)) return false;
  const text = [
    item.name,
    item.type,
    data.tag === "ค่ายและกิจกรรม" ? "" : data.tag,
    data.body,
    data.topics,
    data.source,
  ]
    .join(" ")
    .toLowerCase();
  return words.every(
    (word) =>
      text.includes(word) ||
      (Object.hasOwn(topicAliases, word) && hasTopic(data, topicAliases[word])),
  );
}
function safe(url) {
  return (
    typeof url === "string" &&
    /^(?:https:\/\/[a-z0-9.-]+(?::443)?(?:[/?#]|$)|\/(?!\/))/i.test(url) &&
    !/[\s\\]/.test(url)
  );
}
// Imported listings sometimes use decorative emoji as bullets.
function listingText(value) {
  return String(value || "")
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]/gu, "")
    .replace(/ +/g, " ")
    .trim();
}
function opportunities(rows) {
  const seen = new Set();
  return rows
    .filter((r) => {
      if (r.kind !== "camp" || !safe(r.data.url) || seen.has(r.data.url))
        return false;
      seen.add(r.data.url);
      return true;
    })
    .map(({ id, data: d }) => ({
      id: "camp-" + id,
      tab: "camps",
      type: categoryOf(d),
      name: listingText(d.title) || categoryOf(d),
      desc: listingText(d.body).slice(0, 215),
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
    <section className="pf-shelf" aria-label="คลังพอร์ต">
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
function ResourceCard({ item, marked, toggle, index }) {
  const kind = Object.keys(categories).find(
    (key) => categories[key].type === item.type,
  );
  const Icon = categories[kind]?.icon || GraduationCap;
  const dialog = useRef(null);
  const [expanded, expand] = useState(false);
  const url = new URL(item.url, location.origin).href;
  const canEncode = new TextEncoder().encode(url).length <= 2900;
  const action = marked ? "เลิกบันทึก" : "บันทึก";
  const link = (
    <a
      className="pf-details"
      aria-label={"ดูรายละเอียด " + item.name + " (เปิดในแท็บใหม่)"}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      ดูรายละเอียด <ArrowUpRight size={17} aria-hidden="true" />
    </a>
  );
  return (
    <article
      className="panel pf-resource"
      data-kind={kind}
      style={{ "--i": Math.min(index, 5) }}
    >
      <div className="pf-resource-top">
        <span className="pf-category">
          <Icon size={16} aria-hidden="true" />
          {item.type}
        </span>
        <button
          type="button"
          className="pf-mark"
          title={action}
          aria-label={action + " " + item.name}
          aria-pressed={marked}
          onClick={toggle}
        >
          <Bookmark
            size={20}
            strokeWidth={1.8}
            fill={marked ? "currentColor" : "none"}
          />
        </button>
      </div>
      <h3>{item.name}</h3>
      {item.desc && <p>{item.desc}</p>}
      {item.meta?.source && <small>{item.meta.source}</small>}
      {item.date && (
        <small>
          <Clock3 size={15} aria-hidden="true" />
          ปิดรับ {dateText(item.date)}{item.meta?.time ? " เวลา "+item.meta.time+" น." : ""}
        </small>
      )}
      <div className="pf-resource-actions">
        {link}
        {canEncode && (
          <button
            type="button"
            className="pf-qr"
            aria-label={"ขยาย QR Code " + item.name}
            aria-haspopup="dialog"
            onClick={() => {
              expand(true);
              dialog.current.showModal();
            }}
          >
            <QRCodeSVG
              value={url}
              aria-hidden="true"
              size={84}
              marginSize={4}
            />
          </button>
        )}
      </div>
      {canEncode && (
        <dialog
          ref={dialog}
          onClose={() => expand(false)}
          className="pf-qr-dialog"
          aria-label={"QR Code " + item.name}
          onClick={(e) => {
            if (e.target === dialog.current) dialog.current.close();
          }}
        >
          <div>
            <button
              type="button"
              aria-label="ปิด QR Code"
              onClick={() => dialog.current.close()}
            >
              <X size={22} />
            </button>
            <h3>{item.name}</h3>
            {expanded && (
              <QRCodeSVG
                value={url}
                title={"QR Code " + item.name}
                size={300}
                marginSize={4}
              />
            )}
            {link}
          </div>
        </dialog>
      )}
    </article>
  );
}
export default function PortfolioExplorer({ rows }) {
  const [tab, setTab] = useState("portfolio"),
    [q, query] = useState(""),
    [filter, choose] = useState(""),
    [saved, setSaved] = useState([]),
    [limit, more] = useState(16);
  const [notice, notify] = useState(null);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(null), 2300);
    return () => clearTimeout(timer);
  }, [notice]);
  const isEvent = Object.hasOwn(categories, tab);
  const activeTab = isEvent ? "camps" : tab;
  const needsFeed =
    isEvent || (tab === "saved" && saved.some((id) => id.startsWith("camp-")));
  const feed = useDiscovery(needsFeed ? "policies/portfolio-camp" : "inactive");
  const loading = needsFeed && !feed;
  const openRows=useOpenCamps([...rows,...(feed?.rows || [])]);
  function reset() {
    notify(null);
    query("");
    choose("");
    more(16);

  }
  function switchTab(id) {
    if (tab === id) return;
    history.replaceState(
      history.state,
      "",
      location.pathname +
        location.search +
        (id === "portfolio" ? "" : "#" + id),
    );
    setTab(id);
    reset();
  }
  useEffect(() => {
    function restore() {
      const key = location.hash.slice(1);
      setTab(
        Object.hasOwn(tabs, key) || Object.hasOwn(categories, key)
          ? key
          : "portfolio",
      );
      reset();
    }
    restore();
    window.addEventListener("hashchange", restore);
    try {
      const value = JSON.parse(localStorage.getItem(storage) || "[]");
      if (Array.isArray(value))
        setSaved([
          ...new Set(
            value
              .filter((v) => typeof v === "string")
              .map((v) => sourceIds.get(v) || v),
          ),
        ]);
    } catch {}
    return () => window.removeEventListener("hashchange", restore);
  }, []);
  const navigation = (
    <div className="pf-tabs" role="group" aria-label="หมวดหมู่">
      {Object.entries(tabs).map(([id, label]) => {
        const Icon = tabIcons[id];
        return (
          <button
            key={id}
            aria-pressed={activeTab === id}
            onClick={() => {
              if (activeTab !== id) switchTab(id);
            }}
          >
            <Icon size={19} aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
  if (tab === "portfolio")
    return (
      <section className="pf" aria-label="คลังพอร์ตและกิจกรรม">
        {navigation}
        <PortfolioShelf rows={rows} />
      </section>
    );
  const available = [...opportunities(openRows), ...catalog.filter(r=>!isEvent)].filter(
    (r) => (tab === "saved" ? saved.includes(r.id) : activeTab === r.tab),
  );
  const words = q
    .trim()
    .toLowerCase()
    .replace(/งานแข่ง/g, "แข่ง")
    .split(/\s+/);
  const sourcesFound = isEvent ? catalog.filter(r=>r.type===categories[tab].type && matchesActivity(r,filter,words)) : [];
  const filtered = available.filter(
    (r) =>
      (!isEvent || r.type === categories[tab].type) &&
      matchesActivity(r, filter, words),
  );
  function toggle(id) {
    const next = saved.includes(id)
      ? saved.filter((x) => x !== id)
      : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      notify({
        text: next.includes(id)
          ? "บันทึกไว้ในเครื่องนี้แล้ว"
          : "นำออกจากรายการที่บันทึกแล้ว",
      });
    } catch {
      notify({ text: "บันทึกได้เฉพาะในหน้านี้ เครื่องไม่อนุญาตให้จัดเก็บ", error: true });
    }
  }
  return (
    <section className="pf" aria-label="คลังพอร์ตและกิจกรรม">
      {navigation}
      {isEvent && (
        <div
          className="pf-kinds"
          style={{ "--position": Object.keys(categories).indexOf(tab) }}
          role="group"
          aria-label="เลือกประเภทที่ต้องการค้นหา"
        >
          {Object.entries(categories).map(
            ([id, { label, type, icon: Icon }]) => (
              <button
                key={id}
                aria-label={label}
                aria-pressed={id === tab}
                onClick={() => switchTab(id)}
              >
                <Icon size={20} aria-hidden="true" />
                <span>{label}</span>
                <small aria-hidden="true">
                  {loading
                    ? "…"
                    : available.filter((r) => r.type === type).length}
                </small>
              </button>
            ),
          )}
        </div>
      )}
      <div className="pf-filter">
        <label>
          <Search size={19} />
          <input
            type="search"
            placeholder={
              isEvent
                ? filter
                  ? "ค้นหาชื่อ"
                  : "ค้นหาชื่อหรือวิชา"
                : "ค้นหาตามชื่อหรือหัวข้อ"
            }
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
            className={filter ? "pf-chosen" : undefined}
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
      </div>
      <div className="pf-summary">
        <h2>
          <span role="status">
            {loading ? "กำลังโหลด…" : filtered.length + " รายการ"}
          </span>
        </h2>
        {(q || filter) && (
          <button
            className="pf-reset"
            aria-label="ล้างการค้นหาและตัวกรอง"
            onClick={reset}
          >
            <X size={16} /> ล้าง
          </button>
        )}
        {isEvent && !loading && <small>เฉพาะที่ยังเปิดรับสมัคร · เวลาไทย</small>}
      </div>
      <div role="status" className="pf-feedback">
        {notice && (
          <span>
            {!notice.error && <Check size={18} aria-hidden="true" />}
            {notice.text}
          </span>
        )}
      </div>
      {filtered.length ? (
        <div key={tab} className="pf-grid pf-resources">
          {filtered.slice(0, limit).map((r, index) => (
            <ResourceCard
              key={r.id}
              item={r}
              index={index}
              marked={saved.includes(r.id)}
              toggle={() => toggle(r.id)}
            />
          ))}
        </div>
      ) : (
        <div className="panel pf-empty">
          {tab === "saved" ? (
            <Bookmark aria-hidden="true" size={30} />
          ) : (
            <Search aria-hidden="true" size={30} />
          )}
          <h2>
            {loading
              ? "กำลังค้นหารายการ…"
              : q || filter
                ? "ไม่พบรายการที่ตรงกัน"
                : tab === "saved"
                  ? "ยังไม่มีรายการที่บันทึกไว้"
                  : "ยังไม่มีรายการในหมวดนี้"}
          </h2>
          {!loading &&
            (q || filter ? (
              <p>ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง</p>
            ) : (
              tab === "saved" && <p>กดปุ่มบุ๊กมาร์กบนการ์ดเพื่อเก็บไว้ในเครื่องนี้</p>
            ))}
        </div>
      )}
      {filtered.length > limit && (
        <button className="btn pf-more" onClick={() => more(limit + 16)}>
          ดูเพิ่มเติม <ChevronDown size={18} aria-hidden="true" />
        </button>
      )}
      {sourcesFound.length>0 && (
        <details className="pf-sources" key={tab+"-sources-"+!!q.trim()} open={!!q.trim() && !filtered.length}>
          <summary>เว็บไซต์ค้นหาเพิ่มเติม ({sourcesFound.length})</summary>
          <div className="pf-grid pf-resources">
            {sourcesFound.map((r,index)=><ResourceCard key={r.id} item={r} index={index}
              marked={saved.includes(r.id)} toggle={()=>toggle(r.id)} />)}
          </div>
        </details>
      )}
    </section>
  );
}
