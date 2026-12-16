import type { PDFDocumentLoadingTask } from "pdfjs-dist";
import { makePractice, type Practice } from "./sheet-quiz";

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
  const subject =
    [
      ...subjects,
      "คณิตศาสตร์",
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
      .sort((a, b) => b.length - a.length)
      .find((s) => sample.toLowerCase().includes(s.toLowerCase())) ||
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
export async function readSheets(files: (File | string)[], offset: number) {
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
      for (
        let page = 1;
        page <= Math.min(doc.numPages, 30) && rows.length < 60;
        page++
      ) {
        const leaf = await doc.getPage(page);
        const text = await leaf.getTextContent();
        let line = "";
        function flush() {
          for (const s of line.split(/(?<=[.!?。])\s+/)) {
            const value = s
              .trim()
              .replace(/\s+/g, " ")
              .replace(/^(?:[•●▪-]|\d+[.)])\s*/, "");
            if (value.length >= 10 && value.length <= 230)
              rows.push({ line: value, file: offset + n + 1, page });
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
  // Give each PDF a turn when several are dropped together.
  const sets = excerpts.map((rows) => makePractice(rows));
  const questions: Practice[] = [];
  for (let i = 0; i < 4; i++)
    for (const set of sets) {
      if (
        set[i] &&
        !questions.some((q) => q.prompt === set[i].prompt) &&
        questions.length < 4
      )
        questions.push(set[i]);
    }
  if (!questions.length) questions.push(...makePractice(all));
  return {
    questions,
    summary: all
      .slice(0, 6)
      .map((s) => s.line)
      .join(" "),
    failed,
  };
}
