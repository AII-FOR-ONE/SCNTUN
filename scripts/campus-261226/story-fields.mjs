// One allow-list for the editor, the public projection and the Worker.
export const services=['academic','portfolio-camp','community','pm25','school-map','feedback']
export const subjects=['การเรียน','พอร์ตและค่าย','ชุมชน','คุณภาพอากาศ','แผนที่โรงเรียน','แจ้งปัญหา']
export const sections={
 'หน้าปกและปุ่ม':{
   heroArt:'ภาพ Hero แนวนอน · เว้นว่างเพื่อใช้ปราสาท',mobileArt:'ภาพ Hero สำหรับมือถือ · เว้นว่างเพื่อใช้รูปหลัก',
   heroAlt:'คำบรรยายภาพ Hero',ribbon:'ข้อความเหนือหัวเรื่อง',entryText:'ปุ่มเข้าสู่บริการ',newsButton:'ปุ่มไปยังข่าว',
   calendarButton:'ปุ่มปฏิทิน',eventButton:'ปุ่มกิจกรรม',feedbackButton:'ปุ่มติดต่อสภา',lineButton:'ปุ่ม LINE',loginText:'ปุ่มเข้าสู่ระบบ',loginNote:'ข้อความใต้ปุ่มเข้าระบบ',loginHint:'คำแนะนำก่อนเข้าสู่ระบบ'
 },
 'หัวข้อหน้าแรก':{
   serviceTitle:'หัวข้อบริการ',allText:'ลิงก์รวมบริการ',pinText:'จัดทางลัด',pinDone:'ปุ่มจัดทางลัดเสร็จ',pinNote:'คำอธิบายการจัดทางลัด',newsTitle:'หัวข้อข่าว',allNews:'ลิงก์รวมข่าว',emptyNews:'เมื่อไม่มีข่าว',readText:'ปุ่มอ่านข่าว',newsSearch:'คำแนะนำช่องค้นหาข่าว',
   eventLead:'คำอธิบายกิจกรรม',campLink:'ลิงก์รวมค่ายและการแข่งขัน',pollTag:'คำกำกับแบบสอบถาม',pollLead:'คำอธิบายแบบสอบถาม',pollLink:'ลิงก์รวมแบบสอบถาม',
   datesLead:'คำอธิบายปฏิทิน',calendarLink:'ลิงก์ปฏิทินฉบับเต็ม',eventTitle:'หัวข้อกิจกรรม',eventTag:'คำกำกับกิจกรรม',emptyEvents:'เมื่อไม่มีกิจกรรม',eventLink:'ลิงก์ปฏิทิน',pollHeading:'หัวข้อแบบสอบถาม',
   datesTitle:'หัวข้อปฏิทิน',datesTag:'คำกำกับปฏิทิน',nextDates:'หัวข้อกำหนดการ',emptyDates:'เมื่อไม่มีกำหนดการ',
   storyTag:'คำกำกับกล่องรับฟัง',storyTitle:'หัวข้อกล่องรับฟัง',storyBody:'คำอธิบายกล่องรับฟัง',writeText:'ปุ่มส่งเรื่อง',mineText:'ปุ่มติดตามเรื่อง'
 },
 'ภาพและชื่อทางลัด':Object.fromEntries(subjects.flatMap((s,i)=>[['tile'+i,s+' · ชื่อ'],['hint'+i,s+' · คำอธิบาย'],['art'+i,s+' · ภาพสี่เหลี่ยม']])),
 'หน้าภายใน':{
   sceneArt:'ภาพปกเริ่มต้นของหน้าภายใน',mapHeading:'ชื่อหน้าแผนที่',adminHeading:'ชื่อแผงผู้ดูแล',footerArt:'ภาพพื้นหลังส่วนท้าย',
   ...Object.fromEntries(['announcements','calendar','directory','policies','council-policies','contact','feedback','guide','pdpa','terms'].flatMap((route,i)=>{
     const name=['ข่าว','ปฏิทิน','ทำเนียบ','บริการ','นโยบายสภา','ติดต่อ','แจ้งปัญหา','คู่มือ','ความเป็นส่วนตัว','ข้อกำหนด'][i]
     return [['page_'+route,name+' · หัวเรื่อง'],['lead_'+route,name+' · คำอธิบาย']]
   }))
 },
 'ภาพปกแต่ละหน้า':{
   announcementsArt:'ข่าวประชาสัมพันธ์',calendarArt:'ปฏิทิน',directoryArt:'ทำเนียบ',policiesArt:'รวมบริการ','council-policiesArt':'นโยบายสภา',contactArt:'ติดต่อ',feedbackArt:'แจ้งปัญหา',guideArt:'คู่มือ',pdpaArt:'ความเป็นส่วนตัว',termsArt:'ข้อกำหนด',
   academicArt:'การเรียน','portfolio-campArt':'พอร์ตและค่าย',communityArt:'ชุมชน',pm25Art:'คุณภาพอากาศ','school-mapArt':'โรงเรียนในฝัน',adminArt:'แผงผู้ดูแล'
 },
 'สถิติและส่วนท้าย':{
   statsTitle:'ชื่อส่วนสถิติ',peopleLabel:'ป้ายผู้เข้าชมวันนี้',peopleCount:'จำนวนผู้เข้าชม · ว่าง = อัตโนมัติ',
   viewsLabel:'ป้ายการเปิดหน้าวันนี้',viewsCount:'ยอดเปิดหน้า · ว่าง = อัตโนมัติ',totalLabel:'ป้ายยอดสะสม',totalCount:'ยอดสะสม · ว่าง = อัตโนมัติ',
   sinceLabel:'คำกำกับวันที่เริ่มนับ',phoneText:'ข้อความก่อนเบอร์โทร',guideText:'ลิงก์คู่มือ',termsText:'ลิงก์ข้อกำหนด',footerTitle:'หัวข้อติดต่อ',topText:'ปุ่มกลับด้านบน',yearText:'ปีการศึกษาที่แสดง',creditText:'บรรทัดลิขสิทธิ์'
 }
}
export const labels=Object.assign({},...Object.values(sections))
export const keys=Object.keys(labels)
export const pictures=keys.filter(k=>k.endsWith('Art')||/^art\d$/.test(k))
export const counts=['peopleCount','viewsCount','totalCount']
export function validStory(data,keys,pictures,counts){
 for(const key of keys){
   const value=data[key]
   if(value==null||value==='')continue
   if(typeof value!=='string'||value.length>(pictures.includes(key)?2048:500))return false
   if(counts.includes(key)&&!/^\d{1,12}$/.test(value))return false
   if(pictures.includes(key)){
     if(!/^https:\/\//i.test(value)||/[\s"'\\<>]/.test(value))return false
     try{const u=new URL(value);if(!u.hostname||u.username||u.password)return false}catch{return false}
   }
 }
 return true
}
export function workerPatch(src,keys,pictures,counts,validStory){
 const patch=(a,b)=>{
   if(src.split(a).length!==2)throw Error('Unexpected site anchor '+a)
   src=src.replace(a,()=>b)
 }
 const fields=keys.join(' ')
 patch('contactHref scheduleUrl privacy hero','contactHref scheduleUrl '+fields+' privacy hero')
 patch('function ke(t,e){','function ke(t,e){if(t==="site"&&'+JSON.stringify(keys)+'.includes(e))return false;')
 patch('function Ke(t,e){','function Ke(t,e){if(t==="site"&&e&&!('+validStory+')(e,'+[keys,pictures,counts].map(x=>JSON.stringify(x)).join(',')+'))return false;')
 patch('contact url schoolLabel schoolPhone theme start end"', 'contact url schoolLabel schoolPhone schoolFacebook facebookLabel contactHref theme start end '+fields+' "+Object.keys(xe).join(" ")')
 // Keep the map release and all open-tab fallbacks byte-identical.
 if(src.split('council-guide-117').length!==7)throw Error('Expected version 117')
 for(const suffix of ['.js','.css']){
   patch('/app'+suffix+'?v=council-guide-117','/app'+suffix+'?v=council-guide-118')
   patch('scntun-site/council-guide-117/app'+suffix,'scntun-site/council-guide-118/app'+suffix)
 }
 return src
}
export function cloudPatch(){
 return '('+workerPatch+')(src,'+[keys,pictures,counts].map(x=>JSON.stringify(x)).join(',')+','+validStory+')'
}
