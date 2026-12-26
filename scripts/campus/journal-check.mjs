import { strict as assert } from "node:assert";
import { createRooms, validRooms, publishRooms } from "../../app/campus/timetable.mjs";

const input={term:"2/2569",assignments:{"3/5":"1414","1/1":"2503"},revision:"first"};
const codes=new Set(Object.values(input.assignments));
assert(validRooms(input,codes));
for(const assignments of [{},{"1/1":"0000"},{"1/1":"1414","3/5":"1414"},{"7/1":"1414"}]){
  assert(!validRooms({...input,assignments},codes));
}
assert(!validRooms({...input,term:"3/2569"},codes));
const base=[{code:"1414",name:"ม.3/4",building:1,floor:4},{code:"2503",name:"ม.1/2",building:2,floor:5}];
const {resolve}=createRooms({},base,null,null,validRooms);
const load=data=>resolve([{kind:"homerooms",id:"campus-homerooms",data}]);
assert.equal(load(input).rooms[0].name,"ม.3/5");
const updated=load({...input,revision:"second",assignments:{"1/1":"1414"}});
assert.equal(updated.rooms[0].name,"ม.1/1");
assert.equal(updated.rooms[1].name,"ห้องเรียน");
assert.equal(base[0].name,"ม.3/4");
const conditions=[];
const table={
  update(){return this},
  eq(key,value){conditions.push([key,value]);return this},
  select(){return this},
  throwOnError(){return {data:[]}}
};
const status=await publishRooms({from:()=>table},{},{...input,previous:"stale"},codes,(_,code)=>code,()=>200);
assert.equal(status,409);
assert.deepEqual(conditions.at(-1),["data->>revision","stale"]);
console.log("Checked room validation, new terms and simultaneous edits.");
