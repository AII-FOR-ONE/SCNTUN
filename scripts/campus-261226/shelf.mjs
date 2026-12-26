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
export function shelf(src){
 const {edit,done}=patch(src)
 edit('social:"title url body image"','social:"title url body image pinned"')
 edit('sh[S],S==="pinned"&&','S==="pinned"&&e==="social"?"ปักหมุดไว้ในเมนูติดต่อเรา":sh[S],S==="pinned"&&e!=="social"&&')
 edit('className:"menu-contact"},h("strong",null,"ติดต่อเรา")','className:"menu-contact"},h("strong",null,"ช่องทางติดต่อ")')
 edit('function Contact({site}){const links=scLinks(site);','function Contact({site,channels}){const links=scLinks(site);')
 edit('A.jsx(journal.Contact,{site:d})','A.jsx(journal.Contact,{site:d,channels:x("social")})')
 edit('    h("a",{href:scPhone(links.schoolPhone)},icon("phone"),links.schoolPhone),',String.raw`    channels.filter(({data})=>data.pinned===true&&/^(?:https:\/\/[^\s\\]+|tel:\+?\d{7,15})$/i.test(data.url)).map(({id,data})=>{
      const phone=data.url.startsWith("tel:")
      return h("a",{key:id,className:"pinned-contact",href:data.url,...(phone?{}:{target:"_blank",rel:"noopener noreferrer"})},
        data.image?h("img",{width:20,height:20,src:data.image,alt:""}):icon(phone?"phone":"chat"),data.title)
    }))`,'\n }')
 edit('e==="portfolio"?S==="title"?','e==="social"&&S==="url"?"ลิงก์หรือเบอร์โทรศัพท์":e==="portfolio"?S==="title"?')
 edit('placeholder:S==="scheduleUrl"?','placeholder:e==="social"&&S==="url"?"https://… หรือ 02-xxx-xxxx":S==="scheduleUrl"?')
 edit('b(!0),$o({op:"save",k:e,id:y,d:Object.fromEntries(D.filter(ae=>p[ae]!==void 0).map(ae=>[ae,p[ae]]))})',String.raw`const fields=Object.fromEntries(D.filter(ae=>p[ae]!==void 0).map(ae=>[ae,p[ae]]))
 if(e==="social"){
   const input=fields.url.trim(),digits=input.replace(/^tel:/i,"").replace(/[ .()-]/g,"")
   if(/^\+?\d{7,15}$/.test(digits))fields.url="tel:"+digits
   else if(/^(https:\/\/[^\s\\]+)$/.test(input))fields.url=input
   else return alert("กรุณาใส่ลิงก์ https:// หรือเบอร์โทรศัพท์ 7–15 หลัก")
 }
 b(!0),$o({op:"save",k:e,id:y,d:fields})`)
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
