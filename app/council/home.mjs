export function createCover({ React, Mark, Google, Arrow, Chat, Film, Calendar, Mode, signIn, date, format }) {
  const h=React.createElement;
  const arrow=()=>h(Arrow,{size:17,"aria-hidden":true});
  const jump=id=>event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const section=document.getElementById(id);
    if(!section)return;
    event.preventDefault();
    history.replaceState(history.state,"","#"+id);
    section.focus({preventScroll:true});
    section.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"});
  };
  function Cover({site,line,guest=false,request}){
    const image=site.image||"/campus-wide.jpg";
    const title=site.headline?.trim()||"Your Voice.\nOur School.";
    const calendar=guest?"#academic":"/calendar";
    return h("section",{className:"hero", "aria-labelledby":"council-title"},
      h("img",{className:"campus-photo",alt:"",src:image,fetchPriority:"high",
        onError:e=>{const el=e.currentTarget;if(el.getAttribute("src")!=="/campus-wide.jpg")el.src="/campus-wide.jpg"}}),
      site.video&&h(Film,{src:site.video,poster:image}),
      h("div",{className:"hero-copy"},
        h("div",{className:"hero-kicker"},site.title+" · "+site.name),
        h("h1",{id:"council-title"},title),
        h("p",null,site.hero||"คณะกรรมการสภานักเรียน",h("br"),site.school||"โรงเรียนนวมินทราชินูทิศ เตรียมอุดมศึกษาน้อมเกล้า"),
        h("div",{className:"hero-buttons",role:"navigation","aria-label":"ทางลัดหน้าแรก"},
          h("a",{className:"pill primary",href:"#upcoming",onClick:jump("upcoming")},"สำรวจกิจกรรม",arrow()),
          h("a",{className:"pill",href:calendar,onClick:guest?jump("academic"):undefined},"ปฏิทินกิจกรรมทั้งหมด"),
          guest?h("button",{className:"pill",onClick:()=>request("/policies","บริการนักเรียน")},"บริการนักเรียน",arrow()):
            h("a",{className:"pill",href:"/policies"},"บริการนักเรียน",arrow()),
          line?h("a",{className:"pill green",href:line,target:"_blank",rel:"noopener noreferrer"},h(Chat,{size:17}),"เพิ่มเพื่อนใน LINE"):
            h("a",{className:"pill",href:guest?"#reach":"/feedback",onClick:guest?jump("reach"):undefined},h(Chat,{size:17}),"ติดต่อสภานักเรียน"))));
  }
  function Login({next}){
    const [busy,set]=React.useState(false);
    async function open(){
      if(busy)return;
      if(next)sessionStorage.setItem("ntun-next",next);
      set(true);
      try{await signIn()}finally{set(false)}
    }
    return h("button",{className:"council-login",disabled:busy,onClick:open},h(Google),busy?"กำลังเปิด Google…":h("span",null,"เข้าสู่ระบบ",h("span",{className:"login-detail"},"ด้วย Google")));
  }
  function Section({id,label,title,children}){
    return h("section",{id,tabIndex:-1,"aria-labelledby":id+"-title"},
      h("div",{className:"section-title"},h("small",null,label),h("h2",{id:id+"-title"},title)),children);
  }
  function Welcome({rows}){
    const site=rows[0].data;
    const line=rows.find(r=>r.kind==="social")?.data.url;
    const news=rows.filter(r=>r.kind==="news");
    const events=rows.filter(r=>r.kind==="event");
    const upcoming=events.filter(r=>r.data.end>=date()).slice(0,4);
    const [dark,setDark]=React.useState(()=>{try{return localStorage.mode==="dark"}catch{return false}});
    const [scrolled,scroll]=React.useState(false);
    const [target,select]=React.useState(null);
    const dialog=React.useRef(null);
    const request=(path,label)=>select({path,label});
    const auth=new URLSearchParams(location.search).get("auth");
    React.useEffect(()=>{
      document.title=site.webTitle||"สภานักเรียน · SCNTUN";
      const sync=()=>scroll(window.scrollY>32);
      sync();
      window.addEventListener("scroll",sync,{passive:true});
      if(["#academic","#upcoming","#reach"].includes(location.hash))document.getElementById(location.hash.slice(1))?.scrollIntoView();
      return ()=>window.removeEventListener("scroll",sync);
    },[site.webTitle]);
    React.useEffect(()=>{if(target)dialog.current.showModal()},[target]);
    function listing(items,empty,path,label){
      return items.length?h("div",{className:"council-list"},items.map(({id,data})=>h("button",{key:id,onClick:()=>request(path,label)},
        h("time",{dateTime:data.date},format(data.date)),h("span",null,data.title),arrow()))):h("p",{className:"council-empty"},empty);
    }
    return h("div",{className:"page home orbit-guest council-public"+(dark?" dark":""),"data-motion":"home",style:{"--brand":site.color||"var(--navy)"}},
      h("header",{className:scrolled?"scrolled":""},h("div",{className:"nav"},
        h("a",{className:"brand",href:"#main",onClick:jump("main")},h(Mark,{logo:site.logo}),h("b",null,site.name||"SCNTUN")),
        h("div",{className:"nav-end"},Mode&&h(Mode,{dark,setDark,theme:site.theme}),h(Login)))),
      h("main",{id:"main",tabIndex:-1},
        auth&&h("p",{className:"auth-error",role:"alert"},auth==="school"?"กรุณาใช้บัญชีโรงเรียนหรือบัญชีที่ได้รับสิทธิ์":"เข้าสู่ระบบไม่สำเร็จ ลองอีกครั้ง"),
        h(Cover,{site,line,guest:true,request}),
        h("div",{id:"hub",tabIndex:-1},
          h(Section,{id:"latest",label:"Latest",title:"ข่าวประชาสัมพันธ์"},
            listing(news,"ยังไม่มีประกาศจากสภานักเรียน","/announcements","อ่านข่าวทั้งหมด")),
          h(Section,{id:"upcoming",label:"Upcoming",title:"กิจกรรมที่กำลังจะมาถึง"},
            listing(upcoming,"ยังไม่มีกิจกรรมที่กำหนดวันไว้","/calendar","ดูกิจกรรมในปฏิทิน")),
          h(Section,{id:"academic",label:"Academic Calendar",title:"ปฏิทินการศึกษา"},h(Calendar,{compact:true,rows:events})),
          h(Section,{id:"reach",label:"Feedback",title:"แจ้งปัญหาและข้อเสนอแนะ"},
            h("p",null,"เข้าสู่ระบบเพื่อส่งเรื่องถึงสภานักเรียนและติดตามคำตอบของคุณ"),
            h("div",{className:"council-contact"},h("button",{className:"btn",onClick:()=>request("/feedback","แจ้งปัญหา")},"ส่งเรื่องถึงสภา",arrow()),
              h("button",{onClick:()=>request("/feedback#mine","เรื่องของฉัน")},"เรื่องของฉัน",arrow()),
              line&&h("a",{href:line,target:"_blank",rel:"noopener noreferrer"},"ติดต่อทาง LINE",arrow()))))),
      h("footer",null,h("div",{className:"wrap council-bottom"},
        h("div",null,h("strong",null,"สภานักเรียน · SCNTUN"),h("p",null,site.school)),
        h("a",{href:"https://www.ntun.ac.th/",target:"_blank",rel:"noopener noreferrer"},"เว็บไซต์โรงเรียน",arrow()),
        h("a",{href:"#main",onClick:jump("main")},"กลับด้านบน"))),
      h("dialog",{ref:dialog,className:"council-dialog","aria-labelledby":"login-title",onClose:()=>select(null)},
        h("h2",{id:"login-title"},target?.label),h("p",null,"เข้าสู่ระบบด้วยบัญชี @ntun.ac.th หรือบัญชีที่ได้รับสิทธิ์เพื่อใช้งาน"),
        h(Login,{next:target?.path}),h("button",{onClick:()=>dialog.current.close()},"กลับหน้าแรก")));
  }
  return {Cover,Welcome};
}
