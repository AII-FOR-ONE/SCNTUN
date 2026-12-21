// Open-Meteo supplies a PM2.5 subindex for each Bangkok hour. Ignore forecasts.
// Keep absent hours empty. Never convert an instantaneous concentration to AQI.
export function readings(legacy, model, fallback, now = Date.now()) {
  const hour = 3600000;
  const last = Math.floor(now / hour) * hour;
  const stamp = ms => new Date(ms + 7 * hour).toISOString().slice(0, 16);
  const valid = value => Number.isFinite(value) && value >= 0 && value <= 1000;
  const byTime = new Map();
  const history = model?.hourly;
  if (Array.isArray(history?.time)) history.time.forEach((time, i) => {
    const index = history.us_aqi_pm2_5?.[i];
    if (valid(index)) byTime.set(time, Math.round(index));
  });
  const current = model?.current;
  if (valid(current?.us_aqi_pm2_5)) byTime.set(current.time, Math.round(current.us_aqi_pm2_5));
  const hours = Array.from({length:12}, (_, i) => {
    const time = stamp(last - (11 - i) * hour);
    return { time, index: byTime.get(time) ?? null };
  });
  const latest = hours.slice(-2).reverse().find(item => item.index !== null);
  const backup = fallback(legacy);
  const aqi = latest ? {...latest, source:"Open-Meteo / CAMS", period:"ค่าประมาณ PM2.5 รายชั่วโมง"} :
    backup && backup.time && now - Date.parse(backup.time + "+07:00") < 3 * hour ? backup : null;
  return { ...legacy, aqi, hours, checked:now };
}

export function createIndex(React, refresh) {
  const h = React.createElement;
  const level = n => n <= 50 ? "ดี" : n <= 100 ? "ปานกลาง" : n <= 150 ? "เริ่มมีผลต่อกลุ่มเสี่ยง" :
    n <= 200 ? "มีผลต่อสุขภาพ" : n <= 300 ? "มีผลต่อสุขภาพมาก" : "อันตราย";
  function clock(time) {
    return new Date(time + "+07:00").toLocaleString("th-TH", {
      day:"numeric", month:"short", hour:"2-digit", minute:"2-digit", timeZone:"Asia/Bangkok"
    }) + " น.";
  }
  return function Index({pm}) {
    const [busy, setBusy] = React.useState(false);
    const [selected, select] = React.useState(null);
    const a = pm?.aqi, hours = pm?.hours || [];
    const chosen = hours.find(item => item.time === selected);
    const max = Math.max(50, ...hours.map(item => item.index ?? 0));
    return h("section",{className:"sc-index orbit-air"},
      h("div",{className:"air-top"},h("h3",null,"ฝุ่น PM2.5 · US AQI"),
        h("button",{type:"button",disabled:busy,onClick:async()=>{
          setBusy(true); select(null);
          try { await refresh(true); } finally { setBusy(false); }
        }},busy?"กำลังโหลด…":"อัปเดต")),
      h("section",{"aria-live":"polite"},a ? h(React.Fragment,null,
        h("div",null,h("strong",null,a.index),h("span",null,level(a.index))),
        h("p",null,a.period," · ",clock(a.time)),h("p",null,a.source)) :
        h("p",null,pm?"ไม่มีค่าล่าสุดจากแหล่งข้อมูล":"กำลังตรวจสอบคุณภาพอากาศ…")),
      pm?.failed && h("p",{role:"status"},"อัปเดตไม่สำเร็จ ลองอีกครั้ง"),
      hours.length>0 && h("figure",null,
        h("figcaption",null,"ย้อนหลัง 12 ชั่วโมง · US AQI"),
        h("section",{className:"air-bars"},...hours.map(row=>h("button",{
          type:"button", key:row.time, "aria-pressed":selected===row.time,
          "aria-label":clock(row.time)+" "+(row.index===null?"ไม่มีข้อมูล":"US AQI "+row.index),
          onClick:()=>select(row.time===selected?null:row.time)
        },h("b",null,row.index??"–"),h("i",{style:{height:row.index===null?"0":Math.max(3,Math.round(row.index/max*78))+"px"}}),
        h("small",null,row.time.slice(11,13))))),
        h("p",{"aria-live":"polite"},chosen ? clock(chosen.time)+" · "+(chosen.index===null?"ไม่มีข้อมูล":"US AQI "+chosen.index+" "+level(chosen.index)) :
          "แตะแท่งเพื่อดูเวลาและระดับฝุ่น"),
        h("a",{href:"https://open-meteo.com/en/docs/air-quality-api",target:"_blank",rel:"noreferrer"},"ข้อมูลกราฟจาก Open-Meteo / CAMS ↗")),
      pm?.checked && h("p",null,"ตรวจข้อมูลเมื่อ ",new Date(pm.checked).toLocaleTimeString("th-TH",{timeZone:"Asia/Bangkok",hour:"2-digit",minute:"2-digit"})," น."));
  };
}
