import type { PDFDocumentLoadingTask } from "pdfjs-dist";
import {
  makePractice,
  isContent,
  minimum,
  maxPractice,
  practiceSet,
  type Passage,
  type Practice,
} from "./sheet-quiz";

export function sheetDetails(
  name: string,
  summary: string,
  subjects: string[],
) {
  const title =
    name
      .replace(/\.pdf$/i, "")
      .replace(/_+/g, " ")
      .trim() || "ชีทเรียน";
  const sample = title + " " + summary.slice(0, 380);
  const grade = sample.match(
    /(?:ม\.\s*|(?:^|\s)ม\s*|มัธยมศึกษาปีที่\s*|\bgrade\s*)([1-6๑-๖])(?![\d๐-๙])/i,
  )?.[1];
  const names = [
    ...subjects,
    "คณิตศาสตร์",
    "พระพุทธศาสนา",
    "สุขศึกษา",
    "ฟิสิกส์",
    "เคมี",
    "ชีววิทยา",
    "ภาษาอังกฤษ",
    "ภาษาไทย",
    "สังคมศึกษา",
    "ประวัติศาสตร์",
    "วิทยาศาสตร์",
    "คอมพิวเตอร์",
  ]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  const subject =
    names.find((s) => title.toLowerCase().includes(s.toLowerCase())) ||
    names.find((s) => sample.toLowerCase().includes(s.toLowerCase())) ||
    (/คณิต|\bmath/i.test(sample)
      ? "คณิตศาสตร์"
      : /อังกฤษ|\benglish/i.test(sample)
        ? "ภาษาอังกฤษ"
        : "ทั่วไป");
  return {
    title,
    subject,
    grade: grade
      ? "ม." + grade.replace(/[๑-๖]/g, (c) => String(c.charCodeAt(0) - 3664))
      : "ทุกชั้น",
  };
}
// Spread the input budget across pages, instead of sending the first few
// paragraphs (often a cover or a table of contents) or the entire file.
function sample(rows: Passage[]) {
  const content = Array.from(
    new Map(
      rows.filter((r) => isContent(r.line)).map((r) => [r.line, r]),
    ).values(),
  );
  let n = Math.min(content.length, 100);
  while (n > 0) {
    const chosen = Array.from(
      { length: n },
      (_, i) =>
        content[Math.round((i * (content.length - 1)) / Math.max(1, n - 1))],
    );
    if (chosen.reduce((size, r) => size + r.line.length, 0) <= 6500)
      return chosen;
    n = Math.floor(n * 0.85);
  }
  return [];
}

async function draft(rows: Passage[], subject: string) {
  if (!rows.length) return [];
  try {
    const res = await fetch("/api/practice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows, subject: subject.slice(0, 80) }),
      signal: AbortSignal.timeout(80000),
    });
    if (res.ok) {
      const questions = practiceSet(
        JSON.stringify((await res.json()).questions),
      );
      if (questions && questions.length >= minimum) return questions;
    }
  } catch {
    /* The local generator only covers explicit facts and equations. */
  }
  return makePractice(rows);
}
export async function readSheets(
  files: (File | string)[],
  offset: number,
  hint = "",
) {
  const path = "/pdf.min.mjs";
  const pdf = await import(/* webpackIgnore: true */ path);
  pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const excerpts: { page: number; file: number; line: string }[][] = [];
  let failed = 0;
  for (const [n, source] of files.entries()) {
    let job: PDFDocumentLoadingTask | undefined;
    const rows: (typeof excerpts)[number] = [];
    try {
      job = pdf.getDocument({
        ...(typeof source === "string"
          ? { url: source, disableAutoFetch: true, disableStream: true }
          : { data: new Uint8Array(await source.arrayBuffer()) }),
        isEvalSupported: false,
      });
      const doc = await job!.promise;
      for (let page = 1; page <= Math.min(doc.numPages, 60); page++) {
        const leaf = await doc.getPage(page);
        const text = await leaf.getTextContent();
        let line = "";
        function flush() {
          for (const s of line.split(/(?<=[.!?。])\s+/)) {
            const value = s
              .trim()
              .replace(/\s+/g, " ")
              .replace(/^(?:[•●▪]|-\s|\d+[.)](?!\d))\s*/, "");
            if (value.length >= 4) {
              for (const part of value.match(/.{1,600}(?:\s|$)|.{1,600}/gu) ||
                [])
                rows.push({ line: part.trim(), file: offset + n + 1, page });
            }
          }
          line = "";
        }
        for (const item of text.items) {
          if (!("str" in item)) continue;
          line += item.str;
          if (item.hasEOL) flush();
        }
        flush();
        leaf.cleanup();
      }
    } catch {
      failed++;
    } finally {
      await job?.destroy().catch(() => {});
    }
    excerpts.push(rows);
  }
  const all = excerpts.flat();
  const sets: Practice[][] = [];
  for (const [index, rows] of excerpts.entries()) {
    const source = files[index];
    const info = sheetDetails(
      typeof source === "string" ? "" : source.name,
      rows
        .slice(0, 6)
        .map((r) => r.line)
        .join(" "),
      [],
    );
    sets.push(
      await draft(sample(rows), hint.trim() || info.subject + " " + info.grade),
    );
  }
  const questions: Practice[] = [];
  // Interleave files so a long first document doesn't crowd out the rest.
  for (let i = 0; i < Math.max(0, ...sets.map((s) => s.length)); i++)
    for (const set of sets)
      if (
        set[i] &&
        questions.length < maxPractice &&
        !questions.some((q) => q.prompt === set[i].prompt)
      )
        questions.push(set[i]);
  return {
    questions,
    incomplete: sets.length - new Set(questions.map((q) => q.file)).size,
    summary: all
      .slice(0, 6)
      .map((s) => s.line)
      .join(" "),
    failed,
  };
}
