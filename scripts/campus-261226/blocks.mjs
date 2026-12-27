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
 <label><input type="checkbox">อ่านคำแนะนำเมื่อแตะน้อง</label>
 <label class="voice-pace">ความเร็วเสียง<select><option value="0.85">ช้าลง</option><option value="1">ปกติ</option><option value="1.15">เร็วขึ้น</option></select></label>
 <div class="room-style"><button data-style="plain">แบบเดิม</button><button data-style="bow">โบชมพู</button><button data-style="bloom">ดอกไม้</button><button data-style="star">ดาวคู่</button></div>
 <p>วางบล็อกได้ช่องละ 1 แต้ม เต็มแถวหรือคอลัมน์ได้อีกเส้นละ 20 แต้ม เคลียร์หลายเส้นพร้อมกันได้โบนัส</p>
 <p>เกมและชุดบันทึกในเบราว์เซอร์นี้</p></div>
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
 const outfits=[["","ตามธีมเว็บ",0],["children","นักสำรวจ",30],["science","นักวิทย์",70],["songkran","สงกรานต์",100],["valentine","หัวใจ",140],["lunar","ตรุษจีน",180],["halloween","แม่มด",220],["christmas","ซานตา",280]]
 const shapes=["1","11","111","1111","1/1","1/1/1","11/11","10/11","01/11","11/01","111/010","011/110","10/10/11","111/111/111"].map(pattern=>{
   const rows=pattern.split("/")
   return {w:rows[0].length,h:rows.length,parts:rows.flatMap((row,y)=>[...row].flatMap((v,x)=>v==="1"?[[x,y]]:[]))}
 })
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
 let style=get("style")||"plain",tab="game",trial=state.wear,sel=0,drag=null,over=false,raf=0,cheer=0
 const board=q(".sea-board"),tray=q(".pieces"),tip=q(".play-tip")
 const colours=["","#fc859a","#62d4ff","#ffd26b","#a7a1ff","#52ddbe","#ff996c"]
 const colour=i=>1+i%6
 const coords=(i,start)=>{
   if(i<0||start<0)return []
   const {w,h,parts}=shapes[i]
   if(start%7+w>7||Math.floor(start/7)+h>7)return []
   return parts.map(([dx,dy])=>start+dy*7+dx)
 }
 const valid=ids=>ids.length>0&&ids.every(j=>!state.board[j])
 const fits=i=>i>=0&&state.board.some((_,j)=>valid(coords(i,j)))
 const rows=Array.from({length:7},(_,y)=>Array.from({length:7},(_,x)=>7*y+x))
 const lines=[...rows,...rows.map((_,x)=>rows.map(row=>row[x]))]
 const cells=state.board.map((_,j)=>{
   const el=document.createElement("button")
   board.append(el)
   el.tabIndex=j===0?0:-1
   el.onmouseenter=el.onfocus=()=>preview(j)
   el.onblur=()=>preview(-1)
   el.onclick=()=>put(j)
   el.onkeydown=e=>{
     const n={ArrowUp:j-7,ArrowDown:j+7,ArrowLeft:j-1,ArrowRight:j+1}[e.key]
     if(n===undefined)return
     e.preventDefault()
     if(cells[n]){el.tabIndex=-1;cells[n].tabIndex=0;cells[n].focus()}
   }
   return el
 })
 board.onmouseleave=()=>preview(-1)
 function preview(j){
   if(over)return
   const i=state.tray[sel],ids=coords(i,j),ok=valid(ids)
   for(const el of board.querySelectorAll(".ghost,.blocked"))el.classList.remove("ghost","blocked")
   board.style.setProperty("--preview",colours[colour(i)])
   for(const n of ids)cells[n].classList.add(ok?"ghost":"blocked")
 }
 function put(j){
   const i=state.tray[sel],ids=coords(i,j)
   if(over)return
   if(!valid(ids)){tip.textContent="ตรงนี้วางไม่ได้ ลองเลือกช่องว่างอื่นนะ";return}
   preview(-1)
   for(const n of ids)state.board[n]=colour(i)
   const full=lines.filter(line=>line.every(n=>state.board[n]))
   for(const n of new Set(full.flat())){
     state.board[n]=0
     if(!reduced.matches)cells[n].animate([{background:"#fff",transform:"scale(1.08)"},{transform:"scale(.4)",opacity:.2}],300)
   }
   const count=full.length,gain=ids.length+20*count+10*count*(count-1)
   state.score+=gain;state.bank+=gain;state.best=Math.max(state.best,state.score)
   if(count){cheer=performance.now();set("stars","yes")}
   state.tray[sel]=-1
   if(state.tray.every(i=>i<0))state.tray=Array.from({length:3},()=>Math.floor(Math.random()*shapes.length))
   save();render()
   tip.textContent=(count?"เคลียร์ "+count+" เส้น! ":"")+"+"+gain+" แต้ม"+(count?" · เก่งมากเลย":"")
 }
 const slots=state.tray.map((_,idx)=>{
   const b=document.createElement("button")
   tray.append(b)
   function pick(){
     sel=idx
     for(const [n,el] of slots.entries())el.setAttribute("aria-pressed",String(sel===n))
     tip.textContent="แตะช่องซ้ายบนของตำแหน่งที่อยากวาง"
   }
   b.onpointerdown=e=>{
     if(e.button!==0||!e.isPrimary||over||drag)return
     pick()
     drag={x:e.clientX,y:e.clientY,id:e.pointerId,index:-1}
     b.setPointerCapture(e.pointerId)
   }
   b.onclick=e=>{if(e.detail===0)pick()}
   function track(e){
     if(!drag||drag.id!==e.pointerId||Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<6&&!drag.moved)return
     drag.moved=true
     const r=cells[0].getBoundingClientRect(),step=cells[1].getBoundingClientRect().left-r.left
     const {w,h}=shapes[state.tray[idx]]
     const x=Math.round((e.clientX-r.left-r.width/2)/step-(w-1)/2)
     const y=Math.round((e.clientY-r.top-r.height/2-(e.pointerType==="touch"?step:0))/step-(h-1)/2)
     drag.index=x<0||x>6||y<0||y>6?-1:x+y*7
     preview(drag.index)
   }
   b.onpointermove=track
   b.onpointerup=e=>{
     if(!drag||drag.id!==e.pointerId)return
     track(e)
     const {index}=drag;drag=null;preview(-1)
     if(index>=0)put(index)
   }
   b.onlostpointercapture=b.onpointercancel=()=>{if(drag){drag=null;preview(-1)}}
   return b
 })
 q(".no-moves button").onclick=()=>{Object.assign(state,fresh());save();render();slots[0].focus()}
 function render(){
   sel=state.tray.findIndex(fits);over=sel<0
   q(".wallet").textContent="★ "+state.bank+" แต้ม"
   q(".tally b").textContent="คะแนน "+state.score
   q(".tally span").textContent="สูงสุด "+state.best
   q(".no-moves").hidden=!over
   tip.textContent=over?"จบรอบแล้ว แต้มยังอยู่ครบ":"ลากหรือแตะเลือกบล็อก แล้ววางให้เต็มแถวหรือแนวตั้ง"
   cells.forEach((el,j)=>{
     el.style.backgroundColor=colours[state.board[j]]
     el.className=state.board[j]?"filled":""
     el.disabled=over
     el.setAttribute("aria-label","แถว "+(1+Math.floor(j/7))+" ช่อง "+(1+j%7)+(state.board[j]?" มีบล็อก":" ว่าง"))
   })
   slots.forEach((b,k)=>{
     const i=state.tray[k]
     b.replaceChildren();b.disabled=!fits(i)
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
 }
 const wardrobe=q(".outfits")
 const buttons=outfits.map(([id,name,price])=>{
   const btn=document.createElement("button")
   const avatar=document.createElement("canvas");avatar.width=172;avatar.height=152
   const label=document.createElement("span");label.textContent=name
   btn.append(avatar,label,document.createElement("small"));wardrobe.append(btn)
   btn.onclick=()=>{trial=id;shop()}
   return btn
 })
 function avatar(canvas,id,clock,joy=false){
   const c=canvas.getContext("2d")
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height)
   c.translate(canvas.width/2,canvas.height*.97);const unit=canvas.height/234;c.scale(unit,unit)
   c.lineCap=c.lineJoin="round"
   drawFriend(c,{style,theme:id||hit.dataset.theme,night:!id&&dialog.classList.contains("night"),phase:0,pace:0,run:0,
    clock,face:0,look:0,tilt:.075*Math.sin(3*clock),wave:joy?1:0,lift:joy?7:0,
    blink:Math.max(0,1-Math.abs(clock%3-1)*9),groom:0,stretch:0,sleep:0,squash:0,talking:false})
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
 function draw(){
   cancelAnimationFrame(raf)
   if(!dialog.open)return
   const time=reduced.matches?0:performance.now()
   avatar(hero,tab==="closet"?trial:state.wear,time/1000,time>0&&time-cheer<950)
   if(time)raf=requestAnimationFrame(draw)
 }
 function choose(key){
   tab=key;trial=state.wear;drag=null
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
   q("[data-tab]").focus({preventScroll:true})
 }
 openBtn.onclick=open
 launch?.addEventListener("click",open)
 q("[data-close]").onclick=()=>dialog.close()
 dialog.onclick=e=>{
   const r=dialog.getBoundingClientRect()
   if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
 }
 dialog.onclose=()=>{
   cancelAnimationFrame(raf);raf=0;dialog.remove();refresh()
   if(back?.isConnected)requestAnimationFrame(()=>back.focus({preventScroll:true}))
 }
 return {get outfit(){return state.wear},get speed(){return Number(speed.value)},get style(){return style},get auto(){return voice.checked},destroy(){
   launch?.removeEventListener("click",open);cancelAnimationFrame(raf)
   dialog.onclose=null;if(dialog.open)dialog.close();dialog.remove()
 }}
}
