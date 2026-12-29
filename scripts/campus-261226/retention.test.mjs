import test from 'node:test'
import assert from 'node:assert/strict'
import {lifecycle} from './retention.mjs'
const {partition,files,eligible,sweep,superseded,move}=lifecycle()
const now=Date.now(),deadline=48*3600e3,origin='https://storage.invalid'
const key='sheet/0fbc6794-1f38-4c26-935e-d6eb612fed1d.pdf'
const sample=(id,kind,ago)=>({id,kind,updated:new Date(now-ago).toISOString(),data:{title:'chapter',url:origin+'/'+key}})
const row=sample('a','bin_sheet',deadline),late=sample('b','bin_sheet',deadline-1)
test('strict 48h restore window and role filtering',()=>{
 const rows=[row,late,sample('c','sheet',deadline*10)]
 assert.deepEqual(eligible(rows,now),[row])
 assert.equal(partition(rows,()=>false,now).recycle.length,0)
 assert.equal(partition(rows,()=>true,now).items.length,1)
 assert.equal(partition(rows,()=>true,now).recycle[0].id,'b')
 assert.equal(eligible([...rows,{kind:'quiz',data:{sheetId:'a'}}],now).length,0)
})
test('only owned upload keys qualify',()=>{
 assert.deepEqual(files(row,origin),[key])
 for(const url of ['https://example.com/'+key,origin+'/sheet/../'+key,origin+'/'+key+'?x',origin+'/sheet/project.pdf']){
   assert.deepEqual(files({...row,data:{url}},origin),[])
 }
})
function db(rows){
 return {from(name){
   let filters=[],apply,from=0,end=Infinity
   const chain={select:()=>chain,order:()=>chain,maybeSingle(){chain.single=true;return chain},
    range(a,b){from=a;end=b;return chain},
    eq(k,v){filters.push(x=>x[k]===v);return chain},
    lte(k,v){filters.push(x=>Date.parse(x[k])<=Date.parse(v));return chain},
    in(k,v){filters.push(x=>v.includes(x[k]));return chain},
    update(data){apply=r=>Object.assign(r,data);return chain},
    delete(){apply=r=>rows.splice(rows.indexOf(r),1);return chain},
    insert(){return chain},
    async throwOnError(){
      const data=name==='content'?rows.filter(r=>filters.every(fn=>fn(r))).slice(from,end+1):[]
      if(apply)data.forEach(apply)
      return {data:chain.single?data[0]:data}
    }}
   return chain
 }}
}
test('manual deletion and restoration keep the original ID and content',async()=>{
 const d=sample('n','news',5000),store=db([d])
 assert.ok(await move(store,{id:'staff'},'news','n',false))
 assert.equal(d.kind,'bin_news')
 assert.ok(await move(store,{id:'staff'},'news','n',true))
 assert.equal(d.kind,'news')
 assert.equal(d.data.title,'chapter')
 assert.equal(await move(store,{},'site','n',false),false)
})
test('only stale exam revisions with a current replacement qualify',async()=>{
 const sheet=sample("old","sheet",366*86400e3)
 Object.assign(sheet.data,{grade:"ม.1",subject:"math",collection:"สรุปก่อนสอบ"})
 const newer={...sheet,id:"new",updated:new Date(now-1).toISOString()}
 const pick=(...a)=>superseded(a,now,()=>true)
 assert.deepEqual(pick(sheet),[])
 assert.deepEqual(pick(sheet,newer),[sheet])
 assert.deepEqual(pick(sheet,newer,{kind:"bin_quiz",data:{sheetId:"old"}}),[])
 for(const values of [{collection:"เก็บไว้ข้ามรอบสอบ"},{certified:true},{more:"extra"},{practice:"yes"},{grade:"ม.2"}]){
   assert.deepEqual(pick({...sheet,data:{...sheet.data,...values}},newer),[])
 }
 const rows=[sheet,newer],objects=[]
 assert.equal((await sweep(db(rows),{delete:async a=>objects.push(...a)},origin,now,()=>true)).removed,1)
 assert.deepEqual(objects,[])
 assert.deepEqual(rows,[newer])
})
test('past camps bypass the manual bin, active camps remain',async()=>{
 const rows=["2026-12-28","2026-12-29","2027-01-01"].map(date=>({...sample(date,"camp",20),data:{date}}))
 assert.equal((await sweep(db(rows),null,origin,now,()=>false,"2026-12-29")).removed,1)
 assert.deepEqual(rows.map(r=>r.id),["2026-12-29","2027-01-01"])
})
test('a shared file survives, a storage failure retries, no unrelated rows disappear',async()=>{
 const shared=sample('b','sheet',0),rows=[structuredClone(row),shared]
 const store={delete:async()=>{throw Error('offline')}}
 assert.equal((await sweep(db(rows),store,origin,now)).shared,1)
 assert.deepEqual(rows,[shared])
 rows.splice(0,1,structuredClone(row))
 await assert.rejects(sweep(db(rows),store,origin,now))
 assert.equal(rows.length,1)
 const deleted=[]
 assert.equal((await sweep(db(rows),{delete:async a=>deleted.push(...a)},origin,now)).removed,1)
 assert.deepEqual(deleted,[key])
 assert.equal(rows.length,0)
})
test('claim before erasing a file blocks a late restore even during retries',async()=>{
 const r=structuredClone(row),rows=[r],conn=db(rows)
 const store={delete:async()=>{
   assert.equal(r.kind,"retiring_sheet")
   assert.equal(await move(conn,{id:"staff"},"sheet",r.id,true),false)
   assert.deepEqual(partition(rows,()=>true,now),{items:[],recycle:[]})
 }}
 assert.equal((await sweep(conn,store,origin,now)).removed,1)
})
