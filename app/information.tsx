import Link from "next/link";
import {
  BookOpen,
  ArrowUpRight,
  CloudRain,
  CloudSun,
  Sun,
  CloudLightning,
  ShieldCheck,
  ScrollText,
  ChevronDown,
  MessageSquareText,
  Wind,
} from "lucide-react";
import { Data, Row } from "./model";
import { dateText } from "./client";
import docs from "./docs.json";
const topics = [
  ["วิธีใช้เว็บไซต์", "/guide", BookOpen, "เริ่มต้นที่นี่ เลือกเรื่องที่สนใจ แล้วทำตามทีละขั้น"],
  ["ความเป็นส่วนตัว", "/pdpa", ShieldCheck, "ข้อมูลที่ใช้ ใครเข้าถึงได้ และวิธีใช้สิทธิของคุณ"],
  [
    "ข้อกำหนดการใช้งาน",
    "/terms",
    ScrollText,
    "ข้อตกลงเพื่อให้พื้นที่นี้ปลอดภัยและเป็นประโยชน์สำหรับทุกคน",
  ],
] as const;
const urls = [
  "/",
  "/policies/academic#sheets",
  "/policies/academic",
  "/calendar",
  "/policies/school-map",
  "/policies/community",
  "/feedback",
];
export function Information({ route, site }: { route: string; site: Data }) {
  const index = topics.findIndex((t) => t[1] === "/" + route);
  const [title, , Icon, sub] = topics[index];
  const key = route === "pdpa" ? "privacy" : (route as "terms" | "guide");
  const sections = String(site[key] || docs[key])
    .trim()
    .split(/\n\s*\n/);
  if (key === "guide" && sections[0].startsWith("เริ่มจากหน้าแรก\nแตะทางลัด"))
    sections[0] =
      "หาสิ่งที่ต้องการ\nแตะแว่นขยายด้านบน หรือกด Ctrl + K (Mac ใช้ ⌘ + K) แล้วพิมพ์คำสั้น ๆ เช่น เกรด ค่าย หรือวันหยุด เลือกรายการที่ต้องการ หรือกด Enter เพื่อเปิดผลลัพธ์แรก บนมือถือแตะปุ่มเมนูที่มุมขวาบนเพื่อเปลี่ยนหน้า";
  return (
    <div className="info">
      <section className="info-hero">
        <i>
          <Icon />
        </i>
        <small className="eyebrow">{site.name} · ศูนย์ช่วยเหลือ</small>
        <h1>{title}</h1>
        <p>{sub}</p>
      </section>
      <div className="info-layout">
        <div className="panel info-nav">
          {topics.map(([label, path, I], i) => (
            <Link
              key={path}
              className={i === index ? "current" : ""}
              href={path}
            >
              <I size={18} />
              {label}
            </Link>
          ))}
          <Link href="/contact">
            <MessageSquareText size={18} />
            ติดต่อสภานักเรียน
          </Link>
        </div>
        <div>
          {sections.map((s, i) => {
            const [head, ...text] = s.split("\n");
            return (
              <details key={i} className="panel info-chapter" open={i === 0}>
                <summary>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {head}
                  <ChevronDown size={18} />
                </summary>
                <p>{text.join("\n")}</p>
                {index === 0 && urls[i] && (
                  <Link href={urls[i]}>
                    {
                      [
                        "กลับหน้าแรก",
                        "เปิดคลังชีท",
                        "คำนวณเกรด",
                        "ดูปฏิทิน",
                        "เปิดแผนที่",
                        "ไปที่คอมมูนิตี้",
                        "ส่งเรื่องถึงสภา",
                      ][i]
                    }{" "}
                    <ArrowUpRight size={15} />
                  </Link>
                )}
              </details>
            );
          })}
          <section className="panel assistance">
            <h3>ต้องการความช่วยเหลือเพิ่มเติม?</h3>
            <p>{site.contact}</p>
            <Link className="btn" href="/feedback">
              ส่งเรื่องถึงสภา <ArrowUpRight size={16} />
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
export function Social({ rows }: { rows: Row[] }) {
  return (
    <div className="social">
      {rows.map(({ id, data }) => (
        <a key={id} href={data.url} target="_blank" rel="noopener noreferrer">
          {data.image && <img alt="" src={data.image} />}
          <span>
            {data.title}
            <small>{data.body}</small>
          </span>
          <ArrowUpRight size={16} />
        </a>
      ))}
    </div>
  );
}
export function Insignia({ site }: { site: Data }) {
  return (
    <div className="hero-seals">
      <img alt="ตรา สก." src={site.crest || "/school-crest.png"} />
      {site.crown && site.crown !== "/phra-kiao.jpg" ? (
        <img alt="พระเกี้ยว" src={site.crown} />
      ) : (
        <svg role="img" aria-label="พระเกี้ยว" viewBox="0 0 100 110">
          <defs>
            <linearGradient id="royal-gold">
              <stop stopColor="#c67b16" />
              <stop offset=".42" stopColor="#ffe792" />
              <stop offset=".65" stopColor="#ffca4a" />
              <stop offset="1" stopColor="#ae580d" />
            </linearGradient>
          </defs>
          <g
            fill="url(#royal-gold)"
            stroke="#995115"
            strokeWidth="1.1"
            strokeLinejoin="round"
          >
            <path d="M50 4Q48 28 39 42L34 50L28 55L24 65L15 70L19 84L34 79Q50 72 66 79L81 84L85 70L76 65L72 55L66 50L61 42Q52 28 50 4Z" />
            {[34, 40, 46, 53, 61, 69].map((y, i) => (
              <ellipse
                key={y}
                cx="50"
                cy={y}
                rx={8 + i * i}
                ry={1.7 + i * 0.45}
              />
            ))}
            {[0, 1].map((i) => (
              <g key={i} transform={i ? "translate(100) scale(-1 1)" : ""}>
                <path d="M30 62Q17 62 14 50Q10 67 20 70C-1 95 30 102 31 90Q19 94 24 78L29 70Z" />
                <path d="M42 69L39 83Q26 83 29 98Q34 87 44 91L50 79V70Z" />
              </g>
            ))}
            {[23, 34, 45, 56, 67, 78].map((x) => (
              <circle key={x} cx={x} cy="71" r="3.4" fill="#ad1535" />
            ))}
            <path d="M36 98Q50 92 64 98L69 102H31Z" />
          </g>
        </svg>
      )}
    </div>
  );
}
export function Weather({
  weather: w,
  pm,
  compact = false,
}: {
  weather: Data | null;
  pm: Data | null;
  compact?: boolean;
}) {
  const code = w?.code;
  const [Icon, summary] = !w
    ? [CloudSun, "ยังไม่มีข้อมูลอากาศ"]
    : code >= 95
      ? [CloudLightning, "ฝนฟ้าคะนอง"]
      : code >= 51 && w?.precip >= 0.1
        ? [CloudRain, "มีฝน"]
        : code >= 45
          ? [CloudSun, "มีหมอก"]
          : code > 0
            ? [CloudSun, "มีเมฆ"]
            : [Sun, "ท้องฟ้าแจ่มใส"];
  const rain = w?.rain;
  if (compact)
    return (
      <Link href="/policies/pm25" className="weather-strip panel">
        <i>
          <Icon />
        </i>
        <div>
          <small>พยากรณ์ที่โรงเรียน {w && w.time.slice(11) + " น."}</small>
          <h3>
            {w ? w.temp + "°C · " : ""}
            {summary}
          </h3>
        </div>
        <span>
          โอกาสฝนวันนี้<b>{rain != null ? rain + "%" : "–"}</b>
        </span>
        <span>
          <Wind size={16} /> PM2.5 {pm?.source} {pm?.time?.slice(11)}
          <b>{pm ? (pm.value ?? pm.avg) + " µg/m³" + (pm.value == null ? " · 24 ชม." : " · ประมาณ") : "ยังไม่มีข้อมูล"}</b>
        </span>
        <ArrowUpRight />
      </Link>
    );
  return (
    <section className="sky panel">
      <div className="between">
        <div>
          <h3>พยากรณ์บริเวณโรงเรียน</h3>
          <strong>{w ? w.temp + "°C" : "–"}</strong>
          <b>{summary}</b>
        </div>
        <Icon size={75} />
      </div>
      {w && (
        <>
          <p>
            รู้สึกเหมือน {w.feels}°C · ต่ำสุด {w.low}°C / สูงสุด {w.high}°C
          </p>
          <div className="meteo">
            {[
              ["โอกาสฝนวันนี้", rain == null ? "–" : rain + "%"],
              ["ความชื้น", w.humidity + "%"],
              ["ลม", w.wind + " กม./ชม."],
            ].map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <b>{v}</b>
              </div>
            ))}
          </div>
          <p>
            {code >= 95
              ? "งดกิจกรรมในที่โล่งขณะมีฟ้าคะนอง"
              : rain >= 50
                ? "พกร่มหรือเสื้อกันฝนก่อนออกจากบ้าน"
                : w.feels >= 35
                  ? "อากาศร้อน ควรดื่มน้ำและพักในที่ร่มระหว่างกิจกรรม"
                  : "ตรวจสภาพอากาศและค่าฝุ่นอีกครั้งก่อนออกสนาม"}
          </p>
          <small>
            ค่าประมาณ {dateText(w.time)} เวลา {w.time.slice(11)} น. ·{" "}
            <a href="https://open-meteo.com/">Open-Meteo</a>
          </small>
          {w.station && (
            <p>
              สถานีสุวรรณภูมิ ห่างประมาณ 12 กม. วัดได้ {w.station.temp}°C เวลา{" "}
              {w.station.time.slice(11)} น. ·{" "}
              <a href="https://aviationweather.gov/data/metar/?ids=VTBS">
                METAR
              </a>
            </p>
          )}
        </>
      )}
    </section>
  );
}
