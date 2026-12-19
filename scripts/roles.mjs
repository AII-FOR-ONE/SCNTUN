import assert from "node:assert/strict";
import { can, clean, roles, editors } from "../app/model.ts";
const access = {
  student: [],
  super_admin: Object.keys(editors),
  president: Object.keys(editors).filter(
    (k) => !["profiles", "activity_logs"].includes(k),
  ),
  pr_admin: ["news", "event", "site", "social"],
  academic_admin: ["subject", "sheet", "quiz", "portfolio"],
  activity_admin: ["house", "camp"],
  board_mod: ["posts"],
  advisor: ["analytics", "tickets"],
};
for (const role of roles)
  for (const key of Object.keys(editors)) {
    assert.equal(
      can(role, key),
      access[role].includes(key),
      role + " / " + key,
    );
    assert.equal(can("guest", key), false);
  }
for (const v of [
  "089-123-4567",
  "๐๘๙๑๒๓๔๕๖๗",
  "LINE: contact",
  "ไลน์ hello",
  "fuck",
  "ควย",
  "name@gmail.com",
])
  assert.equal(clean(v), false, v);
assert.ok(clean("เจอกล่องดินสอสีน้ำเงินที่ห้อง 210"));
console.log("8 roles and text filters OK");

import { season } from "../app/seasons.ts";
import { hasTopic } from "../app/topics.ts";
assert.equal(season("2027-04-14", {}), "songkran");
assert.equal(season("2027-04-17", {}), "default");
assert.equal(season("2027-12-25", { theme: "mourning" }), "mourning");
assert.equal(
  season("2027-12-25", { theme: "mourning", end: "2027-12-20" }),
  "christmas",
);
assert.equal(season("2027-01-09", {}), "children");
assert.equal(hasTopic({ title: "แข่งขันคณิตศาสตร์" }, "คณิตศาสตร์"), true);
assert.equal(hasTopic({ title: "โอลิมปิกคอมพิวเตอร์" }, "คอมพิวเตอร์"), true);
assert.ok(clean("เจอโทรศัพท์สีดำที่โรงอาหาร"));

import { schoolAddress } from "../app/access.ts";
import { dustReading } from "../app/weather.ts";
assert.ok(schoolAddress("student@NTUN.AC.TH"));
for (const bad of [
  "test@ntun.sc.th",
  "test@example.com",
  "a@b@ntun.ac.th",
  "@ntun.ac.th",
  "a@ntun.ac.th.example.com",
])
  assert.ok(!schoolAddress(bad));
const time = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 16);
const sample = {
  pm25: 47.02,
  pm25Avg24hrs: 34.06,
  graphHistory24hrs: [[47, time + "Z"]],
  datetimeEng: { timeEng: time.slice(11) },
};
assert.deepEqual(dustReading(sample, null), {
  source: "GISTDA",
  avg: 34.1,
  time,
  value: 47,
});
assert.equal(dustReading({ ...sample, pm25: -1 }, { time, pm2_5: 0 }).value, 0);
assert.equal(dustReading(null, { time: "2000-01-01T00:00", pm2_5: 55 }), null);

import { makePractice, practiceSet, isContent, collectPractice } from "../app/sheet-quiz.ts";
const notes = [
  "อะตอม คือ หน่วยที่เล็กที่สุดของธาตุ",
  "พลังงาน คือ ความสามารถในการทำงาน",
  "ความเร็ว คือ อัตราการเปลี่ยนแปลงการกระจัด",
  "แรงคือสิ่งที่ทำให้วัตถุเปลี่ยนความเร็ว",
];
const page = {page:2,file:1};
const cover="สรุปก่อนสอบ : สุขศึกษา ม.6";
for(const line of [cover, "หน่วยที่ 1 การเปลี่ยนแปลงของโลก", "ชื่อ-สกุล นักเรียน", "สารบัญ", "บทที่ 2 ระบบสมการ"]) assert.equal(isContent(line),false);
const quiz = makePractice([cover,...notes].map(line => ({line,...page})));
assert.equal(quiz.length,12);
assert.equal(new Set(quiz.map(q=>q.prompt)).size,12);
assert.ok(!JSON.stringify(quiz).includes("สรุปก่อนสอบ"));
for(const q of quiz) {
  assert.ok(q.explain && !q.prompt.includes("_____"));
  assert.equal(q.options.length,4);
  assert.equal(q.page,2);
}
const linear=makePractice([{line:"3x + 4 = 13",...page}]);
assert.equal(linear.length,12);
for(const q of linear) {
  assert.equal(Number(q.options[q.correct])*3+4,Number(q.prompt.match(/= (-?\d+)/)[1]));
}
const legacy=[{...page,prompt:"_____ หมายถึง แรงต่อพื้นที่",correct:0,options:["ความดัน","กำลัง"]}];
assert.deepEqual(practiceSet(JSON.stringify(legacy)),legacy);
const row=[0,"ข้อใดเป็นหน่วยที่เล็กที่สุดของธาตุ","อะตอม","เซลล์","โมเลกุล","เนื้อเยื่อ",notes[0]];
const checked=collectPractice([{line:notes[0],...page}], [row,row,[9,...row.slice(1)],[0,"คำถามซ้ำคำตอบ","a","a","b","c","เฉลย"]]);
assert.equal(checked.length,1);
assert.equal(checked[0].options[checked[0].correct],"อะตอม");
assert.deepEqual(practiceSet(JSON.stringify(quiz)),quiz);
assert.equal(practiceSet(JSON.stringify([{...quiz[0],correct:8}])),null);
assert.equal(practiceSet("malformed"),null);
assert.deepEqual(makePractice([]),[]);
console.log("Thai practice questions and source references OK");

import {localDust, nearbyMonitor} from "../app/weather.ts";
const gauge = {lat:"13.76",long:"100.69",nameTH:"Test",AQILast:{date:time.slice(0,10),time:time.slice(11),PM25:{value:"28.3"}}};
const stations = {stations:[{...gauge,lat:14},{...gauge,long:100.68027,AQILast:{...gauge.AQILast,PM25:{value:"-"}}},gauge]};
assert.equal(nearbyMonitor(stations).avg,28.3);
assert.equal(nearbyMonitor({stations:[{...gauge,lat:14}]}),null);
assert.equal(nearbyMonitor({stations:[{...gauge,AQILast:{...gauge.AQILast,date:"2020-12-01"}}]}),null);
assert.equal(localDust(sample,null,stations).value,47);
assert.equal(localDust(sample,null,stations).avg,28.3);
assert.equal(localDust(null,null,stations).value,null);
assert.equal(localDust({ ...sample, pm25: 240 }, {time,pm2_5:34},null).source,"CAMS");
assert.equal(localDust({graphHistory24hrs:[null,[31,123]]},null,null),null);
