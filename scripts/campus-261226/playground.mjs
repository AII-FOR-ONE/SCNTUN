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
        h("b",{className:"sea-index","aria-hidden":true},String(catalog.findIndex(row=>row[0]===id)+1).padStart(2,"0")),
        h("strong",null,title),
        h("span",null,desc),
        h("small",{className:"sea-more"},edit?(active?"เอาออก":"ปักหมุด"):"เปิดบริการ",h(Arrow,{size:15})),
        (active||edit)&&h("svg",{className:"tile-star",viewBox:"0 0 24 24","aria-hidden":true},h("path",{d:"M12 2l3.2 6.4 7 1-5.1 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5.1-5 7-1Z"})))
    })))
}
function Flight(){
  return h("svg",{className:"sc-flight",viewBox:"0 0 330 210","aria-hidden":true,fill:"none"},
    h("path",{className:"paper-route",d:"M4 202C91 201 156 137 123 109S55 177 145 148Q193 133 240 73",stroke:"white",strokeWidth:2.2,strokeLinecap:"round",strokeDasharray:"4 9"}),
    h("g",{className:"paper-wing"},
      h("path",{d:"M193 37L323 5 259 108 242 66Z",fill:"#eff9ff"}),
      h("path",{d:"M229 55L323 5 244 71 231 92Z",fill:"#86bfff"}),
      h("path",{d:"M231 92L244 71 249 83Z",fill:"#556fd3"}),
      h("path",{d:"M259 108L244 71 323 5Z",fill:"#ffcce7"})),
    [[169,58,1],[298,128,.84],[270,142,.44],[78,86,.6]].map(([x,y,k],i)=>h("path",{key:i,fill:i%2?"#ffbfdc":"#bdeaff",transform:"translate("+x+" "+y+") scale("+k+")",d:"M0 -14Q1 -1 12 0Q1 1 0 14Q-1 1 -12 0Q-1 -1 0 -14"})))
}
export function playground(js){
 const replace=(a,b)=>{
   if(js.split(a).length!==2)throw Error("Unexpected anchor "+a.slice(0,38))
   js=js.replace(a,()=>b)
 }
 replace(js.slice(js.indexOf(" function QuickServices(){"),js.indexOf(" let lastRoute,request;")),QuickServices.toString()+"\n")
 replace('function Cover({site,line,guest=false,request,day}){',Flight.toString()+'\nfunction Cover({site,line,guest=false,request,day}){')
 replace('h("div",{className:"hero-copy"},',`
     GI(day||ka(),site)!=="mourning"&&h(React.Fragment,null,h(Flight),
       h("div",{className:"sc-dock"},h("button",{type:"button",className:"sc-play","aria-haspopup":"dialog"},
        h("svg",{width:20,height:20,viewBox:"0 0 24 24",fill:"currentColor","aria-hidden":true},
          h("path",{d:"M12 2Q13 10 21 12Q13 13 12 22Q11 13 3 12Q11 10 12 2M20 1L21 4L24 5L21 6L20 9L19 6L16 5L19 4Z"})),
        "เล่นกับน้อง",arrow()))),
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
