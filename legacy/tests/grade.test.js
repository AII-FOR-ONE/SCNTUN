import test from "node:test";
import assert from "node:assert/strict";
import { grade, safe, esc } from "../frontend/data.js";
test("weighted score boundaries", () => {
  assert.match(grade(52, 30, 80), /28 จาก 30/);
  assert.match(grade(20, 30, 80), /ยังไม่ถึง/);
  assert.match(grade(90, 10, 80), /ถึงเป้าหมายแล้ว/);
  for (const v of [grade(80, 30, 80), grade(NaN, 30, 80), grade(5, 0, 80)])
    assert.match(v, /ตรวจคะแนน/);
});
test("safe CMS rendering", () => {
  assert.equal(safe("javascript:void(0)"), "");
  assert.equal(esc("<img>"), "&lt;img&gt;");
});
