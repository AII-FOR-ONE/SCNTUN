// Deliberately limited to the v74 host. Fail before writing if its anchors change.
export function buildOrbit(files, sources, css) {
  const rev="orbit-8a71b7a2-v1", old="campus-5db4848a-v1";
  let server=files["worker.mjs"], client=files["app.js"];
  function edit(s,start,body,end) {
    const i=s.indexOf(start), j=end?s.indexOf(end,i+start.length):i+start.length;
    if(i<0||i!==s.lastIndexOf(start)||j<0) throw Error("Expected v74 anchor "+start);
    return s.slice(0,i)+body+s.slice(j);
  }
  for (const name of ["app.js","app.css"]) {
    server=edit(server,name+"?v="+old,name+"?v="+rev);
    server=edit(server,old+"/"+name,rev+"/"+name);
  }
  server=edit(server,"crest crown color webTitle","crest crown color webTitle theme start end");
  server=edit(server,"&current=pm2_5,us_aqi_pm2_5&timezone","&current=pm2_5,us_aqi_pm2_5&hourly=us_aqi_pm2_5&past_days=1&forecast_days=1&timezone");
  server=edit(server,"pm:It(e?.data,r?.current,a)","pm:readings(It(e?.data,r?.current,a),r,airIndex)");
  server=edit(server,"async function W() {",sources.readings+"\nasync function W(){return scLocalWeather()}\n","async function scVerifiedUser()");
  server=edit(server,'Response.json(await W(),{headers:S})','Response.json(await W(),{headers:{...S,"Cache-Control":"private,no-store"}})');
  client=edit(client,"function UI(){","","function dc({src:");
  const components=`
    const OrbitSky=(${sources.createSpace})(Qt,${sources.paintSky});
    const campusHome=(${sources.createCover})({
      React:Qt, Sky:OrbitSky, Mark:OO, Seals:jI, Arrow:Ut, Film:IO, Google:_0, signIn:vr, date:ka, season:GI
    });
    const UI=(${sources.createReports})(Qt,Ut,Re,OrbitSky);
    const scAir=(${sources.createIndex})(Qt,L2);
  `;
  client=edit(client,"const campusHome = (function createHome(",components,"(function edgeGuard()");
  client=edit(client,'i.target.closest(".campus-guest")','i.target.closest(".orbit-guest")');
  client=edit(client,'a&&a!=="admin"&&(0,A.jsx)(d2,{theme:E,dark:l,compact:!0})',
    'false');
  client=edit(client,'className:D?"page-title school-title":"page-title",children:[D&&',
    'className:D?"page-title school-title":"page-title",children:[A.jsx(OrbitSky,{theme:E,mode:"inner"}),D&&');
  client=edit(client,'(0,A.jsx)(UI,{role:t})','A.jsx(UI,{role:t,theme:E})');
  client=edit(client,'(0,A.jsx)(qI,{rows:e})','A.jsx(qI,{rows:e,theme:E})');
  client=edit(client,'function qI({rows:e})','function qI({rows:e,theme})');
  client=edit(client,'function c0(){let[e,t]=','function c0({theme}){let[e,t]=');
  client=client.replaceAll('(0,k.jsx)(c0,{})','k.jsx(c0,{theme})');
  client=edit(client,'className:"cm-intro",children:[','className:"cm-intro",children:[q.jsx(OrbitSky,{theme,mode:"inner"}),');
  client=edit(client,'async function L2(e)',`async function L2(force){
    if(!ih()||document.hidden||!force&&Date.now()-R0<180000&&Math.floor(R0/36e5)===Math.floor(Date.now()/36e5))return;
    if(mc)return mc;
    mc=(async()=>{
      try{
        const res=await fetch("/api/conditions",{cache:"no-store",signal:AbortSignal.timeout(8500)});
        if(!res.ok)throw Error("conditions");
        $s=await res.json();R0=Date.now();
      }catch{
        const stale=!$s||Date.now()-R0>900000;
        $s={weather:stale?null:$s.weather,pm:{...(stale?{}:$s.pm),failed:true}};
      }finally{mc=undefined;if(ih())uh()}
    })();
    return mc;
  }`,"async function gc(e=!1)");
  const sheet=files["app.css"];
  const start=sheet.indexOf("/* Keep the document still.");
  const end=sheet.indexOf("/* Annual policies read");
  if(start<0||end<start)throw Error("Unexpected stylesheet");
  return {"worker.mjs":server,"app.js":client,"app.css":sheet.slice(0,start)+sheet.slice(end)+"\n"+css};
}
