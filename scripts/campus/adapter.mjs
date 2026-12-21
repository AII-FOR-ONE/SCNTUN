// All names from the legacy v73 bundle live here. Replace this boundary when the
// original portal source is restored. Do not edit a deployed bundle by hand.
export function buildCampus(files, components, styles) {
  const revision = "campus-5db4848a-v1";
  const old = "identity-c096b1df-v2";
  function replace(text, start, value, end) {
    const i = text.indexOf(start);
    const j = end ? text.indexOf(end, i + start.length) : i + start.length;
    if (i < 0 || text.lastIndexOf(start) !== i || j < 0) throw Error("Expected v73 anchor " + start);
    return text.slice(0, i) + value + text.slice(j);
  }
  let server = files["worker.mjs"], client = files["app.js"];
  for (const asset of ["app.js", "app.css"]) {
    server = replace(server, asset + "?v=" + old, asset + "?v=" + revision);
    server = replace(server, old + "/" + asset, revision + "/" + asset);
  }
  const { createHome, createAirPanel, airIndex } = components;
  server = replace(server, "let airCache,airPending;", airIndex.toString() + `
    async function W() {
      const local = await scLocalWeather();
      const pm = local.pm;
      return { ...local, pm: pm ? { ...pm, aqi: airIndex(pm) } : null };
    }
  `, "async function scVerifiedUser()");
  client = replace(client, "function scAir({pm})", `
    const campusHome = (${createHome.toString()})({
      React: Qt, CouncilMark: OO, SchoolMarks: jI, Google: _0,
      Arrow: Ut, Film: IO, signIn: vr
    });
    const scAir = (${createAirPanel.toString()})(Qt);
  `, "(function edgeGuard()");
  client = replace(client, 'e.role==="guest"?scWelcome:E0', 'e.role==="guest"?campusHome.Welcome:E0');
  client = replace(client, '(0,P.jsxs)("section",{className:"hero",children:',
    'P.jsx(campusHome.Cover,{site:e,line:l}),', '(0,P.jsxs)("div",{id:"hub"');
  client = replace(client, "i.defaultPrevented||o||i.touches.length",
    'i.defaultPrevented||o||i.target.closest(".campus-guest")||i.touches.length');
  // Replacing the old guest-only stylesheet avoids competing viewport rules.
  const sheet = files["app.css"];
  const cut = sheet.indexOf(".page.home.sc-entry{");
  if (cut < 0 || !sheet.trimEnd().endsWith("transform:none!important}}")) throw Error("Unexpected CSS tail");
  return { "worker.mjs": server, "app.js": client, "app.css": sheet.slice(0, cut) + styles };
}
