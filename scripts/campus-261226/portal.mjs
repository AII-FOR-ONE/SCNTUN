export function redesign(js) {
  function swap(from,to,until) {
    const i=js.indexOf(from), j=until?js.indexOf(until,i+from.length):i+from.length
    if(i<0||j<0||js.lastIndexOf(from)!==i)throw Error("Unexpected source: "+from)
    js=js.slice(0,i)+to+js.slice(j)
  }
  swap('function change() {\r\n      const root=document.documentElement;',`function change() {
      const root=document.documentElement;
      if(root.hasAttribute("data-reveal"))return;
      let done=false;
      function paint(){
        if(done)return;
        done=true;
        try{localStorage.mode=dark?"light":"dark"}catch{}
        flush(()=>setDark(!dark));
      }
      if(theme==="mourning"||matchMedia("(prefers-reduced-motion: reduce)").matches||!document.startViewTransition)return paint();
      const clear=()=>root.removeAttribute("data-reveal");
      root.setAttribute("data-reveal","");
      try{document.startViewTransition(paint).finished.then(clear,()=>{clear();paint()})}
      catch{clear();paint()}
    }
    `,'return h("button",{type:"button",className:"mode"')
  swap('function Sky(){','function Sky(){return null}\n  ','function Bookmark({active}){')
  swap('function Footer(){','function Footer(){\n    ','return h("div",{className:"school-band"}')
  swap('h(School),h("button",{className:"sky-pause"', '', 'h("button",{type:"button",onClick:()=>window.scrollTo')
  swap('function GuestMenu({jump}){',`function Identity({site}){
    const hide=e=>e.currentTarget.hidden=true;
    return h(React.Fragment,null,
      h("span",{className:"insignia","aria-hidden":true},
        h("img",{alt:"",src:site.crest||"/sk-crest.png",onError:hide}),
        site.crown&&h("img",{alt:"",src:site.crown,onError:hide})),
      h("span",{className:"wordmark"},site.title||"สภานักเรียน",h("small",null,site.name||"SCNTUN")));
  }
  function Resources(){
    return h("details",{className:"school-group",onClick:e=>e.stopPropagation()},
      h("summary",null,h(SchoolIcon),"บริการของโรงเรียน"),h(Links));
  }
  function SchoolIcon(){
    return h("svg",{width:19,height:19,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.8,strokeLinejoin:"round","aria-hidden":true},
      h("path",{d:"M2 10 12 5l10 5-10 5z M6 12v5q6 4 12 0v-5M22 10v7"}))
  }
  function GuestMenu({jump,request}){`)
  swap('return {GuestMenu,SchoolMenu,News,Sky,Bookmark,Links,Footer};','return {GuestMenu,SchoolMenu,News,Sky,Bookmark,Links,Footer,Identity,Resources};')
  swap('h(Mark,{logo:site.logo}),h("b",null,site.name||"SCNTUN")','h(journal.Identity,{site})')
  swap('h(journal.GuestMenu,{jump})','h(journal.GuestMenu,{jump,request})')
  swap('items.map(([id,title])=>h("a"',`items.map(([id,title],i)=>h("a",{key:id,href:"#"+id,onClick:e=>{jump(id)(e);toggle(false)}},
          h([Megaphone,Calendar,Calendar,Arrow][i],{size:18}),title)),
        h("button",{className:"portal-access",onClick:()=>{toggle(false);request("/policies","บริการนักเรียน")}},h(SchoolIcon),"บริการนักเรียน"),
        h(Resources)));
  }
  `,'function SchoolMenu(){')
  swap('children:[O,a?(0,A.jsxs)("div",{children:[d.title','children:A.jsx(journal.Identity,{site:d})','}),(0,A.jsxs)("div",{className:"nav-end",children:[A.jsx(journal.SchoolMenu')
  swap('onClick:()=>c(!1),children:[Q,A.jsx(journal.Links,{short:true})', 'onClick:()=>c(!1),children:[Q,A.jsx(journal.Resources,{})')
  swap('className:"hamb","aria-label"', 'className:"hamb",onKeyDown:e=>{if(e.key==="Escape")c(false)},"aria-label"')
  swap('id:"navigation-menu","aria-label"', 'id:"navigation-menu",onKeyDown:e=>{if(e.key==="Escape"){c(false);document.querySelector(".hamb")?.focus()}},"aria-label"')
  swap('h("div",null,h("strong",null,"สภานักเรียน · SCNTUN")','h("div",{className:"footer-identity"},h(Mark,{logo:site.logo}),h("strong",null,"สภานักเรียน · SCNTUN")')
  swap('o[0]-543," ",d.title','Number(o[0])-543||new Date().getFullYear()," ",d.title')
  swap('h("img",{className:"campus-photo"', 'h("div",{className:"campus-frame"},h("img",{className:"campus-photo"')
  swap('site.video&&h(Film,{src:site.video,poster:image}),','site.video&&h(Film,{src:site.video,poster:image})),')
  swap('h("h1",{id:"council-title"},title)',`h("h1",{id:"council-title"},site.headline?.trim()?title:
          h(React.Fragment,null,"Your Voice.",h("span",null,"Our School",h("em",null,"."))))`)
  swap('h("div",{className:"hero-kicker"},site.title+" · "+site.name)','h("div",{className:"hero-kicker"},"NTUN Student Council")')
  swap('h("p",null,site.hero||"คณะกรรมการสภานักเรียน",h("br"),site.school||','h("p",null,site.hero&&h("strong",null,site.hero),site.school||')
  swap('},"ปฏิทินกิจกรรมทั้งหมด")','},h(CalendarIcon,{size:18}),"ปฏิทินกิจกรรม")')
  swap('function Cover({site,line,guest=false,request}){','function Cover({site,line,guest=false,request}){const CalendarIcon=TO[2];')
  swap('},"บริการนักเรียน",arrow()):','},h(TO[5],{size:18}),"บริการนักเรียน"):')
  swap('href:"/policies"},"บริการนักเรียน",arrow())','href:"/policies"},h(TO[5],{size:18}),"บริการนักเรียน")')
  swap('h(Chat,{size:17}),"ติดต่อสภานักเรียน"','h(Chat,{size:17}),"ติดต่อสภา"')
  swap('!a&&(0,K.jsxs)(K.Fragment,{children:[(0,K.jsxs)("div",{className:"between calendar-note"','!a&&(0,K.jsxs)("details",{className:"date-filters",children:[K.jsx("summary",{children:"ค้นหาและกรองกิจกรรม"+(l||u!=="ทุกหมวด"||d!=="ทุกสถานะ"?" • มีตัวกรอง":"")}),(0,K.jsxs)("div",{className:"between calendar-note"')
  swap('h("a",{href:"https://www.ntun.ac.th/",target:"_blank",rel:"noopener noreferrer"},"เว็บไซต์โรงเรียน",arrow()),','', 'h("a",{href:"#main",onClick:jump("main")},"กลับด้านบน")')
  swap('h("a",{href:"#main",onClick:jump("main")},"กลับด้านบน")','')
  // Only use derivatives of the four current uploads. Future site settings take precedence.
  swap('function OO({logo:e}){',`
function campusMedia(url){
 const base="https://pub-cf2942af0b924250bed0728cf15c4623.r2.dev/";
 const names={
   "9396caa7-2a8b-46bf-81ce-d2a0507f6175.png":"crest",
   "a237826f-dd4a-4664-bf35-9883e3976ea5.png":"crown",
   "eacc5682-e5a2-4953-b083-d12d367de52c.jpg":"image",
   "b2dd068f-4a4f-46fe-afd7-1414be69e874.png":"logo"
 };
 if(!url?.startsWith(base+"site/"))return url;
 const name=names[url.slice(base.length+5)];
 return name?base+"scntun-site/campus-261226-r2/"+name+".webp":url;
}
function OO({logo:e}){`)
  swap('className:"seal",children:e?(0,A.jsx)("img",{src:e,alt:""}','className:"seal",children:e?(0,A.jsx)("img",{src:campusMedia(e),loading:"lazy",onError:t=>{if(t.currentTarget.src!==e)t.currentTarget.src=e},alt:""}')
  swap('const hide=e=>e.currentTarget.hidden=true;', 'const fallback=url=>e=>{const el=e.currentTarget;if(el.getAttribute("src")!==url)el.src=url;else el.hidden=true};')
  swap('src:site.crest||"/sk-crest.png",onError:hide','src:campusMedia(site.crest)||"/sk-crest.png",onError:fallback("/sk-crest.png")')
  swap('src:site.crown,onError:hide','src:campusMedia(site.crown),onError:fallback(site.crown)')
  swap('const image=site.image||','const image=campusMedia(site.image)||')
  swap('const el=e.currentTarget;if(el.getAttribute("src")!=="/campus-wide.jpg")','const el=e.currentTarget;if(el.src===image&&image!==site.image&&site.image)el.src=site.image;else if(el.getAttribute("src")!=="/campus-wide.jpg")')
  swap('function Identity({site}){','function Badges({site}){')
  swap('h("span",{className:"wordmark"},site.title||"สภานักเรียน",h("small",null,site.name||"SCNTUN")));',`null);
  }
  function Identity({site}){
    return h(React.Fragment,null,h(OO,{logo:site.logo}),h("span",{className:"wordmark"},site.name||"SCNTUN"));`)
  swap('return {GuestMenu,SchoolMenu,News,Sky,Bookmark,Links,Footer,Identity,Resources};','return {GuestMenu,News,Bookmark,Footer,Identity,Badges,Sky};')
  swap('h("div",{className:"hero-kicker"},"NTUN Student Council")','h(journal.Badges,{site}),h("div",{className:"hero-kicker"},"สภานักเรียน · SCNTUN")')
  swap('src:campusMedia(e),loading:"lazy"','src:campusMedia(e),decoding:"async"')
  swap('h(Resources)));','null));')
  for(const part of ['A.jsx(journal.SchoolMenu,{}),','A.jsx(journal.Resources,{}),','A.jsx(journal.Links,{}),','h(journal.Links),'])swap(part,'')
  swap('const school=[','','function Badges({site}){')
  swap('function Resources(){','','function SchoolIcon(){')
  swap('function SchoolMenu(){','','function Footer(){')
  swap('onFocus:B=>{B.target.select(),h(0),s(!0)}','onFocus:B=>{h(0);s(!!B.target.value.trim());if(matchMedia("(max-width:760px)").matches)requestAnimationFrame(()=>B.target.isConnected&&B.target.scrollIntoView({block:"start",behavior:"instant"}))}')
  swap(':(s(!0),U&&re(EI,!0))',':(s(!!ne.trim()),U&&re(EI,!0))')
  return js
}
