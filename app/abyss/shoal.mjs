// The transparent atlases are 24 poses of real meshes, see scripts/abyss/swim.py.
// One decoded copy per species, shared across routes and by both visible scenes.
export function createSea(React){
  const h=React.createElement;
  const atlases=new Map();
  function atlas(species){
    if(!atlases.has(species)){
      const image=new Image();
      image.decoding="async";
      image.src="/"+species+"77.webp";
      atlases.set(species,image);
    }
    return atlases.get(species);
  }
  function animate(canvas,mode){
    const ctx=canvas.getContext("2d");
    if(!ctx)return;
    const shark=atlas("shark"),jack=atlas("jack");
    const still=matchMedia("(prefers-reduced-motion: reduce)");
    const hero=mode==="guest"||mode==="member";
    const tau=2*Math.PI;
    let width=0,height=0,time=0,previous=0,frame=0,visible=false;
    function fish(img,center,y,length,phase,angle,right,alpha){
      if(!img.naturalWidth||center<-length*.6||center>width+length*.6)return;
      const w=img.naturalWidth/4,h=img.naturalHeight/6;
      const index=Math.floor((phase%1)*24);
      ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
      ctx.translate(center,y);
      ctx.rotate(angle);
      if(right)ctx.scale(-1,1);
      ctx.globalAlpha=alpha;
      const size=length*h/w;
      ctx.drawImage(img,index%4*w,Math.floor(index/4)*h,w,h,-length*.5,-size*.5,length,size);
    }
    function draw(){
      if(!width||!height)return;
      ctx.resetTransform();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      const length=Math.min(hero?width*.80:width*.51,height*(hero ? .45:.91),hero?720:360);
      // The far school travels as a loose V. Stagger body phases and individual drift.
      for(let i=0;i<20;i++){
        const far=i>=11;
        const size=length*(.084+.051*(.5+.5*Math.sin(i*11)))*(far ? .69:1);
        const band=far ? .29:.71;
        const sweep=width+size*14;
        const unit=(time/(far?29:19)+band-i*.023+1)%1;
        const center=unit*sweep-7*size;
        const line=hero?(far ? .425:.624):(far ? .34:.78);
        const y=line*height+size*(Math.cos(i*7)*.92+.48*Math.sin(time*.67+i*5.1));
        fish(jack,far?width-center:center,y,size,time*(.88+.04*(i%4))+i*.36,.09*Math.cos(i+time*.45),!far,far ? .44:.78);
      }
      for(let i=0;i<2;i++){
        const back=i===1;
        const span=length*(back ? .6:1);
        const cycle=(width/span+1.2)*(back?5.8:5);
        const progress=(time/cycle+(back ? .985:hero ? .436:.302))%1;
        const center=progress*(width+span*1.2)-.6*span;
        const base=hero?(back ? .455:.522):.54;
        const y=height*(base+.034*Math.sin(tau*progress+i));
        const size=span*(.94+.08*Math.sin(Math.PI*progress));
        const pitch=-.045*Math.cos(tau*progress)+.027*Math.sin(time*.83);
        fish(shark,back?center:width-center,y,size,time*(back ? .49:.60)+.23*i,pitch,back,back ? .42:.98);
      }
    }
    function loop(now){
      frame=0;
      if(!visible||document.hidden||still.matches)return;
      if(!previous||now-previous>=32){
        if(previous)time+=Math.min(.09,(now-previous)/1000);
        previous=now;
        draw();
      }
      frame=requestAnimationFrame(loop);
    }
    function sync(){
      cancelAnimationFrame(frame);
      previous=0;
      if(!visible||document.hidden)return;
      draw();
      if(!still.matches)frame=requestAnimationFrame(loop);
    }
    const sizes=new ResizeObserver(([entry])=>{
      ({width,height}=entry.contentRect);
      const ratio=Math.min(devicePixelRatio||1,1.75,1560/(width||1),1100/(height||1));
      canvas.width=Math.round(width*ratio);
      canvas.height=Math.round(height*ratio);
      sync();
    });
    const screen=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
    sizes.observe(canvas);
    screen.observe(canvas);
    document.addEventListener("visibilitychange",sync);
    still.addEventListener("change",sync);
    for(const image of [shark,jack])image.addEventListener("load",sync);
    return ()=>{
      cancelAnimationFrame(frame);
      screen.disconnect();
      sizes.disconnect();
      document.removeEventListener("visibilitychange",sync);
      still.removeEventListener("change",sync);
      for(const image of [shark,jack])image.removeEventListener("load",sync);
    };
  }
  return function Sea({mode}){
    const canvas=React.useRef(null);
    React.useEffect(()=>animate(canvas.current,mode),[mode]);
    return h("div",{className:"aquatic "+mode,"aria-hidden":true},
      h("div",{className:"sea-light"}),h("canvas",{ref:canvas}));
  };
}
