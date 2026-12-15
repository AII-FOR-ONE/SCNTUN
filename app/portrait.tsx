"use client";
import { useState } from "react";
import { UserRound } from "lucide-react";
import { Row } from "./model";

// Detect transparent margins on a small canvas, without rewriting the original image.
function frame(image: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  const w = (canvas.width = 160),
    h = (canvas.height = 200);
  const c = canvas.getContext("2d")!;
  c.drawImage(image, 0, 0, w, h);
  const pixels = c.getImageData(0, 0, w, h).data;
  let left = w,
    right = 0,
    top = h,
    bottom = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (pixels[(y * w + x) * 4 + 3] < 100) continue;
      left = Math.min(x, left);
      right = Math.max(x, right);
      top = Math.min(y, top);
      bottom = Math.max(y, bottom);
    }
  if (bottom <= top || right <= left) return;
  const ratio = image.naturalWidth / image.naturalHeight;
  const height = Math.min(
    3.4,
    (1.16 * h) / (bottom - top),
    (1.02 * w) / (ratio * (right - left)),
  );
  const offset = (0.5 - (left + right) / (2 * w)) * ratio;
  return { height, offset, top: top / h };
}
export function Portrait({
  src,
  name,
  zoom,
}: {
  src: string;
  name: string;
  zoom?: string;
}) {
  const [fit, set] = useState<ReturnType<typeof frame>>();
  const [fallback, retry] = useState(false);
  const scale = Math.min(1.8, Math.max(1, Number(zoom) || 1));
  const height = scale * (fit?.height || 1);
  return (
    <div className="portrait-frame">
      {src ? (
        <img
          src={src}
          key={src}
          loading="lazy"
          decoding="async"
          crossOrigin={fallback ? undefined : "anonymous"}
          onError={() => retry(true)}
          alt={name}
          onLoad={(e) => {
            try {
              set(frame(e.currentTarget));
            } catch {
              set(undefined);
            }
          }}
          style={
            fit
              ? {
                  height: height * 100 + "%",
                  width: "auto",
                  maxWidth: "none",
                  position: "absolute",
                  left: "50%",
                  top: (0.025 - fit.top * height) * 100 + "%",
                  transform:
                    "translateX(calc(-50% + " +
                    fit.offset * height * 100 +
                    "cqh))",
                }
              : { transform: "scale(" + scale + ")" }
          }
        />
      ) : (
        <UserRound />
      )}
    </div>
  );
}
function positionOrder(row: Row) {
  if (Number(row.data.order) > 0) return Number(row.data.order);
  const title = (row.data.position || "").trim();
  return /^(ประธานสี|ประธานคณะสี|ประธานสภา|ประธานนักเรียน|ผู้อำนวยการ)/.test(title)
    ? 1
    : Number.MAX_SAFE_INTEGER;
}
export function DirectoryGrid({
  list,
  house,
}: {
  list: Row[];
  house: boolean;
}) {
  const groups = Array.from(new Set(list.map((r) => (house ? r.data.dep : ""))))
    .map((dep) => {
      const people = list
        .filter((r) => !house || r.data.dep === dep)
        .sort((a, b) => positionOrder(a) - positionOrder(b));
      const rank = Number(
        people[0]?.data.houseOrder ||
          people.find((p) => p.data.houseOrder)?.data.houseOrder ||
          999,
      );
      return { dep, people, rank };
    })
    .sort(
      (a, b) => a.rank - b.rank || String(a.dep).localeCompare(b.dep, "th"),
    );
  return (
    <>
      {groups.map(({ dep, people }) => (
        <section
          className={"portrait-wall " + (house ? "houses" : "")}
          key={dep}
        >
          {house && <h2>{dep}</h2>}
          <div className="people">
            {people.map(({ id, data: d }, idx) => (
              <article key={id} className={"portrait " + (!idx ? "lead" : "")}>
                <Portrait src={d.image} name={d.title} zoom={d.zoom} />
                <h3>{d.title}</h3>
                <b>{d.position}</b>
                <small>
                  {[!house && d.dep, d.room].filter(Boolean).join(" · ")}
                </small>
                {d.body && <p>{d.body}</p>}
              </article>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
