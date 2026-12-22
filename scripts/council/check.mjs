import assert from "node:assert/strict";
import {publicHome} from "../../app/council/public.mjs";
import {createCover} from "../../app/council/home.mjs";
const today="2026-12-22", item=(kind,extra={})=>({kind,id:"internal",data:{title:"Public",date:today,body:"internal",...extra}});
const view=publicHome({name:"SCNTUN",privacy:"internal"},[
  item("news"),item("news",{draft:true}),item("news",{date:"2027-01-01"}),
  item("event",{end:today}),item("event",{end:today,private:true}),
  item("ticket"),item("person"),item("social",{url:"https://line.me.example.org/"}),
  item("social",{url:"https://lin.ee/school"})
],today);
assert.deepEqual(view.rows.map(r=>r.kind),["site","news","event","social"]);
assert.equal(JSON.stringify(view).includes("internal"),false);
assert.equal(view.rows[3].data.url,"https://lin.ee/school");
const noop=()=>{};
globalThis.location={search:""};
const React={useState:x=>[x,noop],useEffect:noop,useRef:()=>({}),createElement:(type,props,...children)=>
  typeof type==="function"?type({...props,children}):{type,props,children}};
const {Welcome,Cover}=createCover({React,Mark:noop,Arrow:noop,Google:noop,Calendar:noop,Chat:noop,date:()=>today,format:x=>x});
const all=el=>el?.type?[el,...el.children.flat(3).flatMap(all)]:[];
const guest=all(Welcome(view)),member=all(Cover({site:view.rows[0].data}));
for(const id of ["latest","upcoming","academic","reach"])assert(guest.some(el=>el.props?.id===id));
for(const link of guest.filter(el=>el.type==="a"))assert.match(link.props.href,/^(#|https:\/\/)/);
assert(member.some(el=>el.props?.href==="/policies"));
assert(member.some(el=>el.props?.href==="/calendar"));
console.log("Public feed, guest navigation and member links passed");
