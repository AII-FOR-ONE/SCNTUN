import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {buildOrbit} from "../orbit/adapter.mjs";
import {createCover} from "../../app/council/home.mjs";
import {publicHome} from "../../app/council/public.mjs";
import {createReports} from "../../app/orbit/reports.mjs";
import {createIndex,readings} from "../../app/orbit/conditions.mjs";

const [input,output]=process.argv.slice(2);
if(!input||!output||resolve(input)===resolve(output))throw Error("Provide v74 and a separate output path");
const read=p=>readFileSync(p,"utf8");
const asset=name=>new URL("../../app/"+name,import.meta.url);
const original=Object.fromEntries(["app.css","app.js","worker.mjs"].map(name=>[name,read(join(input,name))]));
const forms=read(asset("orbit/portal.css"));
const css=forms.slice(forms.indexOf(".page.inner .sc-desk .incident-note")).replace(/\.page\.inner \.orbit-sky\.inner canvas[^}]*}/g,"")+"\n"+read(asset("council/home.css"));
const files=buildOrbit(original,{createSpace:"()=>()=>null",paintSky:"null",createCover,createReports,createIndex,readings},css);
const revision="council-92dc79-v1";
function patch(key,from,to,until){
  const src=files[key],i=src.indexOf(from),j=until?src.indexOf(until,i+from.length):i+from.length;
  if(i<0||j<0||src.lastIndexOf(from)!==i)throw Error("Unexpected anchor "+from);
  files[key]=src.slice(0,i)+to+src.slice(j);
}
patch("app.js","Sky:OrbitSky, Mark:OO","Calendar:eh, Chat:gr, format:He, Mark:OO");
patch("app.js",'(0,P.jsxs)("section",{children:[(0,P.jsx)(nh,{label:"Upcoming"', '(0,P.jsxs)("section",{id:"upcoming",tabIndex:-1,children:[(0,P.jsx)(nh,{label:"Upcoming"');
patch("app.js",'Ol()==="/"&&location.hash==="#hub"&&document.getElementById("hub")','Ol()==="/"&&["#upcoming","#hub","#academic","#reach"].includes(location.hash)&&document.getElementById(location.hash.slice(1))');
files["worker.mjs"]=files["worker.mjs"].replaceAll("orbit-8a71b7a2-v1",revision);
patch("worker.mjs","async function scGuest(){",`
  ${publicHome}
  async function scGuest(){
    let site=et.find(x=>x.id==="site").data, items=[];
    try{
      const table=v();
      const [config,list]=await Promise.all([
        table.from("content").select("data").eq("id","site").maybeSingle(),
        table.from("content").select("kind,data").in("kind",["news","event","social"]).order("updated",{ascending:false}).limit(500)
      ]);
      if(config.data?.data)site=config.data.data;
      if(Array.isArray(list.data))items=list.data;
    }catch{}
    return Response.json(publicHome(site,items,E(Date.now())),{headers:S});
  }
  `,"async function scMyTickets(");
mkdirSync(output,{recursive:true});
for(const [name,source] of Object.entries(files))writeFileSync(join(output,name),source);
for(const f of ["bundle-HALLDATA72.js","bundle-HALL3D72.js"])copyFileSync(join(input,f),join(output,f));
