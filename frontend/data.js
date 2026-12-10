export const school = "โรงเรียนนวมินทราชินูทิศ เตรียมอุดมศึกษาน้อมเกล้า";
export const services = [
  [
    "study",
    "ติวยังไงให้ได้ 4",
    "คำนวณคะแนนที่ต้องเก็บ เปิดชีท และลองทำควิซ",
    "A⁺",
    "#c9baff",
  ],
  [
    "portfolio",
    "เก็บพอร์ตเก็บค่าย",
    "สำรวจพอร์ตรุ่นพี่และหาค่ายที่ใช่",
    "GO",
    "#ffcd92",
  ],
  [
    "board",
    "คอมมูนิตี้ใกล้ฉัน",
    "ตามหาของหาย คืนของ และหาเพื่อนร่วมทีม",
    "✳",
    "#b9ddb8",
  ],
  [
    "air",
    "ฝุ่นตัวร้าย",
    "เช็กฝุ่นรอบโรงเรียนก่อนออกไปทำกิจกรรม",
    "≈",
    "#9cddea",
  ],
  [
    "campus",
    "โรงเรียนในฝัน",
    "ดูแผนผังแต่ละชั้นและสำรวจโรงเรียนใน Roblox",
    "⌂",
    "#ffb6c9",
  ],
];
export const labels = {
  sheet: "ชีทสรุป",
  quiz: "ควิซท้ายบท",
  portfolio: "พอร์ตรุ่นพี่",
  camp: "ค่ายและการแข่งขัน",
  lost: "ของหาย",
  found: "เก็บของได้",
  team: "หาเพื่อนร่วมทีม",
  map: "แผนผังอาคาร",
  game: "Roblox",
  person: "ทำเนียบและคณะสี",
  contact: "ช่องทางติดต่อ",
  page: "หน้าเพิ่มเติม",
  template: "เทมเพลตหน้า",
  site: "ข้อมูลเว็บไซต์",
};
export const themes = {
  ปกติ: ["#182b43", "#c3ff90"],
  ไว้อาลัย: ["#292d32", "#e2e4e7"],
  คริสต์มาส: ["#173e35", "#ffc8b9"],
  ฮาโลวีน: ["#312341", "#ffc583"],
  ลอยกระทง: ["#163456", "#ffe298"],
  สงกรานต์: ["#114963", "#acfff0"],
  ปีใหม่: ["#302350", "#e7c3ff"],
  ตรุษจีน: ["#662c31", "#ffe49c"],
  วาเลนไทน์: ["#56213b", "#ffc4dc"],
  วันไหว้ครู: ["#253554", "#f2d5a5"],
  กีฬาสี: ["#30306c", "#ffe47e"],
};
export function grade(score, final, target) {
  if (
    ![score, final, target].every(Number.isFinite) ||
    final <= 0 ||
    final > 100 ||
    score < 0 ||
    score > 100 - final ||
    target < 0 ||
    target > 100
  )
    return "ตรวจคะแนนเก็บและสัดส่วนให้รวมกันได้ไม่เกิน 100";
  let need = Math.max(0, Math.round((target - score) * 100) / 100);
  return need > final
    ? "คะแนนเต็มปลายภาคยังไม่ถึงเป้าหมายนี้"
    : need === 0
      ? "คะแนนเก็บถึงเป้าหมายแล้ว"
      : `ต้องได้อีก ${need} จาก ${final} คะแนน`;
}
export function esc(s = "") {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
export function safe(s) {
  try {
    let u = new URL(s);
    return u.protocol === "https:" ? esc(u.href) : "";
  } catch {
    return "";
  }
}
export function settings(entry) {
  try {
    return JSON.parse(entry?.body || "{}") || {};
  } catch {
    return {};
  }
}
