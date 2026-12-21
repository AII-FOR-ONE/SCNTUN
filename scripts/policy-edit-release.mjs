// Build from the v64 client and Worker without changing the admin auth or submit path.
import fs from "node:fs";
import ts from "typescript";
const read = (path) => fs.readFileSync(path, "utf8");
const release = "scntun-site/policy-edit-c7cd1c67-v1/app.js";
const source = read("app/PolicyEditor.tsx")
  .replace(/^import .*$/gm, "")
  .replace("export default function", "function")
  .replace("export function", "function");
const editor = ts.transpileModule(source, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    jsx: ts.JsxEmit.React,
    jsxFactory: "Qt.createElement",
    jsxFragmentFactory: "Qt.Fragment",
  },
}).outputText;
const extra = `
function scPolicyEdit(props){
 const {useRef,useState}=Qt;
 const PolicyPicker=picker=>Qt.createElement(scPolicyView,{...picker,picker:true});
 ${editor}
 return PolicyEditor(props);
}
const scEditSheet=document.createElement("style");
scEditSheet.textContent=${JSON.stringify(read("app/policy-editor.css"))};
document.head.append(scEditSheet);
`;
const fields = [
  'pledge:"year number title body memberIds"',
  'pledge:"year number date title body memberIds"',
];
const client = [
  fields,
  [
    "Hf[n]?(0,w.jsx)(gO,{k:n,rows:t,year:a[0],selectEditor:D},n)",
    'n==="pledge"?w.jsx(scPolicyEdit,{rows:t,years:a,submit:$o}):Hf[n]?(0,w.jsx)(gO,{k:n,rows:t,year:a[0],selectEditor:D},n)',
  ],
  [
    'Qt.createElement("h2", null, policy.data.title)',
    'Qt.createElement("h2", null, policy.data.title),policy.data.date&&Qt.createElement("time",{dateTime:policy.data.date,className:"policy-year-date"},new Date(policy.data.date+"T00:00:00+07:00").toLocaleDateString("th-TH",{timeZone:"Asia/Bangkok",day:"numeric",month:"long",year:"numeric"}))',
  ],
];
const worker = [
  fields,
  ["motion=portraits-31a737f7-v1", "motion=policy-edit-c7cd1c67-v1"],
  ["scntun-site/portraits-31a737f7-v1/app.js", release],
  [
    'if(t==="pledge"&&e==="memberIds")return false;',
    'if(t==="pledge"&&(e==="memberIds"||e==="date"))return false;',
  ],
  [
    '||(n&&n!=="pledge-"+i.year+"-"+i.number)',
    "||(i.date&&(!/^\\d{4}-\\d{2}-\\d{2}$/.test(i.date)||!Number.isFinite(Date.parse(i.date))||new Date(i.date).toISOString().slice(0,10)!==i.date))",
  ],
  [
    'else if(Ke(r,i))if(n)await l.update({data:i,updated:new Date().toISOString()}).eq("kind",r).eq("id",n).select().single().throwOnError();',
    `else if(Ke(r,i))if(n){
 const update={data:i,updated:new Date().toISOString()};
 if(r==="pledge")update.id="pledge-"+i.year+"-"+i.number;
 const {error}=await l.update(update).eq("kind",r).eq("id",n).select().single();
 if(r==="pledge"&&error?.code==="23505")return g("เลขข้อนี้ถูกใช้แล้วในปีที่เลือก",409);
 if(error)throw error;
 }`,
  ],
];
function patch(source, changes) {
  for (const [from, to] of changes) {
    if (source.split(from).length !== 2) throw Error("Expected v64: " + from);
    source = source.replace(from, () => to);
  }
  return source;
}
const [serverPath, clientPath] = process.argv.slice(2);
if (serverPath && clientPath) {
  fs.writeFileSync(serverPath + ".v65.mjs", patch(read(serverPath), worker));
  fs.writeFileSync(
    clientPath + ".v65.mjs",
    patch(read(clientPath), client) + extra,
  );
} else
  console.log(
    JSON.stringify({ release, worker, client, extra, patch: patch.toString() }),
  );
