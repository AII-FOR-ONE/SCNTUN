import type { Row } from "./model";
export const feeds = {
  CAMPHUB: "https://www.camphub.in.th/feed/",
  "Contest Thailand": "https://contest-thailand.com/feed/",
  "สสวท.": "https://www.ipst.ac.th/feed",
  "สอวน.": "https://www.posn.or.th/feed",
  NECTEC: "https://www.nectec.or.th/feed",
  calendar:
    "https://calendar.google.com/calendar/ical/th.th%23holiday%40group.v.calendar.google.com/public/basic.ics",
};
type Source = keyof typeof feeds;
type Listing = { at: number; rows: Row[]; archiveAt?: number };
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
const monthShort = [
  "มค",
  "กพ",
  "มีค",
  "เมย",
  "พค",
  "มิย",
  "กค",
  "สค",
  "กย",
  "ตค",
  "พย",
  "ธค",
];
export function deadline(text: string) {
  // Dates have to follow registration language, never just an event date.
  const m = text
    .replace(/[๐-๙]/g, (c) => String(c.charCodeAt(0) - 3664))
    .match(
      /(?:ปิดรับ(?:สมัคร|ผลงาน)|หมดเขต(?:รับสมัคร|ส่งผลงาน)?|(?:รับสมัคร|สมัครได้|ลงทะเบียน|ส่งผลงาน|รับผลงาน)(?:ตั้งแต่)?\s*(?:วันนี้|ตั้งแต่วันนี้)?\s*(?:จนถึง|ถึง|[-–—]))\s*[:：]?\s*(?:วันที่\s*)?(\d{1,2})[\s/-]+([ก-๙.]+|\d{1,2})[\s/-]+(?:พ\.ศ\.\s*)?(2\d{3}|\d{2})(?!\d)/,
    );
  if (!m) return "";
  const month = +m[2]
    ? +m[2] - 1
    : monthNames.includes(m[2])
      ? monthNames.indexOf(m[2])
      : monthShort.indexOf(m[2].replaceAll(".", ""));
  const year =
    +m[3] < 100
      ? +m[3] + (+m[3] > 50 ? 1957 : 2000)
      : +m[3] - (+m[3] > 2400 ? 543 : 0);
  const d = new Date(Date.UTC(year, month, +m[1]));
  return month >= 0 && month <= 11 && d.getUTCMonth() === month
    ? d.toISOString().slice(0, 10)
    : "";
}
export function closesAt(data: Row["data"]) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date)) return NaN;
  const end = Date.parse(
    data.date + "T" + (data.time || "23:59:59.999") + "+07:00",
  );
  return Number.isFinite(end) && day(end) === data.date ? end : NaN;
}
export function isOpen(data: Row["data"], now = Date.now()) {
  return (
    closesAt(data) > now &&
    /^https?:\/\/[^\s/]+/.test(data.url) &&
    !/ปิดรับ(?:สมัคร|ผลงาน)แล้ว|เต็มแล้ว|ยกเลิกกิจกรรม/.test(
      data.title + " " + data.body,
    )
  );
}
export function parseRSS(
  xml: string,
  source: Exclude<Source, "calendar">,
): Row[] {
  const camp = source === "CAMPHUB",
    official = !camp && source !== "Contest Thailand";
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
    if (official) {
      const blurb = field("description");
      if (
        !/ค่าย|แข่งขัน|ประกวด|โอลิมปิก|ชิงทุน|ชิงรางวัล/.test(title + " " + blurb) ||
        !/เปิดรับ|สมัคร|ขอเชิญ|ส่งผลงาน|เชิญชวน/.test(title + " " + blurb) ||
        /ผลการ|ประกาศรายชื่อ|แสดงความยินดี|ประกาศผล|รับสมัครงาน|จัดซื้อ|จัดจ้าง|เฉลย/.test(
          title,
        ) ||
        !/นักเรียน|เยาวชน|มัธยม|ม\.[1-6]|สอวน/.test(
          title + " " + blurb + tags.join(" "),
        )
      )
        continue;
    } else if (
      camp
        ? !grades.length
        : !tags.includes("นักเรียน") || !tags.includes("กิจกรรมการประกวด")
    )
      continue;
    const published = Date.parse(field("pubDate"));
    if (!Number.isFinite(published)) continue;
    const bodyText = field("content:encoded");
    const summary = field("description");
    const countdown = Number(block.match(/data-date="(\d{10})"/)?.[1]) * 1000;
    const date =
      deadline(summary) ||
      deadline(bodyText) ||
      (source === "Contest Thailand" && countdown ? day(countdown) : "");
    if (
      !date ||
      date < day(Date.now()) ||
      /ปิดรับสมัครแล้ว|หมดเขตรับสมัครแล้ว|เต็มแล้ว/.test(summary)
    )
      continue;
    const time =
      source === "Contest Thailand" && countdown && day(countdown) === date
        ? new Date(countdown + 7 * hour).toISOString().slice(11, 16)
        : "";
    if (closesAt({ date, time }) <= Date.now()) continue;
    const tag =
      source === "Contest Thailand" ||
      tags.includes("ประกวดแข่งขัน") ||
      /แข่งขัน|ประกวด|โอลิมปิก/.test(title)
        ? "การแข่งขัน"
        : "ค่ายและกิจกรรม";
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
      data: {
        title,
        url,
        date,
        time,
        tag,
        body,
        source,
        checked: Date.now(),
        topics: tags.slice(0, 24).join(" "),
        published: day(published),
      },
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
// CAMPHUB's RSS description often omits registration dates. Read the site's
// registration widget, including its manual override, instead of guessing.
export const campIndex =
  "https://www.camphub.in.th/wp-json/wp/v2/posts?per_page=100&_fields=link,title,date,class_list";
type Post = {
  link: string;
  title: { rendered: string };
  date: string;
  class_list: string[];
};
const topics: Record<string, string> = {
  computer: "คอมพิวเตอร์",
  engineer: "วิศวกรรม",
  science: "วิทยาศาสตร์",
  doctor: "แพทย์",
  pharma: "เภสัช",
  volunteer: "จิตอาสา",
  psychology: "จิตวิทยา",
  contest: "ประกวดแข่งขัน",
  online: "ออนไลน์",
  "account-commerce": "บัญชี บริหาร",
  law: "นิติศาสตร์",
  language: "ภาษา",
  "architect-design": "ออกแบบ สถาปัตย์",
};
export function campDetail(post: Post, html: string): Row | null {
  const { link: url, class_list: tags } = post;
  const title = plain(post.title.rendered).slice(0, 200);
  const widget = html.match(
    /<div\b[^>]{0,150}\bdata-regto="[^"]*"[^>]*>/i,
  )?.[0];
  const attr = (name: string) =>
    widget?.split("data-" + name + '="')[1]?.split('"')[0] || "";
  const date = attr("regto"),
    time = attr("regtime");
  if (
    !widget ||
    !title ||
    /\bshut\b/.test(widget) ||
    attr("manual") ||
    !date ||
    (attr("evlast") && attr("evlast") < day(Date.now())) ||
    !/^https:\/\/www\.camphub\.in\.th\/[^/?#]+\/?$/.test(url) ||
    tags.includes("tag-timeout")
  )
    return null;
  const grades = tags.flatMap((t) =>
    /^tag-mattayom-[1-6]$/.test(t) ? ["ม." + t.slice(-1)] : [],
  );
  if (!grades.length) return null;
  const body = [
    grades.join(" · "),
    tags.includes("tag-free") ? "เข้าร่วมฟรี" : "",
    tags.includes("tag-online-activity") ? "ออนไลน์" : "",
    attr("regfull") === "1" ? "อาจปิดก่อนเมื่อเต็ม" : "",
  ]
    .filter(Boolean)
    .join(" • ");
  const data = {
    title,
    url,
    date,
    time,
    tag: tags.includes("category-contest") ? "การแข่งขัน" : "ค่ายและกิจกรรม",
    body,
    source: "CAMPHUB",
    topics: tags
      .filter((t) => t.startsWith("category-"))
      .map((t) => topics[t.slice(9)])
      .filter(Boolean)
      .join(" "),
    published: post.date.slice(0, 10),
    checked: Date.now(),
  };
  return isOpen(data) ? { kind: "camp", id: "rss-" + url, data } : null;
}
async function readCampIndex(previous: Row[], options: RequestInit) {
  const res = await fetch(campIndex, options);
  if (!res.ok) throw Error("Camp index");
  const posts: Post[] = await res.json();
  if (!Array.isArray(posts) || !posts.length) throw Error("Empty camp index");
  const keep = new Map(
    previous
      .filter((r) => active(r) && r.data.checked)
      .map((r) => [r.data.url, r]),
  );
  const queue = posts.filter((p) => {
    if (
      !/^https:\/\/www\.camphub\.in\.th\/[^/?#]+\/?$/.test(p.link) ||
      !Array.isArray(p.class_list)
    )
      return false;
    if (
      p.class_list.includes("tag-timeout") ||
      !p.class_list.some((t) => /^tag-mattayom-[1-6]$/.test(t))
    ) {
      keep.delete(p.link);
      return false;
    }
    return true;
  });
  // Check newest posts immediately, and rotate older listings within the
  // Worker subrequest budget. Stop advertising stale checks after one day.
  const fresh = queue.filter((p) => !keep.has(p.link));
  const recheck = queue
    .filter((p) => keep.has(p.link))
    .sort(
      (a, b) => keep.get(a.link)!.data.checked - keep.get(b.link)!.data.checked,
    );
  const batch = [...fresh.slice(0, 13), ...recheck, ...fresh.slice(13)].slice(
    0,
    21,
  );
  let verified = 0;
  const until = Date.now() + 19000;
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (batch.length && Date.now() < until) {
        const p = batch.shift()!;
        try {
          const r = await fetch(p.link, {
            ...options,
            redirect: "manual",
            signal: AbortSignal.timeout(4500),
          });
          if ([404, 410].includes(r.status)) {
            keep.delete(p.link);
            verified++;
          }
          if (!r.ok) continue;
          const html = await r.text();
          if (!html.includes("data-regto=")) continue;
          const row = campDetail(p, html);
          verified++;
          if (row) keep.set(p.link, row);
          else keep.delete(p.link);
        } catch {
          /* A transient error must not extend the last verified date. */
        }
      }
    }),
  );
  if (queue.length && !verified) throw Error("No detail pages available");
  return [...keep.values()];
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
            "User-Agent": "SCNTUN/1.0 (+https://scntun.pages.dev/contact)",
          },
          next: { revalidate: age },
          cf: { cacheTtl: age, cacheEverything: true },
        };
        if (source === "CAMPHUB") {
          try {
            const rows = await readCampIndex(
              previous[source]?.rows || [],
              options,
            );
            updated[source] = { at: Date.now(), rows };
            return;
          } catch {
            /* Use dated RSS entries if the index is unavailable. */
          }
        }
        const res = await fetch(feeds[source], options);
        if (!res.ok || Number(res.headers.get("content-length")) > 2500000)
          return;
        const text = await res.text();
        if (text.length > 2500000) return;
        const rows =
          source === "calendar" ? parseHolidays(text) : parseRSS(text, source);
        let archiveAt = previous[source]?.archiveAt || 0;
        if (
          (source === "CAMPHUB" || source === "Contest Thailand") &&
          Date.now() - archiveAt > 24 * hour
        ) {
          for (const n of [2, 3, 4]) {
            try {
              const response = await fetch(feeds[source] + "?paged=" + n, {
                ...options,
                signal: AbortSignal.timeout(4500),
              });
              if (
                !response.ok ||
                Number(response.headers.get("content-length")) > 2500000
              )
                break;
              const xml = await response.text();
              if (xml.length > 2500000) break;
              const older = parseRSS(xml, source).filter(
                (r) => !rows.some((v) => r.id === v.id),
              );
              if (!older.length) continue;
              rows.push(...older.filter(active));
            } catch {
              break;
            }
          }
          archiveAt = Date.now();
        }
        const recent = previous[source]?.rows || [];
        const keep =
          source === "calendar"
            ? []
            : recent.filter(
                (r) =>
                  !rows.some((v) => v.id === r.id) &&
                  !text.includes("<link>" + r.data.url + "</link>") &&
                  active(r),
              );
        updated[source] = {
          at: Date.now(),
          archiveAt,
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
  return (
    isOpen(r.data) &&
    !!r.data.checked &&
    Date.now() - r.data.checked < 24 * hour
  );
}
export function publicFeed(snapshot: Snapshot) {
  const seen = new Set<string>();
  const rows = Object.values(snapshot)
    .flatMap((v) => v.rows)
    .filter((r) => {
      if (r.kind === "event") return true;
      if (!active(r) || seen.has(r.data.url)) return false;
      seen.add(r.data.url);
      return true;
    })
    .sort((a, b) =>
      (b.data.published || "").localeCompare(a.data.published || ""),
    );
  return {
    rows,
    times: Object.fromEntries(
      Object.entries(snapshot).map(([k, v]) => [k, v.at]),
    ),
  };
}
