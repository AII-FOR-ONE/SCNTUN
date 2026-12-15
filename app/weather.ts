// Map embedded by the school at https://www.ntun.ac.th/contact
const lat = 13.75566,
  lng = 100.68027;
const query = "latitude=" + lat + "&longitude=" + lng;
const valid = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n) && n >= 0;
function recent(local: string, hours: number) {
  const age = Date.now() - Date.parse(local + "+07:00");
  return age >= -300000 && age < hours * 3600000;
}
export function dustReading(g: any, fallback: any) {
  // GISTDA encodes Thai wall time with a Z suffix. Cross-check its local clock.
  const time = g?.graphHistory24hrs?.at(-1)?.[1]?.slice(0, 16);
  if (
    time &&
    g.datetimeEng?.timeEng === time.slice(11) &&
    recent(time, 3) &&
    valid(g.pm25)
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
      value: fallback.pm2_5,
      time: fallback.time,
      source: "CAMS",
      avg: null,
    };
  return null;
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
  const [local, dust, sky, metar] = await Promise.all([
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
  return { weather, pm: dustReading(local?.data, dust?.current) };
}
