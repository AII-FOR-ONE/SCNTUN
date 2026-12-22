export function createCover({React, Sky, Mark, Seals, Arrow, Sun, Moon, changeMode, Google, signIn, date, season}) {
  const h=React.createElement;
  function SignIn(){
    const [pending,wait]=React.useState(false);
    const auth=new URLSearchParams(location.search).get("auth");
    const back=sessionStorage.getItem("ntun-next");
    return h("div",{className:"sky-login"},
      h("button",{type:"button",disabled:pending,onClick:async()=>{
        if(pending)return;
        wait(true);try{await signIn()}finally{wait(false)}
      }},h(Google),pending?"กำลังเปิด Google…":"เข้าสู่ระบบด้วย Google",h(Arrow,{size:19})),
      auth?h("p",{role:"alert"},auth==="school"?"กรุณาใช้บัญชีโรงเรียนหรือบัญชีที่ได้รับสิทธิ์":"เข้าสู่ระบบไม่สำเร็จ ลองอีกครั้ง"):
        h("small",null,back?"เข้าสู่ระบบเพื่อกลับไปหน้าที่เลือก":"ใช้บัญชี @ntun.ac.th หรือบัญชีที่ได้รับสิทธิ์"));
  }
  function Links({line}){
    function explore(event){
      if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
      const hub=document.getElementById("hub");
      if(!hub)return;
      event.preventDefault();
      history.replaceState(history.state,"","#hub");
      hub.focus({preventScroll:true});
      hub.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
    }
    const groups=[
      ["สำรวจโรงเรียน",[
        ["ข่าวและกิจกรรม","#hub"],["ปฏิทิน","/calendar"],["บริการนักเรียน","/policies"]
      ]],
      ["ติดต่อสภา",[
        ["แจ้งปัญหา","/feedback"],["เรื่องของฉัน","/feedback#mine"],[line?"LINE สภา":"คอมมูนิตี้",line||"/policies/community"]
      ]]
    ];
    return h("div",{className:"sky-links",role:"navigation","aria-label":"ทางลัดนักเรียน"},
      groups.map(([title,links])=>h("section",{key:title},h("h2",null,title),
        links.map(([name,href])=>h("a",{key:href,href,
          ...(href==="#hub"?{onClick:explore}:{}),...(line&&href===line?{target:"_blank",rel:"noopener noreferrer"}:{})},
          name,h(Arrow,{size:16,"aria-hidden":true}))))));
  }
  function Signature(){
    return h("div",{className:"sky-mark",lang:"en"},
      h("h1",{id:"sky-title"},"NTUN"),
      h("svg",{viewBox:"0 0 340 118",fill:"none","aria-hidden":true},
        h("path",{d:"M 82 89 C -31 126 -4 79 51 55 M 216 20 C 349 -19 365 26 281 58",stroke:"currentColor",strokeWidth:1.1}),
        h("path",{d:"M300 2 Q301 14 313 15 Q301 16 300 29 Q299 16 287 15 Q299 14 300 2",fill:"currentColor"})),
      h("p",null,"Student Council"));
  }
  function Cover({site,line,guest=false,toggle,dark}){
    const slogan=(site.headline?.trim()||"Your Voice. Our School.").replace(/\s+/g," ");
    return h(React.Fragment,null,
      h("section",{className:guest?"sky-cover gate":"sky-cover member","aria-labelledby":"sky-title"},
        h(Sky,{mode:guest?"guest":"member"}),
        guest&&h("div",{className:"sky-mast"},h(Mark,{logo:site.logo}),h("b",null,"SCNTUN"),h(Seals,{site}),
          h("button",{type:"button",className:"mode","aria-label":"โหมดมืด","aria-pressed":dark,onClick:toggle},h(dark?Sun:Moon,{size:20}))),
        h(Signature),
        h("div",{className:"sky-caption"},
          h("p",null,slogan),h("div",null,site.school||"โรงเรียนนวมินทราชินูทิศ เตรียมอุดมศึกษาน้อมเกล้า")),
        guest&&h(SignIn)),
      !guest&&h(Links,{line}));
  }
  function Welcome({rows}){
    const site=rows.find(row=>row.id==="site")?.data||{};
    const theme=season(date(),site);
    const [dark,setDark]=React.useState(()=>localStorage.mode!=="light");
    React.useEffect(()=>{document.title=site.webTitle||"สภานักเรียน · SCNTUN"},[site.webTitle]);
    return h("div",{className:"page home orbit-guest "+theme+(dark?" dark":""),style:{"--brand":site.color||"var(--navy)"}},
      h("main",{id:"main"},h(Cover,{site,guest:true,dark,toggle:()=>changeMode(!dark,theme,setDark)})));
  }
  return {Cover,Welcome};
}
