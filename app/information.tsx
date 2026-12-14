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
                    ไปยังหน้านี้ <ArrowUpRight size={15} />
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
    <div className="insignia">
      <div>
        <img alt="ตรา สก." src={site.crest || "/school-crest.png"} />
        <div>
          <small>ตราประจำโรงเรียน</small>
          <b>พระนามาภิไธยย่อ สก.</b>
          <a href="https://www.ntun.ac.th/datashow_8285">
            ข้อมูลจากโรงเรียน{" "}
            <ArrowUpRight aria-hidden="true" className="inline" size={16} />
          </a>
        </div>
      </div>
      <div>
        <img alt="พระเกี้ยว" src={site.crown || "/phra-kiao.jpg"} />
        <div>
          <small>สัญลักษณ์ประจำโรงเรียน</small>
          <b>พระเกี้ยว</b>
          {(!site.crown || site.crown === "/phra-kiao.jpg") && (
            <small>
              <a href="https://commons.wikimedia.org/wiki/File:Prakiow.jpg">
                ภาพ BunBn
              </a>{" "}
              ·{" "}
              <a href="https://creativecommons.org/licenses/by-sa/4.0/">
                CC BY-SA 4.0
              </a>
            </small>
          )}
        </div>
      </div>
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
      : code >= 51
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
          <small>สภาพอากาศบริเวณโรงเรียน</small>
          <h3>
            {w ? w.temp + "°C · " : ""}
            {summary}
          </h3>
        </div>
        <span>
          โอกาสฝนวันนี้<b>{rain != null ? rain + "%" : "–"}</b>
        </span>
        <span>
          <Wind size={16} /> PM2.5
          <b>{pm ? pm.value + " µg/m³" : "ยังไม่มีข้อมูล"}</b>
        </span>
        <ArrowUpRight />
      </Link>
    );
  return (
    <section className="sky panel">
      <div className="between">
        <div>
          <h3>อากาศที่โรงเรียน</h3>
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
            อัปเดต {dateText(w.time)} เวลา {w.time.slice(11)} น. ·{" "}
            <a href="https://open-meteo.com/">Open-Meteo</a>
          </small>
        </>
      )}
    </section>
  );
}
