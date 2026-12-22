// Reuse the version-74 integration points and the tested report and air modules.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {buildOrbit} from "../orbit/adapter.mjs";
import {createSky} from "../../app/sky/scene.mjs";
import {createCover} from "../../app/sky/cover.mjs";
import {createReports} from "../../app/orbit/reports.mjs";
import {createIndex,readings} from "../../app/orbit/conditions.mjs";

const [input,output]=process.argv.slice(2);
if(!input||!output||resolve(input)===resolve(output))throw Error("Provide v74 and a separate output path");
const read=p=>readFileSync(p,"utf8");
const asset=name=>new URL("../../app/sky/"+name,import.meta.url);
const original=Object.fromEntries(["app.css","app.js","worker.mjs"].map(name=>[name,read(join(input,name))]));
const forms=read(asset("../orbit/portal.css"));
const css=forms.slice(forms.indexOf(".page.inner .sc-desk .incident-note")).replace(/\.page\.inner \.orbit-sky\.inner canvas[^}]*}/g,"")+"\n"+read(asset("sky.css"));
const files=buildOrbit(original,{createSpace:createSky,paintSky:"null",createCover,createReports,createIndex,readings},css);
const revision="sky-c476d2-v1";
function change(s,a,b) {
  if(!s.includes(a)||s.indexOf(a)!==s.lastIndexOf(a))throw Error("Unexpected base: "+a);
  return s.replace(a,()=>b);
}
let server=files["worker.mjs"].replaceAll("orbit-8a71b7a2-v1",revision);
const pictures=["dawn78.webp","moon78.webp"];
server=change(server,'"/campus-wide.jpg",',pictures.map(f=>JSON.stringify("/"+f)+",").join("")+'"/campus-wide.jpg",');
server=change(server,'e.FILES.get({"/app.js":','e.FILES.get({'+pictures.map(f=>'"/'+f+'":"scntun-site/'+revision+'/'+f+'",').join("")+'"/app.js":');
server=change(server,'a.writeHttpMetadata(s),n==="/app.css"', 'a.writeHttpMetadata(s),n.endsWith("78.webp")&&(s.set("content-type","image/webp"),s.set("cache-control","public,max-age=31536000,immutable")),n==="/app.css"');
files["worker.mjs"]=server;
files["app.js"]=change(files["app.js"],'i(localStorage.mode==="dark")','i(localStorage.mode!=="light")');

files["app.js"]=change(files["app.js"],"Sky:OrbitSky, Mark:OO","Sky:OrbitSky, Sun:js, Moon:qu, changeMode:c2, Mark:OO");
files["app.js"]=change(files["app.js"],'className:"console-banner",children:[','className:"console-banner",children:[w.jsx(OrbitSky,{mode:"staff"}),');

files["app.js"]=change(files["app.js"],'"footer",{children:(0,A.jsxs)("div",{className:"wrap",children:[','"footer",{children:(0,A.jsxs)("div",{className:"wrap",children:[A.jsx(OrbitSky,{mode:"bottom"}),');
mkdirSync(output,{recursive:true});
for(const [name,source] of Object.entries(files))writeFileSync(join(output,name),source);
for(const f of pictures)copyFileSync(asset(f),join(output,f));
for(const f of ["bundle-HALLDATA72.js","bundle-HALL3D72.js"])copyFileSync(join(input,f),join(output,f));
