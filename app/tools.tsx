"use client";
import { ArrowUpRight } from "lucide-react";
import { useState, useEffect } from "react";
import { Sources } from "./discover";
import { DirectoryGrid } from "./portrait";
import { Reader } from "./reader";
import { QRCodeSVG } from "qrcode.react";
import {
  MapPin,
  Bookmark,
  X,
  BookOpen,
  ShieldAlert,
  Lightbulb,
  Wrench,
  MessageCircle,
  UserRound,
  FileText,
  Megaphone,
  TentTree,
} from "lucide-react";
import { Row, Data, boards, today } from "./model";
import { api, dateText, login } from "./client";
function Tabs({
  list,
  value,
  set,
}: {
  list: string[];
  value: string;
  set: (s: string) => void;
}) {
  return (
    <div className="tabs">
      {list.map((v) => (
        <button
          key={v}
          className={value === v ? "active" : ""}
          onClick={() => set(v)}
        >
          {v}
        </button>
      ))}
    </div>
  );
}
function Select({
  list,
  value,
  set,
  label,
}: {
  list: string[];
  value: string;
  set: (s: string) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      {label && <option value="">{label}</option>}
      {[...new Set(list.filter(Boolean))].map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}
function download(href: string, name: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
}
export function Browse({
  route,
  rows,
  years,
  subjects = [],
  times,
}: {
  route: string;
  rows: Row[];
  years?: number[];
  subjects?: string[];
  times?: Record<string, number>;
}) {
  const tabs =
    route === "directory"
      ? ["คณะกรรมการสภานักเรียน", "คณะผู้บริหารโรงเรียน", "คณะสีประจำโรงเรียน"]
      : route.includes("portfolio")
        ? ["พอร์ตรุ่นพี่", "ค่ายและการแข่งขัน"]
        : [];
  const [tab, setTab] = useState(tabs[0]),
    [q, query] = useState(""),
    [a, A] = useState(""),
    [b, B] = useState(""),
    [year, Y] = useState(String(years?.[0])),
    [focus, F] = useState(""),
    [only, O] = useState(false),
    [saved, S] = useState<string[]>([]);
  useEffect(() => {
    F(location.hash.slice(1));
    if (location.hash === "#camps" && route.includes("portfolio"))
      setTab("ค่ายและการแข่งขัน");
    try {
      S(JSON.parse(localStorage.saved || "[]"));
    } catch {}
  }, []);
  const i = tabs.indexOf(tab);
  const kind =
    route === "directory"
      ? i === 2
        ? "house"
        : "person"
      : route === "announcements"
        ? "news"
        : route === "calendar"
          ? "event"
          : route === "sheet"
            ? "sheet"
            : i === 1
              ? "camp"
              : "portfolio";
  const all = rows.filter(
    (r) =>
      r.kind === kind &&
      (kind !== "person" || r.data.tag === (i ? "บริหาร" : "สภา")) &&
      (!["house", "person"].includes(kind) || String(r.data.year) === year),
  );
  const [key, label, key2 = "", label2 = ""] =
    kind === "sheet"
      ? ["subject", "ทุกวิชา", "grade", "ทุกชั้น"]
      : kind === "portfolio"
        ? ["track", "ทุกแผนการเรียน", "faculty", "ทุกคณะ"]
        : ["house", "person"].includes(kind)
          ? ["dep", kind === "house" ? "ทุกสี" : "ทุกฝ่าย"]
          : ["tag", "ทุกหมวด"];
  const filtered = all
    .filter(
      ({ id, data: d }) =>
        (!only || saved.includes(id)) &&
        (!a || d[key] === a) &&
        (!b || d[key2] === b) &&
        Object.values(d).join(" ").toLowerCase().includes(q.toLowerCase()),
    )
    .sort((x, y) =>
      kind === "person"
        ? Number(x.data.order || 99) - Number(y.data.order || 99)
        : kind === "camp"
          ? Number(!!x.data.source) - Number(!!y.data.source) ||
            String(x.data.date || "9999").localeCompare(y.data.date || "9999")
          : String(x.data.date).localeCompare(y.data.date) *
            (kind === "news" ? -1 : 1),
    );
  const selected = filtered.find((r) => r.id === focus);
  const close = () => {
    F("");
    history.replaceState(
      null,
      "",
      location.pathname + (kind === "sheet" ? "#sheets" : ""),
    );
  };
  if (kind === "sheet" && selected) {
    const questions = rows.filter(
      (r) => r.kind === "quiz" && r.data.sheetId === selected.id,
    );
    return (
      <Reader
        key={selected.id}
        sheet={selected}
        questions={questions.length}
        close={close}
      >
        <Quiz list={questions} title={selected.data.title} />
      </Reader>
    );
  }
  return (
    <>
      {tabs.length > 0 && (
        <Tabs
          list={tabs}
          value={tab}
          set={(v) => {
            setTab(v);
            A("");
            B("");
            query("");
            F("");
          }}
        />
      )}
      {kind === "camp" && <Sources times={times} />}
      <div className="tabs filter-line">
        <input
          aria-label="ค้นหา"
          placeholder="ค้นหา..."
          value={q}
          onChange={(e) => query(e.target.value)}
        />
        {years && route === "directory" && (
          <Select label="" value={year} list={years.map(String)} set={Y} />
        )}
        <Select
          label={label}
          list={[...subjects, ...all.map((r) => r.data[key])]}
          value={a}
          set={A}
        />
        {key2 && (
          <Select
            label={label2}
            list={all.map((r) => r.data[key2])}
            value={b}
            set={B}
          />
        )}
        {kind === "sheet" && (
          <button className={only ? "active" : ""} onClick={() => O(!only)}>
            รายการโปรด
          </button>
        )}
      </div>
      {selected && ["sheet", "portfolio", "news"].includes(kind) && (
        <article className="panel">
          <button
            className="icon-action float-right"
            aria-label="ปิด"
            onClick={() => {
              F("");
              history.replaceState(null, "", location.pathname);
            }}
          >
            <X />
          </button>
          <h3>{selected.data.title}</h3>
          {kind === "news" ? (
            <>
              {selected.data.image && <img src={selected.data.image} alt="" />}
              <p>{selected.data.body}</p>
              {selected.data.url && (
                <a href={selected.data.url}>
                  ไปยังหน้าที่เกี่ยวข้อง{" "}
                  <ArrowUpRight
                    aria-hidden="true"
                    className="inline"
                    size={16}
                  />
                </a>
              )}
            </>
          ) : (
            <>
              <a href={selected.data.url}>
                เปิด PDF เต็มจอ{" "}
                <ArrowUpRight aria-hidden="true" className="inline" size={16} />
              </a>
              <iframe title={selected.data.title} src={selected.data.url} />
            </>
          )}
        </article>
      )}
      {!filtered.length && (kind !== "camp" || !!times) && (
        <section className="empty panel">
          <BookOpen />
          <h3>
            {q || a || b
              ? "ไม่พบรายการที่ค้นหา"
              : only
                ? "ยังไม่มีชีทที่บันทึกไว้"
                : (
                    {
                      sheet: "ยังไม่มีชีทในคลัง",
                      person: "ยังไม่มีรายชื่อในปีนี้",
                      house: "ยังไม่มีรายชื่อคณะสี",
                      camp: "ยังไม่มีค่ายที่เปิดรับ",
                      portfolio: "ยังไม่มีพอร์ตที่เผยแพร่",
                      news: "ยังไม่มีประกาศ",
                    } as Data
                  )[kind]}
          </h3>
          {q || a || b ? (
            <button
              className="more"
              onClick={() => {
                query("");
                A("");
                B("");
              }}
            >
              ล้างตัวกรอง
            </button>
          ) : (
            <a href="/guide">ดูวิธีใช้งาน</a>
          )}
        </section>
      )}
      {kind === "house" || kind === "person" ? (
        <DirectoryGrid list={filtered} house={kind === "house"} />
      ) : (
        <div className={"gridcards results " + kind}>
          {filtered.map(({ id, data: d }) => {
            const days = Math.ceil(
              (Date.parse(d.date) - Date.parse(today())) / 86400000,
            );
            const deadline = new Date(Date.parse(d.end) + 86400000);
            return (
              <article key={id} className="panel">
                {d.image && <img src={d.image} alt="" />}
                {!d.image && (
                  <i
                    className={
                      kind === "camp" ? "t2" : kind === "news" ? "t0" : "t1"
                    }
                  >
                    {kind === "camp" ? (
                      <TentTree />
                    ) : kind === "news" ? (
                      <Megaphone />
                    ) : (
                      <FileText />
                    )}
                  </i>
                )}
                <small>
                  {[
                    d.dep || d.tag,
                    d.subject,
                    d.grade,
                    d.track,
                    d.faculty,
                    d.source,
                    kind === "camp"
                      ? d.date
                        ? "ปิดรับ " + dateText(d.date)
                        : "เผยแพร่ " + dateText(d.published)
                      : dateText(d.date),
                    d.end && "– " + dateText(d.end),
                  ]
                    .filter(Boolean)
                    .join(" • ")}
                </small>
                <h3>
                  {kind === "sheet" ? (
                    <button onClick={() => F(id)}>{d.title}</button>
                  ) : (
                    d.title
                  )}
                </h3>
                {kind === "sheet" && (
                  <p>
                    {1 + (d.more || "").split("\n").filter(Boolean).length} ไฟล์{" "}
                    {rows.some(
                      (r) => r.kind === "quiz" && r.data.sheetId === id,
                    )
                      ? " · มีแบบทดสอบท้ายชีท"
                      : ""}
                  </p>
                )}
                {kind === "event" && (
                  <>
                    <span className="badge">
                      {today() < d.date
                        ? "กำลังจะมาถึง"
                        : today() > d.end
                          ? "ผ่านแล้ว"
                          : "กำลังดำเนินการ"}
                    </span>
                    <p>
                      <a
                        href={
                          "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
                          encodeURIComponent(d.title) +
                          "&dates=" +
                          (
                            d.date +
                            "/" +
                            deadline.toISOString().slice(0, 10)
                          ).replaceAll("-", "")
                        }
                      >
                        + เพิ่มใน Google Calendar
                      </a>
                    </p>
                  </>
                )}
                {kind === "camp" && (
                  <>
                    <span className="badge">
                      {!d.date
                        ? "ตรวจวันปิดรับกับผู้จัด"
                        : days < 0
                          ? "ปิดรับแล้ว"
                          : days
                            ? "เหลือ " + days + " วัน"
                            : "วันสุดท้าย"}
                    </span>
                    <QRCodeSVG size={128} marginSize={4} value={d.url} />
                  </>
                )}
                {d.body && (
                  <p>{kind === "news" ? d.body.slice(0, 80) + "…" : d.body}</p>
                )}
                {kind === "sheet" && (
                  <>
                    <button
                      className="icon-action bookmark"
                      aria-label="บันทึกชีท"
                      aria-pressed={saved.includes(id)}
                      onClick={() => {
                        const next = saved.includes(id)
                          ? saved.filter((x) => x !== id)
                          : [...saved, id];
                        S(next);
                        localStorage.saved = JSON.stringify(next);
                      }}
                    >
                      <Bookmark
                        fill={saved.includes(id) ? "currentColor" : "none"}
                      />
                    </button>
                    {d.certified && (
                      <span className="badge">✓ วิชาการรับรอง</span>
                    )}
                  </>
                )}
                {["news", "sheet", "portfolio"].includes(kind) ? (
                  <button
                    className="btn m-2"
                    onClick={() => {
                      F(id);
                      history.pushState(null, "", "#" + id);
                      scrollTo(0, 0);
                    }}
                  >
                    {kind === "news" ? "อ่านต่อ" : "อ่าน PDF"}
                  </button>
                ) : (
                  d.url && (
                    <a href={d.url} target="_blank" rel="noopener noreferrer">
                      {kind === "camp" ? "สมัคร / ดูรายละเอียด" : "รายละเอียด"}{" "}
                      <ArrowUpRight
                        aria-hidden="true"
                        className="inline"
                        size={16}
                      />
                    </a>
                  )
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
function Calculator() {
  const [weight, W] = useState("70"),
    [score, S] = useState(""),
    [target, T] = useState("80"),
    [grades, G] = useState([["", ""]]);
  const valid = (v: string, max: number, min = 0) =>
    v !== "" && Number.isFinite(+v) && +v >= min && +v <= max;
  const ready =
    valid(weight, 99, 1) && valid(score, +weight) && valid(target, 100, 1);
  const need = Math.max(0, Number((+target - +score).toFixed(2))),
    remaining = 100 - +weight;
  const courses = grades.filter(([g, c]) => valid(g, 4) && valid(c, 500, 0.01));
  const credits = courses.reduce((s, g) => s + +g[1], 0);
  function num(
    label: string,
    v: string,
    set: (v: string) => void,
    max = 100,
    placeholder = "",
    min = 0,
  ) {
    return (
      <label>
        {label}
        <input
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step="any"
          value={v}
          placeholder={placeholder}
          onChange={(e) => set(e.target.value)}
        />
        {v && !valid(v, max, min) && (
          <small className="field-error">
            กรอก {min} ถึง {max}
          </small>
        )}
      </label>
    );
  }
  return (
    <div className="gridcards grade-panels">
      <section className="panel">
        <small className="eyebrow">คะแนนรายวิชา</small>
        <h3>อีกกี่คะแนนจะได้เกรด 4?</h3>
        <p>ดูคะแนนเก็บจากครู แล้วกรอกคะแนนที่ได้ก่อนสอบปลายภาค</p>
        <div className="tabs">
          {["70", "80", "60"].map((v) => (
            <button
              key={v}
              className={v === weight ? "active" : ""}
              onClick={() => W(v)}
            >
              {v} : {100 - +v}
            </button>
          ))}
        </div>
        <div className="input-pair">
          {num("คะแนนเก็บเต็ม", weight, W, 99, "70", 1)}
          {num("คะแนนเก็บที่ได้", score, S, +weight, "เช่น 60")}
        </div>
        <details>
          <summary>ปรับเกณฑ์เกรด 4 · {target || "–"} คะแนน</summary>
          {num("เกณฑ์จาก 100 คะแนน", target, T, 100, "80", 1)}
        </details>
        <output className="grade-output" aria-live="polite">
          {!ready ? (
            "กรอกคะแนนเพื่อดูผล"
          ) : need === 0 ? (
            "คะแนนถึงเกณฑ์แล้ว"
          ) : need > remaining ? (
            "แม้สอบเต็มจะได้ " +
            Number((+score + remaining).toFixed(2)) +
            " คะแนน ยังไม่ถึงเกณฑ์"
          ) : (
            <>
              ต้องสอบอีก <strong>{need}</strong> จาก {remaining} คะแนน
              <small>
                {score} + {need} = {target} คะแนน
              </small>
            </>
          )}
        </output>
      </section>
      <section className="panel">
        <small className="eyebrow">เกรดเฉลี่ยสะสม</small>
        <h3>คำนวณ GPAX</h3>
        <p>เลือกเกรดกับหน่วยกิตของแต่ละวิชา หน่วยกิตมีผลกับเกรดเฉลี่ยเท่านั้น</p>
        {grades.map((g, i) => (
          <div className="grade-row" key={i}>
            {g.map((v, j) => (
              <div key={j}>
                {num(
                  j ? "หน่วยกิต" : "เกรดวิชา " + (i + 1),
                  v,
                  (n) =>
                    G(
                      grades.map((r, t) =>
                        t === i ? r.map((x, k) => (k === j ? n : x)) : r,
                      ),
                    ),
                  j ? 500 : 4,
                  j ? "เช่น 1.5" : "เช่น 4",
                  j ? 0.01 : 0,
                )}
              </div>
            ))}
            <button
              disabled={grades.length === 1 && !g.some(Boolean)}
              className="icon-action remove"
              aria-label={"ลบวิชา " + (i + 1)}
              onClick={() =>
                G(
                  grades.length === 1
                    ? [["", ""]]
                    : grades.filter((_, t) => t !== i),
                )
              }
            >
              <X />
            </button>
          </div>
        ))}
        <button className="btn" onClick={() => G([...grades, ["", ""]])}>
          + เพิ่มวิชา
        </button>
        <output className="grade-output">
          เกรดเฉลี่ย{" "}
          <strong>
            {credits
              ? (
                  courses.reduce((s, g) => s + +g[0] * +g[1], 0) / credits
                ).toFixed(2)
              : "–"}
          </strong>
          <small>
            รวม {courses.length} วิชาที่กรอกครบ · {Number(credits.toFixed(2))}{" "}
            หน่วยกิต
          </small>
        </output>
      </section>
    </div>
  );
}
function Quiz({ list, title }: { list: Row[]; title: string }) {
  const [answers, set] = useState<Data>({});
  const score = list.filter((r) => answers[r.id] == r.data.answer).length;
  function story() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d")!,
      bg = ctx.createLinearGradient(0, 0, 1080, 1920);
    bg.addColorStop(0, "#0f2357");
    bg.addColorStop(1, "#416bf5");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.textAlign = "center";
    for (const [v, y, size, color] of [
      ["SCNTUN", 360, 100, "white"],
      [title, 650, 78, "white"],
      [score + " / " + list.length, 1050, 210, "#ffe36a"],
      ["คะแนนของฉัน", 1210, 58, "white"],
      ["STUDENT COUNCIL  •  NTUN", 1620, 42, "white"],
    ] as const) {
      ctx.fillStyle = color;
      ctx.font =
        "bold " + size + "px " + getComputedStyle(document.body).fontFamily;
      ctx.fillText(v, 540, y, 970);
    }
    download(canvas.toDataURL(), "SCNTUN.png");
  }
  return (
    <>
      {list.map(({ id, data: d }) => (
        <article className="panel" key={id}>
          <h3>{d.title}</h3>
          <p>{d.body}</p>
          <div className="tabs">
            {d.choices.split("\n").map((v: string, i: number) => (
              <button
                key={i}
                disabled={!!answers[id]}
                className={answers[id] === i + 1 ? "active" : ""}
                onClick={() => set({ ...answers, [id]: i + 1 })}
              >
                {v}
              </button>
            ))}
          </div>
          {answers[id] && (
            <b>
              {answers[id] == d.answer ? "ถูกต้อง" : "คำตอบคือข้อ " + d.answer} •{" "}
              {d.explain}
            </b>
          )}
        </article>
      ))}
      {list.length > 0 && Object.keys(answers).length === list.length && (
        <>
          <h2>
            คะแนน {score} / {list.length}
          </h2>
          <button className="btn" onClick={story}>
            ดาวน์โหลด IG Story
          </button>{" "}
          <button onClick={() => set({})}>ทำอีกครั้ง</button>
        </>
      )}
    </>
  );
}
export function Academic({ rows }: { rows: Row[] }) {
  const tabs = ["คำนวณเกรด", "ชีทเรียนและแบบทดสอบ"],
    [tab, set] = useState(tabs[0]);
  useEffect(() => {
    if (location.hash === "#quiz") set(tabs[1]);
    if (
      location.hash === "#sheets" ||
      rows.some((r) => r.kind === "sheet" && r.id === location.hash.slice(1))
    )
      set(tabs[1]);
  }, []);
  return (
    <>
      <Tabs list={tabs} value={tab} set={set} />
      {tab === tabs[0] ? (
        <Calculator />
      ) : (
        <Browse
          route="sheet"
          rows={rows}
          subjects={rows
            .filter((r) => r.kind === "subject")
            .map((r) => r.data.title)}
        />
      )}
    </>
  );
}
export function Community({ role, posts }: { role: string; posts: Data[] }) {
  const tabs = ["ของหายและของที่พบ", "หาเพื่อนร่วมทีม"],
    [tab, T] = useState(tabs[0]),
    [tag, S] = useState(boards[0]),
    [body, B] = useState(""),
    [reported, R] = useState<string[]>([]);
  useEffect(() => {
    if (location.hash === "#team") {
      T(tabs[1]);
      S(boards[2]);
    }
  }, []);
  const groups = tab === tabs[0] ? boards.slice(0, 2) : boards.slice(2);
  return (
    <>
      <Tabs
        list={tabs}
        value={tab}
        set={(v) => {
          T(v);
          S(boards[v === tabs[0] ? 0 : 2]);
        }}
      />
      <section className="panel">
        <p>
          งดเผยแพร่ข้อมูลส่วนตัว นัดรับคืนหรือติดต่อผ่านห้องสภานักเรียน ทุกโพสต์ต้องผ่านการอนุมัติ
        </p>
        {role === "guest" ? (
          <button className="btn" onClick={() => login()}>
            เข้าสู่ระบบ Google เพื่อโพสต์
          </button>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (await api({ op: "post", d: { tag, body } })) {
                alert("รอการอนุมัติ");
                B("");
              }
            }}
          >
            <Select label="" value={tag} list={groups} set={S} />
            <textarea
              aria-label="ข้อความโพสต์"
              required
              minLength={4}
              maxLength={500}
              value={body}
              onChange={(e) => B(e.target.value)}
            />
            <button className="btn">ส่งตรวจ</button>
          </form>
        )}
      </section>
      {!posts.some((p) => groups.includes(p.tag)) && (
        <p>ยังไม่มีโพสต์ที่ผ่านการตรวจ</p>
      )}
      {posts
        .filter((p) => groups.includes(p.tag) && !reported.includes(p.id))
        .map((p) => (
          <article className="panel" key={p.id}>
            <small>
              {p.tag} • {dateText(p.created)}
            </small>
            <p>{p.body}</p>
            <button
              onClick={async () => {
                if (
                  confirm("รายงานให้ผู้ดูแลตรวจสอบ?") &&
                  (await api({ op: "report", id: p.id }))
                )
                  R([...reported, p.id]);
              }}
            >
              รายงาน
            </button>
          </article>
        ))}
    </>
  );
}
export function Feedback({ role }: { role: string }) {
  const [step, S] = useState(1),
    [category, C] = useState(""),
    [anonymous, A] = useState(true),
    [body, B] = useState(""),
    [code, K] = useState(""),
    [key, Q] = useState(""),
    [ticket, T] = useState<Data>(),
    [busy, W] = useState(false);
  const choices = [
    ["ร้องเรียนปัญหา", "แจ้งเรื่องที่อยากให้สภาช่วยแก้ไข", ShieldAlert],
    ["เสนอไอเดียใหม่", "แนะนำกิจกรรมหรือสิ่งที่อยากให้มี", Lightbulb],
    ["แจ้งซ่อมสถานที่", "อุปกรณ์ชำรุดหรือพื้นที่ที่ต้องดูแล", Wrench],
    ["เรื่องอื่น ๆ", "สอบถามหรือพูดคุยกับสภา", MessageCircle],
  ] as const;
  return (
    <div className="feedback">
      <div className="steps">
        {[1, 2, 3].map((i) => (
          <span key={i} className={step >= i ? "active" : ""}>
            {i}
          </span>
        ))}
      </div>
      <h1>
        {
          [
            "",
            "เลือกเรื่องที่อยากบอกเรา",
            "เล่ารายละเอียดให้สภาฟัง",
            "ส่งเรื่องเรียบร้อยแล้ว",
          ][step]
        }
      </h1>
      {step === 1 ? (
        <>
          <p>เลือกหมวดที่ตรงกับเรื่องของคุณ เพื่อส่งให้ฝ่ายที่เกี่ยวข้อง</p>
          <div className="choices">
            {choices.map(([name, help, Icon], i) => (
              <button
                className={"panel t" + [2, 5, 5, 0][i]}
                key={name}
                onClick={() => {
                  C(name);
                  S(2);
                }}
              >
                <i>
                  <Icon />
                </i>
                <h3>{name}</h3>
                <small>{help}</small>
              </button>
            ))}
          </div>
        </>
      ) : step === 2 ? (
        <form
          className="panel"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            W(true);
            const r = await api({
              op: "ticket",
              d: { body: "[" + category + "] " + body, anonymous },
            });
            W(false);
            if (r) {
              K(r.code);
              Q(r.code);
              B("");
              T(undefined);
              S(3);
            }
          }}
        >
          <h3>{category}</h3>
          <label>
            เรื่องที่อยากให้ช่วย
            <textarea
              required
              minLength={5}
              maxLength={2950}
              value={body}
              onChange={(e) => B(e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={anonymous}
              disabled={role === "guest"}
              onChange={() => A(!anonymous)}
            />{" "}
            ไม่ระบุตัวตน
          </label>
          <small>โหมดนี้ไม่บันทึกบัญชีผู้ส่ง กรุณาหลีกเลี่ยงการใส่ข้อมูลส่วนตัว</small>
          <div className="between mt-5">
            <button type="button" onClick={() => S(1)}>
              ย้อนกลับ
            </button>
            <button disabled={busy} className="btn">
              {busy ? "กำลังส่ง…" : "ส่งเรื่อง"}
            </button>
          </div>
        </form>
      ) : (
        <div className="panel confirmation">
          เก็บรหัสนี้เป็นความลับ<h2>{code}</h2>
          <button className="btn" onClick={() => S(1)}>
            ส่งเรื่องใหม่
          </button>
        </div>
      )}
      <details className="panel tracking" open={step === 3 || undefined}>
        <summary>ติดตามเรื่องด้วยรหัส</summary>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            T(await api({ op: "lookup", code: key.trim() }));
          }}
        >
          <label>
            รหัสติดตาม
            <input
              required
              value={key}
              placeholder="SC-89X2"
              onChange={(e) => {
                Q(e.target.value);
                T(undefined);
              }}
            />
          </label>
          <button className="btn">ตรวจสถานะ</button>
          {ticket && (
            <p>
              {ticket.status}
              <br />
              {ticket.reply}
            </p>
          )}
        </form>
      </details>
    </div>
  );
}
export function Plan({
  src,
  pins,
  selected,
  choose,
  place,
}: {
  src?: string;
  pins: Row[];
  selected: string;
  choose?: (r: Row) => void;
  place?: (x: number, y: number) => void;
}) {
  return (
    <>
      <div
        className="plan" hidden={!src}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          place?.(
            Math.round(((e.clientX - r.left) * 100) / r.width),
            Math.round(((e.clientY - r.top) * 100) / r.height),
          );
        }}
      >
        {src && <img src={src} alt="ผังชั้น" draggable={false} />}
        {pins.map((r) => (
          <button
            type="button"
            className={"pin " + (selected === r.id ? "focus" : "")}
            style={{ left: r.data.x + "%", top: r.data.y + "%" }}
            key={r.id}
            aria-label={r.data.title}
            onClick={() => choose?.(r)}
          >
            <MapPin size={20} />
          </button>
        ))}
      </div>
      {!src && <small>ยังไม่มีรูปแผนผังสำหรับชั้นนี้</small>}
    </>
  );
}
export function MapHub({ rows }: { rows: Row[] }) {
  const pins = rows.filter((r) => r.kind === "pin"),
    plans = rows.filter((r)=>r.kind==="plan"),
    locations = [...pins,...plans.filter(p=>!pins.some(r=>p.data.building===r.data.building && p.data.floor===r.data.floor))],
    [chosen, C] = useState(locations[0]),
    [q, Q] = useState("");
  const d = chosen?.data,
    level = locations.filter((r) => r.data.building === d?.building);
  const same = (r: Row) =>
    r.data.building === d?.building && r.data.floor === d?.floor;
  const matches = (v: string) =>
    locations.filter((r) =>
      [r.data.title, r.data.dep, r.data.building]
        .join(" ")
        .toLowerCase()
        .includes(v.toLowerCase()),
    );
  return (
    <>
      <div className="tabs">
        <input
          placeholder="เลขห้อง ชื่อ หรือฝ่าย"
          aria-label="ค้นหาห้อง"
          value={q}
          onChange={(e) => {
            Q(e.target.value);
            const r = matches(e.target.value)[0];
            if (r) C(r);
          }}
        />
        อาคาร{" "}
        <Select
          label=""
          list={locations.map((r) => r.data.building)}
          value={d?.building}
          set={(v) => {
            Q("");
            C(locations.find((r) => r.data.building === v)!);
          }}
        />
        ชั้น{" "}
        <Select
          label=""
          list={level.map((r) => r.data.floor)}
          value={d?.floor}
          set={(v) => {
            Q("");
            C(level.find((r) => r.data.floor === v)!);
          }}
        />
      </div>
      {!matches(q).length ? (
        <p>{locations.length ? "ไม่พบห้อง" : "ยังไม่มีแผนผังโรงเรียน"}</p>
      ) : (
        <>
          <h3>
            {[d.title,d.dep].filter(Boolean).join(" • ")}
          </h3>
          <Plan
            src={rows.find((r) => r.kind === "plan" && same(r))?.data.image}
            pins={pins.filter(same)}
            selected={chosen.id}
            choose={C}
          />
          <div className="tabs">
            {(q ? matches(q) : pins.filter(same)).map((r) => (
              <button key={r.id} onClick={() => C(r)}>
                {r.data.title}
              </button>
            ))}
          </div>
        </>
      )}
      {rows
        .filter((r) => r.kind === "game")
        .map(({ id, data: g }) => (
          <article key={id} className="panel">
            {g.image && <img src={g.image} alt="" />}
            <h3>{g.title}</h3>
            <p>{g.body}</p>
            <a className="btn" href={g.url}>
              {g.url.includes("/discover/") ? "ค้นหาใน Roblox" : "เล่นบน Roblox"}{" "}
              <ArrowUpRight aria-hidden="true" className="inline" size={16} />
            </a>
          </article>
        ))}
    </>
  );
}
