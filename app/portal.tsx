"use client";
import { useEffect, useLayoutEffect, useState } from "react";
import Link from "next/link";
import {
  Moon,
  Sun,
  Menu,
  X,
  Home,
  Megaphone,
  CalendarDays,
  TentTree,
  MessageSquareText,
  BookOpen,
  UsersRound,
  LogIn,
  LogOut,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  GraduationCap,
  Wind,
  MapPinned,
  Backpack,
  CloudSun,
  MessageCircle,
  CheckCircle2,
  ShieldCheck,
  Files,
  Calculator,
  CircleHelp,
  Search,
  Phone,
  School,
  Mail,
  Compass,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { Row, Data, today, copyLabels } from "./model";
import { login, dateText } from "./client";
import { Browse, Academic, MapHub, Feedback } from "./tools";
import { Calendar } from "./calendar";
import { Weather, Insignia, Social, Information } from "./information";
import Admin from "./admin";
import { useDiscovery } from "./discover";
import { Community } from "./community";
import { Festival, eventTitles } from "./festival";
import { season, themes } from "./seasons";
import { Sky, toggleSky } from "./sky";
const ids = ["academic", "portfolio-camp", "community", "pm25", "school-map"];
const icons = [BookOpen, Backpack, UsersRound, Wind, MapPinned];
const nav = {
  "": "หน้าแรก",
  announcements: "ข่าวสภา",
  calendar: "ปฏิทิน",
  directory: "ทำเนียบ",
  feedback: "เสนอแนะ",
  policies: "บริการนักเรียน",
};
const navIcons = [
  Home,
  Megaphone,
  CalendarDays,
  UsersRound,
  MessageSquareText,
  BookOpen,
];
const descriptions: Record<string, string> = {
  announcements: "ติดตามข่าวสาร ประกาศ และกิจกรรมจากคณะกรรมการสภานักเรียน",
  calendar: "ดูวันหยุดไทย วันสอบ และกิจกรรมโรงเรียน เพิ่มลง Google Calendar ได้ทันที",
  directory: "ค้นหาคณะกรรมการ ฝ่ายงาน และคณะสีประจำปีการศึกษา",
  policies: "เลือกเครื่องมือและกิจกรรมที่ต้องการได้จากที่เดียว",
  contact: "ช่องทางติดต่อโรงเรียนและคณะกรรมการสภานักเรียน",
  pdpa: "การใช้ข้อมูลส่วนบุคคลและสิทธิของนักเรียน",
};
const benefits = [
  ["คำนวณคะแนนเป้าหมายและ GPAX", "ค้นหาชีทและข้อสอบ PDF", "ทำแบบทดสอบพร้อมอ่านเฉลย"],
  ["ค้นหาพอร์ตตามคณะ", "ดูกำหนดปิดรับสมัคร", "สแกน QR เพื่อลงทะเบียน"],
  ["แจ้งของหายและของที่พบ", "หาเพื่อนร่วมทีมแข่งขัน", "โพลและแชทใต้โพสต์"],
  [
    "อ่านค่า PM2.5 บริเวณโรงเรียน",
    "ดูอุณหภูมิและโอกาสฝนตก",
    "ดูคำแนะนำก่อนทำกิจกรรมกลางแจ้ง",
  ],
  ["ค้นหาห้องตามเลขหรือชื่อ", "เลือกอาคารและชั้นเรียน", "สำรวจโรงเรียนผ่าน Roblox"],
];
const education = [
  ["คำนวณเกรด", "/policies/academic", Calculator],
  ["ชีทและแบบทดสอบ", "/policies/academic#sheets", Files],
  ["คู่มือการใช้งาน", "/guide", CircleHelp],
  ["พอร์ตรุ่นพี่", "/policies/portfolio-camp", Backpack],
  ["ค่ายและกิจกรรม", "/policies/portfolio-camp#camps", TentTree],
  ["กำหนดสอบ", "/calendar", CalendarDays],
  ["เพื่อนร่วมทีม", "/policies/community#team", UsersRound],
  ["ค้นหาห้อง", "/policies/school-map", MapPinned],
] as const;
function Seal({ logo }: { logo?: string }) {
  return (
    <span className="seal">
      {logo ? (
        <img src={logo} alt="" />
      ) : (
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <circle
            cx="24"
            cy="24"
            r="22"
            stroke="#223d84"
            strokeWidth="1.6"
            fill="#fffbf0"
          />
          <circle
            cx="24"
            cy="24"
            r="19.5"
            stroke="#d7a136"
            strokeWidth="1.5"
            fill="white"
          />
          <path d="M10 18 24 9l14 9-2 13-12 9-12-9Z" fill="#2247a2" />
          <path d="m24 10 13 8-1 12-12 9Z" fill="#d73f83" />
          <path
            d="m24 5 1.4 4.4L30 11l-4.6 1.4L24 17l-1.4-4.6L18 11l4.6-1.6Z"
            fill="#efac26"
          />
          <path
            d="M14 20q5-1 9 2v10q-4-3-9-2zm20 0q-5-1-9 2v10q4-3 9-2z"
            fill="#fff"
          />
          <path
            d="M6 25q2 13 16 16m20-16q-2 13-16 16"
            stroke="#179875"
            strokeWidth="2"
            fill="none"
            strokeDasharray="2 1"
          />
        </svg>
      )}
    </span>
  );
}
type Props = {
  rows: Row[];
  role: string;
  route: string;
  extra: Data;
  years: number[];
  pm: Data | null;
};
function Air({ pm, full = false }: { pm: Data | null; full?: boolean }) {
  const v = pm?.avg;
  const n = v <= 15 ? 0 : v <= 25 ? 1 : v <= 37.5 ? 2 : v <= 75 ? 3 : 4;
  const level = ["ดีมาก", "ดี", "ปานกลาง", "เริ่มมีผลต่อสุขภาพ", "มีผลต่อสุขภาพ"][n];
  return (
    <section className={"air panel " + (full ? "large" : "")}>
      <div className="flex items-center gap-2">
        <Wind /> <b>PM2.5</b>
        {v != null && (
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
            {level} · เฉลี่ย 24 ชม.
          </span>
        )}
      </div>
      {pm ? (
        <>
          <strong>{pm.value}</strong> µg/m³ · รายชั่วโมง{" "}
          <small>
            อัปเดต {pm.time.slice(11)} น. {full && dateText(pm.time)}
          </small>
          {full && v != null && (
            <p>
              เฉลี่ย 24 ชม. {v} µg/m³ ·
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
          {pm && (
            <>
              ค่าประมาณบริเวณโรงเรียนจาก{" "}
              {pm.source === "GISTDA" ? (
                <a href="https://pm25.gistda.or.th/">GISTDA</a>
              ) : (
                <a href="https://open-meteo.com/">Open-Meteo / CAMS (สำรอง)</a>
              )}{" "}
              · ไม่มีเครื่องวัดในโรงเรียนเชื่อมกับเว็บ{" "}
              {v != null && "สีแสดงระดับฝุ่นเฉลี่ย 24 ชม. ตามเกณฑ์ไทย"}
            </>
          )}
        </p>
      )}
    </section>
  );
}
export default function Portal({ rows, role, route, extra, years, pm }: Props) {
  const [dark, setDark] = useState(false),
    [menu, open] = useState(false);
  useLayoutEffect(() => {
    setDark(localStorage.mode === "dark");
    if (location.search.includes("auth=school"))
      alert("กรุณาเลือกบัญชีนักเรียน @ntun.ac.th หรือใช้ทางเข้าสำหรับทีมงานที่ได้รับสิทธิ์");
    if (location.search.includes("auth=failed")) alert("เข้าสู่ระบบไม่สำเร็จ");
  }, []);
  const site = {
    ...copyLabels,
    ...rows.find((r) => r.id === "site")!.data,
  } as Data;
  const discovery = useDiscovery(route);
  const external = discovery?.rows || [];
  const camps = [
    ...rows.filter((r) => r.kind === "camp"),
    ...external.filter(
      (r) =>
        r.kind === "camp" &&
        !rows.some((x) => x.kind === "camp" && x.data.url === r.data.url),
    ),
  ];
  const events = [
    ...rows.filter((r) => r.kind === "event"),
    ...external.filter((r) => r.kind === "event"),
  ];
  const [todayDate, updateDay] = useState(today);
  useEffect(() => {
    const tick = () => updateDay(today());
    const timer = setInterval(tick, 30000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  const upcoming = events
    .filter((r) => r.data.end >= todayDate)
    .sort((a, b) => a.data.date.localeCompare(b.data.date));
  const isDoc = ["terms", "guide", "pdpa"].includes(route);
  const menuText = Object.fromEntries(
    Object.entries(nav).map(([k, v]) => [
      k,
      k === "feedback" ? v : site[(k || "home") + "Label"] || v,
    ]),
  );
  const theme = season(todayDate, site);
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
        feedback: site.feedbackLabel,
        contact: site.contactLabel,
        festival: "เทศกาลของเรา",
        admin: "ระบบผู้ดูแล",
        pdpa: site.pdpaLabel,
      } as Data
    )[route];
  useEffect(() => {
    document.title = [
      heading ||
        ({ guide: "คู่มือการใช้งาน", terms: "ข้อกำหนดการใช้งาน" } as Data)[route],
      site.webTitle || site.title + " " + site.name,
    ]
      .filter(Boolean)
      .join(" · ");
  }, [route, heading, site.webTitle, site.name, site.title]);
  const counts = [
    news.length,
    upcoming.filter((r) => r.data.date.slice(0, 4) === todayDate.slice(0, 4))
      .length,
    camps.length,
  ];
  const shortcuts = [
    ["announcements", menuText.announcements, "ประกาศจากสภา", Megaphone],
    [
      "calendar",
      site.shortcut1 === "ปฏิทินกิจกรรม" ? menuText.calendar : site.shortcut1,
      "วันสำคัญ / TCAS",
      CalendarDays,
    ],
    [
      "policies/portfolio-camp#camps",
      "ค่าย/กิจกรรม",
      "โอกาสนอกห้องเรียน",
      TentTree,
    ],
    ["policies/academic", site.shortcut0, "ชีท / เกรด / ควิซ", BookOpen],
    ["policies/community", "คอมมูนิตี้", "ของหาย / โพล / แชท", MessageCircle],
  ] as const;
  const dashboard = [
    ["event", "วันสำคัญที่ควรรู้", "TCAS / สอบ / กำหนดการ", "calendar", CalendarDays],
    [
      "camp",
      "โอกาสนอกห้องเรียน",
      "ค่าย กิจกรรม และการแข่งขัน",
      "policies/portfolio-camp#camps",
      TentTree,
    ],
  ] as const;
  const policyGrid = (
    <div className="policies">
      {policies.map(({ id, data }, i) => {
        const Icon = icons[i];
        return (
          <Link
            className={"policy panel t" + [1, 3, 0, 4, 5][i]}
            href={"/policies/" + id}
            key={id}
          >
            <div className="between">
              <i>
                <Icon />
              </i>
              <span className="chip">
                บริการ {String(i + 1).padStart(2, "0")}
                <ArrowUpRight size={14} />
              </span>
            </div>
            {data.image && <img src={data.image} alt="" />}
            <small className="eyebrow">{id.replace("-", " ")}</small>
            <h3>{data.title}</h3>
            <p>{data.body}</p>
            <ul>
              {(data.benefits?.trim()
                ? String(data.benefits).split("\n")
                : benefits[ids.indexOf(id)]
              ).map((b: string) => (
                <li key={b}>
                  <CheckCircle2 size={15} />
                  {b}
                </li>
              ))}
            </ul>
          </Link>
        );
      })}
    </div>
  );
  const links = Object.entries(menuText).map(([key, label], i) => {
    const Icon = navIcons[i];
    return (
      <Link
        key={key}
        href={"/" + key}
        className={route.split("/")[0] === key ? "active" : ""}
        aria-current={route === key ? "page" : undefined}
      >
        <Icon size={16} />
        <span>{label}</span>
        <small>
          {["หน้าแรก", "ข่าว", "ปฏิทิน", "ทำเนียบ", "แจ้งเรื่อง", "บริการ"][i]}
        </small>
      </Link>
    );
  });
  const guest = role === "guest";
  const emblem = <Seal logo={site.logo} />;
  const brand = (
    <Link className="brand" href="/">
      {emblem}
      <div>
        {site.title}
        <small>{site.subtitle || "Student Council"}</small>
      </div>
    </Link>
  );
  const loginPage = route === "admin" && guest && !extra.sql;
  const parts: Record<string, string> = {
    announcements: "สภานักเรียน",
    calendar: "การศึกษา",
    directory: "บุคลากร",
    policies: "",
    contact: "",
    pdpa: " (PDPA)",
    admin: " SCNTUN",
  };
  const accent = site.color || "#155dfc";
  return (
    <div
      className={[
        "page",
        theme,
        dark ? "dark" : "",
        route ? "inner" : "home",
        loginPage ? "login-page" : "",
      ].join(" ")}
      style={{ "--brand": accent } as React.CSSProperties}
    >
      {route && route !== "admin" && <Sky theme={theme} dark={dark} compact />}
      <header>
        <div className="nav">
          {brand}
          <nav>{links}</nav>
          <div className="nav-end">
            <Link
              href="/guide"
              aria-label="คู่มือการใช้งาน"
              title="คู่มือการใช้งาน"
              className="guide-icon"
            >
              <CircleHelp size={20} />
            </Link>
            <button
              className="mode"
              aria-label="เปลี่ยนโหมดสี"
              aria-pressed={dark}
              onClick={() => {
                toggleSky(!dark, theme, setDark);
              }}
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            {!guest && role !== "student" && route !== "admin" && (
              <Link href="/admin" className="staff-link" aria-label="แผงผู้ดูแล">
                <ShieldCheck size={21} />
              </Link>
            )}
            {guest ? (
              <Link href="/admin" aria-label="เข้าสู่ระบบ" className="btn sign">
                <LogIn size={17} />
                <span>เข้าสู่ระบบ</span>
              </Link>
            ) : (
              <button
                className="btn sign"
                onClick={() => login(true)}
                aria-label="ออกจากระบบ"
              >
                <LogOut size={17} />
                <span>ออกจากระบบ</span>
              </button>
            )}
            <button
              className="hamb"
              aria-label="เมนู"
              aria-expanded={menu}
              onClick={() => open(!menu)}
            >
              {menu ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
          {menu && (
            <div className="drop panel" onClick={() => open(false)}>
              {links}
              <Link href="/contact">
                <Phone size={16} />
                {site.contactLabel}
              </Link>
              {role !== "student" && (
                <Link href="/admin">
                  <ShieldCheck size={16} />
                  ระบบผู้ดูแล
                </Link>
              )}
            </div>
          )}
        </div>
      </header>
      <nav aria-label="เมนูด้านล่าง" className="bottom">
        {links}
      </nav>
      {!route ? (
        <main>
          <section
            className="hero"
            style={{
              backgroundImage:
                'linear-gradient(90deg,rgba(2,6,23,.72),rgba(10,19,39,.38) 42%,rgba(2,9,24,.025) 85%),url("' +
                site.image +
                '")',
            }}
          >
            <Sky theme={theme} dark={dark} />
            <div className="hero-wrap">
              <div className="split">
                <div className="intro">
                  <Insignia site={site} />
                  <h1>
                    {site.hero || site.title}
                    <br />
                    <em>
                      {site.name}
                      <svg viewBox="0 0 300 20" aria-hidden="true">
                        <path
                          d="M3 17 Q110 -1 295 8 Q160 6 56 18"
                          stroke="currentColor"
                          fill="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                      </svg>
                    </em>
                  </h1>
                  <p>
                    {site.school}
                    <br />
                    {site.body}
                  </p>
                  <div className="actions">
                    <a
                      href="#hub"
                      className="btn white"
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById("hub")?.scrollIntoView({
                          behavior: matchMedia(
                            "(prefers-reduced-motion: reduce)",
                          ).matches
                            ? "instant"
                            : "smooth",
                        });
                        history.replaceState(history.state, "", "#hub");
                      }}
                    >
                      สำรวจกิจกรรม <ArrowRight size={17} />
                    </a>
                    <Link href="/announcements" className="btn clear">
                      ข่าวสภา
                    </Link>
                    <Link href="/feedback" className="btn clear">
                      <MessageSquareText size={17} />
                      ส่งเรื่องถึงสภา
                    </Link>
                  </div>
                </div>
              </div>
              {eventTitles[theme] && (
                <Link className="season-invite" href="/festival">
                  <Sparkles size={22} />
                  <span>
                    <small>{themes[theme]}</small>
                    {eventTitles[theme]}
                  </span>
                  <ArrowRight size={20} />
                </Link>
              )}
            </div>
          </section>
          <section className="hub wrap" id="hub">
            <div className="shortcuts" aria-label={site.quickTitle}>
              {shortcuts.map(([url, title, caption, Icon], i) => (
                <Link className={"shortcut t" + i} key={url} href={"/" + url}>
                  <i>
                    <Icon />
                  </i>
                  <div>
                    {title}
                    <small>{caption}</small>
                  </div>
                </Link>
              ))}
            </div>
            {news.length > 0 && (
              <section className="headlines">
                <div className="between">
                  <div>
                    <small className="eyebrow">Latest</small>
                    <h2>{site.noticeTitle || "ข่าวประชาสัมพันธ์"}</h2>
                  </div>
                  <Link href="/announcements" className="more">
                    ดูทั้งหมด
                  </Link>
                </div>
                <div className="cover-grid">
                  {news.slice(0, 4).map(({ id, data: d }) => (
                    <Link
                      key={id}
                      href={"/announcements#" + id}
                      className="cover-story"
                    >
                      {d.image ? (
                        <img src={d.image} alt="" loading="lazy" />
                      ) : (
                        <Megaphone size={116} />
                      )}
                      <div>
                        <small>
                          {dateText(d.date)} · {d.tag}
                        </small>
                        <h3>{d.title}</h3>
                        <p>{d.body}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
            <div className="between dashboard-heading">
              <div>
                <small className="eyebrow">Student Council Hub</small>
                <h2>กิจกรรมและวันสำคัญ</h2>
              </div>
              <Link className="event-link" href="/festival">
                <Sparkles size={18} />
                เทศกาลของเรา
                <ArrowUpRight size={16} />
              </Link>
            </div>
            <Weather compact weather={extra.weather} pm={pm} />
            {counts.some(Boolean) ? (
              <div className="dashboard">
                {dashboard.map(([kind, title, sub, url, Icon], i) => {
                  const items = kind === "event" ? upcoming : camps;
                  return (
                    <section className={"panel t" + [0, 2, 5][i]} key={kind}>
                      <div className="between">
                        <i>
                          <Icon />
                        </i>
                        <div>
                          <h3>{title}</h3>
                          <small>{sub}</small>
                        </div>
                        <Link className="more" href={"/" + url}>
                          ทั้งหมด
                        </Link>
                      </div>
                      {items.slice(0, 4).map(({ id, data: d }) => (
                        <Link
                          className="listing"
                          key={id}
                          href={
                            kind === "camp"
                              ? d.url
                              : "/" +
                                url +
                                (kind === "event" ? "#" + d.date : "")
                          }
                        >
                          <i>
                            <Icon size={16} />
                          </i>
                          <div>
                            <b>{d.title}</b>
                            <small>
                              {kind === "camp"
                                ? d.date
                                  ? "ปิดรับ "
                                  : "เผยแพร่ "
                                : ""}
                              {dateText(d.date || d.published)}{" "}
                              <span>{d.tag}</span>
                            </small>
                          </div>
                          <ExternalLink size={15} />
                        </Link>
                      ))}
                      {items.length === 0 && <p>ยังไม่มีรายการ</p>}
                    </section>
                  );
                })}
              </div>
            ) : (
              <div className="first-visit panel">
                <div>
                  <small className="eyebrow">เริ่มต้นใช้งาน</small>
                  <h3>อยากทำอะไรวันนี้?</h3>
                  <p>เลือกบริการได้เลยโดยไม่ต้องเข้าสู่ระบบ</p>
                </div>
                {[
                  [Calculator, "คำนวณเกรด", "/policies/academic"],
                  [CalendarDays, "ดูปฏิทิน", "/calendar"],
                  [CircleHelp, "เปิดคู่มือ", "/guide"],
                ].map(([I, label, url]: any) => (
                  <Link key={url} href={url}>
                    <I />
                    {label}
                    <ChevronRight size={17} />
                  </Link>
                ))}
              </div>
            )}
            <div className="callout t4">
              <div>
                <i>
                  <MessageSquareText />
                </i>
                <div>
                  <h3>มีเรื่องอยากให้สภาช่วยดูแลไหม</h3>
                  <p>แจ้งปัญหา เสนอไอเดีย หรือติดตามคำตอบด้วยรหัสประจำเรื่อง</p>
                </div>
              </div>
              <Link href="/feedback" className="btn">
                {site.send}
                <ArrowUpRight size={17} />
              </Link>
            </div>
          </section>
          <section className="whiteband">
            <div className="wrap">
              <div className="overview">
                <div>
                  <span className="chip">
                    <Sparkles size={16} /> Student Council
                  </span>
                  <h2>{site.policyTitle}</h2>
                  <p>
                    รวมบริการด้านการเรียน กิจกรรม ชุมชน สุขภาพ และการใช้ชีวิตในโรงเรียน
                    ปีการศึกษา {years[0]}
                  </p>
                  <div className="toolbox">
                    {education.slice(0, 4).map(([title, url, Icon]) => (
                      <Link href={url} key={url}>
                        <Icon size={18} />
                        {title}
                      </Link>
                    ))}
                  </div>
                </div>
                <section className="panel guide">
                  <small className="eyebrow">Student Guide</small>
                  <h3>เริ่มต้นใช้บริการ</h3>
                  {(
                    [
                      [Compass, site.explore, "/policies"],
                      [
                        Search,
                        site.shortcut3 + " · " + get("pin").length + " ห้อง",
                        "/policies/school-map",
                      ],
                      [
                        UsersRound,
                        site.shortcut2 +
                          " · " +
                          (extra.boardCount || 0) +
                          " โพสต์",
                        "/policies/community",
                      ],
                    ] as const
                  ).map(([Icon, label, url]) => (
                    <Link href={url} key={url}>
                      <Icon size={17} />
                      {label}
                      <ChevronRight size={15} />
                    </Link>
                  ))}
                </section>
              </div>
              {policyGrid}
            </div>
          </section>
          <section className="wrap resources">
            <div className="panel">
              <small className="eyebrow">Education Hub</small>
              <h2>เครื่องมือสำหรับนักเรียน</h2>
              <p>คำนวณเกรด ทบทวนบทเรียน และวางแผนกิจกรรมเพื่อเตรียมพอร์ต</p>
              <Link href="/policies/academic" className="btn">
                เข้าคลังวิชาการ
                <ArrowRight size={16} />
              </Link>
            </div>
            <div className="toolbox">
              {education.map(([title, url, Icon], i) => (
                <Link className={"panel t" + (i % 6)} href={url} key={url}>
                  <i>
                    <Icon size={20} />
                  </i>
                  {title}
                </Link>
              ))}
            </div>
          </section>
        </main>
      ) : (
        <main className={"wrap content " + (loginPage ? "auth-layout" : "")}>
          {isDoc ? (
            <Information site={site} route={route} />
          ) : loginPage ? (
            <div className="auth-card panel">
              {brand}
              <h1>เข้าสู่ระบบ</h1>
              <p>{site.school}</p>
              <button className="btn student-login" onClick={() => login()}>
                <strong>G</strong>เข้าสู่ระบบนักเรียนด้วย Google
              </button>
              <small>ใช้บัญชีโรงเรียน @ntun.ac.th เท่านั้น</small>
              <button
                className="btn staff-login"
                onClick={() => login(false, true)}
              >
                เข้าสู่แผงผู้ดูแลด้วย Google
                <ArrowRight size={18} />
              </button>
              <small>
                <ShieldCheck size={15} />
                สำหรับอีเมลที่เจ้าของเว็บกำหนดสิทธิ์ไว้เท่านั้น
              </small>
            </div>
          ) : (
            <>
              {!["feedback", "admin"].includes(route) && (
                <div className="page-title">
                  {current && (
                    <Link href="/policies" className="eyebrow">
                      บริการนักเรียน / {site.name}
                    </Link>
                  )}
                  <h1>
                    {heading}
                    <em>{parts[route]}</em>
                  </h1>
                  <p>{current?.data.body || descriptions[route]}</p>
                </div>
              )}
              {current?.data.image && (
                <img
                  className="policy-cover"
                  alt={heading}
                  src={current.data.image}
                />
              )}
              {route === "festival" && <Festival theme={theme} role={role} />}
              {route === "calendar" && (
                <Calendar rows={events} synced={discovery?.times.calendar} />
              )}
              {route === "policies" && policyGrid}
              {[
                "announcements",
                "directory",
                "policies/portfolio-camp",
              ].includes(route) && (
                <Browse
                  route={route}
                  years={years}
                  times={discovery?.times}
                  rows={
                    route.includes("portfolio")
                      ? [...rows.filter((r) => r.kind !== "camp"), ...camps]
                      : rows
                  }
                />
              )}
              {current?.id === "academic" && <Academic rows={rows} />}
              {current?.id === "pm25" && (
                <div className="gridcards">
                  <Weather weather={extra.weather} pm={pm} />
                  <Air pm={pm} full />
                </div>
              )}
              {current?.id === "community" && <Community role={role} />}
              {current?.id === "school-map" && <MapHub rows={rows} />}
              {route === "feedback" && <Feedback role={role} />}
              {route === "admin" && <Admin {...{ extra, role, rows, years }} />}
              {route === "contact" && (
                <div className="gridcards">
                  <section className="panel t0">
                    <i>
                      <School />
                    </i>
                    <h3>{site.school}</h3>
                    <p>{site.contact}</p>
                    <a href={site.url}>
                      เว็บไซต์โรงเรียน{" "}
                      <ExternalLink className="inline" size={14} />
                    </a>
                  </section>
                  <section className="panel t4">
                    <i>
                      <Mail />
                    </i>
                    <h3>ส่งเรื่องถึงสภานักเรียน</h3>
                    <p>ส่งคำถามหรือข้อเสนอแนะ และติดตามคำตอบได้ด้วยรหัสที่ได้รับ</p>
                    <Link className="btn" href="/feedback">
                      เปิดกล่องรับเรื่อง <ArrowRight size={16} />
                    </Link>
                  </section>
                </div>
              )}
              {route === "contact" && (
                <>
                  <Social rows={get("social")} />
                </>
              )}
            </>
          )}
        </main>
      )}
      <footer>
        <div className="wrap">
          <div className="footer-grid">
            <div>
              {brand}
              <p>ปีการศึกษา {years[0]}</p>
              <p>{site.school}</p>
            </div>
            <div>
              <h3>ลิงก์ด่วน</h3>
              {Object.entries(menuText).map(([k, v]) => (
                <Link key={k} href={"/" + k}>
                  {v}
                </Link>
              ))}
            </div>
            <div>
              <h3>บริการนักเรียน</h3>
              {policies.map(({ id, data }) => (
                <Link href={"/policies/" + id} key={id}>
                  {data.title}
                </Link>
              ))}
              {role !== "student" && <Link href="/admin">ระบบผู้ดูแล</Link>}
            </div>
            <div>
              <h3>ติดต่อสภานักเรียน</h3>
              <p>{site.contact}</p>
              <Link href="/contact">
                {site.contactLabel} <ArrowRight className="inline" size={14} />
              </Link>
              <a href={site.url}>
                เว็บไซต์โรงเรียน <ExternalLink className="inline" size={14} />
              </a>
              <Social rows={get("social")} />
              <Link href="/guide">คู่มือการใช้งาน</Link>
              <Link href="/terms">ข้อกำหนดการใช้งาน</Link>
              <Link href="/pdpa">{site.pdpaLabel}</Link>
            </div>
          </div>
          <small>
            © {years[0] - 543} {site.title} {site.school}
          </small>
        </div>
      </footer>
      {!["feedback", "admin", "festival", "policies/community"].includes(
        route,
      ) && (
        <Link className="floating" href="/feedback" aria-label="ส่งข้อเสนอแนะ">
          <span>
            {emblem}
            <span>
              เสนอแนะได้ที่นี่<small>แจ้งปัญหา / ติดตามเรื่อง</small>
            </span>
          </span>
          <MessageCircle />
        </Link>
      )}
    </div>
  );
}
