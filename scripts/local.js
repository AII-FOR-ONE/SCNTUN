import "./build.js";
import http from "node:http";
const { default: worker } = await import("../dist/worker.mjs");
const env = process.env;
http
  .createServer(async (req, res) => {
    try {
      const origin = "http://" + req.headers.host;
      if (!env.SUPABASE_URL && req.url.startsWith("/api/entries?")) {
        res.setHeader("content-type", "application/json");
        res.end("[]");
        return;
      }
      if (!env.SUPABASE_URL && req.url === "/api/config") {
        res.setHeader("content-type", "application/json");
        res.end("{}");
        return;
      }
      const body = ["POST", "PUT", "PATCH"].includes(req.method)
        ? req
        : undefined;
      const r = await worker.fetch(
        new Request(new URL(req.url, origin), {
          method: req.method,
          headers: req.headers,
          body,
          duplex: "half",
        }),
        env,
        { waitUntil: (p) => p.catch(() => {}) },
      );
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(Buffer.from(await r.arrayBuffer()));
    } catch {
      res.writeHead(500);
      res.end();
    }
  })
  .listen(Number(env.PORT) || 3000, "0.0.0.0", () =>
    console.log("NTUN preview ready"),
  );
