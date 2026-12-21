// Release against the production v67 module and its R2 client.
import fs from "node:fs";
import ts from "typescript";
const read = (name) => fs.readFileSync(name, "utf8");
const release = "scntun-site/house-colors-e595d15e-v1/app.js";
const helper = ts.transpileModule(
  read("app/house-colors.ts").replaceAll("export ", ""),
  {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
    },
  },
).outputText;
function patch(source, changes) {
  for (const [from, to, stop] of changes) {
    const i = source.indexOf(from);
    const end = stop ? source.indexOf(stop, i + from.length) : i + from.length;
    if (i < 0 || source.lastIndexOf(from) !== i || end < i)
      throw Error("Unexpected v67: " + from);
    source = source.slice(0, i) + to + source.slice(end);
  }
  return source;
}
const client = [
  ['t?r.data.dep:""', 't?houseColor(r.data.dep):""'],
  ["n.data.dep===r", "houseColor(n.data.dep)===r"],
  [
    "function _l({list:e,value:t,set:a,label:r}){",
    helper +
      "\nfunction _l({list:e,value:t,set:a,label:r,ariaLabel:accessible=r}){",
  ],
  [
    '"aria-label":r,value:t,onChange:o=>a(o.target.value)',
    '"aria-label":accessible,value:t,onChange:o=>a(o.target.value)',
  ],
  ['["house","person"].includes(x)?["dep",', "", '["tag",'],
  [
    "(!c||J[R]===c)",
    '(x==="house"?houseColor(J.dep)===(c||houseColors[0]):!c||J[R]===c)',
  ],
  [
    'label:"",value:g,list:a.map(String)',
    'label:"",ariaLabel:"ปีการศึกษา",value:g,list:a.map(String)',
  ],
  [
    'set:yr=>{y(yr);d("");h("");u("");p("")}',
    'set:yr=>{y(yr);if(x!=="house")d("");h("");u("");p("")}',
  ],
  [
    "(0,k.jsx)(_l,{label:N,list:",
    'x==="house"?k.jsx(_l,{label:"",ariaLabel:"คณะสี",list:houseColors,value:c||houseColors[0],set:d}):x!=="person"&&(0,k.jsx)(_l,{label:N,list:',
  ],
  [
    "children:i||c||f?",
    'children:x==="house"&&!i?"ยังไม่มีรายชื่อคณะ"+(c||houseColors[0]):i||c||f?',
  ],
  ["}[x]}),i||c||f?", '}[x]}),i||x!=="house"&&c||f?'],
  ['u(""),d(""),h("")', 'u(""),x!=="house"&&d(""),h("")'],
  [
    "year:academicYearChoices(termYears,t).map(String),collection:",
    'year:academicYearChoices(termYears,t).map(String),...e==="house"?{dep:houseColors}:{},collection:',
  ],
  ['S!=="year"&&Y[S]', 'S!=="year"&&!(e==="house"&&S==="dep")&&Y[S]'],
  [
    'const next=e==="sheet"?',
    'const next=e==="house"?{...S,dep:houseColor(S.dep)}:e==="sheet"?',
  ],
  [
    'n==="camp"?"เพิ่มค่าย',
    'n==="house"?"เลือกคณะสีและปีการศึกษา แล้วใส่ลำดับของแต่ละคนภายในสี โดยเริ่มที่ 1":n==="camp"?"เพิ่มค่าย',
  ],
];
const worker = [
  ["motion=handover-c61340c3-v1", "motion=house-colors-e595d15e-v1"],
  ["scntun-site/handover-c61340c3-v1/app.js", release],
];
const [serverPath, clientPath] = process.argv.slice(2);
if (serverPath && clientPath) {
  fs.writeFileSync(serverPath + ".v68.mjs", patch(read(serverPath), worker));
  fs.writeFileSync(clientPath + ".v68.mjs", patch(read(clientPath), client));
} else
  console.log(
    JSON.stringify({ release, client, worker, patch: patch.toString() }),
  );
