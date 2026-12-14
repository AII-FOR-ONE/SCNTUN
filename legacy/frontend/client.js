let cfg;
export let role = "guest",
  demo = false;
let token = "",
  records = [];
export const entries = () => records;
async function call(path, method = "GET", value) {
  const h = {};
  if (token) h.Authorization = "Bearer " + token;
  let body = value;
  if (value !== undefined && !(value instanceof Blob)) {
    h["Content-Type"] = "application/json";
    body = JSON.stringify(value);
  }
  const r = await fetch("/api/" + path, { method, headers: h, body });
  const j = await r.json();
  if (!r.ok) throw Error(j.error || "เชื่อมต่อไม่ได้");
  return j;
}
export async function init() {
  cfg = await call("config");
  demo = sessionStorage.ntunDemo === "yes";
  const u = new URL(location.href);
  if (u.searchParams.has("code")) {
    const code = u.searchParams.get("code"),
      verifier = sessionStorage.ntunVerifier;
    history.replaceState(null, "", "/#admin");
    delete sessionStorage.ntunVerifier;
    if (!verifier) throw Error("ลิงก์เข้าสู่ระบบหมดอายุ");
    const r = await fetch(cfg.url + "/auth/v1/token?grant_type=pkce", {
      method: "POST",
      headers: { apikey: cfg.key, "Content-Type": "application/json" },
      body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
    });
    if (!r.ok) throw Error("เข้าสู่ระบบไม่สำเร็จ");
    const j = await r.json();
    sessionStorage.ntunSession = JSON.stringify({
      token: j.access_token,
      until: Date.now() + j.expires_in * 1000,
    });
    demo = false;
    delete sessionStorage.ntunDemo;
  }
  const s = JSON.parse(sessionStorage.ntunSession || "{}");
  token = s.until > Date.now() ? s.token : "";
  role = demo ? "demo" : token ? await call("role") : "guest";
  await refresh();
}
export async function refresh() {
  if (demo) {
    records = JSON.parse(localStorage.ntunDrafts || "[]");
    return;
  }
  let all = [],
    page;
  do {
    page = await call("entries?offset=" + all.length);
    all.push(...page);
  } while (page.length === 100);
  records = all;
}
export async function login() {
  if (!cfg?.url || !cfg.key)
    throw Error("ยังไม่ได้เชื่อม Google Login ในเครื่องนี้");
  const v = crypto.randomUUID() + crypto.randomUUID();
  sessionStorage.ntunVerifier = v;
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(v),
  );
  const challenge = btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  const url = new URL(cfg.url + "/auth/v1/authorize");
  url.search = new URLSearchParams({
    provider: "google",
    redirect_to: location.origin + "/",
    code_challenge: challenge,
    code_challenge_method: "s256",
  });
  location.assign(url);
}
export function sandbox() {
  sessionStorage.ntunDemo = "yes";
  location.reload();
}
export function logout() {
  delete sessionStorage.ntunSession;
  delete sessionStorage.ntunDemo;
  location.reload();
}
export async function members(action, target = "", level = "") {
  return call("members", "POST", { action, target, level });
}
export async function remove(id) {
  if (demo) {
    records = records.filter((v) => v.id !== id);
    persist();
  } else {
    await call("entry/" + id, "DELETE");
    await refresh();
  }
}
function persist() {
  localStorage.ntunDrafts = JSON.stringify(records);
}
const staged = new WeakMap();
export async function save(data, file, form) {
  const old = records.find((v) => v.id === data.id);
  const id = data.id || staged.get(form) || crypto.randomUUID();
  let v = { ...data, id, media: old?.media || "" };
  if (file?.size > 8 * 1024 * 1024) throw Error("ไฟล์ต้องเล็กกว่า 8 MB");
  if (demo) {
    if (file?.size) {
      if (file.size > 1e6) throw Error("โหมดทดลองรองรับไฟล์ไม่เกิน 1 MB");
      v.media = await new Promise((resolve, reject) => {
        let r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = reject;
        r.readAsDataURL(file);
      });
    }
    const next = [v, ...records.filter((x) => x.id !== id)];
    localStorage.ntunDrafts = JSON.stringify(next);
    records = next;
    return;
  }
  if (file?.size) v.media = "/media/" + id;
  // Stage new files before publication. Student submissions always stay pending.
  if (file?.size) {
    if (!old && !staged.has(form)) {
      await call("entry/" + id, "POST", { ...v, published: false });
      staged.set(form, id);
    }
    await call("upload/" + id, "PUT", file);
    if (old || role !== "student") await call("entry/" + id, "PATCH", v);
  } else {
    if (staged.has(form)) throw Error("โปรดเลือกไฟล์เพื่อลองอัปโหลดอีกครั้ง");
    await call("entry/" + id, old ? "PATCH" : "POST", v);
  }
  staged.delete(form);
  await refresh();
}
export async function attachment(path) {
  if (demo) return path;
  const r = await fetch(path, {
    headers: { Authorization: "Bearer " + token },
  });
  if (!r.ok) throw Error("ไม่พบไฟล์แนบ");
  return URL.createObjectURL(await r.blob());
}
