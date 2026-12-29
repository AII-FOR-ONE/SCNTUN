// Roles and session are checked by the Worker before these operations.
export function lifecycle(){
 const age=48*60*60*1000
 const year=365*86400e3
 const kinds=new Set("sheet subject quiz news event social portfolio person house camp plan pin".split(" "))
 const prefix="bin_"
 const bins=[...kinds].map(k=>prefix+k)
 const retired=new Set([...kinds].map(k=>"retiring_"+k))
 function partition(rows,canEdit,now=Date.now()){
   const items=[],recycle=[]
   for(const row of rows){
     if(retired.has(row.kind))continue
     if(!row.kind.startsWith(prefix)){items.push(row);continue}
     const kind=row.kind.slice(prefix.length),expires=Date.parse(row.updated)+age
     if(!kinds.has(kind)||!canEdit(kind)||!(expires>now))continue
     const {title,grade,subject,building,floor}=row.data
     recycle.push({kind,id:row.id,expires,data:{title:String(title||[building,floor].filter(Boolean).join(" ")||row.id),grade,subject}})
   }
   return {items,recycle}
 }
 async function move(db,actor,kind,id,restore){
   if(!kinds.has(kind)||typeof id!=="string"||!id)return false
   const from=restore?prefix+kind:kind,to=restore?kind:prefix+kind
   const now=new Date()
   const {data:row}=await db.from("content").select("id,updated,data").eq("kind",from).eq("id",id).maybeSingle().throwOnError()
   if(!row||!row.updated||restore&&!(Date.parse(row.updated)+age>+now))return false
   if(restore&&kind==="quiz"){
     const {data:parent}=await db.from("content").select("id").eq("kind","sheet").eq("id",row.data.sheetId).maybeSingle().throwOnError()
     if(!parent)return false
   }
   if(!restore&&kind==="sheet"){
     const {data:attached}=await db.from("content").select("id").in("kind",["quiz","bin_quiz"]).contains("data",{sheetId:id}).limit(1).throwOnError()
     if(attached.length)return false
   }
   const {data:out}=await db.from("content").update({kind:to,updated:now.toISOString()}).eq("kind",from).eq("id",id).eq("updated",row.updated).select("id").throwOnError()
   if(out.length!==1)return false
   await db.from("activity_logs").insert({actor:actor.id,action:(restore?"restore ":"recycle ")+kind,target:id}).throwOnError()
   return true
 }
 // Local file ownership is limited to this uploader and its exact directory.
 function files(row,origin){
   const kind=row.kind.replace(/^(?:retiring|bin)_/,"")
   if(!origin||!kinds.has(kind))return []
   const start=origin.replace(/\/$/,"")+"/"+kind+"/"
   return [row.data.image,row.data.url,...String(row.data.more||"").split(/\s+/)]
     .filter(v=>typeof v==="string"&&v.startsWith(start)&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.(pdf|png|jpg|webp)$/i.test(v.slice(start.length)))
     .map(v=>kind+"/"+v.slice(start.length))
 }
 const chunks=(a,n)=>Array.from({length:Math.ceil(a.length/n)},(_,i)=>a.slice(i*n,i*n+n))
 async function records(db){
   let rows=[]
   for(;;){
     const {data}=await db.from("content").select("id,kind,updated,data").order("id").range(rows.length,rows.length+249).throwOnError()
     if(!data.length)return rows
     rows.push(...data)
   }
 }
 function eligible(rows,now){
   const linked=new Set(rows.filter(r=>r.kind==="quiz"||r.kind==="bin_quiz").map(r=>r.data.sheetId))
   return rows.filter(row=>{
     if(["retiring_sheet","bin_sheet"].includes(row.kind)&&linked.has(row.id))return false
     return retired.has(row.kind)||
       bins.includes(row.kind)&&Date.parse(row.updated)+age<=now
   })
 }
 // Only retire a redundant revision. Never rely on upload age or on a
 // guessed subject alone. The same rule used by exam review excludes
 // permanent guides, entrance exams and non-grade materials.
 function superseded(rows,now,exam){
   const refs=new Set(rows.filter(r=>r.kind==="quiz"||r.kind==="bin_quiz").map(r=>r.data.sheetId))
   const versions=new Map(),old=[]
   for(const {kind,id,updated,data:d} of rows){
     if(kind!=="sheet"||d.collection!=="สรุปก่อนสอบ"||!d.grade||!d.title||!d.subject||!d.url||
       !exam(id,d)||!Number.isFinite(Date.parse(updated))||Date.parse(updated)>now)continue
     const key=JSON.stringify([d.grade,d.subject,d.title])
     const prior=versions.get(key)
     if(!prior||Date.parse(prior)<Date.parse(updated))versions.set(key,updated)
   }
   for(const row of rows){
     const {kind,id,updated,data:d}=row
     if(kind!=="sheet"||d.collection!=="สรุปก่อนสอบ"||!exam(id,d)||refs.has(id)||
       d.pinned||d.certified||d.practice||d.more||Date.parse(updated)+year>now)continue
     const latest=Date.parse(versions.get(JSON.stringify([d.grade,d.subject,d.title])))
     if(latest>Date.parse(updated)&&latest+year>now)old.push(row)
   }
   return old
 }
 async function sweep(db,store,origin,now=Date.now(),exam=()=>false,today=""){
   let rows=await records(db)
   // Automatic retirement uses a separate state with no undo interval.
   // Re-read after claiming to catch links added during the first scan.
   const candidates=superseded(rows,now,exam)
   if(today)for(const row of rows){
     if(row.kind==="camp"&&/^\d{4}-\d{2}-\d{2}$/.test(row.data.date)&&row.data.date>"0000-00-00"&&row.data.date<today)candidates.push(row)
   }
   for(const {kind,id,updated} of candidates.slice(0,20)){
     await db.from("content").update({kind:"retiring_"+kind}).eq("kind",kind)
       .eq("id",id).eq("updated",updated).throwOnError()
   }
   // Atomically remove the possibility of restoration before deleting a
   // file. A competing restore changes kind first and escapes this claim.
   const due=eligible(rows,now).filter(r=>bins.includes(r.kind)).slice(0,100)
   for(const kind of new Set(due.map(r=>r.kind))){
     for(const group of chunks(due.filter(r=>r.kind===kind),45)){
       await db.from("content").update({kind:"retiring_"+kind.slice(prefix.length)})
         .eq("kind",kind).lte("updated",new Date(now-age).toISOString())
         .in("id",group.map(r=>r.id)).throwOnError()
     }
   }
   if(candidates.length||due.length)rows=await records(db)
   const expired=eligible(rows,now).filter(r=>retired.has(r.kind)).slice(0,100)
   const result={expired:expired.length,removed:0,unlinked:0,shared:0}
   if(!expired.length)return result
   const retiring=new Set(expired.map(r=>r.id))
   const keys=new Set(expired.flatMap(row=>files(row,origin)))
   const retain=text=>{for(const key of keys)if(text.includes(key)||text.includes(encodeURIComponent(key))||text.includes(key.split("/")[1]))keys.delete(key)}
   const count=keys.size
   if(count){
     for(const row of rows)if(!retiring.has(row.id))retain(JSON.stringify(row.data))
     // Check embedded references within the Worker without logging user text.
     for(const [table,fields] of [["posts","id,body,owner_reply,photo"],["tickets","id,body,reply"]]){
       for(let from=0;keys.size;){
         const {data}=await db.from(table).select(fields).order("id").range(from,from+299).throwOnError()
         if(!data.length)break
         retain(JSON.stringify(data));from+=data.length
       }
     }
     result.shared=count-keys.size
     // Expired rows cannot be edited or restored. Failed object removals
     // leave the corresponding tombstones for the next hourly retry.
     for(const batch of chunks([...keys],500))await store.delete(batch)
     result.unlinked=keys.size
   }
   for(const kind of new Set(expired.map(r=>r.kind))){
     for(const group of chunks(expired.filter(r=>r.kind===kind),45)){
       const {data}=await db.from("content").delete().eq("kind",kind)
         .lte("updated",new Date(now).toISOString())
         .in("id",group.map(x=>x.id)).select("id").throwOnError()
       result.removed+=data.length
     }
   }
   return result
 }
 return {partition,move,files,eligible,superseded,sweep,kinds}
}
