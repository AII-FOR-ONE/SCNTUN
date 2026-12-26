import {catalogue,sampleFile} from "./library.mjs"
function patch(source){
 return {
  edit(a,b,end){
   const i=source.indexOf(a),j=end?source.indexOf(end,i+a.length):i+a.length
   if(i<0||j<0||source.lastIndexOf(a)!==i)throw Error('Unexpected v92 source '+a)
   source=source.slice(0,i)+b+source.slice(j)
  },
  done:()=>source
 }
}
function examples93(list){
 return list.map(([number,university,faculty,track,project,method,revision,proof],i)=>({
   id:"example-"+number,data:{number,university,faculty,track,title:track,project,method,revision,proof,
   url:"https://dekshowport.com/"+encodeURIComponent("ตัวอย่าง")+"-portfolio-ep"+number+"/",
   tone:["#194574","#21655c","#7a3653","#393e78","#86431f","#175666"][i%6]}
 }))
}
function portfolio93({book:v,index}){
 const h=ft.createElement
 return h("article",{className:"pf-item example-book",style:{"--tone":v.tone,"--i":Math.min(index,5)}},
   h("a",{href:v.url,target:"_blank",rel:"noopener noreferrer",className:"pf-open"},
     h("div",{className:"book-art","aria-hidden":true},
       h("span",null,"PORTFOLIO   /   "+v.number),
       h("svg",{viewBox:"0 0 140 80",fill:"none",stroke:"currentColor",strokeWidth:.85},
         Array.from({length:15},(_,i)=>h("ellipse",{key:i,cx:61+i*1.4,cy:40,rx:15+i*1.25,ry:45,transform:"rotate("+(+v.number%95+i*5)+" 70 40)"})))),
     h("strong",null,v.track),h("span",{className:"pf-university"},v.university),
     v.faculty!==v.track&&h("span",{className:"pf-meta"},v.faculty.startsWith("สำนัก")?v.faculty:"คณะ"+v.faculty),
     h("span",{className:"pf-read"},"ดูพอร์ตรุ่นพี่",h(Re,{size:15}))),
   h("button",{type:"button",className:"book-download",onClick:()=>sampleFile(v),"aria-label":"ดาวน์โหลดตัวอย่างฝึกเขียน PDF "+v.track},h(Rt,{size:15}),"แบบฝึก PDF"))
}
function refs93(){
 const h=ft.createElement
 const groups=[
 [
  "แบบฟอร์มและตัวอย่าง",
  [
   [
    "ม.สงขลานครินทร์ • แบบฟอร์มพอร์ต 10 หน้า",
    "https://admission.psu.ac.th/wp-content/uploads/2025/09/Portfolio_Template-10.pdf"
   ],
   [
    "มช. • โครงการเรียนดี",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/016bf4e8d3d8842b846d70c7f5500851.pdf"
   ],
   [
    "มช. • เกษตรศาสตร์",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/ffdcd4b3946df3153a2611e4b1855d2c.pdf"
   ],
   [
    "มช. • ทันตแพทยศาสตร์ 2569",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/2ed67ecd0df458db47887bba216c57cd.pdf"
   ],
   [
    "มช. • ทันตแพทยศาสตร์ 2568",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/0e32824c8dd5f9a48b176831756718ea.pdf"
   ],
   [
    "มทส. • พยาบาลศาสตร์ 2570",
    "https://sutgateway.sut.ac.th/admissions2021/pr/2570/R1/nurse_port_70.pdf"
   ],
   [
    "มช. • Born to be NURSE 2568",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/575a0322550b353fb202bae01b2b4616.pdf"
   ],
   [
    "มช. • พยาบาลศาสตร์ ภาษาอังกฤษ 2568",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/4dd22afd3d7ad6f5cf6d97788ba554d0.pdf"
   ],
   [
    "มช. • เด็กดีมีที่เรียน 2568",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/fc445076d64d0e1ba8ac35fba3996e5b.pdf"
   ],
   [
    "ม.ทักษิณ • Pre-Degree 2569 · หน้า 18",
    "https://admission.tsu.ac.th/datadoc/entrance/project/1006/PJT1006.pdf#page=18"
   ],
   [
    "ม.ทักษิณ • ทุนมูลนิธิชัยพัฒนา 2569 · หน้า 7",
    "https://admission.tsu.ac.th/datadoc/entrance/project/1011/PJT1011.pdf#page=7"
   ],
   [
    "ม.ทักษิณ • โครงการ ปวช. 2569 · หน้า 10",
    "https://admission.tsu.ac.th/datadoc/entrance/project/1009/PJT1009.pdf#page=10"
   ]
  ]
 ],
 [
  "รูปแบบและเกณฑ์รายสาขา",
  [
   [
    "ม.มหิดล • เวชระเบียน 2570",
    "https://tcas.mahidol.ac.th/qualified/Portfolio1-1/SH_MedicalRecords.pdf"
   ],
   [
    "มช. • สถาปัตยกรรม 4 ปี 2569",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/707e619fa26c8f56f0e1654d7ac85c5b.pdf"
   ],
   [
    "มช. • การถ่ายภาพสร้างสรรค์ 2568",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/d06a849ae6cf86a979d65e9daf504451.pdf"
   ],
   [
    "มช. • การออกแบบ",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/cd3a9c82a1f3aef17fdfaa2cecb0eda7.pdf"
   ],
   [
    "มช. • การออกแบบ โครงการพื้นที่สูง",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/a666a175828528cf707c2274f1ed9ded.pdf"
   ],
   [
    "มช. • การออกแบบ หัวข้อซีเกมส์ 2025",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/5ade2570b54a8d8bda3884cfb86f19a8.pdf"
   ],
   [
    "มช. • การสื่อสารมวลชน แบบรวมปก",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/076debae6fb82123ef8c9f49b411aad6.pdf"
   ],
   [
    "มช. • การสื่อสารมวลชน แบบแยกปก",
    "https://admission.reg.cmu.ac.th/tcas/facultydocument/46f88f36d4fa3fe5d368b188f6a0c571.pdf"
   ]
  ]
 ],
 [
  "ม.ศิลปากร 2570 • เปิดตามหน้า",
  [
   [
    "ภาษาไทย · หน้า 20",
    "https://admission.su.ac.th/fileupload/new/2609150853.pdf#page=20"
   ],
   [
    "ภาษาอังกฤษ · หน้า 22",
    "https://admission.su.ac.th/fileupload/new/2609150853.pdf#page=22"
   ],
   [
    "ภาษาฝรั่งเศส · หน้า 24",
    "https://admission.su.ac.th/fileupload/new/2609150853.pdf#page=24"
   ],
   [
    "ประวัติศาสตร์ท้องถิ่น · หน้า 26",
    "https://admission.su.ac.th/fileupload/new/2609150853.pdf#page=26"
   ],
   [
    "วิทยาศาสตร์การกีฬา · หน้า 59",
    "https://admission.su.ac.th/fileupload/new/2609150853.pdf#page=59"
   ],
   [
    "เทคโนโลยีดิจิทัลเพื่อการออกแบบ · หน้า 143",
    "https://admission.su.ac.th/fileupload/new/2609150853.pdf#page=143"
   ],
   [
    "จิตวิทยาธุรกิจ · หน้า 153",
    "https://admission.su.ac.th/fileupload/new/2609150853.pdf#page=153"
   ]
  ]
 ]
]
 return h("details",{className:"official-forms"},
   h("summary",null,"เอกสารจากมหาวิทยาลัย · 21 PDF"),
   h("p",null,"เปิดไฟล์จากมหาวิทยาลัยโดยตรง ใช้เอกสารปีก่อนเป็นแนวทาง และตรวจเกณฑ์ปีที่สมัครอีกครั้ง"),
   groups.map(([title,links])=>h("details",{key:title},
     h("summary",null,title),
     links.map(([label,url])=>h("a",{key:url,href:url,target:"_blank",rel:"noopener noreferrer"},label,h("span",null,"PDF ↗"))))))
}
export function shelf(src){
 const {edit,done}=patch(src)
 edit('social:"title url body image"','social:"title url body image pinned"')
 edit('sh[S],S==="pinned"&&','S==="pinned"&&e==="social"?"ปักหมุดไว้ในเมนูติดต่อเรา":sh[S],S==="pinned"&&e!=="social"&&')
 edit('className:"menu-contact"},h("strong",null,"ติดต่อเรา")','className:"menu-contact"},h("strong",null,"ช่องทางติดต่อ")')
 edit('function Contact({site}){const links=scLinks(site);','function Contact({site,channels}){const links=scLinks(site);')
 edit('A.jsx(journal.Contact,{site:d})','A.jsx(journal.Contact,{site:d,channels:x("social")})')
 edit('icon("social"),links.facebookLabel))',`icon("social"),links.facebookLabel),
   channels.filter(row=>row.data.pinned===true&&/^https:\\/\\//i.test(row.data.url)).map(({id,data})=>
     h("a",{key:id,className:"pinned-contact",href:data.url,target:"_blank",rel:"noopener noreferrer"},
       data.image?h("img",{width:20,height:20,src:data.image,alt:""}):icon("chat"),data.title)))`)
 edit('var H=te(Le()),xI=',[sampleFile,examples93,portfolio93,refs93].map(fn=>fn.toString()).join('\n')+'\nconst shelf93=examples93('+JSON.stringify(catalogue)+');var H=te(Le()),xI=')
 edit('u=e.filter(Ff);','u=[...e.filter(Ff),...shelf93];')
 edit('let c=u.find(m=>encodeURIComponent(m.id)===t);','let c=u.find(m=>!m.data.number&&encodeURIComponent(m.id)===t);')
 edit('y.map(({id:m,data:v})=>(0,H.jsx)("article",{className:"pf-item"','y.map(({id:m,data:v},idx)=>v.number?H.jsx(portfolio93,{book:v,index:idx},m):(0,H.jsx)("article",{className:"pf-item"')
 edit('!u.length&&(0,H.jsxs)("section",{className:"panel pf-empty"',`H.jsx("p",{className:"book-note",children:"พอร์ตรุ่นพี่เปิดที่ DEKSHOWPORT · แบบฝึก PDF เป็นตัวอย่างสมมติจากสภานักเรียน"}),H.jsx(refs93,{}),!u.length&&(0,H.jsxs)("section",{className:"panel pf-empty"`)
 edit('yI=Date.now()+3e5','yI=Date.now()+55e3')
 edit('let E=[...VR(m),','let E=[...VR(m).sort((a,b)=>Number(!!a.meta.eventOnly)-Number(!!b.meta.eventOnly)||a.date.localeCompare(b.date)),')
 edit('e.meta?.source&&(0,H.jsx)("small",{children:e.meta.source})','e.meta?.source&&(0,H.jsx)("small",{className:"op-source",children:e.meta.source})')
 edit('e.date&&(0,H.jsxs)("small",{children:[(0,H.jsx)(vu,{size:15,"aria-hidden":"true"}),','e.date&&(0,H.jsxs)("small",{className:"op-date",children:[(0,H.jsx)(vu,{size:15,"aria-hidden":"true"}),e.meta?.eventOnly?"วันสุดท้ายของงาน ":e.meta?.source?"ปิดรับ ":"",','He(e.date),e.meta?.time')
 edit('h&&!p&&(0,H.jsx)("small",{children:',`h&&!p&&H.jsx("small",{className:"op-time",children:(()=>{
  const last=Math.max(0,...R.map(x=>Number(x.meta?.checked)||0));
  if(!last)return "ตรวจสอบรอบรับสมัครที่ต้นทาง";
  return "อัปเดต "+new Date(last).toLocaleString("th-TH",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Bangkok"})+" น.";
 })()})]}),`,'(0,H.jsx)("div",{role:"status",className:"pf-feedback"')
 edit('e.desc&&(0,H.jsx)("p",{children:e.desc})','e.desc&&(0,H.jsx)("p",{children:e.meta?.eventOnly?"ตรวจสอบช่วงรับสมัครที่ต้นทาง":e.desc})')
 edit('function wI({tag:e,title:t,topics:a}){','function wI({tag:e,title:t,topics:a}){if(/hackathon|competition|ประกวด|แข่งขัน/i.test(t))return "การแข่งขัน";')
 return done()
}
