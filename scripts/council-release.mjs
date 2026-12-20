// Build a delta for the separate SCNTUN production Worker (89e0e1fb) and
// R2 scntun-site/v1797750934830/app.js. Never replace the original R2 object.
// Run from the repo root. Pass --check <worker.mjs> <app.js> for a dry run.
import ts from "typescript";
import fs from "node:fs";

const read = (file) => fs.readFileSync(file, "utf8");
const js = (source) =>
  ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      jsx: ts.JsxEmit.React,
      jsxFactory: "A.jsxDEVFactory",
    },
  }).outputText;

const css = read("app/CouncilPolicies.module.css");
const classes = Object.fromEntries(
  [...css.matchAll(/\.([a-zA-Z]+)/g)].map(([, name]) => [
    name,
    "scPolicy-" + name,
  ]),
);
const scoped = css.replace(/\.([a-zA-Z]+)/g, (_, name) => "." + classes[name]);
const component = read("app/CouncilPolicies.tsx")
  .replace(/^import .*$/gm, "")
  .replace("export default function", "function");
const model = read("app/model.ts").split("export function councilPolicies")[1];
const render = js(
  "function councilPolicies" + model + "\n" + component,
).replaceAll("A.jsxDEVFactory(", "Qt.createElement(");
const addon = `
function scPolicyView(props) {
  const styles = ${JSON.stringify(classes)};
  const UserRound = za;
  ${render}
  return CouncilPolicies(props);
}
const scPolicyCSS = document.createElement("style");
scPolicyCSS.textContent = ${JSON.stringify(scoped)};
document.head.append(scPolicyCSS);
`;

const client = [
  ['ey=["/",', 'ey=["/council-policies","/",'],
  ["Hf={site:", 'Hf={pledge:"year number title body",site:'],
  ['["site","social","policy"]', '["site","social","policy","pledge"]'],
  ["sh={...Wo,", 'sh={...Wo,number:"นโยบายข้อที่ (1–999)",'],
  [
    "fO={site:",
    'fO={pledge:"ใส่เลขข้อ ชื่อ และรายละเอียด รูปสมาชิกจะเรียงตามทำเนียบและวนซ้ำอัตโนมัติ บันทึกแล้วแสดงบนหน้านโยบายทันที",site:',
  ],
  [
    "N=t.filter(S=>S.kind===e),D=Hf[e]",
    'N=t.filter(S=>S.kind===e&&(e!=="pledge"||+S.data.year===+a)),D=Hf[e]',
  ],
  [
    'S.data.title," ",S.data.year',
    'e==="pledge"?"ข้อ "+S.data.number+" · ":"",S.data.title," ",S.data.year',
  ],
  [
    'F={value:p[S]??"",required:QC(e,S)',
    'F={value:p[S]??"",...e==="pledge"&&S==="number"?{readOnly:!!y,pattern:"[1-9][0-9]{0,2}",inputMode:"numeric"}:{},...e==="pledge"&&S==="year"?{readOnly:true}:{},required:QC(e,S)',
  ],
  [
    'sh[S],S==="sheetId"',
    '(e==="pledge"&&S==="title"?"ชื่อนโยบาย":e==="pledge"&&S==="body"?"รายละเอียดนโยบาย":sh[S]),S==="sheetId"',
  ],
  ["TO=[Ua,qa,Ba,za,qs,Rt]", "TO=[Ua,qa,Ba,za,zu,qs,Rt]"],
  [
    'directory:"Directory"',
    'directory:"Directory","council-policies":"Council Policies"',
  ],
  [
    'a==="policies"&&oe,',
    'a==="council-policies"&&A.jsx(scPolicyView,{rows:e,year:o[0]}),a==="policies"&&oe,',
  ],
  ["var MO=", 'Ko.pledge="นโยบายสภานักเรียน";var MO='],
];
const nav = String.raw`directory:"\u0E17\u0E33\u0E40\u0E19\u0E35\u0E22\u0E1A",feedback:`;
client.push([
  nav,
  nav.replace("feedback:", '"council-policies":"นโยบาย",feedback:'),
]);

const release = "scntun-site/council-89e0e1fb-v1/app.js";
const worker = [
  ['ce=["/",', 'ce=["/council-policies","/",'],
  ["lt={site:", 'lt={pledge:"นโยบายสภานักเรียน",site:'],
  ["P={site:", 'P={pledge:"year number title body",site:'],
  [
    'if(e==="delete"&&!["site","policy"].includes(r))',
    'if(r==="pledge"&&e!=="delete"&&(!/^\\d{4}$/.test(i?.year)||!(/^[1-9]\\d{0,2}$/).test(i?.number)||(n&&n!=="pledge-"+i.year+"-"+i.number)))return g("ตรวจสอบปีและเลขข้อของนโยบาย");if(e==="delete"&&!["site","policy"].includes(r))',
  ],
  [
    "await l.insert({kind:r,data:i}).throwOnError();else return g()",
    '{if(r==="pledge"){const result=await l.insert({id:"pledge-"+i.year+"-"+i.number,kind:r,data:i});if(result.error?.code==="23505")return g("มีนโยบายข้อนี้แล้ว กรุณาเลือกแก้ไขรายการเดิม",409);if(result.error)throw result.error}else await l.insert({kind:r,data:i}).throwOnError()}else return g()',
  ],
  ["motion=portfolio-books-v2", "motion=council-89e0e1fb-v1"],
  [
    "e.FILES.get(i+n.slice(1))",
    'e.FILES.get(n==="/app.js"?"' + release + '":i+n.slice(1))',
  ],
];
function patch(source, changes) {
  for (const [before, after] of changes) {
    if (source.split(before).length !== 2)
      throw Error("Unexpected base: " + before);
    source = source.replace(before, () => after);
  }
  return source;
}
// Refresh only the policy view on top of the v60 admin release.
if (process.argv[2] === "--refresh") {
  const target = "scntun-site/policies-b010a448-v1/app.js";
  const changes = [
    ["motion=admin-e5c6f48f-v1", "motion=policies-b010a448-v1"],
    ["scntun-site/admin-e5c6f48f-v1/app.js", target],
  ];
  const marker = "\nfunction scPolicyView(props) {";
  const [serverPath, clientPath] = process.argv.slice(3);
  if (serverPath && clientPath) {
    const parts = read(clientPath).split(marker);
    if (parts.length !== 2 || !parts[1].trimEnd().endsWith("document.head.append(scPolicyCSS);"))
      throw Error("Expected the v60 policy view at the end of the bundle");
    fs.writeFileSync(serverPath + ".v61.mjs", patch(read(serverPath), changes));
    fs.writeFileSync(clientPath + ".v61.mjs", parts[0] + addon);
  } else {
    console.log(JSON.stringify({release:target, worker:changes, marker, addon, patch:patch.toString()}));
  }
} else if (process.argv[2] === "--check") {
  const [serverPath, clientPath] = process.argv.slice(3);
  fs.writeFileSync(serverPath + ".new.mjs", patch(read(serverPath), worker));
  fs.writeFileSync(
    clientPath + ".new.mjs",
    patch(read(clientPath), client) + "\n" + addon,
  );
} else {
  console.log(
    JSON.stringify({ release, worker, client, addon, patch: patch.toString() }),
  );
}
