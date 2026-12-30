import {keys,sections,labels,pictures,services,counts} from './story-fields.mjs'
const assets='https://pub-cf2942af0b924250bed0728cf15c4623.r2.dev/scntun-site/council-guide-118/'

// All copy is passed as plain React text. URL fields use the existing file picker.
function storyMedia(src){
 if(!src||!/^https:\/\//i.test(src)||/[\s"'\\<>]/.test(src))return undefined
 return 'url("'+src+'")'
}
function storyStyle(site,route=''){
 const cover=site[route.split('/').pop()+'Art']||site.sceneArt
 return {'--scene':storyMedia(cover),'--endpaper':storyMedia(site.footerArt),
   '--photo':storyMedia(campusMedia(site.image)),'--tint':site.color||'#2867bf'}
}
function storyText(key,fallback){
 const value=br?.rows?.find(row=>row.kind==='site')?.data?.[key]
 return typeof value==='string'&&value.trim()?value.trim():fallback
}
// Additional gold glints on the existing visibility-aware, reduced motion canvas.
function constellation(ctx,w,h,t){
 ctx.save()
 ctx.globalCompositeOperation='lighter'
 const tau=2*Math.PI
 for(let i=0;i<(w<620?28:52);i++){
   const x=w*((i*.61803)%1)+Math.cos(t*.35+i)*8
   const y=h*((i*.3797+.1)%1)+Math.sin(t*.56+i)*7
   const a=.5+.5*Math.sin(i*7.2+t*(1+i%4*.27))
   ctx.globalAlpha=.16+a*.68
   ctx.fillStyle=i%3?'#ffdc9c':'#b4ecff'
   ctx.beginPath()
   if(i%6){ctx.arc(x,y,.48+a*.75,0,tau)}
   else for(let j=0;j<8;j++){
     const r=(j%2?.83:4.9)*(.29+a)
     ctx.lineTo(x+Math.cos(j*tau/8)*r*.8,y+Math.sin(j*tau/8)*r)
   }
   ctx.fill()
 }
 // A travelling spark traces an arc toward the tower.
 const u=(t%8)/4.8
 if(u<1.15){
   const start=w<680?.04:0,finish=w<680?.55:.75
   ctx.fillStyle='#ffce78'
   for(let i=0;i<88;i++){
     const k=u-i*.00195
     if(k<0||k>1)continue
     const x=w*(start+(finish-start)*k)
     const y=h*((w<680?.45:.92)-Math.sin(k*1.51)*(w<680?.28:.58)-.22*k**6)+Math.sin(i*51+t)*i*.065
     ctx.globalAlpha=(1-i/88)*Math.min(1,(1-k)*12,k*18)
     ctx.beginPath();ctx.arc(x,y,i===0?3.4:.55+(i%7)*.15,0,tau);ctx.fill()
   }
 }
 ctx.restore()
}
export function storybook(source,base){
 function edit(a,b,end){
   const start=source.indexOf(a),stop=end?source.indexOf(end,start+a.length):start+a.length
   if(start<0||stop<0||source.lastIndexOf(a)!==start)throw Error('Story anchor '+a)
   source=source.slice(0,start)+b+source.slice(stop)
 }
 const json=JSON.stringify
 edit('function QC(e,t){','function QC(e,t){if(e==="site"&&'+json(keys)+'.includes(t))return false;')
 edit('contactHref scheduleUrl privacy hero','contactHref scheduleUrl '+keys.join(' ')+' privacy hero')
 edit('sh={...Wo,','sh={...Wo,...'+json(labels)+',')
 const groups=Object.entries(sections).map(([k,v])=>[k,Object.keys(v).join(' ')])
 // Theme is the second tab. Match contact tools by field so inserts don't move them.
 edit('e==="site"&&u===2&&','e==="site"&&YI[u]?.[1].split(" ").includes("contact")&&')
 edit('"https://.+|/[^/].*"',JSON.stringify(String.raw`https://.+|/(?!/).+`))
 edit('var YI=[[','var YI=[["ชื่อและตราโรงเรียน","title name school body webTitle subtitle image logo crest crown"],["ธีมและสี","theme color start end"],["Hero","headline hero heroArt mobileArt heroAlt video"],','["'+String.raw`\u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D`+'","contact url')
 edit('guide privacy terms"]],ZI=', 'guide privacy terms"],...'+json(groups.map(([name,fields],j)=>j?[name,fields]:['ปุ่มและข้อความ',fields.split(' ').slice(3).join(' ')]))+'],ZI=')
 edit('re=["image","logo","crest","crown","more","video"]','re=["image","logo","crest","crown","more","video",...'+json(pictures)+']')
 edit('F={value:p[S]??"",...e===','F={value:p[S]??"",...e==="site"&&'+json(keys)+'.includes(S)?{maxLength:'+json(pictures)+'.includes(S)?2048:500,"data-copy":S}:{},...e===')
 edit('pattern:S==="schoolPhone"?','inputMode:'+json(counts)+'.includes(S)?"numeric":F.inputMode,pattern:'+json(counts)+'.includes(S)?"[0-9]{1,12}":'+json(pictures)+'.includes(S)?"https://.+":S==="schoolPhone"?')
 edit('placeholder:e==="social"&&S==="url"?','placeholder:'+json(counts)+'.includes(S)?"อัตโนมัติ":'+json(pictures)+'.includes(S)?"อัปโหลดรูป หรือวาง URL https://":e==="social"&&S==="url"?')
 edit('e==="site"&&S==="image"?','e==="site"&&S==="image"?"รูปโรงเรียนในส่วนติดต่อ":e==="site"&&S==="headline"?"หัวเรื่อง Hero · เว้นว่างเพื่อใช้ชื่อย่อ":e==="site"&&S==="hero"?"ข้อความใต้หัวเรื่อง Hero":','e==="site"&&S==="title"?')
 edit('const journal=(function createJournal',[storyMedia,storyStyle,storyText,constellation].join('\n')+'\nconst journal=(function createJournal')
 edit('if(hero&&(theme==="default"||theme==="newyear"))campusLights()','if(hero&&theme!=="mourning")constellation(ctx,w,h,t)')
 edit('const d=Math.min(2,devicePixelRatio||1)\n   w=canvas.clientWidth','const d=Math.min(hero?1.35:2,devicePixelRatio||1)\n   w=canvas.clientWidth')
 // Restore the original keyboard-accessible jump menu in the guest header.
 const menu=base.slice(base.indexOf('function GuestMenu('),base.indexOf('function SchoolMenu(){',base.indexOf('function GuestMenu(')))
 if(!menu.includes('public-jumps'))throw Error('missing guest navigation')
 edit('function Welcome({rows,years}){',menu.replace('{jump}','{jump,site}').replace(/const items=\[.*?\];/,'const items=[["main",site.homeLabel||"หน้าแรก"],["services",site.policiesLabel||"บริการนักเรียน"],["latest",site.announcementsLabel||"ข่าวสาร"],["academic",site.calendarLabel||"ปฏิทิน"],["reach",site.contactLabel||"ติดต่อสภา"]];')+'function Welcome({rows,years}){')
 edit('h("div",{className:"nav-end"},GI(day,site)', 'h(GuestMenu,{jump,site}),h("div",{className:"nav-end"},GI(day,site)')
 edit('style:{"--brand":site.color||"var(--navy)"}','style:{"--brand":site.color||"var(--navy)",...storyStyle(site)}')
 edit('style:{"--brand":ae},children:[a&&A.jsx(CouncilSky','style:{"--brand":ae,...storyStyle(d,a)},children:[a&&A.jsx(CouncilSky')
 edit('const image=campusMedia(site.image)', 'const castle="'+assets+'academy118.webp",image=site.heroArt||castle;\n    const narrow=React.useMemo(()=>matchMedia("(max-width:700px)"),[]),small=React.useSyncExternalStore(React.useCallback(fn=>{narrow.addEventListener("change",fn);return ()=>narrow.removeEventListener("change",fn)},[narrow]),()=>narrow.matches),poster=small&&site.mobileArt||image;const title=site.headline?.trim()||site.name||"SCNTUN";\n    ','const calendar=guest?')
 edit('className:"hero", "aria-labelledby"','className:"hero","data-custom":!!(site.heroArt||site.video||site.mobileArt),"data-long":title.length>10,"aria-labelledby"')
 edit('className:"campus-photo",alt:"",src:image','className:"campus-photo",alt:site.heroAlt||"",src:poster')
 edit('onError:e=>{const el=e.currentTarget;if(el.src===image','onError:e=>{const el=e.currentTarget;const bad=el.getAttribute("src");if(bad!==castle)el.src=bad===image?castle:image}}),\n      ','site.video&&h(Film')
 edit('site.video,poster:image','site.video,poster')
 edit('h(journal.Badges,{site}),h("div",{className:"hero-kicker"}','h(journal.Badges,{site}),h("div",{className:"hero-kicker"},site.ribbon||site.subtitle||"Student Council"),h("h1",{id:"council-title"},title),\n        ','h("p",null,site.hero&&')
 edit('className:"start-service",onClick:()=>request("/policies","บริการนักเรียน")},"เข้าสู่บริการนักเรียน"','className:"start-service",onClick:jump("services")},site.entryText||"สำรวจบริการ"')
 edit('href:"#hub",onClick:jump("hub")},"ดูข่าว"','href:"#latest",onClick:jump("latest")},site.newsButton||"ข่าวสารล่าสุด"')
 edit('jump("services")},"เข้าสู่บริการ"','jump("services")},site.entryText||"สำรวจบริการ"')
 edit('h(CalendarIcon,{size:18}),"ปฏิทินกิจกรรม"','h(CalendarIcon,{size:18}),site.calendarButton||"ปฏิทินกิจกรรม"')
 edit('jump("upcoming")},"กิจกรรม"','jump("upcoming")},site.eventButton||"กิจกรรม"')
 edit('h(Chat,{size:17}),"ติดต่อสภา"','h(Chat,{size:17}),site.feedbackButton||"ติดต่อสภา"')
 edit('h(Chat,{size:17}),"เพิ่มเพื่อนใน LINE"','h(Chat,{size:17}),site.lineButton||"เพิ่มเพื่อนใน LINE"')
 edit('h("span",null,"เข้าสู่ระบบ",h("span",{className:"login-detail"},"ด้วย Google"))','h("span",null,storyText("loginText","เข้าสู่ระบบ"),h("span",{className:"login-detail"},storyText("loginNote","ด้วย Google")))')
 edit('"ใช้บัญชี @ntun.ac.th หรือบัญชีที่ได้รับสิทธิ์"','site.loginHint||"ใช้บัญชี @ntun.ac.th หรือบัญชีที่ได้รับสิทธิ์"')
 edit('function QuickServices(){','function QuickServices({site,request}){')
 edit('P.jsx(journal.QuickServices,{})','P.jsx(journal.QuickServices,{site:e})')
 edit('h(journal.News,{rows:news,front:true,request})','h(journal.QuickServices,{site,request}),h(journal.News,{rows:news,front:true,request})')
 edit('h("h2",null,"บริการนักเรียน"),\n      h("div",{className:"service-tools"}','h("h2",null,site.serviceTitle||site.policiesLabel||"บริการนักเรียน"),\n      h("div",{className:"service-tools"}')
 edit('edit?"เสร็จแล้ว":"จัดทางลัด"','edit?site.pinDone||"เสร็จแล้ว":site.pinText||"จัดทางลัด"')
 edit('h("a",{href:"/policies"},"ดูทั้งหมด",h(Arrow','h("a",{href:"/policies",onClick:request?ev=>{ev.preventDefault();request("/policies",site.serviceTitle||"บริการนักเรียน")}:undefined},site.allText||"ดูทั้งหมด",h(Arrow')
 edit('const active=pins.includes(id)','const active=pins.includes(id),j='+json(services)+'.indexOf(id),url=id==="feedback"?"/feedback":"/policies/"+id,art=storyMedia(site["art"+j]);title=site["tile"+j]||title;desc=site["hint"+j]||desc')
 edit('key:id,"data-service":id','key:id,"data-service":id,"data-art":!!art,style:{"--portrait":art}')
 edit('}:{href:id==="feedback"?"/feedback":"/policies/"+id}', ' }:{href:url,onClick:request?ev=>{ev.preventDefault();request(url,title)}:undefined}')
 edit('h("h2",null,"ข่าวประชาสัมพันธ์")','h("h2",null,storyText("newsTitle","ข่าวประชาสัมพันธ์"))')
 edit('},"ดูข่าวทั้งหมด",h(Arrow','},storyText("allNews","ดูข่าวทั้งหมด"),h(Arrow')
 edit(':"ยังไม่มีประกาศจากสภานักเรียน"',':storyText("emptyNews","ยังไม่มีประกาศจากสภานักเรียน")')
 edit('label:"Upcoming",title:"กิจกรรมที่กำลังจะมาถึง"','label:site.eventTag||"Upcoming",title:site.eventTitle||"กิจกรรมที่กำลังจะมาถึง"')
 edit('listing(upcoming,"ยังไม่มีกิจกรรมที่กำหนดวันไว้","/calendar","ดูกิจกรรมในปฏิทิน")','listing(upcoming,site.emptyEvents||"ยังไม่มีกิจกรรมที่กำหนดวันไว้","/calendar",site.eventLink||"ดูกิจกรรมในปฏิทิน")')
 edit('label:"Academic Calendar",title:"ปฏิทินการศึกษา"','label:site.datesTag||"Academic Calendar",title:site.datesTitle||"ปฏิทินการศึกษา"')
 edit('label:"Feedback",title:"แจ้งปัญหาและข้อเสนอแนะ"','label:site.storyTag||"Feedback",title:site.storyTitle||"ส่งเสียงถึงสภา"')
 edit('h("p",null,"เข้าสู่ระบบเพื่อส่งเรื่อง','h("p",null,site.storyBody||"เข้าสู่ระบบเพื่อส่งเรื่อง')
 edit(')},"ส่งเรื่องถึงสภา",arrow()',')},site.writeText||"ส่งเรื่องถึงสภา",arrow()')
 edit(')},"เรื่องของฉัน",arrow()',')},site.mineText||"เรื่องของฉัน",arrow()')
 edit('"SCNTUN  /  รับฟังนักเรียน"),h("h2",null,"ส่งเสียงถึงสภา")','storyText("storyTag","Feedback")),h("h2",null,storyText("storyTitle","ส่งเสียงถึงสภา"))')
 edit('["/feedback","แจ้งปัญหาหรือเสนอไอเดีย"],["/feedback#mine","เรื่องของฉันและคำตอบจากสภา"]','["/feedback",storyText("writeText","แจ้งปัญหาหรือเสนอไอเดีย")],["/feedback#mine",storyText("mineText","เรื่องของฉันและคำตอบจากสภา")]')
 const encoded=s=>'"'+s.replace(/[ก-๛]/g,c=>'\\u'+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0'))+'"'
 for(const [key,text] of Object.entries({eventTitle:'กิจกรรมที่กำลังจะมาถึง',datesTitle:'ปฏิทินการศึกษา',pollHeading:'แบบสอบถาม',emptyEvents:'ยังไม่มีกิจกรรมที่กำหนดวันไว้',nextDates:'กำหนดการที่ใกล้ถึง',emptyDates:'ยังไม่มีกำหนดการใหม่',footerTitle:'ติดต่อสภานักเรียน'})){
   for(const prefix of ['children:','title:'])source=source.replaceAll(prefix+encoded(text),prefix+'storyText("'+key+'",'+encoded(text)+')')
 }
 for(const [key,text] of [['eventTag','Upcoming'],['datesTag','Academic Calendar']])edit('label:"'+text+'"','label:storyText("'+key+'","'+text+'")')
 edit('children:[T,(0,A.jsx)("em",{children:$[a]})]','children:[d["page_"+a]||T,!d["page_"+a]&&(0,A.jsx)("em",{children:$[a]})]')
 edit('children:N?.id==="portfolio-camp"&&N.data.body===','children:d["lead_"+a]||(N?.id==="portfolio-camp"&&N.data.body===')
 edit('N?.data.body||EO[a]})','N?.data.body||EO[a])})')
 edit('(0,V.jsx)("h1",{children:r}),(0,V.jsx)("p",{children:s})','(0,V.jsx)("h1",{children:storyText("page_"+location.pathname.slice(1),r)}),(0,V.jsx)("p",{children:storyText("lead_"+location.pathname.slice(1),s)})')

 edit('edit?"แตะบริการที่อยากให้ขึ้นก่อน แล้วกดเสร็จแล้ว · เลือก "+pins.length','edit?(site.pinNote||"แตะบริการที่อยากให้ขึ้นก่อน แล้วกดเสร็จแล้ว")+" · เลือก "+pins.length')
 edit('className:"read-story"},"อ่านต่อ"','className:"read-story"},storyText("readText","อ่านต่อ")')
 edit('placeholder:"ค้นหาหัวข้อหรือเนื้อหาข่าว"','placeholder:storyText("newsSearch","ค้นหาหัวข้อหรือเนื้อหาข่าว")')
 edit('rows.length?"ไม่พบข่าวที่ตรงกับคำค้น"','archive&&(q||tag)?"ไม่พบข่าวที่ตรงกับคำค้น"')
 edit('className:"poster-alt"},h(Megaphone,{size:40}),h("span",null,"SCNTUN")','className:"poster-alt"},h(Megaphone,{size:40}),h("span",null,storyText("name","SCNTUN"))')
 edit('},"ติดต่อทาง LINE",arrow()', '},site.lineButton||"ติดต่อทาง LINE",arrow()')
 edit('},"โทร. "+links.schoolPhone','},(site.phoneText||"โทร.")+" "+links.schoolPhone')
 edit('children:'+encoded('โรงเรียนในฝัน')+'}),!n&&activeSchedule','children:storyText("mapHeading","โรงเรียนในฝัน")}),!n&&activeSchedule')
 edit('children:'+encoded('แผงผู้ดูแล')+'})]}),(0,w.jsxs)("span",{children:[(0,w.jsx)(yr','children:storyText("adminHeading","แผงผู้ดูแล")})]}),(0,w.jsxs)("span",{children:[(0,w.jsx)(yr')
 edit('href:"/guide",children:'+encoded('คู่มือการใช้งาน')+'}),(0,A.jsx)(ve,{href:"/terms",children:'+encoded('ข้อกำหนดการใช้งาน'),'href:"/guide",children:d.guideText||"คู่มือการใช้งาน"}),(0,A.jsx)(ve,{href:"/terms",children:d.termsText||"ข้อกำหนดการใช้งาน"')
 edit('label:"Surveys"','label:storyText("pollTag","Surveys")')
 for(const [key,str] of Object.entries({
  eventLead:'กิจกรรมในโรงเรียน ค่าย และการแข่งขันที่ยังเปิดรับสมัคร',campLink:'ดูค่ายและการแข่งขันทั้งหมด ',
  pollLead:'ร่วมโหวตหรือสร้างโพลเพื่อฟังความคิดเห็นของเพื่อน ๆ',pollLink:'ดูโพลในคอมมูนิตี้ ',
  datesLead:'วันหยุด วันสอบ และกิจกรรมโรงเรียน เลือกวันที่เพื่อดูรายละเอียด',calendarLink:'เปิดปฏิทินฉบับเต็ม '
 }))edit(encoded(str),'storyText("'+key+'",'+encoded(str)+')')
 edit('review?"ตรวจสอบเรื่อง":"แจ้งปัญหา"','review?"ตรวจสอบเรื่อง":storyText("page_feedback","แจ้งปัญหา")')
 edit('review?"ตรวจข้อมูลให้ครบก่อนส่งถึงสภานักเรียน":"แจ้งปัญหาที่พบในโรงเรียน หรือเสนอไอเดียให้สภานักเรียน"','review?"ตรวจข้อมูลให้ครบก่อนส่งถึงสภานักเรียน":storyText("lead_feedback","แจ้งปัญหาที่พบในโรงเรียน หรือเสนอไอเดียให้สภานักเรียน")')
 edit('className:"policy panel",href:serviceUrl(F)','className:"policy panel","data-service":F,style:{"--portrait":storyMedia(d["art"+'+json(services)+'.indexOf(F)])},href:serviceUrl(F)')
 edit('h("p",null,site.school)','h("p",null,[site.school,site.body].filter(Boolean).join(" · "))')
 edit('children:['+encoded('ปีการศึกษา ')+',o[0]]}),(0,A.jsx)("p",{children:d.school})','children:d.yearText||['+encoded('ปีการศึกษา ')+',o[0]]}),(0,A.jsx)("p",{children:[d.school,d.body].filter(Boolean).join(" · ")})')
 edit('children:['+String.raw`"\xA9 "`+',Number(o[0])-543','children:d.creditText||['+String.raw`"\xA9 "`+',Number(o[0])-543')
 edit('children:'+encoded('บริการนักเรียน')+'}),services.map','children:d.serviceTitle||d.policiesLabel||"บริการนักเรียน"}),services.map')
 edit('h(journal.Stats),','h(journal.Stats,{site}),')
 edit('A.jsx(journal.Stats,{})','A.jsx(journal.Stats,{site:d})')
 edit('function Stats(){','function Stats({site}){')
 edit('const value=n=>Number.isFinite(n)?n.toLocaleString("th-TH"):"–";',`const value=(manual,live)=>manual?.trim()?Number(manual).toLocaleString("th-TH"):Number.isFinite(live)?live.toLocaleString("th-TH"):"–";
   const custom=[site.peopleCount,site.viewsCount,site.totalCount].some(v=>v?.trim());`)
 edit('className:"visit-stats","aria-label"','className:"visit-stats","data-wide":[site.peopleCount||counts?.visitors,site.viewsCount||counts?.views,site.totalCount||counts?.total].some(n=>Number(n)>999999),"aria-label"')
 edit('icon("stats"),"สถิติผู้เข้าชมวันนี้"','icon("stats"),site.statsTitle||"สถิติการเข้าชม"')
 edit('value(counts?.visitors)','value(site.peopleCount,counts?.visitors)')
 edit('value(counts?.views)','value(site.viewsCount,counts?.views)')
 edit('icon("people"),"เบราว์เซอร์"','icon("people"),site.peopleLabel||"เบราว์เซอร์วันนี้"')
 edit('icon("eye"),"ครั้งที่เปิดหน้า"','icon("eye"),site.viewsLabel||"เปิดหน้าวันนี้"')
 edit('counts&&h("div",{className:"visit-total"}','h("div",{className:"visit-total"}')
 edit('h("span",null,"ยอดเปิดหน้าสะสม"),h("strong",null,value(counts.total)," ครั้ง")','h("span",null,site.totalLabel||"เปิดหน้าสะสม"),h("strong",null,value(site.totalCount,counts?.total))')
 edit('counts&&h("small",null,"เริ่มนับ ",dateText(counts.since))','h("small",null,custom?"มีตัวเลขที่สภานักเรียนกำหนด":counts?(site.sinceLabel||"เริ่มนับ")+" "+dateText(counts.since):"")')
 edit('},"กลับด้านบน ↑"','},site.topText||"กลับด้านบน ↑"')
 edit('h("strong",null,"ติดต่อสภานักเรียน"),\n            h("address"','h("strong",null,site.footerTitle||"ติดต่อสภานักเรียน"),\n            h("address"')
 edit('years?.[0]&&h("p",null,"ปีการศึกษา ",years[0])','h("p",null,site.yearText||(years?.[0]?"ปีการศึกษา "+years[0]:""))')
 edit('className:"guest-credit"},"© ",Number','className:"guest-credit"},site.creditText||"© "+(Number')
 edit('||new Date().getFullYear()," ",site.title||"สภานักเรียน"," ",site.school','||new Date().getFullYear())+" "+(site.title||"สภานักเรียน")+" "+site.school')
 return source
}
