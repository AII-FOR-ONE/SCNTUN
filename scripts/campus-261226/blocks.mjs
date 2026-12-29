// Standalone, untimed line puzzle. The build embeds this function alongside drawFriend.
export function companionRoom(hit,box,close,refresh){
 const dialog=document.createElement("dialog")
 dialog.className="sc-room"
 dialog.setAttribute("aria-labelledby","room-heading")
 dialog.innerHTML=`
 <div class="room-top"><strong id="room-heading">เล่นกับน้องสภา</strong><b class="wallet"></b><button type="button" aria-label="ปิด" data-close>×</button></div>
 <div class="room-body">
 <div class="room-side">
 <div class="port"><canvas width="480" height="420" aria-hidden="true"></canvas></div>
 <div class="tabs"><button data-tab="game">ต่อบล็อก</button><button data-tab="closet">ตู้เสื้อผ้า</button><button data-tab="options">ตั้งค่า</button></div>
 </div>
 <div class="room-page">
 <div data-panel="game">
 <div class="tally"><b></b><span></span></div>
 <div class="puzzle"><div class="sea-board" role="group" aria-label="กระดาน 7 คูณ 7"></div>
 <div class="no-moves" hidden>ไม่มีที่วางแล้ว<button>เล่นรอบใหม่</button></div></div>
 <div class="pieces" role="group" aria-label="เลือกบล็อก"></div>
 <div class="play-tip" role="status"></div>
 </div>
 <div data-panel="closet" hidden><strong>ชุดของน้อง</strong><div class="outfits"></div>
 <div class="try-on"></div><button class="wear"></button></div>
 <div data-panel="options" hidden><strong>เสียงและเครื่องประดับ</strong>
 <label><input type="checkbox">เปิดเสียงน้องและเสียงเชียร์</label>
 <label class="voice-pace">ความเร็วเสียง<select><option value="0.85">ช้าลง</option><option value="1">ปกติ</option><option value="1.15">เร็วขึ้น</option></select></label>
 <div class="room-style"><button data-style="plain">แบบเดิม</button><button data-style="bow">โบชมพู</button><button data-style="bloom">ดอกไม้</button><button data-style="star">ดาวคู่</button></div>
 <p>วางบล็อกได้ช่องละ 1 แต้ม เต็มแถวหรือคอลัมน์ได้อีกเส้นละ 20 แต้ม เคลียร์หลายเส้นพร้อมกันได้โบนัส</p>
 <p>เกมและชุดบันทึกในเบราว์เซอร์นี้ · เสียงน้องสร้างด้วย AI · แตะน้องครั้งเดียวเพื่อฟังตามที่เลื่อน กดหยุดเสียงหรือปิดเพื่อจบ</p></div>
 <div class="storage-note" role="status"></div>
 </div></div>`
 const q=s=>dialog.querySelector(s),all=s=>[...dialog.querySelectorAll(s)]
 function get(k){try{return localStorage.getItem("sc-friend-"+k)}catch{return null}}
 function set(k,v){try{localStorage.setItem("sc-friend-"+k,v)}catch{q(".storage-note").textContent="บันทึกได้เฉพาะครั้งนี้"}}
 const speed=q("select"),voice=q("input"),reduced=matchMedia("(prefers-reduced-motion: reduce)")
 speed.value=["0.85","1.15"].includes(get("speed"))?get("speed"):"1"
 speed.onchange=()=>set("speed",speed.value)
 voice.checked=get("voice")!=="off"
 voice.onchange=()=>set("voice",voice.checked?"on":"off")
 const outfits=[["","ตามธีมเว็บ",0],["children","นักสำรวจ",90],["science","นักวิทย์",150],["songkran","สงกรานต์",220],["valentine","หัวใจ",300],["lunar","ตรุษจีน",390],["halloween","แม่มด",490],["christmas","ซานตา",600]]
 const {shapes,assist,tap,snap,place,deal}=puzzleRules()
 const fresh=()=>({board:Array(49).fill(0),score:0,tray:[2,6,1]})
 let state={...fresh(),best:0,bank:0,owned:[""],wear:""}
 const natural=v=>Number.isSafeInteger(v)&&v>=0
 try{
   const s=JSON.parse(get("puzzle-v1"))
   if(s&&[s.best,s.bank,s.score].every(natural)&&Array.isArray(s.board)&&s.board.length===49&&s.board.every(v=>natural(v)&&v<=6)
    &&Array.isArray(s.tray)&&s.tray.length===3&&s.tray.every(i=>i===-1||natural(i)&&i<shapes.length)&&s.tray.some(i=>i>=0)
    &&Array.isArray(s.owned)&&s.owned.includes("")&&s.owned.includes(s.wear)&&outfits.some(o=>o[0]===s.wear))state=s
 }catch{}
 const save=()=>set("puzzle-v1",JSON.stringify(state))
 let style=get("style")||"plain",tab="game",trial=state.wear,sel=0,drag=null,over=false,raf=0,cheer=-Infinity
 const board=q(".sea-board"),tray=q(".pieces"),tip=q(".play-tip")
 const colours=["","#fc859a","#62d4ff","#ffd26b","#a7a1ff","#52ddbe","#ff996c"]
 const colour=i=>1+i%6
 let options=[],shown,decorated=[],lastPaint=0,praise=0
 const speech=companionVoice()
 const selected=()=>options[sel]||[]
 function hint(){
   return selected()[0]
 }
 function show(move,suggested=false,blocked=-1){
   if(shown===move&&board.classList.contains("suggesting")===suggested&&blocked<0&&!board.classList.contains("miss"))return
   shown=move
   for(const n of decorated)cells[n].classList.remove("ghost","link","blocked")
   decorated=[]
   board.classList.toggle("suggesting",suggested)
   board.classList.toggle("miss",blocked>=0)
   if(blocked>=0){cells[blocked].classList.add("blocked");decorated.push(blocked)}
   if(!move)return
   for(const line of move.full)for(const n of line){
     cells[n].classList.add("link");decorated.push(n)
   }
   for(const n of move.ids){cells[n].classList.add("ghost");decorated.push(n)}
 }
 function suggest(){
   if(!over&&!drag)show(hint(),true)
 }
 function preview(n){
   if(drag||over)return
   const move=tap(selected(),n)
   show(move,false,move?-1:n)
 }
 function setFocus(n){
   for(const cell of cells)if(cell.tabIndex===0)cell.tabIndex=-1
   cells[n].tabIndex=0
 }
 const cells=state.board.map((_,j)=>{
   const el=document.createElement("button")
   board.append(el)
   el.tabIndex=j===0?0:-1
   el.onmouseenter=el.onfocus=()=>preview(j)
   el.onblur=suggest
   el.onclick=e=>{if(e.detail===0)put(tap(selected(),j))}
   el.onkeydown=e=>{
     const n={ArrowUp:j-7,ArrowDown:j+7,ArrowLeft:j-1,ArrowRight:j+1}[e.key]
     if(n===undefined)return
     e.preventDefault()
     if(!cells[n]||Math.abs(n%7-j%7)>1)return
     setFocus(n);cells[n].focus()
   }
   return el
 })
 board.onmouseleave=suggest
 function animate(el,frames,duration,delay=0){
   if(!reduced.matches&&el.animate)el.animate(frames,{duration,delay,easing:"cubic-bezier(.2,.72,.26,1)"})
 }
 function put(move){
   speech.stop()
   if(over)return
   if(!move||!selected().includes(move)){
     tip.textContent="ลองแตะช่องที่มีเส้นประได้เลย"
     suggest()
     return
   }
   const i=state.tray[sel],result=place(state.board,move,colour(i))
   show()
   const {removed,count,gain}=result
   const before=state.board
   state.board=result.board
   state.score+=gain;state.bank+=gain;state.best=Math.max(state.best,state.score)
   const cue=count>1?"amazing":["done","perfect","great"][praise%3]
   if(count){
     cheer=performance.now();set("stars","yes")
     if(count===1)praise++
   }
   state.tray[sel]=-1
   if(state.tray.every(i=>i<0))state.tray=deal(state.board)
   save();render()
   for(const n of move.ids)if(!removed.includes(n)){
     animate(cells[n],[{transform:"scale(.76)"},{transform:"scale(1.08)",offset:.57},{transform:"scale(1)"}],215)
   }
   for(const n of removed){
     const tint=colours[before[n]||colour(i)]
     animate(cells[n],[{background:tint,transform:"scale(1)"},{background:"#fff9dc",transform:"scale(1.05)",offset:.25},
       {background:tint,transform:"scale(.64)",offset:.6},{transform:"scale(1)"}],355,Math.abs(n%7-move.cx)*18+Math.abs(Math.floor(n/7)-move.cy)*18)
   }
   animate(q(".tally b"),[{transform:"scale(1)"},{transform:"scale(1.1)"},{transform:"scale(1)"}],280)
   tip.textContent=(count?"เคลียร์ "+count+" เส้น! ":"")+"+"+gain+" แต้ม"+(over?" · จบรอบแล้ว":count?" · เก่งมากเลย":" · แตะเส้นประเพื่อวางต่อ")
   if(count&&voice.checked){
     const points=tip.textContent
     tip.textContent=companionLines[cue].text
     speech.play(cue,Number(speed.value),()=>{tip.textContent=points})
   }
   if(over)q(".no-moves button").focus({preventScroll:true})
 }
 function pick(idx){
   if(!options[idx]?.length)return
   speech.stop();sel=idx
   for(const [n,el] of slots.entries())el.setAttribute("aria-pressed",String(sel===n))
   board.style.setProperty("--preview",colours[colour(state.tray[sel])])
   if(!board.contains(document.activeElement))setFocus(hint().ids[0])
   suggest()
   tip.textContent="แตะช่องเส้นประ หรือเลือกจุดอื่นบนกระดาน"
 }
 // Cache the grid for the duration of a single gesture. No layout reads on move.
 function begin(e,idx){
   if(e.button!==0||!e.isPrimary||over||drag)return
   if(idx!==undefined)pick(idx)
   // Child bounds can still be animating from a previous clear.
   const rect=board.getBoundingClientRect(),css=getComputedStyle(board)
   const gap=parseFloat(css.columnGap),pad=parseFloat(css.paddingLeft)
   const step=(rect.width-2*pad+gap)/7
   if(step<=0)return
   const source=e.currentTarget
   source.setPointerCapture(e.pointerId)
   drag={source,id:e.pointerId,fromTray:idx!==undefined,x:e.clientX,y:e.clientY,step,rect,
     left:rect.left+rect.width/2-step*3,top:rect.top+rect.height/2-step*3,scroll:dialog.scrollTop}
   if(!drag.fromTray)track(e)
 }
 function track(e){
   if(!drag||e.pointerId!==drag.id)return
   const {step,left,top,fromTray}=drag
   if(fromTray&&!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
   drag.moved=true
   const x=(e.clientX-left)/step,y=(e.clientY-top+dialog.scrollTop-drag.scroll)/step
   const n=x>=-.5&&x<6.5&&y>=-.5&&y<6.5?Math.round(x)+7*Math.round(y):-1
   const {rect}=drag
   const inside=Math.abs((x-3)*step)<=rect.width/2&&Math.abs((y-3)*step)<=rect.height/2
   drag.move=inside?(fromTray?snap(selected(),x,y):tap(selected(),n)):undefined
   board.classList.toggle("aiming",fromTray)
   show(drag.move,false,drag.move?-1:n)
 }
 function cancel(e){
   if(!drag||(e&&e.pointerId!==drag.id))return
   const {source,id}=drag
   drag=null
   if(source.hasPointerCapture(id))source.releasePointerCapture(id)
   board.classList.remove("aiming");suggest()
 }
 function release(e){
   if(!drag||e.pointerId!==drag.id)return
   track(e)
   const {move,moved}=drag
   cancel()
   if(moved)put(move)
 }
 function bind(target,idx){
   target.onpointerdown=e=>begin(e,idx)
   target.onpointermove=track
   target.onpointerup=release
   target.onlostpointercapture=target.onpointercancel=cancel
 }
 bind(board)
 const slots=state.tray.map((_,idx)=>{
   const b=document.createElement("button")
   tray.append(b)
   bind(b,idx)
   b.onclick=e=>{if(e.detail===0)pick(idx)}
   return b
 })
 q(".no-moves button").onclick=()=>{speech.stop();Object.assign(state,fresh());save();render();slots[0].focus()}
 function render(){
   show()
   const plan=assist(state.board,state.tray)
   options=plan.options;sel=plan.first;over=sel<0
   q(".wallet").textContent="★ "+state.bank+" แต้ม"
   q(".tally b").textContent="คะแนน "+state.score
   q(".tally span").textContent="สูงสุด "+state.best
   q(".no-moves").hidden=!over
   tip.textContent=over?"จบรอบแล้ว แต้มยังอยู่ครบ":"แตะเส้นประหรือลากให้เต็มแถวหรือแนวตั้ง"
   cells.forEach((el,j)=>{
     el.style.backgroundColor=colours[state.board[j]]
     el.className=state.board[j]?"filled":""
     el.disabled=over
     el.setAttribute("aria-label","แถว "+(1+Math.floor(j/7))+" ช่อง "+(1+j%7)+(state.board[j]?" มีบล็อก":" ว่าง"))
   })
   slots.forEach((b,k)=>{
     const i=state.tray[k]
     b.replaceChildren();b.disabled=!options[k].length
     b.setAttribute("aria-pressed",String(k===sel))
     b.setAttribute("aria-label",i<0?"วางแล้ว":"บล็อก "+(k+1)+" จำนวน "+shapes[i].parts.length+" ช่อง")
     if(i<0)return
     const group=document.createElement("span")
     group.style.gridTemplateColumns="repeat("+shapes[i].w+",1fr)"
     for(const [x,y] of shapes[i].parts){
       const piece=document.createElement("i")
       piece.style.cssText="grid-area:"+(y+1)+"/"+(x+1)+";background:"+colours[colour(i)]
       group.append(piece)
     }
     b.append(group)
   })
   if(!over){
     board.style.setProperty("--preview",colours[colour(state.tray[sel])])
     if(!board.contains(document.activeElement))setFocus(hint().ids[0])
     suggest()
   }
 }
 const wardrobe=q(".outfits")
 const buttons=outfits.map(([id,name,price])=>{
   const btn=document.createElement("button")
   const avatar=document.createElement("canvas");avatar.width=172;avatar.height=152
   const label=document.createElement("span");label.textContent=name
   btn.append(avatar,label,document.createElement("small"));wardrobe.append(btn)
   btn.onclick=()=>{speech.stop();trial=id;shop()}
   return btn
 })
 function avatar(canvas,id,clock,joy=false){
   const c=canvas.getContext("2d")
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height)
   c.translate(canvas.width/2,canvas.height*.97);const unit=canvas.height/234;c.scale(unit,unit)
   c.lineCap=c.lineJoin="round"
   const active=canvas===hero&&!reduced.matches
   const age=clock-cheer/1000
   if(canvas===hero){
     c.save()
     for(let i=0;i<9;i++){
       const x=(i%2?1:-1)*(63+(i*19)%62),y=-31-(i*73)%173
       const d=2.5+i%3+1.45*Math.sin(2.7*clock+i)
       c.fillStyle=i%3?"#fff6db":"#ffe599"
       c.beginPath();c.moveTo(x,y-d*1.4)
       c.quadraticCurveTo(x,y,x+d,y);c.quadraticCurveTo(x,y,x,y+d*1.4)
       c.quadraticCurveTo(x,y,x-d,y);c.quadraticCurveTo(x,y,x,y-d*1.4)
       c.fill()
     }
     c.restore()
   }
   if(active&&joy){
     // Two short sprays of paper confetti. Keep the centre clear of the face.
     c.save()
     for(let i=0;i<22;i++){
       const t=(age-(i%4)*.036)/.8
       if(t<0||t>1)continue
       const side=i%2?1:-1
       const x=side*(41+(50+i%5*11)*t)
       const y=-66-(475+i%7*34)*t+590*t*t
       c.save();c.translate(x,y);c.rotate(i+t*9)
       c.globalAlpha=Math.min(1,t*8,(1-t)*4)
       c.fillStyle=colours[i%6+1]
       c.fillRect(-2,-4,4,8*Math.cos(t*13+i));c.restore()
     }
     c.restore()
   }
   drawFriend(c,{style,theme:id||hit.dataset.theme,night:!id&&dialog.classList.contains("night"),phase:0,pace:0,run:0,
    clock,face:0,look:active ? .3 : 0,tilt:.052*Math.sin(3*clock),wave:joy?1:0,
    lift:joy?13*Math.max(0,Math.sin(age*8)):0,
    blink:Math.max(0,1-Math.abs(clock%3-1)*9),groom:0,stretch:0,sleep:0,squash:0,talking:active&&speech.sounding})
 }
 function shop(){
   outfits.forEach(([id,name,price],idx)=>{
     const btn=buttons[idx]
     btn.setAttribute("aria-pressed",String(trial===id))
     avatar(btn.firstChild,id,0)
     btn.lastChild.textContent=id===state.wear?"ใส่อยู่":state.owned.includes(id)?"มีแล้ว":"★ "+price
   })
   const [,name,cost]=outfits.find(o=>o[0]===trial)
   const owned=state.owned.includes(trial),btn=q(".wear")
   q(".try-on").textContent="ลองชุด "+name
   btn.disabled=trial===state.wear||(!owned&&cost>state.bank)
   btn.textContent=trial===state.wear?"กำลังใส่":owned?"ใส่ชุดนี้":cost>state.bank?"อีก "+(cost-state.bank)+" แต้ม":"แลกและใส่ · "+cost+" แต้ม"
   draw()
 }
 q(".wear").onclick=()=>{
   const cost=outfits.find(o=>o[0]===trial)[2]
   if(!state.owned.includes(trial)){
     if(cost>state.bank)return
     state.bank-=cost;state.owned.push(trial)
   }
   state.wear=trial;cheer=performance.now();save();render();shop();refresh()
   if(voice.checked){
     q(".try-on").textContent=companionLines.wow.text
     speech.play("wow",Number(speed.value),shop)
   }
 }
 function accessories(){
   for(const el of all("[data-style]")){
     el.disabled=el.dataset.style==="star"&&get("stars")!=="yes"
     el.setAttribute("aria-pressed",String(el.dataset.style===style))
     if(el.dataset.style==="star")el.textContent=el.disabled?"ดาวคู่ · เคลียร์ 1 เส้น":"ดาวคู่"
     el.onclick=()=>{style=el.dataset.style;set("style",style);accessories();draw();refresh()}
   }
 }
 const hero=q(".port canvas")
 function tick(){
   cancelAnimationFrame(raf)
   if(!dialog.open||document.hidden||(!raf&&!hero.offsetHeight))return
   const time=reduced.matches?0:performance.now()
   if(!time||time-lastPaint>=32){
     avatar(hero,tab==="closet"?trial:state.wear,time/1000,time>0&&time-cheer<950)
     lastPaint=time
   }
   if(time)raf=requestAnimationFrame(tick)
 }
 function draw(){
   cancelAnimationFrame(raf);raf=0;lastPaint=-Infinity;tick()
 }
 function pause(){
   if(document.hidden){cancel();speech.stop()}
   draw()
 }
 function resetDrag(){cancel();draw()}
 function choose(key){
   cancel();speech.stop();tab=key;trial=state.wear
   for(const el of all("[data-tab]"))el.setAttribute("aria-pressed",String(key===el.dataset.tab))
   for(const el of all("[data-panel]"))el.hidden=key!==el.dataset.panel
   if(tab==="game")render()
   if(tab==="closet")shop()
   if(tab==="options")accessories()
   draw()
 }
 for(const btn of all("[data-tab]"))btn.onclick=()=>choose(btn.dataset.tab)
 const openBtn=document.createElement("button")
 openBtn.className="room-launch";openBtn.type="button";openBtn.textContent="ต่อบล็อก · แต่งตัว"
 openBtn.setAttribute("aria-haspopup","dialog");box.append(openBtn)
 const launch=document.querySelector("header .nav-end .sc-play")
 let back
 function open(e){
   if(dialog.open)return
   back=e.currentTarget===launch?launch:hit
   close();dialog.classList.toggle("night",box.classList.contains("night"))
   document.body.append(dialog);dialog.showModal();choose("game");refresh()
   document.dispatchEvent(new Event("sc-room-change"))
   q("[data-tab]").focus({preventScroll:true})
   if(voice.checked&&!over&&!state.score){
     tip.textContent=companionLines.ready.text
     speech.play("ready",Number(speed.value))
   }
   document.addEventListener("visibilitychange",pause)
   window.addEventListener("resize",resetDrag)
   reduced.addEventListener("change",draw)
 }
 openBtn.onclick=open
 launch?.addEventListener("click",open)
 q("[data-close]").onclick=()=>dialog.close()
 dialog.onclick=e=>{
   const r=dialog.getBoundingClientRect()
   if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
 }
 function stop(){
   cancel();speech.stop()
   document.removeEventListener("visibilitychange",pause)
   window.removeEventListener("resize",resetDrag)
   reduced.removeEventListener("change",draw)
   cancelAnimationFrame(raf);raf=0
 }
 dialog.onclose=()=>{
   stop();dialog.remove();refresh()
   document.dispatchEvent(new Event("sc-room-change"))
   if(back?.isConnected)requestAnimationFrame(()=>back.focus({preventScroll:true}))
 }
 return {get outfit(){return state.wear},get speed(){return Number(speed.value)},get style(){return style},get auto(){return voice.checked},destroy(){
   stop()
   launch?.removeEventListener("click",open)
   dialog.onclose=null;if(dialog.open){dialog.close();document.dispatchEvent(new Event("sc-room-change"))}
   dialog.remove()
 }}
}
