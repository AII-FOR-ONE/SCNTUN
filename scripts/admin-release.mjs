// Target only the Worker v59 and R2 council-89e0e1fb-v1 client pair.
// This generator emits a deployment delta and never sends data or credentials.
import fs from "node:fs";

const release = "scntun-site/admin-e5c6f48f-v1/app.js";
function patch(source, changes) {
  for (const [before, after] of changes) {
    if (source.split(before).length !== 2)
      throw Error("Unexpected base: " + before);
    source = source.replace(before, () => after);
  }
  return source;
}

function tabSetting(site, setSite) {
  const auto = [site.title, site.name].filter(Boolean).join(" ");
  const label = site.webTitle?.trim() || auto;
  return Qt.createElement(
    "div",
    {
      key: "webTitle",
      "data-section": 0,
      style: {
        gridColumn: "1 / -1",
        padding: "15px",
        borderRadius: 16,
        background: "var(--bg)",
        border: "1px solid var(--line)",
      },
    },
    Qt.createElement(
      "label",
      null,
      "ชื่อบนแท็บเบราว์เซอร์",
      Qt.createElement("input", {
        value: site.webTitle || "",
        placeholder: auto,
        onChange: (event) => setSite({ ...site, webTitle: event.target.value }),
        "aria-describedby": "tab-help",
      }),
    ),
    Qt.createElement(
      "p",
      { id: "tab-help", style: { fontSize: 14, margin: "8px 0" } },
      "เว้นว่างเพื่อเปลี่ยนตามชื่อสภาและชื่อย่อเมื่อเปลี่ยนรุ่น",
    ),
    Qt.createElement(
      "strong",
      {
        "aria-live": "polite",
        style: { display: "block", overflowWrap: "anywhere" },
      },
      (site.homeLabel || "หน้าแรก") + " · " + label,
    ),
    Qt.createElement(
      "button",
      {
        type: "button",
        className: "btn",
        disabled: !site.webTitle,
        onClick: () => setSite({ ...site, webTitle: "" }),
      },
      "ใช้ชื่อและรุ่นอัตโนมัติ",
    ),
  );
}

const client = [
  ["var MO=", tabSetting.toString() + "\nvar MO="],
  [
    'D.map(S=>{if(S==="practice")',
    'e==="site"&&u===0&&tabSetting(p,m),D.map(S=>{if(S==="webTitle"||S==="practice")',
  ],
  ["d.webTitle||d.title+", "d.webTitle?.trim()||d.title+"],
  // Respond to navigation immediately. Mount the editor only after fresh role verification.
  [
    'if(!e&&Rl&&(!a||Rl.role==="guest"&&!Rl.extra.error)',
    'if(!e&&a&&Rl&&Rl.role!=="guest"){br={...Rl,route:"admin",extra:{...Rl.extra,pendingAdmin:true}};uh()}if(!e&&Rl&&(!a||Rl.role==="guest"&&!Rl.extra.error)',
  ],
  [
    'a==="admin"&&n&&(0,A.jsx)(I0,{extra:r,role:t,rows:e,years:o})',
    'a==="admin"&&n&&(r.pendingAdmin?A.jsx("div",{role:"status",className:"panel","aria-busy":true,children:"กำลังตรวจสอบสิทธิ์และโหลดข้อมูลผู้ดูแล…"}):A.jsx(I0,{extra:r,role:t,rows:e,years:o}))',
  ],
];

// Read the same public data in parallel with authentication and the revision.
// Start private queries only after identity and permission checks have completed.
const worker = [
  ["motion=council-89e0e1fb-v1", "motion=admin-e5c6f48f-v1"],
  ['"scntun-site/council-89e0e1fb-v1/app.js"', JSON.stringify(release)],
  [
    "s={version:r||await ue()},[c,d]=await Promise.all([_(),",
    "s={},identityAndVersion=Promise.all([_(),r||ue(),",
  ],
  [
    '?W():null]),l=d?.pm??null;s.weather=d?.weather??null;let u=c?.role||"guest";try{let o=v(),[p,h,m]=await Promise.all([zt(f=>o.from("content")',
    '?W():null]);let u="guest",l=null;try{let o=v(),[[c,version,d],content]=await Promise.all([identityAndVersion,Promise.all([zt(f=>o.from("content")',
  ],
  [
    '.eq("status","approved").throwOnError()]);p.data.some(f=>f.id==="site")',
    '.eq("status","approved").throwOnError()]).catch(()=>null)]);u=c?.role||"guest";s.version=version;l=d?.pm??null;s.weather=d?.weather??null;if(!content)throw Error("content");let [p,h,m]=content;p.data.some(f=>f.id==="site")',
  ],
  [
    't==="admin"&&a&&(k(u,"analytics")&&(s.ticketCount=(await o.from("tickets").select("id",{head:!0,count:"exact"}).throwOnError()).count),k(u,"profiles")&&(s.invites=(await o.from("staff_invites").select("email,role,created").order("email").throwOnError()).data),k(u,"analytics")&&(s.students=(await o.from("profiles").select("*",{count:"exact",head:!0}).throwOnError()).count))',
    `t==="admin"&&a&&await Promise.all([
     k(u,"analytics")&&o.from("tickets").select("id",{head:true,count:"exact"}).throwOnError().then(x=>{s.ticketCount=x.count}),
     k(u,"profiles")&&o.from("staff_invites").select("email,role,created").order("email").throwOnError().then(x=>{s.invites=x.data}),
     k(u,"analytics")&&o.from("profiles").select("*",{head:true,count:"exact"}).throwOnError().then(x=>{s.students=x.count})
   ])`,
  ],
];
if (process.argv[2] === "--check") {
  for (const [file, delta] of [
    [process.argv[3], worker],
    [process.argv[4], client],
  ]) {
    fs.writeFileSync(
      file + ".admin.mjs",
      patch(fs.readFileSync(file, "utf8"), delta),
    );
  }
} else
  console.log(
    JSON.stringify({ release, worker, client, patch: patch.toString() }),
  );
