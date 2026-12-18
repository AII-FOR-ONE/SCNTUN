"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, ArrowUpRight, X } from "lucide-react";
import { directory, matchesRoom } from "./campus";
import Link from "next/link";
import { today, type Row } from "./model";
import { portfolioQuery, publishedPortfolio } from "./portfolio-search";
import { dateText } from "./client";
const shortcuts = [
  ["/policies/academic", "คำนวณเกรด", "เกรด 4 คะแนน GPAX"],
  ["/policies/academic#sheets", "ชีทเรียนและแบบทดสอบ", "ข้อสอบ สอวน."],
  ["/policies/portfolio-camp#camps", "หาค่าย", "สมัคร คอม คณิต วิทย์"],
  ["/policies/portfolio-camp#activities", "หากิจกรรม", "เวิร์กชอป เปิดบ้าน จิตอาสา"],
  ["/policies/portfolio-camp#contests", "หางานแข่ง", "การแข่งขัน ประกวด คอม คณิต วิทย์"],
  ["/policies/portfolio-camp", "คลังพอร์ต", "Portfolio พอร์ตรุ่นพี่ พอร์ตตัวอย่าง"],
  ["/policies/community", "ของหายและของที่พบ", "คอมมูนิตี้ แชท ทีม"],
  ["/policies/community#poll", "โพลนักเรียน", "แบบสอบถาม"],
  ["/policies/school-map", "แผนที่โรงเรียน", "ค้นหาห้อง อาคาร"],
  ["/policies/pm25", "ฝุ่นและอากาศ", "PM2.5 ฝน สภาพอากาศ"],
  ["/calendar", "ปฏิทินการศึกษา", "วันหยุด สอบ"],
  ["/directory", "ทำเนียบ", "ผู้บริหาร คณะสี สภานักเรียน"],
  ["/announcements", "ข่าวสาร", "ประกาศ"],
  ["/feedback", "ส่งเรื่องและติดตามผล", "เสนอแนะ แจ้งปัญหา"],
  ["/guide", "วิธีใช้เว็บไซต์", "ช่วยเหลือ"],
  ["/contact", "ติดต่อสภานักเรียน", "โรงเรียน"],
];
export default function Finder({
  news,
  events,
  camps,
  portfolios,
  onSearch,
}: {
  onSearch: (active: boolean) => void;
  news: Row[];
  events: Row[];
  camps: Row[];
  portfolios: Row[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [query, set] = useState("");
  const term = query.toLocaleLowerCase().trim();
  function start() {
    set("");
    dialog.current?.showModal();
    onSearch(true);
    field.current?.focus();
  }
  useEffect(() => {
    function open(e: KeyboardEvent) {
      if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        start();
      }
    }
    window.addEventListener("keydown", open);
    return () => window.removeEventListener("keydown", open);
  }, []);
  const days = useMemo(() => {
    const now = today();
    const dates = events.filter((r) => r.data.date);
    const upcoming = dates
      .filter((r) => (r.data.end || r.data.date) >= now)
      .sort((a, b) => a.data.date.localeCompare(b.data.date));
    const past = dates
      .filter((r) => (r.data.end || r.data.date) < now)
      .sort((a, b) => b.data.date.localeCompare(a.data.date));
    return [...upcoming, ...past].map(({ data: d }) => [
      "/calendar#" + d.date,
      d.title + " · " + dateText(d.date),
      "ปฏิทิน " + (d.tag || "") + " " + d.date,
    ]);
  }, [events]);
  const words = term.split(/\s+/);
  const entries = term
    ? [
        ...shortcuts,
        ...news.map((r) => ["/announcements#" + r.id, r.data.title, "ข่าวสาร"]),
        ...camps
          .filter((r) => /^https?:\/\//.test(r.data.url))
          .map((r) => [r.data.url, r.data.title, "ค่ายและการแข่งขัน"]),
        ...days,
      ].filter(([, title, keywords]) => {
        const text = (title + " " + keywords).toLowerCase();
        return words.every((word) => text.includes(word));
      })
    : shortcuts;
  if (term.length >= 2) {
    const match = portfolioQuery(term);
    entries.unshift(
      ...portfolios.filter(r => publishedPortfolio(r) && match(r.data))
        .map(({id, data}) => [
          "/policies/portfolio-camp#portfolio-" + encodeURIComponent(id),
          ["พอร์ต " + data.title, data.university, data.faculty].filter(Boolean).join(" · "),
          "พอร์ต",
        ]),
      ...directory
        .filter((r) => matchesRoom(r, term))
        .slice(0, 10)
        .map((r) => [
          "/policies/school-map#room-" + r.id,
          r.title + " · " + r.where,
          "ห้องเรียน",
        ]),
    );
  }
  return (
    <>
      <button
        aria-label="ค้นหาทั้งเว็บ"
        aria-haspopup="dialog"
        title="ค้นหา (Ctrl K)"
        className="find-trigger"
        onClick={start}
      >
        <Search size={20} />
      </button>
      <dialog
        className="finder"
        ref={dialog}
        onClose={() => onSearch(false)}
        aria-label="ค้นหาในเว็บไซต์"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div>
          <div className="find-field">
            <Search size={20} />
            <input
              ref={field}
              type="search"
              placeholder="ค้นหาบริการ ข่าว ค่าย หรือวันหยุด"
              aria-label="คำค้น"
              value={query}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing)
                  dialog.current?.querySelector("a")?.click();
              }}
              onChange={(e) => set(e.target.value)}
            />
            <button
              aria-label="ปิดการค้นหา"
              onClick={() => dialog.current?.close()}
            >
              <X size={19} />
            </button>
          </div>
          <div className="find-results" key={term}>
            <small role="status">
              {term
                ? entries.length
                  ? "พบ " + entries.length + " รายการ"
                  : "ไม่พบรายการ ลองใช้คำที่สั้นลง"
                : "บริการและเมนู"}
            </small>
            {entries.map(([href, title], i) => (
              <Link
                key={i + href}
                href={href}
                onClick={() => dialog.current?.close()}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
              >
                {title}
                <ArrowUpRight size={16} />
              </Link>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
