import test from 'node:test'
import assert from 'node:assert/strict'
import {puzzleRules} from './puzzle.mjs'
import {createVoices} from './voice.mjs'
import {recordings} from './recordings.mjs'
import {sheetVisibility} from './archive.mjs'
import {sheetLibrary} from './sheets.mjs'

const {choices,tap,snap,place,deal,shapes}=puzzleRules()
const blank=()=>Array(49).fill(0)
test('Three taps on the suggested footprints clear a row for 29, without modifying the input',()=>{
  let b=blank(),score=0
  for(const i of [2,6,1]){
    const legal=choices(b,i),copy=b.slice()
    for(const n of legal[0].ids)assert.equal(tap(legal,n),legal[0])
    const next=place(b,legal[0],1)
    assert.deepEqual(b,copy)
    score+=next.gain
    b=next.board
  }
  assert.equal(score,29)
  assert.equal(b.filter(Boolean).length,2)
  assert.equal(b.slice(0,7).some(Boolean),false)
})
test('All 14 saved shapes – all legal placements reachable by drag, no wrapping, drop outside cancels',()=>{
  for(const [id,s] of shapes.entries()){
    const legal=choices(blank(),id)
    assert.equal(legal.length,(8-s.w)*(8-s.h))
    for(const m of legal){
      assert.equal(snap(legal,m.cx,m.cy),m)
      assert.equal(new Set(m.ids).size,s.parts.length)
      for(const n of m.ids){
        assert.ok(n>=0&&n<49)
        assert.ok(tap(legal,n).ids.includes(n))
      }
    }
    for(const [x,y] of [[-1,3],[7,6],[3,-2],[0,7]])assert.equal(snap(legal,x,y),undefined)
  }
  const legal=choices(blank(),6)
  assert.equal(snap(legal,6.4,6.2).start,40)
  assert.equal(tap(legal,48).start,40)
  assert.equal(tap(choices(blank(),2),6).start,4)
  assert.deepEqual(choices(blank(),-1),[])
})
test('Nearest valid gap wins, a tap on an occupied cell never commits, no long-distance snaps',()=>{
  const b=blank()
  b[17]=b[18]=1
  const m=choices(b,1)
  assert.equal(tap(m,18),undefined)
  const nearby=snap(m,3.5,2)
  assert.ok(nearby&&nearby.ids.every(n=>!b[n]))
  const crowded=Array(49).fill(1)
  crowded[0]=crowded[1]=0
  assert.equal(snap(choices(crowded,1),6,6),undefined)
  assert.equal(choices(crowded,6).length,0)
})
test('A crossing scores both lines and removes the intersection just once',()=>{
  const b=blank()
  for(let i=1;i<7;i++)b[i]=b[i*7]=2
  const move=tap(choices(b,0),0)
  const r=place(b,move,3)
  assert.equal(r.gain,61)
  assert.equal(r.count,2)
  assert.equal(r.removed.length,13)
  assert.deepEqual(r.board,blank())
})
test('1,000 seeded deals each have a playable route, including crowded boards',()=>{
  let seed=1234
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
  for(let round=0;round<1000;round++){
    const fullness=round%10/10
    const initial=blank().map((_,i)=>i%8&&random()<fullness?1:0)
    const tray=deal(initial,random)
    assert.equal(tray.length,3)
    let b=initial
    for(const id of tray){
      assert.ok(choices(initial,id).length)
      const move=choices(b,id)[0]
      assert.ok(move)
      b=place(b,move,1).board
    }
  }
})
test('The hint keeps the next piece playable when another placement permits it',()=>{
  const {assist}=puzzleRules()
  const board=Array(49).fill(3)
  for(let i=0;i<49;i+=8)board[i]=0
  board[1]=board[7]=0
  // Sparse diagonal openings plus one 2x2 gap.
  const {options,first}=assist(board,[0,6,-1])
  const next=place(board,options[first][0],1).board
  assert.ok(choices(next,first===0?6:0).length)
})
test('Narration and game captions share verified recordings',()=>{
 const clips=recordings()
 assert.equal(Object.keys(clips).length,64)
 assert.match(clips.guest.src,/^data:audio/)
 assert.ok(clips.sheet.src.endsWith('/sheet.mp3'))
 for(const {text} of Object.values(clips))assert.ok(text.length>=3)
})
test('An error or late audio callback cannot play an unrelated sentence',()=>{
  globalThis.window={Audio:class {
    constructor(){globalThis.lastAudio=this}
    play(){this.onplaying();return Promise.resolve()}
    pause(){}
    load(){}
    removeAttribute(){}
  }}
  globalThis.Audio=window.Audio
  let failed=0,done=0
  const speech=createVoices({a:{src:'a.mp3'},b:{src:'b.mp3'}})(undefined,()=>failed++)
  try{
    speech.play('a',1,()=>done++)
    const stale=lastAudio.onended
    speech.play('b',1.15)
    stale()
    assert.equal(done,0)
    assert.equal(lastAudio.src,'b.mp3')
    assert.equal(lastAudio.playbackRate,1.15)
    assert.ok(speech.sounding)
    lastAudio.onerror()
    assert.equal(failed,1)
    assert.ok(!speech.busy)
    speech.play('missing')
    assert.equal(failed,2)
    assert.ok(!speech.busy)
  }finally{speech.stop();delete globalThis.Audio;delete globalThis.window;delete globalThis.lastAudio}
})
test('Class, subject and chapter are separate and conflicting folders are held for review',()=>{
 const lib=sheetLibrary()
 for(const path of ['สรุปก่อนสอบ/ม.๑/วิทยาศาสตร์ บทที่ 2.pdf','ม.1_วิทยาศาสตร์_บทที่ 2.pdf','M1/วิทยาศาสตร์/เซลล์.pdf','มัธยมศึกษาปีที่ 1/วิทยาศาสตร์.pdf']){
   const d=lib.infer(path)
   assert.equal(d.grade,'ม.1')
   assert.equal(d.subject,'วิทยาศาสตร์')
 }
 assert.equal(lib.infer('ม.1/ม.๒_คณิตศาสตร์.pdf').grade,'')
 assert.equal(lib.infer('ฟิสิกส์.pdf','ม.4').grade,'ม.4')
 assert.equal(lib.infer('ฟิสิกส์.pdf').grade,'')
 assert.equal(lib.infer('สารบัญ.pdf').manual,true)
 assert.equal(lib.level('เทอม1'),'')
 assert.equal(lib.level('ม.12'),'')
})
test('Old mixed subjects, numeric Thai queries, archived entries and separate IDs',()=>{
 const lib=sheetLibrary()
 const rows=['ม.1','ม.1','ม.2'].map((grade,id)=>({id,data:{grade,subject:grade+' วิทยาศาสตร์',title:'บท '+id}}))
 const result=lib.grouped(rows)
 assert.deepEqual(result.map(r=>r.heading),['ม.1 · 2 ชีท',undefined,'ม.2 · 1 ชีท'])
 assert.deepEqual(result.map(r=>r.id),[0,1,2])
 assert.equal(result[0].data.subject,'วิทยาศาสตร์')
 assert.equal(rows[0].data.subject,'ม.1 วิทยาศาสตร์')
 assert.equal(lib.lookup(rows,'หาชีท ม.๑ วิทย์').length,2)
 rows[0].sheetArchived=true
 assert.equal(lib.lookup(rows,'วิทย์ ม1').length,1)
})
test('Withdrawing old sheets leaves originals and follows quiz dependencies',()=>{
 const rows=[{id:'s',kind:'sheet',updated:'2026-12-28'},{kind:'quiz',data:{sheetId:'s'}},{kind:'news'}]
 assert.deepEqual(sheetVisibility(rows,false),[rows[2]])
 assert.equal(sheetVisibility(rows,true).filter(r=>r.sheetArchived).length,2)
 assert.ok(rows.every(r=>!r.sheetArchived))
 rows[0].updated='2026-12-30'
 assert.deepEqual(sheetVisibility(rows,false),rows)
})
