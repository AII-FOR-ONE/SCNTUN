import assert from "node:assert/strict";
import { readings, createIndex } from "../../app/orbit/conditions.mjs";
import { createCover } from "../../app/abyss/cover.mjs";
import { airIndex } from "../../app/campus/air.mjs";

const date = "2026-12-22T06:00";
const now = Date.parse(date+"+07:00");
const hour = 3600000;
const station = {monitor:{avg:14,time:date,name:"station"}};
const model = {hourly:{
  time:["2026-12-21T23:00","2026-12-22T05:00",date,"2026-12-22T07:00"],
  us_aqi_pm2_5:[46,41,38,34]
}};
const pm = readings(station,model,airIndex,now);
assert.equal(pm.hours.length,12);
assert.equal(pm.hours[4].index,46);
assert.equal(pm.hours[5].index,null);
assert.equal(pm.aqi.index,38);
assert.equal(readings(station,model,airIndex,now+hour).aqi.index,34);
assert.equal(readings(station,null,airIndex,now).aqi.index,airIndex(station).index);
assert.equal(readings(station,model,airIndex,now+hour*5).aqi,null);
assert.equal(readings(null,{current:{time:date,us_aqi_pm2_5:0}},airIndex,now).aqi.index,0);
assert.equal(readings(null,{current:{time:date,pm2_5:48}},airIndex,now).aqi,null);

const noop=()=>null;
const React={
  useEffect:noop,useState:value=>[value,noop],
  createElement(type,props,...children){
    return typeof type==="function"?type(props??{}):{type,props,children};
  }
};
const collect=(el,type)=>el?.children?[...(el.type===type?[el]:[]),...el.children.flat().flatMap(c=>collect(c,type))]:[];
globalThis.location={search:""};
globalThis.sessionStorage={getItem:noop};
let signIns=0;
const {Cover,Welcome}=createCover({React,Sun:noop,Moon:noop,Sky:noop,Mark:noop,Seals:noop,Arrow:noop,Film:noop,Google:noop,
  date:()=>date,season:()=>"christmas",signIn:()=>{signIns++}});
const site={title:"SCNTUN",headline:"Your Voice.\nOur School."};
const guest=Welcome({rows:[{id:"site",data:site}]});
assert.equal(collect(guest,"a").length,0);
await collect(guest,"button").at(-1).props.onClick();
assert.equal(signIns,1);
const member=Cover({site});
assert.deepEqual(collect(member,"a").map(a=>a.props.href),
  ["#hub","/calendar","/policies","/feedback","/feedback#mine","/policies/community"]);
const index=createIndex(React,noop)({pm});
assert.equal(collect(index,"strong")[0].children[0],38);
assert.equal(collect(index,"button").length,13);
console.log("12 historical slots, time rollover, source precedence, stale data, guest access and home links passed.");
