"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flag,
  Download,
  Waves,
} from "lucide-react";
import { themes } from "./seasons";
import { Data } from "./model";
import { api, login } from "./client";
import { LakeScene, Lotus } from "./lake";

export const eventTitles: Record<string, string> = {
  loykrathong: "ลอยกระทงที่ทะเลสาบสัมมากร",
  children: "โปสการ์ดถึงตัวเองในอนาคต",
  valentine: "ส่งคำขอบคุณให้เพื่อน",
  songkran: "ส่งพรรับปีใหม่ไทย",
  newyear: "เขียนเป้าหมายปีใหม่",
  lunar: "อั่งเปาคำอวยพร",
  halloween: "การ์ดชวนเพื่อนคืนปล่อยผี",
  christmas: "เขียนการ์ดคริสต์มาส",
  science: "โปสเตอร์ไอเดียสิ่งประดิษฐ์",
};
const cards: Record<string, string[]> = {
  children: ["#1267bc", "โตขึ้นฉันอยากเป็น…", "☀"],
  valentine: ["#932751", "ขอบคุณที่อยู่ข้างกันเสมอ", "♥"],
  songkran: ["#027399", "สวัสดีปีใหม่ไทย ขอให้สดใสทุกวัน", "❉"],
  newyear: ["#39358b", "ปีนี้ฉันจะ…", "✴"],
  lunar: ["#9b2420", "สุขภาพแข็งแรง สมหวังตลอดปี", "福"],
  halloween: ["#572267", "เจอกันคืนฮาโลวีน", "☾"],
  christmas: ["#075642", "สุขสันต์วันคริสต์มาส", "❄"],
  science: ["#125263", "ถ้าฉันประดิษฐ์อะไรก็ได้…", "⚛"],
};
function Card({ name }: { name: string }) {
  const [color, initial, symbol] = cards[name];
  const [text, setText] = useState(initial);
  function save() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe6ad";
    ctx.font = "160px sans-serif";
    ctx.fillText(symbol, 540, 265);
    ctx.font = "bold 74px Anuphan,sans-serif";
    ctx.fillText(themes[name], 540, 420, 920);
    ctx.font = "50px Anuphan,sans-serif";
    ctx.fillStyle = "#fff";
    text
      .split("\n")
      .forEach((line, i) => ctx.fillText(line, 540, 560 + i * 84, 900));
    ctx.font = "bold 32px sans-serif";
    ctx.fillText("S C N T U N", 540, 990);
    const a = document.createElement("a");
    a.href = canvas.toDataURL();
    a.download = "scntun-" + name + ".png";
    a.click();
  }
  return (
    <div className="workshop">
      <div className="souvenir" style={{ background: color }}>
        <span>{symbol}</span>
        <h2>{themes[name]}</h2>
        <p>{text}</p>
        <b>SCNTUN</b>
      </div>
      <div className="panel">
        <h2>{eventTitles[name]}</h2>
        <p>เขียนได้ 4 บรรทัด แล้วบันทึกเป็นรูปเก็บไว้หรือส่งให้เพื่อน</p>
        <textarea
          aria-label="ข้อความบนการ์ด"
          maxLength={96}
          rows={4}
          value={text}
          onChange={(e) =>
            setText(e.target.value.split("\n").slice(0, 4).join("\n"))
          }
        />
        <button className="btn" disabled={!text.trim()} onClick={save}>
          <Download size={17} />
          บันทึกการ์ด
        </button>
      </div>
    </div>
  );
}
const options = [
  ["ลายใบตอง", "กลีบบัว", "กลีบหยัก", "กลีบหัวใจ"],
  ["ดอกไม้", "บัวชมพู", "มะลิ", "ดาวเรือง"],
  ["แสงเทียน", "ทอง", "ชมพู", "สามดวง"],
  ["คำอธิษฐาน", "ขอให้เรียนราบรื่น", "ขอให้คนที่รักแข็งแรง", "ขอให้เจอเพื่อนดี ๆ"],
];
function position(r: Data, now: number) {
  const fraction = Math.max(
    0,
    Math.min(1, (now - Date.parse(r.created)) / 180000),
  );
  const seed = parseInt(r.id.slice(0, 5), 16) || 0;
  const wave = now / 18000 + seed;
  return {
    left: 13 + fraction * (59 + (seed % 16)) + Math.sin(wave) * 3 + "%",
    top:
      78 +
      (seed % 3) * 2 -
      fraction * (13 + (seed % 11)) +
      Math.cos(wave) * 2 +
      "%",
    progress: Math.floor(fraction * 100),
  };
}
function Lake({ guest }: { guest: boolean }) {
  const [design, D] = useState([0, 0, 0, 0]),
    [name, N] = useState(""),
    [rows, R] = useState<Data[]>([]),
    [mine, M] = useState<Data | null>(null),
    [selected, S] = useState(""),
    [busy, B] = useState(false),
    [now, tick] = useState(Date.now),
    [page, P] = useState(0),
    [total, C] = useState(0),
    [filter, F] = useState(""),
    [error, E] = useState(false);
  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.krathongDraft || "null");
      if (draft) {
        D(draft.design);
        N(draft.name);
        sessionStorage.removeItem("krathongDraft");
      }
    } catch {}
    if (!guest) void api({ op: "myFloat" }).then((r) => M(r?.mine || null));
    const timer = setInterval(() => tick(Date.now()), 2000);
    return () => clearInterval(timer);
  }, [guest]);
  useEffect(() => {
    let stop = false;
    async function refresh() {
      if (document.hidden) return;
      try {
        const res = await fetch(
          "/api/board?lake=1&page=" +
            page +
            (filter ? "&q=" + encodeURIComponent(filter) : ""),
          { signal: AbortSignal.timeout(8000) },
        );
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!stop) {
          R(data.rows);
          C(data.count);
          E(false);
        }
      } catch {
        if (!stop) E(true);
      }
    }
    const start = setTimeout(refresh, filter ? 240 : 0),
      timer = setInterval(refresh, 18000);
    return () => {
      stop = true;
      clearTimeout(start);
      clearInterval(timer);
    };
  }, [page, filter]);
  const afloat = mine?.status === "approved" ? mine : null;
  const focus =
    [...rows, afloat].find((r) => r && r.id === selected) || afloat || rows[0];
  const visible = [focus, afloat, ...rows]
    .filter(
      (r, i, a): r is Data => !!r && a.findIndex((x) => x?.id === r.id) === i,
    )
    .slice(0, 9);
  const prog = focus ? position(focus, now).progress : 0;
  return (
    <>
      <div className="lake-heading">
        <div>
          <small className="eyebrow">Sammakorn Lake</small>
          <h2>คืนลอยกระทงที่สัมมากร</h2>
        </div>
        {afloat && (
          <button className="btn" onClick={() => S(afloat.id)}>
            <Waves size={18} />
            ตามหากระทงของฉัน
          </button>
        )}
      </div>
      <div className="lake">
        <LakeScene />
        {visible.map((r) => {
          const pos = position(r, now);
          return (
            <button
              key={r.id}
              onClick={() => S(r.id)}
              className={"floating-lotus " + (focus === r ? "chosen" : "")}
              aria-label={r.body}
              style={{ left: pos.left, top: pos.top }}
            >
              <Lotus design={r.design} />
              {focus === r && <span>{r.body}</span>}
            </button>
          );
        })}
        {!mine && (
          <div className="floating-lotus chosen preview">
            <Lotus design={design} />
            <span>ตัวอย่าง</span>
          </div>
        )}
      </div>
      <div className="track">
        {focus ? (
          <>
            <strong>
              {focus.body} {focus.id === mine?.id ? "· ของฉัน" : ""}
            </strong>{" "}
            · {options[3][focus.design[3] + 1]}
            <progress value={prog} max={100} />
            {prog < 30
              ? "ท่าเรือฝั่งโรงเรียน"
              : prog < 75
                ? "กลางทะเลสาบ"
                : prog < 100
                  ? "ใกล้ฝั่งตรงข้าม"
                  : "ถึงอีกฝั่งแล้ว"}{" "}
            · {prog}%
          </>
        ) : (
          <span>กระทงจะลอยจากฝั่งโรงเรียนไปอีกฝั่งใน 3 นาทีตามเวลาจำลอง</span>
        )}
      </div>
      <div className="workshop">
        {mine ? (
          <div className="panel">
            <h3>กระทงของฉัน</h3>
            <div className="craft">
              <Lotus design={mine.design} />
            </div>
            <p>
              {mine.body} ·{" "}
              {mine.status === "approved"
                ? options[3][mine.design[3] + 1]
                : "อยู่ระหว่างการตรวจสอบหรือถูกซ่อน"}
            </p>
            <button
              className="danger"
              onClick={async () => {
                if (
                  confirm("นำกระทงของคุณออกจากทะเลสาบ?") &&
                  (await api({ op: "closePost", id: mine.id }))
                ) {
                  R(rows.filter((r) => r.id !== mine.id));
                  M(null);
                  S("");
                  C(Math.max(0, total - 1));
                }
              }}
            >
              นำกระทงออก
            </button>
          </div>
        ) : (
          <form
            className="panel"
            onSubmit={async (e) => {
              e.preventDefault();
              if (guest) {
                sessionStorage.krathongDraft = JSON.stringify({ name, design });
                return login();
              }
              B(true);
              const result = await api({
                op: "float",
                d: { body: name.trim(), design },
              });
              B(false);
              if (result?.mine) {
                M(result.mine);
                S(result.mine.id);
                R([result.mine, ...rows]);
                C(total + 1);
                P(0);
                F("");
                tick(Date.now());
                document
                  .querySelector(".lake-heading")
                  ?.scrollIntoView({ block: "start" });
              }
            }}
          >
            <h3>ทำกระทงของฉัน</h3>
            <div className="craft">
              <Lotus design={design} />
            </div>
            {options.map(([label, ...choices], i) => (
              <fieldset key={label}>
                <legend>{label}</legend>
                <div className="tabs">
                  {choices.map((v, j) => (
                    <button
                      type="button"
                      aria-pressed={design[i] === j}
                      key={v}
                      className={design[i] === j ? "active" : ""}
                      onClick={() =>
                        D(
                          (i === 0 ? design.slice(0, 4) : design).map((x, k) =>
                            k === i ? j : x,
                          ),
                        )
                      }
                    >
                      {v}
                    </button>
                  ))}
                </div>
                {i === 0 && (
                  <>
                    <small>แตะกลีบด้านหน้าเพื่อแกะลายทีละกลีบ</small>
                    <div className="carve">
                      {Array.from({ length: 7 }, (_, index) => {
                        const pieces =
                          design.length === 11
                            ? design.slice(4)
                            : Array(7).fill(design[0]);
                        const cut = pieces[index];
                        return (
                          <button
                            key={index}
                            type="button"
                            aria-label={
                              "กลีบที่ " + (index + 1) + " " + choices[cut]
                            }
                            onClick={() => {
                              pieces[index] = (cut + 1) % 3;
                              D([...design.slice(0, 4), ...pieces]);
                            }}
                          >
                            <span className={"cut" + cut} />
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </fieldset>
            ))}
            <label>
              ลงชื่อเล่น
              <input
                required={!guest}
                placeholder="ใช้ชื่อเล่นเท่านั้น"
                maxLength={16}
                value={name}
                onChange={(e) => N(e.target.value)}
              />
            </label>
            <small>
              ชื่อเล่นและคำอธิษฐานแสดงต่อสาธารณะ 60 วัน ลบเองได้ทุกเมื่อ
              หนึ่งบัญชีลอยได้ครั้งละหนึ่งใบ
            </small>
            <button className="btn" disabled={busy}>
              {guest
                ? "เข้าสู่ระบบเพื่อปล่อยกระทง"
                : busy
                  ? "กำลังปล่อย…"
                  : "ปล่อยกระทง"}
              <ArrowRight size={16} />
            </button>
          </form>
        )}
        <section className="panel">
          <h3>ใครลอยแล้วบ้าง · {total}</h3>
          <input
            type="search"
            aria-label="ค้นหาชื่อเล่น"
            placeholder="ค้นหาชื่อเล่น"
            value={filter}
            maxLength={16}
            onChange={(e) => {
              F(e.target.value);
              P(0);
            }}
          />
          {error && <p>โหลดรายชื่อไม่ได้ กำลังลองใหม่</p>}
          {!rows.length && !error && (
            <p>{filter ? "ไม่พบชื่อนี้" : "ยังไม่มีกระทงในทะเลสาบ"}</p>
          )}
          <div className="float-list">
            {rows.map((r) => (
              <div className="between" key={r.id}>
                <button
                  onClick={() => {
                    S(r.id);
                    document.querySelector(".lake-heading")?.scrollIntoView();
                  }}
                >
                  <Lotus design={r.design} />
                  {r.body}
                </button>
                {r.id !== mine?.id && (
                  <button
                    aria-label={"รายงาน " + r.body}
                    onClick={async () => {
                      if (
                        confirm("แจ้งผู้ดูแลตรวจสอบชื่อนี้?") &&
                        (await api({ op: "report", id: r.id }))
                      ) {
                        R(rows.filter((x) => x.id !== r.id));
                        C(total - 1);
                      }
                    }}
                  >
                    <Flag size={15} />
                  </button>
                )}
              </div>
            ))}
          </div>
          {(page > 0 || total > 24) && (
            <div className="tabs">
              <button disabled={!page} onClick={() => P(page - 1)}>
                <ChevronLeft />
                ก่อนหน้า
              </button>
              <button
                disabled={(page + 1) * 24 >= total}
                onClick={() => P(page + 1)}
              >
                ถัดไป
                <ChevronRight />
              </button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
export function Festival({ theme, role }: { theme: string; role: string }) {
  const [selected, S] = useState("");
  useEffect(() => {
    const id = location.hash.slice(1);
    if (Object.hasOwn(eventTitles, id)) S(id);
  }, []);
  const active = selected || (eventTitles[theme] ? theme : "loykrathong");
  return (
    <div className="events-page">
      <div className="tabs">
        {Object.keys(eventTitles).map((key) => (
          <button
            className={active === key ? "active" : ""}
            key={key}
            onClick={() => S(key)}
          >
            {themes[key]}
          </button>
        ))}
      </div>
      {active === "loykrathong" ? (
        <Lake guest={role === "guest"} />
      ) : (
        <Card key={active} name={active} />
      )}
    </div>
  );
}
