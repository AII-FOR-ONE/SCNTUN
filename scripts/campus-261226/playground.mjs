function QuickServices(){
  const [pins,setPins]=React.useState(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem("sc-favourites"))
      if(Array.isArray(saved))return catalog.filter(([id])=>saved.includes(id)).map(([id])=>id)
    }catch{}
    return []
  })
  const [edit,setEdit]=React.useState(false)
  const [temporary,setTemporary]=React.useState(false)
  const sorted=edit?catalog:[...catalog].sort(([a],[b])=>Number(pins.includes(b))-Number(pins.includes(a)))
  function toggle(id){
    const next=pins.includes(id)?pins.filter(v=>v!==id):[...pins,id]
    setPins(next)
    try{localStorage.setItem("sc-favourites",JSON.stringify(next));setTemporary(false)}catch{setTemporary(true)}
  }
  return h("section",{className:"student-hub",id:"services",tabIndex:-1},
    h("div",{className:"journal-heading"},h("h2",null,"บริการนักเรียน"),
      h("div",{className:"service-tools"},
        h("button",{type:"button","aria-pressed":edit,onClick:()=>setEdit(!edit)},edit?"เสร็จแล้ว":"จัดทางลัด"),
        h("a",{href:"/policies"},"ดูทั้งหมด",h(Arrow,{size:16})))),
    h("div",{role:"status",className:"pin-note"},edit?"แตะบริการที่อยากให้ขึ้นก่อน แล้วกดเสร็จแล้ว · เลือก "+pins.length+" รายการ":temporary?"บันทึกได้เฉพาะครั้งนี้":null),
    h("div",{className:"service-tiles"},sorted.map(([id,symbol,title,desc])=>{
      const active=pins.includes(id)
      return h(edit?"button":"a",{key:id,"data-service":id,"data-favourite":active,
        ...edit?{type:"button","aria-pressed":active,onClick:()=>toggle(id)}:{href:id==="feedback"?"/feedback":"/policies/"+id}},
        h("i",{"aria-hidden":true},icon(symbol)),
        h("strong",null,title),
        h("span",null,desc),
        (active||edit)&&h("svg",{className:"tile-star",viewBox:"0 0 24 24","aria-hidden":true},h("path",{d:"M12 2l3.2 6.4 7 1-5.1 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5.1-5 7-1Z"})))
    })))
}
function PlayButton(){
 const h=Qt.createElement
 return h("button",{type:"button",className:"sc-play","aria-label":"เล่นกับน้อง",title:"เล่นกับน้อง","aria-haspopup":"dialog"},
   h("svg",{width:22,height:22,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":true},
     h("path",{d:"M8 5.5h8q4.25 0 5 5l1 6q.3 2.5-1.9 2.5c-2 0-3-3.5-5.1-3.5H9c-2.1 0-3.1 3.5-5.1 3.5Q1.7 19 2 16.5l1-6q.75-5 5-5ZM6 10.5h4m-2-2v4"}),
     h("path",{d:"M15 11.7h.02M17.8 9h.02",strokeWidth:2.35})))
}
export function playground(js){
 const replace=(a,b)=>{
   if(js.split(a).length!==2)throw Error("Unexpected anchor "+a.slice(0,38))
   js=js.replace(a,()=>b)
 }
 replace(js.slice(js.indexOf(" function QuickServices(){"),js.indexOf(" let lastRoute,request;")),QuickServices.toString()+"\n")
 const header="function E0({rows:e,role:t,route:a,extra:r,years:o,pm:s}){"
 replace(header,PlayButton.toString()+"\n"+header)
 replace('className:"nav-end",children:[(0,A.jsx)(A0,','className:"nav-end",children:[!a&&E!=="mourning"&&A.jsx(PlayButton,{}),(0,A.jsx)(A0,')
 replace('h("div",{className:"nav-end"},Mode&&','h("div",{className:"nav-end"},GI(day,site)!=="mourning"&&h(PlayButton),Mode&&')
 replace('h("div",{className:"hero-copy"},',`
     h("svg",{className:"sc-hill",viewBox:"0 0 1000 90",preserveAspectRatio:"none","aria-hidden":true},
       h("path",{fill:"currentColor",opacity:.38,d:"M0 8Q230 74 560 38T1000 23V90H0Z"}),
       h("path",{fill:"currentColor",d:"M0 48Q154 12 390 50T1000 35V90H0Z"})),
     h("div",{className:"hero-copy"},`)
 replace('guest?h("button",{className:"start-service"', 'guest?h("div",{className:"welcome-actions"},h("button",{className:"start-service"')
 replace('"เข้าสู่บริการนักเรียน",arrow()):h("div",{className:"hero-buttons"', '"เข้าสู่บริการนักเรียน",arrow()),h("a",{href:"#hub",onClick:jump("hub")},"ดูข่าว",arrow())):h("div",{className:"hero-buttons"')
 // Keep direct links and the three disclosures consecutive in DOM and tab order.
 const nav='children:[Q,n&&(0,A.jsxs)(ve,{href:"/admin"'
 const part=js.slice(js.indexOf(nav),js.indexOf(',A.jsx(journal.Contact,{site:d'))
 if(!part||!part.includes('Qt.createElement(CampusMenu,'))throw Error("Menu structure changed")
 replace(part,part.replace('children:[Q,','children:[...Q.filter(item=>item?.type!==CampusMenu),').replace(',Qt.createElement(CampusMenu,',',...Q.filter(item=>item?.type===CampusMenu),Qt.createElement(CampusMenu,'))
 return js
}
