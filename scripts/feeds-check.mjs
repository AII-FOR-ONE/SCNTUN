import { strict as assert } from "node:assert";
import {
  parseRSS,
  parseHolidays,
  publicFeed,
  refreshFeeds,
} from "../app/feeds.ts";

const article = (url, audience, body) => `<item>
<title><![CDATA[กิจกรรม &amp; ประกวด]]></title>
<link>${url}</link><pubDate>Tue, 01 Dec 2026 02:30:00 GMT</pubDate>
<category><![CDATA[${audience}]]></category><category>กิจกรรมการประกวด</category>
<content:encoded><![CDATA[${body}]]></content:encoded></item>`;
const contest = "https://contest-thailand.com/event/";
const news = parseRSS(
  `<channel>
${article(contest, "นักเรียน", "หมดเขตรับสมัคร วันที่ 12 กุมภาพันธ์ 2570")}
${article(contest + "first", "นักเรียน", "จัดงานวันที่ 10 ธันวาคม 2569")}
${article(contest + "other", "นิสิต", "")}
${article("https://example.org/", "นักเรียน", "")}
</channel>`,
  "Contest Thailand",
);
assert.equal(news.length, 2);
assert.equal(news[0].data.title, "กิจกรรม & ประกวด");
assert.equal(news[0].data.date, "2027-02-12");
assert.equal(news[1].data.date, "");
const camp = parseRSS(
  `<channel>${article("https://www.camphub.in.th/c/", "ม.4", "")}</channel>`,
  "CAMPHUB",
);
assert.match(camp[0].data.body, /ม\.4/);
const events = parseHolidays(
  Array.from(
    { length: 17 },
    (_, i) => `BEGIN:VEVENT
DTSTART;VALUE=DATE:202604${i + 10}
DESCRIPTION:${i === 0 ? "วันสำคัญ" : "วันหยุดนักขัตฤกษ์"}
SUMMARY:วันสง
 กรานต์
END:VEVENT`,
  ).join("\r\n"),
);
assert.equal(events.length, 16);
assert.equal(events[0].data.title, "วันสงกรานต์");
const previous = {
  calendar: { at: 1, rows: events },
  CAMPHUB: {
    at: 1,
    rows: [{ ...camp[0], data: { ...camp[0].data, date: "2000-01-01" } }],
  },
};
const original = globalThis.fetch;
try {
  globalThis.fetch = async () => new Response("", { status: 503 });
  const offline = await refreshFeeds(previous, true);
  assert.deepEqual(offline, previous);
  assert.deepEqual(publicFeed(offline).rows, events);
} finally {
  globalThis.fetch = original;
}
console.log("Holiday calendar, feed filters, deadlines and offline cache OK");
