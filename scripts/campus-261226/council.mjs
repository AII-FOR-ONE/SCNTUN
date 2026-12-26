function patch(source){
 return {
  edit(a,b,end){
   const i=source.indexOf(a),j=end?source.indexOf(end,i+a.length):i+a.length
   if(i<0||j<0||source.lastIndexOf(a)!==i)throw Error('Unexpected v91 source '+a)
   source=source.slice(0,i)+b+source.slice(j)
  },
  all(a,b,n){
   if(source.split(a).length!==n+1)throw Error('Unexpected count '+a)
   source=source.split(a).join(b)
  },
  done:()=>source
 }
}
function fields(edit){
 edit('contact url privacy hero','contact url schoolLabel schoolPhone schoolFacebook facebookLabel contactHref scheduleUrl privacy hero')
 edit('news:"title date tag body image url pinned"','news:"title date expiresTime tag body image url pinned"')
}
export function council(source){
 const {edit,all,done}=patch(source)
 fields(edit)
 edit('function QC(e,t){','function QC(e,t){if(e==="news"&&["date","expiresTime"].includes(t)||e==="site"&&["schoolLabel","schoolPhone","schoolFacebook","facebookLabel","contactHref","scheduleUrl"].includes(t))return false;')
 edit('sh={...Wo,','sh={...Wo,schoolPhone:"เบอร์โทรศัพท์",schoolFacebook:"ลิงก์ Facebook",facebookLabel:"ชื่อที่แสดงบนเมนู Facebook",schoolLabel:"ข้อความลิงก์โรงเรียน",contactHref:"ลิงก์ติดต่อสภา",scheduleUrl:"ลิงก์ตารางเรียนบนแผนที่",')
 edit('"contact url"','"contact url schoolLabel schoolPhone schoolFacebook facebookLabel contactHref scheduleUrl"')
 edit('s=e==="site"?{...Wo,...th,...o?.data}', 's=e==="site"?{...Wo,...th,...o?.data,...scLinks(o?.data)}')
 edit('e==="site"&&S==="body"?','e==="site"&&S==="url"?"เว็บไซต์โรงเรียน (https://)":e==="site"&&S==="body"?')
 edit('placeholder:S==="university"?','placeholder:S==="scheduleUrl"?"ใช้ตารางตามภาคเรียน":S==="contactHref"?"/contact":S==="university"?')
 edit('pattern:S==="video"?','pattern:S==="schoolPhone"?"[+0-9 .\\\\-]{8,24}":S==="schoolFacebook"||S==="scheduleUrl"||e==="site"&&S==="url"?"https://.+":S==="contactHref"?"https://.+|/[^/].*":S==="video"?')
 edit('const journal=(function createJournal',`
 function scLinks(site={}){
   return {url:site.url||"https://ntun.ac.th",schoolLabel:site.schoolLabel||"เว็บไซต์โรงเรียน",
     schoolPhone:site.schoolPhone||"02-372-0228",schoolFacebook:site.schoolFacebook||"https://www.facebook.com/PrNTUN/",
     facebookLabel:site.facebookLabel||"Facebook NTUN",contactHref:site.contactHref||"/contact",scheduleUrl:site.scheduleUrl||""}
 }
 function scPhone(number){return "tel:"+number.replace(/[^0-9+]/g,"")}
 function scExpiry(d){return d.date?Date.parse(d.date+"T"+(d.expiresTime||"23:59")+":59.999+07:00"):Infinity}
 function scPosted(d){return Date.parse(d.postedAt)||0}
 function scStamp(value){
   if(!value)return "ไม่ระบุ";
   return new Date(value).toLocaleString("th-TH",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Bangkok"})+" น."
 }
 const journal=(function createJournal`)
 edit('function Contact(){','function Contact({site}){const links=scLinks(site);')
 edit('function Footer(){','function Footer({site}){const links=scLinks(site);')
 edit('h(journal.Footer),','h(journal.Footer,{site}),')
 edit('A.jsx(journal.Footer,{})','A.jsx(journal.Footer,{site:d})')
 edit('A.jsx(journal.Contact,{})','A.jsx(journal.Contact,{site:d})')
 edit('href:"/contact"},icon("chat"),"ติดต่อสภานักเรียน"','href:links.contactHref},icon("chat"),site.contactLabel||"ติดต่อสภานักเรียน"')
 all('href:"tel:+6623720228"','href:scPhone(links.schoolPhone)',2)
 edit('icon("phone"),"02-372-0228"','icon("phone"),links.schoolPhone')
 edit('"โทร. 0 2372 0228"','"โทร. "+links.schoolPhone')
 edit('href:"https://www.facebook.com/PrNTUN/"','href:links.schoolFacebook')
 edit('icon("social"),"Facebook NTUN"','icon("social"),links.facebookLabel')
 all('href:"https://preview.ntun.ac.th/"','href:scLinks(site).url',2)
 all('},"เว็บไซต์โรงเรียน",','},scLinks(site).schoolLabel,',2)
 all('className:"school-link",href:d.url,children:[','className:"school-link",href:scLinks(d).url,children:[',2)
 for(const suffix of [""," "]){
   const start='className:"school-link",href:scLinks(d).url,children:["'
   const old=source.split('className:"school-link",href:d.url,children:["').slice(1).map(v=>v.split('"')[0]).find(v=>v.endsWith(" ")===!!suffix)
   edit(start+old+'",','className:"school-link",href:scLinks(d).url,children:[scLinks(d).schoolLabel+" ",')
 }
 edit('(0,A.jsxs)(ve,{href:"/contact",children:[d.contactLabel','(0,A.jsxs)("a",{href:scLinks(d).contactHref,children:[d.contactLabel')
 edit('["/contact","ติดต่อสภา"]','[scLinks(d).contactHref,d.contactLabel||"ติดต่อสภา"]')
 edit('href:activeSchedule?.term==="2/2569"?','href:scLinks(br?.rows?.find(row=>row.id==="site")?.data).scheduleUrl||(activeSchedule?.term==="2/2569"?')
 edit(':"https://preview.ntun.ac.th/schedules",target:',':scLinks(br?.rows?.find(row=>row.id==="site")?.data).url),target:')
 edit('function Meta({data:d}){',`function Meta({data:d}){
    const end=scExpiry(d),posted=scPosted(d);
    return h("div",{className:"news-facts"},
      h("div",{className:"news-flags"},h("span",null,d.tag||"ประกาศ"),d.pinned&&h("b",null,"ปักหมุด")),
      h("div",{className:"news-clock"},h(Calendar,{size:14}),"โพสต์",h("time",{dateTime:d.postedAt},scStamp(posted))),
      h("div",{className:"news-clock"},h("svg",{viewBox:"0 0 24 24",width:14,height:14,stroke:"currentColor",strokeWidth:1.8,fill:"none","aria-hidden":true},h("circle",{cx:12,cy:12,r:9}),h("path",{d:"M12 6v6l4 2"})),Number.isFinite(end)?"หมดอายุ":"ไม่มีวันหมดอายุ",Number.isFinite(end)&&h("time",{dateTime:new Date(end).toISOString()},scStamp(end))));
  }
  `,'function Story({row,close})')
 edit('const sorted=[...rows].sort','const sorted=rows.filter(row=>scExpiry(row.data)>=Date.now()).sort')
 edit('String(b.date||"").localeCompare(a.date||"")','scPosted(b)-scPosted(a)')
 edit('const selected=rows.find(r=>r.id===id);','const selected=sorted.find(r=>r.id===id);')
 edit('_=x("news").sort((F,re)=>re.data.date.localeCompare(F.data.date))','_=x("news").filter(row=>scExpiry(row.data)>=Date.now()).sort((F,re)=>scPosted(re.data)-scPosted(F.data))')
 edit('D.map(S=>{if(S==="memberIds")',`D.map(S=>{
 if(e==="news"&&S==="expiresTime")return null;
 if(e==="news"&&S==="date")return w.jsxs("div",{className:"news-expiry",children:[
   w.jsx("small",{children:p.postedAt?"โพสต์ "+scStamp(scPosted(p)):"บันทึกเวลาโพสต์อัตโนมัติเมื่อเผยแพร่"}),
   w.jsxs("label",{children:[w.jsx("input",{type:"checkbox",checked:!p.date,onChange:X=>m({...p,date:X.target.checked?"":HR(Date.now()),expiresTime:X.target.checked?"":"23:59"})})," ไม่มีวันหมดอายุ"]}),
   p.date&&w.jsxs("div",{children:[
     w.jsxs("label",{children:["วันหมดอายุ",w.jsx("input",{type:"date",value:p.date,required:true,onChange:X=>m({...p,date:X.target.value})})]}),
     w.jsxs("label",{children:["เวลาไทย",w.jsx("input",{type:"time",value:p.expiresTime||"23:59",onChange:X=>m({...p,expiresTime:X.target.value||"23:59"})})]})
   ]})]},S);
 if(S==="memberIds")`)
 edit('(0,j.jsx)("div",{className:"tabs",children:e2.slice(0,t?5:6)',`j.jsx(scCategory,{options:e2.slice(0,t?5:6),value:l,choose:N=>{i(N),s(!1),f(!1),c(0),b(""),g("")}}),`,'(0,j.jsxs)("div",{className:"panel between board-heading"')
 edit('var j=te(Le()),e2=',`function scCategory({options,value,choose}){
   const ref=be.useRef(null);
   be.useEffect(()=>{
     const close=e=>{if(!ref.current?.contains(e.target))ref.current.open=false};
     document.addEventListener("pointerdown",close);
     return ()=>document.removeEventListener("pointerdown",close)
   },[]);
   return j.jsxs("details",{ref,className:"board-chooser",onKeyDown:e=>{if(e.key==="Escape"){ref.current.open=false;ref.current.querySelector("summary").focus()}},onBlur:e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false},children:[
     j.jsxs("summary",{children:[j.jsx("span",{children:"เลือกหมวดหมู่"}),j.jsx("strong",{children:options[value]})]}),
     j.jsx("div",{children:options.map((option,i)=>j.jsx("button",{type:"button","aria-pressed":value===i,onClick:()=>{ref.current.open=false;ref.current.querySelector("summary").focus({preventScroll:true});choose(i)},children:option},option))})
   ]})
 }
 var j=te(Le()),e2=`)
 return done()
}

// Apply to the existing Worker, preserving all route and role checks.
export function release92(source){
 const {edit,all,done}=patch(source)
 fields(edit)
 edit('function ke(t,e){','function ke(t,e){if(t==="news"&&["date","expiresTime"].includes(e)||t==="site"&&["schoolLabel","schoolPhone","schoolFacebook","facebookLabel","contactHref","scheduleUrl"].includes(e))return false;')
 edit('function Ke(t,e){',String.raw`function Ke(t,e){
 if(t==="site"&&e){
    if(e.schoolPhone&&!/^[+0-9 .-]{8,24}$/.test(e.schoolPhone))return false;
    for(const field of ["schoolFacebook","scheduleUrl","contactHref","url"]){
      const value=e[field];if(!value)continue;
      if(field==="contactHref"&&/^\/(?![\/\\])[^\s\\]*$/.test(value))continue;
      if(!/^https:\/\/[^\s\\]+$/.test(value))return false;
      try{const url=new URL(value);if(!url.hostname||url.username||url.password)return false}catch{return false}
    }
 }
 if(t==="news"&&e&&e.expiresTime&&(!e.date||!/^([01]\d|2[0-3]):[0-5]\d$/.test(e.expiresTime)))return false;
 `)
 edit('else if(Ke(r,i))if(n){',`else if(Ke(r,i)){
 if(r==="news"){
   const original=n?(await s.from("content").select("data,updated").eq("kind","news").eq("id",n).single().throwOnError()).data:null;
   i.postedAt=original?.data?.postedAt||original?.updated||new Date().toISOString();
   i.date=i.date||"";
 }
 if(n){`)
 edit('else await l.insert({kind:r,data:i}).throwOnError()}else return g();else return g()', 'else await l.insert({kind:r,data:i}).throwOnError()}else return g()}else return g()')
 edit('select("kind,id,data").neq','select("kind,id,data,updated").neq')
 edit('let [p,h,m]=content;p.',`let [p,h,m]=content;
 p.data=p.data.map(({updated,...row})=>{
   if(row.kind==="news")row.data={...row.data,postedAt:row.data.postedAt||updated,date:row.data.date||""};
   return row
 });p.`)
 edit('video logo crest crown color webTitle contact"', 'video logo crest crown color webTitle contact url schoolLabel schoolPhone"')
 edit('if(!valid(data.date)||!data.title?.trim?.())continue;',`if(!data.title?.trim?.())continue;
    if(kind==="news"){
      // Keep the existing guest boundary for legacy and scheduled content.
      if(!data.postedAt||!(Date.parse(data.postedAt)<=Date.now()))continue;
      if(data.date&&(!valid(data.date)||!(Date.parse(data.date+"T"+(data.expiresTime||"23:59")+":59.999+07:00")>=Date.now())))continue;
      news.push({...strings(data,"date title tag postedAt expiresTime"),pinned:data.pinned===true,
        ...(typeof data.image==="string"&&data.image.startsWith("https://pub-cf2942af0b924250bed0728cf15c4623.r2.dev/")?{image:data.image}:{})});
      continue
    }
    if(!valid(data.date))continue;
    `,'if(kind==="event" && valid(data.end)')
 edit('news.sort((a,b)=>b.date.localeCompare(a.date))','news.sort((a,b)=>Number(b.pinned)-Number(a.pinned)||Date.parse(b.postedAt)-Date.parse(a.postedAt))')
 all('council-stars-91','council-crest-92',4)
 return done()
}
