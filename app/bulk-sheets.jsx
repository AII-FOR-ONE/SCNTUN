"use client";
import {createElement as h,useState,useEffect,useRef} from "react";
import {examLabel,keepLabel} from "./exam-sheets";
import {readSheets} from "./sheet-import";
const MAX_PDF=100*1024*1024, MAX_TOTAL=1024*1024*1024, MAX_FILES=300;
const gradeList=["ม.1","ม.2","ม.3","ม.4","ม.5","ม.6","ทุกชั้น"];
const norm=s=>String(s||"").normalize("NFC").trim().replace(/\s+/g," ").toLowerCase();
const identityKey=(d)=>[d.grade,d.subject,d.title].map(norm).join("|");
function describeSheet(path,fallback=""){
  const parts=path.normalize("NFC").replace(/\\/g,"/").split("/").filter(Boolean);
  const name=parts.pop()||"ชีท.pdf";
  const stem=name.replace(/\.pdf$/i,"").replace(/_+/g," ").trim();
  const digits=s=>s.replace(/[๑-๖]/g,c=>String(c.charCodeAt(0)-3664));
  const gradeMatch=s=>s.match(/(?:ม\.?\s*|มัธยมศึกษาปีที่\s*|grade\s*)([1-6๑-๖])(?![\d๐-๙])/i)?.[1];
  const folderGrade=parts.map(gradeMatch).find(Boolean);
  const grade=folderGrade||gradeMatch(stem);
  const manual=!grade&&(/คู่มือ|สารบัญ/i.test(stem)||/^00(?:\s|[-_])/i.test(stem));
  const title=stem.replace(/^(?:ม\.?\s*[1-6๑-๖]|grade\s*[1-6])[\s_.-]+/i,"").trim()||stem;
  return {title,subject:manual?"คู่มือและสารบัญ":title,grade:manual?"ทุกชั้น":grade?"ม."+digits(grade):fallback,manual};
}
function normalPDF(file){return {path:file.webkitRelativePath||file.name,size:file.size,read:async()=>file.type==="application/pdf"?file:new File([file],file.name,{type:"application/pdf"})};}
async function zipPDFs(file){
  if(file.size>MAX_TOTAL||file.size<22)throw Error("ZIP มีขนาดเกิน 1 GB หรือไฟล์ไม่สมบูรณ์");
  const tailStart=Math.max(0,file.size-65557);
  const tail=new DataView(await file.slice(tailStart).arrayBuffer());
  let end=-1;for(let i=tail.byteLength-22;i>=0;i--)if(tail.getUint32(i,true)===0x06054b50&&i+22+tail.getUint16(i+20,true)===tail.byteLength){end=i;break;}
  if(end<0)throw Error("ไม่พบสารบัญ ZIP");
  const n=tail.getUint16(end+10,true),len=tail.getUint32(end+12,true),off=tail.getUint32(end+16,true);
  if(tail.getUint16(end+4,true)||tail.getUint16(end+6,true)||tail.getUint16(end+8,true)!==n||n>4000||len>8*1024*1024||off+len>tailStart+end)throw Error("ZIP แบบแบ่งส่วนหรือ ZIP64 ไม่รองรับ");
  const bytes=await file.slice(off,off+len).arrayBuffer(),v=new DataView(bytes),decoder=new TextDecoder("utf-8",{fatal:true});
  const out=[];let pos=0,total=0;
  for(let i=0;i<n;i++){
    if(pos+46>v.byteLength||v.getUint32(pos,true)!==0x02014b50)throw Error("สารบัญ ZIP เสียหาย");
    const flags=v.getUint16(pos+8,true),method=v.getUint16(pos+10,true),compressed=v.getUint32(pos+20,true),size=v.getUint32(pos+24,true),nl=v.getUint16(pos+28,true),xl=v.getUint16(pos+30,true),cl=v.getUint16(pos+32,true),local=v.getUint32(pos+42,true);
    const next=pos+46+nl+xl+cl;if(next>v.byteLength)throw Error("สารบัญ ZIP ไม่สมบูรณ์");
    let path="";try{path=decoder.decode(new Uint8Array(bytes,pos+46,nl));}catch{throw Error("ZIP ต้องใช้ชื่อไฟล์แบบ UTF-8");}pos=next;
    if(!/\.pdf$/i.test(path)||path.split("/").some(p=>p==="__MACOSX"||p.startsWith("._")||p.startsWith(".")))continue;
    if(!size||size>MAX_PDF||flags&1||![0,8].includes(method)||local+30>off||compressed>file.size||path.split("/").some(p=>p===".."))throw Error("PDF ใน ZIP ไม่รองรับหรือเกิน 100 MB: "+path);
    total+=size;if(total>MAX_TOTAL||out.length>=MAX_FILES)throw Error("รองรับไม่เกิน 300 PDF และขนาดรวม 1 GB");
    out.push({path,size,read:async()=>{
      const head=new DataView(await file.slice(local,local+30).arrayBuffer());
      if(head.byteLength!==30||head.getUint32(0,true)!==0x04034b50||head.getUint16(8,true)!==method)throw Error("หัวไฟล์ ZIP ไม่ถูกต้อง");
      const start=local+30+head.getUint16(26,true)+head.getUint16(28,true);
      if(start+compressed>off)throw Error("ขนาดไฟล์ ZIP ไม่ถูกต้อง");
      const blob=file.slice(start,start+compressed);
      let result=blob;
      if(method===8){
        if(typeof DecompressionStream!=="function")throw Error("เบราว์เซอร์นี้อ่าน ZIP ไม่ได้ โปรดเลือก PDF แยกตามชั้น");
        const reader=blob.stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
        const chunks=[];let count=0;try{while(true){const item=await reader.read();if(item.done)break;count+=item.value.byteLength;if(count>size||count>MAX_PDF)throw Error("ขนาดหลังแตก ZIP ไม่ตรง");chunks.push(item.value);}}finally{await reader.cancel().catch(()=>{});}
        result=new Blob(chunks);
      }
      if(result.size!==size)throw Error("ขนาด PDF ไม่ตรง");
      return new File([result],path.split("/").pop(),{type:"application/pdf"});
    }});
  }
  return out;
}
async function checkedPDF(entry){
  const file=await entry.read();
  if(!file.size||file.size>MAX_PDF)throw Error("ไฟล์เกิน 100 MB หรือไม่มีข้อมูล");
  const header=new TextDecoder().decode(await file.slice(0,1024).arrayBuffer());
  if(!header.includes("%PDF-"))throw Error("ไฟล์นี้ไม่ใช่ PDF");
  return file;
}
async function postJSON(path,body){
  const res=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(45000)});
  if(!res.ok)throw Error("บันทึก/เชื่อมต่อไม่สำเร็จ (HTTP "+res.status+")");
  return res.json();
}
async function uploadPDF(file){
  const {signed,url}=await postJSON("/api/upload/presign",{kind:"sheet",size:file.size,type:"application/pdf"});
  if(!signed||!url)throw Error("ไม่ได้รับลิงก์อัปโหลด");
  const res=await fetch(signed,{method:"PUT",headers:{"Content-Type":"application/pdf"},body:file,signal:AbortSignal.timeout(180000)});
  if(!res.ok)throw Error("อัปโหลด PDF ไม่สำเร็จ (HTTP "+res.status+")");
  return url;
}
function BulkSheets({rows}){
  const [collection,setCollection]=useState(keepLabel);
  const [entries,E]=useState([]),[fallback,G]=useState(""),[busy,B]=useState(""),[message,N]=useState(""),[review,R]=useState(false),[permission,P]=useState(false);
  const lock=useRef(false),stop=useRef(false),folder=useRef(null),seq=useRef(0);
  useEffect(()=>{if(folder.current){folder.current.setAttribute("webkitdirectory","");folder.current.setAttribute("directory","");}},[]);
  useEffect(()=>{stop.current=false;return()=>{stop.current=true;};},[]);
  const existing=new Set(rows.filter(r=>r.kind==="sheet").map(r=>identityKey(r.data)));
  const selected=entries.filter(r=>r.include&&r.status!=="saved");
  const counts={};for(const r of selected)counts[identityKey(r)]=(counts[identityKey(r)]||0)+1;
  const conflict=r=>existing.has(identityKey(r))||counts[identityKey(r)]>1;
  const valid=r=>gradeList.includes(r.grade)&&r.title.trim()&&r.subject.trim()&&r.size>0&&r.size<=MAX_PDF&&!conflict(r);
  const patch=(id,delta)=>E(prev=>prev.map(r=>r.id===id?{...r,...delta}:r));
  const edit=(id,delta)=>{R(false);patch(id,delta);};
  async function add(files){
    if(lock.current||!files.length)return;lock.current=true;B("เลือกไฟล์");N("");R(false);P(false);
    try{
      let found=[];for(const file of files){if(/\.zip$/i.test(file.name))found.push(...await zipPDFs(file));else if(/\.pdf$/i.test(file.name))found.push(normalPDF(file));}
      if(!found.length)throw Error("ไม่พบไฟล์ PDF");
      if(found.length+entries.length>MAX_FILES||[...found,...entries].reduce((s,f)=>s+f.size,0)>MAX_TOTAL)throw Error("รองรับไม่เกิน 300 PDF และขนาดรวม 1 GB");
      const paths=new Set(entries.map(r=>norm(r.path)+"|"+r.grade));const added=[];
      for(const f of found){const meta=describeSheet(f.path,fallback);const key=norm(f.path)+"|"+meta.grade;if(paths.has(key))continue;paths.add(key);added.push({...f,...meta,id:++seq.current,include:true,status:"new",questions:[],note:""});}
      E(prev=>[...prev,...added].sort((a,b)=>a.grade.localeCompare(b.grade)||a.subject.localeCompare(b.subject,"th")));
      N("เพิ่ม "+added.length+" PDF · ตรวจชั้นและวิชาก่อนสร้างควิซ");
    }catch(e){N(e.message||"เปิดไฟล์ไม่สำเร็จ");}finally{lock.current=false;B("");}
  }
  async function prepare(){
    if(lock.current)return;lock.current=true;stop.current=false;B("สร้างควิซ");R(false);N("");
    try{const todo=selected.filter(r=>r.status!=="ready"&&r.status!=="uncertain"&&valid(r));let n=0;
      for(const r of todo){if(stop.current)break;N("อ่าน PDF "+(++n)+"/"+todo.length+" · "+r.title);patch(r.id,{status:"reading",note:""});
        try{const file=await checkedPDF(r);const scan=r.manual?{questions:[],failed:0}:await readSheets([file],0,r.subject+" "+r.grade);if(scan.failed)throw Error("เปิด PDF ไม่ได้");
          const questions=scan.questions;patch(r.id,{status:"ready",questions,note:r.manual?"คู่มือ ไม่สร้างควิซ":questions.length?questions.length+" ข้อ · ตรวจคำถามก่อนเผยแพร่":"อ่านได้ไม่พอสร้างควิซ · สามารถลงชีทโดยไม่มีควิซได้"});
        }catch(e){patch(r.id,{status:"error",note:e.message||"อ่านไม่สำเร็จ"});}
      }N(stop.current?"หยุดหลังจบไฟล์ล่าสุดแล้ว":"อ่านเสร็จแล้ว · เปิดดูคำถามและตรวจรายการก่อนเผยแพร่");
    }finally{lock.current=false;B("");}
  }
  async function publish(){
    if(lock.current||!review||!permission||!selected.length||selected.some(r=>r.status!=="ready"||!valid(r)))return;
    lock.current=true;stop.current=false;B("เผยแพร่");N("");let saved=0;
    try{for(const r of selected){if(stop.current)break;N("เผยแพร่ "+(saved+1)+"/"+selected.length+" · "+r.title);let url=r.url;
        try{patch(r.id,{status:"uploading",note:"กำลังอัปโหลด"});if(!url){url=await uploadPDF(await checkedPDF(r));patch(r.id,{url});}
          patch(r.id,{status:"saving",note:"กำลังบันทึกรายการ"});
          // An ambiguous save must be checked in the library before any retry.
          try{await postJSON("/api/manage",{op:"save",k:"sheet",id:"",d:{title:r.title.trim(),subject:r.subject.trim(),grade:r.grade,collection,url,more:"",certified:false,practice:JSON.stringify(r.questions)}});}
          catch(e){patch(r.id,{status:"uncertain",note:"ยังยืนยันการบันทึกไม่ได้ · ตรวจคลังชีทก่อนนำเข้าซ้ำ"});N("หยุด: "+r.title+" · ตรวจคลังชีทก่อนทำต่อ");break;}
          patch(r.id,{status:"saved",note:"เผยแพร่แล้ว"});saved++;
        }catch(e){patch(r.id,{status:"ready",note:e.message||"อัปโหลดไม่สำเร็จ"});N("หยุดที่ "+r.title+" · แก้ปัญหาแล้วกดเผยแพร่ใหม่");break;}
      }
      if(saved===selected.length)N("เผยแพร่สำเร็จ "+saved+" วิชา/รายการ");
      if(stop.current)N("หยุดแล้ว · เผยแพร่สำเร็จ "+saved+" รายการ");
    }finally{lock.current=false;B("");R(false);if(saved)window.dispatchEvent(new Event("scntun:saved"));}
  }
  const button=(label,fn,disabled=false)=>h("button",{type:"button",className:"btn",onClick:fn,disabled},label);
  const input=(label,value,onChange,disabled)=>h("label",{style:{minWidth:0}},label,h("input",{value,onChange:e=>onChange(e.target.value),disabled}));
  const select=(label,value,onChange,disabled,all=false)=>h("label",null,label,h("select",{value,onChange:e=>onChange(e.target.value),disabled},h("option",{value:""},all?"อ่านจากโฟลเดอร์/ชื่อไฟล์":"เลือกชั้น"),...gradeList.map(g=>h("option",{key:g,value:g},g))));
  const ready=selected.filter(r=>r.status==="ready").length,done=entries.filter(r=>r.status==="saved").length;
  return h("section",{className:"panel",style:{display:"grid",gap:12,marginBottom:16}},
    h("div",null,h("small",{style:{color:"var(--accent)",fontWeight:700}},"SCNTUN · BULK SHEET IMPORT"),h("h2",null,"นำเข้าชีททั้งโฟลเดอร์"),h("p",null,"1 PDF = 1 ชีท · จัดชั้นและหมวดวิชาจากชื่อโฟลเดอร์และไฟล์ · สร้างควิซแยกกัน")),
    h("p",null,"iPad: แอปไฟล์ → กดโฟลเดอร์ SCNTUNSheet ค้าง → บีบอัด → เลือก ZIP ด้านล่าง หรือเลือก PDF หลายไฟล์ทีละระดับชั้น"),
    h("label",null,"รอบสอบสำหรับชุดนี้",h("select",{value:collection,disabled:!!busy,onChange:e=>{setCollection(e.target.value);R(false)}},...[keepLabel,examLabel].map(v=>h("option",{key:v,value:v},v)))),
    select("ชั้นสำรองเมื่อไฟล์ไม่มีชื่อชั้น",fallback,G,!!busy,true),
    h("div",{style:{display:"grid",gap:8,gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))"}},
      h("label",{className:"file-picker"},h("strong",null,"เลือกโฟลเดอร์ ม.1–ม.6"),h("input",{ref:folder,type:"file",multiple:true,disabled:!!busy,"aria-label":"นำเข้าทั้งโฟลเดอร์",onChange:e=>{void add(Array.from(e.target.files||[]));e.target.value="";}})),
      h("label",{className:"file-picker"},h("strong",null,"เลือก ZIP หรือ PDF หลายไฟล์"),h("input",{type:"file",multiple:true,accept:".zip,.pdf,application/zip,application/pdf",disabled:!!busy,"aria-label":"นำเข้า ZIP หรือ PDF",onChange:e=>{void add(Array.from(e.target.files||[]));e.target.value="";}}))),
    h("small",null,"สูงสุด 300 PDF · ไฟล์ละ 100 MB · รวม 1 GB · คู่มือ/สารบัญแยกเป็นหมวดทุกชั้น"),
    entries.length?h("div",{style:{display:"grid",gap:10}},
      h("strong",null,entries.length+" ไฟล์ · พร้อมเผยแพร่ "+ready+" · สำเร็จ "+done+" · เลือก "+selected.length),
      h("div",{className:"tabs",style:{flexWrap:"wrap"}},...gradeList.map(g=>h("span",{key:g,style:{padding:6}},g+" "+entries.filter(r=>r.grade===g).length)),h("span",null,"ยังไม่จัดชั้น "+entries.filter(r=>!r.grade).length)),
      fallback?button("ใช้ชั้นสำรองกับไฟล์ที่ยังไม่จัดชั้น",()=>{R(false);E(prev=>prev.map(r=>!r.grade&&r.status!=="saved"?{...r,grade:fallback}:r));},!!busy):null,
      h("div",{style:{display:"grid",gap:8,maxHeight:530,overflowY:"auto",padding:3}},...entries.map(r=>h("details",{key:r.id,style:{border:"1px solid var(--line)",borderRadius:12,padding:12}},
        h("summary",{style:{cursor:"pointer"}},(r.status==="saved"?"✓ ":r.include?"":"ไม่เลือก · ")+(r.grade||"ยังไม่จัดชั้น")+" · "+r.title+" · "+(r.status==="saved"?"เผยแพร่แล้ว":r.status==="uncertain"?"ตรวจคลังก่อน":r.status==="ready"?"พร้อม "+r.questions.length+" ข้อ":r.status==="error"?"อ่านไม่สำเร็จ":"รอตรวจ")),
        h("div",{style:{display:"grid",gap:8,marginTop:8}},
          h("small",{style:{overflowWrap:"anywhere"}},r.path+" · "+(r.size/1048576).toFixed(1)+" MB"),
          h("label",null,h("input",{type:"checkbox",checked:r.include,disabled:!!busy||r.status==="saved"||r.status==="uncertain",onChange:e=>edit(r.id,{include:e.target.checked})})," นำเข้ารายการนี้"),
          input("ชื่อชีท",r.title,v=>edit(r.id,{title:v}),!!busy||r.status==="saved"||r.status==="uncertain"),
          input("หมวดวิชา",r.subject,v=>edit(r.id,{subject:v}),!!busy||r.status==="saved"||r.status==="uncertain"),
          select("ระดับชั้น",r.grade,v=>edit(r.id,{grade:v}),!!busy||r.status==="saved"||r.status==="uncertain"),
          conflict(r)&&r.status!=="saved"?h("p",{role:"alert"},"ชื่อชีทและหมวดซ้ำกับรายการเดิมหรือไฟล์อื่น · ไม่เผยแพร่ทับอัตโนมัติ"):null,
          r.note?h("small",null,r.note):null,
          ...r.questions.map((q,i)=>h("div",{key:i,style:{padding:8,borderTop:"1px solid var(--line)"}},h("b",null,"ข้อ "+(i+1)+" · หน้า "+q.page),h("p",null,q.prompt),h("ol",null,...q.options.map((o,j)=>h("li",{key:j},o+(j===q.correct?" ✓ คำตอบ":"")))),q.explain?h("p",null,"วิธีคิด · "+q.explain):null,button("ลบข้อนี้",()=>edit(r.id,{questions:r.questions.filter((_,j)=>i!==j)}),!!busy||r.status==="saved"||r.status==="uncertain"))))))),
      h("p",null,"ระบบคัดเนื้อหาจาก 60 หน้าแรกส่งให้ Cloudflare AI ร่างโจทย์ 10–12 ข้อต่อไฟล์ พร้อมเฉลยและเลขหน้า โปรดใช้ไฟล์ที่ไม่มีข้อมูลส่วนตัวและตรวจคำตอบก่อนเผยแพร่"),
      button("อ่าน PDF และสร้างควิซแยกวิชา",prepare,!!busy||!selected.some(r=>valid(r)&&!["ready","uncertain"].includes(r.status))),
      h("label",null,h("input",{type:"checkbox",checked:review,disabled:!!busy,onChange:e=>R(e.target.checked)})," ตรวจชื่อ ชั้น หมวด และคำถามแล้ว (รวมชีทที่ไม่มีควิซ)"),
      h("label",null,h("input",{type:"checkbox",checked:permission,disabled:!!busy,onChange:e=>P(e.target.checked)})," มีสิทธิ์เผยแพร่เอกสารและไม่มีข้อมูลส่วนตัวที่ไม่ควรเปิดเผย"),
      button("เผยแพร่ "+selected.length+" รายการ",publish,!!busy||!permission||!review||!selected.length||selected.some(r=>r.status!=="ready"||!valid(r))),
      busy?button("หยุดหลังไฟล์ปัจจุบัน",()=>{stop.current=true;}):null,
      button("ล้างรายการที่ยังไม่เผยแพร่",()=>{E(prev=>prev.filter(r=>r.status==="saved"));R(false);P(false);N("");},!!busy)
    ):null,
    message?h("p",{role:"status","aria-live":"polite",style:{overflowWrap:"anywhere"}},message):null);
}

export default BulkSheets;
