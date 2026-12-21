// Use the browser's scroll timeline so motion never grabs pointer or wheel events.
export function createSea(React){
  return function Water({mode}){
    return React.createElement("div",{className:"tide-water "+mode,"aria-hidden":true},
      React.createElement("div",{className:"swell"}),React.createElement("i"),React.createElement("i"));
  };
}

export function createCover({React, Sky, Mark, Seals, Arrow, Google, signIn, date, season}) {
  const h=React.createElement;
  function SignIn(){
    const [pending,wait]=React.useState(false);
    const auth=new URLSearchParams(location.search).get("auth");
    const back=sessionStorage.getItem("ntun-next");
    return h("div",{className:"tide-login"},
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
    const links=[
      ["ข่าวกิจกรรม","#hub"],["ปฏิทิน","/calendar"],["บริการนักเรียน","/policies"],
      ["แจ้งปัญหา","/feedback"],["เรื่องของฉัน","/feedback#mine"],[line?"LINE สภา":"คอมมูนิตี้",line||"/policies/community"]
    ];
    const shortcut=([name,href],index)=>h("a",{key:href,href,
      ...(index===0?{onClick:explore}:{}),...(line&&href===line?{target:"_blank",rel:"noopener noreferrer"}:{})},
      h("span",{"aria-hidden":true},"0"+(index+1)),h("b",null,name),index>2&&h(Arrow,{size:16}));
    return h("div",{className:"tide-paths",role:"navigation","aria-label":"ทางลัดนักเรียน"},
      h("div",{className:"shoal"},links.slice(0,3).map(shortcut)),
      h("div",{className:"voice"},h("p",{lang:"en"},"YOUR VOICE."),h("h2",null,"พื้นที่ของนักเรียน")),
      h("div",{className:"islets"},links.slice(3).map((x,i)=>shortcut(x,i+3))));
  }
  function Cover({site,line,guest=false}){
    const slogan=(site.headline?.trim()||"Your Voice. Our School.").replace(/\s+/g," ");
    return h("section",{className:guest?"dive gate":"dive member","aria-labelledby":"tide-title"},
      h(Sky,{mode:guest?"guest":"member"}),
      guest&&h("div",{className:"tide-mast"},h(Mark,{logo:site.logo}),h("b",null,"SCNTUN"),h(Seals,{site})),
      h("div",{className:"dive-copy"},
        h("div",{className:"tide-mark"},
          h("p",null,"น.ต.อ.น."),
          h("h1",{id:"tide-title",lang:"en"},"NTUN",h("span",null,"Student Council."))),
        h("div",{className:"tide-caption"},
          h("p",null,slogan),h("div",null,site.school||"โรงเรียนนวมินทราชินูทิศ เตรียมอุดมศึกษาน้อมเกล้า"),
          !guest&&h("button",{type:"button",className:"dive-down","aria-label":"ไปที่ทางลัดนักเรียน",onClick:e=>{
            const first=e.currentTarget.closest("section").querySelector(".shoal a");
            first.focus({preventScroll:true});
            first.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"center"});
          }},h(Arrow,{size:20})))),
      guest?h(SignIn):h(Links,{line}));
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
