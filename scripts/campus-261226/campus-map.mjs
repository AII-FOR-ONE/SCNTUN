// Stall categories and counts only, not tenant names or surveyed positions.
// School concession notice for 2568, section 1.1 and 1.2, pp 1-2.
// https://fth1.com/uppic/10106510/news/10106510_1_20250305-121442.pdf
export function directory(){
 const large=["น้ำดื่ม","เครื่องดื่ม","น้ำปั่น","ข้าวมันไก่","ข้าวแกง 1","ข้าวแกง 2","ข้าวแกง 3","ก๋วยเตี๋ยว 1","ก๋วยเตี๋ยว 2","ก๋วยเตี๋ยว 3","จานเดียว 1","จานเดียว 2","ส้มตำ · ไก่ทอด","เบเกอรี่","ผลไม้","ของว่าง","เครป · โตเกียว"]
 const small=["เครื่องดื่ม","น้ำปั่น","ข้าวแกง","ก๋วยเตี๋ยว","บิงซู","สเต๊ก · เบอร์เกอร์","ไอศกรีม"]
 const rooms=[{names:large,label:"โรงอาหารใหญ่",building:1,left:19,width:78,z:-31.1},{names:small,label:"โรงอาหารเล็ก",building:3,left:-30,width:28,z:-31.1}]
 const stalls=rooms.flatMap(({names,label,building,left,width,z})=>names.map((name,j)=>{
   const w=width/names.length,x=left+w*(j+.5)
   const aliases=[[/น้ำปั่น/,"น้ำผลไม้ สมูทตี้"],[/ข้าวแกง/,"ข้าวราดแกง"],[/จานเดียว/,"อาหารตามสั่ง"],[/เครื่องดื่ม/,"น้ำดื่ม"],[/บิงซู/,"น้ำแข็งใส"],[/สเต๊ก/,"สเต็ก เบอร์เกอร์หมู"],[/ไอศ/,"ไอติม"],[/เบเกอรี่/,"ขนมปัง ขนม"],[/ของว่าง/,"อาหารว่าง"]].find(([p])=>p.test(name))?.[1]||""
   return {name,label,building,j,x,w,z,aliases}
 }))
 return {rooms,stalls}
}
export function places111(places,menu){
 if(places.length!==33)throw Error("campus places changed")
 const hint="หมวดร้านตามประกาศปี 2568 · ตำแหน่งจำลอง ยังไม่ยืนยันร้านปัจจุบัน"
 Object.assign(places[26],{x:17.5,y:5.1,z:54,span:40,aliases:places[26].aliases+" หน้าโรงเรียน สโมสรว่ายน้ำ",hint:"นอกเขตโรงเรียน ข้างเซเว่น · รูปทรงอาคารจำลอง เลือกริมสระเพื่อชมระยะใกล้"})
 Object.assign(places[7],{aliases:"เซเว่น เซเวน 7-11 ร้านสะดวกซื้อ 04069 หน้าโรงเรียน",hint:"สาขาสโมสรหมู่บ้านสัมมากร · จำลองหน้าร้านและทางเข้า"})
 Object.assign(places[32],{aliases:"โรงอาหาร ตึก 1 โรงอาหารใหญ่ กินข้าว",hint:"ชั้น 1 อาคาร 1 · 17 จุด · "+hint})
 places.push({title:"โรงอาหารเล็ก",aliases:"โรงอาหาร ตึก 3 กินข้าว",x:-16,z:-22,y:3,span:37,hint:"ชั้น 1 อาคาร 3 · 7 จุด · "+hint},
   {...places[26],title:"ริมสระสโมสร",full:"ริมสระ · สโมสรสัมมากร 2",hint:"มองจากขอบสระไปยังอาคารสโมสร · รูปแบบสถาปัตยกรรมจำลอง"})
 for(const {name,building,label,x,z,aliases} of menu.stalls){
   places.push({title:name+" · "+(building===1?"ใหญ่":"เล็ก"),full:name+" · "+label,aliases:["ร้าน"+name,aliases,"โรงอาหาร "+building].join(" "),hint:label+" · "+hint,x,z,y:1.5,span:14})
 }
}
function cameras(views,menu){
 views[32]={eye:[40.2,2.16,-20.1],aim:[44.2,1.87,-31],fov:67}
 views[33]={eye:[-13.1,2.12,-20.3],aim:[-16.2,1.9,-31],fov:72}
 views[34]={eye:[31.1,1.86,60.96],aim:[8,2.8,54.8],fov:64}
 menu.stalls.forEach(({x,z},j)=>{views[j+35]={eye:[x,2,z+5.05],aim:[x,1.99,z],fov:51}})
}
function club(i){
 const {box:b,form:f,roof,sign,rod}=i
 const ivory=0xfff4dc,teak=0x955937,navy=0x164658,tile=0x235761,trim=0xf6c475,glass=0x497887
 b(5.85,.14,54,9.3,.3,17.7,0xd8c5ad)
 b(5.2,2,54,7.4,3.48,16,ivory)
 b(5.2,1.95,54,7.6,2.84,16.1,glass)
 for(let j=0;j<=4;j++){
   const z=46+j*4
   for(const x of [8.99,10.16]){
     b(x,2.12,z,.23,3.8,.25,ivory)
     b(x,.64,z,.31,.74,.32,teak)
     b(x,3.72,z,.32,.24,.48,trim)
   }
   if(j===4)break
   for(let h=1;h<4;h++)b(9.04,1.97,z+h,.06,2.85,.05,navy)
   b(9.09,2.95,z+2,.13,.13,3.96,ivory)
   b(9.1,.76,z+2,.14,.16,3.95,teak)
   b(9.57,.64,z+1.96,.55,.16,2.5,teak)
   for(const end of [-.96,.96])b(9.57,.45,z+1.96+end,.48,.36,.17,ivory)
 }
 b(5.86,3.92,54,9.42,.36,17.35,teak)
 b(5.86,4.1,54,9.65,.16,17.48,trim)
 f("gable",5.86,4.14,54,9.5,2.7,17.2,ivory)
 roof(5.86,4.12,54,18.65,10.64,2.94,tile,true)
 for(const side of [-1,1]){
   rod([5.86,7.06,63.37],[5.86+side*5.35,4.1,63.37],.21,trim)
   rod([5.86,6.72,62.65],[5.86+side*4.4,4.19,62.65],.14,teak)
   for(let m=0;m<4;m++)b(5.86+side*(.85+m*.94),1.95,62.1,.085,2.8,.1,navy)
   b(5.86+side*3.48,1.82,63.86,.24,3.38,.24,ivory)
   for(let h=0;h<4;h++)b(5.86+side*(2.12+h*.24),2,62.25,.1,2.84,.13,teak)
 }
 f("cylinder",5.86,5.17,62.75,1.32,.16,1.32,teak,Math.PI/2)
 for(let h=-2;h<=2;h++)b(5.86,5.17+h*.18,62.86,1.09-.08*h*h,.075,.05,trim)
 b(5.86,3.57,63.06,7.82,.19,2.48,navy)
 b(5.86,3.37,64.28,7.84,.23,.13,trim)
 sign("สโมสรสัมมากร 2","#104452","#ffe6ad",5.86,3.35,64.38,6.28,1.03)
 for(let h=0;h<3;h++)b(5.86,.15-h*.046,63+h*.76,7.8+h*.28,.3-h*.092,1.8,0xdac9b0)
 for(const [x,z] of [[1.1,63.5],[10.6,63.6],[10,44.8]]){
   b(x,.32,z,1.54,.64,1.52,teak)
   b(x,.64,z,1.63,.14,1.62,ivory)
   rod([x,.6,z],[x-.14,4.07,z],.22,teak)
   for(let j=0;j<9;j++){
     const a=j*2.4
     for(let k=0;k<3;k++){
       const d=(k+.48)*.67
       f("leaf",x-.14+Math.sin(a)*d,4.13+.27*k-.21*k*k+j*.045,z+Math.cos(a)*d,.58,.21,1.16,j%2?0x4f904d:0x287357,k*.52-.52,a)
     }
   }
 }
 for(const x of [14,20,26]){
   const z=61.17
   f("cylinder",x,1.39,z,.078,2.2,.078,ivory)
   f("cone",x,2.56,z,2.42,.65,2.42,x===20?0xffbd60:0x2f8893)
   f("cylinder",x,2.25,z,2.41,.09,2.41,ivory)
   f("cylinder",x,.85,z,.96,.1,.96,ivory)
   for(const d of [-.94,.94]){
     b(x+d,.74,z,.61,.14,.75,teak)
     b(x+d,.54,z,.42,.45,.52,navy)
     b(x+d*1.29,1.01,z,.09,.64,.76,teak)
   }
 }
}
function frontage({box:b,form:f}){
 for(const x of [15.1,18.7,22.3,25.9,29.5,33.1]){
   b(x,3.92,66.98,2.78,.08,.36,0x897f73)
   f('lamp',x,3.865,66.98,2.65,.05,.25,0xfff6c7)
   b(x,.94,68.09,.13,1.05,.13,0x38655c)
   b(x,1.27,68.09,.14,.16,.14,0xffbe58)
 }
 for(let j=0;j<7;j++){
   const x=15.5+j*1.94
   b(x,2.52,65.28,1.78,.105,.12,0xb8cdcb)
   for(let k=0;k<5;k++)b(x-.62+k*.31,2.31,65.28,.2,.31,.13,[0xe8af50,0x92898e,0x79c19d,0xfde5a6,0xce6544][(j+k)%5])
 }
 b(30.8,.46,66.34,3.56,.045,1.47,0x3d564c)
 for(const x of [29.94,31.64])b(x,1.62,65.37,1.66,.16,.09,0xf3faf4)
 for(const x of [15.95,26.25]){
   b(x,.87,67.19,2.4,.84,.68,0xb4a69a)
   for(let j=0;j<7;j++)f('leaf',x-.96+j*.32,1.37,67.19,.68,.63+j%3*.16,.68,j%2?0x327965:0x699947)
 }
}
// Ground floors use instanced mesh primitives. Six signs per texture at most.
function kiosks(i,menu,building){
 const {box:b,panel,drawing,form:f}=i
 const stalls=menu.stalls.filter(s=>s.building===building)
 const paints=['#125860','#216779','#954238','#914259','#704239','#9d5524']
 const wood=0xbb7943,trim=0xffe2b4,metal=0x395259
 for(let start=0;start<stalls.length;start+=6){
   const part=stalls.slice(start,start+6),{x,w,z}=part[0]
   const board=drawing(320*part.length,64,c=>{
     part.forEach(({name,j},k)=>{
       c.save();c.translate(k*320,0)
       c.fillStyle=paints[j%paints.length];c.fillRect(0,0,320,64)
       c.fillStyle="#fac882";c.fillRect(0,61,320,3)
       c.beginPath();c.arc(32,32,20,0,Math.PI*2);c.fill()
       c.textAlign="center";c.textBaseline="middle"
       c.font="700 22px sans-serif";c.fillStyle="#222f39";c.fillText(String(j+1).padStart(2,"0"),32,33)
       c.fillStyle="#fff8de";c.font="700 33px sans-serif";c.fillText(name,180,35,236)
       c.restore()
     })
   })
   panel(board,x+(part.length-1)*w/2,3.08,z+.24,part.length*w,.83)
 }
 for(const {x,z,w,j,name} of stalls){
   const hue=parseInt(paints[j%paints.length].slice(1),16)
   const beverage=/น้ำ|ดื่ม|ไอศ|บิงซู/.test(name)
   b(x,2.01,z-2.24,w,3.2,.21,0xe7d6bd)
   b(x-w*.5,2.01,z-1.03,.12,3.2,2.47,trim)
   b(x,1,z-.42,w-.07,1.05,1.03,hue)
   b(x,1.52,z-.42,w-.04,.13,1.19,0xe3e1cd)
   b(x,1.34,z+.11,w-.07,.055,.04,trim)
   b(x,.65,z+.11,w-.07,.1,.04,metal)
   b(x,2.25,z-1.9,w-.06,.065,.55,wood)
   f('lamp',x,2.62,z-.48,w*.68,.06,.12,0xffedb0)
   b(x,3.06,z-.04,w,.89,.51,wood)
   for(let d=-2;d<=2;d++){
     const color=[0xfcaa55,0xb63929,0x6c8b4a,0xedefd4,0xfcd890][(d+2+j)%5]
     const a=x+d*.55
     b(a,2.49,z-1.87,.33,.44,.36,color)
     if(/ก๋วย|ไอศ|บิงซู/.test(name)){
       f("cylinder",a,1.68,z-.32,.38,.22,.38,0xf4e8db)
       f("cylinder",a,1.8,z-.32,.39,.045,.39,0x697f87)
       f("leaf",a,1.84,z-.32,.33,.12,.33,color)
       if(name.includes("ก๋วย"))b(a+.12,2,z-.29,.036,.47,.036,wood,0,0,-.28)
     }else if(beverage){
       f('cylinder',a,1.8,z-.19,.26,.42,.26,color)
       f('cylinder',a,2.03,z-.19,.27,.055,.27,trim)
     }else if(/เบเกอรี่|ผลไม้|ของว่าง/.test(name)){
       b(a,1.6,z-.31,.54,.11,.71,wood)
       for(let m=-1;m<=1;m++)f("leaf",a+m*.145,1.76,z-.38+m*m*.19,.29,.31,.29,name==="เบเกอรี่"?0xeaa443:color)
     }else{
       b(a,1.64,z-.34,.51,.12,.56,0xbac2c2)
       f('leaf',a,1.71,z-.34,.46,.15,.48,color)
     }
   }
   for(const d of [-1,1])b(x+d*1.5,1.99,z-.06,.054,.84,.06,metal)
   b(x,2.4,z-.29,3.08,.07,.56,metal)
 }
}
function littleHall(i){
 const {box:b,form:f,sign}=i
 b(-16,.24,-13,32,.53,44,0xc9b8a6)
 b(-16,3.71,-13,32,.16,44,0xf8ead0)
 for(let j=0;j<=4;j++){
   const x=-32+j*8
   for(const z of [-34,-23,-16,-9,-2,5,8]){
     b(x,2,z,.47,3.3,.47,0xfde7c9)
     b(x,1.02,z,.51,1.06,.51,0x97372e)
     if(j===4)continue
     f("lamp",x+4,3.52,z,2.6,.09,.23,0xfff2d1)
     i.pool(x+4,.522,z,7,6)
   }
   b(x,3.5,-13,.56,.28,44,0xe3c897)
 }
 for(let x=-28;x<-1;x+=8)for(let z=-26;z<6;z+=4){
   b(x,1.33,z,3.56,.13,.93,0xc69866)
   for(const side of [-1,1]){
     b(x,.99,z+side*.85,3.52,.15,.38,0xac6843)
     b(x+side*1.2,.95,z,.11,.85,.93,0x364651)
     b(x+side*1.2,.82,z,.12,.18,1.82,0x364651)
   }
 }
 b(-16,3.54,11.65,16.4,.44,5.5,0xa94335)
 for(let j=0;j<4;j++)b(-16,.076+j*.06,10.86-j*.54,14,.152+j*.12,.55,0xddd4bf)
 for(const x of [-23,-9])b(x,1.75,13.64,.5,3.5,.5,0xffefd1)
 sign("อาคาร 3 · โรงอาหารเล็ก","#852f2c","#fff1d1",-16,3.35,14.48,6.9,.93)
}
function patch(source){
 return {edit(a,b,end){
   const start=source.indexOf(a),stop=end?source.indexOf(end,start+a.length):start+a.length
   if(start<0||stop<0||source.lastIndexOf(a)!==start)throw Error("campus anchor "+a)
   source=source.slice(0,start)+b+source.slice(stop)
 },result:()=>source.replaceAll('bundle-HALLDATA72.js','bundle-HALLDATA111.js').replaceAll('bundle-HALL3D72.js','bundle-HALL3D111.js')}
}
export function atlasData(source){
 const {edit,result}=patch(source)
 edit('  })(B);function F','  ('+places111+')(places,('+directory+')());\n  })(B);function F')
 return result()
}
export function atlasScene(source){
 const {edit,result}=patch(source)
 edit(';(function clubhouse(box,sign){',';('+club+')(i);','let a=i.finish();return a.userData.place=26')
 edit('[6,57],[6,70],[6,48]','[-1,57],[-2,73],[-1,48]')
 edit('[20,71],[31,71]','[19,81],[37,79]')
 edit('[-43,76,4,-2.5]','[-49,81,4,-2.5]')
 edit(';let u=i.finish();return u.rotation.y=Mt/2',';('+frontage+')(i);let u=i.finish();return u.userData.place=7,u.rotation.y=Mt/2')
 edit('26:[-.35,.89]','26:[.35,.49]')
 edit('function su(i){','const campusMenu=('+directory+')();('+cameras+')(iu,campusMenu);function su(i){')
 edit('      if(t===3){','      if(t===1){('+littleHall+')(i);('+kiosks+')(i,campusMenu,3);return}\n      if(t===3){')
 edit('function Tg(i){','function Tg(i){('+kiosks+')(i,campusMenu,1);')
 edit('[-18.4,-23.5,-30.6]','[-18.4,-23.5,-33.55]')
 edit('t(o+3.25,1.13,-32.1,5.84','', 'for(let a of[-25,-28.5])')
 edit('let Et=!D&&!u&&k.place!==5','let Et=A<34&&!D&&!u&&k.place!==5')
 edit('||A<=7||c.position.distanceTo','||A<=7||A===26||c.position.distanceTo')
 edit('?0:420,Tt=performance.now()','||l?0:590,Tt=performance.now()')
 return result()
}
export function atlasApp(js){
 const {edit,result}=patch(js)
 edit("let ne=TI[B];","let ne=TI[B]||TI[7];")
 edit("let pt=TI[ne];","let pt=TI[ne]||TI[7];")
 edit("Yf=[0,Pl,28,..._a.map((e,t)=>t).filter(e=>e!==0&&e!==Pl&&e!==28)]","Yf=[...new Set([0,26,7,32,33,Pl,28,..._a.map((e,t)=>t)])]")
 edit("sub:B.i<=3?Qs[B.i]",'sub:B.i>=35?"หมวดร้านปี 2568 · จำลอง":B.i<=3?Qs[B.i]')
 return result()
}
