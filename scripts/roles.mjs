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

import {season} from "../app/seasons.ts";
import {hasTopic} from "../app/topics.ts";
assert.equal(season("2027-04-14",{}),"songkran");
assert.equal(season("2027-04-17",{}),"default");
assert.equal(season("2027-12-25",{theme:"mourning"}),"mourning");
assert.equal(season("2027-12-25",{theme:"mourning",end:"2027-12-20"}),"christmas");
assert.equal(season("2027-01-09",{}),"children");
assert.equal(hasTopic({title:"แข่งขันคณิตศาสตร์"},"คณิตศาสตร์"),true);
assert.equal(hasTopic({title:"โอลิมปิกคอมพิวเตอร์"},"คอมพิวเตอร์"),true);
assert.ok(clean("เจอโทรศัพท์สีดำที่โรงอาหาร"));
