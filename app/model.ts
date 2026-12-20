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
  pledge: "นโยบายสภานักเรียน",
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
  policyTitle: "5 นโยบายของเรา",
  explore: "สำรวจนโยบาย",
  send: "ส่งความคิดเห็น",
  shortcut0: "คลังวิชาการ",
  shortcut1: "ปฏิทินกิจกรรม",
  shortcut2: "คอมมูนิตี้",
  shortcut3: "แผนที่โรงเรียน",
};
export const fields: Record<string, string> = {
  site:
    "title name school body image logo color theme start end contact url privacy " +
    Object.keys(copyLabels).join(" "),
  pledge: "year number date title body memberIds",
  policy: "title body image",
  news: "title date tag body image url",
  event: "title date end tag body url",
  person: "title tag dep year body image",
  house: "title dep year body image",
  subject: "title",
  sheet: "title subject grade url certified",
  quiz: "title body choices answer explain",
  portfolio: "title track faculty url consent redacted",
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
        pr_admin: ["site", "news", "event"],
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
export const boards = ["ของหาย", "พบของ", "แข่งวิชาการ", "อีสปอร์ต", "กลุ่มติว"];
export function clean(s: string) {
  const v = s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[๐-๙]/g, (c) => String(c.charCodeAt(0) - 3664))
    .replace(/[^a-z0-9ก-๙@]/g, "");
  return !/fuck|shit|bitch|asshole|ควย|เหี้ย|เย็ด|สัส|หี|แม่ง|ไอ้สัตว์|ไลน์|ไลน|lineid|line|แอด|เบอร์|โทร|@|https?|www|instagram|facebook|ไอจี|ติดต่อ|discord|\d{7}|ศูนย์[หนึ่งสองสามสี่ห้าหกเจ็ดแปดเก้า]/.test(
    v,
  );
}

export function councilMembers(rows: Row[], year: number) {
  return rows
    .filter((r) => Number(r.data.year) === year && r.kind === "person" && r.data.tag === "สภา")
    .sort((a, b) => (+a.data.order || Infinity) - (+b.data.order || Infinity));
}

export function councilPolicies(rows: Row[], year: number) {
  const members = councilMembers(rows, year);
  const byId = new Map(members.map((member) => [member.id, member]));
  return rows
    .filter((r) => r.kind === "pledge" && Number(r.data.year) === year)
    .sort((a, b) => Number(a.data.number) - Number(b.data.number))
    .map((policy) => {
      const number = Number(policy.data.number);
      const ids = new Set<string>((policy.data.memberIds || "").split(",").filter(Boolean));
      const people = ids.size
        ? [...ids].flatMap((id) => byId.get(id) ?? [])
        : members.length ? [members[(number - 1) % members.length]] : [];
      return { number, people, policy };
    });
}
