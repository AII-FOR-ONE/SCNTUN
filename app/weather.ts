// Map embedded by the school at https://www.ntun.ac.th/contact
const lat = 13.75566,
  lng = 100.68027;
const query = "latitude=" + lat + "&longitude=" + lng;
const valid = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= 0 && n < 1000;
function recent(local: string, hours: number) {
  if (typeof local !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(local))
    return false;
  const age = Date.now() - Date.parse(local + "+07:00");
  return age >= -300000 && age < hours * 3600000;
}
function numeric(input: unknown) {
  return typeof input === "string" && /^\d+(\.\d+)?$/.test(input.trim())
    ? Number(input)
    : input;
}
// Air4Thai PM25 is a rolling 24-hour station reading, not the hourly AQI.
export function nearbyMonitor(payload: any) {
  let result: { name: string; time: string; km: number; avg: number } | null =
    null;
  let best = 10;
  if (!Array.isArray(payload?.stations)) return null;
  for (const s of payload.stations) {
    const aq = s?.AQILast,
      value = numeric(aq?.PM25?.value);
    const y = numeric(s?.lat),
      x = numeric(s?.long);
    if (
      !valid(value) ||
      !valid(x) ||
      !valid(y) ||
      typeof s?.nameTH !== "string" ||
      !s.nameTH.trim()
    )
      continue;
    const time = aq.date + "T" + String(aq.time).slice(0, 5);
    if (!recent(time, 3)) continue;
    const km =
      111.2 * Math.hypot(y - lat, (x - lng) * Math.cos((lat * Math.PI) / 180));
    if (km > best) continue;
    best = km;
    result = {
      name: s.nameTH.slice(0, 100),
      time,
      km: +km.toFixed(1),
      avg: +value.toFixed(1),
    };
  }
  return result;
}
function historyAt(g: any) {
  const history = g?.graphHistory24hrs;
  if (!Array.isArray(history)) return [];
  return history
    .filter(
      (row) =>
        Array.isArray(row) &&
        valid(row[0]) &&
        typeof row[1] === "string" &&
        recent(row[1].slice(0, 16), 26),
    )
    .map(([value, time]) => ({
      time: time.slice(0, 16),
      value: +value.toFixed(1),
    }))
    .sort((a, b) => a.time.localeCompare(b.time));
}
export function dustReading(g: any, fallback: any) {
  // GISTDA encodes Thai wall time with a Z suffix. Cross-check its local clock.
  const latest = historyAt(g).at(-1);
  const time = latest?.time;
  if (
    time &&
    g.datetimeEng?.timeEng === time.slice(11) &&
    recent(time, 3) &&
    valid(g.pm25) &&
    Math.abs(latest.value - g.pm25) < 0.11
  ) {
    return {
      value: +g.pm25.toFixed(1),
      time,
      source: "GISTDA",
      avg: valid(g.pm25Avg24hrs) ? +g.pm25Avg24hrs.toFixed(1) : null,
    };
  }
  if (valid(fallback?.pm2_5) && recent(fallback.time, 3))
    return {
      value: +fallback.pm2_5.toFixed(1),
      time: fallback.time,
      source: "CAMS",
      avg: null,
    };
  return null;
}
export function localDust(g: any, fallback: any, stations: any) {
  const hourly = dustReading(g, fallback);
  const monitor = nearbyMonitor(stations);
  if (!hourly && !monitor) return null;
  const history = hourly?.source === "GISTDA" ? historyAt(g).slice(-6) : [];
  const reading = hourly ?? {
    time: monitor!.time,
    source: "Air4Thai",
    value: null,
    avg: null,
  };
  return {
    ...reading,
    history,
    monitor,
    avg: monitor?.avg ?? reading.avg,
    estimatedAvg: reading.avg,
  };
}
export async function conditions() {
  async function read(url: string) {
    try {
      const options = {
        next: { revalidate: 300 },
        cf: { cacheEverything: true, cacheTtl: 300 },
        signal: AbortSignal.timeout(3600),
      };
      const res = await fetch(url, options);
      if (res.ok) return await res.json();
    } catch {}
    return null;
  }
  const [local, dust, sky, metar, stations] = await Promise.all([
    read(
      "https://pm25.gistda.or.th/rest/getPm25byLocation?lat=" +
        lat +
        "&lng=" +
        lng,
    ),
    read(
      "https://air-quality-api.open-meteo.com/v1/air-quality?" +
        query +
        "&current=pm2_5&timezone=Asia%2FBangkok",
    ),
    read(
      "https://api.open-meteo.com/v1/forecast?" +
        query +
        "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FBangkok&forecast_days=1",
    ),
    read("https://aviationweather.gov/api/data/metar?ids=VTBS&format=json"),
    read("https://air4thai.pcd.go.th/services/getNewAQI_JSON.php"),
  ]);
  const c = sky?.current,
    d = sky?.daily,
    m = metar?.[0];
  const obs =
    m?.icaoId === "VTBS" && Number.isFinite(m.obsTime)
      ? new Date(m.obsTime * 1000 + 7 * 3600000).toISOString().slice(0, 16)
      : "";
  const weather =
    Number.isFinite(c?.temperature_2m) && recent(c.time, 2)
      ? {
          time: c.time,
          temp: c.temperature_2m,
          feels: c.apparent_temperature,
          humidity: c.relative_humidity_2m,
          wind: c.wind_speed_10m,
          code: c.weather_code,
          precip: c.precipitation,
          rain: d?.precipitation_probability_max?.[0],
          high: d?.temperature_2m_max?.[0],
          low: d?.temperature_2m_min?.[0],
          station:
            recent(obs, 2) && Number.isFinite(m.temp)
              ? { temp: m.temp, time: obs }
              : null,
        }
      : null;
  return { weather, pm: localDust(local?.data, dust?.current, stations) };
}
