"use client";
import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GraduationCap,
  ZoomIn,
  ZoomOut,
  X,
} from "lucide-react";
import type {
  PDFDocumentProxy,
  PDFDocumentLoadingTask,
  RenderTask,
} from "pdfjs-dist";
import { Row } from "./model";
export function Reader({
  sheet,
  questions,
  close,
  children,
}: {
  sheet: Row;
  questions: number;
  close: () => void;
  children?: React.ReactNode;
}) {
  const portfolio = sheet.kind === "portfolio";
  const files = [sheet.data.url, ...(sheet.data.more || "").split("\n")]
    .map((s) => s.trim())
    .filter(Boolean);
  const bookmark = "scntun:reader:" + sheet.id;
  const [saved] = useState(() => {
    try {
      const item = JSON.parse(localStorage.getItem(bookmark) || "null");
      const index = files.indexOf(item?.url);
      if (index >= 0 && Number.isInteger(item.page) && item.page > 0)
        return { index, page: item.page as number };
    } catch {
      /* Reading remains available without storage. */
    }
    return { index: 0, page: 1 };
  });
  const [index, change] = useState(saved.index),
    [page, go] = useState(saved.page),
    [doc, load] = useState<PDFDocumentProxy>(),
    [error, fail] = useState(false),
    [ready, done] = useState(false),
    [zoom, Z] = useState(1),
    [testing, start] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null),
    section = useRef<HTMLElement>(null);
  const url = files[index];
  const touch = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    let cancelled = false,
      task: PDFDocumentLoadingTask | undefined;
    load(undefined);
    fail(false);
    done(false);
    async function read() {
      try {
        const source = "/pdf.min.mjs";
        const pdf = await import(/* webpackIgnore: true */ source);
        if (cancelled) return;
        pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        task = pdf.getDocument({
          url,
          isEvalSupported: false,
          disableAutoFetch: true,
          disableStream: true,
        });
        const file = await task!.promise;
        if (!cancelled) {
          go((current) => Math.min(current, file.numPages));
          load(file);
        }
      } catch {
        if (!cancelled) fail(true);
      }
    }
    read();
    return () => {
      cancelled = true;
      task?.destroy().catch(() => {});
    };
  }, [url, index]);
  useEffect(() => {
    let cancelled = false,
      task: RenderTask | undefined;
    done(false);
    async function draw() {
      if (!doc || !canvas.current) return;
      try {
        const pdfPage = await doc.getPage(page);
        if (cancelled) return;
        const c = canvas.current!,
          base = pdfPage.getViewport({ scale: 1 });
        const viewport = pdfPage.getViewport({
          scale: Math.min(1800 / base.width, 2400 / base.height),
        });
        c.width = viewport.width;
        c.height = viewport.height;
        task = pdfPage.render({ canvas: c, viewport });
        await task.promise;
        if (!cancelled) {
          done(true);
          try {
            localStorage.setItem(bookmark, JSON.stringify({ url, page }));
          } catch {
            /* Private browsing or full storage. */
          }
        }
      } catch {
        if (!cancelled) fail(true);
      }
    }
    draw();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [page, doc, testing]);
  useEffect(() => {
    section.current?.querySelector(".paper")?.scrollTo(0, 0);
    section.current?.scrollIntoView({ block: "start" });
  }, [index, page, testing]);
  const last = page === doc?.numPages || error;
  function shift(n: number) {
    load(undefined);
    done(false);
    fail(false);
    go(1);
    change(index + n);
    Z(1);
  }
  return (
    <section ref={section} className={"reader panel" + (portfolio ? " pf-document" : "")}>
      <div className="between">
        <div>
          <small>
            {portfolio ? "พอร์ต" : `เอกสาร ${index + 1} / ${files.length}`}
          </small>
          <h3>{sheet.data.title}</h3>
        </div>
        <button className="icon-action" aria-label="ปิดเอกสาร" onClick={close}>
          <X />
        </button>
      </div>
      {testing ? (
        <>
          <button className="more" onClick={() => start(false)}>
            กลับไปทบทวนชีท
          </button>
          {children}
        </>
      ) : (
        <>
          <div className="between reader-controls">
            <a href={url} target="_blank" rel="noreferrer">
              เปิดไฟล์ PDF <ExternalLink size={15} />
            </a>
            <div>
              <button
                aria-label="ย่อ"
                disabled={zoom <= 1}
                onClick={() => Z(zoom - 0.5)}
              >
                <ZoomOut />
              </button>
              <button
                aria-label="ขยาย"
                disabled={zoom >= 3}
                onClick={() => Z(zoom + 0.5)}
              >
                <ZoomIn />
              </button>
            </div>
          </div>
          <div
            className="paper"
            aria-busy={!ready && !error}
            style={{ touchAction: portfolio && zoom === 1 ? "pan-y pinch-zoom" : "auto" }}
            onTouchStart={(e) => {
              const t = e.touches[0];
              touch.current = portfolio && ready && zoom === 1 && e.touches.length === 1
                ? { x: t.clientX, y: t.clientY } : null;
            }}
            onTouchCancel={() => { touch.current = null; }}
            onTouchEnd={(e) => {
              const start = touch.current, t = e.changedTouches[0];
              touch.current = null;
              if (!start || !t || !doc) return;
              const dx = t.clientX - start.x;
              if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(t.clientY - start.y))
                go(Math.max(1, Math.min(doc.numPages, page + (dx < 0 ? 1 : -1))));
            }}
          >
            {error ? (
              <p>แสดงเอกสารในหน้านี้ไม่ได้ โปรดเปิดไฟล์ PDF ด้านบน</p>
            ) : (
              <>
                {!ready && <p role="status">กำลังเปิดเอกสาร…</p>}
                <canvas
                  ref={canvas}
                  aria-label={"หน้า " + page}
                  style={{
                    width: zoom * 100 + "%",
                    visibility: ready ? "visible" : "hidden",
                  }}
                />
              </>
            )}
          </div>
          <div className="between reader-controls">
            <button
              disabled={index === 0 && page === 1}
              onClick={() => (page > 1 ? go(page - 1) : shift(-1))}
            >
              <ChevronLeft />
              {page === 1 && !portfolio ? "ไฟล์ก่อนหน้า" : "ก่อนหน้า"}
            </button>
            {doc && (
              <b>
                หน้า {page} / {doc.numPages}
              </b>
            )}
            {!last ? (
              <button disabled={!ready} onClick={() => go(page + 1)}>
                ถัดไป
                <ChevronRight />
              </button>
            ) : index < files.length - 1 ? (
              <button disabled={!ready && !error} onClick={() => shift(1)}>
                ไฟล์ถัดไป
                <ChevronRight />
              </button>
            ) : (
              <button onClick={close}>{portfolio ? "ปิดพอร์ต" : "ปิดชีท"}</button>
            )}
          </div>
          {(ready || error) &&
            last &&
            index === files.length - 1 &&
            questions > 0 && (
              <button className="btn start-quiz" onClick={() => start(true)}>
                <GraduationCap />
                อ่านจบแล้ว ลองทำแบบทดสอบ {questions} ข้อ
              </button>
            )}
        </>
      )}
    </section>
  );
}
