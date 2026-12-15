import type { Row } from "./model";
export const feeds = {
  CAMPHUB: "https://www.camphub.in.th/feed/",
  "Contest Thailand": "https://contest-thailand.com/feed/",
  "สสวท.":"https://www.ipst.ac.th/feed",
  "สอวน.":"https://www.posn.or.th/feed",
  NECTEC:"https://www.nectec.or.th/feed",
  calendar:
    "https://calendar.google.com/calendar/ical/th.th%23holiday%40group.v.calendar.google.com/public/basic.ics",
};
type Source = keyof typeof feeds;
type Listing = { at: number; rows: Row[]; archiveAt?:number };
export type Snapshot = Partial<Record<Source, Listing>>;
const hour = 3600000;
const day = (time: number) =>
  new Date(time + 7 * hour).toISOString().slice(0, 10);
const monthNames = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];
function plain(s: string) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, v) => {
      const n = Number(v.startsWith("x") ? "0" + v : v);
      return n > 0 && n <= 1114111 ? String.fromCodePoint(n) : "";
    })
    .replaceAll("&amp;", "&")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&quot;", '"')
    .replace(/\s+/g, " ")
    .trim();
}
function deadline(text: string) {
  // Only use an explicit closing date. Event dates and publication dates are not deadlines.
  const m = text.match(
    /(?:ปิดรับสมัคร|หมดเขต(?:รับสมัคร)?|เปิดรับผลงานถึงวันที่|รับสมัคร[^.]{0,40}?(?:จนถึง|ถึงวันที่))\s*[:：]?\s*(?:วันที่\s*)?(\d{1,2})\s+([ก-๙]+)\s+(?:พ\.ศ\.\s*)?(2\d{3})/,
  );
  if (!m) return "";
  const month = monthNames.indexOf(m[2]),
    year = +m[3] - (+m[3] > 2400 ? 543 : 0);
  if (month < 0) return "";
  const d = new Date(Date.UTC(year, month, +m[1]));
  return d.getUTCMonth() === month ? d.toISOString().slice(0, 10) : "";
}
export function parseRSS(
  xml: string,
  source: Exclude<Source, "calendar">,
): Row[] {
  const camp = source === "CAMPHUB", official=!camp&&source!=="Contest Thailand";
  if (!xml.includes("<channel>") || !xml.includes("</item>"))
    throw Error("Invalid feed");
  const rows: Row[] = [];
  for (const block of xml.split("<item>").slice(1, 51)) {
    const field = (key: string) =>
      plain(block.split("<" + key + ">")[1]?.split("</" + key + ">")[0] || "");
    const title = field("title").slice(0, 200),
      url = field("link");
    let link;
    try {
      link = new URL(url);
    } catch {
      continue;
    }
    if (
      !title ||
      link.origin !== new URL(feeds[source]).origin ||
      link.username ||
      link.password
    )
      continue;
    const tags = Array.from(
      block.matchAll(/<category>(.*?)<\/category>/gs),
      (m) => plain(m[1]),
    );
    const grades = tags.filter((t) => /^ม\.[1-6]$/.test(t));
    if(official){
      const blurb=field("description");
      if(!/ค่าย|แข่งขัน|ประกวด|โอลิมปิก|ชิงทุน|ชิงรางวัล/.test(title+" "+blurb)||!/เปิดรับ|สมัคร|ขอเชิญ|ส่งผลงาน|เชิญชวน/.test(title+" "+blurb)||/ผลการ|ประกาศรายชื่อ|แสดงความยินดี|ประกาศผล|รับสมัครงาน|จัดซื้อ|จัดจ้าง|เฉลย/.test(title)||!/นักเรียน|เยาวชน|มัธยม|ม\.[1-6]|สอวน/.test(title+" "+blurb+tags.join(" ")))continue;
    }else if (
      camp
        ? !grades.length
        : !tags.includes("นักเรียน") || !tags.includes("กิจกรรมการประกวด")
    )
      continue;
    const published = Date.parse(field("pubDate"));
    if (!Number.isFinite(published)) continue;
    const date = deadline(field("content:encoded")||field("description"));
    const countdown = block.match(/data-date="(\d{10})"/)?.[1];
    if (!camp && !date && countdown && Number(countdown) * 1000 < Date.now())
      continue;
    const tag =
      source==="Contest Thailand" || tags.includes("ประกวดแข่งขัน") || /แข่งขัน|ประกวด|โอลิมปิก/.test(title) ? "การแข่งขัน" : "ค่ายและกิจกรรม";
    const body = camp
      ? [
          grades.join(" · "),
          tags.includes("ฟรี") ? "เข้าร่วมฟรี" : "",
          tags.some((t) => t.includes("ครบตามที่กำหนด")) ? "ปิดรับเมื่อเต็ม" : "",
        ]
          .filter(Boolean)
          .join(" • ")
      : "ดูช่วงอายุและเงื่อนไขของแต่ละรุ่นที่ต้นทาง";
    rows.push({
      id: "rss-" + url,
      kind: "camp",
      data: { title, url, date, tag, body, source, topics:tags.slice(0,24).join(" "),published: day(published) },
    });
  }
  return rows;
}
export function parseHolidays(ics: string): Row[] {
  const items = new Map<string, string>();
  for (const event of ics
    .replace(/\r?\n[ \t]/g, "")
    .split("BEGIN:VEVENT")
    .slice(1)) {
    const d = event.match(/DTSTART;VALUE=DATE:(\d{4})(\d{2})(\d{2})/);
    if (!d || !event.includes("DESCRIPTION:วันหยุดนักขัตฤกษ์")) continue;
    const date = d.slice(1).join("-");
    let title = event
      .match(/^SUMMARY:(.+)$/m)?.[1]
      .replaceAll("\u200b", "")
      .trim();
    if (!title) continue;
    title = title
      .replace("วันขื้นปีใหม่", "วันขึ้นปีใหม่")
      .replace("พระบรมศพพระบรมศพ", "พระบรมศพ")
      .replace(
        "พระราชพิธีฌาปนกิจพระบรมศพสมเด็จพระนางเจ้าสิริกิติ์",
        "วันพระราชพิธีถวายพระเพลิงพระบรมศพ",
      )
      .replace("วันหยุดราชการธันวาคม", "วันหยุดราชการพิเศษ");
    items.set(date, title);
  }
  for (const [date, title] of [...items]) {
    if (title === "วันอาสาฬหบูชา") {
      const next = day(Date.parse(date) + 24 * hour);
      if (!items.get(next)?.includes("เข้าพรรษา"))
        items.set(
          next,
          ["วันเข้าพรรษา", items.get(next)].filter(Boolean).join(" • "),
        );
    }
  }
  if (items.size < 15) throw Error("Invalid calendar");
  return Array.from(items, ([date, title]) => ({
    id: "th-" + date,
    kind: "event",
    data: {
      title,
      date,
      end: date,
      tag: "วันหยุดไทย",
      source: "Google Calendar",
    },
  }));
}
export async function refreshFeeds(
  previous: Snapshot = {},
  hourly = false,
): Promise<Snapshot> {
  const updated = { ...previous };
  await Promise.all(
    (Object.keys(feeds) as Source[]).map(async (source) => {
      if (
        Date.now() - (previous[source]?.at || 0) <
        hour * (source === "calendar" ? 24 : hourly ? 0.9 : 1)
      )
        return;
      try {
        const age = source === "calendar" ? 86400 : 3600;
        const options = {
          signal: AbortSignal.timeout(10500),
          headers: {
            "User-Agent":
              "SCNTUN/1.0 (+https://scntun.ferbilaygarlamer.workers.dev/contact)",
          },
          next: { revalidate: age },
          cf: { cacheTtl: age, cacheEverything: true },
        };
        const res = await fetch(feeds[source], options);
        if (!res.ok || Number(res.headers.get("content-length")) > 2500000)
          return;
        const text = await res.text();
        if (text.length > 2500000) return;
        const rows =
          source === "calendar" ? parseHolidays(text) : parseRSS(text, source);
        let archiveAt=previous[source]?.archiveAt||0;
        if((source==="CAMPHUB"||source==="Contest Thailand")&&Date.now()-archiveAt>24*hour){
          for(const n of [2,3,4]){
            try{
              const response=await fetch(feeds[source]+"?paged="+n,{...options,signal:AbortSignal.timeout(4500)});
              if(!response.ok || Number(response.headers.get("content-length"))>2500000)break;
              const xml=await response.text();
              if(xml.length>2500000)break;
              const older=parseRSS(xml,source).filter(r=>!rows.some(v=>r.id===v.id));
              if(!older.length)break;
              rows.push(...older.filter(active));
            }catch{break}
          }
          archiveAt=Date.now();
        }
        const recent = previous[source]?.rows || [];
        const keep =
          source === "calendar"
            ? []
            : recent.filter(
                (r) => !rows.some((v) => v.id === r.id) && active(r),
              );
        updated[source] = {
          at: Date.now(),archiveAt,
          rows: [...rows, ...keep].slice(0, 500),
        };
      } catch {
        /* Keep each source's last successful update independently. */
      }
    }),
  );
  return updated;
}
function active(r: Row) {
  return r.data.date
    ? r.data.date >= day(Date.now())
    : r.data.published >= day(Date.now() - 14 * 24 * hour);
}
export function publicFeed(snapshot: Snapshot) {
  const rows = Object.values(snapshot)
    .flatMap((v) => v.rows)
    .filter((r) => r.kind === "event" || active(r));
  return {
    rows,
    times: Object.fromEntries(
      Object.entries(snapshot).map(([k, v]) => [k, v.at]),
    ),
  };
}
