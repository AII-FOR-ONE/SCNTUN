import assert from 'node:assert/strict';
import fs from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {campusRelease} from './campus-mobile.mjs';
const base=resolve(process.argv[2]||'.');
const out=fs.mkdtempSync(join(tmpdir(),'campus-test-'));
process.on('exit',()=>fs.rmSync(out,{recursive:true,force:true}));
const files=Object.fromEntries(['app.js','app.css','bundle-Y6MTAISY.js','bundle-RDGCMPAG.js','worker.mjs'].map(n=>[n,fs.readFileSync(join(base,n),'utf8')]));
const release=campusRelease(files,fs.readFileSync(new URL('../app/campus-mobile.css',import.meta.url),'utf8'));
for(const [file,body] of Object.entries(release))fs.writeFileSync(join(out,file),body);
fs.writeFileSync(join(out,'package.json'),'{"type":"module"}');
const load=name=>import(pathToFileURL(join(out,name)));
const {c:count,e:rooms,k:links,h:matches,t:coords,s:places}=await load('bundle-CAMPUSDATA70.js');
assert(places.find(p=>p.title==='ทางเชื่อม 1–3').hint.includes('ชั้น 2 และ 3'));

assert.deepEqual(count,[0,7,7,3]);
assert.deepEqual(links.find(m=>m.building===3).floors,[1,2,3]);
const added=rooms.filter(r=>r.building===3&&r.floor===3);
for (let [q,i] of [['100',0],['หอประชุม',0],['100 ปีสมเด็จย่า',0],['บันไดหลัง',1],['ทางเชื่อม',2]])assert(matches(added[i],q),q);
console.log(added.map(r=>[r.id,r.title,coords(r)]));
const src=fs.readFileSync(join(out,'bundle-CAMPUS3D70.js'),'utf8');
fs.writeFileSync(join(out,'test.mjs'),src+'\nexport {nu,qg,su};')
globalThis.document={createElement:()=>({getContext:()=>new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:()=>({width:96})},{get:(o,k)=>o[k]??(()=>{})})})};
const {nu,qg,su}=await load('test.mjs');
let {model,buildings}=nu();
assert.equal(buildings[3].length,3);
assert(buildings[3][2].getObjectByName("roof"));
for (let i=1;i<4;i++)for(let j=1;j<=count[i];j++){
 const obj=qg({place:i,floor:j,room:added[0]});
 assert(obj.children.length>0);su(obj)
}
console.log('model ok',model.children.length);su(model)

{
const {c:Qs,d:D0,e:Dl}=await load('bundle-CAMPUSDATA70.js');
const src=release['app.js'];

const Ce={useState:v=>[v,()=>{}],useMemo:f=>f(),useRef:()=>({current:null}),useEffect:()=>{}};
const make=(tag,props)=>({tag,...props}), q={jsx:make,jsxs:make};
const KR=eval('('+src.slice(src.indexOf('function KR({room:'),src.indexOf('function c0(){'))+')');
for(let t=1;t<=3;t++)for(let a=1;a<=Qs[t];a++){
 let selected, rooms=Dl.filter(r=>r.building===t&&r.floor===a);
 let el=KR({place:t,floor:a,room:rooms[0],choose:r=>selected=r}).children;
 let [bg,buttons]=el.children;
 assert.equal(buttons.length,rooms.length);
 if(t===3&&a===3){
  assert.equal(bg.tag,'span');
  for(let b of buttons){b.onClick();assert.equal(b.children,selected.name)}
 } else assert.equal(bg.src,'/floor-'+t+a+'.png');
}
console.log('verified interactive floor plans');
}
