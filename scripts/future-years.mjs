// The v65 Worker serves the R2 release. No changes to its database or auth paths.
import fs from "node:fs";
import ts from "typescript";
const release = "scntun-site/academic-years-dd075a2e-v1/app.js";
const worker = [
  ["motion=policy-edit-c7cd1c67-v1", "motion=academic-years-dd075a2e-v1"],
  ["scntun-site/policy-edit-c7cd1c67-v1/app.js", release],
];
function patch(source, changes) {
  for (const [from, to] of changes) {
    if (source.split(from).length !== 2) throw Error("Unexpected v65: " + from);
    source = source.replace(from, () => to);
  }
  return source;
}
const helpers = ts.transpileModule(
  fs
    .readFileSync("app/academic-years.ts", "utf8")
    .replace(/^import .*$/gm, "")
    .replaceAll("export function", "function"),
  {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
    },
  },
).outputText;
const extra =
  helpers +
  `
function scYearMenu({years,year,choose}){
 return Qt.createElement('label',{style:{display:'flex',flexWrap:'wrap',alignItems:'center',gap:8,margin:0,fontSize:14,fontWeight:600}},'ปีการศึกษา',
  Qt.createElement('select',{style:{width:'auto',minWidth:110,minHeight:44,margin:0,padding:'6px 12px'},value:year,onChange:e=>choose(Number(e.target.value))},years.map(y=>Qt.createElement('option',{value:y,key:y},y))));
}
`;
const oldYearHint = "หน้าเว็บแสดงเฉพาะนโยบายปีการศึกษา ".replace(
  /[ก-๙]/g,
  (c) => "\\u" + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0"),
);
const client = [
  [
    JSON.stringify(oldYearHint).replaceAll("\\\\u", "\\u"),
    '+draft.year>years[0]?"นโยบายนี้จะแสดงเมื่อเปิดปีการศึกษาที่เลือก · ปีหลักปัจจุบัน ":"นโยบายนี้จะแสดงในปีย้อนหลัง · ปีหลักปัจจุบัน "',
  ],
  [
    "function gO({k:e,rows:t,year:a,selectEditor:r})",
    "function gO({k:e,rows:t,year:a,years:termYears=[a],selectEditor:r})",
  ],
  [
    "(gO,{k:n,rows:t,year:a[0],selectEditor:D}",
    "(gO,{k:n,rows:t,year:a[0],years:a,selectEditor:D}",
  ],
  [
    "year:[String(a),String(a-1),String(a-2)]",
    "year:academicYearChoices(termYears,t).map(String)",
  ],
  [
    "T={collection:[Ws,Ks],theme:Object.keys(y0)",
    "T={year:academicYearChoices(termYears,t).map(String),collection:[Ws,Ks],theme:Object.keys(y0)",
  ],
  ['Y[S]&&(0,w.jsxs)("details"', 'S!=="year"&&Y[S]&&(0,w.jsxs)("details"'],
  [
    "const available = [...new Set([...years, ...list.map((r) => +r.data.year)])];",
    "const available = academicYearChoices(years,rows);",
  ],
  [
    "function E0({rows:e,role:t,route:a,extra:r,years:o,pm:s}){",
    "function E0({rows:e,role:t,route:a,extra:r,years:o,pm:s}){const [selectedYear,setSelectedYear]=Qt.useState(null),policyYear=o.includes(selectedYear)?selectedYear:o[0];",
  ],
  [
    '"นโยบายของสภานักเรียน ปีการศึกษา "+o[0]',
    '"นโยบายของสภานักเรียน ปีการศึกษา "+policyYear',
  ],
  [
    "A.jsx(scPolicyView,{rows:e,year:o[0]})",
    "A.jsx(scPolicyView,{rows:e,year:policyYear,archive:o,choose:setSelectedYear},policyYear)",
  ],
  [
    'Qt.createElement("div", { className: "pf-summary" },',
    'Qt.createElement("div", { className: "pf-summary",style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:12,justifyContent:"space-between"} },Qt.createElement(scYearMenu,{years:props.archive,year,choose:props.choose}),',
  ],
  [
    'list:s,value:n,set:Q=>{l(Q),d(""),h(""),u(""),p("")}',
    'list:s,value:n,set:Q=>{if(e==="directory"&&a)y(directoryYear(t,a,s.indexOf(Q)));l(Q),d(""),h(""),u(""),p("")}',
  ],
  [
    'label:"",value:g,list:a.map(String),set:y',
    'label:"",value:g,list:a.map(String),set:yr=>{y(yr);d("");h("");u("");p("")}',
  ],
];
const [serverPath, clientPath] = process.argv.slice(2);
if (serverPath && clientPath) {
  fs.writeFileSync(
    serverPath + ".v66.mjs",
    patch(fs.readFileSync(serverPath, "utf8"), worker),
  );
  fs.writeFileSync(
    clientPath + ".v66.mjs",
    patch(fs.readFileSync(clientPath, "utf8"), client) + extra,
  );
} else
  console.log(
    JSON.stringify({ release, worker, client, extra, patch: patch.toString() }),
  );
