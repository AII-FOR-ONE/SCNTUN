import { strict as assert } from "node:assert";
import {
  parseRSS,
  parseHolidays,
  isOpen, deadline, campDetail,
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
${article(contest, "นักเรียน", "หมดเขตรับสมัคร วันที่ 12 กุมภาพันธ์ 2642")}
${article(contest + "first", "นักเรียน", "จัดงานวันที่ 10 ธันวาคม 2569")}
${article(contest + "other", "นิสิต", "")}
${article("https://example.org/", "นักเรียน", "")}
</channel>`,
  "Contest Thailand",
);
assert.equal(news.length, 1);
assert.equal(news[0].data.title, "กิจกรรม & ประกวด");
assert.equal(news[0].data.date, "2099-02-12");
assert.equal(deadline("จัดวันที่ 31 ม.ค. 2570"), "");
assert.equal(deadline("สมัครได้ถึง ๒๕ ธ.ค. ๖๙"), "2026-12-25");
assert.equal(deadline("ปิดรับสมัคร 31 ก.พ. 2570"), "");
assert.equal(deadline("เปิดรับสมัครตั้งแต่วันนี้ – 15 กุมภาพันธ์ 2570"), "2027-02-15");
const open = {url:contest,date:"2026-12-20"};
assert.equal(isOpen(open,Date.parse("2026-12-20T16:59:59Z")),true);
assert.equal(isOpen(open,Date.parse("2026-12-20T17:00:00Z")),false);
assert.equal(isOpen({...open,time:"18:00"},Date.parse("2026-12-20T11:00:00Z")),false);
assert.equal(isOpen({...open,date:"",published:"2099-12-31"}),false);
const wp = {link:"https://www.camphub.in.th/abc/",date:"2026-12-10",title:{rendered:"ค่ายทดลองวิทย์"},class_list:["tag-mattayom-4","category-science"]};
const widget='<div class="dl calm" data-regto="2099-01-01" data-regtime="16:00" data-manual="">';
assert.equal(campDetail(wp,widget).data.time,"16:00");
assert.equal(campDetail(wp,widget.replace("calm","shut")),null);
assert.equal(campDetail(wp,widget.replace("2099","2020")),null);
assert.equal(campDetail(wp,""),null);
assert.equal(campDetail({...wp,link:"https://example.org"},widget),null);
const camp = parseRSS(
  `<channel>${article("https://www.camphub.in.th/c/", "ม.4", "รับสมัครถึง 1 ม.ค. 2642")}</channel>`,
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
