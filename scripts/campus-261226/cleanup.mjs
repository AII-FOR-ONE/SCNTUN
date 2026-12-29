import {lifecycle} from './retention.mjs'

// Patch only the v110 Worker. Route guards, existing role checks, exam
// review tokens, content revisions and quiz checks remain authoritative.
export function release111(source,lifecycle){
 function swap(a,b,end){
   const i=source.indexOf(a),j=end?source.indexOf(end,i+a.length):i+a.length
   if(i<0||j<0||source.lastIndexOf(a)!==i)throw Error("Worker anchor "+a)
   source=source.slice(0,i)+b+source.slice(j)
 }
 if(source.split("council-guide-110").length!==5)throw Error("Worker revision")
 source=source.replaceAll("council-guide-110","council-guide-111")
 swap('"/bundle-HALLDATA72.js":"scntun-site/', '"/bundle-HALLDATA111.js":"scntun-site/council-guide-111/bundle-HALLDATA111.js","/bundle-HALL3D111.js":"scntun-site/council-guide-111/bundle-HALL3D111.js","/bundle-HALLDATA72.js":"scntun-site/')
 swap("async function Xe(t){","const scLifecycle=("+lifecycle+")();\nasync function Xe(t){")
 swap('if(e==="schedule"){if(r!=="pin")',`if(e==="restore"||e==="delete"&&scLifecycle.kinds.has(r)){
   if(!scLifecycle.kinds.has(r))return g(void 0,403);
   const ok=await scLifecycle.move(s,d,r,n,e==="restore")
   return ok?c():g("รายการเปลี่ยนไป หมดเวลากู้คืน หรือมีข้อสอบที่เกี่ยวข้อง โปรดโหลดใหม่แล้วตรวจอีกครั้ง",409)
 }if(e==="schedule"){if(r!=="pin")`)
 swap('s.from("content").delete().eq("kind","sheet").in("data->>grade",se)', 's.from("content").update({kind:"bin_sheet",updated:new Date().toISOString()}).eq("kind","sheet").in("data->>grade",se)')
 swap('let{sheets:u,review:o}=Me(l);',`const locked=(await s.from("content").select("data").eq("kind","bin_quiz").throwOnError()).data;
 let{sheets:u,review:o}=Me(l);
 if(locked.some(q=>u.some(row=>row.id===q.data.sheetId)))return g("มีข้อสอบของชีทนี้ในถังขยะ กรุณากู้คืนหรือรอให้หมดอายุก่อนลบรวม",409);`)
 swap('action:"clearExam sheet"', 'action:"recycle exam sheet"')
 swap('p.data=(function sheetVisibility',`const split=scLifecycle.partition(p.data,kind=>t==="admin"&&k(u,kind));
 if(t==="admin")s.recycle=split.recycle;
 p.data=split.items;
 `,'p.data=p.data.map(({updated,...row})=>{')
 swap('await v().from("content").delete().eq("kind","camp").gt("data->>date","0000-00-00").lt("data->>date",E(Date.now())).throwOnError();',
   'r.waitUntil(scLifecycle.sweep(v(),e.FILES,e.R2_PUBLIC_URL,Date.now(),Rt,E(Date.now())).then(stats=>console.log("SCNTUN recycle",JSON.stringify(stats))).catch(()=>{console.error("SCNTUN recycle deferred");throw Error("Retry recycle")}));')
 return source
}
export const patchWorker=src=>release111(src,lifecycle)

export function cleanupUI(js){
 const swap=(a,b,end)=>{
   const i=js.indexOf(a),j=end?js.indexOf(end,i+a.length):i+a.length
   if(i<0||j<0||js.lastIndexOf(a)!==i)throw Error("Recycle anchor "+a)
   js=js.slice(0,i)+b+js.slice(j)
 }
 swap('w.jsx(gO,{k:key,rows:t,','w.jsx(gO,{k:key,rows:t,recycle:e.recycle,')
 swap('function gO({k:e,rows:t,year:a,','function gO({k:e,rows:t,recycle=[],year:a,')
 swap(' const editing=useEditing(e,p,v)',` const pending=recycle.filter(row=>row.kind===e&&row.expires>Date.now())
 const restoreLabel=row=>"ถังขยะ · กู้คืน "+[row.data.grade,row.data.title].filter(Boolean).join(" ")+" · ถึง "+new Date(row.expires).toLocaleString("th-TH",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Bangkok"})+" น."
 async function recover(row){
   if(v||!editing.canLeave())return
   if(row.expires<=Date.now())return alert("หมดเวลากู้คืนแล้ว")
   if(!confirm("กู้คืน “"+row.data.title+"” กลับไปเผยแพร่หรือไม่"))return
   b(true)
   try{if(await $o({op:"restore",k:e,id:row.id}))resetEditor()}finally{b(false)}
 }
 const editing=useEditing(e,p,v)`)
 swap('N.length]}),N.length>4&&','N.length,pending.length?" · ถังขยะ "+pending.length:""]}),N.length+pending.length>4&&')
 swap('(e==="sheet"?scSheets.grouped(N.filter(', 'pending.filter(row=>restoreLabel(row).toLowerCase().includes(h.toLowerCase())).concat(e==="sheet"?scSheets.grouped(N.filter(')
 swap('"data-archived":S.sheetArchived,onClick:()=>{U(S.data,S.id)},"aria-label":"', '"data-archived":!!S.expires,onClick:()=>S.expires?recover(S):U(S.data,S.id),"aria-label":S.expires?restoreLabel(S):"')
 swap('e==="sheet"?[S.sheetArchived?"พักไว้":"เผยแพร่",','S.expires?restoreLabel(S):e==="sheet"?["เผยแพร่",')
 swap('ชีทที่พักไว้จะไม่แสดงให้นักเรียนเห็น','ชีทสรุปก่อนสอบที่เกิน 365 วันและมีฉบับใหม่ชื่อ วิชา และชั้นเดียวกันอาจถูกล้างอัตโนมัติ เลือก “เก็บไว้ข้ามรอบสอบ” หากต้องการเก็บต่อ ถ้ากดลบเอง แตะรายการในถังขยะด้านล่างเพื่อกู้คืนได้ภายใน 48 ชั่วโมง','"})')
 const pencil=js.indexOf("w.jsx(PencilLabel,{})",js.indexOf("pending.filter("))
 if(pencil<0)throw Error("Missing edit label")
 js=js.slice(0,pencil)+"!S.expires&&"+js.slice(pencil)
 const begin=js.indexOf('function mO({rows:e})')
 const body=js.slice(begin,js.indexOf('function gO({',begin))
 const replace=(s,a,b)=>s.replaceAll([...a].map(ch=>ch.charCodeAt(0)>127?"\\u"+ch.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0'):ch).join(''),b)
 let text=replace(body,"ออกจากคลังแล้วกู้คืนอัตโนมัติไม่ได้","กู้คืนได้ภายใน 48 ชั่วโมง")
 text=replace(text,"ลบสรุปก่อนสอบแล้ว","ย้ายเข้าถังขยะแล้ว")
 text=replace(text,"ลบสรุปก่อนสอบ","ย้ายสรุปก่อนสอบเข้าถังขยะ")
 swap(body,text)
 const del='&&$o({op:"delete",k:e,id:y})'
 const start=js.lastIndexOf('confirm("',js.indexOf(del))
 swap(js.slice(start,js.indexOf(del)+del.length),'confirm(["pledge","policy","site"].includes(e)?"ลบรายการนี้?":"ย้ายรายการนี้ไปถังขยะหรือไม่ กู้คืนได้ภายใน 48 ชั่วโมง")'+del)
 return js
}
