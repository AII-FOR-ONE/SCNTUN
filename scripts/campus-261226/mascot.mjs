// Local coordinates are in plush-toy units. +x is right, y=0 is the ground.
// Each limb has a separate stride, pivot and depth relative to the belly.
function drawFriend(c,p){
 const {phase:t,pace,run,face,look,tilt,wave,lift,blink,clock}=p
 const {sin,cos,abs,max}=Math, step=sin(t),cycle=cos(t), dir=face
 const cream="#fff4dd",berry="#c81b5c",mud="#36192d"
 function at(x,y,angle,f,sx=1,sy=1){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(sx,sy);f();c.restore()
 }
 function fill(color,stroke,width=1){
   if(color){c.fillStyle=color;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 function oval(x,y,w,h,color,stroke,width){
   c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);fill(color,stroke,width)
 }
 function path(d,color,stroke,width){
   const a=new Path2D(d)
   if(color){c.fillStyle=color;c.fill(a)}
   if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(a)}
   return a
 }
 function gradient(g,colors){
   colors.forEach(([k,v])=>g.addColorStop(k,v));return g
 }
 const soft=(x,y,r,...colors)=>gradient(c.createRadialGradient(x,y,0,x,y,r),colors)
 const band=(x,y,X,Y,...colors)=>gradient(c.createLinearGradient(x,y,X,Y),colors)
 function fluff(x,y,r){
   return soft(x,y,r,[0,"#fff1fa"],[.39,"#ffd3e8"],[.74,"#ffa9cf"],[.93,"#e987b2"],[1,"#ffbad6"])
 }
 function silk(x,y,h){
   return band(x,y,x,y+h,[0,"#ff77a6"],[.3,"#f23e7e"],[.8,berry],[1,"#9e1b54"])
 }
 function star(x,y,r,n,color){
   at(x,y,0,()=>{
     c.beginPath()
     for(let i=0;i<n*2;i++){
       const a=(i/n-.5)*Math.PI,d=r*(i%2?(n===4?.38:.55):1)
       c.lineTo(d*cos(a),d*sin(a))
     }
     c.closePath();fill(color,color,r*.21)
   })
 }
 // Each costume is anchored to the moving head and torso, not the screen.
 const {theme,night}=p, gold="#ffcf50",snow="#fffaf1"
 const palette={
   newyear:["#4553af","#272257",gold], children:["#ffbe39","#df6729","#42cfbd"],
   lunar:["#f74a41","#ac1138",gold], valentine:["#f6669c","#b6225d","#fff0e3"],
   songkran:["#35d6db","#1081b8","#ffcd4b"], motherday:["#84dafa","#3072c2",snow],
   science:["#ffffff","#a4bfec","#29a7bc"], halloween:["#7949a9","#321d59","#ff9528"],
   loykrathong:["#36be9e","#0b776f","#ffc557"], christmas:["#f3474c","#a41737",snow]
 }[theme]
 const [base,shade,trim]=palette||["#9186f7","#5447a8","#ffdf89"]
 function bloom(x,y,r,color,core){
   at(x,y,.3,()=>{
     for(let i=0;i<6;i++)at(0,0,i*Math.PI/3,()=>oval(0,-.62,.36,.52,color))
     oval(0,0,.37,.37,core)
   },r,r)
 }
 function heart(x,y,r){
   at(x,y,0,()=>path("M0 10C-22 -4 -7 -16 0 -8C7 -16 22 -4 0 10Z","#fc345e","#fff2d7",2),r,r)
 }
 function badge(x,y,r){
   at(x,y,0,()=>{
     if(theme==="valentine")heart(0,0,1.12)
     else if(theme==="motherday"||theme==="songkran"){
       path("M0 0Q-22 4 -18 -10Q-5 -12 0 0Q12 -16 18 -6Q15 6 0 0","#28ac7e")
       bloom(0,0,11,theme==="motherday"?snow:"#ff8952",gold)
     }else if(theme==="halloween"){
       path("M0 -6Q-1 -19 8 -13",null,"#9fd26d",4)
       for(const j of [-1,1,0])oval(j*6,1,7,10,j?"#ff7325":"#ffaf2f")
       path("M-8 1L-4 -4L-2 1ZM2 1L4 -4L8 1ZM-6 4Q0 6 6 4Q1 12 -6 4",shade)
     }else if(theme==="loykrathong"){
       for(const a of [-1,1,0])at(0,9,a*.82,()=>path("M0 0Q-12 -5 0 -24Q12 -5 0 0",a?"#ff77a9":"#ffcae1",cream,1.2))
       oval(0,9,12,3,gold)
     }else if(theme==="science"){
       oval(0,0,10,10,"#60dbed","#473c85",1)
       at(0,0,-.44,()=>oval(0,0,16,3.5,null,gold,3.5))
     }else if(theme==="christmas"){
       path("M0 0Q-20 2 -16 -12Q0 -12 0 0Q4 -15 18 -11Q16 3 0 0","#1a9a64")
       for(const j of [-1,1])oval(j*5,3,5,5,"#eb2944",cream,1)
     }else if(theme==="lunar"){
       path("M0 -14L14 0L0 14L-14 0Z",gold)
       oval(0,0,6,6,"#119883",cream,1.5)
     }else star(0,0,12,5,gold)
   },r,r)
 }
 function outfit(body){
   if(!palette)return
   c.save();c.clip(body)
   c.fillStyle=band(0,-20,0,37,[0,shade],[.39,base],[1,shade])
   c.fillRect(-44,-22,88,62)
   const X=dir*16
   path("M-43 19Q0 34 43 19",null,trim,theme==="christmas"?9:3)
   at(X,0,0,()=>{
     if(theme==="science"){
       path("M-16 -21L0 26L16 -21","#2682ae")
       path("M-24 -19L-16 -4L-22 0L0 26L-12 -19M24 -19L16 -4L22 0L0 26L12 -19",snow,"#7393c5",1.5)
       path("M-8 -18L0 -8L8 -18L8 5L0 -1L-8 5","#ec3a6f")
     }else if(theme==="lunar"){
       path("M0 -15V28M-10 1H10M-10 14H10",null,gold,3)
       for(const j of [-1,1])for(const k of [1,14])oval(j*9,k,3,3,gold)
     }else if(theme==="christmas"){
       path("M0 -22V25",null,cream,8)
       path("M-56 5Q0 15 56 5",null,mud,10)
       path("M-8 4H8V16H-8Z",mud,gold,3)
     }else if(theme==="loykrathong"){
       path("M-29 -21L29 23",null,gold,16)
       path("M-29 -21L29 23",null,"#ff86aa",10)
       star(0,1,7,4,cream)
     }else if(theme==="children"){
       path("M-16 -21V6H16V-21M-21 33V-4H21V33","#388ac9","#2b83c1",7)
       star(0,8,9,5,gold)
     }else if(theme==="songkran"||theme==="motherday"){
       for(const [x,y] of [[0,8],[21,0],[-22,-3],[33,18],[-31,19]])bloom(x,y,8,snow,theme==="songkran"?"#fe7e45":gold)
     }else badge(0,7,.94)
   })
   c.restore()
 }
 // The nightcap tip bends with each stride. The cuff carries the holiday pin.
 function nightcap(santa){
   const a=sin(clock*2.8)*.06+swing*.18-lean
   const cap=santa?"#f64755":"#9187ff",edge=santa?"#a6163c":"#493495"
   at(18,-88,a,()=>{
     path("M-11 -13Q40 -25 47 24L32 26Q31 6 -7 9Z",band(10,-18,20,24,[0,cap],[1,edge]),edge,1.3)
     oval(42,24,13,13,soft(39,20,18,[0,"#fff"],[.6,cream],[1,"#d1b9ee"]),edge,1)
   })
   path("M-43 -55C-41 -108 -3 -114 23 -101Q41 -93 42 -55Z",band(-20,-111,6,-53,[0,santa?"#ff96a4":"#c8baff"],[.42,cap],[1,edge]),edge,1.6)
   if(!santa){
     path("M-5 -97A14 14 0 1 0 9 -78Q-10 -76 -5 -97",gold,cream,1.2)
     star(8,-90,4,4,snow);star(-28,-77,4.3,4,snow);star(22,-83,3,4,snow)
   }
   path("M-43 -68Q-1 -62 42 -68Q53 -66 46 -51Q0 -42 -46 -51Q-52 -61 -43 -68",band(0,-68,0,-45,[0,snow],[.57,cream],[1,"#e6c7e6"]),"#b797c3",1.3)
   if(palette)badge(25,-58,.99)
 }
 function headwear(){
   const wobble=.04*sin(clock*3)+swing*.1
   if(night||theme==="christmas")return nightcap(!night&&theme==="christmas")
   if(!palette)return
   if(theme==="halloween"){
     at(-10,-69,-.17+wobble,()=>{
       path("M-29 0Q-16 -52 21 -48L12 -35L28 0Z",band(-30,0,18,-19,[0,base],[1,shade]),shade,2)
       path("M-22 -14L24 -11L25 0L-28 1",trim)
       oval(0,0,47,8,shade,base,2);badge(7,-6,1)
     })
   }else if(theme==="children"){
     path("M-39 -62C-36 -106 35 -106 39 -62Z","#40c3c6",shade,1.4)
     path("M-15 -62Q-12 -96 0 -95Q13 -95 14 -62",gold)
     oval(0,-63,43,6,"#ff6463","#bc3858",1)
     at(0,-102,wobble,()=>{
       const spin=.32+.68*abs(cos(clock*5))
       for(const i of [-1,1])oval(i*15*spin,0,16*spin,5,i===1?"#46b8ee":"#ff6767")
       oval(0,2,5,6,gold)
     })
   }else if(theme==="newyear"){
     at(-13,-73,-.18+wobble,()=>{
       path("M-24 3L0 -36L24 3Q0 13 -24 3",base,shade,1.7)
       path("M-15 -9L10 -18M-19 2L16 -7",null,gold,5)
       star(0,-36,9,5,gold)
     })
   }else if(theme==="valentine"){
     at(-24,-71,-.35+wobble,()=>{
       path("M0 0Q-31 -36 -28 -4T0 0Q29 -36 28 -4T0 0",base,shade,2)
       heart(0,0,1.12)
     })
   }else if(theme==="lunar"){
     oval(0,-90,8,8,gold,shade,2)
     path("M-33 -64Q-29 -94 0 -90Q29 -94 33 -64Z",base,shade,2)
     path("M0 -90V-67",null,gold,3)
     oval(0,-65,37,9,"#5a2247",gold,2);badge(0,-65,.82)
   }else if(theme==="songkran"){
     path("M-40 -56Q0 -62 40 -56",null,shade,6)
     for(const i of [-1,1])at(i*18,-56,-.14*i,()=>{
       oval(0,0,16,12,"#116392",trim,4)
       path("M-7 3L-1 -4 M0 5L6 -2",null,"#98edff",3)
     })
   }else if(theme==="science"){
     path("M-43 -49Q-37 -86 -26 -81M43 -49Q37 -86 26 -81",null,"#493b7e",4)
     for(const i of [-1,1])oval(i*42,-50,8,13,trim,"#413275",2)
     at(-29,-81,wobble,()=>{path("M0 0L-10 -18",null,shade,4);badge(-10,-18,1.12)})
   }else if(theme==="loykrathong"){
     path("M-42 -61Q0 -48 42 -61",null,trim,6)
     for(const i of [-1,1])badge(i*22,-63,.76)
     badge(0,-65,1.3)
   }else if(theme==="motherday"){
     path("M-40 -55Q0 -83 40 -55",null,"#5dba87",5)
     for(let i=-2;i<=2;i++)bloom(i*17,-71+i*i*3,10,snow,gold)
   }
 }
 const spring=pace*(2.6+3.6*run)*step*step+lift
 const breath=1.35*sin(clock*3.2)*(1-pace)
 const lean=dir*pace*(.065+.09*run)
 const swing=pace*step
 oval(0,-1,Math.max(15,59-lift*.16),6,soft(0,-1,55,[0,"#40134254"],[1,"#46205b00"]))
 at(0,-48-spring,lean,()=>{
   c.translate(0,48*(p.squash+.18*p.sleep));c.scale(1+p.squash*.48+p.sleep*.06,1-p.squash-.18*p.sleep+.06*p.stretch)
   // Puff tail stays behind the hip when the body turns around.
   const tail=42-100*max(0,dir)+9*max(0,-dir)
   at(tail,8+5*sin(clock*4+.6)+swing*4,-.28,()=>{
     oval(0,0,22,22,fluff(7,-8,32),"#d5769b",.85)
     oval(5,-8,14,13,soft(5,-10,14,[0,cream],[.7,"#fff3e2c9"],[1,"#fff3e200"]))
   })
   function foot(side){
     const f=side*step,forward=pace*f,high=pace*max(0,side*cycle)
     const x=side*(17-7*abs(dir))+forward*dir*(21+6*run)
     const y=36+spring-lift-high*(9+5*run)-lean*x-3*max(0,forward)
     at(x,y,-forward*dir*.48,()=>{
       oval(0,-4,14,16,fluff(-4,-10,24),"#e48bb1",.8)
       oval(1,0,9,7,"#ff98bd66")
     },1+.07*forward,1)
   }
   const near=dir>0?-1:1
   if(abs(dir)>.52)foot(-near)
   function paw(side){
     const front=side===near,raised=wave*(side===-1?1:0)
     const twist=side*(.12-2.45*p.stretch)+p.groom*(side===-1?2.85+.28*sin(clock*11):.55)+raised*(1.92+.24*sin(clock*14))-dir*swing*side*(.78+.3*run)
     at(side*(27-6*p.groom)+dir*5-6*raised,-14+raised*6-10*p.stretch-6*p.groom,twist,()=>{
       oval(0,13,12.5,21,fluff(-4,8,28),"#e78fb5",.95)
       if(raised>.4){
         oval(0,21,5,4,"#ff90b3")
         for(const x of [-5,0,5])oval(x,27-abs(x)*.6,1.8,2,"#ff90b3")
       }
     },front?1:.94,1)
   }
   if(abs(dir)>.53&&wave<.02)paw(-near)
   at(0,0,0,()=>{
     const body=path("M-32 -24 C-53 12 -36 39 0 40 C36 41 54 12 32 -24 Q0 -49 -32 -24",fluff(-8,-8,57),"#e68bb2",1)
     oval(dir*17,9,22-abs(dir)*5,23,soft(dir*17,4,29,[0,"#fffbef"],[.7,"#ffece1"],[1,"#ffdfdf00"]))
     outfit(body)
   },1,1+breath*.013)
   if(abs(dir)<=.52)foot(-near)
   foot(near)
   if(wave<.02&&!p.groom&&!p.stretch){
     if(abs(dir)<=.53)paw(-near)
     paw(near)
   }else if(!p.stretch)paw(1)
   // Two soft ends streaming from the knot.
   const wind=1-2*Math.min(1,max(0,dir*1.22)),knot=wind*30,signum=wind<0?-1:1
   for(let j=0;j<2;j++){
     at(knot,-25,(j*.32+.1-.32*run+.13*sin(clock*5-j)+.13*swing)*signum,()=>{
       const a=path("M-4 -6 Q12 2 27 -6 Q38 -11 43 -4 L42 9 Q41 13 37 12 Q20 8 8 13 L-3 9Z",silk(0,-10,24),"#aa205b",.9)
       c.clip(a);path("M30 -10L27 16 M36 -10L33 16",null,"#ffaccc",3)
     },wind||.001,1)
   }
   at(0,-32,0,()=>{
     oval(0,8,38,14,"#95326148")
     path("M-42 -4 Q-41 -15 -31 -14 Q0 -10 32 -14 Q43 -16 43 -1 Q44 11 35 12 Q1 20 -35 12 Q-44 10 -42 -4",silk(0,-11,29),"#b62261",1)
     oval(knot,1,9,12,silk(0,-12,26))
   })
   at(6+dir*20,-30,.25*swing+.07*sin(clock*3)-.28*dir*run,()=>{
     for(let j=0;j<4;j++)oval(0,j*3,2.1,2,cream,"#db8216",1)
     star(0,16,8.4,5,"#c26a14")
     star(0,15,8,5,soft(-2,12,11,[0,"#fffad0"],[.45,"#ffe250"],[1,"#ffa415"]))
   })
   if(wave>=.02&&!p.groom&&!p.stretch)paw(-1)
   at(2*dir,-38-breath,tilt-.45*lean+swing*.045,()=>{
     const shape="M-51 -30 C-50 -43 -43 -51 -39 -65 C-34 -82 -26 -88 -14 -81 Q-7 -77 -2 -72 Q0 -70 3 -73 C18 -87 30 -89 37 -71 C42 -56 49 -46 52 -32 C56 -9 44 1 24 2 Q0 5 -25 2 C-45 1 -55 -10 -51 -30Z"
     const outline=path(shape,band(-10,-85,5,5,[0,"#ffc2df"],[.34,"#ffc2e0"],[.65,"#ffd9e9"],[.88,"#ffbad4"],[1,"#df7da8"]),"#e788b4",1.2)
     c.save();c.clip(outline)
     oval(-21,-41,53,50,soft(-22,-40,48,[0,"#fff3fd88"],[1,"#fff0ff00"]))
     path("M-46 -72 Q-33 -63 -26 -69 Q-20 -73 -11 -76 L-18 -98 H-49Z M10 -77 Q19 -76 26 -70 Q32 -64 47 -69 L45 -99 H17Z",cream)
     path(shape,null,"#fff6fd72",4)
     const yaw=face*.76+look*.12,dx=29*yaw
     for(const side of [-1,1]){
       const x=dx+side*19*(1-.22*yaw*yaw)
       oval(x+side*9,-14,6.8,4.1,"#ff719d91")
       if(p.sleep>.55||p.stretch>.55||(side===-1&&p.groom>.5)){path('M'+(x-5)+' -21q5 5 10 0',null,mud,2.4);continue}
       at(x,-21,0,()=>{
         oval(0,0,5.65,6.1,band(0,-5,0,6,[0,"#331d2d"],[.53,"#140d19"],[1,"#553145"]),mud,.7)
         oval(1.6+look*.75,-2.4,1.72,1.6,"#fff")
         oval(-2,1.9,.72,.72,"#ffcedc")
       },1-.16*side*yaw,1-blink*.94)
     }
     if(p.talking){
       const h=3.2+1.45*sin(clock*23)+.8*cos(clock*15)
       oval(dx,-16,4.2,h,mud)
       oval(dx,-16+h*.47,2.9,h*.36,"#ff7d9c")
     }else at(dx,-17,0,()=>path("M-3.9 1L0 -2L3.9 1",null,mud,2.65))
     at(dx*.65+22,-44,.09,()=>{
       star(0,0,5.2,4,cream);oval(2,-8,1.55,1.55,cream);oval(6,-5,1.15,1.15,cream)
     })
     c.restore()
     headwear()
     at(-32,-48,-.32,()=>{
       if(p.style==="bow"){
         path("M0 0Q-18 -18 -14 -2Q-18 14 0 3Q18 14 14 -2Q18 -18 0 0Z","#ff549e","#bb2167",1.6)
         oval(0,0,4,5,"#ffd0e8",berry,1)
       }else if(p.style==="bloom")bloom(0,0,12,snow,gold)
       else if(p.style==="star"){
         star(0,0,12,5,cream);star(0,0,10,5,gold);star(14,-8,6,4,"#75d8ff")
       }
     })
   },1,1+.009*sin(clock*3)-.026*pace*cycle*cycle)
   if(p.groom||p.stretch)paw(-1)
   if(p.stretch)paw(1)
 })
}

// A short untimed game. Only appearance and playback preferences persist.
function companionRoom(hit,box,close,refresh){
 const dialog=document.createElement("dialog")
 dialog.className="sc-room"
 dialog.setAttribute("aria-labelledby","room-heading")
 dialog.innerHTML=`
   <div class="room-top"><strong id="room-heading">เล่นกับน้องสภา</strong><button type="button" aria-label="ปิด" data-close>×</button></div>
   <div class="star-field">
     <svg class="constellation" viewBox="0 0 300 200" aria-hidden="true">
       <path d="M25 34l56 30 70-38 44 32 73-21" stroke="white" opacity=".65" stroke-dasharray="2 4" fill="none"/>
       <g fill="white"><circle cx="25" cy="34" r="3"/><circle cx="81" cy="64" r="4"/><circle cx="151" cy="26" r="2"/><circle cx="195" cy="58" r="4"/><circle cx="268" cy="37" r="2"/>
       <path d="M55 111q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9M237 85q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9"/></g>
     </svg>
     <canvas width="520" height="420" aria-hidden="true"></canvas>
     <button type="button" class="catch-star" aria-label="เก็บดาว"><svg viewBox="0 0 50 50" aria-hidden="true"><path fill="#ffce43" stroke="white" stroke-width="3" stroke-linejoin="round" d="M25 3Q27 3 33 16L46 18Q49 19 38 31L40 45Q40 47 25 39Q10 47 10 45L12 31Q1 19 4 18L17 16Q23 3 25 3Z"/><path stroke="#783c35" stroke-width="3" stroke-linecap="round" d="M20 24v2m10-2v2"/></svg></button>
     <button type="button" class="again">เล่นอีกครั้ง</button>
   </div>
   <div class="room-score" role="status"></div>
   <div class="room-style" role="group" aria-label="เครื่องประดับ">
     <button data-style="plain">แบบเดิม</button><button data-style="bow">โบชมพู</button><button data-style="bloom">ดอกไม้</button><button data-style="star">ดาวคู่</button>
   </div>
   <label><input type="checkbox"> อ่านคำแนะนำออกเสียงเมื่อแตะน้อง</label>
   <label class="voice-pace">ความเร็วเสียง<select><option value="0.85">ช้าลง</option><option value="1">ปกติ</option><option value="1.15">เร็วขึ้น</option></select></label>`
 const q=s=>dialog.querySelector(s),field=q(".star-field"),star=q(".catch-star"),again=q(".again"),score=q(".room-score")
 const voice=q("input"),items=[...dialog.querySelectorAll("[data-style]")]
 const canvas=q("canvas"),c=canvas.getContext("2d"),reduced=matchMedia("(prefers-reduced-motion: reduce)")
 function get(k){try{return localStorage.getItem("sc-friend-"+k)}catch{return null}}
 function set(k,v){try{localStorage.setItem("sc-friend-"+k,v)}catch{}}
 let won=get("stars")==="yes",style=get("style")||"plain",count=0,animation=0,last=0,t=0,pulse=-2,x=.5,start=.5,target=.5,point=.2
 if(!items.some(b=>b.dataset.style===style)||style==="star"&&!won)style="plain"
 const speed=q("select")
 speed.value=["0.85","1.15"].includes(get("speed"))?get("speed"):"1"
 speed.onchange=()=>set("speed",speed.value)
 voice.checked=get("voice")!=="off"
 voice.onchange=()=>set("voice",voice.checked?"on":"off")
 function draw(ms){
   if(!dialog.open)return
   animation=requestAnimationFrame(draw)
   if(ms-last<25)return
   t+=Math.min(.05,(ms-last)/1000);last=ms
   const age=t-pulse,u=reduced.matches?1:Math.min(1,age/.56)
   if(reduced.matches&&age>.15){cancelAnimationFrame(animation);animation=0;return}

   x=start+(target-start)*u*u*(3-2*u)
   const lift=4*u*(1-u)*32,look=count===5?0:Math.max(-1,Math.min(1,(point-x)*3))
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,520,420)
   c.translate(260,396);c.scale(1.87,1.87);c.lineCap=c.lineJoin="round"
   canvas.style.left=(x*100)+"%"
   const clock=reduced.matches?0:t,step=Math.sin(u*Math.PI)
   drawFriend(c,{style,theme:hit.dataset.theme,night:dialog.classList.contains("night"),phase:12*u,pace:step,run:step,
     clock,face:.36*look,look,tilt:.085*Math.sin(3.5*clock),wave:age<1.45&&!reduced.matches?1:0,
     lift,blink:Math.max(0,1-Math.abs(clock%3-1)*9),groom:0,stretch:0,sleep:0,squash:0,talking:false})
 }
 function react(to){
   start=x;target=to;pulse=t
   if(!animation)animation=requestAnimationFrame(draw)
 }
 function update(){
   for(const item of items){
     item.disabled=item.dataset.style==="star"&&!won
     item.setAttribute("aria-pressed",String(item.dataset.style===style))
   }
   const done=count===5
   score.textContent=done?"ครบ 5 ดวงแล้ว! น้องติดดาวคู่ให้ดูนะ":(won?"แตะดาวให้น้องกระโดด":"เก็บดาวให้ครบ 5 ดวงเพื่อรับดาวคู่")+" · "+count+"/5"
   star.hidden=done;again.hidden=!done
   if(done)return
   const left=point>.5
   point=(left ? .14 : .68)+Math.random()*.18
   star.style.left=(point*100)+"%";star.style.top=(17+Math.random()*29)+"%"
   star.setAttribute("aria-label","เก็บดาวดวงที่ "+(count+1))
 }
 function choose(value){
   style=value;set("style",style)
   for(const item of items)item.setAttribute("aria-pressed",String(item.dataset.style===style))
   react(.5)
 }
 for(const item of items)item.onclick=()=>choose(item.dataset.style)
 star.onclick=()=>{
   const pos=point
   if(!reduced.matches&&field.animate){
     const spark=document.createElement("span")
     spark.textContent="✦";spark.style.left=star.style.left;spark.style.top=star.style.top;field.append(spark)
     spark.animate([{opacity:1,transform:"translate(-50%,-50%) scale(.4)"},{opacity:0,transform:"translate(-50%,-95%) scale(2.2)"}],420).onfinish=()=>spark.remove()
   }
   count++
   if(count===5){won=true;set("stars","yes");choose("star")}
   else react(Math.max(.28,Math.min(.72,pos)))
   update()
   if(count===5)again.focus({preventScroll:true})
 }
 again.onclick=()=>{count=0;update();react(.5);star.focus({preventScroll:true})}
 const openBtn=document.createElement("button")
 openBtn.className="room-launch";openBtn.type="button";openBtn.textContent="เล่นเก็บดาว · แต่งตัว"
 openBtn.setAttribute("aria-haspopup","dialog");box.append(openBtn)
 const launch=document.querySelector("#main .hero .sc-play")
 let back
 function open(e){
   if(dialog.open)return
   back=e.currentTarget===launch?launch:hit
   close();dialog.classList.toggle("night",box.classList.contains("night"))
   document.body.append(dialog);dialog.showModal();update();react(.5);refresh()
   star.hidden?again.focus():star.focus()
 }
 openBtn.onclick=open
 launch?.addEventListener("click",open)
 q("[data-close]").onclick=()=>dialog.close()
 dialog.onclick=e=>{
   const r=dialog.getBoundingClientRect()
   if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
 }
 dialog.onclose=()=>{
   cancelAnimationFrame(animation);animation=0;dialog.remove();refresh()
   if(back?.isConnected)requestAnimationFrame(()=>back.focus({preventScroll:true}))
 }
 return {get speed(){return Number(speed.value)},get style(){return style},get auto(){return voice.checked},destroy(){
   launch?.removeEventListener("click",open);cancelAnimationFrame(animation)
   dialog.onclose=null;if(dialog.open)dialog.close();dialog.remove()
 }}
}

// Only curated instructions are spoken. Never read a student's page or form values aloud.
function friendGuide(canvas,lane,route){
 const main=lane.closest("main")
 const selected=selector=>main?.querySelector(selector)?.textContent.trim()
 // Match the reading position at tap time. Only fixed, reviewed scripts are spoken.
 const lines={
 "guest": [
  "หน้าแรก",
  "สวัสดีค่ะ กดเข้าสู่บริการตรงนี้ แล้วใช้บัญชีโรงเรียนได้เลยนะ"
 ],
 "home": [
  "หน้าแรก",
  "วันนี้มีอะไรบ้างนะ? เลื่อนลงมาดูด้วยกันเลยค่ะ"
 ],
 "policies": [
  "บริการนักเรียน",
  "อยากทำอะไรเอ่ย? แตะรูปที่สนใจได้เลยค่ะ"
 ],
 "bulletin": [
  "ข่าวประชาสัมพันธ์",
  "อยากอ่านเรื่องไหนเอ่ย? ปัดดูข่าวแล้วแตะอ่านต่อได้เลยค่ะ"
 ],
 "events": [
  "กิจกรรมที่กำลังจะมาถึง",
  "มีกิจกรรมไหนที่อยากไปบ้าง? ลองดูวันที่ตรงนี้นะคะ"
 ],
 "survey": [
  "แบบสอบถาม",
  "มีเรื่องอยากถามค่ะ แตะแบบสอบถามที่เปิดอยู่ได้เลย"
 ],
 "calendar": [
  "ปฏิทิน",
  "วันไหนว่างบ้างนะ? ลองแตะวันที่อยากดูได้เลยค่ะ"
 ],
 "agenda": [
  "กำหนดการ",
  "ตรงนี้รวมกำหนดการไว้ให้แล้ว เช็กวันกันนะคะ"
 ],
 "feedback": [
  "แจ้งปัญหา",
  "เลือกประเภท แล้วเล่าเรื่องที่อยากให้สภาช่วยนะคะ"
 ],
 "send": [
  "ส่งเสียงถึงสภา",
  "อยากเสนอไอเดียไหมคะ? แตะส่งเรื่องถึงสภาได้เลย"
 ],
 "inbox": [
  "เรื่องของฉัน",
  "เลือกเรื่องที่เคยส่ง เพื่ออ่านคำตอบจากสภาค่ะ"
 ],
 "stats": [
  "สถิติผู้เข้าชม",
  "ฝั่งซ้ายนับเบราว์เซอร์ที่เข้ามา ส่วนฝั่งขวานับว่าเปิดหน้ากี่ครั้งค่ะ"
 ],
 "links": [
  "ลิงก์ท้ายหน้า",
  "ตรงนี้มีทางลัดกับช่องทางติดต่อ ลองแตะดูนะคะ"
 ],
 "announcements": [
  "ข่าวสภา",
  "พิมพ์คำสั้น ๆ แล้วเลือกหมวดข่าวที่อยากอ่านค่ะ"
 ],
 "news": [
  "อ่านประกาศ",
  "ดูวันที่โพสต์กับวันหมดอายุ แล้วแตะอ่านต่อค่ะ"
 ],
 "filter": [
  "ค้นหาในปฏิทิน",
  "ลองพิมพ์ชื่อกิจกรรม เพื่อหาวันจัดนะคะ"
 ],
 "directory": [
  "ทำเนียบ",
  "เลือกกลุ่มกับปี แล้วพิมพ์ชื่อที่อยากหาค่ะ"
 ],
 "council-policies": [
  "นโยบายสภา",
  "เลือกปี แล้วแตะอ่านรายละเอียดของแต่ละนโยบายค่ะ"
 ],
 "contact": [
  "ติดต่อเรา",
  "อยากคุยกับสภา แตะช่องทางที่สะดวกได้เลยค่ะ"
 ],
 "guide": [
  "วิธีใช้เว็บไซต์",
  "แตะหัวข้อที่สงสัย แล้วลองทำตามทีละขั้นนะคะ"
 ],
 "terms": [
  "ข้อกำหนด",
  "มาอ่านกติกากันค่ะ แตะเปิดได้ทีละข้อนะ"
 ],
 "pdpa": [
  "ความเป็นส่วนตัว",
  "อยากรู้ว่าเว็บเก็บอะไรบ้าง? แตะเปิดทีละข้อได้เลย"
 ],
 "admin": [
  "แผงผู้ดูแล",
  "เลือกหมวดที่อยากจัดการ แล้วเลือกสิ่งที่จะแก้ค่ะ"
 ],
 "save": [
  "แก้ไขข้อมูล",
  "ตรวจดูข้อมูลอีกที แล้วอย่าลืมกดบันทึกนะคะ"
 ],
 "pm25": [
  "ฝุ่นและอากาศ",
  "ดูค่าฝุ่นแถวโรงเรียน แล้วเช็กเวลาอัปเดตด้วยนะคะ"
 ],
 "weather": [
  "พยากรณ์อากาศ",
  "เลื่อนดูพยากรณ์ จะได้รู้ว่าต้องพกร่มไหมคะ"
 ],
 "school-map": [
  "แผนที่โรงเรียน",
  "พิมพ์ชื่ออาคารหรือเลขห้อง แล้วแตะผลค้นหาค่ะ"
 ],
 "academic": [
  "คำนวณเกรด",
  "เลือกสัดส่วนคะแนน แล้วกรอกคะแนนเก็บดูนะคะ"
 ],
 "gpa": [
  "เกรดเฉลี่ย",
  "ใส่เกรดกับหน่วยกิตของแต่ละวิชา เพื่อดูเกรดเฉลี่ยค่ะ"
 ],
 "sheet": [
  "ชีทและแบบทดสอบ",
  "เลือกชั้นกับวิชา แล้วแตะเปิดชีทได้เลยค่ะ"
 ],
 "portfolio-camp": [
  "เก็บพอร์ตเก็บค่าย",
  "ดูพอร์ตตรงนี้ หรือแตะค่ายและแข่งขันได้เลยค่ะ"
 ],
 "camp": [
  "ค่ายและแข่งขัน",
  "ค้นหาเรื่องที่ชอบ แล้วเช็กวันปิดรับสมัครนะคะ"
 ],
 "uni": [
  "มหาวิทยาลัย",
  "พิมพ์ชื่อมหาวิทยาลัยที่สนใจ แล้วแตะดูข้อมูลค่ะ"
 ],
 "saved": [
  "บันทึกไว้",
  "ตรงนี้รวมสิ่งที่เก็บไว้ แตะเปิดดูอีกครั้งได้ค่ะ"
 ],
 "community": [
  "คอมมูนิตี้",
  "แตะเลือกหมวดก่อน แล้วกดเขียนโพสต์ได้เลยค่ะ"
 ],
 "chat": [
  "ห้องพูดคุย",
  "เลือกห้องที่อยากคุย แล้วพิมพ์ข้อความได้เลยค่ะ"
 ],
 "mine": [
  "โพสต์ของฉัน",
  "มาดูกันค่ะ ว่าโพสต์ของเราผ่านการตรวจหรือยัง"
 ],
 "poll": [
  "โพล",
  "มาโหวตกันค่ะ อ่านคำถามแล้วแตะข้อที่ชอบนะ"
 ],
 "team": [
  "หาเพื่อนร่วมทีม",
  "อยากได้เพื่อนร่วมทีม ลองเขียนโพสต์ชวนดูนะคะ"
 ],
 "found": [
  "พบของ",
  "บอกว่าเก็บอะไรได้ แล้วนัดรับที่ห้องสภานะคะ"
 ],
 "lost": [
  "ของหาย",
  "บอกลักษณะของที่หาย ไม่ต้องใส่เบอร์โทรนะคะ"
 ],
 "search": [
  "ค้นหาโพสต์",
  "ลองพิมพ์คำสั้น ๆ เช่น นาฬิกา เพื่อหาโพสต์ค่ะ"
 ],
 "help": [
  "ต้องการความช่วยเหลือ",
  "ยังติดตรงไหนอยู่ไหมคะ ลองติดต่อสภาได้เลย"
 ],
 "atlas": [
  "หมุนแผนที่",
  "แตะปุ่มหมุนหรือซูม แล้วลองลากแผนที่ดูค่ะ"
 ],
 "courses": [
  "ข้อมูลอาคาร",
  "ดูข้อมูลจุดที่เลือก หรือเปิดคู่มือนักเรียนได้ค่ะ"
 ],
 "place": [
  "สถานที่เกิดเหตุ",
  "ถ้าจำได้ บอกอาคารกับชั้นที่เจอปัญหาด้วยนะคะ"
 ],
 "privacy": [
  "ก่อนส่งเรื่อง",
  "อ่านว่าใครเห็นเรื่องนี้ได้ แล้วค่อยส่งนะคะ"
 ],
 "item": [
  "กิจกรรมที่สนใจ",
  "เปิดดูรายละเอียด หรือกดบันทึกไว้ดูก่อนก็ได้ค่ะ"
 ],
 "tab": [
  "คู่มือและข้อมูล",
  "แตะเลือกเรื่องที่อยากรู้ แล้วเปิดอ่านทีละข้อได้ค่ะ"
 ],
 "policy": [
  "รายละเอียดนโยบาย",
  "แตะอ่านรายละเอียด เพื่อดูว่าสภาจะทำอะไรบ้างค่ะ"
 ],
 "school": [
  "ข้อมูลโรงเรียน",
  "ตรงนี้มีข้อมูลโรงเรียน ลองดูที่อยู่กับช่องทางติดต่อค่ะ"
 ],
 "grade": [
  "คะแนนที่ต้องทำ",
  "ดูผลตรงนี้ ว่าต้องทำอีกกี่คะแนนถึงจะได้เกรดที่หวังค่ะ"
 ],
 "people": [
  "รายชื่อ",
  "ดูชื่อกับหน้าที่ของแต่ละคนได้ตรงนี้เลยค่ะ"
 ],
 "post": [
  "ติดตามเรื่อง",
  "แตะเรื่องของฉัน เพื่อกลับมาดูคำตอบจากสภาค่ะ"
 ]
}
 function lesson(){
   const key=route||"home"
   const tab=selected(".pf-tabs [aria-pressed=true]")||""
   const board=selected(".board-chooser summary strong")
   const guest=!!main?.querySelector(".start-service")
   let current=key.split("/").pop()
   if(key==="home"&&guest)current="guest"
   if(key==="feedback"&&main?.querySelector(".sc-inbox"))current="inbox"
   if(key==="policies/community")
     current=({"ห้องพูดคุย":"chat","โพสต์ของฉัน":"mine","โพล":"poll","หาเพื่อนร่วมทีม":"team"})[board]||"community"
   if(key==="policies/academic"&&selected(".tabs .active")?.includes("ชีท"))current="sheet"
   if(key==="policies/portfolio-camp")
     current=tab.includes("บันทึก")?"saved":tab.includes("ค่าย")?"camp":tab.includes("มหาวิทยาลัย")?"uni":current
   if(scrollY<24)return current
   const H=window.visualViewport?.height||innerHeight
   const focus=68+(H-68)*.46
   const base=current
   let best=Infinity
   function consider(el,lesson,priority=0){
     if(!el)return
     const r=el.getBoundingClientRect(),top=Math.max(68,r.top),bottom=Math.min(H,r.bottom)
     if(r.width<1||r.right<=0||r.left>=innerWidth||bottom-top<24)return
     const score=Math.max(top-focus,focus-bottom,0)+Math.abs((top+bottom)/2-focus)*.08-priority
     if(score<best&&score<H*.29){best=score;current=lesson}
   }
   const one=(selector,name,priority)=>consider(document.querySelector(selector),name,priority)
   const many=(selector,name,priority)=>main?.querySelectorAll(selector).forEach(n=>consider(n,name,priority))
   one("footer .visit-stats","stats")
   one("footer .footer-grid,footer .guest-info","links")
   one("footer .school-band","links")
   if(key==="home"){
     one("main .hero",guest?"guest":"home")
     one("main .student-hub","policies")
     one("main .bulletin","bulletin")
     one("main .sc-portal-links","send")
     one(".sc-portal-links a:last-child,.council-contact button:last-child","post",10)
     for(const n of main?.querySelectorAll(".section-title")||[]){
       const heading=n.querySelector("h2")?.textContent||""
       const name=heading.includes("กิจกรรม")?"events":heading.includes("แบบสอบถาม")?"survey":
         heading.includes("ปฏิทิน")?"calendar":heading.includes("แจ้งปัญหา")?"send":null
       if(name)consider(n.parentElement,name)
     }
   }else{
     one("main .page-title,main .info-hero,main .console-banner,main .cm-head",base)
     if(key==="announcements"){
       one(".journal-search","announcements")
       one(".journal-list","news")
     }
     if(key==="policies"){
       one("main .policies","policies")
       many(".policies .policy","policies")
     }
     if(key==="calendar")one("main .filters","filter")
     if(key==="policies/academic"){
       one(".grade-panels>.panel:first-child","academic")
       one(".grade-output","grade",14)
       one(".grade-panels>.panel:nth-child(2)","gpa")
       many(".sheet-links,.quiz-choices","sheet")
     }
     if(key==="policies/pm25"){
       one(".sc-index","pm25")
       one(".sc-weather .sky","weather")
     }
     if(key==="policies/school-map"){
       one(".cm-stage","atlas")
       one(".cm-source","courses",12)
     }
     if(key==="policies/portfolio-camp"){
       one(".pf-tabs",base)
       one(".pf-shelf",base)
       if(tab.includes("ค่าย"))one(".pf-grid","item",14)
     }
     if(key==="policies/community"){
       one(".board-chooser",base)
       one(".board-heading",board==="ของหาย"?"lost":board==="พบของ"?"found":base)
       one(".board-search","search",12)
     }
     if(key==="feedback"){
       one(".report-fields","feedback")
       one(".incident-where","place",15)
       one(".sc-desk form aside","privacy",12)
       one(".sc-inbox","inbox")
     }
     if(key==="admin"){
       one(".console-grid>nav","admin")
       one(".workspace","save")
     }
     if(key==="contact"){
       one("main .panel.t0","school")
       one("main .panel.t4","send")
       one("main .social","contact")
     }
     if(key==="directory")one(".people","people")
     if(key==="council-policies")one(".scPolicy-board","policy")
     if(["guide","pdpa","terms"].includes(key)){
       one("main .info-nav","tab")
       many("main .info-chapter",key)
       one("main .assistance","help")
     }
   }
   one("main .calendar-layout>.panel:first-child","calendar",6)
   one("main .calendar-layout>.panel:nth-child(2)","agenda",10)
   return current
 }
 // Memory is per page. Replay keeps the same sentence; reopening offers a next step.
 const asked=new Set()
 const followUp={
   home:"เลื่อนมาถึงส่วนไหน แตะหนูตรงนั้นได้เลยนะคะ",
   guest:"ถ้าอยากอ่านข่าวก่อน เลื่อนลงไปที่ข่าวประชาสัมพันธ์ได้เลยค่ะ",
   policies:"ถ้าอยากหาค่าย ให้แตะการ์ดพอร์ตและค่ายนะคะ",
   bulletin:"ถ้าหาข่าวไม่เจอ แตะดูข่าวทั้งหมด แล้วพิมพ์คำที่จำได้ค่ะ",
   announcements:"ยังหาไม่เจอเหรอคะ? ลองเลือกทุกหมวดแล้วค้นหาอีกทีนะ",
   news:"อ่านจบแล้ว แตะกากบาทเพื่อกลับมาดูข่าวอื่นค่ะ",
   calendar:"อยากดูเดือนอื่น ลองแตะลูกศรข้างชื่อเดือนนะคะ",
   agenda:"ถ้าอยากดูวันอื่น ลองแตะวันที่ในปฏิทินนะคะ",
   stats:"เปิดหลายหน้าจากเครื่องเดิม ยอดเปิดหน้าก็เพิ่มได้นะคะ",
   send:"ถ้าเคยส่งไปแล้ว แตะเรื่องของฉันเพื่อดูคำตอบค่ะ",
   feedback:"บอกแค่สิ่งที่เกิดขึ้น ไม่ต้องใส่เบอร์โทรในรายละเอียดนะคะ",
   gpa:"วิชาที่มีหน่วยกิตเยอะ จะมีผลกับเกรดเฉลี่ยมากขึ้นค่ะ",
   academic:"เลื่อนลงอีกนิด หนูมีที่ให้ลองคำนวณเกรดเฉลี่ยด้วยค่ะ",
   "school-map":"อยากดูใกล้กว่านี้ แตะปุ่มบวกเพื่อซูมได้ค่ะ",
   community:"ถ้าเคยลงประกาศไว้ ลองเปิดหมวดโพสต์ของฉันนะคะ",
   camp:"สนใจรายการไหน กดบันทึกไว้กลับมาดูได้นะคะ",
   pm25:"เลื่อนลงมาดูพยากรณ์แถวโรงเรียนต่อได้เลยค่ะ",
   admin:"ลองเปิดวิธีใช้ของหมวดนี้ก่อนแก้ข้อมูลได้นะคะ"
 }
 function hint(point,tip){
   if(point==="events"&&main.querySelector(".section-title + .council-empty")&&!main.querySelector(".activities"))
     return "ตอนนี้ยังไม่มีกิจกรรมค่ะ ลองดูวันสำคัญในปฏิทินข้างล่างนะคะ"
   if(point==="bulletin"&&!main.querySelector(".bulletin .journal-item"))
     return "ยังไม่มีข่าวใหม่ค่ะ ประกาศจากสภาจะมาอยู่ตรงนี้นะคะ"
   if(point==="bulletin"&&main.querySelectorAll(".bulletin .journal-item").length===1)
     return "มีข่าวหนึ่งเรื่องค่ะ แตะอ่านต่อเพื่อดูรายละเอียดนะคะ"
   if(point==="send"&&main.querySelector(".start-service"))return "แตะส่งเรื่องถึงสภา แล้วเข้าสู่ระบบก่อนเขียนนะคะ"
   if(point==="news"&&!main.querySelector(".journal-item"))return "ไม่เจอข่าวเลยค่ะ ลองค้นด้วยคำสั้นลงนะคะ"
   if(point==="portfolio-camp"&&main.querySelector(".pf-empty"))return "ตรงนี้ยังไม่มีพอร์ตค่ะ ลองเปิดค่ายและแข่งขันก่อนได้นะ"
   if(point==="directory"&&main.querySelector(".empty"))return "ยังไม่เจอรายชื่อค่ะ ลองเปลี่ยนกลุ่มหรือปีที่เลือกนะคะ"
   if(point==="council-policies"&&main.querySelector(".scPolicy-empty"))return "ยังไม่มีนโยบายของปีนี้ค่ะ ลองเลือกปีอื่นนะคะ"
   if(asked.has(point)&&followUp[point]){asked.delete(point);return followUp[point]}
   asked.add(point)
   return tip
 }
 const hit=document.createElement("button"),box=document.createElement("section")
 const id="sc-mascot-tip"
 hit.className="sc-talk";hit.type="button";hit.hidden=true
 hit.setAttribute("aria-label","ถามน้องสภาว่าหน้านี้ใช้ยังไง")
 hit.setAttribute("aria-expanded","false");hit.setAttribute("aria-controls",id)
 hit.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4m5-9v14m6-11v8m5-6v4"/></svg>'
 box.id=id;box.hidden=true;box.lang="th"
 box.setAttribute("aria-label","น้องสภาแนะนำหน้านี้")
 box.innerHTML='<div><strong></strong><button type="button" class="dismiss-tip" aria-label="ปิดคำแนะนำ"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button></div><p></p><div><button class="read-tip" type="button"></button><small role="status"></small></div>'
 const title=box.querySelector("strong"),words=box.querySelector("p"),read=box.querySelector(".read-tip"),notice=box.querySelector("small")
 // Only match a recording when its transcript matches exactly, including second hints.
 const recordings=new Map([])
 let player=null
 const synth=window.speechSynthesis
 words.id=id+"-text";read.setAttribute("aria-describedby",words.id)
 let utterance,guard,started=false,holding=false,anchorX=0,anchorY=0,head=0
 let session,context,alternate=false,scrollOrigin=0
 const help=document.createElement("button")
 help.type="button";help.className="sound-help";help.textContent="ไม่ได้ยินเสียง?"
 read.after(help)
 help.onclick=()=>{
   alternate=true
   end()
   status("ปิดโหมดเงียบ เช็กหูฟัง แล้วแตะฟังอีกครั้งพร้อมกดเพิ่มเสียงนะคะ")
 }
 function status(message=""){
   notice.textContent=message
   help.hidden=!!message
   if(!box.hidden)position()
 }
 function label(busy){
   read.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(busy?
     '<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>':
     '<path d="M4 9h4l5-4v14l-5-4H4zM17 9q3 3 0 6M20 6q5 6 0 12"/>')+'</svg>'+(busy?'หยุดเสียง':'ฟังอีกครั้ง')
 }
 function thaiVoices(){
   try{
     return synth.getVoices().filter(v=>/^th(?:[-_]|$)/i.test(v.lang))
       .sort((a,b)=>{
         const score=v=>Number(v.localService)*2+Number(/premium|enhanced|natural|คุณภาพสูง/i.test(v.name))
         return score(b)-score(a)
       })
   }catch{return []}
 }
 // Allow the browser to populate its voice list before the first gesture.
 if(synth)thaiVoices()
 function startAudio(){
   // Ask WebKit for media playback only during this user-initiated guide.
   try{
     const audio=navigator.audioSession
     if(audio?.type==="auto"){
       audio.type="playback"
       session=audio
     }
   }catch{}
   // A soft bubble pop makes the media output audible even before speech starts.
   try{
     const AudioEngine=window.AudioContext||window.webkitAudioContext
     if(!AudioEngine)return
     context=new AudioEngine()
     if(context.state!=="running")context.resume().catch(()=>{})
     const t=context.currentTime,osc=context.createOscillator(),gain=context.createGain()
     osc.frequency.setValueAtTime(410,t)
     osc.frequency.exponentialRampToValueAtTime(965,t+.084)
     gain.gain.setValueAtTime(0,t)
     gain.gain.linearRampToValueAtTime(.065,t+.012)
     gain.gain.exponentialRampToValueAtTime(.0001,t+.115)
     osc.connect(gain);gain.connect(context.destination)
     osc.start(t);osc.stop(t+.12)
   }catch{}
 }
 function end(cancel=true){
   clearTimeout(guard)
   const audio=player
   player=null
   if(audio){
     audio.onplaying=audio.onwaiting=audio.onpause=audio.onended=audio.onerror=null
     audio.pause()
     audio.removeAttribute("src")
     audio.load()
   }
   const old=utterance
   utterance=null;started=false
   if(old&&cancel)synth.cancel()
   try{context?.close().catch(()=>{})}catch{}
   context=null
   try{if(session?.type==="playback")session.type="auto"}catch{}
   session=null
   label(false)
 }
 function unavailable(message){
   end();alternate=true
   status(message||"ลองแตะฟังอีกครั้ง หรือเช็กเสียงภาษาไทยในเครื่องนะคะ")
 }
 function speak(){
   end();status()
   const file=recordings.get(words.textContent)
   if(!file||alternate||!window.Audio)return speakDevice()
   const audio=player=new Audio()
   const fallback=()=>{
     if(player!==audio)return
     end()
     speakDevice()
   }
   label(true)
   audio.onplaying=()=>{
     if(player!==audio)return
     clearTimeout(guard);started=true
   }
   audio.onwaiting=()=>{if(player===audio){started=false;clearTimeout(guard);guard=setTimeout(fallback,5500)}}
   audio.onpause=()=>{if(player===audio)started=false}
   audio.onended=()=>{if(player===audio)end(false)}
   audio.onerror=fallback
   guard=setTimeout(fallback,5500)
   try{
     audio.src=file;audio.playbackRate=room.speed
     audio.play()?.catch(fallback)
   }catch{fallback()}
 }
 function speakDevice(){
   if(!synth||!window.SpeechSynthesisUtterance)return unavailable("เปิดหน้านี้ใน Safari หรือ Chrome เพื่อฟังเสียงนะคะ")
   try{
     const voices=thaiVoices(),retryVoice=alternate
     const voice=voices[retryVoice?1:0]
     alternate=false
     // Keep connected Thai phrases together. Only break at a question or greeting.
     const script=words.textContent.replace(/[“”]/g,"").replace(/ ๆ/g,"ๆ")
     const parts=retryVoice?[script]:script.split(/(?<=สวัสดีค่ะ|[?!])\s+/u)
     const queue=parts.map((text,i)=>{
       const line=new SpeechSynthesisUtterance(text)
       line.lang="th-TH"
       if(voice)line.voice=voice
       const opening=i===0&&parts.length>1
       line.pitch=retryVoice?1:opening?1.16:1.08
       line.rate=room.speed*(opening?1.03:text.length>55 ? .96 : .99)
       line.volume=1
       line.onstart=()=>{
         if(utterance!==queue)return
         started=true
         clearTimeout(guard)
         guard=setTimeout(()=>{if(utterance===queue)end()},25000)
       }
       line.onend=()=>{
         if(utterance!==queue)return
         started=false
         if(i===queue.length-1)end(false)
       }
       line.onerror=e=>{
         if(utterance===queue)unavailable(["voice-unavailable","language-unavailable"].includes(e.error)?
           "เลือกเสียงภาษาไทยในการตั้งค่าเครื่อง แล้วแตะฟังอีกครั้งนะคะ":"")
       }
       return line
     })
     utterance=queue
     label(true)
     guard=setTimeout(()=>{if(utterance===queue)unavailable()},4500)
     startAudio()
     if(synth.paused)synth.resume()
     // Queue both phrases during the gesture, including on mobile Safari.
     for(const line of queue)if(utterance===queue)synth.speak(line)
   }catch{unavailable()}
 }
 function position(){
   const view=window.visualViewport,L=view?.offsetLeft||0,T=view?.offsetTop||0
   const W=view?.width||innerWidth,H=view?.height||innerHeight
   const w=box.offsetWidth,h=box.offsetHeight
   const above=anchorY-head-h-12>T+68||anchorY+12+h>T+H
   const left=Math.max(L+10,Math.min(L+W-w-10,anchorX-w/2))
   const top=Math.max(T+8,Math.min(T+H-h-8,above?anchorY-head-h-12:anchorY+12))
   box.style.left=left+"px";box.style.top=top+"px"
   box.style.setProperty("--tip-x",Math.max(20,Math.min(w-20,anchorX-left))+"px")
   box.classList.toggle("below",!above)
 }
 function close(focus=false){
   holding=false
   if(box.hidden)return
   end();box.hidden=true;hit.setAttribute("aria-expanded","false")
   if(focus)hit.focus({preventScroll:true})
 }
 function ask(e){
   holding=false
   if(!box.hidden){close();return}
   const point=lesson()
   box.dataset.topic=point
   const [name,tip]=lines[point]||lines.guide
   title.textContent=name;words.textContent=hint(point,tip)
   box.hidden=false;hit.setAttribute("aria-expanded","true")
   scrollOrigin=window.scrollY;alternate=false
   if(room.auto)speak()
   else{status();help.hidden=true;label(false);read.lastChild.textContent="ฟังคำแนะนำ"}
   position()
   if(e.detail===0)read.focus({preventScroll:true})
 }
 function outside(e){
   if(!hit.contains(e.target)&&!box.contains(e.target))close()
 }
 function key(e){if(e.key==="Escape"&&!box.hidden)close(true)}
 function release(){holding=false}
 function hide(){if(document.hidden)close()}
 function place(x,y,h,air,hidden,width=46){
   if(hidden){hovered=false;hit.hidden=true;close();return}
   hit.hidden=false
   const moved=anchorX!==x||anchorY!==y-air||head!==h*.92
   anchorX=x;anchorY=y-air;head=h*.92
   if(moved&&!box.hidden)position()
   hit.style.transform="translate3d("+(x-Math.max(width/2,h*.33))+"px,"+(anchorY-head)+"px,0)"
   hit.style.width=Math.max(width,h*.66)+"px";hit.style.height=Math.max(46,head)+"px"
 }
 function dark(on){box.classList.toggle("night",on)}
 let hovered=false
 hit.onpointerenter=e=>{hovered=e.pointerType==="mouse"}
 hit.onpointerleave=()=>{hovered=false}
 hit.onpointerdown=()=>{holding=true}
 hit.onclick=ask
 read.onclick=()=>(player||utterance)?end():speak()
 box.querySelector(".dismiss-tip").onclick=()=>close(true)
 const room=companionRoom(hit,box,close,()=>canvas.dispatchEvent(new Event("dress")))
 document.body.append(hit,box)
 const listeners=[[document,"pointerdown",outside],[document,"pointerup",release],[document,"pointercancel",release],
   [document,"keydown",key],[document,"visibilitychange",hide],[window,"pagehide",()=>close()],
   [window,"resize",()=>{if(!box.hidden)position()}],
   [window,"scroll",()=>{hovered=false;if(Math.abs(window.scrollY-scrollOrigin)>20)close()}]]
 for(const [el,event,fn] of listeners)el.addEventListener(event,fn,{passive:true})
 return {place,dark,close,get style(){return room.style},set theme(value){hit.dataset.theme=value},get open(){return !box.hidden},get held(){return holding||hovered||document.activeElement===hit&&hit.matches(":focus-visible")},
   get talking(){return started},
   destroy(){room.destroy();close();hit.remove();box.remove()
     for(const [el,event,fn] of listeners)el.removeEventListener(event,fn)
   }}
}

// The companion keeps a short, per-mount memory. All positions are viewport
// coordinates at the feet. The reserved lane is still home at the top of the page.
function playFriend(lane,theme,route){
 const canvas=document.createElement("canvas"),c=canvas.getContext("2d")
 if(!c)return
 const {abs,min,max,hypot,sin,cos,exp,PI,random,sign}=Math
 const clamp=(a,b,v)=>max(a,min(b,v))
 const reduce=matchMedia("(prefers-reduced-motion: reduce)"),vv=window.visualViewport
 const ui='a,button,input,select,textarea,label,summary,video,iframe,[role="button"],[role="link"],[contenteditable="true"],[role="tab"]'
 const page=lane.closest(".page")
 let night=!!page?.classList.contains("dark")
 canvas.setAttribute("aria-hidden","true")
 canvas.className="council-companion";canvas.dataset.action="watch"
 document.body.append(canvas)
 const guide=friendGuide(canvas,lane,route)
 guide.theme=theme
 const side=188,dpr=min(3,devicePixelRatio||1)
 canvas.width=canvas.height=Math.ceil(side*dpr)
 const pick=values=>values[Math.floor(random()*values.length)]
 let view,home,x,y,tx,ty,height,scale,free=false,dirty=true
 let last=0,raf=0,now=0,phase=0,pace=0,face=-.18,tilt=0,look=0,wave=0
 let mode="watch",since=0,until=1.35,after="",previous="",tired=0
 let touch=null,attention=0,eyeX=0,call=null,affection=0
 let scrolled=0,lastScroll=-10,rest=0,scrollTop=window.scrollY,burst=0
 let retry=0,lastFollow=-2,excursion=false,recheck=0,leap=-5,duration=.46,hop=0,checkAt=0,quiet=false,blocked=false
 function act(name,seconds){
   mode=name;since=now;until=now+seconds
   canvas.dataset.action=name
 }
 function jump(amount,seconds=.46){
   if(now-leap<duration)return
   hop=amount;leap=now;duration=seconds
 }
 function measure(){
   const r=lane.getBoundingClientRect(),W=vv?.width||innerWidth,H=vv?.height||innerHeight
   const L=vv?.offsetLeft||0,T=vv?.offsetTop||0
   const bottom=T+H-16,top=T+min(165,H*.45)
   view={left:L+27,right:L+W-35,top,bottom,W,H}
   home={left:r.left+r.height*.49,right:r.right-r.height*.49,y:r.bottom-1,height:r.height}
   const button=lane.parentElement.querySelector(".sc-play")
   if(button)home.left=Math.min(home.right,Math.max(home.left,button.getBoundingClientRect().right+r.height*.54))
   if(x===undefined){
     x=tx=home.left+(home.right-home.left)*.73
     y=ty=home.y;height=home.height
   }
   const away=window.scrollY>12||excursion||home.y>bottom+12
   if(away!==free){
     free=away
     if(!away){blocked=false;act("return",1);jump(32);call=null}
     else scrolled=1
   }
   dirty=false
 }
 // Reserve the full tap target, including the badge. Read actual text rectangles
 // instead of assuming that empty space in a card belongs to its label.
 function cost(X,Y){
   const seen=new Set(),l=X-24,r=X+33,t=Y-57
   let weight=0
   for(const dx of [-21,0,19,30])for(const dy of [-50,-29,-7]){
     const node=document.elementsFromPoint(X+dx,Y+dy).find(el=>!el.closest(".sc-talk,#sc-mascot-tip"))
     if(!node||seen.has(node))continue
     seen.add(node)
     if(node.closest(ui+',header,dialog,.cm-stage,.grade-row,.month,.pf-qr'))return 1000
     if(node.closest('img,svg,canvas,picture,.journal-art'))weight+=60
     for(const child of node.childNodes){
       if(child.nodeType!==3||!child.textContent.trim())continue
       const range=document.createRange();range.selectNodeContents(child)
       if(Array.from(range.getClientRects()).some(b=>b.left<r&&b.right>l&&b.top<Y&&b.bottom>t))return 300
     }
   }
   return weight
 }
 function target(X,Y){
   const {left,right,top,bottom}=view
   if(!free){
     tx=clamp(home.left,home.right,X);ty=home.y;blocked=false;return
   }
   // Search the two margins, preferring the previous side over crossing the text.
   const first=X<(left+right)/2?left:right,other=first===left?right:left
   const ideal=clamp(top,bottom,Y)
   let best=Infinity
   for(const col of [first,other]){
     const penalty=col===first?0:98
     for(const off of [0,64,-64,128,-128,196,-196,264,-264,332,-332,-410,410,-502,502,-620]){
       const b=ideal+off,distance=abs(off)*.08+penalty
       if(b<top||b>bottom||distance>=best)continue
       const score=cost(col,b)+distance
       if(score<best){best=score;tx=col;ty=b}
       if(best===0)break
     }
     if(best<98)break
   }
   blocked=best>=300
 }
 function move(name,X,Y,next){
   target(X,Y);after=next;act(name,4)
 }
 function settle(name){
   const seconds={watch:1.7,wave:1.25,love:1.65,play:1.8,sleep:6,rest:3,peek:2.5,groom:2.4,stretch:2.1}
   act(name,seconds[name]+random()*.48)
   if(name==="love"||name==="play")jump(name==="play"?25:16,.43)
 }
 function decide(){
   const {left,right,top,bottom}=view
   if(call){
     const near=hypot(call.x-x,call.y-y+height*.43)<height*.82
     const {x:X,y:Y}=call;call=null
     if(near){
       affection=min(4,affection+1)
       settle(affection>1?"love":"wave");jump(20);return
     }
     if(Y<home.y-home.height||Y>home.y+home.height){excursion=window.scrollY<=12;free=true}
     move("come",X,Y+28,"love");jump(26);return
   }
   if(free&&scrolled){
     const down=scrolled>0
     if(now-lastFollow>.47||now-lastScroll>.15){
       lastFollow=now
       const rightSide=x>(left+right)*.5
       const X=rightSide?right:left
       const Y=bottom-(down?52:116)
       move("follow",X,Y,"watch")
       jump(min(26,10+burst*.07),.41)
       burst=0;scrolled=0
     }
     return
   }
   if(now<until)return
   if(now-lastScroll<.38){settle("watch");return}
   if(tired>2.7||now-rest>28){
     tired=0;rest=now;settle("sleep");return
   }
   // When someone is reading, stay at the edge. Alternate quiet gestures.
   const choices=(free?["peek","stretch","rest","groom","watch","wave"]:
     ["wander","run","play","rest","stretch","peek","groom"]).filter(k=>k!==previous)
   const next=pick(choices);previous=next
   if(next!=="run"&&next!=="wander"){settle(next);return}
   const a=home.left,b=home.right
   const X=clamp(a,b,x+(x<(a+b)/2?1:-1)*min(410,(b-a)*(.38+.47*random())))
   const Y=home.y
   move(next,X,Y,pick(["watch","wave","rest"]))
 }
 function paint(air,squash,sleep){
   const unit=height/(theme==="halloween"||theme==="newyear"?218:204)
   canvas.style.transform="translate3d("+(x-side/2)+"px,"+(y-side+2)+"px,0)"
   c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,side,side)
   c.translate(side/2,side-3);c.scale(unit,unit)
   c.lineCap=c.lineJoin="round"
   const elapsed=now-since
   const blink=max(sleep,1-abs((now+.52)%3.35-1.8)*10,1-abs(now%8-2.1)*12)
   const blend=max(0,min(1,elapsed*3,(until-now)*3))
   const stretch=mode==="stretch"?blend:0,groom=mode==="groom"?blend:0
   drawFriend(c,{style:guide.style,stretch,groom,talking:guide.talking,theme,night,phase,clock:now,face,look,tilt,wave,lift:air/unit,blink,run:clamp(0,1,pace*1.5-.5),pace,squash,sleep})
   if(guide.open)return
   const heart=mode==="love",dream=mode==="sleep"
   if(heart||dream||mode==="play"){
     c.translate(0,-160-air/unit)
     for(let i=0;i<(heart?3:2);i++){
       const f=dream?(elapsed*.46+i*.52)%1:(elapsed-i*.24)*.95
       if(f<=0||f>=1)continue
       c.save();c.globalAlpha=sin(f*PI)
       c.translate((i%2?-1:1)*(48+f*12+sin(f*6)*7),-f*62)
       const k=.68+sin(f*PI)*.46;c.scale(k,k)
       c.lineWidth=3;c.strokeStyle="#fff"
       c.fillStyle=heart?"#ff4184":dream?"#6477cf":"#ffbd2e"
       const shape=new Path2D(heart?"M0 12 C-29 -6 -8 -19 0 -8 C9 -19 28 -6 0 12Z":dream?"M-8 -11H9V-6L-2 6H9V11H-9V6L2 -6H-8Z":"M0 -15Q2 -2 13 0Q2 2 0 15Q-2 2 -13 0Q-2 -2 0 -15")
       c.stroke(shape);c.fill(shape);c.restore()
     }
   }
 }
 // For particularly dense pages the free gap between header controls is the dock.
 function dock(){
   const logo=document.querySelector("header .brand")?.getBoundingClientRect()
   const first=document.querySelector("header .find-trigger,header .mode")?.getBoundingClientRect()
   const gap=first&&logo?first.left-logo.right:0
   const inBar=gap>=33&&gap<400
   const X=inBar?logo.right+gap/2:view.right,Y=inBar?logo.bottom-1:view.bottom-5
   const before=[x,y,height]
   x=X;y=Y;height=inBar?48:50
   canvas.style.opacity="1"
   canvas.classList.toggle("in-bar",inBar)
   guide.place(X,Y,height,0,false,inBar?min(46,gap-1):46)
   paint(0,0,0)
   ;[x,y,height]=before
 }
 function frame(ms){
   raf=0
   if(document.hidden)return
   if(dirty||now<.95||now>=recheck){measure();recheck=now+.48}
   if(reduce.matches){
     if(free){
       if(canvas.parentNode!==document.body)document.body.append(canvas)
       canvas.hidden=!!document.querySelector('dialog[open],header .expanded,header .opened,header details[open],[aria-modal="true"]:not([hidden])')
       if(canvas.hidden)guide.place(0,0,0,0,true)
       else dock()
       return
     }
     canvas.classList.remove("in-bar")
     if(canvas.parentNode!==lane){
       lane.append(canvas)
       height=home.height;face=-.14;look=0;wave=0;tilt=.08;pace=0;phase=0
       canvas.hidden=false;canvas.style.opacity="1"
     }
     height=home.height;paint(0,0,0)
     const r=lane.getBoundingClientRect()
     guide.place(r.left+r.width*.71,r.bottom,height,0,r.bottom<65||r.top>innerHeight||!!document.querySelector('dialog[open],header .expanded,header .opened'))
     canvas.style.transform="translate3d("+(lane.clientWidth*.71-side/2)+"px,"+(height-side)+"px,0)"
     return
   }
   if(canvas.parentNode!==document.body){
     document.body.append(canvas);last=ms-16
   }
   raf=requestAnimationFrame(frame)
   const dt=min(.05,(ms-last)*.001)
   if(dt<.014)return
   last=ms;now+=dt
   if(now>=checkAt){
     checkAt=now+.14
     quiet=!!document.querySelector('dialog[open],header .expanded,header .opened,header details[open],[aria-modal="true"]:not([hidden])')||
       !!document.activeElement?.matches('input,select,textarea,[contenteditable="true"]')||(vv?.scale||1)>1.1
     if(!quiet&&free&&!guide.open&&now-lastScroll>.16&&now>=retry&&(blocked||cost(tx,ty)>25)){
       target(tx,ty);retry=now+.6
     }
   }
   canvas.hidden=quiet||view.W<130||view.H<220
   if(canvas.hidden){guide.place(0,0,0,0,true);return}
   if(!blocked||!free||now-lastScroll<.14)canvas.classList.remove("in-bar")
   const approach=(a,b,k)=>a+(b-a)*(1-exp(-k*dt))
   if(!free){
     ty=home.y;tx=clamp(home.left,home.right,tx);blocked=false
     if(now<1.1&&mode==='watch'){x=tx=home.left+(home.right-home.left)*.73;y=ty}
   }
   if(guide.open||(guide.held&&now-lastScroll>.25)){
     if(!guide.open)return
     if(mode!=="guide"){
       act("guide",1);leap=-5;tx=x;ty=y;rest=now;call=null
     }
     face=approach(face,0,12);look=0;pace=0;wave=approach(wave,now-since<.62?1:0,11)
     tilt=.09*sin(4*now)
     canvas.style.opacity="1"
     if(blocked&&free){dock();return}
     guide.place(x,y,height,0,false);paint(0,0,0);return
   }
   if(mode==="guide"){rest=now;settle(blocked?"wave":"love")}
   decide()
   const age=now-since,dx=tx-x,dy=ty-y,d=hypot(dx,dy)
   const chasing=["come","follow","return"].includes(mode)
   const running=chasing||mode==="run"
   const speed=chasing?max(380,d*5.8):height*(running?2.55:.96)
   const dist=min(speed*dt,d*(1-exp(-dt*(chasing?11:8))))
   if(d>0){x+=dx/d*dist;y+=dy/d*dist}
   x=clamp(view.left,view.right,x)
   if(free)y=clamp(min(view.top,home.y>0?home.y:view.top),view.bottom+12,y)
   height=approach(height,free?clamp(51,58,view.W*.135):home.height,8)
   if(d<2&&["come","return","follow","run","wander"].includes(mode)){
     settle(mode==="return"?"watch":after)
   }
   if(mode==="play"&&age>.62&&age<.75)jump(33,.54)
   if(!free&&lane.classList.contains("friend-cover"))x=clamp(home.left,home.right,x)
   const u=clamp(0,1,(now-leap)/duration)
   const air=hop*4*u*(1-u)
   const squash=.14*max(0,1-abs(now-leap-duration-.045)*11)
   const sleep=mode==="sleep"?min(1,age*2,max(0,(until-now)*2)):0
   const motion=min(1,dist/dt/height)
   pace=approach(pace,motion*(running?1:.63),13)
   phase+=min(dt*22,dist/height*10)
   tired+=dist/height*.073
   const watching=attention>now
   const peek=mode==="peek"?sin(age*2.55):0
   const focus=watching?clamp(-1,1,(eyeX-x)/100):peek||sin(now*1.8)*.35
   face=approach(face,abs(dx)>3?sign(dx)*.9*motion:focus*.38,9)
   look=approach(look,focus,8)
   wave=approach(wave,mode==="wave"||mode==="love"?1:0,10)
   tilt=approach(tilt,.27*peek+sleep*.28+(1-pace)*(watching?focus*.18:.125*sin(now*2))+.09*sin(u*PI*2),9)
   const moving=free&&(now-lastScroll<.14||d>5||scrolled!==0)
   canvas.style.opacity=moving?".25":"1"
   if(blocked&&!moving){
     // A dense screen with no spare corner: dock in the navigation bar.
     dock();return
   }else guide.place(x,y,height,air,moving)
   paint(air,squash,sleep)
 }
 function refresh(){
   dirty=true;checkAt=0
   if(document.hidden){cancelAnimationFrame(raf);raf=0;return}
   if(!raf)raf=requestAnimationFrame(frame)
 }
 function scroll(){
   const delta=window.scrollY-scrollTop;scrollTop=window.scrollY
   if(delta){
     lastScroll=now;burst+=abs(delta);scrolled=sign(delta);excursion=false;rest=now;tired=min(tired,1.6)
     if(window.scrollY<=12){scrolled=0;burst=0}
     if(abs(delta)>3)touch=null
   }
   refresh()
 }
 function down(e){
   touch=e.isPrimary?{x:e.clientX,y:e.clientY,id:e.pointerId,time:e.timeStamp}:null
 }
 function up(e){
   const tap=touch;touch=null
   if(!tap||tap.id!==e.pointerId||e.timeStamp-tap.time>530||e.button!==0||
      hypot(tap.x-e.clientX,tap.y-e.clientY)>10||quiet||reduce.matches||
      e.target.closest(ui+',header,dialog,[aria-modal=true]'))return
   call=tap;attention=now+2;eyeX=tap.x;rest=now;scrolled=0
 }
 function gaze(e){
   if(guide.open||guide.held||e.pointerType!=="mouse"||quiet||reduce.matches)return
   eyeX=e.clientX;attention=now+1.2
   if(hypot(x-eyeX,y-height*.43-e.clientY)<height*.5&&now-since>1.4&&mode!=="wave"){
     settle("wave");jump(10);rest=now
   }
 }
 const listeners=[[canvas,"dress",refresh],[window,"pointerdown",down],[window,"pointerup",up],[window,"pointermove",gaze],
    [window,"scroll",scroll],[window,"resize",refresh],[document,"visibilitychange",refresh],
    [reduce,"change",refresh],[vv,"resize",refresh],[vv,"scroll",refresh]]
 for(const [node,event,fn] of listeners)node?.addEventListener(event,fn,{passive:true})
 function wardrobe(){
   night=!!page?.classList.contains("dark")
   guide.dark(night)
   canvas.dataset.outfit=theme
   canvas.dataset.night=String(night)
   refresh()
 }
 const modeObserver=new MutationObserver(wardrobe)
 if(page)modeObserver.observe(page,{attributes:true,attributeFilter:["class"]})
 const observer=new ResizeObserver(refresh)
 observer.observe(lane);observer.observe(page||lane)
 wardrobe()
 return ()=>{
   guide.destroy();modeObserver.disconnect();observer.disconnect();cancelAnimationFrame(raf);canvas.remove()
   for(const [node,event,fn] of listeners)node?.removeEventListener(event,fn)
 }
}

function CouncilFriend({hero=false,route,theme}){
 const ref=Qt.useRef(null)
 Qt.useLayoutEffect(()=>{
   if(theme==="mourning")return
   if(hero)return playFriend(ref.current,theme)
   const heading=document.querySelector("#main .page-title, #main .info-hero, #main .console-banner, #main .cm-head")
   if(!heading)return
   const lane=document.createElement("div")
   lane.className="friend-lane"
   lane.setAttribute("aria-hidden","true")
   heading.after(lane)
   const stop=playFriend(lane,theme,route)
   return ()=>{stop?.();lane.remove()}
 },[hero,route,theme])
 return hero&&theme!=="mourning"?Qt.createElement("div",{className:"friend-lane friend-cover",ref,"aria-hidden":true}):null
}

export function mascot97(source,recordings=[]){
 const seen=new Set()
 for(const {text,file} of recordings){
   if(typeof text!=="string"||!text.trim()||seen.has(text)||typeof file!=="string"||
     !/^https:\/\/pub-cf2942af0b924250bed0728cf15c4623\.r2\.dev\/mascot\/[a-z0-9_-]+\.(mp3|m4a|wav)$/.test(file))
     throw Error("Invalid mascot recording or duplicate transcript")
   seen.add(text)
 }
 const swap=(key,replacement)=>{
   if(source.split(key).length!==2)throw Error("Unexpected mascot anchor "+key)
   source=source.replace(key,()=>replacement)
 }
 const marker="function CouncilSky({theme,hero=false,preview=false})"
 const guide=friendGuide.toString().replace("new Map([])",()=>`new Map(${JSON.stringify(recordings.map(({text,file})=>[text,file]))})`)
 swap(marker,[drawFriend,companionRoom,guide,playFriend,CouncilFriend].join("\n")+"\n"+marker)
 const sky='a&&A.jsx(CouncilSky,{theme:E}),'
 swap(sky,sky+'a&&A.jsx(CouncilFriend,{theme:E,route:a}),')
 const cover='h(CouncilSky,{theme:GI(day||ka(),site),hero:true}),'
 swap(cover,cover+'h(CouncilFriend,{theme:GI(day||ka(),site),hero:true}),')
 return source
}
