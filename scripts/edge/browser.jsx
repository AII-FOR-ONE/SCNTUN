import { createRoot } from "react-dom/client";
import { createBrowserClient } from "@supabase/ssr";
import Portal from "../../app/portal";
const auth = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
).auth;
const raw = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  if (
    typeof input === "string" &&
    ["/api/manage", "/api/upload/presign", "/api/page"].includes(input) &&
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
async function start() {
  if (location.pathname === "/auth/callback") {
    const params = new URLSearchParams(location.search);
    const { data } = await auth.getSession();
    if (!data.session && params.get("code"))
      await auth.exchangeCodeForSession(params.get("code"));
    const logged = (await auth.getSession()).data.session;
    location.replace(
      logged ? (params.has("admin") ? "/admin" : "/") : "/?auth=failed",
    );
    return;
  }
  const result = await fetch("/api/page", {
    headers: { "x-route": location.pathname },
  });
  if (!result.ok) throw new Error();
  createRoot(document.getElementById("app")).render(
    <Portal {...await result.json()} />,
  );
}
start().catch(() => {
  document.getElementById("app").innerText =
    "โหลดหน้าเว็บไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";
});
