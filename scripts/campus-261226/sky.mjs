// Everything in a scene is drawn locally in logical pixels. No external images or fonts.
function paintSky(canvas,theme,hero){
 const ctx=canvas.getContext("2d")
 if(!ctx)return
 const reduce=matchMedia("(prefers-reduced-motion: reduce)")
 let w,h,night,seen=true,raf=0,last=0,t=1.05
 const tau=2*Math.PI,{sin,cos}=Math
 const noise=i=>{const v=sin(i*429.17+5.7)*41322;return v-Math.floor(v)}
 const paths=new Map()
 function path(d,fill,stroke,width=2){
   if(!paths.has(d))paths.set(d,new Path2D(d))
   const p=paths.get(d)
   if(fill){ctx.fillStyle=fill;ctx.fill(p)}
   if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke(p)}
 }
 function dot(x,y,r,color,ry=r){
   ctx.beginPath();ctx.ellipse(x,y,r,ry,0,0,tau);ctx.fillStyle=color;ctx.fill()
 }
 function line(x,y,X,Y,color,b=1){
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=color;ctx.lineWidth=b;ctx.stroke()
 }
 function local(x,y,s,angle,fn,alpha=1){
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(s,s)
   ctx.globalAlpha*=Math.max(0,Math.min(1,alpha));fn();ctx.restore()
 }
 function grad(x,y,X,Y,...colors){
   const g=ctx.createLinearGradient(x,y,X,Y)
   colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g
 }
 function glow(x,y,r,c){
   const g=ctx.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+"00");dot(x,y,r,g)
 }
 const white="#fffffa",ink="#26375a",gold="#ffd477",red="#d84239",mint="#44c6ac",rose="#f276a5"
 const glint="M0 -8Q1 -1 6 0Q1 1 0 8Q-1 1 -6 0Q-1 -1 0 -8Z"
 // A single arc of drifting light on the photo. Keep trails out of the
 // typography and out of themed scenes with their own large foreground art.
 function campusLights(){
   const count=w<650?14:32
   const start=w<650 ? .53:.47
   for(let i=0;i<count;i++){
     const f=(noise(i+67)+t*(.033+.022*noise(i)))%1
     const x=w*(start+noise(i+144)*(1-start)) + 11*sin(t*.44+i)
     const y=h*(1-f),k=sin(Math.PI*f)*(.7+.3*sin(i+t*1.7))
     const r=.7+noise(i+17)*1.3
     ctx.globalAlpha=.78*k
     if(i%6===0){
       glow(x,y,12,"#ffe6a851")
       local(x,y,.37+r*.21,.15*sin(i+t),()=>path(glint,"#fff4c7"))
     }else dot(x,y,r,i%3?white:"#ffc4df")
   }
   ctx.globalAlpha=1
   const u=((t+.23)%7.7)/2.45
   if(theme!=="default"||u>1||reduce.matches)return
   const X=v=>w*(1.06-v*(w<650 ? .48:.55)),Y=v=>h*(.1+.59*v**1.7)
   const tilt=Math.atan2(Y(Math.min(1,u+.02))-Y(u),X(Math.min(1,u+.02))-X(u))-Math.PI
   comet(X(u),Y(u),Math.min(1.18,w/540),Math.min(1,u*7,(1-u)*5),tilt)
   const tone=grad(X(u),Y(u),X(u-.28),Y(Math.max(0,u-.28)),white,"#ffbadea6","#a8c7ff00")
   ctx.globalAlpha=Math.min(1,u*8,(1-u)*4)
   for(let j=0;j<2;j++){
     ctx.beginPath()
     for(let i=0;i<=14;i++){
       const v=Math.max(0,u-i*.02)
       ctx.lineTo(X(v),Y(v)+j*i*.53)
     }
     ctx.strokeStyle=tone;ctx.lineWidth=j?1:2.5;ctx.stroke()
   }
   local(X(u),Y(u),1.3,.2,()=>{glow(0,0,27,"#fff1da9e");path(glint,white)})
   ctx.globalAlpha=1
 }
 function stardust(){
   for(let i=1;i<Math.min(w*.46,480);i++){
     const x=w*noise(i),y=noise(490+i)*h
     const color=night?[white,"#8ed5ff","#ffb9dc"][i%3]:["#5f86db","#349ae9","#f675ac"][i%3]
     const shimmer=.66+.31*sin(i+t*(1+noise(i)))
     local(x,y,.34+noise(i+222)*.65,0,()=>{
       if(i%17===0){glow(0,0,9,color+"55");path(glint,color)}
       else dot(0,0,.45+noise(i+13)*.95,color)
     },shimmer*(x/w<.48?.38:.9))
   }
 }
 function comet(x,y,scale,alpha,angle){
   local(x,y,scale,angle,()=>{
     const blue=night?"#469bff":"#176bdc", pink=night?"#ff82d7":"#fd5aa8"
     path("M-2 0Q20 -16 152 -16L65 0L138 19Q15 15 -2 0",grad(0,0,150,0,blue+"99",blue+"41",pink+"00"))
     path("M0 0Q40 -7 146 -6Q44 -2 0 3",grad(0,0,146,0,white,blue+"e0",blue+"00"))
     path("M0 -2Q62 1 134 7Q51 8 0 3",grad(0,0,134,0,white,pink+"c9",pink+"00"))
     path("M-3 0Q0 -5 112 0Q0 6 -3 0",grad(0,0,112,0,white,"#bcf1ffdb","#ffb5ed00"))
     local(29,0,1,0,()=>{
       ctx.scale(4,1);glow(0,0,13,blue+"66");glow(6,3,8,pink+"55")
     })
     local(1,0,.82+.23*sin(t*6),Math.sin(t*2)*.32,()=>path(glint,white))
     glow(1,0,21,blue+"bb");glow(1,0,9,"#ebfafffc");dot(1,0,5,white,2.4)
     for(let i=1;i<15;i++){
       const a=(noise(i)+t*.84)%1
       dot(a*98,(noise(113+i)-.5)*a*23,.85*(1-a)+.15,i%3?white:pink)
     }
   },alpha)
 }
 function meteors(){
   stardust()
   for(let i=0;i<3;i++){
     const u=(t/6.6+i*.333)%1
     if(u>.43)continue
     const k=(u/.43)**1.48
     comet(w*[1,.91,.8][i]-k*Math.min(228,w*.44),-14+Math.min(h,165)*k,[1.13,.81,.65][i],
       Math.min(k*7,1,(1-k)*3)*(i===2?.61:1),-.68)
   }
 }
 function sparks(x,y,r,u,c){
   const k=1-(1-u)**3
   local(x,y,r,0,()=>{
     for(let j=0;j<(w<650?28:44);j++){
       const a=j*2.4,dist=24+noise(j)*29,dy=20*u*u
       const X=cos(a)*dist,Y=sin(a)*dist
       const color=j%4?c:night?gold:"#e69632"
       const tail=k*(.69+.31*u)
       line(X*k,Y*k+dy,X*tail,Y*tail+dy*.73,color,1.2)
       dot(X*k,Y*k+dy,1.52-u,night?white:color)
       if(j%3===0&&u>.22)local(X*k,Y*k+dy,.4*(1-u),a,()=>path(glint,white))

     }
     glow(0,0,22+u*22,c+"66")
     if(u<.27)glow(0,0,31*(1-u/.27),"#fffadbcc")
   },Math.min(u*9,(1-u)*1.85))
 }
 function fireworks(){
   for(let i=0;i<3;i++){
     const u=(t/4.5+i/3)%1
     const x=w*(w<650?[.84,.61,.91]:[.847,.606,.945])[i],y=h*[.37,.56,.27][i]
     const c=[night?"#ffc168":"#ed7440",night?"#77deff":"#388fff","#f76cab"][i]
     if(u<.21){
       const Y=y+(h-y)*(1-u/.21)**2
       line(x,Y,x,Y+42,grad(x,Y,x,Y+42,c,c+"00"),2);dot(x,Y,2.4,white)
     }else sparks(x,y,Math.min(1,w/620+.14)*[1.35,1,.72][i],(u-.21)/.79,c)
   }
 }
 function candy(i){
   const c=[rose,"#49accf","#9b79ee","#f49543"][i%4]
   path("M-8 -5L-22 -12L-20 -1L-23 10L-7 5M8 -5L22 -12L20 -1L23 10L7 5",c,white,1.5)
   dot(0,0,12,white);dot(0,0,10.5,c)
   path("M-9 -5Q-6 -1 -7 8L-3 10Q-1 2 -5 -9ZM0 -10Q6 -1 3 10L7 8Q10 -1 5 -9Z",white)
 }
 function jasmine(pink=false){
   const edge=pink?"#eb7494":"#93cbbd",center=pink?"#ffd8e3":"#ebf6ef"
   for(let i=0;i<16;i++){
     local(0,0,i<8?1:.68,i*tau/8+(i<8?0:.39),()=>{
       path("M0 2C-19 -18 -2 -30 5 -21Q15 -11 0 2",grad(0,-22,0,1,white,center),edge,.65)
       path("M0 -16Q-4 -7 0 0",null,edge,.6)
     })
   }
   dot(0,0,4,pink?gold:"#cce28e")
 }
 function love(i){
   if(i%3===1)return jasmine(true)
   if(i%3===2){
     path("M-15 -21H15V21H-15Z","#703639","#572834")
     for(let a of [-12,1])for(let b of [-18,-5]){pathTile(a,b)}
     function pathTile(a,b){local(a,b,1,0,()=>path("M0 0H10V10H0Z","#ac6051","#e59973",1))}
     path("M-16 -4L16 2V22H-16Z",rose,white,1);path("M-16 -5L16 1V6L-16 0Z",gold);dot(0,12,4,white)
   }else{
     path("M0 19C-35 -4 -14 -27 0 -12C14 -27 35 -4 0 19",grad(-9,-17,8,15,"#ffacc3","#e52d69"),"#fff5fa",1.5)
     path("M-12 -6Q-12 -11 -7 -11",null,white,2.5)
   }
 }
 function dragon(){
   const a=t*.75
   const size=Math.min(1.18,w/355)
   // The turns are continuous. The head leads each segment along the same curve.
   function spine(i){
     const b=a-i*.074
     return [w*.72+Math.min(w*.154,155)*sin(b)-i*4.3*size*cos(a),h*.37+19*sin(b*2.2-i*.22)+i*1.1]
   }
   const head=spine(0)
   for(let j=25;j>0;j--){
     const [X,Y]=spine(j),r=size*(12-j*.31)
     local(X,Y,r/12,sin(a-j*.3)*.48,()=>{
       path("M-6 -8Q3 -14 7 -21L9 -4",gold,"#a54b2b",1)
       dot(0,0,13,"#a3342b");dot(0,0,12,"#ef4932");dot(0,4,9,gold)
       path("M-11 0Q0 8 11 0L10 -6Q0 1 -10 -6Z","#ff7e40")
     })
   }
   local(...head,size,.1*sin(a*2),()=>{
     ctx.scale((cos(a)<0?1:-1)*(.74+.26*Math.abs(cos(a))),1)
     path("M8 -8L25 -30L24 -20L37 -23L16 0",gold,"#a14924")
     path("M10 -12L34 -13L27 -4L42 1L25 6L32 17L3 10",red,"#aa2d24")
     path("M-19 -3Q-19 -19 2 -18Q23 -16 16 9L8 20L-24 15L-32 5Z","#ff6336","#b32b16")
     path("M-22 8Q-16 26 6 14L-12 8Z","#501d30",gold)
     dot(-6,-4,9,white);dot(-9,-4,5,ink);dot(-11,-6,1.6,white)
     path("M-18 -11Q-8 -20 7 -12L14 -17",null,gold,4)
     path("M-33 6Q-35 -6 -21 -3L-10 4L-6 10H-27Z",gold,"#c05c27");dot(-27,2,2,"#9b4229")
     path("M-17 9C-37 3 -46 37 -58 15M-10 12C-19 36 8 22 3 36",null,"#e5a531",2)
   })
 }
 function water(i){
   if(i%2){
     path("M-23 -9H15L18 3H-25ZM-15 1L-9 18H1L-3 1",mint,"#226b8c",2)
     path("M-26 -8H-10V3H-26ZM14 -10H20V4H14ZM-5 -8V-14H9V-8","#ffc049","#c47433",1.3)
     path("M-9 -16Q-9 -21 -5 -21H10Q15 -20 15 -15V-11H-9Z","#5ccdf4","#246d99")
     for(let k=0;k<5;k++){
       const p=(t*1.35+k/5)%1
       dot(22+p*44,-4-36*p+33*p*p,2.4,"#3bbaff",1.9)
     }
   }else{
     path("M-20 -3H20Q17 16 0 17Q-18 15 -20 -3",grad(-18,0,18,0,"#5c91bc",white,"#82a8cd"),"#487caa")
     dot(0,-3,20,"#c1e8ff",6);dot(0,-3,17,"#27b6f9",4)
     path("M-15 5Q0 15 15 5",null,"#6697bb",2)
     path("M-9 -3C-3 -9 -15 -13 -11 -17Q-8 -21 0 -11Q7 -26 10 -21Q6 -11 8 -4Z","#62d5ff")
   }
 }
 function science(i){
   const blue="#4661b3"
   if(i%3===0){
     path("M-13 -11Q26 -13 13 13L9 17",null,blue,6)
     path("M-19 4H4M-17 19H19M4 6L-4 17",null,ink,5)
     local(-9,-10,1,-.65,()=>{path("M-4 -11H4V9H-4Z","#70d9cd",blue);line(-6,-11,6,-11,ink,4);line(-3,12,3,12,ink,3)})
     dot(9,6,6,blue);dot(9,6,3,white)
   }else if(i%3===1){
     path("M-21 -16H21V12H-21Z",ink,"#7c9de5",2)
     path("M-13 -6L-8 -2L-13 2M1 -8L-3 5M9 -6L14 -2L9 2",null,"#75eedc",2.5)
     path("M-21 11L-27 17H27L21 11Z","#a7dcef",blue)
   }else{
     dot(0,0,5,rose)
     for(let j=0;j<3;j++)local(0,0,1,t*.43+j*tau/3,()=>{
       ctx.beginPath();ctx.ellipse(0,0,24,9,0,0,tau);ctx.strokeStyle=night?"#7ceaff":blue;ctx.lineWidth=1.7;ctx.stroke()
       dot(24*cos(t*2),9*sin(t*2),3,"#e58b22")
     })
   }
 }
 function spooks(i){
   if(i%2){
     path("M-18 20V-6C-18 -29 18 -29 18 -6V20L9 14L0 21L-9 14Z","#fffaff","#a68adc")
     dot(-6,-2,2.8,ink,4);dot(6,-2,2.8,ink,4);dot(0,6,3.2,ink,4)
   }else{
     path("M0 -9Q-6 -16 3 -25",null,"#69904e",5)
     for(let a of [-10,10,0]){dot(a,1,12,"#c3621c",17);dot(a,1,11,"#ff9728",16)}
     path("M-15 0L-10 -9L-5 0ZM5 0L10 -9L15 0ZM-14 5L-7 8L-5 5L0 9L7 6L13 5Q0 22 -14 5",ink)
   }
 }
 function floatLotus(){
   for(let i=0;i<4;i++)line(-27+i*3,10+i*5,30-i*4,10+i*5,night?"#63cceb75":"#329cc475",1.8)
   path("M-28 -6H28L18 10H-18Z","#21795d")
   for(let i=-2;i<3;i++){
     local(i*9,3,.92,i*.33,()=>{
       path("M0 6Q-10 -6 0 -20Q10 -6 0 6",i%2?"#fa9fc3":"#ef5a90","#ffaabd")
       path("M0 8Q-10 8 -11 -5L0 2L9 -5Q8 6 0 8","#4cc288")
     })
   }
   line(0,-16,0,-30,gold,4);glow(0,-34,22,"#ffba32bf")
   local(0,-32,1,.15*sin(t*6),()=>path("M0 0Q-7 -3 1 -14Q7 -4 0 0",white,"#fa9e22",1.4))
 }
 function winter(i){
   if(i%2){
     dot(0,9,17,white,18);dot(0,-11,14,white)
     line(-13,3,-27,-6,"#935940",2);line(13,4,26,-9,"#935940",2)
     path("M-12 -19Q-12 -37 0 -34Q12 -33 12 -19Z",mint)
     line(-13,-18,13,-18,"#165883",5);dot(0,-35,5,gold)
     path("M-12 0Q0 5 12 0L10 6H-12Z",red);line(8,3,13,14,red,5)
     dot(0,11,2,ink);dot(0,18,2,ink)
   }else{
     path("M-20 -13Q-17 -42 12 -30L28 -11L15 -13Z",red)
     dot(26,-11,6,white);dot(0,2,22,white,24);dot(0,-6,17,"#ffc999",14)
     line(-17,-17,17,-17,white,8)
     dot(0,9,5,"#933a33",5)
     dot(-7,4,8,white,5);dot(7,4,8,white,5)
   }
   for(let x of [-6,6])dot(x,-9,1.8,ink,2.3)
   dot(0,-4,i%2?2.8:4,i%2?"#fb8324":"#eb7975")
 }
 function ribbon(){
   path("M-18 23L7 -16Q0 -26 -9 -14L-12 -20Q1 -38 12 -20Q17 -10 10 0L-10 30Z","#363a45")
   path("M-12 -20Q-6 -12 18 23L10 30L-9 0Q-17 -10 -12 -20","#12151e")
 }
 // Slow far field, light accents at the crests, then a soft fade.
 const tones={newyear:"#ffd68e",children:"#f9be4a",lunar:"#ff9b45",valentine:"#ff86ab",songkran:"#66dff9",motherday:"#80d7da",science:"#9895fc",halloween:"#ff963c",loykrathong:"#ffb554",christmas:"#bddff9"}
 function seasonLight(){
   const color=tones[theme]||gold,petals=theme==="valentine"||theme==="motherday"
   for(let i=0;i<(w<600?9:17);i++){
     const a=(noise(i+12)+t*(.049+.024*noise(i+2)))%1,depth=noise(i+72)
     const x=w*(.43+.52*noise(i+20))+sin(t*.66+i+depth)*16
     const y=h*(petals?a:1-a)
     local(x,y,.49+depth*.63,i+.51*sin(t*.84+i),()=>{
       if(petals)path("M-7 0Q-4 -8 6 -3Q6 4 -7 0",i%2?white:color)
       else if(i%3===0){glow(0,0,15,color+"88");path(glint,night?white:color)}
       else dot(0,0,1.4+depth*1.54,color)
     },Math.sin(Math.PI*a)*(.61+.24*cos(i+t*2)))
   }
 }
 function draw(){
   ctx.clearRect(0,0,w,h)
   if(hero&&(theme==="default"||theme==="newyear"))campusLights()
   if(theme==="default")return hero?undefined:meteors()
   if(theme!=="mourning")seasonLight()
   if(theme==="newyear")return fireworks()
   if(theme==="lunar")return dragon()
   const isWinter=theme==="christmas",sad=theme==="mourning",loy=theme==="loykrathong"
   if(isWinter||sad||theme==="songkran"){
     for(let i=0;i<(sad?9:45);i++){
       const x=w*(.32+.68*noise(i))+8*sin(t+i),y=(h*noise(71+i)+t*(sad?10:21+9*noise(i)))%h
       local(x,y,.4+noise(i+122)*.7,i+t*.5,()=>{
         if(sad)path("M0 6Q-12 0 1 -8Q9 0 0 6",white,"#afb8c6",.8)
         else if(isWinter){for(let j=0;j<3;j++)local(0,0,.7,j*tau/6,()=>line(0,-6,0,6,night?white:"#509bd5",1.6))}
         else dot(0,0,2,"#49c0fe",3.3)
       },.65)
     }
   }
   const count=sad?1:loy||isWinter?2:theme==="children"?7:theme==="science"?3:4
   for(let i=0;i<count;i++){
     const size=Math.min(w/400,1.3)
     let x=w-(.095*w+[.02,.19,.08,.35,.24,.58,.51][i]*Math.min(610,w))
     let y=[.29,.52,.82,.19,.69,.21,.64][i]*h+6*sin(t*.94+i)
     let scale=size*(i===0?1.04:.72),angle=.12*sin(t*.8+i),opacity=i===0?1:.8
     if(theme==="children"){
       const k=(t/4+i/count)%1
       x=w*.84+Math.min(w,480)*(noise(i+1)-.5)*k*.65
       y=h*(1.12-3.6*k*(1-k))
       scale*=.83;angle=t*(i%2?1:-.8)+i;opacity=sin(k*Math.PI)
     }else if(loy){
       x+=sin(t*.32+i)*17;y=h*(i?.58:.41)+3*cos(t*1.8+i);angle*=.42;scale*=1.16
     }else if(sad){
       x=w*.865;y=h*.35;angle=0
     }else{x+=6*cos(t*.57+i);if(i===3&&w<490)opacity=.28}
     local(x,y,scale,angle,()=>{
       if(!sad&&tones[theme])glow(0,0,48+5*sin(t*2+i),tones[theme]+"48")
       if(sad)ribbon()
       else if(loy)floatLotus()
       else if(isWinter)winter(i)
       else if(theme==="motherday"){
         path("M0 3Q-29 12 -33 -15Q-10 -23 0 3M0 2Q22 -7 31 16Q6 21 0 2","#37896f")
         jasmine()
       }else ({valentine:love,children:candy,science,songkran:water,halloween:spooks})[theme]?.(i)
     },opacity)
   }
 }
 function frame(ms){
   if(ms-last>=32){t+=Math.min(.08,(ms-last)/1000);last=ms;draw()}
   raf=requestAnimationFrame(frame)
 }
 function update(){
   cancelAnimationFrame(raf)
   if(!seen||document.hidden||document.querySelector("dialog.sc-room[open]"))return
   const d=Math.min(2,devicePixelRatio||1)
   w=canvas.clientWidth;h=canvas.clientHeight
   if(!w||!h)return
   night=hero||!!canvas.closest(".dark")
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
   ctx.scale(d,d);ctx.lineCap="round";ctx.lineJoin="round"
   if(reduce.matches)t=1
   draw()
   if(!reduce.matches){last=performance.now();raf=requestAnimationFrame(frame)}
 }
 const resize=new ResizeObserver(update),observe=new IntersectionObserver(([v])=>{seen=v.isIntersecting;update()})
 resize.observe(canvas);observe.observe(canvas)
 const mode=new MutationObserver(update)
 mode.observe(canvas.closest(".page")||canvas,{attributes:true,attributeFilter:["class"]})
 reduce.addEventListener("change",update);document.addEventListener("visibilitychange",update)
 document.addEventListener("sc-room-change",update);update()
 return ()=>{cancelAnimationFrame(raf);resize.disconnect();observe.disconnect();mode.disconnect()
   reduce.removeEventListener("change",update);document.removeEventListener("visibilitychange",update)
   document.removeEventListener("sc-room-change",update)}
}

function CouncilSky({theme,hero=false,preview=false}){
 const el=Qt.useRef(null)
 Qt.useEffect(()=>el.current?paintSky(el.current,theme,hero):undefined,[theme,hero])
 return Qt.createElement("div",{className:"council-sky "+(preview?"preview-sky":hero?"cover-sky":"inner-sky"),"data-scene":theme,"aria-hidden":true},
   Qt.createElement("canvas",{ref:el}))
}
function ThemeDemo({site,change}){
 const h=Qt.createElement,today=ka(),current=GI(today,site)
 const manual=site.theme&&site.theme!=="default"
 const selected=manual&&site.theme!=="plain"?site.theme:manual?"default":current
 const label=s=>s==="default"?"ดาวตก":y0[s]
 const pending=manual&&site.start&&today<site.start, past=manual&&site.end&&site.end<today
 const invalid=site.start&&site.end&&site.start>site.end
 return h("section",{className:"theme-demo"},
   h(CouncilSky,{theme:selected,preview:true}),
   h("strong",null,"ตัวอย่าง · "+label(selected)),
   h("p",{role:"status"},invalid?"วันสิ้นสุดต้องไม่อยู่ก่อนวันเริ่ม":pending||past?
     (past?"ช่วงที่เลือกสิ้นสุดแล้ว":"เริ่มแสดง "+site.start)+" · วันนี้จะแสดง"+label(current):
     manual?"กดบันทึกเพื่อใช้ธีมนี้"+(site.end?"ถึง "+site.end:""):"ระบบเลือกธีมตามปฏิทินไทยโดยไม่ใช้ช่วงวันที่ด้านล่าง วันนี้จะแสดง"+label(current)),
   (pending||past||invalid)&&h("button",{type:"button",onClick:()=>change(d=>({...d,start:"",end:""}))},"ล้างวันที่เพื่อเริ่มทันที"))
}

export function sky96(source){
 function edit(a,b,end){
   const i=source.indexOf(a),j=end?source.indexOf(end,i+a.length):i+a.length
   if(i<0||j<0||source.lastIndexOf(a)!==i)throw Error("Unexpected v95 anchor "+a)
   source=source.slice(0,i)+b+source.slice(j)
 }
 edit("function Sky(){","function Sky(){return null}\n  ","function Bookmark({active})")
 edit("const OrbitSky=(()=>()=>null)(Qt,null);",[paintSky,CouncilSky,ThemeDemo].map(f=>f.toString()).join("\n")+"\nconst OrbitSky=()=>null;")
 edit('a&&E!=="mourning"&&A.jsx(journal.Sky,{})','a&&A.jsx(CouncilSky,{theme:E})')
 edit('function Cover({site,line,guest=false,request})','function Cover({site,line,guest=false,request,day})')
 edit('P.jsx(campusHome.Cover,{site:e,line:l})','P.jsx(campusHome.Cover,{site:e,line:l,day:s})')
 edit('site.video&&h(Film,{src:site.video,poster:image})),','site.video&&h(Film,{src:site.video,poster:image})),h(CouncilSky,{theme:GI(day||ka(),site),hero:true}),')
 edit('const site=rows[0].data;',`const site=rows[0].data;
   const [day,setDay]=React.useState(ka)
   React.useEffect(()=>{const tick=()=>setDay(ka()),timer=setInterval(tick,30000)
     document.addEventListener("visibilitychange",tick)
     return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",tick)}
   },[]);`)
 edit('h(Cover,{site,line,guest:true,request})','h(Cover,{site,line,guest:true,request,day})')
 edit('e==="site"&&u===1&&(0,w.jsxs)("div",{children:[(0,w.jsx)("p",',`e==="site"&&u===1&&(0,w.jsxs)("div",{children:[w.jsx(ThemeDemo,{site:p,change:m}),p.theme!=="default"&&w.jsx("p",`)
 edit('T[S].map(X=>(0,w.jsx)("option",{value:X,children:S==="theme"?y0[X]:X},X))','T[S].map(X=>(0,w.jsx)("option",{value:X,children:S==="theme"?(X==="plain"?"ดาวตกตลอดปี":y0[X]):X},X))')
 edit('if(t.theme&&t.theme!=="default"','if(Object.hasOwn(y0,t.theme)&&t.theme!=="default"')
 // ICU versions disagree for 2027. Lunar New Year table at taiwan-database.net/PDFs/B-LUNAR.pdf
 edit('if(a<"03-01")try{',`if(a<"03-01"){
   const first=["02-17","02-06","01-26","02-13","02-02","01-23","02-11","01-31","02-19","02-08"][r.getUTCFullYear()-2026]
   if(first){
     const days=(r-Date.parse(e.slice(0,5)+first+"T12:00:00Z"))/86400000
     return days>=0&&days<3?"lunar":"default"
   }
 }if(a<"03-01")try{`)
 edit('if(o.resolvedOptions().calendar==="chinese"&&',`let parts=o.formatToParts(r);if(o.resolvedOptions().calendar==="chinese"&&parts.find(x=>x.type==="month")?.value==="1"&&[1,2,3].includes(Number(parts.find(x=>x.type==="day")?.value)))`,'return"lunar"')
 return source
}
export function worker96(src){
 const fields="logo crest crown color webTitle contact url schoolLabel schoolPhone"
 if(src.split(fields).length!==2||src.split("council-owned-95").length!==5)throw Error("Unexpected worker")
 return src.replace(fields,fields+" theme start end").replaceAll("council-owned-95","council-sky-96")
}
