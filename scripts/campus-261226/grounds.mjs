// These paths are painted on the same ground plane as the roads. Only the
// timber deck has a raised edge. The existing road centrelines stay in place.
function paths(c,walk){
 c.save()
 c.lineJoin=c.lineCap='round'
 walk([[66,42],[80,35],[95,36],[103,39],[110,40],[116,39],[122,34],[128,26],[129,21],[129,15],[129,9]],3.2)
 walk([[98,42.25],[98,39.2],[101,38.7],[106,39.5]],2.8)
 walk([[116,9],[129,9],[133,9]],3)
 walk([[129,23],[130.5,23]],2.75)
 // Round the corner on the field side of the water tanks.
 walk([[-68.4,43],[-69,40.8],[-72,40.3],[-77.4,40.3],[-80.7,42.4],[-83,45.1],[-91,45.6],[-125,45.6],[-143,45.6]],3.1)
 c.restore()
}
function crossings(c,rect){
 // Stripes end at the kerbs on either side of the curved drop-off road.
 for(const [x,z,a,width] of [[55,40,-.75,6.3],[68.4,51.82,-.29,9.65],[98,47,-.03,9.55]]){
   c.save();c.translate(x,z);c.rotate(a)
   if(x===68.4)rect(-1.65,-width/2,3.3,width,"#a6554a")
   for(let k=0;k<10;k++)rect(-1.65,-width/2+(k+.2)*width/10,3.3,width*.055,"#fffbed")
   c.restore()
 }
 for(let k=0;k<8;k++)rect(114,69.6+1.17*k,3,.52,"#f8f7ed")
}
function poolWall({box:b,form:f,rod}){
 const white=0xfffcf4
 // Wall faces the wooden sala, with a clear opening on the store side.
 b(25.2,.053,42.3,22.8,.09,4.85,0x88ae59)
 for(const [x,w] of [[23.25,18.5],[35.8,1.6]]){
   b(x,1.03,44.47,w,2,.21,white)
   b(x,2.06,44.47,w+.04,.13,.33,0xe2e0d7)
 }
 for(const x of [14,18.5,23,27.5,32.43,35.05,36.6])b(x,1.1,44.47,.34,2.19,.36,white)
 b(33.74,.13,43,2.36,.1,5.24,0xdad2bf)
 b(33.74,2.37,44.47,3.05,.24,.47,white)
 for(const x of [32.43,35.05]){
   b(x,1.19,44.47,.35,2.36,.4,white)
   for(let j=0;j<=6;j++)b(x,1.05,44.47+j*.16,.06,1.84,.06,0x1b554c)
   for(const y of [.29,1.91])b(x,y,44.97,.09,.09,1.09,0x1b554c)
 }
 for(const x of [24.7,29]){
   b(x,.74,41.77,2.46,.18,.82,0xfbf9ec)
   for(const side of [-1,1])b(x+.87*side,.38,41.77,.28,.61,.69,0xd7d6d0)
   for(let j=0;j<4;j++)rod([x-.9+j*.52,.839,41.4],[x-.62+j*.52,.839,42.1],.018,0xb8b8b0)
 }
 for(let j=0;j<31;j++)f('leaf',15+j*.55,.31,43.74,.83,.63,.68,j%2?0x507f44:0x679343)
}
function stairs({box:b,rod}){
 const red=0xae3a32,stone=0xf7e9cd
 for(const x of [55.36,60.64])b(x,1.9,-17.6,1.72,3.82,4,red)
 b(58,1.92,-15.71,3.72,3.85,.22,red)
 // A switchback with a half landing. Both runs face the serving hall.
 for(let j=0;j<10;j++){
   for(const s of [-1,1]){
     const x=58+s*.88,z=-19.7+j*.291,y=.535+.18325*(s===1?20-j:j+1)
     b(x,y-.105,z,1.75,.21,.302,stone)
     b(x,y-.015,z-.13,1.74,.03,.035,0x946859)
     if(j%2===0)b(x+s*.78,y+.41,z,.052,.87,.052,0x344953)
   }
 }
 b(58,2.2695,-16.21,3.54,.196,1.03,stone)
 for(const [x,h] of [[56.34,1.49],[59.66,4.98]])rod([x,h,-19.76],[x,3.19,-16.83],.083,0x4b3e32)
 b(58.88,4.1,-20.02,1.75,.2,.36,stone)
 b(58,1.38,-18.12,.11,1.77,3.12,red)
}
function barrier({box:b}){
 const points=[[-75,24],[-76.1,26.4],[-76.1,29],[-75.28,31.7],[-73.64,34],[-71.2,35.74]]
 for(const [x,z] of points){
   b(x,.22,z,.32,.42,.35,0xbfc4c6)
   b(x,1.48,z,.13,2.75,.13,0x1f3c4b)
 }
 for(let j=1;j<points.length;j++){
   const [x,z]=points[j-1],[X,Z]=points[j],a=-Math.atan2(Z-z,X-x),w=Math.hypot(X-x,Z-z)
   for(let k=0;k<=13;k++)b((x+X)/2,.33+k*.19,(z+Z)/2,w,k===0||k===13?.09:.021,.036,0x274550,0,a)
   for(let k=1;k<14;k++)b(x+(X-x)*k/14,1.56,z+(Z-z)*k/14,.021,2.46,.022,0x385766)
   b((x+X)/2,.52,(z+Z)/2,w,.19,.13,0x516473,0,a)
 }
}
export function grounds(edit){
 edit('m([[66,42],[80,35]', '('+paths+')(p,m);','for(let[T,C]of c.entries())g(C,[15')
 edit('for(let T=0;T<8;T++)p.save(),p.translate(55,40)', '('+crossings+')(p,h);','function v(T,C)')
 edit('for(let h of[2.2,5.64,12.59,16.18])','for(let h of[2.2,5.64,9.78])')
 edit('t(8.39,3.47,-.06,17.38','t(4.78,3.47,-.06,10.16')
 edit('h<20;h++)t(.09+h*.88','h<12;h++)t(.09+h*.88')
 edit('[2.3,5.4,8.3,11.3,14.8]','[2.3,5.4,8.3]')
 edit('Fg(i),Vg(i),Ug(i);','Fg(i),Vg(i),Ug(i);('+barrier+')(i);('+poolWall+')(i);')
 edit('n(58,a+1.9,-17.6,7,3.82,4,e<=2?ye:dt)','e===1?('+stairs+')(i):n(58,a+1.9,-17.6,7,3.82,4,e<=2?ye:dt)')
 edit('t(58,3.71,-26,104,.16,16,13288887)','t(58,3.71,-27.1,104,.16,13.8,13288887),t(31,3.71,-19.1,50,.16,2.2,13288887),t(85,3.71,-19.1,50,.16,2.2,13288887)')
 // Leave the central stairwell open through the upper corridor slab.
 edit('S(0,.12,0,h,.26,_,te),S(0,.26,0,h+.1,.38,_+.2,ye);',`if(t===1&&e===2&&d===58){
   for(const [x,z,w,depth] of [[0,-1.1,104,13.8],[-27,6.9,50,2.2],[27,6.9,50,2.2]]){
     S(x,.12,z,w,.26,depth,te);S(x,.26,z,w,.38,depth,ye)
   }
 }else{S(0,.12,0,h,.26,_,te);S(0,.26,0,h+.1,.38,_+.2,ye)}`)
 edit('t(58,o,r,104,.043,.052,8025450)','r===-19.12?[31,85].forEach(x=>t(x,o,r,50,.043,.052,8025450)):t(58,o,r,104,.043,.052,8025450)')
 edit('for(let a of[-18.4,-23.5,-30.6])','for(let a of(o===58?[-23.5,-30.6]:[-18.4,-23.5,-30.6]))')
 edit('if(t(o,3.48,-26,.47,.42,16,te),','if(t(o,3.48,o===58?-27.1:-26,.47,.42,o===58?13.8:16,te),')

 edit('for(let o of[101,118,150])','for(let o of[101,118])')
}
