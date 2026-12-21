// Build from the frozen v66 Worker and R2 application, which differ from the Next export.
import fs from "node:fs";
import ts from "typescript";
const read = (name) => fs.readFileSync(name, "utf8");
const release = "scntun-site/handover-c61340c3-v1/app.js";
function patch(s, changes) {
  for (const [from, to, stop] of changes) {
    const start = s.indexOf(from);
    const end = stop
      ? s.indexOf(stop, start + from.length)
      : start + from.length;
    if (start < 0 || end < start || start !== s.lastIndexOf(from))
      throw Error("Unexpected v66: " + from);
    s = s.slice(0, start) + to + s.slice(end);
  }
  return s;
}
function compile(name) {
  const source = read("app/" + name)
    .replace(/^import .*$/gm, "")
    .replaceAll("export default function", "function")
    .replaceAll("export function", "function");
  return ts
    .transpileModule(source, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.React,
        jsxFactory: "Qt.createElement",
        jsxFragmentFactory: "Qt.Fragment",
      },
    })
    .outputText.replaceAll("React.", "Qt.");
}
const css =
  read("app/CouncilPolicies.module.css").replace(
    /\.([a-zA-Z]+)/g,
    (_, name) => ".scPolicy-" + name,
  ) + read("app/handover.css");
const client = [
  [", current - 1, current - 2", ""],
  [
    "Qt.createElement(PolicyBody, { body: policy.data.body })",
    "PolicyBody({body:policy.data.body})",
  ],
  [
    "const PolicyPicker=picker=>Qt.createElement(scPolicyView,{...picker,picker:true});",
    "",
  ],
  [
    "function scPolicyView(props) {",
    "function PolicyPicker(picker){return Qt.createElement(scPolicyView,{...picker,picker:true})} function scPolicyView(props) {",
  ],
  [
    'people.length > 0 && (Qt.createElement("div", { className: styles.gallery',
    "",
    'Qt.createElement("div", { className: styles.title }',
  ],
  [
    'Qt.createElement("li", { key: id },',
    'Qt.createElement("li", { key: id }, Qt.createElement("div",{className:styles.portrait},Qt.createElement(f0,{src:data.image,name:data.title,zoom:data.zoom})), Qt.createElement("div", null,',
  ],
  [
    'Qt.createElement("span", null, data.position)',
    'Qt.createElement("span", null, data.position))',
  ],
  [
    "scPolicyCSS.textContent = ",
    "scPolicyCSS.textContent=" + JSON.stringify(css) + ";\n",
    "document.head.append(scPolicyCSS);",
  ],
  [
    "function policyDate(date) {",
    compile("PolicyEditor.tsx"),
    "return PolicyEditor(props);",
  ],
  [
    "function scPolicyEdit(props){",
    compile("DraftDesk.tsx") + "\nfunction scPolicyEdit(props){",
  ],
  [
    'n==="pledge"?w.jsx(scPolicyEdit,{rows:t,years:a,submit:$o}):Hf[n]?(0,w.jsx)(gO,{k:n,rows:t,year:a[0],years:a,selectEditor:D},n):',
    'w.jsx(DraftDesk,{active:n,choose:D,editable:Hf,labels:Ko,render:key=>key==="pledge"?w.jsx(scPolicyEdit,{rows:t,years:a,submit:$o}):w.jsx(gO,{k:key,rows:t,year:a[0],years:a,selectEditor:D})}),Hf[n]||n==="pledge"?null:',
  ],
  [
    'function U(S,$=""){v||(L($),i(!1),m(e==="sheet"?{...S,collection:b0($,S)?Ks:Ws}:S)',
    `
 const editing=useEditing(e,p,v), [opened,setOpened]=Te.useState(false);
 function resetEditor(){editing.mark(s);m(s);L(e==="site"?o?.id||"":"");setOpened(false);f(false);i(false);c(0);_({key:"",message:"",error:false})}
 function U(S,$=""){
   if(!editing.canLeave())return;
   const next=e==="sheet"?{...S,collection:b0($,S)?Ks:Ws}:S;
   editing.mark(next);setOpened(true);
   v||(L($),i(!1),m(next)`,
  ],
  [
    'className:"edit-work editor-"+e,children:[',
    `className:"edit-work editor-"+e,children:[
 e==="site"&&!opened&&w.jsxs("button",{type:"button",className:"panel site-start",onClick:()=>U(s,o?.id),children:[Ko[e],w.jsx(PencilLabel,{})]}),`,
  ],
  [
    "onClick:()=>{U(S.data,S.id)},children:[",
    `onClick:()=>{U(S.data,S.id)},"aria-label":"แก้ไข "+S.data.title+" "+(S.data.year||""),children:[w.jsxs("span",{children:[`,
  ],
  [
    '})]},S.id))]}),!y&&e==="policy"',
    '})]}),w.jsx(PencilLabel,{})]},S.id))]}),!y&&e==="policy"',
  ],
  [
    '(y||!["site","policy"].includes(e))&&(0,w.jsx)("form",{ref:n',
    'opened&&(0,w.jsx)("form",{ref:n',
  ],
  [
    'ae&&!y&&(m(s),i(!1),_({key:"",message:"",error:!1}),f(!1),g(""))',
    "ae&&resetEditor()",
  ],
  ["S&&U(s)", "S&&resetEditor()"],
  [
    'className:"save-bar",children:[',
    'className:"save-bar",children:[w.jsx("button",{type:"button",onClick:()=>editing.canLeave()&&resetEditor(),children:"ยกเลิก"}),',
  ],
  [
    'min:["order","zoom","houseOrder"]',
    'min:e==="camp"&&S==="date"?HR(Date.now()):["order","zoom","houseOrder"]',
  ],
  ['"aria-describedby":"hint-"+S', '"aria-describedby":"hint-"+e+"-"+S'],
  ['id:"hint-"+S', 'id:"hint-"+e+"-"+S'],
  [
    "children:fO[n]",
    'children:[n==="camp"?"เพิ่มค่าย กิจกรรม หรือการแข่งขันพร้อมลิงก์ผู้จัด รายการที่เพิ่มเองจะถูกลบหลังวันปิดรับสมัครตามเวลาไทย ถ้าปิดก่อนกำหนดให้กดแก้ไขแล้วลบรายการ":fO[n],Hf[n]?w.jsx("small",{className:"block",children:"กดปากกาเพื่อแก้ไข แล้วกดบันทึก สลับหมวดได้โดยเก็บงานค้างหมวดละหนึ่งรายการ บันทึกให้เสร็จก่อนออกจากแผงผู้ดูแล"}):null]',
  ],
  [
    'e==="event"&&S==="date"?',
    'e==="camp"&&S==="date"?"วันปิดรับสมัคร (ลบอัตโนมัติเมื่อพ้นวันตามเวลาไทย)":e==="event"&&S==="date"?',
  ],
  [
    'b(!0),$o({op:"save",k:e,id:y',
    'if(e==="camp"&&!gI(p)){alert("กรุณาตรวจวันปิดรับสมัครและลิงก์ กิจกรรมต้องยังเปิดรับสมัครอยู่");return}b(!0),$o({op:"save",k:e,id:y',
  ],
];
const worker = [
  ["motion=academic-years-dd075a2e-v1", "motion=" + release.split("/")[1]],
  ["scntun-site/academic-years-dd075a2e-v1/app.js", release],
  ['t==="camp"&&!e.url', 't==="camp"&&!ze(e)'],
  // Discard closed/unchecked entries even on a refresh that fails upstream. Keep the school calendar separate.
  [
    "let n=await He(e,r);",
    "let n=pruneDiscovery(await He(pruneDiscovery(e),r));",
  ],
  [
    "async function He(t={},e=!1){",
    `function pruneDiscovery(cache={}){
  const result={};
  for(const [source,entry] of Object.entries(cache)){
    result[source]={...entry,rows:entry.rows.filter(row=>row.kind!=="camp"||G(row))};
  }
  return result
 }
 async function He(t={},e=!1){`,
  ],
  [
    "async scheduled(t,e,r){",
    `async scheduled(t,e,r){
 if(t.cron==="0 17 * * *" || t.cron==="17 * * * *"){
  await v().from("content").delete().eq("kind","camp").gt("data->>date","0000-00-00").lt("data->>date",E(Date.now())).throwOnError();
 }`,
  ],
];
const [serverPath, clientPath] = process.argv.slice(2);
if (serverPath && clientPath) {
  fs.writeFileSync(serverPath + ".v67.mjs", patch(read(serverPath), worker));
  fs.writeFileSync(clientPath + ".v67.mjs", patch(read(clientPath), client));
} else
  console.log(
    JSON.stringify({ release, client, worker, patch: patch.toString() }),
  );
