"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  MessageCircle,
  Megaphone,
  Pin,
  Send,
  Pause,
  Play,
} from "lucide-react";
import type { Data, Row } from "./model";
import { api, dateText } from "./client";

import { Poll } from "./community";
import { Calendar } from "./calendar";
import { Insignia } from "./information";

export function GoogleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3q0-1.2-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6l3.8 3a11.7 11.7 0 0 0 3.6-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.8-3a7.1 7.1 0 0 1-10.8-3.7l-4 3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.4a7.4 7.4 0 0 1 0-4.8l-4-3.1a12 12 0 0 0 0 11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.7a6.6 6.6 0 0 1 4.6 1.8L20 3.1A12 12 0 0 0 1.3 6.5l4 3.1A7.1 7.1 0 0 1 12 4.7Z"
      />
    </svg>
  );
}
function Heading({
  label,
  title,
  children,
  href,
}: {
  label: string;
  title: string;
  children: string;
  href?: string;
}) {
  return (
    <div className="section-title">
      <small>{label}</small>
      <h2>{href ? <Link href={href}>{title}</Link> : title}</h2>
      <p>{children}</p>
    </div>
  );
}

function Latest({ news }: { news: Row[] }) {
  // Keep the news archive in chronological order. Pins affect only this list.
  const stories = [...news]
    .sort(
      (a, b) =>
        Number(b.data.pinned === true) - Number(a.data.pinned === true) ||
        (b.data.date || "").localeCompare(a.data.date || ""),
    )
    .slice(0, 4);
  return (
    <section className="bulletin" aria-labelledby="latest-title">
      <div className="section-title">
        <small>Latest</small>
        <h2 id="latest-title">ข่าวประชาสัมพันธ์</h2>
        <p>อัปเดตจากสภานักเรียน ทั้งประกาศ กิจกรรม และเรื่องสำคัญของโรงเรียน</p>
      </div>
      {stories.length ? (
        <div className="news-squares">
          {stories.map(({ id, data: d }) => (
            <Link
              className="story bulletin-entry"
              key={id}
              href={"/announcements#" + id}
            >
              <div className="story-art">
                {d.image ? (
                  <img loading="lazy" src={d.image} alt="" />
                ) : (
                  <Megaphone className="news-mark" aria-hidden="true" />
                )}
              </div>
              <div className="story-labels">
                <span className="story-type">
                  <Megaphone size={13} />
                  {d.tag || "ประกาศ"}
                </span>
                {d.pinned === true && (
                  <strong className="story-type">
                    <Pin size={13} />
                    ปักหมุด
                  </strong>
                )}
              </div>
              <div className="story-caption">
                {d.date && (
                  <small>
                    <CalendarDays size={13} />
                    {dateText(d.date)}
                  </small>
                )}
                <h3>{d.title}</h3>
                {d.body && <p>{d.body}</p>}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="bulletin-empty">
          <Megaphone size={22} /> ยังไม่มีประกาศจากสภานักเรียน
        </p>
      )}
      {stories.length > 0 && (
        <Link className="hub-more" href="/announcements">
          ดูข่าวทั้งหมด <ArrowRight size={15} />
        </Link>
      )}
    </section>
  );
}
function Surveys({ guest }: { guest: boolean }) {
  const [polls, setPolls] = useState<Data[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/board?tag=" + encodeURIComponent("โพล") + "&page=0", {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.rows))
          setPolls(
            data.rows
              .filter(
                (p: Data) =>
                  Array.isArray(p.choices) && Array.isArray(p.counts),
              )
              .slice(0, 2),
          );
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return (
    <section>
      <Heading
        label="Surveys"
        href="/policies/community#poll"
        title="แบบสอบถาม"
      >
        {guest
          ? "ร่วมโหวตหัวข้อที่สนใจในคอมมูนิตี้ เข้าสู่ระบบด้วยบัญชีโรงเรียนเพื่อออกเสียง"
          : "ร่วมโหวตหรือสร้างโพลเพื่อฟังความคิดเห็นของเพื่อน ๆ"}
      </Heading>
      {!!polls.length && (
        <div className="news-squares">
          {polls.map((p) => (
            <div key={p.id} className="paper">
              <h3>{p.body}</h3>
              <Poll post={p} guest={guest} />
            </div>
          ))}
        </div>
      )}
      <Link className="hub-more" href="/policies/community#poll">
        ดูโพลในคอมมูนิตี้ <ArrowRight size={15} />
      </Link>
    </section>
  );
}
function MessageButton({ line, label }: { line?: string; label?: string }) {
  return line ? (
    <a
      className="pill green"
      href={line}
      target="_blank"
      rel="noopener noreferrer"
    >
      <MessageCircle size={17} />
      เพิ่มเพื่อนใน LINE
    </a>
  ) : (
    <Link className="pill green" href="/policies/community">
      <MessageCircle size={17} />
      {label || "คอมมูนิตี้"}
    </Link>
  );
}
function Contact({ line }: { line?: string }) {
  const [code, setCode] = useState(""),
    [busy, setBusy] = useState(false),
    [body, setBody] = useState("");
  return (
    <section>
      <Heading label="Feedback" title="แจ้งปัญหา / ข้อเสนอแนะ" href="/feedback">
        อยากให้โรงเรียนปรับปรุงเรื่องไหน หรือมีไอเดียใหม่ ๆ ส่งมาบอกสภาได้เลย
      </Heading>
      <div className="contact-pair">
        {code ? (
          <div className="paper" role="status">
            <h3>ส่งเรื่องเรียบร้อยแล้ว</h3>
            <p>เก็บรหัสนี้ไว้เพื่อติดตามคำตอบ</p>
            <strong>{code}</strong>
            <br />
            <Link className="hub-more" href="/feedback">
              ติดตามเรื่องด้วยรหัส <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <form
            className="paper"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const form = new FormData(e.currentTarget);
              setBusy(true);
              const response = await api({
                op: "ticket",
                d: {
                  anonymous: true,
                  body:
                    "[" +
                    form.get("category") +
                    "] " +
                    String(form.get("subject")).trim() +
                    "\n" +
                    body.trim(),
                },
              });
              setBusy(false);
              if (response?.code) setCode(response.code);
            }}
          >
            <label>
              ประเภทเรื่อง
              <select name="category">
                {["ร้องเรียนปัญหา", "เสนอไอเดียใหม่", "แจ้งซ่อมสถานที่", "เรื่องอื่น ๆ"].map(
                  (v) => (
                    <option key={v}>{v}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              หัวข้อ
              <input
                name="subject"
                maxLength={90}
                required
                pattern=".*\S.*"
                placeholder="สรุปสั้น ๆ"
              />
            </label>
            <label>
              รายละเอียด
              <textarea
                rows={5}
                minLength={5}
                required
                maxLength={2850}
                placeholder="เล่าปัญหาหรือข้อเสนอแนะ โดยไม่ใส่ชื่อหรือข้อมูลส่วนตัว"
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              <small>{body.length.toLocaleString("th")} / 2,850</small>
            </label>
            <button
              disabled={busy || (!!body && body.trim().length < 5)}
              className="pill send"
            >
              <Send size={16} />
              {busy ? "กำลังส่ง…" : "ส่งเรื่องถึงสภานักเรียน"}
            </button>
          </form>
        )}
        <aside className="paper">
          <h3>{line ? "ติดต่อเราทาง LINE" : "คอมมูนิตี้นักเรียน"}</h3>
          <p>
            {line
              ? "สอบถามข้อมูลกับสภานักเรียนผ่านบัญชี LINE ของเรา"
              : "ตามหาของหาย แจ้งของที่พบ หาเพื่อนร่วมทีมแข่ง หรือชวนคุยเรื่องในโรงเรียน"}
          </p>
          <Link className="hub-more" href="/feedback">
            ติดตามเรื่องด้วยรหัส <ArrowRight size={15} />
          </Link>
          <MessageButton line={line} />
        </aside>
      </div>
    </section>
  );
}
function CoverVideo({ src, poster }: { src: string; poster: string }) {
  const el = useRef<HTMLVideoElement>(null);
  const [playing, show] = useState(false);
  const [failed, fail] = useState(false);
  const paused = useRef(false);
  useEffect(() => {
    const video = el.current;
    if (!video) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => {
      if (
        !visible ||
        document.hidden ||
        paused.current ||
        motion.matches ||
        (navigator as Navigator & { connection?: { saveData?: boolean } })
          .connection?.saveData
      )
        video.pause();
      else video.play().catch(() => {});
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.01;
        sync();
      },
      { threshold: 0.01 },
    );
    observer.observe(video);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, []);
  if (failed) return null;
  return (
    <>
      <video
        ref={el}
        className="campus-photo cover-film"
        aria-hidden="true"
        poster={poster}
        src={src}
        loop
        muted
        playsInline
        preload="none"
        onPlaying={() => show(true)}
        onPause={() => show(false)}
        onError={() => fail(true)}
      />
      <button
        type="button"
        className="film-control"
        aria-label={playing ? "หยุดคลิปพื้นหลังชั่วคราว" : "เล่นคลิปพื้นหลัง"}
        onClick={() => {
          const v = el.current;
          if (!v) return;
          paused.current = !v.paused;
          if (v.paused) v.play().catch(() => fail(true));
          else v.pause();
        }}
      >
        {playing ? <Pause size={17} /> : <Play size={17} />}
      </button>
    </>
  );
}

type Props = {
  site: Data;
  news: Row[];
  events: Row[];
  camps: Row[];
  social: Row[];
  now: string;
  role: string;
};
export function Hub({ site, news, events, camps, social, now, role }: Props) {
  const line = social.find((r) =>
    /^https:\/\/(?:lin\.ee|line\.me|page\.line\.me)\//i.test(r.data.url),
  )?.data.url;
  const upcoming = events
    .filter((r) => !r.data.source && r.data.end >= now)
    .sort((a, b) => a.data.date.localeCompare(b.data.date));
  const deadlines = camps
    .filter((r) => r.data.date >= now && r.data.url)
    .sort((a, b) => a.data.date.localeCompare(b.data.date));
  const activities = [...upcoming, ...deadlines].slice(0, 3);
  return (
    <main id="main" tabIndex={-1}>
      <section className="hero">
        <img
          className="campus-photo"
          fetchPriority="high"
          src={site.image || "/school.png"}
          alt=""
        />
        {site.video && (
          <CoverVideo
            key={site.video}
            src={site.video}
            poster={site.image || "/school.png"}
          />
        )}
        <div className="hero-copy">
          <Insignia site={site} />
          <div className="hero-kicker">Student Council · NTUN</div>
          <h1>{site.headline?.trim() || "Your Voice.\nOur School."}</h1>
          <p>
            {site.hero || site.title} {site.school}
            <br />
            {site.body}
          </p>
          <div className="hero-buttons">
            <a
              className="pill primary"
              href="#hub"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                const hub = document.getElementById("hub");
                history.replaceState(history.state, "", "#hub");
                hub?.focus({ preventScroll: true });
                hub?.scrollIntoView({
                  behavior: matchMedia("(prefers-reduced-motion: reduce)")
                    .matches
                    ? "instant"
                    : "smooth",
                });
              }}
            >
              สำรวจกิจกรรม <ArrowRight size={17} />
            </a>
            <Link className="pill" href="/calendar">
              ปฏิทินกิจกรรมทั้งหมด
            </Link>
            <Link className="pill" href="/policies">
              บริการนักเรียน <ArrowRight size={16} />
            </Link>
            <MessageButton line={line} label="คอมมูนิตี้นักเรียน" />
          </div>
        </div>
      </section>
      <div id="hub" tabIndex={-1}>
        <Latest news={news} />
        <section>
          <Heading
            label="Upcoming"
            title="กิจกรรมที่กำลังจะมาถึง"
            href="/policies/portfolio-camp#camps"
          >
            กิจกรรมในโรงเรียน ค่าย และการแข่งขันที่ยังเปิดรับสมัคร
          </Heading>
          <div className="activities">
            {activities.map(({ id, kind, data: d }) => {
              const camp = kind === "camp";
              return (
                <Link
                  href={camp ? d.url : "/calendar#" + d.date}
                  target={camp ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  key={id}
                >
                  <small>
                    {camp ? "ปิดรับ " : ""}
                    {dateText(d.date)}
                  </small>
                  <h3>{d.title}</h3>
                  <ArrowUpRight size={18} />
                </Link>
              );
            })}
            {!activities.length && <p>ยังไม่มีกิจกรรมที่กำหนดวันไว้</p>}
          </div>
          <Link className="hub-more" href="/policies/portfolio-camp#camps">
            ดูค่ายและการแข่งขันทั้งหมด <ArrowRight size={15} />
          </Link>
        </section>
        <Surveys guest={role === "guest"} />
        <section>
          <Heading
            label="Academic Calendar"
            title="ปฏิทินการศึกษา"
            href="/calendar"
          >
            วันหยุด วันสอบ และกิจกรรมโรงเรียน เลือกวันที่เพื่อดูรายละเอียด
          </Heading>
          <Calendar compact rows={events} />
          <Link className="hub-more" href="/calendar">
            เปิดปฏิทินฉบับเต็ม <ArrowRight size={15} />
          </Link>
        </section>
        <Contact line={line} />
      </div>
    </main>
  );
}
