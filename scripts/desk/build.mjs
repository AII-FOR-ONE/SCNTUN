import fs from "node:fs";
import {createCover} from "../../app/council/home.mjs";
import {createReports} from "../../app/orbit/reports.mjs";
import {createControls} from "../../app/desk/components.mjs";
const read=(path)=>fs.readFileSync(path,"utf8");
const original="council-92dc79-v1", release="service-desk-c42677-v1";
function patch(source,changes){
 for(const [from,to,stop] of changes){
  const i=source.indexOf(from),j=stop?source.indexOf(stop,i+from.length):i+from.length;
  if(i<0||source.lastIndexOf(from)!==i||j<i)throw Error('Unexpected v82 anchor '+from);
  source=source.slice(0,i)+to+source.slice(j);
 }
 return source
}
const client=[
 ['function c2(e,t,a){','', 'function i2('],
 ['const campusHome=(function createCover(',`const deskControls=(${createControls})(Qt,u2.flushSync,js,qu);
 const campusHome=(${createCover})({
 React:Qt, Mode:deskControls.Mode, Calendar:eh, Chat:gr, format:He, Mark:OO, Arrow:Ut, Film:IO, Google:_0, signIn:vr, date:ka
 });
 const UI=(${createReports})(Qt,Ut,Re,Qf,deskControls.Icon);
 `,'const scAir='],
 ['i(localStorage.mode==="dark")','i(deskControls.storedMode())'],
 ['(0,A.jsx)("button",{className:"mode",','A.jsx(deskControls.Mode,{dark:l,setDark:i,theme:E}),','J&&!S&&'],
 ['Q=Object.entries(I).map(([F,re],X)=>{let de=TO[X];','Q=Object.entries(I).map(([F,re],X)=>{if(F==="feedback")return null;const current=(a==="feedback"?"policies":a.split("/")[0])===F;let de=TO[X];'],
 ['className:a.split("/")[0]===F?"active":"","aria-current":a===F?"page":a.split("/")[0]===F?"location":void 0','className:current?"active":"","aria-current":a===F?"page":current?"location":void 0'],
 ['feedback:d.feedbackLabel','feedback:"แจ้งปัญหา"'],
 ['A.jsx(UI,{role:t,theme:E})','A.jsx(UI,{name:d.name})'],
 ['let oe=(0,A.jsx)("div",{className:"policies",children:R.map(({id:F,data:re},X)=>{let de=AO[T0.indexOf(F)];',`const services=[...R,{id:"feedback",data:{title:"แจ้งปัญหา",body:"ส่งเรื่องและติดตามคำตอบจากสภานักเรียน",benefits:"แจ้งปัญหาที่พบในโรงเรียน\\nเสนอไอเดียให้สภานักเรียน\\nดูสถานะและคำตอบของคุณ"}}];
 const serviceUrl=id=>id==="feedback"?"/feedback":"/policies/"+id;
 let oe=(0,A.jsx)("div",{className:"policies",children:services.map(({id:F,data:re},X)=>{let de=F==="feedback"?qs:AO[T0.indexOf(F)];`],
 ['className:"policy panel t"+[1,3,0,4,5][X],href:"/policies/"+F','className:"policy panel",href:serviceUrl(F)'],
 ['R.map(({id:F,data:re})=>(0,A.jsx)(ve,{href:"/policies/"+F','services.map(({id:F,data:re})=>(0,A.jsx)(ve,{href:serviceUrl(F)'],
 ['announcements:"Latest",calendar:"Academic Calendar",directory:"Directory","council-policies":d.title+" / "+d.name,policies:"Student Services",contact:"Contact"','announcements:d.title,calendar:d.title,directory:d.title,"council-policies":d.title+" / "+d.name,policies:d.title+" / "+d.name,contact:d.name'],
];
const css=read('app/desk/portal.css');
const icon=fs.readFileSync("public/sk-crest.png").toString("base64");
const worker=[
 ['if(ce.includes(n)||n==="/auth/callback")',`if(n==="/sk-crest.png"||n==="/favicon.ico")return new Response(t.method==="HEAD"?null:Uint8Array.from(atob("${icon}"),c=>c.charCodeAt(0)),{headers:{...S,"content-type":"image/png","cache-control":"public,max-age=86400"}});if(ce.includes(n)||n==="/auth/callback")`],
 ['<link rel="stylesheet" href="/app.css?v='+original,'<link rel="icon" type="image/png" sizes="64x64" href="/sk-crest.png?v=1"><link rel="apple-touch-icon" href="/sk-crest.png?v=1"><link rel="stylesheet" href="/app.css?v='+release],
 ['/app.js?v='+original,'/app.js?v='+release],
 ...['app.css','app.js'].map(name=>['scntun-site/'+original+'/'+name,'scntun-site/'+release+'/'+name]),
];
const [source,output]=process.argv.slice(2);
if(source&&output){
 fs.mkdirSync(output,{recursive:true});
 fs.writeFileSync(output+'/app.js',patch(read(source+'/app.js'),client));
 fs.writeFileSync(output+'/app.css',read(source+'/app.css')+'\n'+css);
 if(fs.existsSync(source+'/worker.mjs'))fs.writeFileSync(output+'/worker.mjs',patch(read(source+'/worker.mjs'),worker));
}else console.log(JSON.stringify({original,release,css,client,worker,patch:patch.toString()}))
