"use client";
import { useEffect, useLayoutEffect, useState } from "react";
import Link from "next/link";
import { installPageGestures } from "./page-gestures";
import {
  Moon,
  Sun,
  Menu,
  X,
  Home,
  Megaphone,
  CalendarDays,
  MessageSquareText,
  BookOpen,
  UsersRound,
  LogOut,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  Wind,
  MapPinned,
  Backpack,
  CloudSun,
  CheckCircle2,
  ShieldCheck,
  CircleHelp,
  Phone,
  School,
  Mail,
} from "lucide-react";
import { Row, Data, today, roles, copyLabels } from "./model";
import { login, dateText } from "./client";
import { Browse, Academic, MapHub, Feedback } from "./tools";
import { Calendar } from "./calendar";
import { Weather, Social, Information } from "./information";
import Admin from "./admin";
import { useDiscovery } from "./discover";
import { Community } from "./community";
import Finder from "./finder";
import { Hub, GoogleIcon } from "./hub";
import { season } from "./seasons";
import { SchoolSkyline } from "./school-skyline";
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
  ["เปิดอ่านพอร์ตจากปก", "ค้นหาตามคณะ", "ดูค่ายและการแข่งขัน"],
  ["แจ้งของหายและของที่พบ", "หาเพื่อนร่วมทีมแข่งขัน", "โพลและแชทใต้โพสต์"],
  [
    "อ่านค่า PM2.5 บริเวณโรงเรียน",
    "ดูอุณหภูมิและโอกาสฝนตก",
    "ดูคำแนะนำก่อนทำกิจกรรมกลางแจ้ง",
  ],
  ["ค้นหาห้องตามเลขหรือชื่อ", "เลือกอาคารและชั้นเรียน", "ดูตำแหน่งบนแผนผัง"],
];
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
  const history: { time: string; value: number }[] = pm?.history || [];
  const peak = Math.max(1, ...history.map((p) => p.value));
  const v = pm?.avg;
  const n = v <= 15 ? 0 : v <= 25 ? 1 : v <= 37.5 ? 2 : v <= 75 ? 3 : 4;
  const level = ["ดีมาก", "ดี", "ปานกลาง", "เริ่มมีผลต่อสุขภาพ", "มีผลต่อสุขภาพ"][n];
  return (
    <section className={"air panel " + (full ? "large" : "")}>
      <div className="flex items-center gap-2" style={{ flexWrap: "wrap" }}>
        <b
          style={{
            display: "inline-flex",
            gap: 8,
            alignItems: "center",
            whiteSpace: "nowrap",
          }}
        >
          <Wind /> PM2.5
        </b>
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
              position: "relative",
              zIndex: 1,
            }}
          >
            {level} · 24 ชม. {v} µg/m³
          </span>
        )}
      </div>
      {pm ? (
        <>
          <strong>{pm.value ?? v}</strong> µg/m³
          <p>
            {pm.value == null
              ? "ค่าเฉลี่ย 24 ชม. จากสถานี"
              : pm.source === "CAMS"
                ? "แบบจำลองภูมิภาครายชั่วโมง · CAMS"
                : "ค่าประมาณรายชั่วโมงบริเวณโรงเรียน · GISTDA"}
          </p>
          <small>
            อัปเดต {pm.time.slice(11)} น. {full && dateText(pm.time)}
          </small>
          {full && history.length > 1 && (
            <div
              style={{ display: "flex", gap: 6, marginBlock: 18 }}
              aria-label="ค่าประมาณรายชั่วโมงจาก GISTDA หน่วยไมโครกรัมต่อลูกบาศก์เมตร"
            >
              {history.map((p, i) => (
                <div
                  key={p.time}
                  style={{ flex: 1, textAlign: "center", fontSize: 13 }}
                >
                  <b>{p.value}</b>
                  <div
                    style={{
                      height: 48,
                      display: "flex",
                      alignItems: "end",
                      background: "var(--line)",
                      borderRadius: 5,
                      marginBlock: 5,
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        height: Math.max(2, (48 * p.value) / peak),
                        borderRadius: 5,
                        background:
                          i === history.length - 1 ? "#08796c" : "#66b6b2",
                      }}
                    />
                  </div>
                  <small>{p.time.slice(11)}</small>
                </div>
              ))}
            </div>
          )}
          {full && pm.monitor && (
            <p>
              <a href="https://air4thai.pcd.go.th/">Air4Thai</a> ·{" "}
              {pm.monitor.name} ห่างประมาณ {pm.monitor.km} กม. ·{" "}
              {pm.monitor.time.slice(11)} น. เฉลี่ย 24 ชม. {pm.monitor.avg} µg/m³
            </p>
          )}
          {full && pm.value > 37.5 && (v == null || v <= 37.5) && (
            <p>ค่ารายชั่วโมงสูง ควรลดเวลาทำกิจกรรมกลางแจ้งหากมีอาการระคายเคือง</p>
          )}
          {full && v != null && (
            <p>
              {pm.monitor
                ? "ตามค่าเฉลี่ยของสถานี"
                : "ตามค่าประมาณเฉลี่ย 24 ชม. ของ GISTDA"}{" "}
              ·
              {
                [
                  "ตรวจค่ารายชั่วโมงก่อนทำกิจกรรมกลางแจ้ง",
                  "หากระคายเคืองให้พักในอาคาร",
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
          {pm && pm.value != null && (
            <>
              ค่าประมาณบริเวณโรงเรียนจาก{" "}
              {pm.source === "GISTDA" ? (
                <a href="https://pm25.gistda.or.th/">GISTDA</a>
              ) : (
                <a href="https://open-meteo.com/">Open-Meteo / CAMS (สำรอง)</a>
              )}{" "}
              · ยังไม่มีเครื่องวัดในโรงเรียนเชื่อมกับเว็บ{" "}
              {!pm.monitor && "ยังไม่มีค่าสถานีในรัศมี 10 กม. ที่ยืนยันเวลาได้ · "}
              {v != null && "สีแสดงระดับฝุ่นเฉลี่ย 24 ชม. ตามเกณฑ์ไทย"}
            </>
          )}
        </p>
      )}
    </section>
  );
}
export default function Portal({ rows, role, route, extra, years, pm }: Props) {
  useEffect(installPageGestures, []);
  const staff = roles.includes(role) && role !== "student";
  const [dark, setDark] = useState(false),
    [menu, open] = useState(false);
  useLayoutEffect(() => {
    setDark(localStorage.mode === "dark");
    if (location.search.includes("auth=school"))
      alert("เลือกบัญชีนักเรียน @ntun.ac.th หรืออีเมลที่สภาให้สิทธิ์ไว้");
    if (location.search.includes("auth=failed")) alert("เข้าสู่ระบบไม่สำเร็จ");
  }, []);
  const site = {
    ...copyLabels,
    ...rows.find((r) => r.id === "site")!.data,
  } as Data;
  const [searching, setSearching] = useState(false);
  const discovery = useDiscovery(searching ? "" : route === "policies/portfolio-camp" ? "inactive" : route);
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
  const showSchool =
    Boolean(current) || ["policies", "calendar", "announcements"].includes(route);
  const heading =
    current?.data.title ||
    (
      {
        ...menuText,
        feedback: site.feedbackLabel,
        contact: site.contactLabel,
        admin: staff ? "ระบบผู้ดูแล" : "เข้าสู่ระบบ",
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
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const track = () => setScrolled(window.scrollY > 32);
    track();
    window.addEventListener("scroll", track, { passive: true });
    return () => window.removeEventListener("scroll", track);
  }, [route]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        open(false);
        document.querySelector<HTMLButtonElement>(".hamb")?.focus();
      }
    };
    const outside = (e: PointerEvent) => {
      if (!(e.target as Element).closest("header")) open(false);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", outside);
    };
  }, [menu]);
  const policyGrid = (
    <div className="policies">
      {policies.map(({ id, data }, i) => {
        const Icon = icons[ids.indexOf(id)];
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

            <h3>{data.title}</h3>
            <p>{data.body}</p>
            {id === "pm25" &&
              (extra.weather?.temp != null || pm?.value != null) && (
                <strong className="conditions-link">
                  <CloudSun size={20} />
                  {[
                    extra.weather?.temp != null
                      ? extra.weather.temp + "°C"
                      : "",
                    pm?.value != null ? "PM2.5 ประมาณ " + pm.value + " µg/m³" : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </strong>
              )}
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
        aria-current={
          route === key
            ? "page"
            : route.split("/")[0] === key
              ? "location"
              : undefined
        }
      >
        <Icon size={16} />
        <span>{label}</span>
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
  const loginPage = route === "admin" && !staff;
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
      data-motion={route ? route.split("/").pop() : "home"}
      style={{ "--brand": accent } as React.CSSProperties}
    >
      {route && route !== "admin" && <Sky theme={theme} dark={dark} compact />}
      <a
        className="skip-main"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.querySelector("main")?.focus();
        }}
      >
        ข้ามไปเนื้อหา
      </a>
      <header className={scrolled ? "scrolled" : ""}>
        <div className="nav">
          <Link className="brand" href="/" aria-label="SCNTUN หน้าแรก">
            {emblem}
            {route ? (
              <div>
                {site.title}
                <small>{site.name}</small>
              </div>
            ) : (
              <b>{site.name}</b>
            )}
          </Link>
          <div className="nav-end">
            <Finder portfolios={get("portfolio")} {...{ news, events, camps }} onSearch={setSearching} />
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
            {guest && !loginPage && (
              <button
                className="btn sign student-login"
                onClick={() => login()}
                aria-label="เข้าสู่ระบบด้วย Google"
              >
                <GoogleIcon />
                <span>
                  เข้าสู่ระบบ
                  <span className="google-label">ด้วย Google</span>
                </span>
              </button>
            )}
            {!guest && (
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
              aria-controls="navigation-menu"
              aria-expanded={menu}
              onClick={() => open(!menu)}
            >
              {menu ? <X size={19} /> : <Menu size={19} />} <span>เมนู</span>
            </button>
          </div>
          <nav
            id="navigation-menu"
            aria-label="เมนูหลัก"
            className={menu ? "expanded" : ""}
            onClick={() => open(false)}
          >
            {links}
            {staff && (
              <Link
                href="/admin"
                className={"staff-link" + (route === "admin" ? " active" : "")}
                aria-current={route === "admin" ? "page" : undefined}
              >
                <ShieldCheck size={17} /> แผงผู้ดูแล
              </Link>
            )}
            <Link href="/guide" className="mobile-help">
              <CircleHelp size={16} /> คู่มือการใช้งาน
            </Link>
          </nav>
        </div>
      </header>
      {["directory", "policies", "calendar", "policies/portfolio-camp"].includes(route) && (
        <div className="page-glass" aria-hidden="true">
          <i /><i /><i /><i /><i /><i />
        </div>
      )}
      {!route ? (
        <Hub
          {...{ site, news, camps, events, role }}
          social={get("social")}
          now={todayDate}
        />
      ) : (
        <main
          id="main"
          tabIndex={-1}
          className={"wrap content " + (loginPage ? "auth-layout" : current?.id === "portfolio-camp" ? "pf-page" : "")}
        >
          {isDoc ? (
            <Information site={site} route={route} />
          ) : loginPage ? (
            <div className="auth-card panel">
              {brand}
              <h1>เข้าสู่ระบบ</h1>
              <p>{site.school}</p>
              <button
                className="btn staff-login"
                onClick={() => login(false, true)}
              >
                <GoogleIcon /> เข้าสู่ระบบด้วย Google
              </button>
              <small>ใช้บัญชีที่ได้รับสิทธิ์จากสภานักเรียน</small>
            </div>
          ) : (
            <>
              {route && current?.id !== "school-map" && !["feedback", "admin"].includes(route) && (
                <div className={showSchool ? "page-title school-title" : "page-title"}>
                  {showSchool && <SchoolSkyline key={route} />}
                  {!current && (
                    <small className="section-kicker">
                      {
                        (
                          {
                            announcements: "Latest",
                            calendar: "Academic Calendar",
                            directory: "Directory",
                            policies: "Student Services",
                            contact: "Contact",
                          } as Data
                        )[route]
                      }
                    </small>
                  )}
                  {current && (
                    <Link href="/policies" className="eyebrow">
                      บริการนักเรียน / {site.name}
                    </Link>
                  )}
                  <h1>
                    {heading}
                    <em>{parts[route]}</em>
                  </h1>
                  <p>
                    {current?.id === "portfolio-camp" && current.data.body === "รวมพอร์ตรุ่นพี่ ค่าย และการแข่งขัน"
                      ? "ค้นหาค่าย กิจกรรม งานแข่งขัน และพอร์ตที่สนใจ"
                      : current?.data.body || descriptions[route]}
                  </p>
                </div>
              )}
              {current?.id !== "school-map" && current?.data.image && (
                <img
                  className="policy-cover"
                  alt={heading}
                  src={current.data.image}
                />
              )}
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
              {route === "admin" && staff && (
                <Admin {...{ extra, role, rows, years }} />
              )}
              {route === "contact" && (
                <div className="gridcards">
                  <section className="panel t0">
                    <i>
                      <School />
                    </i>
                    <h3>{site.school}</h3>
                    <p>{site.contact}</p>
                    <a className="school-link" href={site.url}>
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
              <h3>บริการนักเรียน</h3>
              {policies.map(({ id, data }) => (
                <Link href={"/policies/" + id} key={id}>
                  {data.title}
                </Link>
              ))}
            </div>
            <div>
              <h3>ติดต่อสภานักเรียน</h3>
              <p>{site.contact}</p>
              <Link href="/contact">
                {site.contactLabel} <ArrowRight className="inline" size={14} />
              </Link>
              <a className="school-link" href={site.url}>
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
    </div>
  );
}
