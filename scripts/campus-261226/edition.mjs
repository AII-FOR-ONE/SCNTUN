export function edition(js){
 function swap(from,to,end){
   const i=js.indexOf(from),j=end?js.indexOf(end,i+from.length):i+from.length
   if(i<0||j<0||js.lastIndexOf(from)!==i)throw Error('Unexpected source '+from)
   js=js.slice(0,i)+to+js.slice(j)
 }
 swap('h(journal.GuestMenu,{jump,request}),','')
 swap('function GuestMenu({jump,request}){','','function Footer(){')
 swap('return {GuestMenu,News,Bookmark,Footer,Identity,Badges,Sky};','return {News,Bookmark,Footer,Identity,Badges,Sky,QuickServices,Contact};')
 swap('function Footer(){',`
 const symbols={
 all:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
 study:"M12 6C8 4 5 4 2 5v14c3-1 6-1 10 1 4-2 7-2 10-1V5c-3-1-6-1-10 1v14",
 case:"M3 7h18v13H3zM8 7V4h8v3M3 12q9 4 18 0M12 13v2",
 chat:"M4 4h16v13H9l-5 4zM8 9h8M8 13h5",
 wind:"M3 8h11a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M4 16h10a3 3 0 1 1-3 3",
 map:"M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15M15 6v15",
 alert:"M12 3L2 21h20zM12 9v5m0 3v.1",
 people:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 4a4 4 0 0 1 0 7m1 4q4 1 4 6",
 building:"M5 21V3h14v18M2 21h20M9 7h1m4 0h1M9 11h1m4 0h1M10 21v-6h4v6",
 flag:"M5 21V4q4-3 8 0t7 0v10q-3 3-7 0t-8 0",
 lock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
 file:"M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h4",
 phone:"M6 3h3l1 5-2 2q2 4 6 6l2-2 5 1v3q0 4-5 3Q4 18 3 7q-1-4 3-4z",
 social:"M14 22v-9h3l.5-4H14V7q0-2 2-2h2V2h-3q-5 0-5 5v2H7v4h3v9",
 stats:"M3 3v18h18M8 16v-4m5 4V6m5 10V9",
 eye:"M2 12Q12-3 22 12 12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0"
 };
 const catalog=[
 ["academic","study","การเรียน","สรุปบทเรียนและฝึกทำโจทย์"],
 ["portfolio-camp","case","พอร์ตและค่าย","ค้นหาค่ายและการแข่งขัน"],
 ["community","chat","ชุมชน","พูดคุยและตอบแบบสำรวจ"],
 ["pm25","wind","คุณภาพอากาศ","เช็กค่าฝุ่น PM2.5"],
 ["school-map","map","แผนที่โรงเรียน","ค้นหาห้องและอาคาร"],
 ["feedback","alert","แจ้งปัญหา","ส่งเรื่องและติดตามผล"]
 ];
 function icon(name){
 return h("svg",{width:20,height:20,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeLinecap:"round",strokeLinejoin:"round",strokeWidth:1.8,"aria-hidden":true},h("path",{d:symbols[name]||symbols.all}))
 }
 function MenuIcon({url}){
 const types={"/directory#council":"people","/directory#staff":"building","/directory#houses":"flag","/guide":"study","/pdpa":"lock","/terms":"file","/contact":"chat"};
 return icon(types[url]||catalog.find(([id])=>url==="/policies/"+id||url==="/"+id)?.[1])
 }
 function Contact(){
  return h("div",{className:"menu-contact"},h("strong",null,"ติดต่อเรา"),
    h("a",{href:"/contact"},icon("chat"),"ติดต่อสภานักเรียน"),
    h("a",{href:"tel:+6623720228"},icon("phone"),"02-372-0228"),
    h("a",{href:"https://www.facebook.com/PrNTUN/",target:"_blank",rel:"noopener noreferrer"},icon("social"),"Facebook NTUN"))
 }
 function QuickServices(){
   return h("section",{className:"student-hub",id:"services",tabIndex:-1},
     h("div",{className:"journal-heading"},h("h2",null,"บริการนักเรียน"),h("a",{href:"/policies"},"ดูทั้งหมด",h(Arrow,{size:16}))),
     h("div",{className:"service-tiles"},catalog.map(([id,symbol,title,desc])=>
       h("a",{key:id,href:id==="feedback"?"/feedback":"/policies/"+id},icon(symbol),h("strong",null,title),h("span",null,desc)))))
 }
 let lastRoute,request;
 function Stats(){
   const [counts,set]=React.useState(null),route=location.pathname;
   React.useEffect(()=>{
    let active=true;
    if(lastRoute!==route){
     lastRoute=route;
     let previous="";
     try{previous=localStorage.getItem("sc-visit-day")||""}catch{}
     request=fetch("/api/site-totals",{method:"POST",headers:{"X-SC-View":"1","Content-Type":"application/json"},body:JSON.stringify({previous}),credentials:"omit",signal:AbortSignal.timeout(9000)})
       .then(r=>r.ok?r.json():null).then(data=>{
        if(!data?.day||!Number.isSafeInteger(data.total))return null;
        try{localStorage.setItem("sc-visit-day",data.day)}catch{}
        return data
       }).catch(()=>null)
    }
    request.then(data=>{if(active)set(data)});
    return ()=>{active=false}
   },[route]);
   const value=n=>Number.isFinite(n)?n.toLocaleString("th-TH"):"–";
   const dateText=s=>s?new Date(s+"T00:00:00+07:00").toLocaleDateString("th-TH",{timeZone:"Asia/Bangkok",year:"numeric",month:"short",day:"numeric"}):"–";
   return h("section",{className:"visit-stats","aria-label":"สถิติผู้เข้าชม"},
    h("h3",null,icon("stats"),"สถิติผู้เข้าชมวันนี้"),
    h("div",{className:"visit-pair"},
      h("div",null,h("b",null,value(counts?.visitors)),h("span",null,icon("people"),"เบราว์เซอร์")),
      h("div",null,h("b",null,value(counts?.views)),h("span",null,icon("eye"),"ครั้งที่เปิดหน้า"))),
    counts&&h("div",{className:"visit-total"},h("span",null,"ยอดเปิดหน้าสะสม"),h("strong",null,value(counts.total)," ครั้ง")),
    counts&&h("small",null,"เริ่มนับ ",dateText(counts.since)))
 }
 function Footer(){`)
 swap('return {News,Bookmark,Footer,Identity,Badges,Sky,QuickServices,Contact};','return {News,Bookmark,Footer,Identity,Badges,Sky,QuickServices,Contact,MenuIcon,Stats};')
 swap('},label))))\n }\n function E0','},h(journal.MenuIcon,{url}),label))))\n }\n function E0')
 swap('links:[...m0.map(([name,path])=>[path,name]),["/contact","ติดต่อสภา"]]})','links:[...m0.map(([name,path])=>[path,name]),["/contact","ติดต่อสภา"]]}),A.jsx(journal.Contact,{})')
 swap('h("div",{className:"hero-buttons",role:"navigation"',`guest?h("button",{className:"start-service",onClick:()=>request("/policies","บริการนักเรียน")},"เข้าสู่บริการนักเรียน",arrow()):h("div",{className:"hero-buttons",role:"navigation"`)
 swap('href:"#upcoming",onClick:jump("upcoming")},"สำรวจกิจกรรม",arrow()', 'href:"#services",onClick:jump("services")},"เข้าสู่บริการ",arrow()')
 swap('guest?h("button",{className:"pill",onClick:()=>request("/policies"', 'h("a",{className:"pill",href:"#upcoming",onClick:jump("upcoming")},"กิจกรรม",arrow()),','line?h("a",{className:"pill green"')
 swap('children:[(0,P.jsx)(SO,{news:t})','children:[P.jsx(journal.QuickServices,{}),(0,P.jsx)(SO,{news:t})')
 swap('h(Section,{id:"latest"', 'h(journal.News,{rows:news,front:true,request}),','h(Section,{id:"upcoming"')
 swap('function News({rows,front=false})','function News({rows,front=false,request})')
 swap('const link=front;', 'const link=front&&!request;')
 swap('className:"journal","aria-label":"ประกาศสภานักเรียน"','className:"journal"+(front?" bulletin":""),id:front?"latest":undefined,"aria-label":"ประกาศสภานักเรียน"')
 swap('h("a",{href:"/announcements"},"ดูข่าวทั้งหมด"', 'h(request?"button":"a",request?{onClick:()=>request("/announcements","ข่าวประชาสัมพันธ์")}:{href:"/announcements"},"ดูข่าวทั้งหมด"')
 swap('type:"button",onClick:()=>open(key)','type:"button",onClick:e=>{lastCard.current=e.currentTarget;request?request("/announcements","อ่านข่าว"):open(key)}')
 swap('const archive=!front;', 'const lastCard=React.useRef(null),track=React.useRef(null);const archive=!front;')
 swap('className:"journal-list"},matches.map','className:"journal-list",ref:track},matches.map')
 swap('d.image&&h("div",{className:"journal-art"}','front&&!d.image?h("div",{className:"poster-alt"},h(Megaphone,{size:40}),h("span",null,"SCNTUN")):d.image&&h("div",{className:"journal-art"}')
 swap('selected&&h(Story,{row:selected,close:()=>open("")})',`front&&matches.length>1&&h("div",{className:"bulletin-pager"},[-1,1].map(step=>h("button",{type:"button",key:step,"aria-label":step===1?"ข่าวถัดไป":"ข่าวก่อนหน้า",onClick:()=>{const el=track.current;el.scrollBy({left:step*(el.firstElementChild.getBoundingClientRect().width+16),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})}},h(Arrow,{size:18})))),
      selected&&h(Story,{row:selected,close:()=>{open("");requestAnimationFrame(()=>lastCard.current?.focus({preventScroll:true}))}})`)
 swap('h("div",{className:"footer-identity"},h(Mark,{logo:site.logo}),h("strong",null,"สภานักเรียน · SCNTUN"),h("p",null,site.school)),', 'h("div",{className:"footer-identity"},h(Mark,{logo:site.logo}),h("div",null,h("strong",null,"สภานักเรียน · SCNTUN"),h("p",null,site.school))),h(journal.Stats),')
 swap('A.jsx(journal.Footer,{}),','A.jsx(journal.Footer,{}),A.jsx(journal.Stats,{}),')
 swap('h("h2",{id:"login-title"},target?.label)','h("button",{className:"dismiss-login","aria-label":"ปิด",onClick:()=>dialog.current.close()},"×"),h("h2",{id:"login-title"},target?.label)')
 swap('เข้าสู่ระบบด้วยบัญชี @ntun.ac.th หรือบัญชีที่ได้รับสิทธิ์เพื่อใช้งาน','ใช้บัญชี @ntun.ac.th หรือบัญชีที่ได้รับสิทธิ์')
 swap('h(Login,{next:target?.path}),h("button",{onClick:()=>dialog.current.close()},"กลับหน้าแรก")','h(Login,{next:target?.path})')
 swap('function Sky(){return null}',`function Sky(){
    return h("div",{className:"sky-fall","aria-hidden":true},Array.from({length:8},(_,key)=>h("i",{key,style:{left:(5+key*13)+"%",animationDelay:(-key*2.7)+"s",animationDuration:(5+key%4)+"s"}})))
  }`)
 swap('site.theme!=="mourning"&&h(journal.Sky),','')
 swap('E!=="mourning"&&A.jsx(journal.Sky,{})','a&&E!=="mourning"&&A.jsx(journal.Sky,{})')
 return js
}
