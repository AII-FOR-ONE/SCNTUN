// The sheet and the short practice set are saved together in content.data.
// Keep only excerpts; the source PDF stays in the school's existing file store.
export type Practice = {
  prompt: string;
  options: string[];
  correct: number;
  page: number;
  file: number;
};
export function practiceSet(value: unknown): Practice[] | null {
  if (!value) return [];
  if (typeof value !== "string" || value.length > 5000) return null;
  try {
    const items = JSON.parse(value);
    const text = (v: unknown, max: number) =>
      typeof v === "string" &&
      v.trim().length > 0 &&
      v.length <= max &&
      !/[\r\n]/.test(v);
    return Array.isArray(items) &&
      items.length <= 5 &&
      items.every(
        (q) =>
          q &&
          text(q.prompt, 240) &&
          q.prompt.includes("_____") &&
          Array.isArray(q.options) &&
          q.options.length >= 2 &&
          q.options.length <= 4 &&
          q.options.every((opt: unknown) => text(opt, 50)) &&
          new Set(q.options).size === q.options.length &&
          Number.isInteger(q.correct) &&
          q.correct >= 0 &&
          q.correct < q.options.length &&
          Number.isInteger(q.page) &&
          q.page > 0 &&
          Number.isInteger(q.file) &&
          q.file > 0,
      )
      ? items
      : null;
  } catch {
    return null;
  }
}

type Passage = { line: string; page: number; file: number };
const skip = new Set(
  "และ จาก สำหรับ เป็น คือ ที่มี เมื่อ เพื่อ ให้ หรือ ของ โดย ทั้ง ได้ ซึ่ง ตาม สามารถ ทำให้ ระหว่าง ต่าง ๆ ใน จะ ด้วย มาก ข้อ หมายถึง ได้แก่ เรียกว่า การ ความ อะไร เช่น ไม่มี ดังนี้ แบบฝึกหัด แบบทดสอบ ให้นักเรียน นักเรียน เฉลย วิชา บทที่ หน้า โรงเรียน the that this into from with have these which their what when where were about your also each they through there some more such between using only used page".split(
    " ",
  ),
);
const key = (s: string) => s.toLowerCase();
export function makePractice(passages: Passage[], limit = 4): Practice[] {
  if (typeof Intl.Segmenter !== "function") return [];
  const words = new Intl.Segmenter("th", { granularity: "word" });
  const candidates: { source: Passage; answer: string; rank: number }[] = [];
  const pool = new Map<string, string>();
  for (const source of passages) {
    const line = source.line;
    if (
      line.length < 12 ||
      line.length > 230 ||
      /https?:|@|\d{7}|_{3}|\uFFFD|[\uE000-\uF8FF]/i.test(line)
    )
      continue;
    const term = line
      .match(
        /^([a-zA-Zก-ฮ][^?!:。]{1,39}?)\s*(?:หมายถึง|คือ|ได้แก่|\s+(?:is|are|means)\s+|[:：])\s*.{6}/i,
      )?.[1]
      ?.trim();
    if (term && !skip.has(key(term)) && term.split(" ").length <= 4) {
      candidates.push({ source, answer: term, rank: 100 });
      pool.set(key(term), term);
    }
    const tokens = Array.from(words.segment(line)).filter(
      (t) =>
        t.isWordLike &&
        t.segment.length >= 3 &&
        t.segment.length <= 36 &&
        /^[a-zA-Zก-๙]+$/.test(t.segment) &&
        !skip.has(key(t.segment)),
    );
    for (const t of tokens) pool.set(key(t.segment), t.segment);
    const best = tokens.sort((a, b) => b.segment.length - a.segment.length)[0];
    if (best)
      candidates.push({
        source,
        answer: best.segment,
        rank: Math.min(18, best.segment.length),
      });
    if (candidates.length >= 160) break;
  }
  const result: Practice[] = [];
  const used = new Set<string>();
  const lines = new Set<string>();
  for (const { source, answer } of candidates.sort((a, b) => b.rank - a.rank)) {
    if (result.length >= limit) break;
    if (used.has(key(answer)) || lines.has(source.line)) continue;
    const options = [...pool.values()]
      .filter(
        (s) =>
          /[ก-๙]/.test(s) === /[ก-๙]/.test(answer) &&
          !key(source.line).includes(key(s)) &&
          !key(s).includes(key(answer)),
      )
      .sort(
        (a, b) =>
          Math.abs(a.length - answer.length) -
          Math.abs(b.length - answer.length),
      )
      .slice(0, 3);
    if (options.length < 1) continue;
    const correct =
      (source.line.length + result.length * 3) % (options.length + 1);
    options.splice(correct, 0, answer);
    const prompt = source.line.replaceAll(answer, "_____");
    if (prompt.length > 240) continue;
    result.push({
      file: source.file,
      page: source.page,
      prompt,
      options,
      correct,
    });
    used.add(key(answer));
    lines.add(source.line);
  }
  return result;
}
