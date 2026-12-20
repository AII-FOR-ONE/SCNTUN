// Apply to the original Worker v61 and its R2 client only.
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
  .replace("export default function", "function")
  .replace("export function", "function");
const model = read("app/model.ts")
  .split("export function councilMembers")[1]
  .replace("export function", "function");
const render = js(
  "function councilMembers" + model + "\n" + component,
).replaceAll("A.jsxDEVFactory(", "Qt.createElement(");
const addon = `
function scPolicyView(props) {
  const styles = ${JSON.stringify(classes)};
  const UserRound = za, ScrollText = Qu;
  ${render}
  return props.picker ? PolicyPicker(props) : CouncilPolicies(props);
}
const scPolicyCSS = document.createElement("style");
scPolicyCSS.textContent = ${JSON.stringify(scoped)};
document.head.append(scPolicyCSS);
`;

function patch(source, changes) {
  for (const [before, after] of changes) {
    if (source.split(before).length !== 2)
      throw Error("Unexpected base: " + before);
    source = source.replace(before, () => after);
  }
  return source;
}
const release = "scntun-site/policy-groups-3bfdc6fa-v2/app.js";
const fields = [
  'pledge:"year number title body"',
  'pledge:"year number title body memberIds"',
];
const worker = [
  fields,
  [
    "function ke(t,e){return",
    'function ke(t,e){if(t==="pledge"&&e==="memberIds")return false;return',
  ],
  [
    "function Ke(t,e){if(",
    'function Ke(t,e){if(t==="pledge"&&e?.memberIds&&(e.memberIds.length>8192||!/^[a-zA-Z0-9_-]+(,[a-zA-Z0-9_-]+)*$/.test(e.memberIds)))return false;if(',
  ],
  ["motion=policies-b010a448-v1", "motion=policy-groups-3bfdc6fa-v2"],
  ["scntun-site/policies-b010a448-v1/app.js", release],
];
const client = [
  fields,
  [
    'D.map(S=>{if(S==="webTitle"',
    'D.map(S=>{if(S==="memberIds")return w.jsx(scPolicyView,{picker:true,rows:t,year:a,value:p.memberIds,onChange:ids=>m({...p,memberIds:ids})},S);if(S==="webTitle"',
  ],
  [
    "รูปสมาชิกจะเรียงตามทำเนียบและวนซ้ำอัตโนมัติ",
    "เลือกสมาชิกได้หลายคนหรือเว้นว่างเพื่อใช้ลำดับทำเนียบ",
  ],
  [
    '["policies","calendar","announcements","directory"].includes(a)',
    '["policies","calendar","announcements","directory","council-policies"].includes(a)',
  ],
  [
    '["directory","policies","calendar","policies/portfolio-camp"].includes(a)',
    '["directory","policies","calendar","policies/portfolio-camp","council-policies"].includes(a)',
  ],
  [
    '"council-policies":"Council Policies"',
    '"council-policies":d.title+" / "+d.name',
  ],
  [
    "N?.data.body||EO[a]",
    'a==="council-policies"?"นโยบายของสภานักเรียน ปีการศึกษา "+o[0]:N?.data.body||EO[a]',
  ],
  [
    'a==="council-policies"&&A.jsx(scPolicyView',
    'a==="council-policies"&&!r.error&&A.jsx(scPolicyView',
  ],
  ["TO=[Ua,qa,Ba,za,zu,qs,Rt]", "TO=[Ua,qa,Ba,za,Qu,qs,Rt]"],
];
function updateClient(source, changes, marker, replacement, apply) {
  const parts = source.split(marker);
  if (
    parts.length !== 2 ||
    !parts[1].trimEnd().endsWith("document.head.append(scPolicyCSS);")
  )
    throw Error("Expected the v61 policy view at the end of the bundle");
  return apply(parts[0], changes) + replacement;
}
const marker = "\nfunction scPolicyView(props) {";
const [serverPath, clientPath] = process.argv.slice(2);
if (serverPath && clientPath) {
  fs.writeFileSync(serverPath + ".v63.mjs", patch(read(serverPath), worker));
  fs.writeFileSync(
    clientPath + ".v63.mjs",
    updateClient(read(clientPath), client, marker, addon, patch),
  );
} else
  console.log(
    JSON.stringify({
      release,
      client,
      worker,
      addon,
      marker,
      patch: patch.toString(),
      updateClient: updateClient.toString(),
    }),
  );
