import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { shell } from "./shell.mjs";

const live = process.env.TEST_URL;
const host = live || "https://test.invalid";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
  proxy:
    live && process.env.HTTPS_PROXY
      ? { server: process.env.HTTPS_PROXY }
      : undefined,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
    isMobile: true,
  });
  const cdp = await page.context().newCDPSession(page);
  page.setDefaultTimeout(12000);
  const errors = [];
  let documents = 0,
    reads = 0,
    waitForRefresh;
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.on("request", (req) => {
    if (req.resourceType() === "document") documents++;
    if (req.url() === host + "/api/page") reads++;
  });
  if (!live) {
    const rows = JSON.parse(fs.readFileSync("app/seed.json"));
    await page.route("**/*", async (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (url.origin !== host) return route.abort();
      if (url.pathname === "/api/page") {
        if (waitForRefresh) await waitForRefresh;
        return route.fulfill({
          json: {
            role: "guest",
            years: [2569],
            route: req.headers()["x-route"].slice(1),
            rows,
            extra: { board: [] },
            pm: null,
          },
        });
      }
      if (url.pathname === "/api/board")
        return route.fulfill({
          json: {
            rows: [
              {
                id: "p",
                body: "โหวตกิจกรรม",
                choices: ["ค่าย", "กีฬา"],
                counts: [2, 3],
              },
            ],
          },
        });
      if (url.pathname === "/api/manage") {
        const payload = req.postDataJSON();
        assert.equal(payload.op, "ticket");
        assert.equal(payload.d.anonymous, true);
        assert.ok(payload.d.body.includes("สนาม"));
        return route.fulfill({ json: { code: "SC-DEMO" } });
      }
      if (url.pathname === "/api/discover")
        return route.fulfill({ json: { rows: [], times: {} } });
      if (url.pathname === "/api/conditions")
        return route.fulfill({ json: { pm: null, weather: null } });
      if (req.resourceType() === "document")
        return route.fulfill({
          contentType: "text/html",
          body:
            '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css">' +
            shell +
            '<script type="module" src="/app.js"></script>',
        });
      return route.fulfill({ path: "scripts/edge/static" + url.pathname });
    });
  }
  await page.goto(host, { waitUntil: "networkidle" });
  await page.locator(".hero").waitFor();
  const skyline = page.locator(".school-skyline");
  assert.equal(await skyline.count(), 0);
  assert.equal(await page.locator(".skeleton").count(), 0);
  const link = async (path) =>
    page
      .locator('a[href="' + path + '"]:visible')
      .first()
      .click();
  if (!live) {
    await page.locator("#hub .poll").getByText("60%").waitFor();
    const form = page.locator("#hub form");
    await form.locator("input").fill("สนาม");
    await form.locator("textarea").fill("อยากให้จัดกิจกรรมที่สนาม");
    await form.locator("button").click();
    await page.getByText("SC-DEMO").waitFor();
    await page.getByLabel("เดือนถัดไป").click();
    await page.getByLabel("เดือนก่อนหน้า").click();
  }
  await link("/calendar");
  await page.locator(".month").waitFor();
  await skyline.waitFor();
  await link("/directory");
  await page.locator(".filter-line").waitFor();
  assert.equal(await skyline.count(), 0);
  await link("/policies");
  await skyline.waitFor();
  // Reproduce the two cancelable events that iOS exposes before native
  // edge navigation and before dispatching a click on a service card.
  const guarded = await page.evaluate(() => {
    const link = document.querySelector('a[href="/policies/academic"]');
    const width = document.documentElement.clientWidth;
    const touch = (target, type, x, count = 1) => {
      const point = { clientX: x, clientY: 220 };
      const event = Object.assign(
        new Event(type, { cancelable: true, bubbles: true }),
        {
          touches: type === "touchend" ? [] : Array(count).fill(point),
          changedTouches: [point],
        },
      );
      return !target.dispatchEvent(event);
    };
    const start = (x, n) => touch(document.body, "touchstart", x, n);
    const edge = [start(5), start(width - 5)];
    const pinch = start(4, 2);
    const middle = start(width / 2);
    touch(link, "touchstart", 110);
    const drag = touch(link, "touchend", 230);
    touch(link, "touchstart", 110);
    const tap = touch(link, "touchend", 113);
    return { edge, pinch, middle, drag, tap };
  });
  assert.deepEqual(guarded, {
    edge: [true, true],
    pinch: false,
    middle: false,
    drag: true,
    tap: false,
  });
  await link("/policies/academic");
  await page.getByText("เพิ่มวิชา", { exact: false }).first().waitFor();
  await skyline.waitFor();
  await page.goBack();
  await page.waitForURL(host + "/policies");
  await page.goForward();
  await page.waitForURL(host + "/policies/academic");
  await link("/");
  await page.locator(".hero").waitFor();
  assert.equal(reads, 1);
  const hero = await page.locator(".hero").elementHandle();
  async function drag(length) {
    for (const offset of [0, 12, 24, length]) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: offset ? "touchMove" : "touchStart",
        touchPoints: [{ x: 665, y: 215 + offset }],
      });
      await page.waitForTimeout(25);
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  await drag(40);
  await page.waitForTimeout(250);
  assert.equal(reads, 1);
  await page.evaluate(() => scrollTo(0, 500));
  await drag(135);
  assert.equal(reads, 1);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(250);
  let release;
  waitForRefresh = new Promise((resolve) => (release = resolve));
  const again = page.waitForRequest(host + "/api/page");
  await drag(154);
  await again;
  assert.equal(await hero.evaluate((el) => el.isConnected), true);
  if (!live) {
    assert.equal(
      await page.locator("#refresh").getAttribute("aria-busy"),
      "true",
    );
    assert.ok((await page.locator("#refresh").boundingBox()).height > 20);
  }
  release();
  await page
    .locator("#refresh[aria-busy=false]")
    .waitFor({ state: "attached" });
  await page.waitForFunction(() => document.querySelector("#refresh")?.getBoundingClientRect().height === 0);
  assert.equal((await page.locator("#refresh").boundingBox())?.height || 0, 0);
  assert.equal(await hero.evaluate((el) => el.isConnected), true);
  assert.equal(reads, 2);
  assert.equal(await page.locator('a[href="/admin"], nav.bottom').count(),0);
  await page.locator(".bulletin").waitFor();
  assert.equal(await page.locator(".hero .atmosphere").count(),0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".hamb").tap();
  await page.locator('header nav a[href="/announcements"]').tap();
  await page.waitForURL(host + "/announcements");
  await page.locator(".filter-line").waitFor();
  await skyline.waitFor();
  assert.ok(await skyline.evaluate((svg) => {
    const art = svg.getBoundingClientRect();
    const title = svg.parentElement.querySelector("h1").getBoundingClientRect();
    const description = svg.parentElement.querySelector("p").getBoundingClientRect();
    return art.left >= title.right - 1 && art.bottom <= description.top + 1;
  }), "Mobile illustration stays beside the title and above the description");
  assert.equal(documents, 1);
  assert.deepEqual(errors, []);
  console.log(
    "Navigation, history, mobile tabs and refresh passed with one document",
  );
} finally {
  await browser.close();
}
