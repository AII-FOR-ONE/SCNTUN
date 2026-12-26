export function validRooms(schedule,codes){
  if(!schedule || typeof schedule.term!=="string" || !/^[12]\/2[56]\d{2}$/.test(schedule.term) ||
     !schedule.assignments || typeof schedule.assignments!=="object" || Array.isArray(schedule.assignments))return false;
  const entries=Object.entries(schedule.assignments);
  return entries.length>0 && entries.length<=180 &&
    entries.every(([key,code])=>/^[1-6]\/[1-9]\d?$/.test(key) && typeof code==="string" && codes.has(code)) &&
    new Set(Object.values(schedule.assignments)).size===entries.length;
}

export async function publishRooms(db, actor, input, allowed, bad, done){
  if(!validRooms(input,new Set(allowed)))return bad("ข้อมูลห้องไม่ครบ ซ้ำ หรือไม่พบในผัง");
  const {term,assignments,previous}=input;
  const id="campus-homerooms",kind="homerooms",data={term,assignments,revision:crypto.randomUUID()};
  const table=db.from("content");
  if(previous){
    const {data:changed}=await table.update({data,updated:new Date().toISOString()})
      .eq("id",id).eq("kind",kind).eq("data->>revision",previous).select("id").throwOnError();
    if(!changed?.length)return bad("ตารางมีการแก้ไขแล้ว กรุณาโหลดหน้าใหม่ก่อนนำเข้าอีกครั้ง",409);
  }else{
    await table.insert({id,kind,data}).throwOnError();
  }
  await db.from("activity_logs").insert({actor:actor.id,action:"publish homerooms",target:term+" / "+Object.keys(assignments).length}).throwOnError();
  return done({ok:true,data});
}

export async function readSchedules(files,progress){
  if(!files.length||files.length>6)throw Error("เลือก PDF ได้ครั้งละ 1–6 ไฟล์");
  const pdf=await import("/pdf.min.mjs");
  pdf.GlobalWorkerOptions.workerSrc="/pdf.worker.min.mjs";
  const draft={term:"",assignments:{}};
  for(const file of files){
    if(file.size>20*1024*1024)throw Error(file.name+" มีขนาดเกิน 20 MB");
    const job=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false});
    try{
      const doc=await job.promise;
      if(doc.numPages>100) throw Error("เลือกไฟล์ไม่เกิน 100 หน้า");
      for(let i=1;i<=doc.numPages;i++){
        const ref=file.name+" หน้า "+i;
        progress("กำลังอ่าน "+ref);
        const page=await doc.getPage(i);
        const {items}=await page.getTextContent();
        const text=items.map(x=>(x.str||"")+(x.hasEOL?"\n":"")).join("")
          .replace(/[๐-๙]/g,d=>String(d.charCodeAt(0)-3664)).replace(/[^\S\n]/g,"").replace(/ํา/g,"ำ");
        const section=/ชั้นม\.?([1-6]\/[1-9]\d?)(?!\d)/.exec(text)?.[1];
        const room=/ห้อง(?:เรียน)?ประจ[ำา](?:ชั้น)?[:：]?(\d{4})(?!\d)/.exec(text)?.[1];
        const term=/ภาคเรียนที่([12])ปีการศึกษา(2[56]\d{2})/.exec(text);
        page.cleanup();
        if(!section||!room||!term)throw Error(ref+" อ่านชั้น ห้อง หรือเทอมไม่ได้ โปรดใช้ PDF ตารางนักเรียนที่เลือกข้อความได้");
        if(draft.term && draft.term!==term[1]+"/"+term[2]) throw Error("กรุณาเลือกตารางของภาคเรียนเดียวกัน");
        if(draft.assignments[section])throw Error(ref+" ซ้ำกับ ม."+section);
        draft.term=term[1]+"/"+term[2];
        draft.assignments[section]=room;
      }
    }finally{await job.destroy()}
  }
  return draft;
}

export function createRooms(React,original,api,parse,validate){
  const h=React.createElement;
  const codes=new Set(original.filter(r=>/^\d{4}$/.test(r.code)&&original.filter(x=>x.code===r.code).length===1).map(r=>r.code));
  let snapshot;
  function current(rows){return rows?.find(r=>r.id==="campus-homerooms"&&r.kind==="homerooms")?.data}
  function resolve(rows){
    const schedule=current(rows);
    if(!validate(schedule,codes))return;
    if(snapshot&&snapshot.revision===schedule.revision)return snapshot;
    const byCode=new Map(Object.entries(schedule.assignments).map(([key,code])=>[code,key]));
    const rooms=original.map(r=>{
      const key=byCode.get(r.code);
      if(!key&&!/^ม\.\d\/\d+$/.test(r.name))return r;
      const section=Number(key?.split("/")[1]);
      const program=!key?"":section<=3?"EP":section<=5?"Gifted":"ห้องปกติ";
      const name=key?"ม."+key:"ห้องเรียน";
      return {...r,retired:true,program,name,title:[r.code,name,program].filter(Boolean).join(" · "),
        where:"อาคาร "+r.building+" ชั้น "+r.floor+" · "+schedule.term};
    });
    snapshot={rooms,...schedule};
    return snapshot;
  }

  function Editor({rows}){
    const [draft,set]=React.useState(),[busy,wait]=React.useState(false),[message,say]=React.useState("");
    const live=current(rows);
    const grades=new Set(Object.keys(draft?.assignments||{}).map(k=>k[0]));
    const same=live?.term===draft?.term;
    const retained=same?Object.entries(live?.assignments||{}).filter(([key])=>!grades.has(key[0])):[];
    const next={term:draft?.term,assignments:{...Object.fromEntries(retained),...draft?.assignments},previous:draft?.previous};
    const valid=validate(next,codes);
    async function publish(){
      if(!draft||!valid||busy)return;
      wait(true);
      try{
        if(await api({op:"schedule",k:"pin",d:next})){
          set(undefined);say("เผยแพร่ตาราง "+next.term+" แล้ว");
          window.dispatchEvent(new Event("scntun:saved"));

        }
      }finally{wait(false)}
    }
    async function select(e){
      const files=Array.from(e.target.files||[]);
      e.target.value="";
      if(!files.length)return;
      wait(true);set(undefined);
      try{
        const imported=await parse(files,say);
        set({...imported,previous:live?.revision});say("");
      }catch(error){say(error.message||"อ่าน PDF ไม่สำเร็จ")}
      finally{wait(false)}
    }
    return h("section",{className:"panel schedule-editor"},
      h("h3",null,"ตารางเรียนและห้องประจำชั้น"),
      h("p",null,live?"กำลังแสดงเทอม "+live.term+" · "+Object.keys(live.assignments).length+" ห้อง":"ยังไม่มีตารางเรียน"),
      h("label",null,"เลือก PDF ตารางนักเรียนฉบับเต็มของแต่ละระดับชั้น",
        h("input",{type:"file",multiple:true,accept:".pdf,application/pdf",disabled:busy,onChange:select})),
      h("small",null,"อ่านไฟล์ในเครื่อง เก็บเฉพาะภาคเรียน ชั้นเรียน และเลขห้อง"),
      h("p",{role:"status"},message),
      draft&&h("div",null,
        h("h3",null,"ตรวจสอบเทอม "+draft.term+" · รวม "+Object.keys(next.assignments).length+" ห้อง"),
        h("p",null,same?"แทนที่ทั้งระดับชั้นที่เลือก คงระดับอื่นของเทอมนี้ไว้":"เมื่อเปลี่ยนเทอม แผนที่จะแสดงเฉพาะชั้นที่นำเข้าครั้งนี้"),
        Array.from(grades).sort().map(g=>{
          const keys=Object.keys(draft.assignments).filter(k=>k[0]===g).sort((a,b)=>a.localeCompare(b,"en",{numeric:true}));
          return h("fieldset",{key:g},h("legend",null,"ม."+g+" · "+keys.length+" ห้อง"),
            keys.map(k=>h("label",{key:k},"ม."+k,h("input",{inputMode:"numeric",maxLength:4,value:draft.assignments[k],
              "aria-invalid":!codes.has(draft.assignments[k])||Object.values(next.assignments).filter(v=>v===draft.assignments[k]).length>1,
              onChange:e=>set({...draft,assignments:{...draft.assignments,[k]:e.target.value}})}))));
        }),
        !valid&&h("p",{role:"alert"},"แก้เลขห้องที่ซ้ำหรือไม่พบตำแหน่งชัดเจนในผัง"),
        h("button",{className:"btn",disabled:!valid||busy,onClick:publish},"เผยแพร่ห้องประจำชั้น"),
        h("button",{disabled:busy,onClick:()=>set(undefined)},"ยกเลิก")));
  }
  return {Editor,resolve};
}
