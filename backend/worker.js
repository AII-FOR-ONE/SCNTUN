const kinds = new Set(["lost", "found", "team"]);
const cols = "id,kind,title,category,body,url,media,published,created_at";
const json = (v, status = 200, headers = {}) =>
  Response.json(v, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
async function upstream(env, path, req, method = "GET", body) {
  const token = req.headers.get("Authorization");
  const headers = {
    apikey: env.SUPABASE_PUBLISHABLE_KEY,
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = token;
  return fetch(env.SUPABASE_URL + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
async function cached(req, ctx, seconds, fn) {
  const cache = globalThis.caches?.default;
  if (cache) {
    const hit = await cache.match(req);
    if (hit) return hit;
  }
  const response = await fn();
  if (response.ok) {
    response.headers.set("Cache-Control", "public, max-age=" + seconds);
    if (cache) ctx.waitUntil(cache.put(req, response.clone()));
  }
  return response;
}
async function api(req, env, ctx) {
  const u = new URL(req.url),
    p = u.pathname,
    m = req.method;
  const authed = !!req.headers.get("Authorization");
  if (m !== "GET" && req.headers.get("Origin") !== u.origin)
    return json({ error: "Origin" }, 403);
  if (p === "/api/config")
    return json({ url: env.SUPABASE_URL, key: env.SUPABASE_PUBLISHABLE_KEY });
  if (p === "/api/air")
    return cached(req, ctx, 600, async () => {
      let r = await fetch(
        "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=13.7766&longitude=100.6953&current=pm2_5,european_aqi&timezone=Asia%2FBangkok",
        { signal: AbortSignal.timeout(8000) },
      );
      if (!r.ok) return json({ error: "ยังโหลดค่าฝุ่นไม่ได้" }, 503);
      let { current } = await r.json();
      return json(current);
    });
  if (p === "/api/entries" && m === "GET") {
    let offset = Math.max(
      0,
      Number.parseInt(u.searchParams.get("offset")) || 0,
    );
    let query = new URLSearchParams({
      select: cols,
      order: "created_at.desc,id.desc",
      limit: "100",
      offset: String(offset),
    });
    if (u.searchParams.has("kind"))
      query.set("kind", "eq." + u.searchParams.get("kind"));
    if (!authed) query.set("published", "eq.true");
    const read = async () => {
      const r = await upstream(env, "/rest/v1/ntun_entries?" + query, req);
      return r.ok
        ? json(await r.json())
        : json({ error: "โหลดข้อมูลไม่ได้" }, 503);
    };
    return authed ? read() : cached(req, ctx, 30, read);
  }
  if (p.startsWith("/media/") && m === "GET") {
    const id = p.split("/")[2];
    if (!uuid.test(id) || p != "/media/" + id) return json({}, 404);
    const serve = async () => {
      const r = await upstream(
        env,
        "/rest/v1/ntun_entries?select=kind,media&id=eq." + id,
        req,
      );
      const item = r.ok ? (await r.json())[0] : null;
      if (item?.media !== p) return json({}, 404);
      const obj = await env.FILES.get(
        (kinds.has(item.kind) ? "board/" : "library/") + id,
      );
      if (!obj) return json({}, 404);
      return new Response(obj.body, {
        headers: {
          "Content-Type": obj.httpMetadata.contentType,
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'; sandbox",
          "Cache-Control": "private,no-store",
        },
      });
    };
    return authed ? serve() : cached(req, ctx, 30, serve);
  }
  if (!authed) return json({ error: "กรุณาเข้าสู่ระบบ" }, 401);
  const relay = async (r) =>
    r.ok
      ? json(
          r.status === 204 || r.headers.get("content-length") === "0"
            ? {}
            : await r.text().then((t) => (t ? JSON.parse(t) : {})),
        )
      : json({ error: "บันทึกไม่ได้ กรุณาตรวจสิทธิ์และข้อมูล" }, r.status);
  if (p === "/api/role")
    return relay(
      await upstream(env, "/rest/v1/rpc/ntun_role", req, "POST", {}),
    );
  if (p === "/api/members" && m === "POST")
    return relay(
      await upstream(
        env,
        "/rest/v1/rpc/ntun_members",
        req,
        "POST",
        await req.json(),
      ),
    );
  const id = p.split("/").pop();
  if (!uuid.test(id)) return json({}, 404);
  if (p === "/api/upload/" + id && m === "PUT") {
    const check = await upstream(
      env,
      "/rest/v1/rpc/ntun_uploadable",
      req,
      "POST",
      { entry_id: id },
    );
    const kind = check.ok ? await check.json() : null;
    if (!kind) return json({}, 403);
    const limit = 8 * 1024 * 1024;
    if (
      !req.headers.get("content-length") ||
      Number(req.headers.get("content-length")) > limit
    )
      return json({ error: "ไฟล์เกิน 8 MB" }, 413);
    const bytes = new Uint8Array(await req.arrayBuffer());
    if (bytes.length > limit) return json({}, 413);
    const sig = Array.from(bytes.slice(0, 8), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    const type = sig.startsWith("ffd8ff")
      ? "image/jpeg"
      : sig === "89504e470d0a1a0a"
        ? "image/png"
        : sig.startsWith("255044462d") && !kinds.has(kind)
          ? "application/pdf"
          : null;
    if (!type)
      return json({ error: "รองรับ JPG, PNG และ PDF เฉพาะคลังเอกสาร" }, 415);
    await env.FILES.put((kinds.has(kind) ? "board/" : "library/") + id, bytes, {
      httpMetadata: { contentType: type },
    });
    return json({});
  }
  if (p === "/api/entry/" + id) {
    let path = "/rest/v1/ntun_entries";
    if (m === "DELETE")
      return relay(await upstream(env, path + "?id=eq." + id, req, m));
    if (["POST", "PATCH"].includes(m)) {
      const v = await req.json();
      const data = Object.fromEntries(
        ["kind", "title", "body", "category", "media", "published", "url"].map(
          (k) => [k, v[k]],
        ),
      );
      if (data.media && data.media != "/media/" + id) return json({}, 400);
      if (m === "POST") data.id = id;
      else path += "?id=eq." + id;
      return relay(await upstream(env, path, req, m, data));
    }
  }
  return json({}, 404);
}
export default {
  async fetch(req, env, ctx) {
    try {
      return await api(req, env, ctx);
    } catch {
      return json({ error: "บริการเชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง" }, 503);
    }
  },
};
