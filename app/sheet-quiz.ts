export type Practice = {
  prompt: string;
  options: string[];
  correct: number;
  page: number;
  file: number;
  explain?: string;
};
export type Passage = { line: string; page: number; file: number };
export const minimum = 10,
  target = 12,
  maxPractice = 60;
const key = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s?？.。]+$/g, "")
    .replace(/\s/g, "");
const heading =
  /^(?:สรุป(?:เนื้อหา|ก่อนสอบ|สอบ|วิชา)|ชี[ทต](?:สรุป|เรียน)|สารบัญ|บทที่\s*[\d๐-๙]|หน่วย(?:ที่|การเรียนรู้)\s*[\d๐-๙]|จุดประสงค์|ชื่อ(?:สกุล|นักเรียน|\s*[-:])|จัดทำโดย|โรงเรียน|วิชา\s*[:：]|คำชี้แจง|คะแนนเต็ม|ภาคเรียน|ปีการศึกษา|หน้า(?:ที่)?\s*\d|เฉลย\s*[:：]|table of contents|chapter\s*\d|page\s*\d)/i;
const meta =
  /(?:ม\.\s*[1-6๑-๖]|มัธยมศึกษาปีที่\s*[1-6๑-๖]|\bgrade\s*[1-9]|https?:|www\.|@|\d{8,}|_{3}|\uFFFD|[\uE000-\uF8FF])/i;
export function isContent(line: string) {
  return (
    !heading.test(line) &&
    !meta.test(line) &&
    !/^(?:เรื่อง|หัวข้อ|บทเรียน|สรุป|แบบฝึกหัด|แบบทดสอบ|ข้อสอบ|แนวข้อสอบ|แบบฝึกทักษะ)(?:\s|[:：]|$)/.test(
      line,
    ) &&
    ((line.length >= 14 && /[ก-ฮa-z]/i.test(line)) ||
      /(?:\d|[a-z])\s*[+−=×÷^*/<>-]\s*[\da-z(]/i.test(line))
  );
}
const text = (v: unknown, max: number): v is string =>
  typeof v === "string" && !!v.trim() && v.length <= max && !/[\r\n]/.test(v);
function valid(q: Practice) {
  if (
    !q ||
    !text(q.prompt, 360) ||
    !Array.isArray(q.options) ||
    !Number.isInteger(q.correct) ||
    q.correct < 0 ||
    q.correct >= q.options.length ||
    !Number.isSafeInteger(q.page) ||
    q.page < 1 ||
    !Number.isSafeInteger(q.file) ||
    q.file < 1
  )
    return false;
  // Saved fill-in quizzes keep their original format and answer positions.
  if (q.explain === undefined)
    return (
      q.prompt.includes("_____") &&
      q.options.length >= 2 &&
      q.options.length <= 4 &&
      q.options.every((o) => text(o, 50)) &&
      new Set(q.options).size === q.options.length
    );
  return (
    text(q.explain, 420) &&
    q.prompt.length >= 8 &&
    !/_{2}|สรุปก่อนสอบ|ชื่อ(?:ชีท|ไฟล์|เอกสาร)|หัวข้อ(?:ใด|เรื่อง)|เลขหน้า/.test(
      q.prompt,
    ) &&
    q.options.length === 4 &&
    q.options.every((o) => text(o, 170) && !heading.test(o)) &&
    new Set(q.options.map(key)).size === 4
  );
}
export function practiceSet(value: unknown): Practice[] | null {
  if (!value) return [];
  if (typeof value !== "string" || value.length > 110000) return null;
  try {
    const items = JSON.parse(value);
    return Array.isArray(items) &&
      items.length <= maxPractice &&
      items.every(valid)
      ? items
      : null;
  } catch {
    return null;
  }
}

// Each generated question must point to a real excerpt. Never let the model
// choose page numbers, file identifiers, or the position of the answer.
export function collectPractice(rows: Passage[], items: unknown[]) {
  const result: Practice[] = [],
    seen = new Set<string>();
  const positions = Array.from({ length: target }, (_, i) => i % 4);
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  for (const item of items) {
    if (!Array.isArray(item) || item.length !== 7) continue;
    const [index, prompt, answer, b, c, d, explain] = item;
    const source = rows[index];
    if (
      !Number.isInteger(index) ||
      !source ||
      !isContent(source.line) ||
      ![prompt, answer, b, c, d, explain].every(
        (v) => typeof v === "string" && v.trim(),
      )
    )
      continue;
    const options = [b, c, d].map((v) => v.trim());
    const correct = positions[result.length];
    options.splice(correct, 0, answer.trim());
    const q = {
      prompt: prompt.trim(),
      correct,
      options,
      explain: explain.trim(),
      page: source.page,
      file: source.file,
    };
    if (!valid(q) || seen.has(key(prompt))) continue;
    seen.add(key(prompt));
    result.push(q);
    if (result.length === target) break;
  }
  return result;
}

// Offline fallback for explicit definitions and simple linear equations only.
// Never invent a fact from an arbitrary noun or a cover page.
export function makePractice(rows: Passage[]): Practice[] {
  const items: unknown[][] = [];
  const facts: { id: number; term: string; meaning: string }[] = [];
  const equations: { id: number; a: number; b: number }[] = [];
  rows.forEach(({ line }, id) => {
    if (!isContent(line)) return;
    const m = line.match(
      /^([ก-ฮเ-ไa-z][^:：?!]{0,36}?)\s*(?:หมายถึง|คือ|\s+(?:means|is|are)\s+)\s*(.{6,145})$/i,
    );
    if (
      m &&
      !facts.some(
        (f) => key(f.term) === key(m[1]) || key(f.meaning) === key(m[2]),
      )
    )
      facts.push({ id, term: m[1].trim(), meaning: m[2].trim() });
    const eq = line
      .replace(/\s/g, "")
      .replace(/−/g, "-")
      .match(/^(?:จงแก้สมการ|แก้สมการ)?(\d{0,2})x([+-]\d{1,3})?=-?\d+$/i);
    if (eq && eq[1] !== "0")
      equations.push({ id, a: Number(eq[1] || 1), b: Number(eq[2] || 0) });
  });
  for (let i = 0; equations.length && i < target; i++) {
    const { id, a, b } = equations[i % equations.length];
    const x = [3, 7, -2, 9, 1, -5, 4, 12, -1, 6, 11, -4][i],
      rhs = a * x + b;
    const expr =
      (a === 1 ? "" : a) + "x" + (b > 0 ? " + " + b : b < 0 ? " − " + -b : "");
    items.push([
      id,
      "ถ้า " + expr + " = " + rhs + " แล้ว x มีค่าเท่าใด",
      ...[x, x + 1, x - 2, -x === x - 2 ? x + 3 : -x].map(String),
      "ลบ (" +
        b +
        ") ทั้งสองข้าง แล้วหารด้วย " +
        a +
        " จะได้ x = (" +
        rhs +
        " − (" +
        b +
        ")) ÷ " +
        a +
        " = " +
        x,
    ]);
  }
  if (facts.length >= 4) {
    for (const reverse of [false, true])
      for (let i = 0; i < facts.length && items.length < target; i++) {
        const f = facts[i],
          choices = Array.from(
            { length: 4 },
            (_, j) => facts[(i + j) % facts.length],
          );
        items.push([
          f.id,
          reverse
            ? "ข้อใดอธิบาย " + f.term + " ได้ถูกต้อง"
            : "คำใดตรงกับความหมายต่อไปนี้ «" + f.meaning + "»",
          ...choices.map((v) => (reverse ? v.meaning : v.term)),
          rows[f.id].line,
        ]);
      }
    for (let i = 0; i < facts.length && items.length < target; i++) {
      const [a, b, c, d] = Array.from(
        { length: 4 },
        (_, j) => facts[(i + j) % facts.length],
      );
      if (
        a.id === b.id ||
        rows[a.id].page !== rows[b.id].page ||
        rows[a.id].file !== rows[b.id].file
      )
        continue;
      items.push([
        a.id,
        "«" + a.meaning + "» และ «" + b.meaning + "» ตรงกับคำคู่ใดตามลำดับ",
        ...[
          a.term + " / " + b.term,
          b.term + " / " + a.term,
          a.term + " / " + c.term,
          d.term + " / " + b.term,
        ],
        rows[a.id].line + " · " + rows[b.id].line,
      ]);
    }
  }
  const set = collectPractice(rows, items);
  return set.length >= minimum ? set : [];
}
