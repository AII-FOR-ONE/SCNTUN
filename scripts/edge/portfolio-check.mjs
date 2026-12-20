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
    await form
      .getByLabel("มหาวิทยาลัยที่สอบติด", { exact: false })
      .fill("จุฬาลงกรณ์มหาวิทยาลัย");
    await form
      .getByLabel("คณะที่สอบติด", { exact: false })
      .fill("คณะวิศวกรรมศาสตร์");
    await shot("admin");
    await Promise.all([
      page.waitForResponse((r) => r.url() === host + "/api/manage"),
      form.locator(".save-bar .btn").click(),
    ]);
    assert.deepEqual(uploads, ["application/pdf", "image/png"]);
    assert.equal(saved.d.university, "จุฬาลงกรณ์มหาวิทยาลัย");
    assert.equal(saved.d.faculty, "คณะวิศวกรรมศาสตร์");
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
    for (const [i, title, tag] of [
      [1, "ค่ายคณิตคิดเร็ว", "ค่ายและกิจกรรม"],
      [2, "เวิร์กชอปทดลองวิทย์", "ค่ายและกิจกรรม"],
      [3, "ประกวดโครงงานวิทย์", "ค่ายและกิจกรรม"],
      [4, "Workshop เตรียมตัวก่อนเข้าค่าย", "กิจกรรม"],
    ])
      rows.push({
        kind: "camp",
        id: "check-" + i,
        data: { title, tag, date: "2099-01-01", url: "https://test.invalid/event/" + i },
      });
  }
  const url = host + "/policies/portfolio-camp";
  await page.goto(url);
  await page.locator(".pf-empty, .pf-open").first().waitFor();
  assert.equal(await page.locator(".pf-resource, .pf-save").count(), 0);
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
    assert.ok(!requests.some((r) => r.pathname === "/api/discover"));
    const search = page.getByLabel("ค้นหาพอร์ต");
    await search.fill("จุฬา วิศวะ");
    assert.equal(await card.count(), 1);
    const published = rows.find((r) => r.id === "mock");
    for (const [id, university, faculty] of [
      ["second", "จุฬาฯ", "แพทยศาสตร์"],
      ["third", "มหาวิทยาลัยธรรมศาสตร์", "วิศวะ"],
      ["untagged", "", ""],
    ])
      rows.push({
        ...published,
        id,
        data: { ...published.data, title: id, university, faculty },
      });
    await page.reload();
    await search.waitFor();
    for (const [keyword, count] of [
      ["พอร์ตของคนติดจุฬา", 2],
      ["CU", 2],
      ["คณะวิศวะกรรมศาสตร์", 2],
      ["วิศวะ จุฬา", 1],
      ["ติดจุฬาวิศวะ", 1],
      ["จุฬา วิศวกรรมศาสตร์", 1],
      ["chula engineering", 1],
      ["มธ วิศวะ", 1],
      ["มหิดล", 0],
    ]) {
      await search.fill(keyword);
      assert.equal(await card.count(), count, keyword);
    }
    await page.locator(".pf-reset").click();
    assert.equal(await card.count(), 4);
    await page.getByLabel("ทุกมหาวิทยาลัย").selectOption("จุฬาลงกรณ์มหาวิทยาลัย");
    await page.getByLabel("ทุกคณะ").selectOption("วิศวกรรมศาสตร์");
    assert.equal(await card.count(), 1);
    for (const width of [320, 375, 414, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        String(width),
      );
      if (width === 375) await shot("filter");
    }
    await card.click();
    await reader.locator("canvas:visible").waitFor();
    await reader.getByLabel("ปิดเอกสาร").click();
    assert.equal(await card.count(), 1);
    await page.getByLabel("ค้นหาทั้งเว็บ").first().click();
    await page.getByLabel("คำค้น", { exact: true }).fill("จุฬา วิศวะ");
    await page.locator('.find-results a[href$="#portfolio-mock"]').click();
    await reader.locator("canvas:visible").waitFor();
    await reader.getByLabel("ปิดเอกสาร").click();
    console.log("Combined search, filters and finder OK");
  }

  const tabs = page.locator(".pf-tabs");
  const tab = (name) => tabs.getByRole("button", { name, exact: true });
  assert.equal(await tabs.count(), 1);
  assert.equal(await tab("พอร์ต").getAttribute("aria-pressed"), "true");
  await page.setViewportSize({ width: 375, height: 812 });
  await tab("ค่ายและแข่งขัน").press("Enter");
  assert.ok(
    await tab("ค่ายและแข่งขัน").evaluate((el) => el === document.activeElement),
  );
  assert.equal(page.url(), url + "#camps");
  await page.locator(".pf-resource").first().waitFor();
  await shot("camps");
  await page.getByLabel("ค้นหาในหมวดนี้").fill("TCASter");
  assert.ok(await page.locator(".pf-resource").count());
  assert.equal(await tab("การแข่งขัน").count(), 0);
  const searchCamp = page.getByLabel("ค้นหาในหมวดนี้");
  const subjects = page.getByLabel("ทุกสาขา");
  const kinds = page.locator(".pf-kinds");
  const kind = (name) => kinds.getByRole("button", { name, exact: true });
  assert.equal(await kinds.locator("button").count(), 3);
  assert.equal(await kind("หาค่าย").getAttribute("aria-pressed"), "true");
  const hasCards = async (label) => {
    const labels = await page.locator(".pf-category").allTextContents();
    assert.ok(labels.length && labels.every((text) => text === label));
  };
  await hasCards("ค่าย");
  if (!process.env.TEST_URL) {
    await searchCamp.fill("คิดเร็ว");
    await subjects.selectOption("คณิตศาสตร์");
    await hasCards("ค่าย");
  }
  await kind("หากิจกรรม").click();
  assert.equal(page.url(), url + "#activities");
  assert.equal(await searchCamp.inputValue(), "");
  assert.equal(await subjects.inputValue(), "");
  await hasCards("กิจกรรม");
  if (!process.env.TEST_URL) {
    await searchCamp.fill("ก่อนเข้าค่าย");
    await hasCards("กิจกรรม");
    await subjects.selectOption("วิทยาศาสตร์");
    await searchCamp.fill("ทดลองวิทย์");
    await hasCards("กิจกรรม");
  }
  await searchCamp.fill("TCASter Open House");
  await subjects.selectOption("");
  await hasCards("กิจกรรม");
  await page.reload();
  await kind("หากิจกรรม").waitFor();
  assert.equal(await kind("หากิจกรรม").getAttribute("aria-pressed"), "true");
  await shot("activities");
  await kind("หางานแข่ง").click();
  assert.equal(page.url(), url + "#contests");
  await hasCards("การแข่งขัน");
  await shot("contests");
  for (const width of [320, 375, 430, 768, 820, 1024, 1366, 1920]) {
    await page.setViewportSize({ width, height: 840 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    const top = await kinds
      .locator("button")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
    assert.equal(new Set(top).size, 1);
    const layout = await page.locator(".pf-page").evaluate((main) => {
      const buttons = [
        ...main.querySelectorAll(
          ".pf-tabs button, .pf-kinds button, .pf-mark, .pf-qr",
        ),
      ];
      return {
        navRows: new Set(
          [...main.querySelectorAll(".pf-tabs button")].map(
            (el) => el.offsetTop,
          ),
        ).size,
        touch: buttons.every(
          (el) => el.offsetHeight >= 44 && el.offsetWidth >= 44,
        ),
        columns: getComputedStyle(
          main.querySelector(".pf-resources"),
        ).gridTemplateColumns.split(" ").length,
      };
    });
    assert.equal(layout.navRows, 1, String(width));
    assert.ok(layout.touch, String(width));
    assert.equal(layout.columns, width < 651 ? 1 : width < 991 ? 2 : 3);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await searchCamp.fill("คณิต");
  await subjects.selectOption("คณิตศาสตร์");
  const olympiad = page.locator(".pf-resource").filter({ hasText: "สอวน." });
  await olympiad.first().waitFor();
  await searchCamp.fill("วิทย์ YSC");
  await subjects.selectOption("วิทยาศาสตร์");
  await page.locator(".pf-resource").filter({ hasText: "YSC สวทช." }).waitFor();
  await page.locator(".pf-reset").click();
  await page.getByLabel("ค้นหาในหมวดนี้").fill("Contest Thailand");
  const resource = page
    .locator(".pf-resource")
    .filter({ hasText: "Contest Thailand" })
    .first();
  await resource.waitFor();
  const target = await resource
    .locator(".pf-resource-actions a")
    .getAttribute("href");
  assert.equal(target, "https://contest-thailand.com/");
  const qr = resource.locator(".pf-qr");
  if (process.env.SHOTS)
    await qr.screenshot({ path: process.env.SHOTS + "/code.png" });
  await qr.click();
  const popup = page.getByRole("dialog", { name: /QR Code Contest Thailand/ });
  await popup.locator("div > svg").waitFor();
  assert.equal(await popup.getByRole("link").getAttribute("href"), target);
  if (process.env.SHOTS)
    await popup
      .locator("div > svg")
      .screenshot({ path: process.env.SHOTS + "/large.png" });
  await popup.getByLabel("ปิด QR Code").click();
  await qr.press("Enter");
  await popup.waitFor();
  await page.keyboard.press("Escape");
  await popup.waitFor({ state: "hidden" });
  assert.ok(await qr.evaluate((el) => el === document.activeElement));
  const mark = resource.locator(".pf-mark");
  await mark.click();
  assert.equal(await mark.getAttribute("aria-pressed"), "true");
  await page.locator(".pf-feedback").getByText("บันทึกไว้ในเครื่องนี้แล้ว").waitFor();
  await tab("บันทึกไว้").click();
  await resource.waitFor();
  await page.reload();
  await resource.waitFor();
  await mark.click();
  await resource.waitFor({ state: "detached" });
  await tab("มหาวิทยาลัย").click();
  await page.locator(".pf-resource").first().waitFor();
  await page.locator(".pf-resource .pf-qr").first().waitFor();
  await shot("universities");
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      String(width),
    );
  }
  await tab("พอร์ต").click();
  assert.equal(page.url(), url);
  await page.getByLabel("ค้นหาพอร์ต").waitFor();
  await page.goto(url + "#contests");
  await page
    .locator('.pf-tabs [aria-pressed="true"]')
    .filter({ hasText: "ค่ายและแข่งขัน" })
    .waitFor();
  assert.equal(await kind("หางานแข่ง").getAttribute("aria-pressed"), "true");
  await page.goto(url + "#camps");
  await page.getByLabel("ทุกสาขา").selectOption("คอมพิวเตอร์");
  assert.deepEqual(errors, []);
  console.log(
    safari ? "WebKit" : "Chromium",
    "portfolio, camps, contests, saved and universities OK",
  );
} finally {
  await browser.close();
}
