import test from 'node:test'
import assert from 'node:assert/strict'
import {puzzleRules} from './puzzle.mjs'
import {createVoices,guideCue} from './voice.mjs'
import {readFileSync} from 'node:fs'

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
test('Voice cues resolve to recorded clips for every topic, replay and game outcome',()=>{
  const clips=JSON.parse(readFileSync(new URL('./voice/cues.json',import.meta.url)))
  for(const topic of ['guest','home','poll','feedback','school-map','academic','news','calendar','other']){
    for(const repeat of [true,false])assert.ok(clips[guideCue(topic,repeat)])
  }
  for(const id of ['ready','perfect','done','great','amazing','wow'])assert.ok(clips[id])
  for(const {audioId} of Object.values(clips)){
    const data=readFileSync(new URL('./voice/'+audioId+'.mp3',import.meta.url))
    assert.equal(data[0],255)
    assert.ok(data.length>1500&&data.length<15000)
  }
})
test('Missing exact narration plays the bundled clip. Old events never interrupt replay.',()=>{
  const players=[]
  globalThis.window={Audio:class {
    constructor(){players.push(this)}
    play(){this.onplaying();return Promise.resolve()}
    pause(){}
    load(){}
    removeAttribute(){}
  }}
  globalThis.Audio=window.Audio
  const speech=createVoices({hi:'clip'})()
  try{
    speech.play('hi',1.15,'https://example.invalid/hi.mp3')
    const oldEnd=players[0].onended
    players[0].onerror()
    assert.equal(players[1].src,'data:audio/mpeg;base64,clip')
    assert.equal(players[1].playbackRate,1.15)
    oldEnd()
    assert.ok(speech.sounding)
    speech.stop()
    assert.ok(!speech.busy)
  }finally{delete globalThis.Audio;delete globalThis.window}
})
