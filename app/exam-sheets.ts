import legacy from "./exam-legacy.json";
import type { Data, Row } from "./model";

export const examLabel = "สรุปก่อนสอบ";
export const keepLabel = "เก็บไว้ข้ามรอบสอบ";
export const grades = Array.from({ length: 6 }, (_, i) => "ม." + (i + 1));

// Existing uploads predate the collection field. Recognise only the known
// grade/subject pairs on those exact records, never arbitrary untagged PDFs.
export function isExam(id: string, d: Data) {
  if (!grades.includes(d.grade)) return false;
  const description = (d.title + " " + d.subject)
    .normalize("NFKC")
    .replace(/[^ก-๙a-z0-9]/gi, "");
  if (
    /ติว|สอวน|โอลิมปิก|เตรียมสอบเข้า|สอบเข้า|ข้อสอบเข้า|tgat|tpat|alevel|posn|tcas|onet|ielts|toefl|satmath/i.test(
      description,
    )
  )
    return false;
  return (
    d.collection === examLabel ||
    (d.collection == null &&
      d.title === d.subject &&
      Object.hasOwn(legacy, id) &&
      (legacy as Record<string, string>)[id] === d.grade + " " + d.subject)
  );
}
export function examBatch<T extends Row>(rows: T[]) {
  const links = new Set(
    rows.filter((r) => r.kind === "quiz").map((r) => r.data.sheetId),
  );
  const eligible = rows.filter(
    (r) => r.kind === "sheet" && isExam(r.id, r.data),
  );
  const sheets = eligible
    .filter((r) => !links.has(r.id))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const review = JSON.stringify(
    sheets.map(({ id, data: d }) => [
      id,
      d.grade,
      d.title,
      d.subject,
      d.url,
      d.more,
    ]),
  );
  return { sheets, blocked: eligible.length - sheets.length, review };
}
