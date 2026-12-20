import worker from "./worker.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  const host = "https://scntun.pages.dev";
  const callback = "https://scntun.ferbilaygarlamer.workers.dev/auth/callback";
  const html = await (await worker.fetch(new Request(host + "/directory"), {}, {})).text();
  assert.ok(html.includes('property="og:image" content="' + host + '/scntun-home.jpg"'));
  assert.ok(html.includes('property="og:url" content="' + host + '/directory"'));
  assert.ok(html.includes('property="og:description"'));
  assert.ok(!html.includes("โหลดข้อมูลไม่สำเร็จ"));
  const old = await worker.fetch(new Request(callback + "?student=1&code=old"), {}, {});
  assert.equal(old.status, 200);
  const base = JSON.parse(fs.readFileSync("app/seed.json"));
  let access = "staff",
    domain,
    approved = true;
  let exchanges = 0,
    codeVerifier = false,
    returned = false,
    redirect = "";
  page.on("pageerror", (e) => console.log(e.message.slice(0, 80)));
  page.setDefaultTimeout(30000);
  await page.route("**/*", async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      path = url.pathname;
    if (path === "/auth/v1/authorize") {
      domain = url.searchParams.get("hd");
      redirect = url.searchParams.get("redirect_to");
      assert.equal(new URL(redirect).origin, new URL(callback).origin);
      // Playwright routes only the first URL of a redirect chain. Run the
      // real Worker callback locally before returning the final redirect.
      const res = await worker.fetch(new Request(redirect + "&code=local-test"), {}, {});
      assert.equal(res.status, 302);
      const location = res.headers.get("location");
      assert.equal(new URL(location).origin, host);
      return route.fulfill({
        contentType: "text/html",
        body: `<script>location.replace(${JSON.stringify(location)})</script>`,
      });
    }
    if (path === "/auth/v1/token") {
      const headers = {
        "access-control-allow-origin": host,
        "access-control-allow-methods": "POST",
        "access-control-allow-headers":
          request.headers()["access-control-request-headers"] || "*",
      };
      if (request.method() === "OPTIONS")
        return route.fulfill({ status: 204, headers });
      exchanges++;
      codeVerifier = Boolean(request.postDataJSON().code_verifier);
      return route.fulfill({
        headers,
        json: {
          access_token: "fake-token",
          expires_in: 3600,
          token_type: "bearer",
          refresh_token: "dummy",
          user: {
            id: "mock",
            email: "test@example.invalid",
            app_metadata: { provider: "google" },
          },
        },
      });
    }
    if (path === "/auth/v1/logout")
      return route.fulfill({
        status: 204,
        headers: {
          "access-control-allow-origin": host,
          "access-control-allow-methods": "POST",
          "access-control-allow-headers":
            request.headers()["access-control-request-headers"] || "*",
        },
      });
    if (path === "/api/staff" || path === "/api/student") {
      assert.equal(request.headers().authorization, "Bearer fake-token");
      return route.fulfill({
        status:
          approved && (path !== "/api/staff" || access === "staff") ? 204 : 403,
        headers: { "X-Portal-Access": access },
      });
    }
    if (["/api/discover", "/api/conditions", "/api/board"].includes(path))
      return route.fulfill({ json: { rows: [], times: {} } });
    if (url.origin !== host) return route.abort();
    if (path === "/api/page") {
      returned = request.headers()["authorization"] === "Bearer fake-token";
      return route.fulfill({
        json: {
          role: returned
            ? access === "staff"
              ? "super_admin"
              : "student"
            : "guest",
          years: [2569],
          route: request.headers()["x-route"].slice(1),
          rows: base,
          extra: { board: [] },
          pm: null,
        },
      });
    }
    if (request.resourceType() === "document")
      return route.fulfill({
        contentType: "text/html",
        body: '<!doctype html><div id="app"></div><script type="module" src="/app.js"></script>',
      });
    return route.fulfill({ path: "scripts/edge/static" + path });
  });
  await page.goto(host + "/admin");
  await page.locator(".auth-card .staff-login").click();
  await page.locator(".command").waitFor();
  assert.equal(redirect, callback + "?admin=1&via=pages");
  assert.equal(exchanges, 1);
  assert.ok(codeVerifier && returned);
  approved = false;
  await page.context().clearCookies();
  await page.goto(host + "/admin");
  await page.locator(".auth-card .staff-login").click();
  await page.locator(".hero").waitFor();
  assert.equal(page.url(), host + "/");
  assert.equal(returned, false);
  assert.equal(domain, null);
  await page.goto(host + "/");
  await page.locator(".student-login").click();
  await page.locator(".hero").waitFor();
  assert.equal(domain, null);
  assert.equal(page.url(), host + "/?auth=school");
  assert.equal(returned, false);
  approved = true;
  await page.goto(host + "/");
  await page.locator(".student-login").click();
  await page.locator(".command").waitFor();
  assert.equal(page.url(), host + "/admin");
  assert.equal(domain, null);
  await page.context().clearCookies();
  access = "student";
  await page.goto(host + "/");
  await page.locator(".student-login").click();
  await page.waitForURL(host + "/policies/community");
  await page.locator(".community").waitFor();
  assert.equal(returned, true);
  console.log("Simulated callback redirect, PKCE and session OK");
} finally {
  await browser.close();
}
