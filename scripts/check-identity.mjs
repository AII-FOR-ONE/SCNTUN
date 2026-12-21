// Run against the compiled release directory. No network or production student data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=resolve(process.argv[2]||"next");
const load=name=>import(pathToFileURL(join(dir,name)));
const {default:worker}=await load("worker.mjs");
const {e:rooms,c:floors}=await load("bundle-HALLDATA72.js");
assert.deepEqual(floors,[0,7,7,3]);
assert.equal(rooms.filter(r=>r.building===3&&r.floor===3).length,6);
const read=k=>fs.readFileSync(join(dir,k),'utf8');
const src=read('bundle-HALL3D72.js').replace('"./bundle-HALLDATA72.js"',JSON.stringify(pathToFileURL(join(dir,'bundle-HALLDATA72.js')).href));
globalThis.document={createElement:()=>({getContext:()=>new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:()=>({width:96})},{get:(o,k)=>o[k]??(()=>{})})})};
const {nu,qg,su}=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {nu,qg,su}').toString('base64'));
const {model,buildings}=nu();
assert.equal(buildings[3].length,3);
assert(buildings[3][2].getObjectByName("roof"));
for(let i=1;i<=3;i++)for(let j=1;j<=floors[i];j++){
 const obj=qg({place:i,floor:j});
 assert(obj.children.length>0);su(obj);
}
su(model);delete globalThis.document;
Object.assign(process.env,{SUPABASE_SERVICE_ROLE_KEY:"stub",NEXT_PUBLIC_SUPABASE_URL:"https://school.invalid",NEXT_PUBLIC_SUPABASE_ANON_KEY:"stub"});
const tickets=[];
const campus = read("worker.mjs").includes("function airIndex(");
const time = new Date(Date.now()+7*36e5).toISOString().slice(0,16);
let airCalls = 0;
let count=0;
const site={id:"site",kind:"site",data:{name:"SCNTUN",privacy:"internal"}};
globalThis.fetch=async (url,options={})=>{
 const p=new URL(url),q=p.searchParams, name=p.pathname.split('/').pop();
 const json=body=>Response.json(body);
 if(name==='user'){
   count++;
   const id=options.headers.Authorization.slice(7);
   return json({id,email:id+'@ntun.ac.th',app_metadata:{provider:'google'},email_confirmed_at:true});
 }
 if(name==='profiles'){
   const id=q.get('id').slice(3);
   return json({id,role:'student',email:id+'@ntun.ac.th'});
 }
 if(name==='content')return json([site]);
 if(name==='years')return json([{year:2570}]);
 if(name==='portal_revision')return json([{version:1}]);
 if(name==='posts')return new Response(null,{headers:{'Content-Range':'0-0/0'}});
 if(name==='allow_hit')return json(true);
 if(name==='tickets'){
   assert.equal(q.get("select"),"id,body,status,reply,created");
   const scrub=({id,body,status,reply,created})=>({id,body,status,reply,created});
   if(options.method==="POST"){
     const item={...JSON.parse(options.body),id:crypto.randomUUID(),created:new Date().toISOString()};
     tickets.push(item);return json(scrub(item));
   }
   assert(q.get("submitter_id")?.startsWith("eq."));
   return json(tickets.filter(x=>"eq."+x.submitter_id===q.get("submitter_id")).map(scrub));
 }
 if (p.hostname === "air-quality-api.open-meteo.com") {
   airCalls++;
   return json({current:{pm2_5:13,us_aqi_pm2_5:60,time}});
 }
 if(name==='nearest_city')return json({data:{city:'test',current:{pollution:{aqius:42,ts:new Date().toISOString()}}}});
 return new Response(null,{status:404});
};
async function call(path,user,body,route){
 const headers={"Content-Type":"application/json"};
 if(user)headers.Authorization="Bearer "+user;
 if(route)headers["x-route"]=route;
 return worker.fetch(new Request("https://local.invalid/api/"+path,{method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,headers}),{}, {waitUntil(){}});
}
for(const path of ["conditions","board","my-tickets","discover","student","staff","practice","upload/presign","manage"]){
 assert.equal((await call(path,null,path==="manage"?{op:"ticket"}:null)).status,401,path);
}
assert.equal((await call("page",null,null,"/feedback")).status,401);
const guest=await (await call("page")).json();
assert.equal(guest.role,"guest");assert.equal(guest.rows[0].data.privacy,undefined);
const student=await (await call("page","a",null,"/feedback")).json();
assert.equal(student.role,"student");assert.equal(student.extra.error,undefined);
const body={op:"ticket",d:{body:"[ทดสอบ] ข้อความทดสอบ",submitter_id:"b"}};
count=0;
const saved=await call("manage","a",body);
assert.equal(saved.status,201);
assert.equal(count,1);
assert.equal((await saved.json()).code,undefined);
assert.equal(tickets[0].submitter_id,"a");
assert.equal((await (await call("my-tickets?submitter_id=a","b")).json()).rows.length,0);
assert.equal((await (await call("my-tickets","a")).json()).rows.length,1);
assert.equal((await call("manage","a",{op:"lookup",code:"old"})).status,410);
assert.equal((await call("my-tickets?page=-1","a")).status,400);
process.env.IQAIR_API_KEY="stub";
const reading = (await (await call("conditions","a")).json()).pm;
if (campus) {
  assert(airCalls > 0);
  assert.equal(reading.aqi.index,60);
  assert.equal(reading.iq,undefined);
  assert(!read("worker.mjs").includes("api.airvisual.com"));
} else assert.equal(reading.iq.index,42);
console.log("Guest gate, authenticated portal, ticket isolation, air quality and 17 model floors passed.");
const {s:places}=await load("bundle-HALLDATA72.js");
assert.equal(places[26].title,"สโมสรสัมมากร 2");
assert(places[2].full.includes("90 พรรษา"));
assert(places[31].title==="หอพระ");
assert(rooms.find(r=>r.id==="33-p1").name.includes("ในอาคาร"));
assert(!src.includes("rearStairs")&&!src.includes("s(l+10,e+.27,h+1"));
const js=read("app.js");
assert(!js.includes("\\xB5g/m")&&!js.includes("µg/m"));
const score=campus ? (await import("../app/campus/air.mjs")).airIndex : Function("return "+read("worker.mjs").split("function scScore(pm,iq){")[1].split("async function W()")[0].replace(/^/,"function scScore(pm,iq){"))();
for(const [avg,n] of [[0,0],[9,50],[9.1,51],[35.4,100],[35.5,101],[55.4,150],[55.5,151],[125.5,201],[225.5,301],[325.4,500],[330,"500+"]]){
  assert.equal(score({monitor:{avg}}).index,n);
}
assert.equal(score({value:65}),null);
assert.equal(score({value:33,modelIndex:60}).index,60);
if (!campus) assert.equal(score({monitor:{avg:320}},{index:45}).index,45);
else {
  assert.equal(score({estimatedAvg:9.19,modelIndex:5}).index,51);
  assert.equal(score({monitor:{avg:35.4},estimatedAvg:9.19}).index,100);
  assert.equal(score({value:35,modelIndex:null}),null);
}
console.log("Campus names, indoor stairs and AQI source selection passed.");
