import assert from "node:assert/strict";
import { councilPolicies, can, clean, roles, editors } from "../app/model.ts";
const access = {
  student: [],
  super_admin: Object.keys(editors),
  president: Object.keys(editors).filter(
    (k) => !["profiles", "activity_logs"].includes(k),
  ),
  pr_admin: ["news", "event", "site"],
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

const member = (order, year = "2569", tag = "สภา") => ({
  kind: "person", id: String(order), data: { order: String(order), year, tag },
});
const pledge = (number) => ({
  kind: "pledge", id: "pledge-2569-" + number, data: { year: "2569", number: String(number) },
});
const people = [
  member(3), member(1), member(5), member(2), member(4),
  member(6, "2568"), member(7, "2569", "บริหาร"),
];
assert.equal(councilPolicies(people, 2569).length, 0);
const slots = councilPolicies([...people, pledge(10), pledge(6)], 2569);
assert.deepEqual(slots.map((s) => s.people[0].id), ["1", "5"]);
assert.deepEqual(slots.map(s => s.number), [6, 10]);
assert.equal(councilPolicies([...people, pledge(4)], 2569)[0].people[0].id, "4");
assert.equal(slots[0].policy.id, "pledge-2569-6");
assert.equal(councilPolicies([pledge(2)], 2569)[0].people.length, 0);
assert.deepEqual(councilPolicies([], 2569), []);
console.log("Council policy order, year and portrait rotation OK");
const grouped = pledge(1);
grouped.data.memberIds = "5,2,5,7,6,missing";
assert.deepEqual(councilPolicies([...people,grouped],2569)[0].people.map(r=>r.id), ["5","2"]);
grouped.data.memberIds = "missing";
assert.deepEqual(councilPolicies([...people,grouped],2569)[0].people, []);

import { academicYearChoices, directoryYear } from "../app/academic-years.ts";
const available = academicYearChoices([2570,2569],people);
assert.equal(available[0],2570);
assert.ok([2569,2571,2575].every(y=>available.includes(y)));
assert.equal(new Set(available).size,available.length);
assert.equal(directoryYear(people,[2570,2569],1),"2569");
assert.equal(directoryYear(people,[2570,2569],0),"2570");
assert.deepEqual(academicYearChoices([2570],[]),[2570,2571,2572,2573,2574,2575]);
assert.equal(academicYearChoices([2571,2570],[]).includes(2576),true);

import { houseColors, houseColor } from "../app/house-colors.ts";
assert.deepEqual(houseColors, ["สีเหลือง", "สีแดง", "สีส้ม", "สีเขียว", "สีม่วง"]);
for (const color of houseColors) {
  assert.equal(houseColor(color), color);
  assert.equal(houseColor(color.slice(2)), color);
  assert.equal(houseColor("คณะ" + color), color);
}
assert.equal(houseColor(""), "");
