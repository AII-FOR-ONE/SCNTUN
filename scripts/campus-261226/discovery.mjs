// The existing Worker supplies Bangkok date helpers, RSS reader and CampHub detail parser.
export function discovery93(){
 const endpoints={
   "Dek-D":"https://www.dek-d.com/activity/",
   "TumPort":"https://www.tumport.com/events",
   "TCASter":"https://tcaster.net/activities-and-camps/"
 }
 function kind(title){
   return /แข่ง|ประกวด|ชิงรางวัล|hackathon|contest|competition/i.test(title)?"การแข่งขัน":/ค่าย|camp|แคมป์/i.test(title)?"ค่าย":"กิจกรรม"
 }
 function item(source,title,url,date,extra={}){
   if(!title||!date||!/^https:\/\/(?:www\.camphub\.in\.th|www\.dek-d\.com|tcaster\.net|www\.tumport\.com)\/[^\s\\]+$/i.test(url))return
   title=te(title).slice(0,180)
   if(/ยกเลิก|ประกาศผล|สรุปผล|เต็มแล้ว|ปิดรับแล้ว|พนัน|คาสิโน|บุหรี่|สุรา|เบียร์/.test(title))return
   const data={title,url,date,source,checked:Date.now(),tag:kind(title),body:"",...extra}
   if(ze(data)&&qe(data)<Date.now()+366*86400000)return {kind:"camp",id:"rss-"+url,data}
 }
 function parse(name,s){
   let rows=[]
   if(name==="Dek-D"){
     for(const block of s.split(/<a\s+class="l-topic"/i).slice(1,41)){
       const [,url,title]=block.match(/href="(https:\/\/www\.dek-d\.com\/activity\/view\/\d+)"\s+title="([^"]+)"/)||[]
       const dates=te(block.match(/<p class="date">(.{0,180}?)<\/p>/)?.[1]||"").replace(/^วันจัด\s*/,"").split(/\s+[-–]\s+/)
       if(!url||!dates.length)continue
       const date=De("หมดเขต "+dates.at(-1))
       rows.push(item(name,title,url,date,{eventOnly:true,body:"วันจัด "+dates.join(" – ")}))
     }
   }else if(name==="TumPort"){
     const html=s.replaceAll('\\"','"')
     for(const hit of html.matchAll(/\{"id":\d+,"title":"[^{}]{5,6000}?"source_url":"https:\/\/www\.camphub\.in\.th\/[^"\s]+"\}/g)){
       try{
         const data=JSON.parse(hit[0])
         if(!data.register_deadline||data.event_date&&data.event_date.slice(0,10)<E(Date.now()))continue
         rows.push(item(name,data.title,data.source_url,data.register_deadline.slice(0,10),{topics:data.category,body:[data.location,data.fee].filter(Boolean).join(" · ").slice(0,125)}))
       }catch{}
     }
   }else if(name==="TCASter"){
     const title=s.match(/property="og:title" content="([^"]+)"/)?.[1]?.replace(/\s*[-|] TCASter.*$/i,"")
     const url=s.match(/rel="canonical" href="([^"]+)"/)?.[1]
     const content=te(s.split("</head>").pop().replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi," ").slice(0,500000))
     if(!/ปิดรับสมัครแล้ว|สิ้นสุดการรับสมัครแล้ว/.test(content))rows.push(item(name,title,url,De(content)))
   }
   return rows.filter(Boolean)
 }
 async function get(url,json=false){
   const res=await fetch(url,{signal:AbortSignal.timeout(8000),headers:{"User-Agent":"SCNTUN/2.0 (+https://scntun.pages.dev/contact)"},cf:{cacheTtl:1200,cacheEverything:true}})
   if(!res.ok||Number(res.headers.get("content-length"))>3000000)throw Error("HTTP "+res.status)
   const body=await res.text()
   if(body.length>3000000)throw Error("Size")
   return json?JSON.parse(body):body
 }
 async function extra(name,previous){
   const body=await get(endpoints[name])
   if(name!=="TCASter")return parse(name,body)
   const refs=[...new Set(Array.from(body.matchAll(/href="(https:\/\/tcaster\.net\/activities-and-camps\/[^\s"?#/]+\/)"/gi),m=>m[1]))]
   const all=await Promise.allSettled(refs.slice(0,5).map(async url=>parse(name,await get(url))))
   const fresh=all.flatMap(x=>x.value||[])
   return fresh.concat(previous.filter(x=>!refs.slice(0,5).includes(x.data.url)&&G(x)))
 }
 async function hub(previous){
   const known=new Map(previous.filter(G).map(row=>[row.data.url,row]))
   let posts
   try{
     posts=await get(St,true)
     if(!Array.isArray(posts)||!posts.length)throw Error("index")
   }catch{
     posts=[]
     const html=await get("https://www.camphub.in.th/search-results/")
     for(const entry of html.matchAll(/<article\b[^>]*?class="([^"]+)"[^>]*>([\s\S]*?)<\/article>/gi)){
       const link=entry[2].match(/href="(https:\/\/www\.camphub\.in\.th\/[^\s"?#/]+\/)"/)?.[1]
       if(link)posts.push({link,class_list:entry[1].split(/\s+/)})
     }
   }
   let queue=[]
   for(const x of posts){
     if(!/^https:\/\/www\.camphub\.in\.th\/[^\s/?#]+\/?$/.test(x.link)||!Array.isArray(x.class_list))continue
     if(x.class_list.includes("tag-timeout")||!x.class_list.some(c=>/^tag-mattayom-[1-6]$/.test(c))){known.delete(x.link);continue}
     queue.push(x)
   }
   const latest=queue.slice(0,5),rest=queue.slice(5)
   // Rotate through the index so a few broken or expired articles cannot starve the rest.
   const pos=Math.floor(Date.now()/L)*12%Math.max(1,rest.length)
   queue=[...latest,...rest.slice(pos),...rest.slice(0,pos)].slice(0,17)
   let read=0
   const end=Date.now()+22000
   await Promise.all(Array.from({length:4},async()=>{
     while(queue.length&&Date.now()<end){
       const post=queue.shift()
       try{
         let html=await get(post.link)
         if(!/data-regto="/.test(html))continue
         if(!post.title)post.title={rendered:html.match(/property="og:title" content="([^"]+)"/)?.[1]||""}
         if(!post.date)post.date=html.match(/property="article:published_time" content="([^"]+)"/)?.[1]||""
         let row=jt(post,html)
         read++
         if(row)known.set(post.link,row)
         else known.delete(post.link)
       }catch(err){if(/^HTTP (404|410)$/.test(err.message))known.delete(post.link)}
     }
   }))
   if(!read)throw Error("No details")
   return [...known.values()]
 }
 return {parse,hub,extra,endpoints}
}
export function worker93(src){
 function replace(a,b){
  if(src.split(a).length!==2)throw Error('Worker anchor '+a)
  src=src.replace(a,()=>b)
 }
 replace('social:"title url body image"','social:"title url body image pinned"')
 replace('function ke(t,e){','function ke(t,e){if(t==="social"&&e==="pinned")return false;')
 replace('async function He(t={},e=!1){',discovery93.toString()+';const streams93=discovery93();async function He(t={},e=!1){')
 replace('Object.keys(M).map(async n=>','Object.keys({...M,...streams93.endpoints}).map(async n=>')
 replace('if(n==="CAMPHUB")try{let p=await Pt(t[n]?.rows||[],a);',`if(streams93.endpoints[n]){
     let rows=await streams93.extra(n,t[n]?.rows||[]);
     if(rows.length)r[n]={at:Date.now(),rows};
     return
   }
   if(n==="CAMPHUB")try{let p=await streams93.hub(t[n]?.rows||[]);`)
 replace('if((n==="CAMPHUB"||n==="Contest Thailand")&&Date.now()-l>24*L)','if(n==="Contest Thailand"&&Date.now()-l>24*L)')
 replace('Date.now()-t.data.checked<24*L','Date.now()-t.data.checked<72*L')
 replace('scntun-site/discovery-v2.json','scntun-site/discovery-v3.json')
 replace('let u=t[n]?.rows||[],o=n==="calendar"', 'if(n==="CAMPHUB"&&!d.length)return;let u=t[n]?.rows||[],o=n==="calendar"')
 replace('function re(t){let e=new Set;return{rows:Object.values(t).flatMap(n=>n.rows)',`function re(t){let e=new Set,seen93=new Set;
  const key93=r=>r.data.title.toLowerCase().replace(/[^a-z0-9ก-๙]/gu,"");
  const rows93=Object.values(t).flatMap(n=>n.rows).sort((a,b)=>Number(!!a.data.eventOnly)-Number(!!b.data.eventOnly));
  return{rows:rows93.filter(r=>{
    if(r.kind!=="camp"||!G(r))return true;
    const k=key93(r);if(k.length<10)return true;
    if(seen93.has(k))return false;
    seen93.add(k);return true
  })`)
 replace('if(n==="/api/discover")return Response.json(await ne(e.FILES,r),{headers:S})','if(n==="/api/discover")return Response.json(await ne(e.FILES,r),{headers:{...S,"Cache-Control":"private,no-store"}})')
 if(src.split('council-crest-92').length!==5)throw Error("release")
 return phone95(src).replaceAll('council-crest-92','council-owned-95')
}

// Only admin-managed social links may store normalized phone numbers.
export function phone95(src){
 const loop='for(let r of["url","image","logo","crest","crown"])if(e[r]&&'
 const gate='return!(t==="social"&&!'
 if([loop,gate].some(key=>src.split(key).length!==2))throw Error("Contact validator changed")
 return src.replace(loop,String.raw`const tel95=t==="social"&&/^tel:\+?\d{7,15}$/.test(e.url);`+loop+'!(tel95&&r==="url")&&')
           .replace(gate,'return!(t==="social"&&!tel95&&!')
}
