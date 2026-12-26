export function navigation(js){
 function replace(from,to,end){
   const i=js.indexOf(from),j=end?js.indexOf(end,i+from.length):i+from.length
   if(i<0||j<0||js.lastIndexOf(from)!==i)throw Error('Unknown markup '+from)
   js=js.slice(0,i)+to+js.slice(j)
 }
 replace('function E0({rows:e,role:t,route:a,extra:r,years:o,pm:s}){',`
 function CampusMenu({title,icon:Icon,links,current,close}){
   const ref=Qt.useRef(null),h=Qt.createElement;
   Qt.useEffect(()=>{
     const dismiss=e=>{if(ref.current&&!ref.current.contains(e.target))ref.current.open=false};
     document.addEventListener("pointerdown",dismiss);
     return ()=>document.removeEventListener("pointerdown",dismiss)
   },[]);
   return h("details",{ref,className:"campus-menu"+(current?" current":""),name:"campus-groups",
     onKeyDown:e=>{if(e.key==="Escape"&&ref.current.open){e.stopPropagation();ref.current.open=false;ref.current.firstChild.focus()}},
     onBlur:e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))ref.current.open=false}},
     h("summary",{onClick:e=>e.stopPropagation()},h(Icon,{size:18}),title),
     h("div",null,links.map(([url,label])=>h("a",{href:url,key:url,onClick:()=>{ref.current.open=false;close(false)}},label))))
 }
 function E0({rows:e,role:t,route:a,extra:r,years:o,pm:s}){`)
 replace('let de=TO[X];return(0,A.jsxs)(ve,',`let de=TO[X];
 if(F==="directory"||F==="policies"){
   const links=F==="directory"?[["/directory#council","สภานักเรียน"],["/directory#staff","ผู้บริหารโรงเรียน"],["/directory#houses","คณะสี"]]:
    [["/policies","บริการทั้งหมด"],...services.map(item=>[serviceUrl(item.id),item.data.title])];
   return Qt.createElement(CampusMenu,{key:F,title:re,icon:de,links,current,close:c})
 }
 return(0,A.jsxs)(ve,`)
 replace('(0,A.jsxs)(ve,{href:"/guide",className:"mobile-help"',`Qt.createElement(CampusMenu,{title:"ช่วยเหลือ",icon:ca,current:b||a==="contact",close:c,links:[...m0.map(([name,path])=>[path,name]),["/contact","ติดต่อสภา"]]})`,']})]})}),["directory","policies","calendar"')
 replace('s.length>0&&(0,k.jsx)(NI,{list:s,value:n,set:Q=>',`e==="directory"?k.jsx("select",{className:"directory-choice","aria-label":"เลือกทำเนียบ",value:n,onChange:event=>{
 const Q=event.target.value,index=s.indexOf(Q);
 history.replaceState(history.state,"","#"+["council","staff","houses"][index]);
 if(a)y(directoryYear(t,a,index));l(Q);d("");h("");u("");p("")
 },children:s.map((label,index)=>k.jsx("option",{value:label,children:["สภานักเรียน","ผู้บริหารโรงเรียน","คณะสี"][index]},label))}):s.length>0&&(0,k.jsx)(NI,{list:s,value:n,set:Q=>`)
 replace('let E=s.indexOf(n),x=e==="directory"?',`(0,Oe.useLayoutEffect)(()=>{
 if(e!=="directory")return;
 function choose(){
 const index=Math.max(0,["#council","#staff","#houses"].indexOf(location.hash));
 l(s[index]);if(a)y(directoryYear(t,a,index));d("");h("");u("");p("")
 }
 choose();window.addEventListener("scntun:directory",choose);
 return ()=>window.removeEventListener("scntun:directory",choose)
 },[e,location.hash]);
 let E=s.indexOf(n),x=e==="directory"?`)
 replace('function p2(e){','function p2(e){if(location.pathname==="/directory")window.dispatchEvent(new Event("scntun:directory"));')
 replace('(0,V.jsxs)("div",{className:"panel info-nav",children:[m0.map','(0,V.jsxs)("details",{className:"panel info-nav",children:[V.jsx("summary",{children:r}),m0.map')
 replace('(0,w.jsx)("div",{className:"rail",children:s.map',`(0,w.jsx)("select",{className:"staff-choice","aria-label":"เลือกหมวดจัดการ",value:N.name,onChange:event=>D(s.find(item=>item.name===event.target.value).keys[0]),children:s.map(group=>w.jsx("option",{value:group.name,children:group.name},group.name))}),`,'(0,w.jsxs)("div",{className:"workspace"')
 replace('(0,w.jsx)("div",{className:"tabs sub-tabs",children:N.keys.map',`N.keys.length>1&&w.jsx("select",{className:"staff-choice","aria-label":"เลือกหัวข้อจัดการ",value:n,onChange:event=>D(event.target.value),children:N.keys.map(T=>w.jsx("option",{value:T,children:Ko[T]},T))}),`,'(0,w.jsxs)("details",{className:"instructions"')
 return js
}
