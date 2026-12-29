// Local X follows the kerb. Widths and setbacks approximate the reference photos.
export function forecourt({box:b,form:f,rod}){
 const angle=Math.atan(.35),c=Math.cos(angle),s=Math.sin(angle)
 const pt=(u,y,v)=>[10+u*c+v*s,y,91.5-u*s+v*c]
 const block=(u,y,v,w,h,d,color)=>b(...pt(u,y,v),w,h,d,color,0,angle)
 const white=0xf6f1df,glass=0x293e4a
 block(0,.047,-9.72,32,.074,6.2,0xb9b8ae)
 for(let j=0;j<=11;j++){
   const u=(j-5.5)*2.82
   block(u,.093,-9.65,.067,.016,5.49,white)
   if([1,5,8,11].includes(j))continue
   const x=u+1.41,z=-9.66,color=[0xedeade,0xb3bdc4,0x354450,0xd6d7d5,0x624345][j%5]
   block(x,.66,z,1.82,.71,4.28,color)
   block(x,1.19,z+.11,1.65,.55,2.51,glass)
   block(x,1.49,z+.11,1.67,.095,2.41,color)
   for(const k of [-1,1]){
     block(x+k*.84,1.21,z,.055,.56,.12,color)
     block(x+k*.57,.79,z+2.15,.46,.18,.046,0xb73b32)
     block(x+k*.57,.79,z-2.15,.46,.18,.046,white)
     for(const side of [-1,1])f('cylinder',...pt(x+k*.88,.41,z+side*1.34),.63,.21,.63,0x303238,0,angle,Math.PI/2)
   }
 }
 // Low white rails flank the walk, with an opening at the hall door.
 for(const [a,d] of [[-3,6.9],[9.1,16]]){
   const n=Math.ceil((d-a)/2.45)
   const at=(x,y)=>[x,y,80.38-.35*x]
   for(let j=0;j<=n;j++)b(...at(a+(d-a)*j/n,.39),.09,.77,.09,white)
   for(const h of [.28,.67])rod(at(a,h),at(d,h),.064,white)
 }
 b(8,.066,74.09,1.98,.11,9.16,0xc7c2b2)
 for(let j=0;j<3;j++)b(8,.14-j*.04,69.81+j*.32,2,.27-j*.08,.33,0xa97e69)
 // Keep the rotunda entrance and the side of the shop unobstructed.
 for(let j=0;j<20;j++){
   const x=29.32+j*.282,d=8.23-.35*(x-29.32)
   b(x,.065,69.6+d/2,.283,.12,d,0xc9997b)
 }
 for(let j=0;j<12;j++)b(32,.13,70.05+j*.53,5.58,.012,.028,0xb27b60)
 for(let j=0;j<12;j++){
   const x=36.25+j*1.05,d=7.7-.33*j
   b(x,.072,66.25+d/2,1.056,.122,d,0x97b764)
   for(const z of [66.47,66+d]){
     f('leaf',x,.32,z,1.24,.52,.58,j%3?0x548038:0x668f40)
     if(j%2===0)f('ball',x,.56,z,.17,.16,.17,0xf19a73)
   }
 }
 for(const x of [35.85,48.45])b(x,.13,68.05,.14,.19,3.75,0xe3decb)

 // Recessed glazed entrance facing the lawn, connected to the side pavement.
 b(49.74,.087,67.42,2.53,.145,5.92,0xd6d2c7)
 b(47.25,.126,65.53,4.57,.23,1.76,0xddd9cb)
 for(const x of [46.04,47.33]){
   b(x,1.59,64.83,1.25,2.73,.1,0x426065)
   b(x,1.25,64.9,1.25,.14,.03,white)
   b(x,1.49,64.94,.065,.51,.05,0xccd3ca)
 }
 for(const x of [44.85,48.65])b(x,1.77,66.09,.19,3.22,.2,white)
 b(46.75,3.28,65.48,4.44,.15,1.94,white)
 for(const [j,color] of [0xb13029,0xf4f3dd,0x0b7551,0xf4f3dd,0xe79132].entries())
   b(46.75,3.38+j*.108,65.47,4.45,.108,1.99,color)
}
