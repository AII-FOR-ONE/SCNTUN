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
    let admin = true;
    let saved;
    const uploads = [];
    await page.route("**/*", async (route) => {
      const req = route.request(),
        url = new URL(req.url()),
        path = url.pathname;
      if (url.origin !== host) return route.abort();
      if (path === "/api/upload/presign") {
        const { kind, type } = req.postDataJSON();
        assert.equal(kind, "portfolio");
        const pdf = type === "application/pdf";
        return route.fulfill({
          json: {
            signed: host + "/mock-upload",
            url: pdf ? "/ntun-2565.pdf" : "/school-crest.png",
          },
        });
      }
      if (path === "/mock-upload") {
        uploads.push(req.headers()["content-type"]);
        return route.fulfill({ status: 200, body: "" });
      }
      if (path === "/api/manage") {
        saved = req.postDataJSON();
        return route.fulfill({ json: { ok: true } });
      }
      if (path === "/api/page")
        return route.fulfill({
          json: {
            route: req.headers()["x-route"].slice(1),
            role: admin ? "academic_admin" : "guest",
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
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(host + "/admin#portfolio");
    const form = page.locator(".editor-portfolio form");
    await form.waitFor();
    const pdf = form.getByLabel("อัปโหลดไฟล์พอร์ต PDF"),
      image = form.getByLabel("อัปโหลดรูปปกพอร์ต");
    assert.ok((await pdf.isDisabled()) && (await image.isDisabled()));
    for (const box of await form.locator("input[type=checkbox]").all())
      await box.check();
    await pdf.setInputFiles("public/ntun-2565.pdf");
    await form.locator(".pf-file").waitFor();
    assert.equal(await form.getByLabel("ชื่อพอร์ต").inputValue(), "ntun 2565");
    await form.locator(".save-bar .btn").click();
    assert.equal(saved, undefined);
    await image.setInputFiles("public/school-crest.png");
    await form.locator(".pf-preview").waitFor();
    await shot("admin");
    await Promise.all([
      page.waitForResponse((r) => r.url() === host + "/api/manage"),
      form.locator(".save-bar .btn").click(),
    ]);
    assert.deepEqual(uploads, ["application/pdf", "image/png"]);
    assert.equal(saved.d.image, "/school-crest.png");
    assert.equal(saved.d.url, "/ntun-2565.pdf");
    console.log("Upload and save with own cover OK");
    admin = false;
    const item = { kind: "portfolio", id: "mock", data: saved.d };
    rows.push(
      { ...item, id: "incomplete", data: { ...saved.d, image: "" } },
      { ...item, id: "private", data: { ...saved.d, consent: false } },
    );
    await page.goto(host + "/policies/portfolio-camp");
    await page.locator(".pf-empty").waitFor();
    rows.push(item);
  }
  const url = host + "/policies/portfolio-camp";
  await page.goto(url);
  await page.locator(".pf-empty, .pf-open").first().waitFor();
  assert.equal(
    await page.locator(".pf-tabs, .pf-resource, .pf-save").count(),
    0,
  );
  await page.setViewportSize({ width: 375, height: 812 });
  await shot("shelf");
  if (!process.env.TEST_URL) {
    const card = page.locator(".pf-open");
    assert.equal(await card.count(), 1);
    assert.equal(
      await card.locator("img").getAttribute("src"),
      "/school-crest.png",
    );
    await card.click();
    const reader = page.locator(".pf-document");
    await reader.locator("canvas:visible").waitFor();
    assert.equal(await reader.locator(".start-quiz").count(), 0);
    await shot("reader");
    await reader.getByLabel("ขยาย").click();
    await reader.getByLabel("ย่อ").click();
    await reader.getByRole("button", { name: "ถัดไป", exact: true }).click();
    await reader.locator("canvas[aria-label='หน้า 2']:visible").waitFor();
    await reader.getByLabel("ปิดเอกสาร").click();
    await page.reload();
    await card.click();
    await reader.locator("canvas[aria-label='หน้า 2']:visible").waitFor();
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    }
    await reader.getByLabel("ปิดเอกสาร").click();
    console.log("PDF reader, navigation, zoom and resume OK");
  }
  assert.ok(!requests.some((r) => r.pathname === "/api/discover"));
  await page.goto(url + "#camps");
  await page.getByLabel("ทุกสาขา").selectOption("คอมพิวเตอร์");
  assert.deepEqual(errors, []);
  console.log(
    safari ? "WebKit" : "Chromium",
    "portfolio and separate camp view OK",
  );
} finally {
  await browser.close();
}
