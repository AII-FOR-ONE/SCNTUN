// Guest and member home use the same cover. Only the signed-in branch mounts links.
export function createHome({ React, CouncilMark, SchoolMarks, Google, Arrow, Film, signIn }) {
  const h = React.createElement;
  const arrow = () => h(Arrow, { size: 18, "aria-hidden": true });
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function Headline({ text }) {
    const [first, ...rest] = (text?.trim() || "Your Voice.\nOur School.").split(/\r?\n/);
    return h("h1", { id: "campus-title" },
      h("span", null, first),
      rest.length > 0 && h("em", null, " ", rest.join("\n")));
  }

  function Entrance() {
    const [pending, setPending] = React.useState(false);
    const auth = new URLSearchParams(location.search).get("auth");
    const returning = sessionStorage.getItem("ntun-next");
    async function openGoogle() {
      if (pending) return;
      setPending(true);
      try { await signIn(); } finally { setPending(false); }
    }
    return h("div", { className: "campus-login" },
      h("button", { type: "button", className: "campus-primary", disabled: pending, onClick: openGoogle },
        h(Google), pending ? "กำลังเปิด Google…" : "เข้าสู่ระบบด้วย Google", arrow()),
      auth ? h("p", { role: "alert" }, auth === "school" ? "กรุณาใช้บัญชีโรงเรียนหรือบัญชีที่ได้รับสิทธิ์" : "เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง")
        : h("small", null, returning ? "เข้าสู่ระบบเพื่อกลับไปหน้าที่เลือก" : "ใช้บัญชี @ntun.ac.th หรือบัญชีที่ได้รับสิทธิ์"));
  }

  function Shortcuts({ line }) {
    function openNews(event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const hub = document.getElementById("hub");
      if (!hub) return;
      event.preventDefault();
      history.replaceState(history.state, "", "#hub");
      hub.focus({ preventScroll: true });
      hub.scrollIntoView({ behavior: reduced() ? "instant" : "smooth" });
    }
    return h("div", { className: "campus-actions", role: "navigation", "aria-label": "ทางลัดนักเรียน" },
      h("a", { href: "/policies", className: "campus-primary" }, "บริการนักเรียน", arrow()),
      h("a", { href: "/feedback#mine" }, "เรื่องของฉัน", arrow()),
      h("a", { href: "#hub", onClick: openNews }, "ข่าวและกิจกรรม"),
      h("a", { href: "/calendar" }, "ปฏิทิน"),
      h("a", line ? { href: line, target: "_blank", rel: "noopener noreferrer" }
        : { href: "/policies/community" }, line ? "LINE สภา" : "คอมมูนิตี้"));
  }

  function Cover({ site, guest = false, line }) {
    const image = site.image || "/school.png";
    return h("section", { className: "campus-cover", "aria-labelledby": "campus-title" },
      h("div", { className: "campus-image" },
        h("img", { src: image, alt: "", fetchPriority: "high", onError: ({currentTarget: img}) => {
          if (!img.src.endsWith("/school.png")) img.src = "/school.png";
        }}),
        !guest && site.video && h(Film, { src: site.video, poster: image, key: site.video })),
      guest && h("div", { className: "campus-mast" },
        h(CouncilMark, { logo: site.logo }), h("strong", null, "SCNTUN"), h(SchoolMarks, { site })),
      h("div", { className: "campus-copy" },
        !guest && h(SchoolMarks, { site }),
        h(Headline, { text: site.headline }),
        h("p", { className: "campus-name" }, site.hero || site.title, h("span", null, site.school)),
        site.body && h("p", { className: "campus-motto" }, site.body),
        guest ? h(Entrance) : h(Shortcuts, { line })));
  }

  function Welcome({ rows }) {
    const site = rows.find(row => row.id === "site")?.data || {};
    React.useEffect(() => { document.title = site.webTitle || "สภานักเรียน · SCNTUN"; }, [site.webTitle]);
    return h("div", { className: "page home campus-guest", style: { "--brand": site.color || "var(--navy)" } },
      h("main", { id: "main" }, h(Cover, { site, guest: true })));
  }
  return { Welcome, Cover };
}
