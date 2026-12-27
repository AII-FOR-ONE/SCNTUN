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
 const spring=pace*(2.6+3.6*run)*step*step+lift
 const breath=1.35*sin(clock*3.2)*(1-pace)
 const lean=dir*pace*(.065+.09*run)
 const swing=pace*step
 oval(0,-1,59-lift*.57,6,soft(0,-1,55,[0,"#40134254"],[1,"#46205b00"]))
 at(0,-48-spring,lean,()=>{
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
     const twist=side*.12+raised*(1.92+.24*sin(clock*14))-dir*swing*side*(.78+.3*run)
     at(side*27+dir*5-6*raised,-14+raised*6,twist,()=>{
       oval(0,13,12.5,21,fluff(-4,8,28),"#e78fb5",.95)
       if(raised>.4){
         oval(0,21,5,4,"#ff90b3")
         for(const x of [-5,0,5])oval(x,27-abs(x)*.6,1.8,2,"#ff90b3")
       }
     },front?1:.94,1)
   }
   if(abs(dir)>.53&&wave<.02)paw(-near)
   at(0,0,0,()=>{
     path("M-32 -24 C-53 12 -36 39 0 40 C36 41 54 12 32 -24 Q0 -49 -32 -24",fluff(-8,-8,57),"#e68bb2",1)
     oval(dir*17,9,22-abs(dir)*5,23,soft(dir*17,4,29,[0,"#fffbef"],[.7,"#ffece1"],[1,"#ffdfdf00"]))
   },1,1+breath*.013)
   if(abs(dir)<=.52)foot(-near)
   foot(near)
   if(wave<.02){
     if(abs(dir)<=.53)paw(-near)
     paw(near)
   }else paw(1)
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
   if(wave>=.02)paw(-1)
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
       at(x,-21,0,()=>{
         oval(0,0,5.65,6.1,band(0,-5,0,6,[0,"#331d2d"],[.53,"#140d19"],[1,"#553145"]),mud,.7)
         oval(1.6+look*.75,-2.4,1.72,1.6,"#fff")
         oval(-2,1.9,.72,.72,"#ffcedc")
       },1-.16*side*yaw,1-blink*.94)
     }
     at(dx,-17,0,()=>path("M-3.9 1L0 -2L3.9 1",null,mud,2.65))
     at(dx*.65+22,-44,.09,()=>{
       star(0,0,5.2,4,cream);oval(2,-8,1.55,1.55,cream);oval(6,-5,1.15,1.15,cream)
     })
     c.restore()
   },1,1+.009*sin(clock*3)-.026*pace*cycle*cycle)
 })
}

function playFriend(lane){
 const canvas=document.createElement("canvas")
 const c=canvas.getContext("2d")
 if(!c)return
 lane.append(canvas)
 const reduced=matchMedia("(prefers-reduced-motion: reduce)")
 let w,h,size,dpr,visible=false,raf=0,last=0,clock=0,phase=0
 let place=.73,speed=0,face=-.25,look=0,aim=0,greet=-10,goal=.15,wait=1.5,lap=0
 let run=0,tilt=0,wave=0,jump=0
 const goals=[.15,.84,.38,.76,.11,.63]
 const {max,min,abs,sign,sin}=Math
 function draw(){
   const unit=h/204
   const x=(w-size)*place
   canvas.style.transform="translate3d("+x+"px,0,0)"
   c.setTransform(dpr,0,0,dpr,0,0)
   c.clearRect(0,0,size,h)
   c.translate(size/2,h-6*unit);c.scale(unit,unit)
   c.lineCap=c.lineJoin="round"
   const blink=Math.max(0,1-abs((clock+.52)%3.35-1.8)*10,1-abs(clock%8-2.1)*12)
   drawFriend(c,{phase,clock,face,look,tilt,wave,lift:jump,blink,run,pace:min(1,abs(speed)/(.86*h))})
 }
 function frame(now){
   raf=requestAnimationFrame(frame)
   const dt=min(.04,(now-last)*.001)
   if(dt<.013)return
   last=now;clock+=dt
   const fast=lap%3!==2
   const hi=clock-greet,curious=hi<1.65
   const approach=(a,b,k)=>a+(b-a)*(1-Math.exp(-k*dt))
   const cruising=h*(fast?1.65:.88)
   if(wait>0&&!curious){
     wait-=dt
     if(wait<=0)goal=goals[lap%goals.length]
   }
   const distance=(goal-place)*(w-size)
   const desired=wait>0||curious?0:sign(distance)*min(cruising,abs(distance)*6)
   speed=approach(speed,desired,13)
   if(wait<=0&&!curious&&abs(distance)<1.8&&abs(speed)<12){
     wait=lap%2?1.8:2.6;lap++;speed=0
   }
   place=max(0,min(1,place+speed*dt/max(w-size,1)))
   const moving=min(1,abs(speed)/(.77*h))
   phase+=dt*abs(speed)/h*9.3
   run=approach(run,fast?moving:0,8)
   face=approach(face,curious?aim*.36:sign(speed)*.93*moving,8)
   look=approach(look,curious?aim:sin(clock*2.3)*.38,9)
   tilt=approach(tilt,(1-moving)*(curious?.17:(lap%2?-.13:.115)*sin(clock*2)),7)
   wave=approach(wave,curious&&hi>.23&&hi<1.32||wait>1.35&&lap%2?1:0,10)
   jump=hi<.42?sin(hi/.42*Math.PI)*16:0
   draw()
 }
 function point(e){
   if(!visible||reduced.matches)return
   const rect=canvas.getBoundingClientRect(),dx=e.clientX-rect.left-rect.width/2
   if(abs(dx)<size*.85&&e.clientY>rect.top-24&&e.clientY<rect.bottom+18){
     aim=max(-1,min(dx/size*2,1))
     if(clock-greet>1.9)greet=clock
   }
 }
 function refresh(){
   cancelAnimationFrame(raf)
   if(!visible||document.hidden)return
   w=lane.clientWidth;h=lane.clientHeight
   if(!w||!h)return
   size=Math.floor(h*.92);dpr=min(3,window.devicePixelRatio||1)
   canvas.width=Math.ceil(size*dpr);canvas.height=Math.ceil(h*dpr)
   canvas.style.width=size+"px";canvas.style.height=h+"px"
   if(reduced.matches){face=-.14;tilt=.11;speed=0;wave=0;jump=0;clock=0;run=0;look=0}
   draw()
   if(!reduced.matches){last=performance.now();raf=requestAnimationFrame(frame)}
 }
 const ro=new ResizeObserver(refresh)
 const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()})
 ro.observe(lane);io.observe(lane)
 document.addEventListener("visibilitychange",refresh)
 reduced.addEventListener("change",refresh)
 window.addEventListener("pointerdown",point,{passive:true})
 window.addEventListener("pointermove",point,{passive:true})
 return ()=>{
   ro.disconnect();io.disconnect();cancelAnimationFrame(raf);canvas.remove()
   reduced.removeEventListener("change",refresh)
   document.removeEventListener("visibilitychange",refresh)
   window.removeEventListener("pointerdown",point)
   window.removeEventListener("pointermove",point)
 }
}

function CouncilFriend({hero=false,route,theme}){
 const ref=Qt.useRef(null)
 Qt.useLayoutEffect(()=>{
   if(theme==="mourning")return
   if(hero)return playFriend(ref.current)
   const heading=document.querySelector("#main .page-title, #main .info-hero, #main .console-banner")
   if(!heading)return
   const lane=document.createElement("div")
   lane.className="friend-lane"
   lane.setAttribute("aria-hidden","true")
   heading.after(lane)
   const stop=playFriend(lane)
   return ()=>{stop?.();lane.remove()}
 },[hero,route,theme])
 return hero&&theme!=="mourning"?Qt.createElement("div",{className:"friend-lane friend-cover",ref,"aria-hidden":true}):null
}

export function mascot97(source){
 const swap=(key,replacement)=>{
   if(source.split(key).length!==2)throw Error("Unexpected mascot anchor "+key)
   source=source.replace(key,()=>replacement)
 }
 const marker="function CouncilSky({theme,hero=false,preview=false})"
 swap(marker,[drawFriend,playFriend,CouncilFriend].map(f=>f.toString()).join("\n")+"\n"+marker)
 const sky='a&&A.jsx(CouncilSky,{theme:E}),'
 swap(sky,sky+'a&&A.jsx(CouncilFriend,{theme:E,route:a}),')
 const cover='h(CouncilSky,{theme:GI(day||ka(),site),hero:true}),'
 swap(cover,cover+'h(CouncilFriend,{theme:GI(day||ka(),site),hero:true}),')
 return source
}
