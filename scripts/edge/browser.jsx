import { flushSync } from "react-dom";
import { installPull } from "./pull.mjs";
import { routes } from "./routes.mjs";

import { createRoot } from "react-dom/client";
import { createBrowserClient } from "@supabase/ssr";
import Portal from "../../app/portal";
const auth = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  // The callback below performs the PKCE exchange exactly once.
  { auth: { detectSessionInUrl: false } },
).auth;
const raw = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  if (
    typeof input === "string" &&
    [
      "/api/manage",
      "/api/upload/presign",
      "/api/page",
      "/api/staff",
      "/api/student",
    ].includes(input) &&
    init.credentials !== "omit"
  ) {
    const { data } = await auth.getSession();
    if (data.session)
      init = {
        ...init,
        headers: {
          ...init.headers,
          Authorization: "Bearer " + data.session.access_token,
        },
      };
  }
  return raw(input, init);
};

const root = createRoot(document.getElementById("app"));
const notice = document.getElementById("notice");
const indicator = document.getElementById("refresh");
const path = () => location.pathname.replace(/\/$/, "") || "/";
const showsWeather = () => ["/policies", "/policies/pm25"].includes(path());
let snapshot, current, pending, sky, weatherRequest;
let readAt = 0,
  skyAt = 0,
  view = 0;

function paint() {
  if (!current) return;
  const props =
    showsWeather() && sky
      ? {
          ...current,
          pm: sky.pm,
          extra: { ...current.extra, weather: sky.weather },
        }
      : current;
  flushSync(() => root.render(<Portal key={view} {...props} />));
}

// Weather has its own freshness interval. It never blocks the main page.
async function updateWeather(force) {
  if (!showsWeather() || (!force && Date.now() - skyAt < 300000)) return;
  if (weatherRequest) return weatherRequest;
  weatherRequest = (async () => {
    try {
      const res = await raw("/api/conditions", {
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) return;
      sky = await res.json();
      skyAt = Date.now();
      if (showsWeather()) paint();
    } catch {
      // Keep the last observation and its timestamp when offline.
    } finally {
      weatherRequest = undefined;
    }
  })();
  return weatherRequest;
}

async function load(force = false) {
  const target = path();
  const admin = target === "/admin";
  pending?.abort();
  const controller = new AbortController();
  pending = controller;
  if (notice) notice.hidden = true;
  const weather = updateWeather(force);
  // The public route payload is shared. Never reuse private admin fields.
  if (
    !force &&
    snapshot &&
    (!admin || (snapshot.role === "guest" && !snapshot.extra.error))
  ) {
    current = { ...snapshot, route: target.slice(1) };
    paint();
    if (Date.now() - readAt < 30000 && !admin) return;
  }
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const result = await fetch("/api/page", {
      cache: "no-store",
      headers: { "x-route": target, "x-weather": "separate" },
      signal: controller.signal,
    });
    if (!result.ok) throw new Error();
    const data = await result.json();
    if (pending !== controller || target !== path()) return;
    if (data.extra.error && snapshot && !admin) throw new Error();
    if (admin && data.role === "student") {
      location.replace("/");
      return;
    }
    snapshot = {
      rows: data.rows,
      years: data.years,
      role: data.role,
      extra: {
        boardCount: data.extra.boardCount || 0,
        error: data.extra.error,
      },
    };
    readAt = Date.now();
    current = { ...data, route: target.slice(1) };
    paint();
    if (force) await weather;
  } catch {
    if (pending === controller && notice) notice.hidden = false;
  } finally {
    clearTimeout(timeout);
  }
}

let routeMotion, routeRequest = 0, routeFallbackTimer;
function navigate(y) {
  // Preserve existing same-document news anchor behavior.
  if (y == null && path() === "/" && location.hash === "#hub" && current?.route === "") {
    document.getElementById("hub")?.scrollIntoView({ behavior: "instant" });
    return;
  }
  const token = ++routeRequest;
  const html = document.documentElement;
  const target = path();
  const animate = current && current.route !== target.slice(1) &&
    current.route !== "admin" && target !== "/admin" &&
    !html.classList.contains("changing-sky") &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  routeMotion?.skipTransition();
  routeMotion = undefined;
  clearTimeout(routeFallbackTimer);
  html.classList.remove("changing-route", "route-reveal-fallback");
  const commit = async () => {
    if (token !== routeRequest) return;
    view++;
    current = undefined;
    const loading = load();
    if (!current) await loading;
    if (token === routeRequest)
      window.scrollTo({ top: y ?? 0, behavior: "instant" });
  };
  const fallback = () => {
    if (animate) html.classList.add("route-reveal-fallback");
    void commit().finally(() => {
      if (token === routeRequest && animate)
        routeFallbackTimer = setTimeout(() => {
          if (token === routeRequest) html.classList.remove("route-reveal-fallback");
        }, 760);
    });
  };
  if (!animate || !document.startViewTransition) {
    fallback();
    return;
  }
  html.classList.add("changing-route");
  try {
    const transition = document.startViewTransition(commit);
    routeMotion = transition;
    transition.ready.catch(() => {});
    transition.updateCallbackDone.catch(() => {});
    const finish = () => {
      if (routeMotion === transition) {
        routeMotion = undefined;
        html.classList.remove("changing-route");
      }
    };
    transition.finished.then(finish, finish);
  } catch {
    html.classList.remove("changing-route");
    fallback();
  }
}
async function start() {
  if (path() === "/auth/callback") {
    const params = new URLSearchParams(location.search);
    const code = params.get("code");
    if (code) {
      const { error } = await auth.exchangeCodeForSession(code);
      if (!error) {
        const staff = params.has("admin");
        const response = await fetch(staff ? "/api/staff" : "/api/student");
        if (!response.ok) {
          await auth.signOut({ scope: "local" });
          location.replace(staff ? "/" : "/?auth=school");
          return;
        }
        location.replace(
          staff || response.headers.get("X-Portal-Access") === "staff"
            ? "/admin"
            : "/policies/community",
        );
        return;
      }
    }
    location.replace("/?auth=failed");
    return;
  }
  history.scrollRestoration = "manual";
  const initial = setTimeout(() => {
    if (indicator && !current)
      document.body.style.setProperty("--pull", "52px");
  }, 220);
  if (notice) notice.onclick = () => void load(true);
  await load();
  clearTimeout(initial);
  // Collapse the spinner before measuring the anchor, including on mobile Safari.
  const hub =
    path() === "/" &&
    location.hash === "#hub" &&
    document.getElementById("hub");
  if (hub && indicator) indicator.style.transition = "none";
  document.body.style.removeProperty("--pull");
  if (hub) hub.scrollIntoView({ behavior: "instant" });
  if (hub && indicator) indicator.style.removeProperty("transition");
  indicator?.setAttribute("aria-busy", "false");
  const refreshSky = () => {
    if (!document.hidden) void updateWeather(false);
  };
  setInterval(refreshSky, 60000);
  document.addEventListener("visibilitychange", refreshSky);
  installPull(() => load(true));
  window.addEventListener("scntun:refresh", () => {
    if (path() === "/admin") void load(true);
  });
  document.addEventListener("click", (event) => {
    const a = event.target.closest?.("a[href]");
    if (
      !a ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      a.hasAttribute("download") ||
      (a.target && a.target !== "_self")
    )
      return;
    const url = new URL(a.href);
    if (url.origin !== location.origin || !routes.includes(url.pathname))
      return;
    event.preventDefault();
    if (location.href !== url.href) {
      history.replaceState({ ...history.state, y: scrollY }, "");
      history.pushState(null, "", url);
    }
    navigate();
  });
  window.addEventListener("popstate", (e) => navigate(e.state?.y));
}
start().catch(() => {
  if (notice) {
    notice.hidden = false;
    notice.onclick = () => location.reload();
  }
});
