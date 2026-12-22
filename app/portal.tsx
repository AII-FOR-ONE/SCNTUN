"use client";
import "./handover.css";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Moon,
  Sun,
  GraduationCap,
  Megaphone,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  CalendarDays,
  MapPinned,
  MessagesSquare,
  BookOpen,
  Wind,
  UsersRound,
  Backpack,
  LayoutGrid,
  MessageSquareHeart,
  CloudSun,
  Sparkles,
} from "lucide-react";
import { Row, Data, today, copyLabels } from "./model";
import { login, dateText } from "./client";
import { Browse, Academic, Community, MapHub, Feedback } from "./tools";
import CouncilPolicies from "./CouncilPolicies";
import Admin from "./admin";
const nav = {
  "": "หน้าแรก",
  announcements: "ข่าวสาร",
  calendar: "ปฏิทิน",
  directory: "ทำเนียบ",
  "council-policies": "นโยบาย",
  policies: "บริการนักเรียน",
  contact: "ติดต่อเรา",
};
const ids = ["academic", "portfolio-camp", "community", "pm25", "school-map"];
const icons = [GraduationCap, Backpack, UsersRound, Wind, MapPinned];
const quick = [
  ["policies/academic", "คลังวิชาการ", "ชีทและแบบทดสอบ", BookOpen],
  ["calendar", "ปฏิทินกิจกรรม", "กิจกรรม", CalendarDays],
  ["policies/community", "คอมมูนิตี้", "โพสต์", MessagesSquare],
  ["policies/school-map", "แผนที่โรงเรียน", "ห้องเรียน", MapPinned],
] as const;
type Props = {
  rows: Row[];
  role: string;
  route: string;
  extra: Data;
  years: number[];
  pm: Data | null;
};
function Air({ pm, full = false }: { pm: Data | null; full?: boolean }) {
  const v = pm?.value;
  const n = v <= 15 ? 0 : v <= 25 ? 1 : v <= 37.5 ? 2 : v <= 75 ? 3 : 4;
  const level = ["ดีมาก", "ดี", "ปานกลาง", "เริ่มมีผลต่อสุขภาพ", "มีผลต่อสุขภาพ"][n];
  return (
    <section className={"air panel " + (full ? "large" : "")}>
      <div className="flex items-center gap-2">
        <Wind /> <b>PM2.5</b>
        {pm && (
          <span
            style={{
              background: [
                "#ace2ff",
                "#a6f3cf",
                "#ffe580",
                "#ffc397",
                "#ffaeae",
              ][n],
              color: "#263249",
            }}
          >
            {level}
          </span>
        )}
      </div>
      {pm ? (
        <>
          <strong>{v}</strong> µg/m³{" "}
          <small>
            อัปเดต {pm.time.slice(11)} น. {full && dateText(pm.time)}
          </small>
          {full && (
            <p>
              {
                [
                  "ทำกิจกรรมหน้าเสาธงและออกกำลังกายได้ตามปกติ",
                  "ทำกิจกรรมได้ตามปกติ หากระคายเคืองให้พักในอาคาร",
                  "ผู้มีโรคทางเดินหายใจควรลดเวลาซ้อมกีฬากลางแจ้งและสวมหน้ากากกรองฝุ่น",
                  "ลดกิจกรรมหน้าเสาธงและพละกลางแจ้ง สวม N95 เมื่อต้องอยู่นอกอาคาร",
                  "งดกิจกรรมกลางแจ้ง อยู่ในห้องอากาศสะอาดและสวม N95 เมื่อจำเป็นต้องออกนอกอาคาร",
                ][n]
              }
            </p>
          )}
        </>
      ) : (
        <p>ยังไม่มีข้อมูลล่าสุด</p>
      )}
      <CloudSun className="cloud" />
      {full && (
        <p>
          ระดับสีเทียบเกณฑ์ PM2.5 ไทย ค่ารายชั่วโมงจากแบบจำลอง ไม่ใช่ค่าเฉลี่ย 24 ชั่วโมงหรือ
          AQI ทางการ • <a href="https://open-meteo.com/">Open-Meteo</a> / CAMS
        </p>
      )}
    </section>
  );
}
export default function Portal({ rows, role, route, extra, years, pm }: Props) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(localStorage.mode === "dark");
    if (location.search.includes("auth=failed")) alert("เข้าสู่ระบบไม่สำเร็จ");
  }, []);
  const [archiveYear, setArchiveYear] = useState<number>();
  const siteRow = rows.find((r) => r.id === "site");
  const site = {
    ...copyLabels,
    ...(siteRow?.data || {}),
    name: siteRow?.data.name || "SCNTUN",
    title: siteRow?.data.title || "พื้นที่ของนักเรียน",
    body: siteRow?.data.body || "ข่าวสาร บริการ และพื้นที่แสดงความคิดเห็นจากสภานักเรียน",
  } as Data;
  const menuText = Object.fromEntries(
    Object.entries(nav).map(([k, v]) => [
      k,
      site[(k || "home") + "Label"] || v,
    ]),
  );
  const theme =
    (!site.start || today() >= site.start) && (!site.end || today() <= site.end)
      ? site.theme
      : "default";
  const get = (kind: string) => rows.filter((r) => r.kind === kind);
  const news = get("news").sort((a, b) =>
    b.data.date.localeCompare(a.data.date),
  );
  const policies = ids
    .map((id) => rows.find((r) => r.id === id)!)
    .filter(Boolean);
  const current = policies.find((r) => route === "policies/" + r.id);
  const heading =
    current?.data.title ||
    (
      {
        ...menuText,
        feedback: "แจ้งปัญหา",
        admin: "ระบบผู้ดูแล",
        pdpa: site.pdpaLabel,
      } as Data
    )[route];
  const policyGrid = (
    <div className="gridcards policies">
      {policies.map(({ id, data }, i) => {
        const Icon = icons[i];
        return (
          <Link
            className={"panel tint t" + i}
            href={"/policies/" + id}
            key={id}
          >
            {data.image && <img src={data.image} alt="" />}
            <Icon size={36} />
            <h3>{data.title}</h3>
            <p>{data.body}</p>
          </Link>
        );
      })}
      <Link className="panel tint" href="/feedback">
        <MessageSquareHeart size={36} />
        <h3>แจ้งปัญหา</h3>
        <p>ส่งเรื่อง เสนอไอเดีย และติดตามคำตอบจากสภานักเรียน</p>
      </Link>
    </div>
  );
  const sign = (
    <button className="btn sign" onClick={() => login(role !== "guest")}>
      {role === "guest" ? (
        <>
          <b>G</b> เข้าสู่ระบบ
        </>
      ) : (
        "ออกจากระบบ"
      )}
    </button>
  );
  return (
    <div
      className={[
        "page",
        theme,
        dark ? "dark" : "",
        route ? "inner" : "home",
      ].join(" ")}
      style={{ "--brand": site.color } as React.CSSProperties}
    >
      <header>
        <div className="nav wrap">
          <Link className="brand" href="/">
            {site.logo ? (
              <img src={site.logo} alt="" />
            ) : (
              <i>
                <GraduationCap size={29} />
              </i>
            )}
            <div>
              {site.name}
              <small>STUDENT COUNCIL</small>
            </div>
          </Link>
          <nav aria-label="เมนูหลัก">
            {Object.entries(menuText).map(([k, v]) => (
              <Link
                key={k}
                className={(route === "feedback" ? "policies" : route.split("/")[0]) === k ? "active" : ""}
                href={"/" + k}
              >
                {v}
              </Link>
            ))}
            {role !== "guest" && <Link href="/admin">จัดการ</Link>}
            <div>{sign}</div>
          </nav>
          <div className="flex items-center gap-3">
            <button
              aria-label="เปลี่ยนโหมดสี"
              onClick={() => {
                localStorage.mode = dark ? "light" : "dark";
                setDark(!dark);
              }}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            {sign}

          </div>
        </div>
      </header>
      {!route ? (
        <>
          {extra.error && <div className="data-warning wrap" role="status">เชื่อมต่อข้อมูล Supabase ไม่สำเร็จ ขณะนี้แสดงเฉพาะโครงหน้าเว็บ และไม่ได้ใช้ข้อมูลตัวอย่างแทนข้อมูลจริง</div>}
          <section className="hero">
            <div className="hero-orbit" aria-hidden="true" />
            <div className="wrap split">
              <div className="intro">
                <span className="year">
                  <Sparkles size={16} /> ปีการศึกษา {years[0] || "—"}
                </span>
                <h1>
                  {site.title}
                  <br />
                  <em>
                    {site.name}
                    <svg viewBox="0 0 300 20">
                      <path
                        d="M3 17 Q110 -1 295 8 Q160 6 56 18"
                        stroke="#ffdf60"
                        fill="#ffdf60"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </em>
                </h1>
                <h3>{site.body}</h3>
                <p>{site.school}</p>
                <div className="flex flex-wrap gap-3 mt-7">
                  <Link className="btn white" href="/policies">
                    {site.explore} <ArrowRight size={19} />
                  </Link>
                  <Link className="btn clear" href="/feedback">
                    <MessageSquareHeart size={20} /> {site.send}
                  </Link>
                </div>
              </div>
              <aside>
                <div className="between">
                  <h3>
                    <Megaphone /> {site.noticeTitle}
                  </h3>
                  <Link href="/announcements">
                    ดูทั้งหมด <ChevronRight size={16} />
                  </Link>
                </div>
                {news.slice(0, 3).map(({ id, data: d }, i) => (
                  <Link
                    className="notice"
                    href={"/announcements#" + id}
                    key={id}
                  >
                    <div className={"date t" + i}>
                      {Number(d.date.slice(-2))}
                      <small>{dateText(d.date).split(" ")[1]}</small>
                    </div>
                    <div>
                      {d.title}
                      <small>{d.tag}</small>
                    </div>
                    <ChevronRight size={17} />
                  </Link>
                ))}
                {!news.length && "ยังไม่มีประกาศ"}
              </aside>
            </div>
          </section>
          <main className="wrap">
            <h2>
              <LayoutGrid /> {site.quickTitle}
            </h2>
            <div className="shortcuts">
              {quick.map(([href, title, label, Icon], i) => (
                <Link
                  key={href}
                  className={"panel tint t" + i}
                  href={"/" + href}
                >
                  <i>
                    <Icon />
                  </i>
                  <ArrowUpRight className="corner" size={19} />
                  <h3>{site["shortcut" + i] || title}</h3>
                  <small>
                    {
                      [
                        get("sheet").length + get("quiz").length,
                        get("event").length,
                        extra.board?.length || 0,
                        get("pin").length,
                      ][i]
                    }{" "}
                    {label}
                  </small>
                </Link>
              ))}
              <Link href="/policies/pm25">
                <Air pm={pm} />
              </Link>
            </div>
            <div className="between">
              <h2>
                <Sparkles /> {site.policyTitle}
              </h2>
              <Link href="/policies">
                ดูทั้งหมด <ArrowRight size={17} />
              </Link>
            </div>
            {policyGrid}
          </main>
        </>
      ) : (
        <main className="wrap content">
          {extra.error && <div className="data-warning" role="status">เชื่อมต่อข้อมูล Supabase ไม่สำเร็จ กรุณาตรวจการเชื่อมต่อก่อนใช้งานข้อมูลจริง</div>}
          <Link href="/">หน้าแรก</Link> / {heading}
          <h1>{heading}</h1>
          {current && <p>{current.data.body}</p>}
          {route === "council-policies" && !extra.error && (
            <>
              <label>ปีการศึกษา
                <select value={archiveYear ?? years[0]} onChange={e=>setArchiveYear(Number(e.target.value))}>
                  {years.map(year=><option key={year}>{year}</option>)}
                </select>
              </label>
              <CouncilPolicies rows={rows} year={archiveYear ?? years[0]} />
            </>
          )}
          {route === "policies" && policyGrid}
          {[
            "announcements",
            "directory",
            "calendar",
            "policies/portfolio-camp",
          ].includes(route) && <Browse {...{ route, rows, years }} />}
          {current?.id === "academic" && <Academic rows={rows} />}
          {current?.id === "pm25" && <Air pm={pm} full />}
          {current?.id === "community" && (
            <Community role={role} posts={extra.board || []} />
          )}
          {current?.id === "school-map" && <MapHub rows={rows} />}
          {route === "feedback" && <Feedback role={role} />}
          {route === "admin" && <Admin {...{ extra, role, rows, years }} />}
          {route === "contact" && (
            <section className="panel">
              <h3>{site.school}</h3>
              <p>{site.contact}</p>
              <a href={site.url}>เว็บไซต์โรงเรียน ↗</a>
              <p>
                <Link href="/feedback">ส่งเรื่องถึงสภานักเรียน →</Link>
              </p>
            </section>
          )}
          {route === "pdpa" && (
            <article className="panel">{site.privacy}</article>
          )}
        </main>
      )}
      <footer className="wrap">
        <b>
          {site.name} • {years[0] || "—"}
        </b>
        <Link href="/feedback">รับฟังความคิดเห็น</Link>
        <Link href="/pdpa">PDPA</Link>
        <Link href="/admin">ผู้ดูแล</Link>
      </footer>
    </div>
  );
}
