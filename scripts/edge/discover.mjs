import { refreshFeeds, publicFeed } from "../../app/feeds";
const key = "scntun-site/discovery-v1.json";
let running;
async function sync(bucket, previous, hourly) {
  if (running) return running;
  running = (async () => {
    const data = await refreshFeeds(previous, hourly);
    if (Object.keys(data).length) {
      try {
        await bucket.put(key, JSON.stringify({ checked: Date.now(), data }), {
          httpMetadata: { contentType: "application/json" },
        });
      } catch {}
    }
    return data;
  })().finally(() => {
    running = undefined;
  });
  return running;
}
// Read a public snapshot first so slow RSS hosts cannot block page navigation.
export async function discover(bucket, ctx, hourly = false) {
  let previous;
  try {
    previous = await (await bucket.get(key))?.json();
  } catch {}
  if (hourly || !previous || !previous.data.CAMPHUB?.archiveAt || Date.now() - previous.checked > 3600000) {
    const job = sync(bucket, previous?.data, hourly);
    if (hourly || !previous) return publicFeed(await job);
    ctx.waitUntil(job);
  }
  return publicFeed(previous.data);
}
