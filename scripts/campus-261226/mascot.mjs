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
 oval(0,-1,Math.max(15,59-lift*.16),6,soft(0,-1,55,[0,"#40134254"],[1,"#46205b00"]))
 at(0,-48-spring,lean,()=>{
   c.translate(0,48*(p.squash+.18*p.sleep));c.scale(1+p.squash*.48+p.sleep*.06,1-p.squash-.18*p.sleep)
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
       if(p.sleep>.55){path('M'+(x-5)+' -21q5 5 10 0',null,mud,2.4);continue}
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

// The companion keeps a short, per-mount memory. All positions are viewport
// coordinates at the feet. The reserved lane is still home at the top of the page.
function playFriend(lane){
 const canvas=document.createElement("canvas"),c=canvas.getContext("2d")
 if(!c)return
 const {abs,min,max,hypot,sin,cos,exp,PI,random,sign}=Math
 const clamp=(a,b,v)=>max(a,min(b,v))
 const reduce=matchMedia("(prefers-reduced-motion: reduce)"),vv=window.visualViewport
 const ui='a,button,input,select,textarea,label,summary,video,iframe,[role="button"],[role="link"],[contenteditable="true"],[role="tab"]'
 const page=lane.closest(".page")
 canvas.setAttribute("aria-hidden","true")
 canvas.className="council-companion";canvas.dataset.action="watch"
 document.body.append(canvas)
 const side=158,dpr=min(3,devicePixelRatio||1)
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
   view={left:L+33,right:L+W-33,top,bottom,W,H}
   home={left:r.left+r.height*.49,right:r.right-r.height*.49,y:r.bottom-1,height:r.height}
   if(x===undefined){
     x=tx=home.left+(home.right-home.left)*.73
     y=ty=home.y;height=home.height
   }
   const away=window.scrollY>12||excursion
   if(away!==free){
     free=away
     if(!away){blocked=false;act("return",1);jump(32);call=null}
     else scrolled=1
   }
   dirty=false
 }
 // Prefer a nearby patch of clear ground. Test corners, text lines and the
 // centre, including controls on top of photos and floating action buttons.
 function cost(X,Y){
   let weight=0
   const seen=new Set()
   for(const [dx,dy] of [[0,-25],[-17,-10],[17,-10],[-16,-43],[16,-43]]){
     const node=document.elementFromPoint(X+dx,Y+dy)
     if(!node)continue
     if(node.closest('header,dialog,input,textarea,select,label,summary,[contenteditable=true]'))return 500
     const link=node.closest(ui)
     if(link){
       if(link.getBoundingClientRect().height<115)return 500
       weight+=3
     }
     if(seen.has(node))continue
     seen.add(node)
     if(node.matches('img,canvas,svg'))weight+=12
     for(const child of node.childNodes){
       if(child.nodeType!==3||!child.textContent.trim())continue
       const range=document.createRange();range.selectNodeContents(child)
       if(Array.from(range.getClientRects()).some(b=>b.left<X+22&&b.right>X-22&&b.top<Y&&b.bottom>Y-53))weight+=50
     }
   }
   return weight
 }
 function target(X,Y){
   const {left,right,top,bottom}=view
   if(!free){
     tx=clamp(home.left,home.right,X);ty=home.y;blocked=false;return
   }
   const x0=clamp(left,right,X),y0=clamp(top,bottom,Y)
   let best=Infinity
   for(const col of [x0,x0<left+90?left:right,x0-58,x0+58,left,right]){
     for(const off of [0,-54,54,-108,108,-162,162]){
       const a=clamp(left,right,col),b=clamp(top,bottom,y0+off)
       const distance=hypot(a-x0,b-y0)*.11
       if(distance>=best)continue
       const score=cost(a,b)+distance
       if(score<best){tx=a;ty=b;best=score}
       if(best===0)break
     }
     if(best===0)break
   }
   blocked=best>=500
 }
 function move(name,X,Y,next){
   target(X,Y);after=next;act(name,4)
 }
 function settle(name){
   const seconds={watch:1.7,wave:1.25,love:1.65,play:1.8,sleep:6,rest:3}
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
     if(now-lastFollow>.47){
       lastFollow=now
       const rightSide=(x>(left+right)*.5)!==(random()<.28)
       const X=(rightSide?right:left)+(rightSide?-1:1)*(4+random()*63)
       const Y=bottom-(bottom-top)*(down?.03+random()*.17:.29+random()*.19)
       move("follow",X,Y,"watch")
       jump(min(66,31+burst*.17),.48)
       burst=0;scrolled=0
     }
     return
   }
   if(now<until)return
   if(now-lastScroll<.38){settle("watch");return}
   if(tired>2.7||now-rest>28){
     tired=0;rest=now;settle("sleep");return
   }
   const choices=["wander","run","play","rest","wander"].filter(k=>k!==previous)
   const next=pick(choices);previous=next
   if(next==="play"||next==="rest"){settle(next);return}
   const a=free?left:home.left,b=free?right:home.right
   const X=clamp(a,b,x+(x<(a+b)/2?1:-1)*min(410,(b-a)*(.38+.47*random())))
   const Y=free?bottom-(bottom-top)*random()*.46:home.y
   move(next,X,Y,pick(["watch","wave","rest"]))
 }
 function paint(air,squash,sleep){
   const unit=height/204
   canvas.style.transform="translate3d("+(x-side/2)+"px,"+(y-side+2)+"px,0)"
   c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,side,side)
   c.translate(side/2,side-3);c.scale(unit,unit)
   c.lineCap=c.lineJoin="round"
   const elapsed=now-since
   const blink=max(sleep,1-abs((now+.52)%3.35-1.8)*10,1-abs(now%8-2.1)*12)
   drawFriend(c,{phase,clock:now,face,look,tilt,wave,lift:air/unit,blink,run:clamp(0,1,pace*1.5-.5),pace,squash,sleep})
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
 function frame(ms){
   raf=0
   if(document.hidden)return
   if(dirty||now<.95||now>=recheck){measure();recheck=now+.48}
   if(reduce.matches){
     if(canvas.parentNode!==lane){
       lane.append(canvas)
       height=home.height;face=-.14;look=0;wave=0;tilt=.08;pace=0;phase=0
       canvas.hidden=false;canvas.style.opacity="1"
       paint(0,0,0)
     }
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
     if(!quiet&&free&&now-lastScroll>.32&&now>=retry&&cost(tx,ty)>25){
       target(tx,ty);retry=now+.85
     }else if(blocked&&now>=retry)blocked=false
   }
   canvas.hidden=quiet||view.W<130||view.H<220
   if(canvas.hidden)return
   const approach=(a,b,k)=>a+(b-a)*(1-exp(-k*dt))
   if(!free){
     ty=home.y;tx=clamp(home.left,home.right,tx);blocked=false
     if(now<1.1&&mode==='watch'){x=tx=home.left+(home.right-home.left)*.73;y=ty}
   }
   decide()
   const age=now-since,dx=tx-x,dy=ty-y,d=hypot(dx,dy)
   const chasing=["come","follow","return"].includes(mode)
   const running=chasing||mode==="run"
   const speed=chasing?max(380,d*5.8):height*(running?2.55:.96)
   const dist=min(speed*dt,d*(1-exp(-dt*(chasing?11:8))))
   if(d>0){x+=dx/d*dist;y+=dy/d*dist}
   x=clamp(view.left,view.right,x)
   if(free)y=clamp(min(view.top,home.y>0?home.y:view.top),view.bottom+12,y)
   height=approach(height,free?clamp(54,70,view.W*.15):home.height,8)
   if(d<2&&["come","return","follow","run","wander"].includes(mode)){
     settle(mode==="return"?"watch":after)
   }
   if(mode==="play"&&age>.62&&age<.75)jump(33,.54)
   const u=clamp(0,1,(now-leap)/duration)
   const air=hop*4*u*(1-u)
   const squash=.14*max(0,1-abs(now-leap-duration-.045)*11)
   const sleep=mode==="sleep"?min(1,age*2,max(0,(until-now)*2)):0
   const motion=min(1,dist/dt/height)
   pace=approach(pace,motion*(running?1:.63),13)
   phase+=min(dt*22,dist/height*10)
   tired+=dist/height*.073
   const watching=attention>now
   const focus=watching?clamp(-1,1,(eyeX-x)/100):sin(now*1.8)*.35
   face=approach(face,abs(dx)>3?sign(dx)*.9*motion:focus*.38,9)
   look=approach(look,focus,8)
   wave=approach(wave,mode==="wave"||mode==="love"?1:0,10)
   tilt=approach(tilt,sleep*.28+(1-pace)*(watching?focus*.18:.125*sin(now*2))+.09*sin(u*PI*2),9)
   canvas.style.opacity=blocked?".34":"1"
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
   if(e.pointerType!=="mouse"||quiet||reduce.matches)return
   eyeX=e.clientX;attention=now+1.2
   if(hypot(x-eyeX,y-height*.43-e.clientY)<height*.5&&now-since>1.4&&mode!=="wave"){
     settle("wave");jump(10);rest=now
   }
 }
 const listeners=[[window,"pointerdown",down],[window,"pointerup",up],[window,"pointermove",gaze],
    [window,"scroll",scroll],[window,"resize",refresh],[document,"visibilitychange",refresh],
    [reduce,"change",refresh],[vv,"resize",refresh],[vv,"scroll",refresh]]
 for(const [node,event,fn] of listeners)node?.addEventListener(event,fn,{passive:true})
 const observer=new ResizeObserver(refresh)
 observer.observe(lane);observer.observe(page||lane)
 refresh()
 return ()=>{
   observer.disconnect();cancelAnimationFrame(raf);canvas.remove()
   for(const [node,event,fn] of listeners)node?.removeEventListener(event,fn)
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
