import * as db from "./client.js";
import {
  school,
  services,
  labels,
  themes,
  grade,
  esc,
  safe,
  settings,
} from "./data.js";
import { dashboard, editor, postForm, bindAdmin } from "./manage.js";
const app = document.querySelector("#app");
const live = () => db.entries().filter((x) => x.published);
let err = "",
  tab = "",
  route = "",
  air = null;
const empty = (t) => '<p class="empty">' + esc(t) + "</p>";
const btn = (t, url) => '<a class="btn" href="' + url + '">' + esc(t) + "</a>";
export function note(t) {
  document.querySelector("#notice").textContent = t;
  clearTimeout(note.timer);
  note.timer = setTimeout(
    () => (document.querySelector("#notice").textContent = ""),
    4500,
  );
}
export function media(v) {
  return /^\/media\/[0-9a-f-]{36}$/.test(v || "") ||
    (db.demo &&
      /^data:(image\/(jpeg|png)|application\/pdf);base64,/.test(v || ""))
    ? esc(v)
    : "";
}
function links(v) {
  return safe(v.url)
    ? '<a class="btn light" target="_blank" rel="noopener noreferrer" href="' +
        safe(v.url) +
        '">' +
        (v.kind === "camp" ? "ดูรายละเอียด / สมัคร →" : "เปิดลิงก์ →") +
        "</a>"
    : "";
}
function item(v) {
  const m = media(v.media);
  const file = m
    ? v.kind === "sheet" || v.kind === "portfolio"
      ? '<a class="btn light" href="' +
        m +
        '" target="_blank" rel="noopener">เปิดไฟล์ →</a>'
      : '<img loading="lazy" class="media" alt="' +
        esc(v.title) +
        '" src="' +
        m +
        '">'
    : "";
  if (v.kind === "quiz") {
    let [q, ...a] = v.body.split("\n");
    const correct = a.findIndex((x) => x.startsWith("*"));
    return (
      '<article class="card"><small>' +
      esc(v.category) +
      "</small><h3>" +
      esc(v.title) +
      "</h3><p>" +
      esc(q) +
      '</p><div class="actions">' +
      a
        .map(
          (x, i) =>
            '<button class="light" data-answer="' +
            (i === correct) +
            '">' +
            esc(x.replace(/^\*/, "")) +
            "</button>",
        )
        .join("") +
      '</div><output aria-live="polite"></output></article>'
    );
  }
  if (v.kind === "page") {
    const layout =
      { บทความ: "article", โปสเตอร์: "poster", ภาพคู่ข้อความ: "split" }[
        v.category
      ] || "article";
    return (
      '<article class="panel custom ' +
      layout +
      '">' +
      file +
      "<div><h1>" +
      esc(v.title) +
      '</h1><p style="white-space:pre-line">' +
      esc(v.body) +
      "</p>" +
      links(v) +
      "</div></article>"
    );
  }
  return (
    '<article class="card">' +
    file +
    "<small>" +
    esc(v.category) +
    "</small><h3>" +
    esc(v.title) +
    '</h3><p style="white-space:pre-line">' +
    esc(v.body) +
    "</p>" +
    links(v) +
    "</article>"
  );
}
const lookup = (k) => live().filter((x) => x.kind === k);
function listing(k) {
  const vals = lookup(k);
  if (!vals.length) return empty("ยังไม่มี" + labels[k] + "ที่เผยแพร่");
  let cats = [...new Set(vals.map((v) => v.category).filter(Boolean))];
  return (
    (cats.length
      ? '<label>เลือกหมวด / วิชา / อาคารและชั้น<select id="filter"><option value="">ทั้งหมด</option>' +
        cats.map((c) => "<option>" + esc(c) + "</option>").join("") +
        "</select></label>"
      : "") +
    '<div class="grid" id="items">' +
    vals.map(item).join("") +
    "</div>"
  );
}
function serviceCards() {
  return (
    '<div class="grid">' +
    services
      .map(
        ([key, name, desc, art, t]) =>
          '<a class="card service reveal" href="#' +
          key +
          '"><div class="art" aria-hidden="true" style="--t:' +
          t +
          '"><strong>' +
          art +
          '</strong></div><div class="cardcopy"><b>→</b><h3>' +
          name +
          "</h3><p>" +
          desc +
          "</p></div></a>",
      )
      .join("") +
    "</div>"
  );
}
function airText() {
  return Number.isFinite(air?.pm2_5)
    ? air.pm2_5 + " µg/m³"
    : "ยังไม่มีค่าล่าสุด";
}
function calculate() {
  return (
    '<div class="panel"><h2>ปลายภาคต้องได้เท่าไร?</h2><p>ใช้คะแนนถ่วงน้ำหนักเต็ม 100 ตามเกณฑ์ของวิชานั้น</p><form id="calc">' +
    [
      ["score", "คะแนนเก็บที่ได้แล้ว", 52],
      ["final", "คะแนนเต็มปลายภาค", 30],
      ["target", "คะแนนรวมเป้าหมาย", 80],
    ]
      .map(
        ([id, t, v]) =>
          "<label>" +
          t +
          '<input type="number" min="0" max="100" step="any" id="' +
          id +
          '" value="' +
          v +
          '"></label>',
      )
      .join("") +
    '<output aria-live="polite"></output></form></div>'
  );
}
function airPage() {
  const n = air?.european_aqi;
  const advice = !Number.isFinite(n)
    ? "รอข้อมูลดัชนีอากาศก่อนวางแผนกิจกรรมกลางแจ้ง"
    : n <= 40
      ? "อากาศอยู่ในช่วงดีถึงปานกลางตามดัชนียุโรป หากมีอาการระคายเคืองให้พักในอาคาร"
      : n <= 60
        ? "ผู้ที่ไวต่อฝุ่นควรลดกิจกรรมหนักกลางแจ้ง และเตรียมหน้ากากกรองฝุ่นที่กระชับ"
        : "ลดกิจกรรมกลางแจ้ง เลือกพื้นที่อากาศสะอาด และสวมหน้ากากกรองฝุ่นที่กระชับเมื่อออกนอกอาคาร";
  return (
    '<section class="panel"><small>PM2.5 · บริเวณโรงเรียน</small><h2 data-air>' +
    airText() +
    "</h2><p>" +
    advice +
    "</p><p>ค่าประมาณจากแบบจำลอง Open-Meteo และ CAMS ที่พิกัด 13.7766, 100.6953" +
    (air?.time ? " · " + esc(air.time.replace("T", " ")) + " น. เวลาไทย" : "") +
    '</p><a href="https://open-meteo.com/en/docs/air-quality-api">แหล่งข้อมูล →</a></section>'
  );
}
export function render() {
  const site = lookup("site")[0],
    cfg = settings(site),
    name = site?.title || school;
  const theme = themes[site?.category] || themes["ปกติ"];
  document.documentElement.style.setProperty(
    "--hero",
    /^#[0-9a-f]{6}$/i.test(cfg.hero) ? cfg.hero : theme[0],
  );
  document.documentElement.style.setProperty(
    "--accent",
    /^#[0-9a-f]{6}$/i.test(cfg.accent) ? cfg.accent : theme[1],
  );
  document.querySelector("#foot").textContent = name;
  document.querySelector("#mark").innerHTML = media(site?.media)
    ? '<img alt="" src="' + media(site.media) + '">'
    : "N";
  const r = location.hash.slice(1) || "home";
  if (route !== r) {
    tab = "";
    route = r;
    window.scrollTo(0, 0);
  }
  let html = "";
  let k = "";
  const svc = services.find((s) => s[0] === r);
  if (r === "home") {
    html =
      '<section class="hero"><div class="orb" aria-hidden="true"><i class="planet"></i><span class="star">✦</span></div>' +
      (safe(cfg.cover)
        ? '<img class="cover" alt="" src="' + safe(cfg.cover) + '">'
        : "") +
      '<div><span class="kicker">NTUN / STUDENT STATION</span><h1>' +
      (cfg.heroTitle ? esc(cfg.heroTitle) : "สถานี<em>นักเรียน</em>") +
      "</h1><p>" +
      esc(cfg.subtitle || name) +
      "</p>" +
      btn("สำรวจบริการ  ↓", "#services") +
      '</div></section><div class="strip"><span>' +
      esc(cfg.status || "เว็บต้นแบบของทีมผู้สมัครสภานักเรียน") +
      '</span><a href="#air"><b>PM2.5</b> · <span data-air>' +
      airText() +
      '</span> →</a></div><div class="heading"><h2>บริการนักเรียน</h2></div>' +
      serviceCards();
  } else if (r === "services") {
    html = "<h1>บริการนักเรียน</h1><br>" + serviceCards();
  } else if (svc) {
    html = "<h1>" + svc[1] + "</h1><p>" + svc[2] + "</p>";
    const keys = {
      study: ["calc", "sheet", "quiz"],
      portfolio: ["portfolio", "camp"],
      board: ["lost", "found", "team"],
      campus: ["map", "game"],
    }[r];
    if (keys) {
      k = keys.includes(tab) ? tab : keys[0];
      html +=
        '<div class="tabs">' +
        keys
          .map(
            (v) =>
              '<button aria-pressed="' +
              (k === v) +
              '" data-tab="' +
              v +
              '">' +
              (labels[v] || "คำนวณคะแนน") +
              "</button>",
          )
          .join("") +
        "</div>" +
        (k === "calc" ? calculate() : listing(k));
      if (r === "board") html += postForm(k);
      if (k === "game" && !lookup(k).length)
        html += "<p>ทีมกำลังเตรียมแมป Roblox สำหรับนักเรียนใหม่</p>";
    } else html += airPage();
  } else if (r === "people" || r === "contact") {
    k = r === "people" ? "person" : "contact";
    html = "<h1>" + labels[k] + "</h1>" + listing(k);
  } else if (r === "admin") html = dashboard();
  else if (r.startsWith("edit/")) html = editor(r.slice(5));
  else {
    let page = lookup("page").find((v) => r === "page/" + v.id);
    html = page ? item(page) : empty("ไม่พบหน้านี้");
  }
  if (["home", "services"].includes(r) && lookup("page").length)
    html +=
      '<div class="heading"><h2>หน้าเพิ่มเติม</h2></div><div class="actions">' +
      lookup("page")
        .map((p) => btn(p.title, "#page/" + p.id))
        .join("") +
      "</div>";
  app.innerHTML =
    (db.demo
      ? '<div class="strip">โหมดทดลอง · ข้อมูลบันทึกเฉพาะเบราว์เซอร์นี้ <button id="exit">ออกจากโหมดทดลอง</button></div>'
      : "") +
    (err ? empty(err) : "") +
    (r === "home"
      ? ""
      : '<a class="back" href="#home">← กลับสถานีนักเรียน</a>') +
    '<div class="rise">' +
    html +
    "</div>";
  document.querySelectorAll("[data-tab]").forEach(
    (b) =>
      (b.onclick = () => {
        tab = b.dataset.tab;
        render();
      }),
  );
  document
    .querySelectorAll("[data-answer]")
    .forEach(
      (b) =>
        (b.onclick = () =>
          (b.closest("article").querySelector("output").textContent =
            b.dataset.answer === "true" ? "ถูกต้อง" : "ยังไม่ถูก ลองอีกครั้ง")),
    );
  const filter = document.querySelector("#filter");
  if (filter)
    filter.onchange = () => {
      document
        .querySelectorAll("#items>article")
        .forEach(
          (el, i) =>
            (el.hidden =
              !!filter.value && lookup(k)[i].category !== filter.value),
        );
    };
  const f = document.querySelector("#calc");
  if (f) {
    f.onsubmit = (e) => e.preventDefault();
    f.oninput = () =>
      (f.querySelector("output").textContent = grade(
        ...["score", "final", "target"].map(
          (x) => f.querySelector("#" + x).valueAsNumber,
        ),
      ));
    f.oninput();
  }
  bindAdmin();
  if (document.querySelector("#exit"))
    document.querySelector("#exit").onclick = db.logout;
}
addEventListener("hashchange", render);
render();
db.init()
  .catch(() => (err = "โหลดข้อมูลส่วนกลางไม่สำเร็จ ลองโหลดหน้าใหม่อีกครั้ง"))
  .finally(render);
function refreshAir() {
  if (document.hidden) return;
  fetch("/api/air")
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      air = j;
      if (route === "air") render();
      else
        document
          .querySelectorAll("[data-air]")
          .forEach((el) => (el.textContent = airText()));
    })
    .catch(() => {});
}
refreshAir();
setInterval(refreshAir, 600000);
document.addEventListener("visibilitychange", refreshAir);
