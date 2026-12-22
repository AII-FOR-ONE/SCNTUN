// Keep the anonymous page independent from the authenticated portal payload.
export function publicHome(site,items,today) {
  const strings=(data,keys)=>Object.fromEntries(keys.split(" ").flatMap(key=>
    typeof data[key]==="string"?[[key,data[key]]]:[]));
  const rows=[{kind:"site",id:"site",data:strings(site,
    "name title school subtitle headline hero body image video logo crest crown color webTitle")}];
  const news=[], events=[];
  let line;
  const valid=s=>typeof s==="string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s));
  for(const {kind,data} of items) {
    if(!data || data.draft || data.hidden || data.private || data.published===false || data.status && data.status!=="published")continue;
    if(kind==="social" && typeof data.url==="string" && /^https:\/\/(lin\.ee|line\.me|page\.line\.me)\//i.test(data.url))line??=data.url;
    if(!valid(data.date)||!data.title?.trim?.())continue;
    if(kind==="news" && data.date<=today)news.push(strings(data,"date title"));
    if(kind==="event" && valid(data.end) && data.end>=data.date)events.push(strings(data,"date end title tag"));
  }
  const append=(kind,list)=>list.forEach((data,i)=>rows.push({kind,id:kind+i,data}));
  append("news",news.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4));
  append("event",events.sort((a,b)=>a.date.localeCompare(b.date)));
  if(line)append("social",[{url:line}]);
  return {route:"",role:"guest",rows,years:[],extra:{}};
}
