export function createJournal(React,date,Arrow,External,Calendar,Megaphone,Close,School){
  const h=React.createElement;
  const school=[
    ["ตารางเรียน","https://preview.ntun.ac.th/schedules"],
    ["ตรวจผลการเรียน","https://zntun.com/ntun_grade_online/"],
    ["ปฏิทินโรงเรียน","https://ntun.ntuniso.net/about/calendar"],
    ["คู่มือนักเรียน","https://online.anyflip.com/nsybc/kbgk/mobile/index.html"],
    ["ดาวน์โหลดเอกสาร","https://preview.ntun.ac.th/documents"],
    ["แจ้งอุปกรณ์ชำรุด","https://fondue.ntuniso.net/"],
  ];
  function Links({short=false}){
    return h("div",{className:short?"school-tools":"school-resources"},
      !short&&h("h3",null,"บริการของโรงเรียน"),
      school.slice(0,short?3:school.length).map(([title,href])=>h("a",{href,key:href,target:"_blank",rel:"noopener noreferrer"},title,h(External,{size:14,"aria-hidden":true}))));
  }
  function GuestMenu({jump}){
    const [open,toggle]=React.useState(false);
    const items=[["latest","ข่าวสาร"],["upcoming","กิจกรรม"],["academic","ปฏิทิน"],["reach","ติดต่อสภา"]];
    return h("div",{className:"guest-menu",onBlur:e=>{if(!e.currentTarget.contains(e.relatedTarget))toggle(false)},onKeyDown:e=>{if(e.key==="Escape")toggle(false)}},
      h("button",{className:"guest-switch","aria-label":"เมนู","aria-expanded":open,onClick:()=>toggle(!open)},
        h("svg",{width:20,height:20,viewBox:"0 0 24 24","aria-hidden":true},h("path",{d:open?"M5 5l14 14M19 5L5 19":"M3 6h18M3 12h18M3 18h18",stroke:"currentColor",strokeWidth:2}))),
      h("nav",{className:"public-jumps"+(open?" opened":""),"aria-label":"เมนูหลัก"},
        items.map(([id,title])=>h("a",{key:id,href:"#"+id,onClick:e=>{jump(id)(e);toggle(false)}},title))));
  }
  function SchoolMenu(){
    const ref=React.useRef(null);
    React.useEffect(()=>{
      const hide=e=>{if(ref.current&&!ref.current.contains(e.target))ref.current.open=false};
      document.addEventListener("pointerdown",hide);
      return ()=>document.removeEventListener("pointerdown",hide);
    },[]);
    return h("details",{ref,className:"school-menu",onKeyDown:e=>{
      if(e.key==="Escape"){ref.current.open=false;ref.current.querySelector("summary").focus()}
    },onBlur:e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}},
      h("summary",null,"โรงเรียน",h("svg",{width:14,height:14,viewBox:"0 0 16 16","aria-hidden":true},h("path",{d:"M3 6l5 5 5-5",fill:"none",stroke:"currentColor",strokeWidth:1.6}))),h(Links));
  }
  function Footer(){
    const [paused,pause]=React.useState(()=>{try{return localStorage.skyPaused==="yes"}catch{return false}});
    React.useLayoutEffect(()=>{document.documentElement.classList.toggle("pause-sky",paused)},[paused]);
    return h("div",{className:"school-band"},
      h("div",{className:"wrap"},h("div",null,
        h("a",{href:"https://preview.ntun.ac.th/",target:"_blank",rel:"noopener noreferrer"},"เว็บไซต์โรงเรียน",h(External,{size:15})),
        h("a",{href:"tel:+6623720228"},"โทร. 0 2372 0228")),
        h(School),h("button",{className:"sky-pause","aria-pressed":paused,onClick:()=>{pause(!paused);try{localStorage.skyPaused=paused?"no":"yes"}catch{}}},paused?"เปิดภาพเคลื่อนไหว":"หยุดภาพเคลื่อนไหว"),h("button",{type:"button",onClick:()=>window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"})},"กลับด้านบน ↑")));
  }
  function Sky(){
    return h("div",{className:"school-sky","aria-hidden":true},
      h("div",{className:"sky-track"},
        h("div",{className:"midnight"},
          Array.from({length:78},(_,i)=>h("i",{key:i,style:{left:((i*71.34)%100)+"%",top:((i*i*2.74+i*15)%99)+"%",animationDelay:-i*.73+"s"}})),
          [23,62,86,105].map((x,i)=>h("b",{key:x,style:{left:x+"%",animationDelay:-(i*2.7)+"s"}}))),
        h("div",{className:"daylight"},[0,1,2,3,4,5].map(i=>h("svg",{viewBox:"0 0 560 140",key:i},
          h("path",{fill:"white",d:"M0 131 Q24 90 91 99 Q117 47 179 64 C221 -12 337 -16 362 70 Q432 48 469 104 Q526 100 560 135 Q263 141 0 131Z"}),
          h("path",{fill:"#d3e9ff",opacity:".46",d:"M0 131 Q56 104 113 118 Q161 88 207 108 Q283 53 340 111 Q394 84 431 119 Q498 110 560 135Z"}))))),
      h("div",{className:"sky-streaks"},Array.from({length:24},(_,i)=>h("i",{key:i,style:{left:(i*4.27)+"%",top:(i*23%84)+"%",height:6+i%5*3+"vh",animationDelay:i%5*36+"ms"}}))));
  }
  function Bookmark({active}){
    return h("svg",{width:20,height:20,viewBox:"0 0 24 24",stroke:"currentColor",strokeWidth:1.8,fill:active?"currentColor":"none","aria-hidden":true},h("path",{d:"M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-5Z"}));
  }
  function Meta({data:d}){
    return h("div",{className:"journal-meta"},h("span",null,d.tag||"ประกาศ"),d.pinned&&h("b",null,"ปักหมุด"),
      d.date&&h("time",{dateTime:d.date},h(Calendar,{size:15}),date(d.date)));
  }
  function Story({row,close}){
    const ref=React.useRef(null),d=row.data;
    React.useLayoutEffect(()=>{
      const el=ref.current;
      el.showModal();
      return ()=>el.close();
    },[]);
    return h("dialog",{ref,className:"journal-reader","aria-labelledby":"journal-title",onCancel:e=>{e.preventDefault();close()},onClick:e=>{if(e.target===ref.current)close()}},
      h("article",{className:d.image?"with-photo":""},
        h("button",{className:"journal-close",onClick:close,"aria-label":"ปิดข่าว"},h(Close,{size:20})),
        d.image&&h("a",{href:d.image,target:"_blank",rel:"noopener noreferrer",className:"journal-photo","aria-label":"เปิดภาพเต็มขนาด"},h("img",{src:d.image,alt:d.title})),
        h("div",{className:"journal-copy"},h(Meta,{data:d}),h("h2",{id:"journal-title"},d.title),d.body&&h("p",null,d.body),
          d.url&&h("a",{href:d.url,target:"_blank",rel:"noopener noreferrer",className:"btn"},"เปิดลิงก์ที่เกี่ยวข้อง",h(External,{size:17})))));
  }
  function News({rows,front=false}){
    const [q,search]=React.useState(""),[tag,choose]=React.useState(""),[id,select]=React.useState(()=>front?"":location.hash.slice(1));

    const archive=!front;
    const sorted=[...rows].sort(({data:a},{data:b})=>(archive?0:Number(!!b.pinned)-Number(!!a.pinned))||String(b.date||"").localeCompare(a.date||""));
    const selected=rows.find(r=>r.id===id);
    const matches=archive?sorted.filter(({data:d})=>(!tag||d.tag===tag)&&[d.title,d.tag,d.body].join(" ").toLowerCase().includes(q.trim().toLowerCase())):sorted.slice(0,4);
    React.useEffect(()=>{
      const sync=()=>select(location.hash.slice(1));
      window.addEventListener("hashchange",sync);
      return ()=>window.removeEventListener("hashchange",sync);
    },[]);
    function open(key){
      select(key);
      history.replaceState(history.state,"",location.pathname+location.search+(key?"#"+key:""));
    }
    return h("section",{className:"journal","aria-label":"ประกาศสภานักเรียน"},
      front&&h("div",{className:"journal-heading"},h("h2",null,"ข่าวประชาสัมพันธ์"),
        h("a",{href:"/announcements"},"ดูข่าวทั้งหมด",h(Arrow,{size:17}))),
      archive&&h("div",{className:"journal-search"},
        h("input",{type:"search",placeholder:"ค้นหาหัวข้อหรือเนื้อหาข่าว","aria-label":"ค้นหาข่าว",value:q,onChange:e=>search(e.target.value)}),
        h("select",{"aria-label":"หมวดข่าว",value:tag,onChange:e=>choose(e.target.value)},h("option",{value:""},"ทุกหมวด"),[...new Set(rows.map(r=>r.data.tag).filter(Boolean))].map(t=>h("option",{key:t},t)))),
      matches.length?h("div",{className:"journal-list"},matches.map(({id:key,data:d})=>{
        const link=front;
        return h(link?"a":"button",{key,className:"journal-item"+(d.image?"":" text-only"),...(link?{href:"/announcements#"+key}:{type:"button",onClick:()=>open(key)})},
          d.image&&h("div",{className:"journal-art"},h("img",{src:d.image,loading:"lazy",alt:""})),
          h("div",{className:"journal-summary"},h(Meta,{data:d}),h("h3",null,d.title),d.body&&h("p",null,d.body),
            h("span",{className:"read-story"},"อ่านต่อ",h(Arrow,{size:17}))));
      })):h("p",{className:"journal-empty",role:"status"},h(Megaphone,{size:22}),rows.length?"ไม่พบข่าวที่ตรงกับคำค้น":"ยังไม่มีประกาศจากสภานักเรียน"),
      selected&&h(Story,{row:selected,close:()=>open("")}));
  }
  return {GuestMenu,SchoolMenu,News,Sky,Bookmark,Links,Footer};
}