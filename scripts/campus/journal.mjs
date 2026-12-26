import fs from "node:fs";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {createControls} from "../../app/desk/components.mjs";
import {createJournal} from "../../app/campus/journal.mjs";
import {createRooms,readSchedules,validRooms,publishRooms} from "../../app/campus/timetable.mjs";
const [source,output]=process.argv.slice(2);
const read=f=>fs.readFileSync(f,"utf8");
const original="service-desk-c42677-v1", release="journal-f24133-v3";
function patch(source,changes){
  for(const [from,to,stop] of changes){
    const i=source.indexOf(from),j=stop?source.indexOf(stop,i+from.length):i+from.length;
    if(i<0||source.lastIndexOf(from)!==i||j<i)throw Error("Unexpected v83 anchor "+from);
    source=source.slice(0,i)+to+source.slice(j);
  }
  return source;
}
const client=[
  ['e as Dl,f as Ml','e as baseRooms,f as baseDirectory'],
  ['const deskControls=(function createControls(',`const deskControls=(${createControls})(Qt,u2.flushSync,js,qu);
    const journal=(${createJournal})(Qt,He,Ut,No,Ba,qa,dt,Qf);
    const schedule=(${createRooms})(Qt,baseRooms,nt,${readSchedules},${validRooms});
    let Dl=baseRooms,Ml=baseDirectory,activeSchedule;
    `,'const campusHome='],
  ['(0,m2.flushSync)(()=>MO.render','activeSchedule=schedule.resolve(e.rows);Dl=activeSchedule?.rooms||baseRooms;Ml=activeSchedule?.rooms||baseDirectory;(0,m2.flushSync)(()=>MO.render'],
  ['function SO({news:e}){','function SO({news:e}){return P.jsx(journal.News,{front:true,rows:e})}','function wO('],
  ['if(x==="sheet"&&Y){','if(x==="news")return k.jsx(journal.News,{rows:_});if(x==="sheet"&&Y){'],
  ['x==="sheet"&&(0,k.jsx)("button",{className:m?', 'x==="sheet"&&k.jsxs("button",{className:"saved-only"+(m?" active":""),"aria-label":"รายการโปรด","aria-pressed":m,title:"รายการโปรด",onClick:()=>v(!m),children:[k.jsx(journal.Bookmark,{active:m}),k.jsx("span",{children:"รายการโปรด"})]','})]}),Y&&["sheet"'],
  ['"aria-pressed":g===D,onClick:()=>{g!==D&&b(D)}','"aria-pressed":g===D,"aria-label":T,title:T,onClick:()=>{g!==D&&b(D)}'],
  ['style:{"--brand":ae},children:[false,','style:{"--brand":ae},children:[E!=="mourning"&&A.jsx(journal.Sky,{}),'],
  ['style:{"--brand":site.color||"var(--navy)"}},','style:{"--brand":site.color||"var(--navy)"}},site.theme!=="mourning"&&h(journal.Sky),'],
  ['h("div",{className:"nav-end"},Mode&&','h(journal.GuestMenu,{jump}),h("div",{className:"nav-end"},Mode&&'],
  ['listing(news,','listing(news,"ยังไม่มีประกาศจากสภานักเรียน","/announcements","อ่านข่าวทั้งหมด"),news.length>0&&h("button",{className:"public-archive",onClick:()=>request("/announcements","ดูข่าวทั้งหมด")},"ดูข่าวทั้งหมด",arrow())),\n          ','h(Section,{id:"upcoming"'],
  ['h("footer",null,h("div",{className:"wrap council-bottom"},','h("footer",null,h(journal.Footer),h("div",{className:"wrap council-bottom"},h(journal.Links),'],
  ['(0,A.jsx)("footer",{children:(0,A.jsxs)("div",{className:"wrap",children:[','(0,A.jsx)("footer",{children:(0,A.jsxs)("div",{className:"wrap",children:[A.jsx(journal.Footer,{}),'],
  ['className:"footer-grid",children:[','className:"footer-grid",children:[A.jsx(journal.Links,{}),'],
  ['(0,A.jsx)(A0,{portfolios:', 'A.jsx(journal.SchoolMenu,{}),(0,A.jsx)(A0,{portfolios:'],
  ['Q,n&&(0,A.jsxs)(ve,{href:"/admin"','Q,A.jsx(journal.Links,{short:true}),n&&(0,A.jsxs)(ve,{href:"/admin"'],
  ['n==="pin"&&(0,w.jsx)(VI,{rows:t})','n==="pin"&&w.jsxs(w.Fragment,{children:[w.jsx(schedule.Editor,{rows:t}),w.jsx(VI,{rows:t})]})'],
  ['function de(B,ne){if(ne)return X(ne);','function de(B,ne){if(ne)return X(Dl.find(item=>item.id===ne.id)||ne);'],
  ['pin:"\\u0E2B\\u0E21\\u0E38\\u0E14\\u0E2B\\u0E49\\u0E2D\\u0E07"', 'pin:"ห้องประจำชั้นและหมุด"'],
  ['c.retired?c.code:c.name','c.retired?[c.code,c.program?c.name:""].join(" "):c.name'],
  ['A.jsx(qI,{rows:e,theme:E})','A.jsx(qI,{rows:e,theme:E},activeSchedule?.revision)'],
  ['!n&&(0,q.jsx)(Qf,{})','!n&&activeSchedule&&q.jsxs("small",{className:"room-term",children:["ห้องประจำชั้น · เทอม ",activeSchedule.term," · ",Object.keys(activeSchedule.assignments).length," ห้อง"]}),!n&&(0,q.jsx)(Qf,{})'],
  ['(0,q.jsx)("span",{className:"cm-note"','q.jsx("a",{href:activeSchedule?.term==="2/2569"?"https://drive.google.com/drive/folders/1kDD2JNxLGb031u9vccYAW2u3dBLx5E4a?usp=sharing":"https://preview.ntun.ac.th/schedules",target:"_blank",rel:"noopener noreferrer",children:"ตารางเรียนต้นฉบับ ↗"}),(0,q.jsx)("span",{className:"cm-note"'],
  ['className:"cm-note",children:', 'className:"cm-note",children:"ผังอาคารปี 2565 · ตำแหน่งในโมเดลเป็นตำแหน่งโดยประมาณ"','}),(0,q.jsx)("a",{href:"https://www.openstreetmap.org/copyright"'],
];
const css=read("app/campus/journal.css");
const campus=await import(pathToFileURL(resolve(source,"bundle-HALLDATA72.js")));
const codes=campus.e.filter(r=>/^\d{4}$/.test(r.code)&&campus.e.filter(x=>x.code===r.code).length===1).map(r=>r.code);
const worker=[
 ['if(e==="clearExam"){',`if(e==="schedule"){if(r!=="pin")return g(void 0,403);const validRooms=${validRooms};return await (${publishRooms})(s,d,i,${JSON.stringify(codes)},g,c)}if(e==="clearExam"){`],
 ...["app.js","app.css"].flatMap(name=>[["scntun-site/"+original+"/"+name,"scntun-site/"+release+"/"+name],["/"+name+"?v="+original,"/"+name+"?v="+release]])
];
const spec={original,release,client,css,worker,patch:patch.toString()};
fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(output+"/spec.json",JSON.stringify(spec));
fs.writeFileSync(output+"/app.js",patch(read(source+"/app.js"),client));
fs.writeFileSync(output+"/app.css",read(source+"/app.css")+"\n"+css);
if(fs.existsSync(source+"/worker.mjs"))fs.writeFileSync(output+"/worker.mjs",patch(read(source+"/worker.mjs"),worker));
