// Apply to the v89 Worker module before publishing a new version.
export function worker(source) {
 const start='async function Ft(t,e,r){'
 const news='news.push(strings(data,"date title"))'
 if(!source.includes(start)||!source.includes(news)||source.split("council-menu-89").length!==5)throw Error("Expected v89")
 return source.replaceAll("council-menu-89","council-hub-90").replace(news,`news.push({
   ...strings(data,"date title tag"),
   ...(typeof data.image==="string"&&data.image.startsWith("https://pub-cf2942af0b924250bed0728cf15c4623.r2.dev/")?{image:data.image}:{})
 })`).replace(start,start+String.raw`
 if(new URL(t.url).pathname==="/api/site-totals"){
   const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
   const origin=t.headers.get("Origin");
   if(t.method!=="POST"||t.headers.get("X-SC-View")!=="1"||!(origin===new URL(t.url).origin||origin==="https://scntun.pages.dev"))return reply({},403);
   if(!/^\d{1,3}$/.test(t.headers.get("Content-Length")||"")||Number(t.headers.get("Content-Length"))>100)return reply({},400);
   const body=await t.json().catch(()=>null);
   if(typeof body?.previous!=="string"||!/^([0-9]{4}-[0-9]{2}-[0-9]{2})?$/.test(body.previous))return reply({},400);
   try{
     const {data,error}=await v().rpc("scntun_record_view",{previous_day:body.previous});
     return error?reply({},503):reply(data);
   }catch{return reply({},503)}
 }
 `)
}
