import { publicOrigin, loginOrigin, shareTags } from "../../app/share";
import { generateQuiz } from "../../app/quiz-generator";
import { can } from "../../app/model";
import { GET as board } from "../../app/api/board/route";
import { discover } from "./discover.mjs";
import { shell } from "./shell.mjs";
import { scope, db, identity } from "./server";
import { POST as manage } from "../../app/api/manage/route";
import { POST as sign } from "../../app/api/upload/presign/route";
import { routes } from "./routes.mjs";
import { pageData, readRevision } from "../../app/page-data";
import { conditions } from "../../app/weather";
import schema from "../../supabase/schema.sql";
const headers = {
  "cache-control": "private,no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "content-security-policy":
    "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; script-src 'self'",
  "x-robots-tag": "noindex, nofollow",
};
const prefix = "scntun-site/" + release + "/";
// Only anonymous, non-personalized responses are shared between visitors.
async function cached(url, seconds, ctx, run) {
  const key = new Request(url);
  const cache = caches.default;
  try {
    const hit = await cache.match(key);
    if (hit) {
      // The Worker cache key includes the route. The browser only sees /api/page.
      const outbound = new Headers(hit.headers);
      outbound.set("cache-control", "private,no-store");
      return new Response(hit.body, { headers: outbound });
    }
  } catch {}
  const response = await run();
  if (response.ok) {
    const h = new Headers(response.headers);
    h.set("cache-control", "public, max-age=" + seconds);
    ctx.waitUntil(
      cache
        .put(key, new Response(response.clone().body, { headers: h }))
        .catch(() => {}),
    );
  }
  return response;
}
async function handle(req, env, ctx) {
  const path = new URL(req.url).pathname.replace(/\/$/, "") || "/";
  if (path === "/festival")
    return Response.redirect(new URL("/#hub", req.url).href, 302);
  if (req.method === "POST") {
    if (
      req.headers.has("origin") &&
      req.headers.get("origin") !== new URL(req.url).origin
    )
      return new Response(null, { status: 403 });
    if (path === "/api/practice") {
      const actor = await identity();
      if (!actor || !can(actor.role, "sheet")) return new Response(null, { status: 403 });
      return generateQuiz(req, (model, input) => env.AI.run(model, input));
    }
    if (path === "/api/upload/presign") return sign(req);
    if (path === "/api/manage") {
      const copy = new Request(req);
      copy.headers.set(
        "x-vercel-forwarded-for",
        req.headers.get("cf-connecting-ip") || "unknown",
      );
      return manage(copy);
    }
  }
  if (!["GET", "HEAD"].includes(req.method))
    return new Response(null, { status: 405 });
  if (path === "/api/cron/keep-alive") {
    const { error } = await db().from("years").select("year").limit(1);
    return Response.json(
      { ok: !error },
      { status: error ? 503 : 200, headers },
    );
  }
  if (path === "/api/staff" || path === "/api/student") {
    const user = await identity();
    // identity has verified Google, the profile role and the student domain.
    const staff = user && user.role !== "student";
    if (!user || (path === "/api/staff" && !staff))
      return new Response(null, { status: 403, headers });
    return new Response(null, {
      status: 204,
      headers: { ...headers, "X-Portal-Access": staff ? "staff" : "student" },
    });
  }
  if (path === "/api/board") {
    const url = new URL(req.url);
    url.searchParams.set("_v", release);
    if (url.searchParams.has("q")) return board(req);
    return cached(
      url.toString(),
      url.searchParams.has("thread") ? 1 : 6,
      ctx,
      () => board(req),
    );
  }
  if (path === "/api/discover")
    return Response.json(await discover(env.FILES, ctx), { headers });
  if (path === "/api/conditions")
    return Response.json(await conditions(), { headers });
  if (path === "/api/page") {
    const route = (req.headers.get("x-route") || "/").replace(/\/$/, "") || "/";
    if (!routes.includes(route)) return new Response(null, { status: 404 });
    if (
      route !== "/admin" &&
      !req.headers.has("authorization") &&
      req.headers.get("x-weather") === "separate"
    ) {
      const url = new URL(req.url);
      const version = await readRevision();
      url.search = "?v=" + release + "&version=" + (version || "") + "&route=" + encodeURIComponent(route);
      return cached(url.toString(), 25, ctx, async () => {
        const { ready, ...props } = await pageData(route.slice(1), false, version);
        return Response.json(props, { headers });
      });
    }
    const { ready, ...props } = await pageData(
      route.slice(1),
      req.headers.get("x-weather") !== "separate",
    );
    if (route === "/admin" && props.role === "super_admin" && !ready)
      props.extra.sql = schema;
    return Response.json(props, { headers });
  }
  // Supabase allows the original callback. Return only its PKCE code to
  // the fixed Pages origin where this browser created the verifier.
  if (path === "/auth/callback") {
    const url = new URL(req.url);
    if (url.origin === loginOrigin && url.searchParams.get("via") === "pages") {
      const dest = new URL("/auth/callback", publicOrigin);
      dest.searchParams.set(url.searchParams.has("admin") ? "admin" : "student", "1");
      const code = url.searchParams.get("code");
      if (code) dest.searchParams.set("code", code);
      return new Response(null, {status: 302, headers: {...headers, location: dest.href}});
    }
  }
  if (routes.includes(path) || path === "/auth/callback") {
    return new Response(
      '<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
        shareTags(path) +
        '<link rel="stylesheet" href="/app.css?v=' +
        release +
        '&amp;motion=fade-up-v1"><script type="module" src="/app.js?v=' +
        release +
        '&amp;motion=portfolio-books-v2"></script></head><body style="font-family:Anuphan,sans-serif">' +
        shell +
        "</body></html>",
      { headers: { ...headers, "content-type": "text/html;charset=utf-8" } },
    );
  }
  if (
    [
      "/app.css",
      "/app.js",
      "/school.png",
      "/scntun-home.jpg",
      "/campus-wide.jpg",
      "/campus-tall.jpg",
      "/campus-access-wide.jpg",
      "/campus-access-tall.jpg",
      "/ntun-2565.pdf",
      "/pdf.min.mjs",
      "/pdf.worker.min.mjs",
      "/school-crest.png",
      "/phra-kiao.jpg",
    ].includes(path) ||
    /^\/(?:bundle-[A-Z0-9]+\.js|floor-[1-3][1-7]\.png)$/.test(path) ||
    /^\/_next\/static\/media\/[\w.-]+\.woff2$/.test(path)
  ) {
    // Identical PDF.js, font and school assets can share an R2 release.
    const base =
      env.STATIC_ASSET_RELEASE && !["/app.css", "/app.js", "/scntun-home.jpg"].includes(path)
        ? "scntun-site/" + env.STATIC_ASSET_RELEASE + "/"
        : prefix;
    const file = await env.FILES.get(base + path.slice(1));
    if (file) {
      const h = new Headers({
        "cache-control": "public,max-age=3600",
        "x-content-type-options": "nosniff",
      });
      file.writeHttpMetadata(h);
      if (path === "/app.css") h.set("content-type", "text/css;charset=utf-8");
      if (path === "/app.js")
        h.set("content-type", "application/javascript;charset=utf-8");
      h.set("etag", file.httpEtag);
      return new Response(req.method === "HEAD" ? null : file.body, {
        headers: h,
      });
    }
  }
  return new Response("ไม่พบหน้านี้", { status: 404 });
}
export default {
  async fetch(req, env, ctx) {
    try {
      return await scope.run(req, () => handle(req, env, ctx));
    } catch {
      return new Response("Service unavailable", { status: 503, headers });
    }
  },
  async scheduled(event, env, ctx) {
    if (event.cron === "0 17 * * *") {
      await db().rpc("clean_community").throwOnError();
      return;
    }
    if (event.cron === "17 * * * *") {
      await Promise.all([
        discover(env.FILES, ctx, true),
        db().rpc("clean_community").throwOnError(),
      ]);
      return;
    }
    await db().from("years").select("year").limit(1).throwOnError();
  },
};
