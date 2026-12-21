export function createCover({React, Sky, Mark, Seals, Arrow, Film, Google, signIn, date, season}) {
  const h=React.createElement;
  function SignIn(){
    const [pending,wait]=React.useState(false);
    const auth=new URLSearchParams(location.search).get("auth");
    const back=sessionStorage.getItem("ntun-next");
    return h("div",{className:"orbit-login"},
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
    return h("div",{className:"hero-buttons",role:"navigation","aria-label":"ทางลัดนักเรียน"},
      h("a",{className:"pill primary",href:"#hub",onClick:explore},"สำรวจกิจกรรม",h(Arrow,{size:17})),
      h("a",{className:"pill",href:"/calendar"},"ปฏิทินกิจกรรม"),
      h("a",{className:"pill",href:"/policies"},"บริการนักเรียน",h(Arrow,{size:17})),
      h("a",{className:"pill",href:"/feedback"},"แจ้งปัญหา"),
      h("a",{className:"pill",href:"/feedback#mine"},"เรื่องของฉัน"),
      h("a",{className:"pill",...(line?{href:line,target:"_blank",rel:"noopener noreferrer"}:{href:"/policies/community"})},line?"LINE สภา":"คอมมูนิตี้"));
  }
  function Cover({site,line,guest=false,theme}){
    const img=site.image||"/school.png";
    return h("section",{className:guest?"orbit-gate":"hero orbit-member","aria-labelledby":"orbit-title"},
      !guest&&h("img",{className:"campus-photo",fetchPriority:"high",src:img,alt:""}),
      !guest&&site.video&&h(Film,{src:site.video,poster:img,key:site.video}),
      h(Sky,{mode:guest?"guest":"member",theme:theme||season(date(),site)}),
      guest&&h("div",{className:"orbit-mast"},h(Mark,{logo:site.logo}),h("b",null,"SCNTUN"),h(Seals,{site})),
      h("div",{className:guest?"orbit-intro":"hero-copy"},
        !guest&&h(Seals,{site}),
        h("div",{className:"hero-kicker"},guest?"สภานักเรียน  /  น.ต.อ.น.":"SCNTUN  /  น.ต.อ.น."),
        h("h1",{id:"orbit-title"},site.headline?.trim()||"Your Voice.\nOur School."),
        h("p",null,guest?site.school:h(React.Fragment,null,site.hero||site.title," ",site.school,h("br"),site.body)),!guest&&h(Links,{line})),
      guest?h(SignIn):null);
  }
  function Welcome({rows}){
    const site=rows.find(row=>row.id==="site")?.data||{};
    const theme=season(date(),site);
    React.useEffect(()=>{document.title=site.webTitle||"สภานักเรียน · SCNTUN"},[site.webTitle]);
    return h("div",{className:"page home orbit-guest "+theme,style:{"--brand":site.color||"var(--navy)"}},
      h("main",{id:"main"},h(Cover,{site,theme,guest:true})));
  }
  return {Cover,Welcome};
}
