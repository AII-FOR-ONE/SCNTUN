"use client";
import { useState, useEffect } from "react";
import { houseColor, houseColors } from "./house-colors";
import { directoryYear } from "./academic-years";
import { QRCodeSVG } from "qrcode.react";
import { MapPin, Bookmark } from "lucide-react";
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
  ariaLabel = label,
}: {
  list: string[];
  value: string;
  set: (s: string) => void;
  label: string;
  ariaLabel?: string;
}) {
  return (
    <select
      aria-label={ariaLabel}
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
}: {
  route: string;
  rows: Row[];
  years?: number[];
  subjects?: string[];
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
  const festivalActivity = (d: Data) =>
    /กิจกรรมออนไลน์|ลอยกระทง|สงกรานต์|วาเลนไทน์|คริสต์มาส|ฮาโลวีน|ตรุษจีน|ปีใหม่|วันแม่|วันเด็ก|วันไหว้ครู/i.test(
      [d.title, d.tag, d.body].filter(Boolean).join(" "),
    );
  const all = rows.filter(
    (r) =>
      r.kind === kind &&
      !(kind === "event" && festivalActivity(r.data)) &&
      (kind !== "person" || r.data.tag === (i ? "บริหาร" : "สภา")) &&
      (!["house", "person"].includes(kind) || String(r.data.year) === year),
  );
  const [key, label, key2 = "", label2 = ""] =
    kind === "sheet"
      ? ["subject", "ทุกวิชา", "grade", "ทุกชั้น"]
      : kind === "portfolio"
        ? ["track", "ทุกแผนการเรียน", "faculty", "ทุกคณะ"]
        : ["tag", "ทุกหมวด"];
  const color = a || houseColors[0];
  const filtered = all
    .filter(
      ({ id, data: d }) =>
        (!only || saved.includes(id)) &&
        (kind === "house" ? houseColor(d.dep) === color : !a || d[key] === a) &&
        (!b || d[key2] === b) &&
        Object.values(d).join(" ").toLowerCase().includes(q.toLowerCase()),
    )
    .sort((x, y) =>
      kind === "person"
        ? Number(/รอง|เลขา/.test(x.data.title)) -
          Number(/รอง|เลขา/.test(y.data.title))
        : String(x.data.date).localeCompare(y.data.date) *
          (kind === "news" ? -1 : 1),
    );
  const selected = filtered.find((r) => r.id === focus);
  return (
    <>
      {tabs.length > 0 && (
        <Tabs
          list={tabs}
          value={tab}
          set={(v) => {
            if (route === "directory" && years) Y(directoryYear(rows, years, tabs.indexOf(v)));
            setTab(v);
            A("");
            B("");
            query("");
            F("");
          }}
        />
      )}
      <div className="tabs">
        <input
          aria-label="ค้นหา"
          placeholder="ค้นหา..."
          value={q}
          onChange={(e) => query(e.target.value)}
        />
        {years && route === "directory" && (
          <Select label="" ariaLabel="ปีการศึกษา" value={year} list={years.map(String)} set={Y} />
        )}
        {kind === "house" ? (
          <Select label="" ariaLabel="คณะสี" list={houseColors} value={color} set={A} />
        ) : kind !== "person" && (
          <Select
            label={label}
            list={[...subjects, ...all.map((r) => r.data[key])]}
            value={a}
            set={A}
          />
        )}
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
            className="float-right"
            onClick={() => {
              F("");
              history.replaceState(null, "", location.pathname);
            }}
          >
            ปิด ×
          </button>
          <h3>{selected.data.title}</h3>
          {kind === "news" ? (
            <>
              {selected.data.image && <img src={selected.data.image} alt="" />}
              <p>{selected.data.body}</p>
              {selected.data.url && (
                <a href={selected.data.url}>ไปยังหน้าที่เกี่ยวข้อง ↗</a>
              )}
            </>
          ) : (
            <>
              <a href={selected.data.url}>เปิด PDF เต็มจอ ↗</a>
              <iframe title={selected.data.title} src={selected.data.url} />
            </>
          )}
        </article>
      )}
      {!filtered.length && <p>{kind === "house" && !q ? "ยังไม่มีรายชื่อคณะ" + color : "ยังไม่มีรายการที่ตรงกับเงื่อนไข"}</p>}
      <div className="gridcards">
        {filtered.map(({ id, data: d }, idx) => {
          const days = Math.ceil(
            (Date.parse(d.date) - Date.parse(today())) / 86400000,
          );
          const deadline = new Date(Date.parse(d.end) + 86400000);
          return (
            <article
              key={id}
              className={
                "panel " +
                (kind === "person" && !idx
                  ? "md:col-span-full text-center [&_h3]:justify-center"
                  : "")
              }
            >
              {d.image && <img src={d.image} alt="" />}
              <small>
                {[
                  d.dep || d.tag,
                  d.subject,
                  d.grade,
                  d.track,
                  d.faculty,
                  dateText(d.date),
                  d.end && "– " + dateText(d.end),
                ]
                  .filter(Boolean)
                  .join(" • ")}
              </small>
              <h3>{d.title}</h3>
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
                    {days < 0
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
                    aria-label="บันทึกชีท"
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
                  {d.certified && <span className="badge">✓ วิชาการรับรอง</span>}
                </>
              )}
              {["news", "sheet", "portfolio"].includes(kind) ? (
                <button
                  className="btn m-2"
                  onClick={() => {
                    F(id);
                    location.hash = id;
                    scrollTo(0, 0);
                  }}
                >
                  {kind === "news" ? "อ่านต่อ" : "อ่าน PDF"}
                </button>
              ) : (
                d.url && (
                  <a href={d.url}>
                    {kind === "camp" ? "สมัคร / ดูรายละเอียด" : "รายละเอียด"} ↗
                  </a>
                )
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
function Calculator() {
  const [weight, W] = useState(70),
    [score, S] = useState(60),
    [target, T] = useState(80),
    [grades, G] = useState([
      [4, 1],
      [3.5, 1.5],
    ]);
  const need = target - score,
    credits = grades.reduce((s, g) => s + g[1], 0);
  function num(label: string, v: number, set: (v: number) => void, max = 100) {
    return (
      <label>
        {label}
        <input
          type="number"
          min={0}
          max={max}
          step="any"
          value={v}
          onChange={(e) => set(Math.min(max, Math.max(0, +e.target.value)))}
        />
      </label>
    );
  }
  return (
    <div className="gridcards">
      <section className="panel">
        <h3>
          คะแนนเป้าหมาย • {weight} : {100 - weight}
        </h3>
        {num(
          "สัดส่วนคะแนนเก็บ (%)",
          weight,
          (n) => {
            W(n);
            S(Math.min(n, score));
          },
          99,
        )}
        {num("คะแนนเก็บที่ได้ (เต็ม " + weight + ")", score, S, weight)}
        {num("เกณฑ์เกรดที่ต้องการ (%)", target, T)}
        <b>
          {need <= 0
            ? "ถึงเป้าหมายแล้ว"
            : need > 100 - weight
              ? "คะแนนที่เหลือไม่พอสำหรับเป้าหมาย"
              : "ต้องสอบให้ได้ " +
                need.toFixed(2) +
                " / " +
                (100 - weight) +
                " (" +
                ((100 * need) / (100 - weight)).toFixed(2) +
                "%)"}
        </b>
      </section>
      <section className="panel">
        <h3>
          GPAX •{" "}
          {credits
            ? (grades.reduce((s, g) => s + g[0] * g[1], 0) / credits).toFixed(2)
            : "–"}
        </h3>
        {grades.map((g, i) => (
          <div className="flex gap-3" key={i}>
            {g.map((v, j) => (
              <div key={j}>
                {num(
                  j ? "หน่วยกิต" : "เกรด " + (i + 1),
                  v,
                  (n) =>
                    G(
                      grades.map((r, t) =>
                        i === t ? r.map((x, k) => (k === j ? n : x)) : r,
                      ),
                    ),
                  j ? 500 : 4,
                )}
              </div>
            ))}
            <button
              aria-label="ลบวิชา"
              onClick={() => G(grades.filter((_, t) => i !== t))}
            >
              ×
            </button>
          </div>
        ))}
        <button className="btn" onClick={() => G([...grades, [4, 1]])}>
          + เพิ่มวิชา
        </button>
      </section>
    </div>
  );
}
function Quiz({ list }: { list: Row[] }) {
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
      ["ติวยังไงให้ได้ 4", 650, 78, "white"],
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
  const tabs = ["คำนวณเกรด", "คลังชีทและข้อสอบ", "แบบทดสอบท้ายบท"],
    [tab, set] = useState(tabs[0]);
  return (
    <>
      <Tabs list={tabs} value={tab} set={set} />
      {tab === tabs[0] ? (
        <Calculator />
      ) : tab === tabs[1] ? (
        <Browse
          route="sheet"
          rows={rows}
          subjects={rows
            .filter((r) => r.kind === "subject")
            .map((r) => r.data.title)}
        />
      ) : (
        <Quiz list={rows.filter((r) => r.kind === "quiz")} />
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
  const [anonymous, A] = useState(true),
    [body, B] = useState(""),
    [code, C] = useState(""),
    [ticket, T] = useState<Data>(),
    [key, K] = useState("");
  return (
    <div className="gridcards">
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await api({ op: "ticket", d: { anonymous, body } });
          if (r) {
            C(r.code);
            B("");
            K(r.code);
            T(undefined);
          }
        }}
      >
        <h3>ส่งถึงสภานักเรียน</h3>
        <label>
          <input
            type="checkbox"
            checked={anonymous}
            disabled={role === "guest"}
            onChange={() => A(!anonymous)}
          />{" "}
          ไม่ระบุตัวตน
        </label>
        <small>ไม่บันทึกบัญชีในโหมดนี้ โปรดหลีกเลี่ยงข้อมูลที่ระบุตัวตน</small>
        <label>
          เรื่องที่อยากให้ช่วย
          <textarea
            required
            minLength={5}
            maxLength={3000}
            value={body}
            onChange={(e) => B(e.target.value)}
          />
        </label>
        <button className="btn">ส่งเรื่อง</button>
        {code && <h3>เก็บรหัสนี้เป็นความลับ {code}</h3>}
      </form>
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          T(await api({ op: "lookup", code: key.trim() }));
        }}
      >
        <h3>ติดตามเรื่อง</h3>
        <label>
          รหัสติดตาม
          <input
            required
            value={key}
            onChange={(e) => K(e.target.value)}
            placeholder="SC-89X2"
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
        className="plan"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          place?.(
            Math.round(((e.clientX - r.left) * 100) / r.width),
            Math.round(((e.clientY - r.top) * 100) / r.height),
          );
        }}
      >
        {src && <img src={src} alt="ผังชั้น" />}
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
      {!src && <small>ผังและตำแหน่งตัวอย่าง กรุณาตรวจสอบกับโรงเรียน</small>}
    </>
  );
}
export function MapHub({ rows }: { rows: Row[] }) {
  const pins = rows.filter((r) => r.kind === "pin"),
    [chosen, C] = useState(pins[0]),
    [q, Q] = useState("");
  const d = chosen?.data,
    level = pins.filter((r) => r.data.building === d?.building);
  const same = (r: Row) =>
    r.data.building === d?.building && r.data.floor === d?.floor;
  const matches = (v: string) =>
    pins.filter((r) =>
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
          list={pins.map((r) => r.data.building)}
          value={d?.building}
          set={(v) => {
            Q("");
            C(pins.find((r) => r.data.building === v)!);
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
        <p>ไม่พบห้อง</p>
      ) : (
        <>
          <h3>
            {d.title} • {d.dep}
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
    </>
  );
}
