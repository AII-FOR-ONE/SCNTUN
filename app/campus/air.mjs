// Worker only. US EPA PM2.5 breakpoints (2024) use 24-hour averages.
// A raw hourly concentration is never treated as an index.
export function airIndex(pm) {
  const station = pm?.monitor;
  const avg = station?.avg ?? pm?.estimatedAvg;
  if (Number.isFinite(avg) && avg >= 0) {
    const concentration = Math.floor(avg * 10) / 10;
    const ranges = [
      [0, 9, 0, 50], [9.1, 35.4, 51, 100], [35.5, 55.4, 101, 150],
      [55.5, 125.4, 151, 200], [125.5, 225.4, 201, 300], [225.5, 325.4, 301, 500]
    ];
    const range = ranges.find(row => concentration <= row[1]);
    let index = "500+";
    if (range) {
      const [low, high, start, end] = range;
      index = Math.round(start + (concentration - low) * (end - start) / (high - low));
    }
    return {
      index, time: station?.time || pm.time,
      source: station?.avg != null ? "Air4Thai · " + station.name : "GISTDA · ค่าประมาณ",
      period: "คำนวณจาก PM2.5 เฉลี่ย 24 ชม."
    };
  }
  if (Number.isFinite(pm?.modelIndex) && pm.modelIndex >= 0) {
    return { index: Math.round(pm.modelIndex), source: "Open-Meteo / CAMS", time: pm.modelTime, period: "ค่าประมาณจากแบบจำลอง PM2.5" };
  }
  return null;
}

export function createAirPanel(React) {
  const h = React.createElement;
  function level(n) {
    if (n <= 50) return "ดี";
    if (n <= 100) return "ปานกลาง";
    if (n <= 150) return "เริ่มมีผลต่อกลุ่มเสี่ยง";
    if (n <= 200) return "มีผลต่อสุขภาพ";
    return n <= 300 ? "มีผลต่อสุขภาพมาก" : "อันตราย";
  }
  return function AirPanel({ pm }) {
    const a = pm?.aqi;
    const date = a?.time && new Date(a.time + (/Z$|[+-]\d\d:\d\d$/.test(a.time) ? "" : "+07:00"));
    return h("section", { className: "sc-index", "aria-live": "polite" },
      h("h3", null, "คุณภาพอากาศ · US AQI"),
      a ? h(React.Fragment, null,
        h("div", null, h("strong", null, a.index), h("span", null, level(a.index))),
        h("p", null, a.source), h("p", null, a.period),
        date && !isNaN(date) && h("time", { dateTime: date.toISOString() },
          date.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), " น."))
        : h("p", null, "ยังไม่มีข้อมูลดัชนีล่าสุด"));
  };
}
