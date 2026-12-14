export async function conditions() {
  const query = "latitude=13.7845&longitude=100.7135";
  async function read(url: string) {
    try {
      const options = {
        next: { revalidate: 900 },
        cf: { cacheEverything: true, cacheTtl: 900 },
        signal: AbortSignal.timeout(5000),
      };
      const res = await fetch(url, options);
      if (res.ok) return await res.json();
    } catch {}
    return null;
  }
  const [dust, sky] = await Promise.all([
    read(
      "https://air-quality-api.open-meteo.com/v1/air-quality?" +
        query +
        "&current=pm2_5&timezone=Asia%2FBangkok",
    ),
    read(
      "https://api.open-meteo.com/v1/forecast?" +
        query +
        "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FBangkok&forecast_days=1",
    ),
  ]);
  const c = sky?.current,
    d = sky?.daily;
  const weather = Number.isFinite(c?.temperature_2m)
    ? {
        time: c.time,
        temp: c.temperature_2m,
        feels: c.apparent_temperature,
        humidity: c.relative_humidity_2m,
        wind: c.wind_speed_10m,
        code: c.weather_code,
        rain: d?.precipitation_probability_max?.[0],
        high: d?.temperature_2m_max?.[0],
        low: d?.temperature_2m_min?.[0],
      }
    : null;
  return {
    weather,
    pm: Number.isFinite(dust?.current?.pm2_5)
      ? { value: dust.current.pm2_5, time: dust.current.time }
      : null,
  };
}
