export type Data = Record<string, any>;
export type Row = { kind: string; id: string; data: Data };
export const roles = [
  "student",
  "super_admin",
  "president",
  "pr_admin",
  "activity_admin",
  "academic_admin",
  "board_mod",
  "advisor",
];
export const editors: Record<string, string> = {
  site: "ตั้งค่าเว็บไซต์",
  social: "ช่องทางติดต่อ",
  policy: "บริการนักเรียน",
  news: "ประกาศ",
  event: "ปฏิทิน",
  person: "บุคลากร",
  house: "คณะสี",
  subject: "หมวดวิชา",
  sheet: "ชีทเรียน",
  quiz: "ข้อสอบ",
  portfolio: "พอร์ต",
  camp: "ค่าย",
  plan: "ผังอาคาร",
  pin: "หมุดห้อง",
  posts: "บอร์ด",
  tickets: "กล่องรับเรื่อง",
  profiles: "สิทธิ์ผู้ใช้",
  activity_logs: "ประวัติ",
  analytics: "สถิติ",
};
export const copyLabels: Record<string, string> = {
  homeLabel: "หน้าแรก",
  announcementsLabel: "ข่าวสาร",
  calendarLabel: "ปฏิทิน",
  directoryLabel: "ทำเนียบ",
  policiesLabel: "บริการนักเรียน",
  contactLabel: "ติดต่อเรา",
  feedbackLabel: "กล่องรับฟังความคิดเห็น",
  pdpaLabel: "นโยบายความเป็นส่วนตัว",
  noticeTitle: "ประกาศจากสภา",
  quickTitle: "เมนูลัด",
  policyTitle: "บริการสำหรับนักเรียน",
  explore: "ดูบริการทั้งหมด",
  send: "ส่งความคิดเห็น",
  shortcut0: "คลังวิชาการ",
  shortcut1: "ปฏิทินกิจกรรม",
  shortcut2: "คอมมูนิตี้",
  shortcut3: "แผนที่โรงเรียน",
};
export const fields: Record<string, string> = {
  site:
    "title name school body image logo color theme start end contact url privacy hero headline video webTitle subtitle crest crown terms guide " +
    Object.keys(copyLabels).join(" "),
  policy: "title body image benefits",
  social: "title url body image",
  news: "title date tag body image url pinned",
  event: "title date end tag body url",
  person: "title position tag dep year room order zoom body image",
  house: "title position dep year room houseOrder order zoom body image",
  subject: "title",
  sheet: "title subject grade collection url more certified practice",
  quiz: "sheetId title body choices answer explain",
  portfolio: "consent redacted url image title university faculty track",
  camp: "title date tag body image url",
  plan: "title building floor image",
  pin: "title building floor dep x y",
};
export function can(role: string, k: string) {
  if (!Object.hasOwn(editors, k)) return false;
  return (
    role === "super_admin" ||
    (role === "president" && !["profiles", "activity_logs"].includes(k)) ||
    (
      {
        pr_admin: ["site", "news", "event", "social"],
        activity_admin: ["camp", "house"],
        academic_admin: ["sheet", "portfolio", "quiz", "subject"],
        board_mod: ["posts"],
        advisor: ["tickets", "analytics"],
      } as Record<string, string[]>
    )[role]?.includes(k) === true
  );
}
export function today() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });
}
export const boards = ["ของหาย", "พบของ", "แข่งวิชาการ", "อีสปอร์ต", "กลุ่มติว","คอมพิวเตอร์","คณิตศาสตร์","วิทยาศาสตร์","กีฬา","ดนตรีและศิลปะ","จิตอาสา","ชมรม","แลกเปลี่ยนหนังสือ","ถามเพื่อน","โพล"];
export function clean(s: string) {
  const v = s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[๐-๙]/g, (c) => String(c.charCodeAt(0) - 3664))
    .replace(/[^a-z0-9ก-๙@]/g, "");
  return !/fuck|shit|bitch|asshole|ควย|เหี้ย|เย็ด|สัส|หี|แม่ง|ไอ้สัตว์|ไลน์|ไลน|lineid|line|แอด|เบอร์|โทร(?!ศัพท์)|@|https?|www|instagram|facebook|ไอจี|ติดต่อ|discord|\d{7}|ศูนย์[หนึ่งสองสามสี่ห้าหกเจ็ดแปดเก้า]/.test(
    v,
  );
}

export const statuses = ["รอสภาตรวจสอบ", "รับเรื่องแล้ว", "กำลังดำเนินการ", "เสร็จสิ้น"];
export function required(k: string, f: string) {
  if (f === "end") return k === "event";
  if (f === "image") return k === "plan" || k === "portfolio";
  if (k === "portfolio" && ["university", "faculty", "track"].includes(f)) return false;
  if (f === "body") return k === "quiz";
  if (f === "url")
    return ["camp", "sheet", "portfolio", "social"].includes(k);
  return (
    !Object.hasOwn(copyLabels, f) &&
    ![
      "logo",
      "start",
      "zoom",
      "order",
      "room",
      "houseOrder",
      "certified",
      "pinned",
      "benefits",
      "more",
      "practice",
      "collection",
      "crest",
      "crown",
      "hero",
      "headline",
      "video",
      "webTitle",
      "subtitle",
    ].includes(f)
  );
}
