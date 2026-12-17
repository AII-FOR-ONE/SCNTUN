import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { shell } from "./shell.mjs";
const safari = process.argv.includes("--webkit");
const host = process.env.TEST_URL || "https://test.invalid";
const browser = await (safari ? webkit : chromium).launch({
  ...(safari
    ? {}
    : {
        executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
        args: ["--no-sandbox"],
      }),
  proxy:
    process.env.TEST_URL && process.env.HTTPS_PROXY
      ? { server: process.env.HTTPS_PROXY }
      : undefined,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 950 },
    reducedMotion: "reduce",
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(15000);
  const errors = [],
    requests = [];
  const shot = async (name) => {
    if (process.env.SHOTS)
      await page.screenshot({
        path: process.env.SHOTS + "/" + name + ".jpg",
        quality: 88,
      });
  };
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 140)));
  page.on("request", (r) => requests.push(new URL(r.url())));
  const rows = JSON.parse(fs.readFileSync("app/seed.json"));
  if (!process.env.TEST_URL) {
    for (const consent of [true, false])
      rows.push({
        kind: "portfolio",
        id: "pdf-" + consent,
        data: {
          title: "ทดสอบอ่าน PDF",
          url: "/ntun-2565.pdf",
          consent,
          redacted: true,
        },
      });
    await page.route("**/*", async (route) => {
      const req = route.request(),
        url = new URL(req.url()),
        path = url.pathname;
      if (url.origin !== host) return route.abort();
      if (path === "/api/page")
        return route.fulfill({
          json: {
            route: req.headers()["x-route"].slice(1),
            role: "guest",
            rows,
            years: [2569],
            extra: { board: [] },
            pm: null,
          },
        });
      if (path.startsWith("/api/"))
        return route.fulfill({ json: { rows: [], times: {} } });
      if (req.resourceType() === "document")
        return route.fulfill({
          contentType: "text/html",
          body:
            '<!doctype html><html lang="th"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css">' +
            shell +
            '<script type="module" src="/app.js"></script>',
        });
      return route.fulfill({ path: "scripts/edge/static" + path });
    });
  }
  const url = host + "/policies/portfolio-camp";
  await page.goto(url);
  const cards = page.locator(".pf-open"),
    dialog = page.locator(".pf-reader");
  await cards.first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot("gallery");
  const count = await cards.count();
  assert.equal(count, 16);
  assert.equal(await page.locator(".pf a").count(), 0);
  assert.equal(await page.locator(".pf-jacket svg").count(), count);
  const layouts = [390, 320, 768, 1280];
  for (let i = 0; i < count; i++) {
    const width = layouts[i % layouts.length];
    await page.setViewportSize({ width, height: 844 });
    if (i === 0) await shot("phone");
    const card = cards.nth(i);
    const title = await card.locator("strong").innerText();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    );
    await card.click();
    await dialog.waitFor();
    assert.equal(await dialog.locator("h2").innerText(), title);
    assert.equal(await dialog.locator(".pf-caption").innerText(), title);
    if (i === 0) await shot("cover");
    if (i === 0 && !safari) {
      // A horizontal swipe must turn the page without triggering browser back.
      const session = await page.context().newCDPSession(page);
      for (const direction of [1, -1]) {
        for (let step = 0; step <= 10; step++) {
          await session.send("Input.dispatchTouchEvent", {
            type: step ? "touchMove" : "touchStart",
            touchPoints: [{ x: 195 + direction * (100 - step * 20), y: 280 }],
          });
        }
        await session.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
        await page.waitForFunction(
          (n) => document.querySelector(".pf-nav select")?.value === String(n),
          direction === 1 ? 2 : 1,
        );
      }
      await session.detach();
    }
    for (let j = 2; j <= 5; j++) {
      await dialog.getByLabel("หน้าถัดไป").click();
      assert.equal(await dialog.locator("select").inputValue(), "" + j);
      assert.ok(
        await dialog
          .locator("article")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      if (i === 0 && j === 4) await shot("chart");
    }
    await dialog.getByLabel("ขยาย").click();
    await dialog.getByLabel("ย่อ").click();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
  }
  assert.equal(page.url(), url);
  assert.equal(browser.contexts()[0].pages().length, 1);
  assert.ok(
    !requests.some(
      (r) =>
        r.pathname === "/api/discover" ||
        /portfoliotcas|google.com\/search/.test(r.href),
    ),
  );
  console.log("16 covers and 80 pages OK");
  await page.locator(".pf-filter input").fill("พลังงาน");
  assert.equal(await cards.count(), 1);
  await page.locator(".pf-save").click();
  await page.getByRole("button", { name: "บันทึกไว้", exact: true }).click();
  assert.equal(await cards.count(), 1);
  await page.reload();
  await page.locator(".pf-save[aria-pressed=true]").waitFor();
  if (!process.env.TEST_URL) {
    await page.locator(".pf-tabs button", { hasText: "พอร์ต NTUN" }).click();
    assert.equal(await cards.count(), 1);
    await page.locator(".pf-jacket canvas:visible").waitFor();
    await cards.first().click();
    await dialog.locator("canvas:visible").waitFor();
    await dialog.getByLabel("หน้าถัดไป").click();
    await dialog.locator("canvas:visible").waitFor();
    await dialog.getByLabel("ปิดพอร์ต").click();
    console.log("Approved PDF cover and reader OK");
  }
  await page.locator(".pf-tabs button", { hasText: "ค่ายและกิจกรรม" }).click();
  await page.getByLabel("ทุกสาขา").selectOption("คอมพิวเตอร์");
  assert.deepEqual(errors, []);
  console.log(safari ? "WebKit" : "Chromium", "search, bookmarks, camps OK");
} finally {
  await browser.close();
}
