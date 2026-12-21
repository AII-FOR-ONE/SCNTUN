// Rebuild the policy view from source on the v63 production client.
// The v63 adapter supplies the shared CSS module and component compiler.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createHash } from "node:crypto";
const { addon, marker } = JSON.parse(
  execFileSync(process.execPath, ["scripts/policy-groups.mjs"], {
    encoding: "utf8",
  }),
);
const release = "scntun-site/portraits-31a737f7-v1/app.js";
const worker = [
  ["motion=policy-groups-3bfdc6fa-v2", "motion=portraits-31a737f7-v1"],
  ["scntun-site/policy-groups-3bfdc6fa-v2/app.js", release],
];
const client = [
  // Rl is the current tab's previously authenticated role and public rows.
  // Render the editor immediately while gc still fetches /admin without caching.
  // Privileged queries and writes continue through the existing authenticated API.
  [
    'if(!e&&a&&Rl&&Rl.role!=="guest"){br={...Rl,route:"admin",extra:{...Rl.extra,pendingAdmin:true}};uh()}',
    'if(!e&&a&&Rl&&!Rl.extra.error&&Sl.includes(Rl.role)&&Rl.role!=="student"){br={...Rl,route:"admin"};uh()}',
  ],
  [
    'r.pendingAdmin?A.jsx("div",{role:"status",className:"panel","aria-busy":true,children:"กำลังตรวจสอบสิทธิ์และโหลดข้อมูลผู้ดูแล…"}):A.jsx(I0,{extra:r,role:t,rows:e,years:o})',
    "A.jsx(I0,{extra:r,role:t,rows:e,years:o},t)",
  ],
];
function patch(source, changes) {
  for (const [before, after] of changes) {
    if (source.split(before).length !== 2)
      throw Error("Unexpected v63 base: " + before);
    source = source.replace(before, () => after);
  }
  return source;
}
// f0 is the directory's existing portrait renderer. Keep picker thumbnails small.
const view = patch(addon, [
  [
    "Qt.createElement(Portrait, { key: member.id, member: member })",
    'Qt.createElement("div",{key:member.id,className:styles.portrait},Qt.createElement(f0,{src:member.data.image,name:member.data.title,zoom:member.data.zoom}))',
  ],
]);
const [serverPath, clientPath] = process.argv.slice(2);
if (serverPath && clientPath) {
  const source = fs.readFileSync(clientPath, "utf8");
  if (
    createHash("sha256").update(source).digest("hex") !==
    "f8a6fda3993038be53865ca880b0677ac20bf2341bc230ccc472ee35c1acd66c"
  )
    throw Error("v63 client required");
  fs.writeFileSync(
    serverPath + ".v64.mjs",
    patch(fs.readFileSync(serverPath, "utf8"), worker),
  );
  fs.writeFileSync(
    clientPath + ".v64.mjs",
    patch(source.split(marker)[0], client) + view,
  );
} else
  console.log(
    JSON.stringify({
      release,
      client,
      worker,
      marker,
      view,
      patch: patch.toString(),
    }),
  );
