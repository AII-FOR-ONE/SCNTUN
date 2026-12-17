"use client";
import { useState, useRef, useEffect } from "react";
import { ArrowLeft, ArrowRight, X, ZoomIn, ZoomOut } from "lucide-react";
import Cover, { palette } from "./portfolio-art";

const headings = ["หน้าปก", "จุดเริ่มต้น", "ขั้นตอนการทำงาน", "ผลลัพธ์", "สิ่งที่ได้เรียนรู้"];
export function PdfPage({ url, page = 1, thumbnail = false, onCount }) {
  const canvas = useRef(null);
  const [retry, again] = useState(0);
  const [doc, loaded] = useState(null);
  const [state, set] = useState("loading");
  useEffect(() => {
    let job,
      done = false,
      observer;
    async function load() {
      try {
        const path = "/pdf.min.mjs";
        const pdf = await import(/* webpackIgnore: true */ path);
        if (done) return;
        pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        job = pdf.getDocument({
          url,
          isEvalSupported: false,
          disableAutoFetch: true,
          disableStream: true,
        });
        const file = await job.promise;
        if (done) return;
        onCount?.(file.numPages);
        loaded(file);
      } catch {
        if (!done) set("error");
      }
    }
    if (thumbnail && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            observer.disconnect();
            load();
          }
        },
        { rootMargin: "200px" },
      );
      observer.observe(canvas.current);
    } else load();
    return () => {
      done = true;
      observer?.disconnect();
      job?.destroy().catch(() => {});
    };
  }, [url, thumbnail, onCount, retry]);
  useEffect(() => {
    if (!doc) return;
    let cancelled = false,
      task;
    set("loading");
    async function render() {
      try {
        const leaf = await doc.getPage(page);
        if (cancelled) return;
        const { width, height } = leaf.getViewport({ scale: 1 });
        const viewport = leaf.getViewport({
          scale: (thumbnail ? 560 : 2200) / Math.max(width, height),
        });
        const target = canvas.current;
        target.width = Math.ceil(viewport.width);
        target.height = Math.ceil(viewport.height);
        task = leaf.render({
          canvas: target,
          canvasContext: target.getContext("2d"),
          viewport,
        });
        await task.promise;
        leaf.cleanup();
        if (!cancelled) set("ready");
      } catch {
        if (!cancelled) set("error");
      }
    }
    render();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, page, thumbnail]);
  return (
    <span className={"pf-pdf " + (thumbnail ? "pf-thumb" : "")}>
      <canvas
        ref={canvas}
        aria-label={thumbnail ? "ปกพอร์ตจากหน้าแรกของ PDF" : "พอร์ตหน้า " + page}
        style={{
          visibility: state === "ready" ? "visible" : "hidden",
          position: state === "ready" ? "static" : "absolute",
        }}
      />
      {state === "loading" ? (
        "กำลังเปิดพอร์ต…"
      ) : state === "error" ? (
        thumbnail ? (
          "เปิดปกไม่ได้"
        ) : (
          <button
            onClick={() => {
              loaded(null);
              set("loading");
              again((n) => n + 1);
            }}
          >
            เปิดไฟล์ไม่ได้ · ลองอีกครั้ง
          </button>
        )
      ) : null}
    </span>
  );
}
function SamplePage({ book: b, page }) {
  if (page === 1) return <Cover book={b} />;
  const [ink, light] = palette(b.art);
  return (
    <article className="pf-page" style={{ "--print": ink, "--tint": light }}>
      <div className="pf-running">
        <b>PORTFOLIO / {b.no}</b>
        <span>{b.subject}</span>
      </div>
      <h3>{headings[page - 1]}</h3>
      {page === 2 && (
        <>
          <h4>{b.project}</h4>
          <p>{b.why}</p>
          <div className="pf-note">
            <b>บทบาทของฉัน</b>
            <p>{b.role}</p>
          </div>
        </>
      )}
      {page === 3 && (
        <>
          <h4>{b.project}</h4>
          <ol>
            {b.steps.map((step, i) => (
              <li key={step}>
                <b>0{i + 1}</b>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      {page === 4 && (
        <>
          <h4>{b.metric}</h4>
          <div className="pf-chart">
            {b.values.map(([label, value], i) => (
              <div key={label}>
                <div>
                  <span>{label}</span>
                  <b>
                    {value} {b.unit}
                  </b>
                </div>
                <div className="pf-bar">
                  <span
                    style={{
                      width:
                        (value * 100) / Math.max(...b.values.map((x) => x[1])) +
                        "%",
                      opacity: i ? 1 : 0.55,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p>{b.result}</p>
        </>
      )}
      {page === 5 && (
        <>
          <h4>{b.name}</h4>
          <p>{b.lesson}</p>
          <div className="pf-note">
            <b>สิ่งที่อยากทำต่อ</b>
            <p>{b.next}</p>
          </div>
        </>
      )}
      <div className="pf-running">
        <span>ตัวอย่างสมมติ · SCNTUN</span>
        <b>0{page}</b>
      </div>
    </article>
  );
}
export default function Reader({ book, close }) {
  const dialog = useRef(null),
    scroller = useRef(null),
    touch = useRef(null);
  const [page, turn] = useState(1),
    [total, setTotal] = useState(book.url ? 1 : headings.length),
    [zoom, scale] = useState(1);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  function go(p) {
    turn(Math.max(1, Math.min(total, p)));
    scroller.current?.scrollTo(0, 0);
  }
  return (
    <dialog
      className="pf-reader"
      ref={dialog}
      aria-labelledby="pf-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
      onKeyDown={(e) => {
        if (e.target.tagName === "SELECT") return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          go(page + (e.key === "ArrowRight" ? 1 : -1));
        }
      }}
    >
      <div className="pf-frame">
        <div className="pf-top">
          <div>
            <small>
              {book.url ? "พอร์ตนักเรียน NTUN" : "พอร์ตตัวอย่าง · ข้อมูลสมมติ"}
            </small>
            <h2 id="pf-title">{book.name}</h2>
          </div>
          <button type="button" aria-label="ปิดพอร์ต" onClick={close}>
            <X />
          </button>
        </div>
        <div
          className="pf-scroller"
          style={{ touchAction: zoom === 1 ? "pan-y pinch-zoom" : "auto" }}
          ref={scroller}
          onTouchCancel={() => {
            touch.current = null;
          }}
          onTouchStart={(e) => {
            const t = e.touches[0];
            touch.current =
              e.touches.length === 1 && zoom === 1
                ? [t.clientX, t.clientY]
                : null;
          }}
          onTouchEnd={(e) => {
            const t = e.changedTouches[0],
              start = touch.current;
            touch.current = null;
            if (!start || !t) return;
            const dx = t.clientX - start[0];
            if (
              Math.abs(dx) > 60 &&
              Math.abs(dx) > 2 * Math.abs(t.clientY - start[1])
            )
              go(page + (dx < 0 ? 1 : -1));
          }}
        >
          <div className="pf-sheet" style={{ "--zoom": zoom }}>
            {book.url ? (
              <PdfPage page={page} url={book.url} onCount={setTotal} />
            ) : (
              <SamplePage book={book} page={page} />
            )}
          </div>
        </div>
        <div className="pf-nav">
          <button
            aria-label="หน้าก่อนหน้า"
            disabled={page === 1}
            onClick={() => go(page - 1)}
          >
            <ArrowLeft size={19} />
          </button>
          <label>
            <span aria-live="polite">
              {page} / {total}
            </span>
            <select
              aria-label="ไปที่หน้า"
              value={page}
              onChange={(e) => go(+e.target.value)}
            >
              {Array.from({ length: total }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1} {book.url ? "" : headings[i]}
                </option>
              ))}
            </select>
          </label>
          <button
            aria-label="หน้าถัดไป"
            disabled={page === total}
            onClick={() => go(page + 1)}
          >
            <ArrowRight size={19} />
          </button>
          <span className="pf-divider" aria-hidden="true" />
          <button
            aria-label="ย่อ"
            disabled={zoom <= 1}
            onClick={() => scale(zoom - 0.5)}
          >
            <ZoomOut size={19} />
          </button>
          <button
            aria-label="ขยาย"
            disabled={zoom >= 2.5}
            onClick={() => scale(zoom + 0.5)}
          >
            <ZoomIn size={19} />
          </button>
        </div>
      </div>
    </dialog>
  );
}
