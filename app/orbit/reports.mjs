export function createReports(React,Arrow,Chevron,School,Icon){
  return function Reports({name}){
    const h=React.createElement, [mine,view]=React.useState(location.hash==="#mine");
    const empty={category:"",subject:"",detail:"",place:"",when:""};
    const [form,set]=React.useState(empty);
    const [review,preview]=React.useState(false);
    const [busy,lock]=React.useState(false), [error,fail]=React.useState(""), [receipt,confirm]=React.useState(null);
    const [page,step]=React.useState(0), [list,show]=React.useState(null), [nonce,retry]=React.useState(0);
    const heading=React.useRef(null), inflight=React.useRef(false);
    const types = {
      "อุปกรณ์ชำรุด":"เช่น พัดลมในห้องเรียนเปิดไม่ติด",
      "สถานที่และความสะอาด":"เช่น มีน้ำขังบนทางเดิน",
      "พฤติกรรมและการกลั่นแกล้ง":"เช่น ถูกล้อเลียนซ้ำ ๆ ระหว่างพัก",
      "ความปลอดภัย":"เช่น มีสายไฟชำรุดใกล้สนาม",
      "อาหารและโรงอาหาร":"เช่น จุดล้างมือไม่มีน้ำ",
      "การเรียนและบริการโรงเรียน":"เช่น เข้าใช้ห้องสมุดไม่ได้",
      "เสนอไอเดีย":"เช่น เพิ่มมุมอ่านหนังสือ",
      "เรื่องอื่น ๆ":"สรุปสิ่งที่ต้องการแจ้ง"
    };
    const personal = form.category==="พฤติกรรมและการกลั่นแกล้ง";
    const idea = form.category==="เสนอไอเดีย";
    const message = ["["+form.category+"] "+form.subject.trim(),
      !idea && form.place.trim() && "สถานที่ · "+form.place.trim(),
      !idea && form.when.trim() && "ช่วงเวลา · "+form.when.trim(),form.detail.trim()].filter(Boolean).join("\n");
    const change=(to,success=null)=>{
      if(!to)preview(false);
      history.replaceState(history.state,"",to?"#mine":location.pathname);
      step(0);show(null);fail("");confirm(success);view(to);
      requestAnimationFrame(()=>heading.current?.focus());
    };
    React.useEffect(()=>{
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
      if(!types[form.category]||!title||detail.length<5){fail("ใส่ชื่อเรื่องและรายละเอียดอย่างน้อย 5 ตัวอักษร");return}
      if(!review){preview(true);fail("");requestAnimationFrame(()=>heading.current?.focus());return}
      fail("");inflight.current=true;lock(true);
      try{
        const r=await fetch("/api/manage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({op:"ticket",d:{body:message}}),signal:AbortSignal.timeout(20000)});
        const json=await r.json();
        if(!r.ok||!json.ticket){fail(r.status===401?"กรุณาเข้าสู่ระบบอีกครั้ง":json.error||"ส่งเรื่องไม่ได้ โปรดลองอีกครั้ง");return}
        set(empty);preview(false);change(true,json.ticket);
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
          h("span",null,item.status),h(Chevron,{size:18,"aria-hidden":true})),
        h("div",{className:"sc-response"},h("p",null,rest.length&&title.length<=86?rest.join("\n"):[title,...rest].join("\n")),
          h("h3",null,"คำตอบจากสภา"),h("p",null,item.reply?.trim()||"ยังไม่มีคำตอบ")));
    }
    const go=n=>{step(n);confirm(null);heading.current?.focus()};
    return h("section",{className:"sc-desk"},
      h("div",{className:"page-title school-title report-head"},
        h(School),
        h("a",{href:"/policies",className:"eyebrow"},"บริการนักเรียน / "+name),
        h("h1",{ref:heading,tabIndex:-1},mine?"เรื่องของฉัน":review?"ตรวจสอบเรื่อง":"แจ้งปัญหา"),
        h("p",null,mine?"ติดตามสถานะและอ่านคำตอบจากสภานักเรียน":review?"ตรวจข้อมูลให้ครบก่อนส่งถึงสภานักเรียน":"แจ้งปัญหาที่พบในโรงเรียน หรือเสนอไอเดียให้สภานักเรียน")),
      h("div",{role:"group","aria-label":"เมนูรับฟังนักเรียน",className:"sc-subnav"},
        ...["แจ้งเรื่องใหม่","เรื่องของฉัน"].map((text,i)=>h("button",{key:text,type:"button",disabled:busy,"aria-pressed":mine===!!i,onClick:()=>{if(!!i!==mine)change(!!i)}},h(Icon,{name:i?"inbox":"write"}),text))),
      error&&h("p",{role:"alert"},error),
      mine?h("div",{className:"sc-inbox"},
        receipt&&h("p",{role:"status"},"ส่งเรื่องเรียบร้อยแล้ว · สภาจะตอบกลับในหน้านี้"),
        h("div",{className:"sc-hint"},h("span",null,"เฉพาะเรื่องที่ส่งด้วยบัญชีนี้"),h("button",{disabled:!list&&!error,onClick:()=>retry(nonce+1)},"โหลดใหม่")),
        !list&&!error&&h("p",{role:"status"},"กำลังโหลดเรื่องของคุณ…"),
        list&&!recent.length&&h("div",{className:"report-empty"},h(Icon,{name:"inbox"}),h("h2",null,page?"ไม่มีเรื่องเพิ่มเติม":"ยังไม่มีเรื่องที่ส่ง"),h("button",{type:"button",onClick:()=>change(false)},"แจ้งเรื่องใหม่")),
        ...recent.map(entry),
        (page>0||list?.more)&&h("div",{className:"sc-hint"},h("button",{disabled:page===0,onClick:()=>go(page-1)},"ใหม่กว่า"),h("span",null,"หน้า ",page+1),h("button",{disabled:!list?.more,onClick:()=>go(page+1)},"เก่ากว่า"))):
      h("form",{onSubmit:submit},
        review?h("section",{className:"review-report"},h("h2",null,"ตรวจสอบก่อนส่ง"),
          h("p",null,message),h("small",null,"เรื่องนี้ผูกกับบัญชีของคุณ ประธานสภา ครูที่ปรึกษา และผู้ดูแลสูงสุดอ่านได้"),h("div",{className:"sc-hint"},
          h("button",{type:"button",disabled:busy,onClick:()=>{preview(false);fail("");requestAnimationFrame(()=>heading.current?.focus())}},"กลับไปแก้ไข"),
          h("button",{type:"submit",disabled:busy,className:"sc-action"},busy?"กำลังส่ง…":"ยืนยันส่งเรื่อง",h(Arrow,{size:18})))) :
        h("div",{className:"report-fields"},
          h("label",null,"ประเภทเรื่อง",h("select",props("category"),h("option",{value:"",disabled:true},"เลือกประเภทเรื่อง"),...Object.keys(types).map(x=>h("option",{key:x},x)))),
          (personal||form.category==="ความปลอดภัย")&&h("p",{className:"incident-note"},"หากยังมีอันตราย ให้แจ้งครูที่ไว้ใจได้ทันที เน้นสิ่งที่เกิดขึ้น งดชื่อและข้อมูลส่วนตัวที่ไม่จำเป็น"),
          h("label",null,"หัวข้อ",h("input",{...props("subject"),maxLength:110,placeholder:types[form.category]||"สรุปเรื่องที่ต้องการแจ้ง"})),
          !idea&&h("div",{className:"incident-where"},
            h("label",null,"สถานที่ ",h("span",null,"(ถ้าทราบ)"),h("input",{...props("place"),required:false,maxLength:100,placeholder:"อาคาร ชั้น หรือจุดที่พบ"})),
            h("label",null,"วันและเวลา ",h("span",null,"(ถ้าทราบ)"),h("input",{...props("when"),required:false,maxLength:65,placeholder:"เช่น เมื่อวาน ช่วงพักเที่ยง"}))),
          h("label",null,idea?"อยากเปลี่ยนอะไร และใครจะได้ประโยชน์":"รายละเอียด",h("textarea",{...props("detail"),rows:5,minLength:5,maxLength:2500,placeholder:idea?"เล่าวิธีทำและสิ่งที่อยากให้สภาช่วย":personal?"อธิบายเหตุการณ์และความช่วยเหลือที่ต้องการ โดยไม่ต้องระบุชื่อ":"เกิดอะไรขึ้น ส่งผลอย่างไร และอยากให้ช่วยอะไร"})),
          h("div",{className:"sc-hint"},h("small",null,form.detail.length.toLocaleString("th-TH")+" / 2,500"),h("button",{type:"submit",disabled:busy,className:"sc-action"},"ตรวจสอบเรื่อง",h(Arrow,{size:18,"aria-hidden":true})))),
        h("aside",{"aria-label":"ข้อมูลก่อนส่งเรื่อง"},
          !idea&&h("div",{className:"report-safety"},
            h("h2",null,h(Icon,{name:"alert"}),"หากมีอันตรายทันที"),
            h("p",null,"ไปยังจุดปลอดภัยและแจ้งครูที่ไว้ใจได้ทันที สภาไม่ได้เฝ้าดูกล่องรับเรื่องตลอดเวลา")),
          h("div",null,
            h("h2",null,h(Icon,{name:"lock"}),"ใครอ่านเรื่องนี้ได้บ้าง"),
            h("p",null,"เรื่องจะผูกกับบัญชีของคุณ ประธานสภา ครูที่ปรึกษา และผู้ดูแลสูงสุดอ่านได้"),
            h("p",null,"กรุณาเว้นชื่อ เบอร์โทร และข้อมูลส่วนตัวที่ไม่จำเป็น")),
          h("div",null,
            h("h2",null,h(Icon,{name:"inbox"}),"หลังส่งเรื่อง"),
            h("p",null,"ดูสถานะและอ่านคำตอบได้ใน ",h("button",{type:"button",disabled:busy,onClick:()=>change(true)},"เรื่องของฉัน"))))));
  }
}
