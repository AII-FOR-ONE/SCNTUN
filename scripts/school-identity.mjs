// Apply only to the known v71 distribution. Ambiguous edits abort the release.
export function buildIdentity(files,css){
  const output={},rev="identity-c096b1df-v2",data="bundle-HALLDATA72.js",scene="bundle-HALL3D72.js";
  function edit(key,dest,changes){
    let s=files[key];
    for(const [from,to,until] of changes){
      const i=s.indexOf(from),j=until?s.indexOf(until,i+from.length):i+from.length;
      if(i<0||s.lastIndexOf(from)!==i||j<0)throw Error("Unexpected v71 "+key+" "+from);
      s=s.slice(0,i)+to+s.slice(j);
    }
    output[dest]=s;
  }
  // EPA 2024 breakpoints. Only use a reported 24-hour mean for this conversion.
  function scScore(pm,iq){
    if(iq)return {index:iq.index,source:"IQAir · "+(iq.city||"เมืองใกล้เคียง"),time:iq.time};
    const station=pm?.monitor,avg=station?.avg??pm?.estimatedAvg;
    if(Number.isFinite(avg)&&avg>=0){
      const v=Math.floor(avg*10)/10;
      const row=[[0,9,0,50],[9.1,35.4,51,100],[35.5,55.4,101,150],[55.5,125.4,151,200],[125.5,225.4,201,300],[225.5,325.4,301,500]].find(r=>v<=r[1]);
      let index="500+";
      if(row){const [a,b,c,d]=row;index=Math.round(c+(v-a)*(d-c)/(b-a))}
      return {index,source:"PM2.5 เฉลี่ย 24 ชม. · "+(station?"Air4Thai "+station.name:"GISTDA (ประมาณการ)"),time:station?.time||pm.time};
    }
    if(Number.isFinite(pm?.modelIndex)&&pm.modelIndex>=0)
      return {index:Math.round(pm.modelIndex),source:"PM2.5 โดยประมาณ · Open-Meteo / CAMS",time:pm.modelTime};
    return null;
  }
  const routes=Object.fromEntries(["app.js","app.css",data,scene].map(k=>["/"+k,"scntun-site/"+rev+"/"+k]));
  for(const k of ["bundle-HALLPLAN71.js","bundle-HALLMODEL71.js"])routes["/"+k]="scntun-site/student-48983b4c-v1/"+k;
  edit("worker.mjs","worker.mjs",[
    ["name title school subtitle headline hero image","name title school subtitle headline hero body image"],
    ["&current=pm2_5&timezone","&current=pm2_5,us_aqi_pm2_5&timezone"],
    ["estimatedAvg:s.avg","estimatedAvg:s.avg,modelTime:e?.time,modelIndex:C(e?.time,3)?e?.us_aqi_pm2_5:null"],
    ["async function W(){",scScore.toString()+"\nasync function W(){"],
    ["{...local.pm,iq}:null","{...local.pm,iq,aqi:scScore(local.pm,iq)}:null"],
    ["app.css?v=student-48983b4c-v1","app.css?v="+rev],
    ["app.js?v=student-48983b4c-v1","app.js?v="+rev],
    ['{"/app.js":"scntun-site/student-48983b4c-v1/app.js"',JSON.stringify(routes),'[n]||i+n.slice(1)']
  ]);
  function decorate(places){
    function set(i,title,full,aliases,extra){
      const p=places[i];
      p.aliases=[p.aliases,p.title,aliases,full].filter(Boolean).join(" ");
      Object.assign(p,{title,full},extra);
    }
    const maps=(q,id)=>"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(q)+"&query_place_id="+id;
    set(1,"อาคาร 1","อาคาร 1 · อาคารเรียนแบบพิเศษ 7 ชั้น","ตึกหนึ่ง อาคารเรียนเฉลิมพระเกียรติ");
    set(2,"อาคาร 2","อาคาร 2 · อาคารเฉลิมพระเกียรติ 90 พรรษา สมเด็จพระบรมราชชนนีพันปีหลวง","ตึกสอง ตึกขาว ๙๐ พรรษา");
    set(3,"อาคาร 3","อาคาร 3 · อาคารหอประชุม 100 ปีสมเด็จย่า","ตึกสาม ๑๐๐ ปี สมเด็จย่า");
    set(7,"7-Eleven","7-Eleven · สาขาสโมสรหมู่บ้านสัมมากร","เซเว่น 04069",{
      hint:"สาขา 04069 · ใกล้สโมสรสัมมากร 2",maps:maps("7-Eleven 04069","ChIJix9RPGxhHTERJyBn9HFmC_g")});
    set(9,"อาคารพลานามัย","อาคารพลานามัย (ยิม)","โรงยิม");
    set(15,"สวนริมบ่อน้ำ","สวนริมบ่อน้ำ","สวน บ่อ",{hint:"บริเวณบ่อน้ำฝั่งอาคาร 2 · ตำแหน่งโดยประมาณ"});
    places[25].aliases="ซุ้มประตู หน้าโรงเรียน";
    set(26,"สโมสรสัมมากร 2","สโมสรสัมมากร 2 · Sammakorn Club 2","สระว่ายน้ำ สโมสรหมู่บ้านสัมมากร คลับ",{
      hint:"สระว่ายน้ำของสโมสร · นอกเขตโรงเรียน ใกล้ 7-Eleven",maps:maps("Sammakorn Club 2","ChIJScu1PGxhHTER2ZYYf5BkLnk")});
    places.push(
      {title:"สวนหย่อม N.T.U.N.",aliases:"สวนหย่อม NTUN สวน น.ต.อ.น.",x:25,z:10,y:2,span:32,hint:"หน้าอาคาร 1 ฝั่งอาคาร 3"},
      {title:"หอพระ",aliases:"ศาลพระ หอพระประจำโรงเรียน พระสมเด็จมหาราชทรงครุฑ ภปร.",x:53.5,z:22,y:12,span:34,hint:"ด้านหลังป้ายโรงเรียน ใกล้เสาธง"},
      {title:"โรงอาหารใหญ่",aliases:"โรงอาหาร ตึก 1",x:58,z:-26,y:4,span:96,hint:"อาคาร 1 ชั้น 1 · เลือกอาคาร 1 เพื่อเปิดผังชั้น"}
    );
  }
  edit("bundle-HALLPLAN71.js",data,[
    ["บันไดด้านหลัง","บันไดในอาคาร"],
    [" ทางขึ้นข้างหลัง บันไดหลัง"," ทางขึ้นข้างหลัง บันไดหลัง บันไดด้านใน"],
    ["function F(t){let[e,o]","("+decorate.toString()+")(B);function F(t){let[e,o]"]
  ]);
  function clubhouse(box,sign){
    for(const z of [47,51.5,56,60.5]){
      for(const x of [5.7,9.4])box(x,1.8,z,.18,3.6,.18,15457994);
      if(z<60)box(6.6,.52,z+2.25,.86,.25,3.9,15457994);
    }
    box(7.55,3.72,53.75,5.4,.34,15,2712986);
    box(7.55,3.12,60.65,5.38,1.05,.19,2712986);
    sign("สโมสรสัมมากร 2","#145781","white",7.55,3.12,60.76,5.32,.94);
  }
  function garden(box,sign){
    box(25,.11,10,8,.18,6,7978834);
    for(const x of [21.4,28.6])box(x,.52,10,.7,.82,5.95,3695447);
    box(25,.43,12.7,7.3,.68,.66,3695447);
    sign("N.T.U.N.","#145781","white",25,.72,13.08,3,.76);
  }
  edit("bundle-HALLMODEL71.js",scene,[
    ["bundle-HALLPLAN71.js",data],
    ["function rearStairs(","","function bg(i,t,e,n)"],
    ["if(t<3) rearStairs(","if(t===3){\n        ","s(l,e+.21,c,f,.46,u,d);"],
    ["let a=i.finish();return a.userData.place=26,a","("+clubhouse.toString()+")(t,r);let a=i.finish();return a.userData.place=26,a"],
    ["Fg(i),Vg(i),Ug(i);let n=i.finish()","Fg(i),Vg(i),Ug(i);("+garden.toString()+")(i.box,i.sign);let n=i.finish()"]
  ]);
  function scAir({pm}){
    const h=Qt.createElement,a=pm?.aqi,n=a?.index;
    const level=n<=50?"ดี":n<=100?"ปานกลาง":n<=150?"เริ่มมีผลต่อกลุ่มเสี่ยง":n<=200?"มีผลต่อสุขภาพ":n<=300?"มีผลต่อสุขภาพมาก":"อันตราย";
    const when=a?.time&&new Date(a.time+(/Z$|[+-]\d\d:\d\d$/.test(a.time)?"":"+07:00"));
    return h("section",{className:"sc-index"},
      h("h3",null,"คุณภาพอากาศ · US AQI"),
      a?h(Qt.Fragment,null,
        h("div",null,h("strong",null,n),h("span",null,level)),
        h("p",null,a.source),
        when&&!isNaN(when)&&h("time",{dateTime:when.toISOString()},when.toLocaleString("th-TH",{timeZone:"Asia/Bangkok",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})," น."))
        :h("p",null,"ยังไม่มีข้อมูลดัชนีล่าสุด"),
      h("a",{href:"https://www.iqair.com/th/air-quality/thailand/bangkok/saphan-sung",target:"_blank",rel:"noreferrer"},"ดูเขตสะพานสูงบน IQAir ↗"));
  }
  function scWelcome({rows}){
    const h=Qt.createElement,e=rows.find(r=>r.id==="site")?.data||{};
    const [pending,wait]=Qt.useState(false);
    const loginError=new URLSearchParams(location.search).get("auth");
    Qt.useEffect(()=>{document.title="สภานักเรียน · SCNTUN"},[]);
    return h("div",{className:"page home sc-entry"},
      h("main",{id:"main"},
        h("section",{className:"hero","aria-labelledby":"welcome-title"},
          h("img",{className:"campus-photo",src:e.image||"/school.png",alt:"",fetchPriority:"high",onError:ev=>{if(!ev.currentTarget.src.endsWith("/school.png"))ev.currentTarget.src="/school.png"}}),
          h("div",{className:"sc-wordmark"},h(OO,{logo:e.logo}),h("strong",null,"SCNTUN")),
          h("div",{className:"hero-copy"},
            h(jI,{site:e}),
            h("div",{className:"hero-kicker"},"SCNTUN  /  น.ต.อ.น."),
            h("h1",{id:"welcome-title"},e.headline?.trim()||"Your Voice.\nOur School."),
            h("p",null,e.hero||e.title," ",e.school,e.body&&h("br"),e.body),
            h("button",{className:"sc-enter",disabled:pending,onClick:async()=>{wait(true);try{await vr(false,false)}finally{wait(false)}}},
              h(_0),pending?"กำลังเปิด Google…":"เข้าสู่ระบบด้วย Google",h(Ut,{size:19})),
            h("small",null,sessionStorage.getItem("ntun-next")?"เข้าสู่ระบบเพื่อกลับไปหน้าที่เลือก":"ใช้บัญชี @ntun.ac.th หรือบัญชีที่ได้รับสิทธิ์"),
            loginError&&h("p",{role:"alert"},loginError==="school"?"กรุณาใช้บัญชีโรงเรียนหรือบัญชีที่ได้รับสิทธิ์":"เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง")))));
  }
  // WebKit may reserve the physical edge for browser history. Only intercept
  // cancelable single-touch starts at that edge. Keep native scrolling elsewhere.
  function edgeGuard(){
    if(!(/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1))return;
    document.addEventListener("touchstart",e=>{
      if(!e.cancelable||e.touches.length!==1||window.visualViewport?.scale>1||e.target.closest?.("input,select,textarea,button,a,[contenteditable]"))return;
      const x=e.touches[0].clientX;
      if(x<=18||x>=document.documentElement.clientWidth-18)e.preventDefault();
    },{passive:false,capture:true});
  }
  edit("app.js","app.js",[
    ["bundle-HALLPLAN71.js",data],["bundle-HALLMODEL71.js",scene],
    ["function DO({pm:e,full:t=!1})",[scAir,scWelcome].map(f=>f.toString()).join("\n")+"\n("+edgeGuard.toString()+")();\n","function E0({rows:"],
    [",A.jsx(DO,{pm:s?.time?s:null,full:true})",""],
    ['s?.iq?"IQAir "+s.iq.index+" US AQI":s?.value!=null?', 's?.aqi?"US AQI "+s.aqi.index:""','].filter(Boolean).join('],
    ['F==="pm25"&&(r.weather?.temp!=null||s?.value!=null||s?.iq)','F==="pm25"&&(r.weather?.temp!=null||s?.aqi)'],
    ['(0,V.jsx)(Xo,{size:16})," PM2.5 "', '(0,V.jsx)(Xo,{size:16})," US AQI ",V.jsx("b",{children:t?.aqi?.index??"–"})',']}),(0,V.jsx)(Re,{})]}):'],
    [',Vo,Ll,Ns,Wu],Yf=',',Vo,Ll,Ns,Wu,bl,Tu,yl],Yf='],
    ["U?U.title:_a[D].title","U?U.title:(_a[D].full||_a[D].title)"],
    ["title:_a[B].title","title:_a[B].full||_a[B].title"],
    ["ขึ้นบันไดด้านหลังหรือใช้ทางเชื่อม","ใช้บันไดในอาคารฝั่งหลังหรือทางเชื่อม"],
    ['D>0&&(0,q.jsx)("button",{onClick:()=>de(0)','_a[D].maps&&q.jsx("a",{className:"sc-map-link",href:_a[D].maps,target:"_blank",rel:"noreferrer",children:"Google Maps ↗"}),D>0&&(0,q.jsx)("button",{onClick:()=>de(0)']
  ]);
  output["app.css"]=files["app.css"]+"\n"+css;
  return output;
}
