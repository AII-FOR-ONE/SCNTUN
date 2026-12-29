import test from 'node:test'
import assert from 'node:assert/strict'
import {directory,places111} from './campus-map.mjs'

test('the two dining halls preserve place IDs and a searchable record for every concession category',()=>{
 const menu=directory(),places=Array.from({length:33},(_,id)=>({id,aliases:""}))
 places111(places,menu)
 assert.equal(places[26].id,26)
 assert.equal(places[32].id,32)
 assert.equal(places[33].title,"โรงอาหารเล็ก")
 assert.equal(places[34].title,"ริมสระสโมสร")
 assert.equal(places.length,65)
 assert.ok(places[60].x>places[59].x)
 assert.ok(places[62].x<places[61].x&&places[61].x<places[26].x)
 for(const [building,count] of [[1,17],[3,7]]){
   const stalls=menu.stalls.filter(s=>s.building===building)
   assert.equal(stalls.length,count)
   assert.equal(new Set(stalls.map(s=>s.x)).size,count)
 }
 menu.stalls.forEach(({x,name},n)=>{
   const record=places[35+n]
   assert.equal(x,record.x)
   assert.ok(record.full.includes(name))
   assert.match(record.hint,/2568.+จำลอง/)
 })
})
