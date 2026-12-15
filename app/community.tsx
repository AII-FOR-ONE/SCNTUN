"use client";
import { createBrowserClient } from "@supabase/ssr";
import { useState, useEffect, useRef } from "react";
import {
  Flag,
  MessageCircle,
  ImagePlus,
  Send,
  ChartColumn,
  Plus,
  Check,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { boards, Data } from "./model";
import { api, dateText, login } from "./client";
const categories = [
  "ของหาย",
  "พบของ",
  "หาเพื่อนร่วมทีม",
  "โพล",
  "ห้องพูดคุย",
  "โพสต์ของฉัน",
];
const tags = ["ของหาย", "พบของ", "ทีม", "โพล", "คุย"];
const states: Record<string, string> = {
  approved: "เผยแพร่แล้ว",
  pending: "รอตรวจ",
  reported: "กำลังตรวจรายงาน",
  rejected: "ไม่ผ่านการตรวจ",
};

async function thumbnail(file: File) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 12000000
  )
    throw Error();
  const image = await createImageBitmap(file);
  try {
    const c = document.createElement("canvas");
    for (const width of [640, 480, 320, 240]) {
      const scale = Math.min(1, width / Math.max(image.width, image.height));
      c.width = Math.max(1, Math.round(image.width * scale));
      c.height = Math.max(1, Math.round(image.height * scale));
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(image, 0, 0, c.width, c.height);
      const url = c.toDataURL("image/jpeg", 0.68);
      if (url.length <= 45000) return url;
    }
    throw Error();
  } finally {
    image.close();
  }
}
function Report({ id, hide }: { id: string; hide: () => void }) {
  return (
    <button
      className="flag"
      onClick={async () => {
        if (confirm("ส่งให้ผู้ดูแลตรวจสอบ?") && (await api({ op: "report", id })))
          hide();
      }}
    >
      <Flag size={15} /> รายงาน
    </button>
  );
}
function useTerm(value: string) {
  const [term, set] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => set(value.trim()), 230);
    return () => clearTimeout(timer);
  }, [value]);
  return term;
}
function Thread({
  id,
  poll,
  guest,
  initial,
}: {
  id: string;
  poll: boolean;
  guest: boolean;
  initial: string;
}) {
  const log = useRef<HTMLDivElement>(null),
    serial = useRef(0);
  const [rows, R] = useState<Data[]>([]),
    [text, T] = useState(""),
    [sending, S] = useState(""),
    [error, E] = useState(""),
    [filter, F] = useState(initial),
    [page, P] = useState(0),
    [more, M] = useState(false);
  const term = useTerm(filter);
  useEffect(() => {
    let stop = false,
      live = false,
      timer: ReturnType<typeof setTimeout>,
      notification: ReturnType<typeof setTimeout> | undefined;
    async function read() {
      if (stop || document.hidden) return;
      const ticket = ++serial.current;
      try {
        const params = new URLSearchParams({ thread: id, page: String(page) });
        if (term) params.set("q", term);
        // Share a short cache between people receiving the same invalidation.
        params.set("rev", String(Math.floor(Date.now() / 100)));
        const res = await fetch("/api/board?" + params, {
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!stop && ticket === serial.current) {
          R(data.rows);
          M(!!data.more);
          E(data.closed ? "ปิดการสนทนาแล้ว" : "");
        }
      } catch {
        if (!stop) E("เชื่อมต่อไม่ได้ กำลังลองอีกครั้ง");
      } finally {
        if (!stop) {
          clearTimeout(timer);
          timer = setTimeout(read, live ? 20000 : 4000);
        }
      }
    }
    const refresh = () => {
      if (!notification)
        notification = setTimeout(() => {
          notification = undefined;
          void read();
        }, 160);
    };
    const client = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
    const channel = client
      .channel("thread:" + id)
      .on("broadcast", { event: "refresh" }, refresh)
      .subscribe((status) => {
        live = status === "SUBSCRIBED";
        if (live && !stop) refresh();
      });
    document.addEventListener("visibilitychange", refresh);
    void read();
    return () => {
      stop = true;
      clearTimeout(timer);
      clearTimeout(notification);
      document.removeEventListener("visibilitychange", refresh);
      void client.removeChannel(channel);
    };
  }, [id, term, page]);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [rows.at(-1)?.id, sending]);
  return (
    <div className="thread">
      <small>แชทสาธารณะ · เก็บ 7 วัน · ส่งได้วันละ 40 ข้อความ</small>
      <input
        aria-label="ค้นหาในแชท"
        type="search"
        value={filter}
        onChange={(e) => {
          F(e.target.value);
          P(0);
        }}
        placeholder="ค้นหาในแชทนี้"
        maxLength={80}
      />
      {(page > 0 || more) && (
        <div className="tabs">
          <button disabled={!more} onClick={() => P(page + 1)}>
            เก่ากว่า
          </button>
          <button disabled={!page} onClick={() => P(page - 1)}>
            ใหม่กว่า
          </button>
        </div>
      )}
      <div ref={log} aria-live="polite">
        {rows.map((r) => (
          <div className="bubble" key={r.id}>
            <small>
              {r.owner_reply ? (
                <b>
                  {poll
                    ? "เจ้าของโพล · สมาชิก " + id.slice(0, 4).toUpperCase()
                    : "เจ้าของโพสต์"}
                </b>
              ) : (
                "สมาชิก"
              )}{" "}
              ·{" "}
              {new Date(r.created).toLocaleString("th-TH", {
                timeZone: "Asia/Bangkok",
                dateStyle: "short",
                timeStyle: "short",
              })}
            </small>
            <p>{r.body}</p>
            <Report
              id={r.id}
              hide={() => R(rows.filter((x) => x.id !== r.id))}
            />
          </div>
        ))}
        {sending && (
          <div className="bubble">
            <small>กำลังส่ง…</small>
            <p>{sending}</p>
          </div>
        )}
      </div>
      {error && <p>{error}</p>}
      {guest ? (
        <button className="btn" onClick={() => login()}>
          เข้าสู่ระบบเพื่อคุย
        </button>
      ) : (
        <form
          className="chat-line"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim() || sending) return;
            S(text);
            T("");
            F("");
            P(0);
            const ok = await api({ op: "replyBoard", id, d: { body: text } });
            S("");
            if (ok?.message) {
              serial.current++;
              R((prev) => [
                ...prev.filter((r) => r.id !== ok.message.id).slice(-29),
                ok.message,
              ]);
            } else T((current) => (current ? text + " " + current : text));
          }}
        >
          <input
            aria-label="ข้อความแชท"
            maxLength={180}
            value={text}
            placeholder="คุยสั้น ๆ งดข้อมูลส่วนตัว"
            onChange={(e) => T(e.target.value)}
            required
          />
          <button
            className="btn"
            disabled={!!sending || !text.trim()}
            aria-label="ส่งข้อความ"
          >
            <Send size={18} />
          </button>
        </form>
      )}
    </div>
  );
}
export function Poll({ post, guest }: { post: Data; guest: boolean }) {
  const [counts, C] = useState<number[]>(post.counts),
    [pick, P] = useState(0),
    [busy, B] = useState(false);
  const total = counts.reduce((a, b) => a + b, 0);
  return (
    <div className="poll">
      {post.choices.map((item: string, i: number) => {
        const pc = total ? Math.round((counts[i] * 100) / total) : 0;
        return (
          <button
            key={i}
            disabled={busy || !!pick}
            onClick={async () => {
              if (guest) return login();
              B(true);
              const r = await api({
                op: "vote",
                id: post.id,
                d: { pick: i + 1 },
              });
              B(false);
              if (r) {
                P(r.pick);
                C(r.counts);
              }
            }}
          >
            <i style={{ width: pc + "%" }} />
            <span>
              {pick === i + 1 && <Check size={16} />}
              {item}
            </span>
            <b>{pc}%</b>
          </button>
        );
      })}
      <small>
        {total} เสียง ·{" "}
        {guest
          ? "เข้าสู่ระบบเพื่อโหวต"
          : pick
            ? "นับคะแนนจากตัวเลือกแรกของคุณแล้ว"
            : "เลือกได้ครั้งเดียว"}{" "}
        · เก็บ 4 เดือน
      </small>
    </div>
  );
}
function Composer({ group, done }: { group: number; done: () => void }) {
  const list =
    group === 2
      ? boards.slice(2, 10)
      : group === 4
        ? boards.slice(10, -1)
        : [tags[group]];
  const [photo, F] = useState(""),
    [busy, B] = useState(false),
    [key, K] = useState(0);
  return (
    <form
      key={key}
      className="panel compose"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const body = String(f.get("body")).trim();
        const choices = String(f.get("options") || "")
          .split("\n")
          .map((v) => v.trim())
          .filter(Boolean);
        B(true);
        const ok = await api({
          op: "post",
          d: { body, choices, photo, tag: f.get("tag") || list[0] },
        });
        B(false);
        if (ok) {
          K((k) => k + 1);
          F("");
          done();
        }
      }}
    >
      {list.length > 1 && (
        <label>
          หมวด
          <select name="tag">
            {list.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        {group === 3
          ? "คำถาม"
          : group < 2
            ? "สิ่งของและจุดที่พบเห็นล่าสุด"
            : "รายละเอียด"}
        <textarea
          name="body"
          required
          minLength={4}
          maxLength={500}
          placeholder={
            group < 2
              ? "บอกสี ลักษณะ สถานที่ และวันที่ ไม่ต้องใส่ชื่อหรือเบอร์โทร"
              : "พิมพ์ข้อความ 4–500 ตัวอักษร"
          }
        />
      </label>
      {group === 3 && (
        <label>
          ตัวเลือก 2–6 ข้อ ข้อละหนึ่งบรรทัด
          <textarea name="options" required maxLength={365} />
        </label>
      )}
      {group < 2 && (
        <>
          <label className="file-picker">
            <ImagePlus size={18} />
            แนบรูปสิ่งของถ้ามี
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                B(true);
                F("");
                try {
                  F(await thumbnail(file));
                } catch {
                  alert("เลือกรูป JPG, PNG หรือ WebP ขนาดไม่เกิน 12 MB");
                } finally {
                  B(false);
                }
              }}
            />
          </label>
          <small>
            งดรูปใบหน้าและข้อมูลส่วนตัว แนบรูปได้ทีละหนึ่งประกาศ ลบรูปวันที่ 1 ของทุกเดือน
          </small>
          {photo && (
            <>
              <img alt="ตรวจรูปก่อนส่ง" src={photo} />
              <button type="button" className="danger" onClick={() => F("")}>
                เอารูปออก
              </button>
            </>
          )}
        </>
      )}
      <button disabled={busy} className="btn">
        <Send size={17} />
        {busy ? "กำลังดำเนินการ" : "ส่งให้สภาตรวจ"}
      </button>
    </form>
  );
}
export function Community({ role }: { role: string }) {
  const guest = role === "guest";
  const [filter, F] = useState(""),
    [all, A] = useState(false);
  const term = useTerm(filter);
  const [tab, T] = useState(0),
    [page, P] = useState(0),
    [open, O] = useState(false),
    [thread, H] = useState(""),
    [rows, R] = useState<Data[]>([]),
    [more, M] = useState(false),
    [note, N] = useState(""),
    [loading, L] = useState(true),
    [version, V] = useState(0);
  useEffect(() => {
    if (location.hash === "#team") T(2);
    if (location.hash === "#poll") T(3);
  }, []);
  useEffect(() => {
    let stop = false;
    L(true);
    R([]);
    M(false);
    (async () => {
      try {
        const data =
          tab === 5
            ? await api({ op: "myPosts", d: { q: term, page } })
            : await (
                await fetch(
                  "/api/board?tag=" +
                    encodeURIComponent(all && term ? "ทั้งหมด" : tags[tab]) +
                    "&page=" +
                    page +
                    (term ? "&q=" + encodeURIComponent(term) : ""),
                  { signal: AbortSignal.timeout(9000) },
                )
              ).json();
        if (!Array.isArray(data?.rows)) throw Error();
        if (!stop) {
          R(data.rows);
          M(!!data.more);
        }
      } catch {
        if (!stop) N("โหลดโพสต์ไม่ได้ ลองอีกครั้งได้ที่นี่");
      } finally {
        if (!stop) L(false);
      }
    })();
    return () => {
      stop = true;
    };
  }, [tab, page, version, term, all]);
  return (
    <section className="community">
      <div className="tabs">
        {categories.slice(0, guest ? 5 : 6).map((c, i) => (
          <button
            key={c}
            className={tab === i ? "active" : ""}
            onClick={() => {
              T(i);
              A(false);
              O(false);
              P(0);
              N("");
              H("");
            }}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="panel between board-heading">
        <div>
          <h2>{categories[tab]}</h2>
          <p>
            {tab < 2
              ? "นัดรับคืนที่ห้องสภานักเรียน เก็บประกาศ 60 วัน"
              : tab === 3
                ? "หนึ่งบัญชี หนึ่งเสียง ดูผลได้ทุกคน"
                : tab === 5
                  ? "ตรวจสถานะหรือลบโพสต์ได้ที่นี่"
                  : "โพสต์อยู่ได้ 60 วัน คุยต่อในแชทใต้โพสต์"}
          </p>
          <small>
            โพสต์ได้วันละ 6 ครั้ง สภาตรวจก่อนเผยแพร่ · แชทผ่านตัวกรองก่อนแสดงสาธารณะ
            งดข้อมูลติดต่อ
          </small>
        </div>
        {tab !== 5 && (
          <button className="btn" onClick={() => (guest ? login() : O(!open))}>
            {tab === 3 ? <ChartColumn size={18} /> : <Plus size={18} />}
            {guest
              ? "เข้าสู่ระบบเพื่อโพสต์"
              : open
                ? "ปิดฟอร์ม"
                : tab === 3
                  ? "สร้างโพล"
                  : "เขียนโพสต์"}
          </button>
        )}
      </div>
      <div className="board-search">
        <input
          type="search"
          aria-label="ค้นหาโพสต์และแชท"
          placeholder="ค้นหาโพสต์และแชท เช่น นาฬิกา"
          maxLength={80}
          value={filter}
          onChange={(e) => {
            F(e.target.value);
            N("");
            P(0);
            H("");
          }}
        />
        {tab !== 5 && (
          <label>
            <input
              type="checkbox"
              checked={all}
              onChange={(e) => {
                A(e.target.checked);
                P(0);
                H("");
              }}
            />
            ทุกหมวด
          </label>
        )}
      </div>
      {open && (
        <Composer
          key={tab}
          group={tab}
          done={() => {
            O(false);
            N("ส่งแล้ว ดูสถานะได้ที่โพสต์ของฉัน");
          }}
        />
      )}
      {note && (
        <p role="status">
          {note}{" "}
          {note.startsWith("โหลด") && (
            <button
              onClick={() => {
                N("");
                V((x) => x + 1);
              }}
            >
              ลองอีกครั้ง
            </button>
          )}
        </p>
      )}
      {!loading && !rows.length && !note && (
        <p className="panel">
          {term ? "ไม่พบข้อความที่ตรงกับคำค้น" : "ยังไม่มีโพสต์ในหมวดนี้"}
        </p>
      )}
      {rows.map((p) => (
        <article key={p.id} className="panel">
          <div className="between">
            <small>
              {p.tag} · {dateText(p.created)}{" "}
              {p.choices && (
                <b className="badge">
                  เจ้าของโพล · สมาชิก {p.id.slice(0, 4).toUpperCase()}
                </b>
              )}
            </small>
            {tab === 5 ? (
              <b>{states[p.status]}</b>
            ) : (
              <Report
                id={p.id}
                hide={() => R(rows.filter((r) => r.id !== p.id))}
              />
            )}
          </div>
          <h3>{p.body}</h3>
          {p.excerpt && <p>ในแชท · {p.excerpt}</p>}
          {p.photo && <img src={p.photo} loading="lazy" alt="รูปสิ่งของ" />}
          {p.choices && <Poll post={p} guest={guest} />}
          {tab === 5 ? (
            <button
              className="danger"
              onClick={async () => {
                if (
                  confirm("ลบโพสต์และแชททั้งหมดในโพสต์นี้?") &&
                  (await api({ op: "closePost", id: p.id }))
                )
                  R(rows.filter((r) => r.id !== p.id));
              }}
            >
              ลบโพสต์ของฉัน
            </button>
          ) : (
            <button
              className="discuss"
              onClick={() => H(thread === p.id ? "" : p.id)}
            >
              <MessageCircle size={17} />
              {thread === p.id ? "ปิดแชท" : "คุยใต้โพสต์"}
            </button>
          )}
          {thread === p.id && (
            <Thread
              initial={p.excerpt ? term : ""}
              id={p.id}
              guest={guest}
              poll={!!p.choices}
            />
          )}
        </article>
      ))}
      {(more || page > 0) && (
        <div className="tabs">
          <button disabled={!page} onClick={() => P(page - 1)}>
            <ChevronLeft />
            ก่อนหน้า
          </button>
          <button disabled={!more} onClick={() => P(page + 1)}>
            ถัดไป
            <ChevronRight />
          </button>
        </div>
      )}
    </section>
  );
}
