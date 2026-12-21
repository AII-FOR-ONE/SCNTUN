// Adapter for the deployed v70 Worker and ES modules. Abort if the baseline changes.
export function buildPortal(files, css) {
  const folder="scntun-site/student-48983b4c-v1/";
  const output={};
  const sourceData="bundle-CAMPUSDATA70.js", source3D="bundle-CAMPUS3D70.js";
  const data="bundle-HALLPLAN71.js", scene="bundle-HALLMODEL71.js";
  function edit(key, dest, changes){
    let s=files[key];
    for(const [from,to,until] of changes){
      const i=s.indexOf(from), j=until?s.indexOf(until,i+from.length):i+from.length;
      if(i<0||s.lastIndexOf(from)!==i||j<0)throw Error("Unexpected v70 "+key+" "+from);
      s=s.slice(0,i)+to+s.slice(j);
    }
    output[dest]=s;
  }
  // Keep published hashes for the hall, stairs and bridge. Plan coordinates run front to rear.
  const plan={crop:[0,0,375,555],rooms:[
    [0,"หอประชุม 100 ปีสมเด็จย่า",6,6,363,374],
    [0,"บันไดด้านหลัง",223,469,146,80],
    [0,"ทางเชื่อมอาคาร 1–3",299,94,70,100],
    [0,"ห้องเก็บของ",6,387,84,162],
    [0,"ห้องควบคุม",223,387,146,79],
    [0,"ประตูหลัก",100,360,112,54]
  ]};
  edit(sourceData,data,[
    ['b["33"]=', 'b["33"]='+JSON.stringify(plan),';var J='],
    ['y=r+c/2;if(t.building===1)','y=r+c/2;if(t.building===3&&t.floor===3)return{x:-32+u*32/375,z:-35+y*44/555,w:n*32/375,d:c*44/555};if(t.building===1)'],
  ]);
  edit(source3D,scene,[
    [sourceData,data],
    ['rearStairs(s,l-10,c-u/2,e,ue)','rearStairs((x,y,z,...args)=>s(x,y,2*h-z,...args),l+10,h,e,ue)'],
    ['s(l-10,e+.27,c-u/2-1','s(l+10,e+.27,h+1'],
    ['s(l-10,e+1.72,c-u/2-.08','s(l+10,e+1.72,h+.08'],
    // Let doors and the side connector sit above the floor overlay, without z-fighting.
    ['let p=c?1.5:.65,h=new xe','let p=s.id==="33-p0"?.32:c?1.5:.65,h=new xe'],
  ]);
  function serverExtensions(){
    const users=new WeakMap();
    function _(){
      const request=Z.getStore();
      if(!users.has(request))users.set(request,scVerifiedUser());
      return users.get(request);
    }
    async function scGuest(){
      const fields="name title school subtitle headline hero image video logo crest crown color webTitle".split(" ");
      let site=et.find(x=>x.id==="site").data;
      try{
        const {data}=await v().from("content").select("data").eq("id","site").maybeSingle();
        if(data?.data)site=data.data;
      }catch{}
      return Response.json({route:"",role:"guest",rows:[{kind:"site",id:"site",data:Object.fromEntries(fields.filter(f=>typeof site[f]==="string").map(f=>[f,site[f]]))}],years:[],extra:{}},{headers:S});
    }
    async function scMyTickets(req,owner){
      const page=Number(new URL(req.url).searchParams.get("page")||0);
      if(!Number.isSafeInteger(page)||page<0||page>9999)return Response.json({error:"หน้าไม่ถูกต้อง"},{status:400,headers:S});
      const {data}=await v().from("tickets").select("id,body,status,reply,created")
        .eq("submitter_id",owner.id).order("created",{ascending:false}).order("id",{ascending:false})
        .range(page*12,page*12+12).throwOnError();
      return Response.json({rows:data.slice(0,12),more:data.length>12},{headers:S});
    }
    async function scSubmit(db,input){
      const user=await _();
      if(!user||input?.anonymous)return g("กรุณาเข้าสู่ระบบเพื่อส่งเรื่อง",401);
      const text=typeof input?.body==="string"?input.body.trim():"";
      if(text.length<5||text.length>3000)return g("ตรวจสอบความยาวของข้อความ",400);
      const {data}=await db.from("tickets").insert({digest:I(crypto.randomUUID()),status:Y[0],body:text,submitter_id:user.id})
        .select("id,body,status,reply,created").single().throwOnError();
      return Response.json({ticket:data},{status:201,headers:S});
    }
    let airCache,airPending;
    async function scIQAir(){
      const key=process.env.IQAIR_API_KEY;
      if(!key)return null;
      if(airCache&&Date.now()<airCache.until)return airCache.data;
      if(airPending)return airPending;
      airPending=(async()=>{
        let data=null;
        try{
          const url=new URL("https://api.airvisual.com/v2/nearest_city");
          url.search=new URLSearchParams({lat:"13.75566",lon:"100.68027",key});
          const res=await fetch(url,{signal:AbortSignal.timeout(3800),redirect:"error"});
          if(!res.ok)throw Error();
          const reading=(await res.json()).data;
          const pollution=reading?.current?.pollution, age=Date.now()-Date.parse(pollution?.ts);
          if(Number.isInteger(pollution?.aqius)&&pollution.aqius>=0&&age>=-300000&&age<10800000){
            data={index:pollution.aqius,city:String(reading.city||"").slice(0,90),time:pollution.ts};
          }
        }catch{}
        airCache={data,until:Date.now()+(data?900000:180000)};
        return data;
      })();
      try{return await airPending}finally{airPending=null}
    }
    async function W(){
      const [local,iq]=await Promise.all([scLocalWeather(),scIQAir()]);
      return {...local,pm:local.pm||iq?{...local.pm,iq}:null};
    }
  }
  const bodyOf=fn=>fn.toString().slice(fn.toString().indexOf("{")+1,-1);
  const guard=`if(n.startsWith("/api/")&&n!=="/api/cron/keep-alive"){
    const actor=await _();
    if(!actor){
      if(n==="/api/page"&&t.method==="GET"&&(t.headers.get("x-route")||"/")==="/")return scGuest();
      return Response.json({error:"กรุณาเข้าสู่ระบบ"},{status:401,headers:S});
    }
    if(n==="/api/my-tickets"&&t.method==="GET")return scMyTickets(t,actor);
  }`;
  const routes=Object.fromEntries(["app.js","app.css",data,scene].map(k=>["/"+k,folder+k]));
  edit("worker.mjs","worker.mjs",[
    ['grant select on public.content,public.years to anon,authenticated;','revoke select on public.content,public.years from anon; grant select on public.content,public.years to authenticated;'],
    ['async function _(){let t=Z.getStore()',bodyOf(serverExtensions)+'\nasync function scVerifiedUser(){let t=Z.getStore()'],
    ['async function W(){async function t(o)','async function scLocalWeather(){async function t(o)'],
    ['if(n==="/festival")return',guard+'if(n==="/festival")return'],
    ['if(i!=="/admin"&&!t.headers.has("authorization")','', 'let{ready:a,...s}=await pe('],
    ['if(e==="lookup"){let{data:o}', 'if(e==="lookup")return g("เปิดเรื่องของฉันเพื่อติดตามผล",410);if(e==="ticket")return await scSubmit(s,i);','if(e==="report")'],
    ['"id,body,status,reply,created,submitter_id"','"id,body,status,reply,created"'],
    ['{"\/app.js":"scntun-site/campus-79a902e0-v2/app.js"',JSON.stringify(routes),'[n]||i+n.slice(1)'],
    ['app.css?v=v1797750934830&amp;motion=campus-79a902e0-v2','app.css?v=student-48983b4c-v1'],
    ['app.js?v=v1797750934830&amp;motion=campus-79a902e0-v2','app.js?v=student-48983b4c-v1']
  ]);
  function scWelcome({rows}){
    const h=Qt.createElement, site=rows.find(r=>r.id==="site")?.data||{};
    const [pending,wait]=Qt.useState(false);
    const [dark,mode]=Qt.useState(()=>localStorage.mode==="dark");
    const next=sessionStorage.getItem("ntun-next");
    const loginError=new URLSearchParams(location.search).get("auth");
    Qt.useEffect(()=>{document.title="สภานักเรียน · SCNTUN"},[]);
    return h("div",{className:"page sc-welcome"+(dark?" dark":""),style:{"--brand":site.color||"var(--navy)"}},
      h("main",{id:"main",className:"sc-arrival"},
        h("div",{className:"sc-mast"},
          h(OO,{logo:site.logo}),h("strong",null,site.title||"สภานักเรียน"),
          h("span",null,"SCNTUN"),
          h("button",{type:"button","aria-label":"เปลี่ยนโหมดสี","aria-pressed":dark,onClick:()=>c2(!dark,"default",mode)},h(dark?js:qu,{size:20}))),
        h("div",{className:"sc-view"},
          h("figure",null,h("img",{src:site.image||"/school.png",alt:site.school||"โรงเรียน น.ต.อ.น.",fetchPriority:"high",onError:e=>{e.currentTarget.onerror=null;if(!e.currentTarget.src.endsWith("/school.png"))e.currentTarget.src="/school.png"}}),
          h("figcaption",null,site.school)),
          h("section",null,h("div",{className:"sc-imprint"},"น.ต.อ.น.  /  สภานักเรียน"),
            h("h1",null,"วันนี้",h("br"),"ที่น้อมเกล้า"),
            h("p",null,"ดูข่าวโรงเรียน หาห้องเรียน หรือส่งเรื่องถึงสภา ด้วยบัญชีเดียว"),
            h("button",{className:"sc-action",disabled:pending,onClick:async()=>{wait(true);try{await vr(false,false)}finally{wait(false)}}},
              h(_0),pending?"กำลังเปิด Google…":"เข้าสู่ระบบด้วย Google"),
            loginError&&h("p",{role:"alert"},loginError==="school"?"กรุณาใช้บัญชีโรงเรียนหรือบัญชีที่ได้รับสิทธิ์":"เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง"),
            h("small",null,next?"เข้าสู่ระบบเพื่อกลับไปหน้าที่เลือก":"นักเรียนใช้บัญชี @ntun.ac.th หรือบัญชีเจ้าหน้าที่ที่ได้รับสิทธิ์")))));
  }
  function CO(){
    const h=Qt.createElement;
    return h("section",{className:"sc-portal-links"},
      h("div",null,h("div",{className:"sc-imprint"},"SCNTUN  /  รับฟังนักเรียน"),h("h2",null,"ส่งเสียงถึงสภา")),
      h("div",null,...[["/feedback","แจ้งปัญหาหรือเสนอไอเดีย"],["/feedback#mine","เรื่องของฉันและคำตอบจากสภา"]].map(([href,title])=>
        h("a",{key:href,href},title,h(Ut,{size:19,"aria-hidden":true})))));
  }
  function UI(){
    const h=Qt.createElement, [mine,view]=Qt.useState(location.hash==="#mine");
    const [form,set]=Qt.useState({category:"",subject:"",detail:""});
    const [busy,lock]=Qt.useState(false), [error,fail]=Qt.useState(""), [receipt,confirm]=Qt.useState(null);
    const [page,step]=Qt.useState(0), [list,show]=Qt.useState(null), [nonce,retry]=Qt.useState(0);
    const heading=Qt.useRef(null), inflight=Qt.useRef(false);
    const types=["แจ้งซ่อมสถานที่","ร้องเรียนปัญหา","เสนอไอเดียใหม่","เรื่องอื่น ๆ"];
    const change=(to,success=null)=>{
      history.replaceState(history.state,"",to?"#mine":location.pathname);
      step(0);show(null);fail("");confirm(success);view(to);
      requestAnimationFrame(()=>heading.current?.focus());
    };
    Qt.useEffect(()=>{
      if(!mine)return;
      const ctrl=new AbortController();
      let live=true;
      const timer=setTimeout(()=>ctrl.abort(),15000);
      fail("");show(null);
      fetch("/api/my-tickets?page="+page,{cache:"no-store",signal:ctrl.signal})
        .then(async r=>{if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data.rows))throw Error();if(live)show(data)})
        .catch(()=>{if(live)fail("โหลดประวัติไม่ได้ ลองอีกครั้ง")}).finally(()=>clearTimeout(timer));
      return ()=>{live=false;clearTimeout(timer);ctrl.abort()};
    },[mine,page,nonce]);
    async function submit(ev){
      ev.preventDefault();
      if(inflight.current)return;
      const title=form.subject.trim(),detail=form.detail.trim();
      if(!title||detail.length<5){fail("ใส่ชื่อเรื่องและรายละเอียดอย่างน้อย 5 ตัวอักษร");return}
      fail("");inflight.current=true;lock(true);
      try{
        const r=await fetch("/api/manage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({op:"ticket",d:{body:"["+form.category+"] "+title+"\n"+detail}}),signal:AbortSignal.timeout(20000)});
        const json=await r.json();
        if(!r.ok||!json.ticket){fail(r.status===401?"กรุณาเข้าสู่ระบบอีกครั้ง":json.error||"ส่งเรื่องไม่ได้ โปรดลองอีกครั้ง");return}
        set({category:"",subject:"",detail:""});change(true,json.ticket);
      }catch{fail("ยังยืนยันการส่งไม่ได้ ตรวจในเรื่องของฉันก่อนส่งซ้ำ")}
      finally{inflight.current=false;lock(false)}
    }
    const props=key=>({required:true,disabled:busy,value:form[key],onChange:e=>{set({...form,[key]:e.target.value});fail("")}});
    const rows=list?.rows||[];
    const recent=page===0&&receipt&&!rows.some(row=>row.id===receipt.id)?[receipt,...rows]:rows;
    function entry(item){
      const match=/^\[([^\]]+)\]\s*/.exec(item.body), [title,...rest]=item.body.slice(match?.[0].length||0).split("\n");
      const date=new Date(item.created);
      return h("details",{key:item.id,open:item.id===receipt?.id||undefined},
        h("summary",null,
          h("div",null,h("small",null,(match?.[1]||"แจ้งเรื่อง")+" · ",h("time",{dateTime:item.created},date.toLocaleString("th-TH",{timeZone:"Asia/Bangkok",dateStyle:"medium",timeStyle:"short"}))),
            h("strong",null,title.length>86?title.slice(0,86)+"…":title)),
          h("span",null,item.status),h(Re,{size:18,"aria-hidden":true})),
        h("div",{className:"sc-response"},h("p",null,rest.length&&title.length<=86?rest.join("\n"):[title,...rest].join("\n")),
          h("h3",null,"คำตอบจากสภา"),h("p",null,item.reply?.trim()||"ยังไม่มีคำตอบ")));
    }
    const go=n=>{step(n);confirm(null);heading.current?.focus()};
    return h("section",{className:"sc-desk"},
      h("div",{className:"sc-imprint"},"SCNTUN  /  รับฟังนักเรียน"),
      h("h1",{ref:heading,tabIndex:-1},mine?"เรื่องของฉัน":"ส่งเรื่องถึงสภา"),
      h("div",{role:"group","aria-label":"เมนูรับฟังนักเรียน",className:"sc-subnav"},
        ...["แจ้งเรื่องใหม่","เรื่องของฉัน"].map((text,i)=>h("button",{key:text,type:"button",disabled:busy,"aria-pressed":mine===!!i,onClick:()=>{if(!!i!==mine)change(!!i)}},text))),
      error&&h("p",{role:"alert"},error),
      mine?h("div",{className:"sc-inbox"},
        receipt&&h("p",{role:"status"},"ส่งเรื่องเรียบร้อยแล้ว · สภาจะตอบกลับในหน้านี้"),
        h("div",{className:"sc-hint"},h("span",null,"เฉพาะเรื่องที่ส่งด้วยบัญชีนี้"),h("button",{disabled:!list&&!error,onClick:()=>retry(nonce+1)},"โหลดใหม่")),
        !list&&!error&&h("p",{role:"status"},"กำลังโหลดเรื่องของคุณ…"),
        list&&!recent.length&&h("p",null,"ยังไม่มีเรื่องในหน้านี้"),
        ...recent.map(entry),
        (page>0||list?.more)&&h("div",{className:"sc-hint"},h("button",{disabled:page===0,onClick:()=>go(page-1)},"ใหม่กว่า"),h("span",null,"หน้า ",page+1),h("button",{disabled:!list?.more,onClick:()=>go(page+1)},"เก่ากว่า"))):
      h("form",{onSubmit:submit},
        h("div",null,
          h("label",null,"ประเภทเรื่อง",h("select",props("category"),h("option",{value:"",disabled:true},"เลือกประเภทเรื่อง"),...types.map(x=>h("option",{key:x},x)))),
          h("label",null,"หัวข้อ",h("input",{...props("subject"),maxLength:110,placeholder:"เช่น ก๊อกน้ำหน้าอาคาร 3 รั่ว"})),
          h("label",null,"รายละเอียด",h("textarea",{...props("detail"),rows:6,minLength:5,maxLength:2750,placeholder:"เกิดอะไรขึ้น ที่ไหน และอยากให้สภาช่วยอย่างไร"})),
          h("div",{className:"sc-hint"},h("small",null,form.detail.length.toLocaleString("th-TH")+" / 2,750"),h("button",{type:"submit",disabled:busy,className:"sc-action"},busy?"กำลังส่ง…":"ส่งเรื่อง",h(Ut,{size:18,"aria-hidden":true})))),
        h("aside",null,h("h2",null,"หลังส่งเรื่อง"),h("p",null,"เปิด “เรื่องของฉัน” เพื่อดูสถานะและคำตอบได้ทุกครั้งที่เข้าสู่ระบบ"),
          h("p",null,"ระบบผูกเรื่องกับบัญชีผู้ส่ง ผู้รับผิดชอบและที่ปรึกษาอ่านเนื้อหาได้ โปรดเว้นชื่อ เบอร์โทร และข้อมูลส่วนตัวที่ไม่จำเป็น"))));
  }
  function scAir({pm}){
    const h=Qt.createElement, iq=pm?.iq;
    return h("section",{className:"sc-air"},h("div",{className:"sc-imprint"},"IQAir  /  คุณภาพอากาศ"),
      h("h2",null,iq?iq.city:"เขตสะพานสูง"),
      iq&&h("p",null,h("strong",null,iq.index)," US AQI · ",new Date(iq.time).toLocaleString("th-TH",{timeZone:"Asia/Bangkok",dateStyle:"short",timeStyle:"short"})),
      h("a",{href:"https://www.iqair.com/th/air-quality/thailand/bangkok/saphan-sung",target:"_blank",rel:"noreferrer"},"เปิด IQAir เขตสะพานสูง ↗"),
      h("p",null,iq?"ดัชนีของเมืองใกล้เคียง แยกจากความเข้มข้น PM2.5 ด้านล่าง":"ดูค่าล่าสุดที่ IQAir โดยตรง ค่าฝุ่นด้านล่างมาจากแหล่งข้อมูลอื่น"));
  }
  const thai=s=>s.replace(/[ก-๛]/g,ch=>"\\u"+ch.charCodeAt(0).toString(16).toUpperCase().padStart(4,"0"));
  const textChanges=[
    ["ผู้ส่งอ่านคำตอบด้วยรหัสติดตาม","ผู้ส่งอ่านคำตอบในเรื่องของฉัน"],
    ["ส่งคำถามหรือข้อเสนอแนะ และติดตามคำตอบได้ด้วยรหัสที่ได้รับ","ส่งเรื่องและดูคำตอบจากสภาได้ในเรื่องของฉัน"],
    ["อ่านข่าว คำนวณเกรด อ่านชีท และทำแบบทดสอบได้โดยไม่ต้องสมัครบัญชี","เข้าสู่ระบบเพื่อใช้บริการนักเรียน"],
    ["โหมดไม่ระบุตัวตนไม่บันทึกรหัสบัญชีในเรื่อง","ระบบผูกเรื่องกับบัญชีผู้ส่งเพื่อติดตามผล"],
    ["ผู้ถือรหัสติดตามเห็นสถานะและคำตอบ จึงควรเก็บไว้เป็นความลับ","ดูสถานะและคำตอบในเรื่องของฉัน"],
    ["เลือกเสนอแนะ ระบุประเภทและรายละเอียด เลือกไม่ระบุตัวตนหากต้องการ บันทึกรหัสที่ได้ไว้ทันที ใช้รหัสในช่องติดตามเรื่องเพื่อดูสถานะและคำตอบ","เลือกแจ้งเรื่องใหม่ ใส่หัวข้อและรายละเอียด แล้วเปิดเรื่องของฉันเพื่อดูคำตอบ"]
  ];
  edit("app.js","app.js",[
    [sourceData,data],[source3D,scene],
    ['function UI({role:e})',UI.toString()+'\n','function dc({src:'],
    ['function CO({line:e})',CO.toString()+'\n','function IO({src:'],
    ['function E0({rows:e',scAir.toString()+'\n'+scWelcome.toString()+'\nfunction E0({rows:e'],
    ['(0,b2.jsx)(E0,{...e},v2)','(0,b2.jsx)(e.role==="guest"?scWelcome:E0,{...e},v2)'],
    ['["/feedback","'+thai("ส่งเรื่องและติดตามผล")+'"','["/feedback#mine","เรื่องของฉัน","ติดตามคำตอบ สถานะ"],["/feedback","แจ้งปัญหา"'],
    ['N?.id==="pm25"&&(0,A.jsxs)("div",{className:"gridcards",children:[(0,A.jsx)(FI,{weather:r.weather,pm:s}),(0,A.jsx)(DO,{pm:s,full:!0})]})',
      'N?.id==="pm25"&&A.jsxs("div",{className:"sc-weather",children:[A.jsx(scAir,{pm:s}),A.jsx(FI,{weather:r.weather,pm:s}),A.jsx(DO,{pm:s?.time?s:null,full:true})]})'],
    ['feedback:"'+thai("เสนอแนะ")+'"','feedback:"แจ้งเรื่อง"'],
    ['F==="pm25"&&(r.weather?.temp!=null||s?.value!=null)','F==="pm25"&&(r.weather?.temp!=null||s?.value!=null||s?.iq)'],
    ['s?.value!=null?"PM2.5 ', 's?.iq?"IQAir "+s.iq.index+" US AQI":s?.value!=null?"PM2.5 '],
    ['t===3&&a===3?c.name:', 't===3&&a===3?(c.id==="33-p2"?"ทางเชื่อม":c.id==="33-p5"?"ประตู":c.name):'],
    ['className:"sc-plan-note",children:"ผังจำลอง · ตำแหน่งโดยประมาณ"', 'className:"sc-plan-note",children:"โถง"'],
    ['credentials:e.d?.anonymous||e.op==="lookup"?"omit":"same-origin"','credentials:"same-origin"'],
    ['fetch("/api/discover",{credentials:"omit",','fetch("/api/discover",{'],
    ['await y2("/api/conditions"','await fetch("/api/conditions"'],
    ['["/api/manage","/api/upload/presign","/api/practice","/api/page","/api/staff","/api/student"].includes(e)',
      '["/api/manage","/api/upload/presign","/api/practice","/api/page","/api/staff","/api/student","/api/conditions","/api/discover","/api/board","/api/my-tickets"].includes(e.split("?")[0])'],
    ['if(!n.ok)throw new Error;let l=await n.json();if(lh!==r||t!==Ol())return;',
      'if(lh!==r||t!==Ol())return;if(n.status===401&&t!=="/"){sessionStorage.setItem("ntun-next",t+location.hash);location.replace("/");return}if(!n.ok)throw new Error;let l=await n.json();if(lh!==r||t!==Ol())return;if(l.role==="guest"&&t!=="/"){location.replace("/");return}'],
    ['if(!e&&Rl&&(!a||Rl.role==="guest"&&!Rl.extra.error)', 'if(!e&&Rl&&Rl.role!=="guest"&&!a'],
    ['location.replace(n||l.headers.get("X-Portal-Access")==="staff"?"/admin":"/policies/community");return',
     'const next=sessionStorage.getItem("ntun-next");sessionStorage.removeItem("ntun-next");const staff=l.headers.get("X-Portal-Access")==="staff";location.replace(next&&ey.includes(next.split("#")[0])&&(staff||next.split("#")[0]!=="/admin")?next:staff?"/admin":"/");return'],
    ['await a.auth.signOut({scope:"local"}),location.reload()', 'await a.auth.signOut({scope:"local"}),sessionStorage.removeItem("ntun-next"),location.replace("/")'],
    ['history.scrollRestoration="manual";let e=setTimeout(', 'O0.onAuthStateChange((ev,session)=>{if(ev==="SIGNED_OUT"&&br?.role&&br.role!=="guest"){MO.render(null);location.replace("/")}if(ev==="SIGNED_IN"&&br?.role==="guest"&&session)location.reload()});window.addEventListener("pageshow",ev=>{if(ev.persisted)location.reload()});history.scrollRestoration="manual";let e=setTimeout('],
    ['className:"hero-kicker",children:"Student Council ', 'className:"hero-kicker",children:"SCNTUN  /  น.ต.อ.น.', '"}'],
    ...textChanges.map(([a,b])=>[thai(a),b])
  ]);
  output["app.css"]=files["app.css"]+"\n"+css;
  return output;
}
