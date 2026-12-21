// Draw once per palette. Motion is composited separately from this texture.
export function paintSky(canvas, hue) {
  const c = canvas.getContext("2d");
  if (!c) return;
  const TAU = Math.PI*2;
  let seed = 2839;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const ink = (deg, light, a) => "hsla("+ (hue+deg) +",100%,"+light+"%,"+a+")";
  const tint = (x,y,r,deg,light,opacity) => {
    const glow=c.createRadialGradient(x,y,0,x,y,r);
    for(const [t,w] of [[0,1],[.17,.66],[.48,.21],[1,0]])glow.addColorStop(t,ink(deg,light,w*opacity));
    c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r);
  };
  const line = (x,y,w,h,start,end,color,size=1) => {
    c.beginPath(); c.ellipse(x,y,w,h,0,start,end);
    c.strokeStyle=color;c.lineWidth=size;c.stroke();
  };
  c.scale(canvas.width/1440,canvas.height/800);
  c.translate(720,400);
  c.rotate(-.21);
  c.globalCompositeOperation="lighter";
  tint(0,0,388,-9,44,.47);
  for(let n=0;n<340;n++){
    const x=(random()-.5)*1260, y=Math.sin(x/95)*35+(random()-.5)*(Math.abs(x)*.75+50);
    tint(x,y,random()*84+8,random()*85-34,43,random()*.072);
  }
  for(let n=0;n<1650;n++){
    const x=(random()-.5)*1450, y=(random()-.5)*900, r=random()**6*1.65+.38;
    c.fillStyle=ink(random()*80-40,82,random()*.8);
    c.fillRect(x,y,r,r);
    if(n%96===0){
      tint(x,y,16,18,77,.39);
      c.fillStyle=ink(0,94,.94);c.fillRect(x-5,y-.65,10,1.3);c.fillRect(x-.6,y-6,1.2,12);
    }
  }
  c.save();c.scale(1,.13);
  tint(-56,0,680,8,51,.84);tint(-90,0,533,18,75,.53);
  c.restore();
  // The far side of the disk bends over the central shadow.
  for(let i=0;i<285;i++){
    const k=random()**1.6,side=i%3===0?1:-1;
    const r=142+k*101;
    c.beginPath();
    c.moveTo(-575,0);
    c.bezierCurveTo(-r*1.3,0,-r*1.24,side*r,-6,side*r);
    c.bezierCurveTo(r*1.24,side*r,r*1.3,0,575,0);
    c.strokeStyle=ink(38*k-8,52+random()*35,(1-k)*random()*(side===1?.095:.19));
    c.lineWidth=random()*3.7+.3;c.stroke();
  }
  c.globalCompositeOperation="source-over";
  c.fillStyle="hsl("+hue+",70%,2%)";c.beginPath();c.arc(0,0,144,0,TAU);c.fill();
  c.globalCompositeOperation="lighter";
  for(let i=0;i<20;i++)line(0,0,139,139,0,TAU,ink(-6,65,.11),1+i*i*.12);
  line(0,0,139,139,0,TAU,ink(0,90,.94),2);
  // Foreground disk, with narrow streaks and a brighter approaching side.
  for(let i=0;i<510;i++){
    const k=random(),r=167+k*500;
    const from=random()*Math.PI;
    line(0,0,r,31+k*36,from,from+random()*(Math.PI-from),
      ink(random()*66-23,60+random()*30,(1-k)*random()*.48),.6+random()*2.1);
  }
  c.save();c.scale(1,.076);
  tint(-106,414,490,14,70,.91);tint(-175,364,268,36,82,.9);tint(235,360,377,-22,63,.66);
  c.restore();
  for(let i=0;i<1500;i++){
    const x=(random()-.5)*1270,y=17+(random()-.43)*random()*175;
    c.fillStyle=ink(random()*60-24,77,random()*.58);
    c.fillRect(x,y,random()*3,.9);
  }
  tint(-146,-10,85,32,65,.57);tint(179,8,49,-29,74,.5);
}
