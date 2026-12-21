// Production v68 adapter. The archived Next.js app is not the live portal.
export function campusRelease(files, styles) {
  const tag = "campus-79a902e0-v2";
  const prefix = "scntun-site/" + tag + "/";
  const data = "bundle-Y6MTAISY.js", scene = "bundle-RDGCMPAG.js";
  const dataNext = "bundle-CAMPUSDATA70.js", sceneNext = "bundle-CAMPUS3D70.js";
  const result = {};
  function edit(key, output, changes) {
    let src = files[key];
    for (const [from, to, stop] of changes) {
      const start = src.indexOf(from);
      const end = stop ? src.indexOf(stop, start + from.length) : start + from.length;
      if (start < 0 || start !== src.lastIndexOf(from) || end < 0)
        throw Error("Unexpected v68 " + key + " " + from);
      src = src.slice(0,start) + to + src.slice(end);
    }
    result[output] = src;
  }
  const hall = "หอประชุม 100 ปีสมเด็จย่า";
  // The new plan is a schematic, in the coordinate system used for building 3.
  const plan = {crop:[0,0,375,555], rooms:[
    [0,hall,16,245,342,290],
    [0,"บันไดด้านหลัง",16,12,145,100],
    [0,"ทางเชื่อมอาคาร 1–3",164,126,194,103]
  ]};
  edit(data,dataNext,[
    ["var J=[0,7,7,2]", 'b["33"]='+JSON.stringify(plan)+';var J=[0,7,7,3]'],
    ['hint:t.building===3?"', 'hint:t.building===3?"ทางเชื่อมอาคาร 1 และ 3 ชั้น 2 และ 3 · ชั้น 3 ไปหอประชุม 100 ปีสมเด็จย่า','":"'],
    ["z:-21,floors:[1,2]","z:-21,floors:[1,2,3]"],
    ['t.code.startsWith(n):s.includes(n)','(t.code.startsWith(n)||t.id==="33-p0"&&n==="100"):s.includes(n)'],
    ['s=(t.title+" "+t.where+o)', 's=(t.title+" "+t.where+o+(t.id==="33-p1"?" ทางขึ้นข้างหลัง บันไดหลัง":t.id==="33-p2"?" สะพานเชื่อม ทางเชื่อมตึก1-3 ทางเชื่อมอาคาร1-3":""))']
  ]);
  // Start at the rear wall (negative Z). Two flights with a half landing on each storey.
  function rearStairs(box, x, z, base, height) {
    const rail = 0x24486a, tread = 0xe4d7c6;
    box(x,base+.27,z-1,5,.36,2.1,tread);
    box(x,base+height/2+.27,z-6.1,5,.36,1.8,tread);
    for (const side of [-1,1]) {
      const cx=x+side*1.2;
      box(x+side*2.34,base+height/2,z-6.8,.22,height,.22,rail);
      for(let j=0;j<10;j++){
        const y=base+.45+height*((side<0?0:10)+j+1)/20;
        const zi=z-2.16-(side<0?j:9-j)*.32;
        box(cx,y-.1,zi,2.38,.2,.34,tread);
        box(cx+side*1.1,y+.94,zi,.11,.1,.38,rail);
        if(j%2===0)box(cx+side*1.1,y+.45,zi,.08,.94,.08,rail);
      }
    }
    box(x,base+height/2+1.4,z-6.88,4.8,.1,.12,rail);
  }
  edit(scene,sceneNext,[
    [data,dataNext],
    ["t===3?2:7","t===3?3:7"],["f===3?2:7","f===3?3:7"],
    ["function bg(i,t,e,n){",rearStairs.toString()+"\nfunction bg(i,t,e,n){"],
    ["h=c+u/2;s(l,e+.21",`h=c+u/2;
      if(t<3) rearStairs(s,l-10,c-u/2,e,ue);
      if(t===3) {
        s(l-10,e+.27,c-u/2-1,5,.36,2.1,0xe4d7c6);
        s(l-10,e+1.72,c-u/2-.08,3.2,2.6,.18,Lt);
        s(l,e+.21,c,f,.46,u,d);
        s(l,e+2,c,f-.32,3.6,u-.16,p);
        for(let g=0;g<=8;g++){
          let m=c-u/2+g*u/8;
          for(let side of [-1,1]){
            let x=l+side*f/2;
            if(g<8)s(x,e+2.32,m+2.75,.21,2.8,5.32,Lt);
            s(x,e+2,m,.65,4.1,.56,d);
          }
        }
        s(l+f/2+.08,e+1.8,-21,.24,2.7,3.4,Ve);
        a("${hall}","#842f2c","#fff1d1",l,e+2.8,h+.22,19,1.6);
        hallRoof();return;
      }
      s(l,e+.21`],
    ["t===2&&n.push(()=>{let _=2*ue;", "function hallRoof(){n.push(()=>{let _=2*ue;", "for(let g of[-1,1])s(l+g*(f/2-1.48)"],
    ["Ag(i)})}function Sg","Ag(i)})}}function Sg"],
    ['u.fillText(s.code||s.name.split(" ")[0],192,f.height*.53,334)',`s.id==="33-p0" ? (u.font="bold 52px sans-serif",u.fillText("หอประชุม",192,f.height*.42,350),u.font="bold 36px sans-serif",u.fillText("100 ปีสมเด็จย่า",192,f.height*.60,350)):u.fillText(s.building===3&&s.floor===3?s.name:s.code||s.name.split(" ")[0],192,f.height*.53,334)`],
    ["l?1:1.75","l?1:innerWidth<740?1.35:1.75"],
    ["?0:630,Tt=performance.now()","?0:420,Tt=performance.now()"]
  ]);
  edit("app.js","app.js",[
    [data,dataNext],[scene,sceneNext],
    ['(0,q.jsx)("img",{alt:"', 't===3&&a===3?(0,q.jsx)("span",{className:"sc-plan-note",children:"ผังจำลอง · ตำแหน่งโดยประมาณ"}):(0,q.jsx)("img",{alt:"', undefined],
    ['(0,q.jsxs)("a",{target:"_blank",rel:"noreferrer",href:"/ntun-2565.pdf#page="','!(D===3&&T===3)&&(0,q.jsxs)("a",{target:"_blank",rel:"noreferrer",href:"/ntun-2565.pdf#page="'],
    ['minWidth:n*.96','minWidth:t===3&&a===3?0:n*.96'],
    ['className:"cm-plan",children:', 'className:t===3&&a===3?"cm-plan sc-hall":"cm-plan",children:'],
    ['children:(c.retired||c.name.startsWith(', 'children:t===3&&a===3?c.name:(c.retired||c.name.startsWith('],
    ['children:U?U.where+',`children:D===3&&T===3?"${hall} · ขึ้นบันไดด้านหลังหรือใช้ทางเชื่อมจากอาคาร 1 ชั้น 3 (ผังโดยประมาณ)":U?U.where+`],
    ['O=Dl.filter(B=>B.building===D&&B.floor===T),z=ch(a.trim()),S=Ml.filter(B=>yc(B,z)).sort((B,ne)=>+(ne.code===z)-+(B.code===z))', 'O=(0,Ce.useMemo)(()=>Dl.filter(B=>B.building===D&&B.floor===T),[D,T]),z=ch(a.trim()),S=(0,Ce.useMemo)(()=>z?Ml.filter(B=>yc(B,z)).sort((B,ne)=>+(ne.code===z)-+(B.code===z)):Ml,[z])'],
    // Keep the map selection consistent across refreshes and asynchronous 3D loading.
    ['B.room.id:B.place?"#place-"+B.place','B.room.id:B.floor?"#floor-"+B.place+"-"+B.floor:B.place?"#place-"+B.place'],
    ['function B(){let ne=Number(location.hash.match(', 'function B(){let floorMatch=/^#floor-([123])-([1-7])$/.exec(location.hash);if(floorMatch&&+floorMatch[2]<=Qs[+floorMatch[1]]){t({place:+floorMatch[1],floor:+floorMatch[2]});r("");return}let ne=Number(location.hash.match('],
    ['zt.current=e,(0,Ce.useEffect)', 'let currentPick=(0,Ce.useRef)(de);currentPick.current=de;zt.current=e,(0,Ce.useEffect)'],
    ['pt(E.current,x.current,de,ne,y)','pt(E.current,x.current,(...args)=>currentPick.current(...args),ne,y)'],
    // Leave native edge gestures, taps and inner scrolling to Safari.
    ['(0,Qt.useEffect)(WS,[]),KS(r.version)','KS(r.version)'],
    ['function WS(){let e=/iPhone', '', 'var zf=te(Xe(),1)'],
    ['F=[...Yf.map(B=>','F=(0,Ce.useMemo)(()=>[...Yf.map(B=>'],
    ['room:B}))];function re(B,ne=!1)', 'room:B}))],[z,S]);function re(B,ne=!1)'],
    ['t===h2&&window.scrollTo','t===h2&&br&&window.scrollTo'],
  ]);
  result["app.css"]=files["app.css"]+"\n"+styles;
  edit("worker.mjs","worker.mjs",[
    ["motion=house-colors-e595d15e-v1","motion="+tag],
    ["motion=fade-up-v1","motion="+tag],
    ['n==="/app.js"?"scntun-site/house-colors-e595d15e-v1/app.js":i+n.slice(1)',
     JSON.stringify(Object.fromEntries(["app.js","app.css",dataNext,sceneNext].map(name=>["/"+name,prefix+name])))+'[n]||i+n.slice(1)']
  ]);
  return result;
}
