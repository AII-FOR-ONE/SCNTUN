export function createSpace(React, paint) {
  const h=React.createElement;
  const colors={default:262,plain:262,christmas:274,science:230,children:193,songkran:200,
    newyear:40,lunar:14,valentine:328,motherday:215,halloween:29,loykrathong:184,mourning:222};
  // Static vector artwork only. No CMS strings are interpreted as markup.
  const rocket=`<svg viewBox="0 0 90 162" fill="none">
    <defs><linearGradient id="orb-metal"><stop stop-color="#626181"/><stop offset=".45" stop-color="#fafbff"/><stop offset=".7" stop-color="#bebcdd"/><stop offset="1" stop-color="#373957"/></linearGradient></defs>
    <path d="M36 108L45 160 54 108" fill="#8d82ff" opacity=".66"/><path d="M38 103L45 144 52 103" fill="#f0faff"/>
    <path d="M34 67L19 90V112L36 102M56 67L71 90V112L54 102" fill="url(#orb-metal)"/>
    <path d="M32 103V41Q32 19 45 3Q58 19 58 41V103Z" fill="url(#orb-metal)"/>
    <path d="M44 5Q32 21 32 43V103H39L38 45Q37 25 44 5" fill="#161d37"/>
    <path d="M35 22L27 36V55L34 49M55 22L63 36V55L56 49" fill="url(#orb-metal)"/>
    <path stroke="#393c60" stroke-width="2" d="M39 29H52M40 34H53M40 39H53M34 96H57"/>
    <path d="M36 104H54L56 110H34Z" fill="#60688b"/><path d="M36 110H54" stroke="white" stroke-width="3"/>
    <text fill="#161d37" x="49" y="55" font-size="7" font-weight="bold" transform="rotate(90 49 55)">SCNTUN</text>
  </svg>`;
  const alien=`<svg viewBox="0 0 112 114">
    <path fill="#aaa5eb" d="M32 63Q28 91 8 82L5 88Q26 105 41 82L39 105H51L55 88L62 107H74L70 79Q95 94 101 65L94 61Q87 81 73 63Z"/>
    <path fill="#eef0ff" d="M48 72H66V82H48ZM92 67L88 56L93 60L96 49L98 59L106 55L101 67Z"/>
    <circle cx="54" cy="40" r="36" fill="#21203d" stroke="#ccd1ff" stroke-width="6"/>
    <path fill="#9bf3d4" d="M31 37C31 7 78 8 78 37Q76 53 54 64Q32 54 31 37"/>
    <path fill="#131429" d="M36 32Q50 33 51 47Q36 46 36 32M72 32Q58 33 57 47Q72 46 72 32"/>
    <path d="M49 52Q54 57 60 51" fill="none" stroke="#131429" stroke-width="2"/>
    <path d="M30 24Q47 1 68 13" stroke="white" stroke-width="4" stroke-linecap="round" fill="none"/>
  </svg>`;
  const santa=`<svg viewBox="0 0 178 108">
    <path d="M52 65V38L23 33L11 46L24 73Z" fill="#ddad43"/>
    <path d="M8 50L49 36L58 60L16 75Z" fill="#a63743"/><path stroke="#ffda6f" stroke-width="7" d="M13 61L52 48M28 43L35 69"/>
    <path d="M45 74Q52 25 97 39L130 18L136 25L106 59L106 77" fill="#d34350"/>
    <circle cx="132" cy="22" r="9" fill="white"/><circle cx="78" cy="34" r="23" fill="#ffcda1"/>
    <path d="M54 30Q51 1 90 6L103 26L68 22Z" fill="#da3d55"/>
    <path d="M54 23L101 26M58 36Q75 84 100 39" fill="none" stroke="white" stroke-width="11" stroke-linecap="round"/>
    <circle cx="44" cy="27" r="8" fill="white"/><circle cx="84" cy="34" r="3"/><path d="M78 41Q88 57 94 40" fill="#621948"/>
    <path d="M8 62Q87 91 159 45Q145 106 51 93Z" fill="#e44252" stroke="#ffca74" stroke-width="5"/>
    <path d="M34 103H139Q164 99 164 86M64 91V103M125 78V103" fill="none" stroke="#ffd991" stroke-width="5"/>
  </svg>`;
  let cached;
  function Sky({theme, mode}) {
    const sky=React.useRef(null), disk=React.useRef(null);
    const hue=colors[theme]??262;
    const festive=theme==="christmas";
    React.useLayoutEffect(()=>{
      if(!cached||cached.hue!==hue){
        const image=document.createElement("canvas");
        image.width=1440;image.height=800;paint(image,hue);
        cached={image,hue};
      }
      disk.current?.getContext("2d")?.drawImage(cached.image,0,0);
    },[hue]);
    React.useEffect(()=>{
      const root=sky.current;
      const observer=typeof IntersectionObserver==="function"?new IntersectionObserver(([item])=>{
        root.classList.toggle("paused",!item.isIntersecting);
      }):null;
      observer?.observe(root);
      const reduced=matchMedia("(prefers-reduced-motion: reduce)");
      let frame=0;
      const update=()=>{
        frame=0;
        const y=Math.min(scrollY,innerHeight*1.3);
        root.style.setProperty("--travel",(reduced.matches?0:y*.18)+"px");
        root.style.setProperty("--spin",(reduced.matches?0:y*.013)+"deg");
      };
      function move(){if(!frame)frame=requestAnimationFrame(update)}
      update();
      if(mode!=="guest")window.addEventListener("scroll",move,{passive:true});
      reduced.addEventListener("change",move);
      return ()=>{observer?.disconnect();cancelAnimationFrame(frame);window.removeEventListener("scroll",move);reduced.removeEventListener("change",move)};
    },[mode]);
    return h("div",{ref:sky,className:"orbit-sky "+mode,"aria-hidden":true,style:{"--h":hue}},
      h("div",{className:"orbit-stars"}),
      h("canvas",{ref:disk,width:1440,height:800}),
      mode!=="inner" && theme!=="mourning" && h(React.Fragment,null,
        h("div",{className:"orbit-ship",dangerouslySetInnerHTML:{__html:rocket}}),
        h("div",{className:"orbit-alien",dangerouslySetInnerHTML:{__html:alien}}),
        festive&&h("div",{className:"orbit-santa"},h("span",null,"Ho ho ho!"),h("div",{dangerouslySetInnerHTML:{__html:santa}}))));
  }
  return Sky;
}
