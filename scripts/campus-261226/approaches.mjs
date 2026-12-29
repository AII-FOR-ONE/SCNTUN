// Local coordinates match the campus plan. Street elevations and distances
// are estimated from the supplied annotated views, not a land survey.
export function approaches(i){
 const {box:b,form:f,sign,roof,rod}=i
 const cream=0xffedc3,white=0xfff9ee,clay=0x715145,teal=0x1d4d4c,glass=0x36515b,wood=0x946449
 const post=(x,z,h=3.6,w=.35)=>f("cylinder",x,h/2,z,w,h,w,cream)
 const ring=(x,y,z,d,h,color)=>f("cylinder",x,y,z,d,h,d,color)
 // Rotunda at the east end of the pool, open to the street and west arcade.
 const x=32,z=64.9
 for(const [y,d,h,c] of [[.14,9.2,.28,white],[.32,8.1,.16,cream],[3.73,8.5,.37,white],[4.97,8.55,.2,teal],[5.12,8.98,.19,clay]])ring(x,y,z,d,h,c)
 for(let j=0;j<12;j++){
   const a=j*Math.PI/6,X=x+3.61*Math.sin(a),Z=z+3.61*Math.cos(a)
   post(X,Z,5,.36)
   if(![0,6,9].includes(j)){
     b(x+2.95*Math.sin(a),.86,z+2.95*Math.cos(a),1.54,.16,.51,wood,0,a)
     b(x+2.95*Math.sin(a),.6,z+2.95*Math.cos(a),1.14,.41,.29,cream,0,a)
   }
   const u=a+Math.PI/12
   for(const h of [4.1,4.38,4.66,4.94])b(x+3.68*Math.sin(u),h,z+3.68*Math.cos(u),2,.06,.09,teal,0,u)
   for(let k=-2;k<=2;k++)b(x+3.68*Math.sin(u)+k*.37*Math.cos(u),4.42,z+3.68*Math.cos(u)-k*.37*Math.sin(u),.05,1.03,.07,teal,0,u)
 }
 for(let j=0;j<6;j++)f("cone",x,5.34+j*.29,z,9.63-j*1.45,.59,9.63-j*1.45,clay,0,(j%2)*.03)
 ring(x,7.1,z,1.13,.24,teal)
 b(x,.11,68.15,7.7,.2,2.8,0xc89e82)
 for(const d of [-4.7,-3,3,4.7])post(x+d,69.15,3.67,.42)
 for(let j=-9;j<=9;j++)b(x+j*.52,3.65,67.5,.19,.22,3.7,white)
 b(x,3.82,69.15,10.5,1.31,.36,white)
 sign("สโมสรสัมมากร 2","#fff9ee","#3d3a37",x,3.83,69.35,9.51,1.31)
 for(let j=0;j<3;j++)b(x,.13+j*.046,69.86-j*.41,6,.25+j*.092,.42,0xebd2bd)
 for(let j=0;j<5;j++)post(34.48,47+j*3.38,3,.19)
 b(34.48,3,54,2.38,.19,14.6,teal)
 sign("สระว่ายน้ำ","#185962","white",34.48,2.7,61.32,2.48,.49)
 // The coffee counter and practice hall share a continuous sheltered path.
 b(20,.15,65,20,.3,5.2,0xf3dfc6)
 b(24,3.41,65,11,.24,4.4,white)
 for(const p of [23.5,27.8])for(const v of [63.3,66.7])post(p,v,3.38,.24)
 b(19.3,1.92,64.5,7.95,3.26,3.7,cream)
 b(19.3,3.48,64.56,8.14,.21,4,teal)
 for(const X of [17.1,18.3,20.3,21.5]){
   b(X,2.09,66.56,.075,1.65,.11,wood)
   ring(X+.36,1.64,66.89,.23,.36,white)
   ring(X+.36,1.84,66.89,.25,.05,teal)
 }
 b(19.3,1.9,66.42,6.74,2,.1,glass)
 b(19.3,.81,66.8,6.71,1.1,.9,wood)
 b(19.3,1.41,66.8,6.97,.11,1.04,white)
 for(let j=0;j<10;j++)b(15.7+j*.8,3.03,67,.8,.12,1.8,j%2?0xb8516b:white,.3)
 sign("ร้านกาแฟ","#17443c","white",19.3,3.82,67.75,4.9,.83)
 for(const p of [17,19.3,21.6]){
   ring(p,.61,68.3,.1,1.12,teal);ring(p,1.16,68.3,1,.1,wood)
   for(const dx of [-.73,.73])ring(p+dx,.43,68.3,.44,.68,cream)
 }
 b(8,.15,65.5,14.6,.3,8.1,0xb69276)
 b(8,2.11,61.61,14.6,3.95,.19,white)
 b(8,2.11,69.4,14.6,3.95,.2,0xf1e6cd)
 roof(8,4.12,65.5,15.4,9.18,2.63,clay)
 b(.82,2.1,65.5,.2,4,8,cream)
 for(const u of [63,65.5,68])b(.94,2.6,u,.12,1.26,1.78,glass)
 for(const p of [3.4,8.1,12.55]){
   b(p,4,65.4,.16,.08,5,white)
   for(const d of [-.74,.74])b(p+d,1.186,65.45,.028,.014,2.74,white)
 }
 for(const p of [.82,15.18]){
   f("gable",p,4,65.5,8,2.59,.19,white,0,Math.PI/2)
   for(const v of [61.65,64,67,69.38])b(p,2,v,.23,4,.23,cream)
 }
 for(let p=1;p<=15;p+=2)b(p,2,69.56,.18,4,.24,cream)
 for(let j=0;j<8;j++)b(1.74+j*1.78,3.17,69.55,1.58,.93,.09,glass)
 b(8,1.51,69.6,1.84,2.58,.12,0x243239)
 b(8,2.96,70.04,2.15,.12,1,white,.17)
 sign("ฝึกซ้อมปิงปอง","#eeeee2","#114260",12.32,1.84,69.64,4.5,.81)
 for(const p of [3.4,8.1,12.55]){
   b(p,1.12,65.45,1.53,.12,2.74,0x20649a)
   b(p,1.29,65.45,1.7,.24,.043,white)
   for(const d of [-.65,.65])for(const v of [-1,1])b(p+d,.7,65.45+v,.075,.8,.075,teal)
 }
 for(const p of [5,25.4,40]){
   rod([p,0,68.5],[p+.42,4.9,68.5],.23,wood)
   for(let j=0;j<9;j++)for(let k=0;k<3;k++){
     const a=j*2.4,d=(k+.42)*.68
     f("leaf",p+.42+Math.sin(a)*d,5.1+.22*k-.21*k*k+j*.04,68.5+Math.cos(a)*d,.57,.21,1.15,j%2?0x59853e:0x32704d,k*.5-.51,a)
   }
 }
 // South gable of the store, facing the same street as the club sign.
 f("gable",43,5.72,64.96,12.52,2.98,.16,0xf2ddae)
 f("cylinder",43,6.89,65.07,1.85,.11,1.85,glass,Math.PI/2)
 for(let j=-3;j<=3;j++)b(43+j*.21,6.89,65.15,.045,1.77-.075*j*j,.04,teal)
 for(const p of [39,42,45,48])b(p,2.1,64.64,2.71,2.26,.1,glass)
 return i.finish()
}

export function canal(i){
 const {box:b,rod,sign}=i,steel=0x374d50,rail=0x815944
 // Looking out from the AI house means facing +Z. Right is west (-X).
 for(const x of [126,132]){
   b(x,1.22,20,.36,2.44,.44,0xf9edd5)
   b(x,2.49,20,.49,.13,.57,steel)
   const d=x===126?-1:1
   for(const y of [.22,1.63])b(x+2*d,y,20.35,4,.09,.09,steel)
   for(let j=0;j<10;j++)b(x+j*.44*d,.92,20.35,.063,1.42,.09,steel)
 }
 sign("ประตูบ้าน AI","#214b4b","white",124,1.17,20.49,3,.62)
 // One bridge. Both approaches and the towpath are cast concrete.
 const slab=(x,z,w,d)=>b(x,.085,z,w,.15,d,0xd3d0c5)
 slab(137.6,23,17.4,2.8)
 slab(144.9,26.7,2.8,4.6)
 slab(145.75,29,4.5,2.8)
 slab(168.77,4.5,2.8,68)
 for(let j=0;j<32;j++)b(168.77,.166,-29+j*2.12,2.8,.012,.024,0x9c9a90)
 for(let j=0;j<48;j++)b(148.2+j*.405,.229,29,.392,.14,2.8,[0xbd8a58,0xae754a,0xc39464][j%3])
 for(const z of [27.7,30.3]){
   b(157.72,.122,z,19.45,.18,.18,rail)
   for(let j=0;j<=10;j++)b(148.12+j*1.92,.79,z,.11,1.62,.11,rail)
   for(const y of [.91,1.53])rod([148.12,y,z],[167.32,y,z],.09,rail)
 }
 return i.finish()
}
