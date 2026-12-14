// Local Worker-runtime smoke test. Does not send traffic to live providers.
import { performance } from "node:perf_hooks";
import worker from "../dist/worker.mjs";
const start = performance.now();
const urls = ["/", "/app.js", "/style.css", "/manage.js"];
const run = async (n) => {
  const r = await worker.fetch(
    new Request("http://localhost" + urls[n % urls.length]),
    {},
    {},
  );
  if (r.status !== 200 || !(await r.text()).length)
    throw Error("Failed response");
};
for (let i = 0; i < 4000; i += 50)
  await Promise.all(Array.from({ length: 50 }, (_, j) => run(i + j)));
console.log(
  "4000 local asset requests, 50 per batch, 0 errors, " +
    Math.round(performance.now() - start) +
    " ms",
);
