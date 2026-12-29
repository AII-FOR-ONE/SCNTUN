// Classify metadata only. The server's exam review still uses the original rows.
export function sheetLibrary(){
 const clean=v=>String(v??"").normalize("NFC").replace(/[๐-๙]/g,c=>String(c.charCodeAt(0)-3664)).replace(/[\u200b-\u200d\ufeff]/g,"").replace(/[_\s]+/g," ").trim()
 const gradePattern=/(?:มัธยม(?:ศึกษา)?(?:ปี)?(?:ที่)?|(?:^|[^ก-๙a-z])(?:grade|m)|ม\.|(?:^|[^ก-๙])ม)\s*\.?\s*([1-6])(?!\d)/i
 const level=s=>{const m=clean(s).match(gradePattern);return m?"ม."+m[1]:""}
 const subjects=[
   ["ฟิสิกส์",/ฟิสิก|physics/i],["ชีววิทยา",/ชีววิทยา|biology/i],["เคมี",/เคมี|chemistry/i],
   ["ประวัติศาสตร์",/ประวัติศาสตร์|history/i],["พระพุทธศาสนา",/พระพุทธ/],
   ["วิทยาการคำนวณ",/วิทยาการคำนวณ/],["คอมพิวเตอร์",/คอมพิวเตอร์|computer/i],
   ["คณิตศาสตร์",/คณิต(?:ศาสตร์)?|\bmath/i],["วิทยาศาสตร์",/วิทย์?(?:าศาสตร์)?(?!าการ|าลัย)|science/i],
   ["ภาษาอังกฤษ",/อังกฤษ|english/i],["ภาษาไทย",/ภาษาไทย|^ไทย$|\bthai\b/i],
   ["สังคมศึกษา",/สังคม|social studies/i],["สุขศึกษา",/สุขศึกษา/],["พลศึกษา",/พลศึกษา/],
   ["ภูมิศาสตร์",/ภูมิศาสตร์/],["ศิลปะ",/ศิลปะ/],["การงานอาชีพ",/การงาน/],["ภาษาจีน",/ภาษาจีน|chinese/i]
 ]
 const strip=s=>clean(s).replace(gradePattern," ").replace(/สรุปก่อนสอบ|ชีทสรุป|ก่อนสอบ|(?:กลาง|ปลาย)ภาค|^วิชา\s*/g," ").replace(/^[ .–-]+|[ .–-]+$/g,"").trim()
 function subjectOf(raw){
   const s=strip(raw)
   if(!s)return ""
   const name=subjects.find(([,rx])=>rx.test(s))?.[0]
   if(!name)return ""
   const variant=s.match(/เพิ่มเติม|พื้นฐาน|เข้มข้น|เสริม|ประยุกต์/)?.[0]
   return name+(variant?" "+variant:"")
 }
 function infer(path,fallback="",summary=""){
   const parts=clean(path).replace(/\\/g,"/").split("/").filter(Boolean)
   const file=clean(parts.pop()).replace(/\.pdf$/i,"")
   parts.reverse()
   const grades=[...new Set([...parts.map(level),level(file)].filter(Boolean))]
   const manual=!grades.length&&/คู่มือ|สารบัญ|^00[ .-]/.test(file)
   const grade=manual?"ทุกชั้น":grades.length>1?"":grades[0]||fallback||level(String(summary).slice(0,380))
   const parent=parts.find(s=>subjectOf(s))
   const subject=manual?"คู่มือและสารบัญ":subjectOf(file)||subjectOf(parent)||subjectOf(String(summary).slice(0,160))||strip(file)||"ทั่วไป"
   return {title:file.replace(gradePattern," ").replace(/^[\s.-]+|[\s.-]+$/g,"").trim()||subject,grade,subject,manual}
 }
 function normalize(d){
   const raw=clean(d.subject),specified=clean(d.grade)
   const grade=/^ม\.(?:ต้น|ปลาย|[1-6]\s*\/\s*\d+)$/.test(specified)?specified:level(specified)||level(raw)||level(d.title)||specified||"ทุกชั้น"
   const name=strip(raw)
   const mixed=level(raw)||raw===clean(d.title)||/สรุปก่อนสอบ|^วิชา|บทที่/.test(raw)
   const subject=(mixed?subjectOf(raw):"")||name||subjectOf(d.title)||"ทั่วไป"
   return {...d,grade,subject}
 }
 function compare(a,b){
   const x=a.data,y=b.data
   return (Number(level(x.grade).slice(-1))||9)-(Number(level(y.grade).slice(-1))||9)||
    x.grade.localeCompare(y.grade,"th",{numeric:true})||x.subject.localeCompare(y.subject,"th",{numeric:true})||String(x.title).localeCompare(String(y.title),"th",{numeric:true})
 }
 function terms(raw){
   const q=clean(raw).toLowerCase().replace(/(?:ขอ|อยาก|ช่วย)?(?:ตามหา|ค้นหา|หา|อยากดู|ขอดู|เปิด)(?=ชี[ทต]|สรุป|ม\.|คะแนน|เกรด|ห้อง|ข่าว|ค่าย)/g,"")
   return q.replace(/(?:มอ|ม\.?)\s*(หนึ่ง|สอง|สาม|สี่|ห้า|หก)/g,(_,n)=>"ม."+["","หนึ่ง","สอง","สาม","สี่","ห้า","หก"].indexOf(n)).replace(/(มอ|มัธยมศึกษาปีที่|ม\.?)\s*([1-6])(?!\d)/g," ม.$2 ")
     .replace(/ชี[ทต](?:เรียน)?|สรุป(?:ก่อนสอบ)?|วิชา|หน่อย|อยู่ไหน|ได้ไหม|ยังไง|ครับ|ค่ะ|คะ/g," ").trim()
 }
 function lookup(rows,raw){
   const q=terms(raw)
   if(!q&&!/ชี[ทต]|สรุป/.test(raw)||q&&!fold(q))return []
   if(q.length===1)return []
   return grouped(rows.filter(r=>!r.sheetArchived&&matches(normalize(r.data),q))).slice(0,16).map(({id,data:d})=>[
     "/policies/academic#"+encodeURIComponent(id),[d.grade,d.subject,d.title!==d.subject&&d.title].filter(Boolean).join(" · "),"ชีท"
   ])
 }
 const fold=s=>clean(s).toLowerCase().replace(/[^a-z0-9ก-๙]/g,"")
 function matches(d,q){
   const key=fold([d.grade,d.subject,d.title,d.collection].join(" "))
   return clean(q).split(" ").every(word=>{
     if(/^ม\.[1-6]$/.test(word))return level(d.grade)===word
     const name=subjectOf(word)
     return key.includes(fold(word))||!!name&&d.subject.includes(name)&&!/[0-9]/.test(word)
   })
 }
 function grouped(rows){
   const result=rows.map(row=>({...row,data:normalize(row.data)})).sort(compare)
   const sizes=new Map()
   for(const {data} of result)sizes.set(data.grade,(sizes.get(data.grade)||0)+1)
   result.forEach((row,i)=>{row.heading=i&&result[i-1].data.grade===row.data.grade?undefined:row.data.grade+" · "+sizes.get(row.data.grade)+" ชีท"})
   return result
 }
 return {terms,lookup,clean,level,subjectOf,infer,normalize,compare,matches,grouped}
}

export function sheets(js){
 const change=(a,b,end)=>{
   const start=js.indexOf(a),stop=end?js.indexOf(end,start+a.length):start+a.length
   if(start<0||stop<0||start!==js.lastIndexOf(a))throw Error("Sheet anchor changed "+a)
   js=js.slice(0,start)+b+js.slice(stop)
 }
 // Run once before rendering the first route and on subsequent SPA navigation.
 change('function _l({list:e,value:t,set:a,label:r,ariaLabel:accessible=r})', 'const scSheets=('+sheetLibrary+')();\nfunction _l({list:e,value:t,set:a,label:r,ariaLabel:accessible=r})')
 change('activeSchedule=schedule.resolve(e.rows);','if(e.route!=="admin")e={...e,rows:e.rows.filter(row=>!row.sheetArchived)};activeSchedule=schedule.resolve(e.rows);')
 change('function nO(e,t=""){','function nO(e,t=""){return scSheets.infer(e,t)}','function lO(e)')
 change('function x0(e,t,a){','function x0(e,t,a){const f=scSheets.infer(e,"",t);return {...f,subject:a.find(v=>v&&f.title.includes(v))||f.subject}}','function oO(e)')
 change('(0,ee.useState)(Ws)','(0,ee.useState)(Ks)')
 change('e==="sheet"?{collection:Ws}', 'e==="sheet"?{collection:Ks}')
 change('collection:t,url:S,more:', 'collection:z.manual||z.grade==="ทุกชั้น"?Ws:t,url:S,more:')
 change('v=new Set(e.filter(O=>O.kind==="sheet").map(O=>pc(O.data)))','v=new Set(e.filter(O=>O.kind==="sheet"&&!O.sheetArchived).map(O=>pc(scSheets.normalize(O.data))))')
 change('pc=e=>[e.grade,e.subject,e.title].map(C0).join("|")','pc=e=>{const d=scSheets.normalize(e);return [d.grade,d.subject,d.title].map(C0).join("|")}')
 change('e==="sheet"?{...S,collection:b0($,S)?Ks:Ws}', 'e==="sheet"&&$?{...scSheets.normalize(S),collection:b0($,S)?Ks:Ws}')
 change('if(e==="social"){\n   const input=fields.url.trim()',`if(e==="sheet"){
   const grade=scSheets.level(fields.grade)
   const permanent=/^ม\\.(?:ต้น|ปลาย|[1-6]\\s*\\/\\s*\\d+)$/.test(scSheets.clean(fields.grade))
   if(!grade&&!permanent&&fields.grade!=="ทุกชั้น")return alert("เลือกชั้น ม.1 ถึง ม.6 หรือทุกชั้นให้ถูกต้อง")
   const conflict=scSheets.level(fields.subject)
   if(conflict&&conflict!==grade)return alert("ชั้นกับชื่อวิชาไม่ตรงกัน กรุณาตรวจอีกครั้ง")
   Object.assign(fields,scSheets.normalize(fields))
   if(permanent||fields.grade==="ทุกชั้น")fields.collection=Ws
 }
 if(e==="social"){
   const input=fields.url.trim()`)
 // Grade first, then only subjects offered at that grade. Never merge PDF or quiz IDs.
 change('let E=s.indexOf(n),x=e==="directory"', 'if(e==="sheet")t=t.map(row=>row.kind==="sheet"?{...row,data:scSheets.normalize(row.data)}:row);let E=s.indexOf(n),x=e==="directory"')
 change('x==="sheet"?["subject",','x==="sheet"?["grade","ทุกระดับชั้น","subject","ทุกวิชา"]',':x==="portfolio"?["track"')
 change('Object.values(J).join(" ").toLowerCase().includes(i.toLowerCase())','(x==="sheet"?scSheets.matches(J,scSheets.terms(i)):Object.values(J).join(" ").toLowerCase().includes(i.toLowerCase()))')
 change('if(x==="news")return k.jsx(journal.News,','if(x==="sheet")U=scSheets.grouped(U);if(x==="news")return k.jsx(journal.News,')
 change('list:[...r,..._.map(Q=>Q.data[R])],value:c,set:d','list:x==="sheet"?_.map(Q=>Q.data.grade).sort():[...r,..._.map(Q=>Q.data[R])],value:c,set:x==="sheet"?v=>{d(v);h("");p("")}:d')
 change('list:_.map(Q=>Q.data[D]),value:f,set:h','list:x==="sheet"?_.filter(q=>!c||q.data.grade===c).map(q=>q.data.subject).sort((a,b)=>a.localeCompare(b,"th")):_.map(Q=>Q.data[D]),value:f,set:h')
 change('x,children:U.map(({id:Q,data:J})=>','x,children:U.map(({id:Q,data:J,heading:groupTitle})=>')
 change('className:"panel",children:[J.image&&','className:"panel","data-grade-start":groupTitle,children:[J.image&&')
 change('N.filter(S=>e==="portfolio"?R(S.data):S.data.title.toLowerCase().includes(h.toLowerCase())).map(S=>','(e==="sheet"?scSheets.grouped(N.filter(S=>scSheets.matches(scSheets.normalize(S.data),h))):N.filter(S=>e==="portfolio"?R(S.data):S.data.title.toLowerCase().includes(h.toLowerCase()))).map(S=>')
 change('onClick:()=>{U(S.data,S.id)},"aria-label":','"data-grade-start":e==="sheet"?S.heading:void 0,"data-archived":S.sheetArchived,onClick:()=>{U(S.data,S.id)},"aria-label":')
 change('S.data.title," ",S.data.year,e==="portfolio"','e==="sheet"?[S.sheetArchived?"พักไว้":"เผยแพร่",S.data.grade,S.data.subject,S.data.title!==S.data.subject&&S.data.title].filter(Boolean).join(" · "):S.data.title," ",S.data.year,e==="portfolio"')
 change('className:"panel mb-4",children:[(0,w.jsx)("h2",{children:"\\u0E40\\u0E1B\\u0E25\\u0E35\\u0E48\\u0E22\\u0E19\\u0E23\\u0E2D\\u0E1A\\u0E2A\\u0E2D\\u0E1A ', 'className:"panel mb-4 exam-round",children:[(0,w.jsx)("h2",{children:"จัดการสรุปก่อนสอบ ')
 const first=js.indexOf('className:"panel mb-4 exam-round"')
 const desc=js.slice(js.indexOf('(0,w.jsx)("p",{children:',first),js.indexOf(',a>0&&',first))
 change(desc,'(0,w.jsx)("p",{children:"ชีทที่พักไว้จะไม่แสดงให้นักเรียนเห็น เปิดรายการแล้วบันทึกเพื่อเผยแพร่อีกครั้ง เลือก “สรุปก่อนสอบ” เพื่อรวมในรอบที่ลบได้ ส่วนชีทติวและชีทเก็บข้ามรอบแยกไว้เสมอ ไฟล์ต้นฉบับยังอยู่"})')
 change('h.map(g=>g.data.title).join(', 'scSheets.grouped(h).map(g=>[g.sheetArchived?"[พักไว้]":"",g.data.subject,g.data.subject===g.data.title?"":g.data.title].filter(Boolean).join(" ")).join(')
 change('function A0({news:e,','function A0({sheets:lessons=[],news:e,')
 change('A0,{portfolios:x("portfolio")','A0,{sheets:x("sheet").filter(row=>!row.sheetArchived),portfolios:x("portfolio")')
 change('if(u.length>=2){let g=Il(u);','if(u.length>=2){h.push(...scSheets.lookup(lessons,u));let g=Il(u);')
 change('children:x==="news"?"\\u0E2D\\u0E48\\u0E32\\u0E19\\u0E15\\u0E48\\u0E2D":"\\u0E2D\\u0E48\\u0E32\\u0E19 PDF"','children:x==="news"?"อ่านต่อ":x==="sheet"?"เปิดชีท":"อ่าน PDF"')
 change('subject:z.subject.trim(),grade:z.grade,', 'subject:scSheets.normalize(z).subject,grade:z.grade,')
 change('O.title+" \\xB7 "+(O.status==="saved"','[O.subject,O.subject!==O.title&&O.title].filter(Boolean).join(" · ")+" · "+(O.status==="saved"')
 change('n,type:"search",placeholder:"\\u0E04', 'n,type:"search",placeholder:"ลองค้น ม.1 วิทย์ ข่าว หรือค่าย"',',"aria-label":')
 return js
}
