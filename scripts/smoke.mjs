import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
  proxy:
    process.env.TEST_URL?.startsWith("https:") && process.env.HTTPS_PROXY
      ? { server: process.env.HTTPS_PROXY }
      : undefined,
});
const page = await browser.newPage({
  baseURL: process.env.TEST_URL || "http://localhost:3000",
  viewport: { width: 1440, height: 980 },
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
try {
  for (const path of [
    "",
    "announcements",
    "calendar",
    "directory",
    "policies",
    "policies/academic",
    "policies/portfolio-camp",
    "policies/community",
    "policies/pm25",
    "policies/school-map",
    "feedback",
    "contact",
    "pdpa",
    "admin",
  ]) {
    const res = await page.goto("/" + path, { waitUntil: "networkidle" });
    assert.equal(res.status(), 200);
    console.log(path, await page.locator("h1").innerText());
    if (!path) await page.screenshot({ path: "/tmp/desktop.png" });
    if (path === "calendar") {
      const days = page.locator(".month button");
      assert.ok((await days.count()) >= 28);
      await page.getByLabel("เดือนถัดไป").click();
      await page.getByLabel("เดือนก่อนหน้า").click();
      const day = page.locator(".month button:has(span)").first();
      if (await day.count()) {
        await day.click();
        await page.locator(".calendar-layout .event a").first().waitFor();
      }
    }
    if (path === "feedback") {
      await page.getByText("เสนอไอเดียใหม่").click();
      await page.getByLabel("เรื่องที่อยากให้ช่วย").fill("ข้อความทดสอบ");
      assert.ok(await page.getByLabel("ไม่ระบุตัวตน").isChecked());
      await page.getByText("ย้อนกลับ").click();
      await page.locator("summary").click();
      await page.getByPlaceholder("SC-89X2").waitFor();
    }
    if (path.endsWith("academic")) {
      await page.getByText("แบบทดสอบท้ายบท", { exact: true }).click();
      await page.getByRole("button", { name: "4", exact: true }).click();
      await page.getByText("went", { exact: true }).click();
      assert.match(await page.locator("main").innerText(), /2 \/ 2/);
      const [card] = await Promise.all([
        page.waitForEvent("download"),
        page.getByText("ดาวน์โหลด IG Story").click(),
      ]);
      const file = await import("node:fs/promises").then(async (m) =>
        m.readFile(await card.path()),
      );
      assert.equal(file.readUInt32BE(16), 1080);
      assert.equal(file.readUInt32BE(20), 1920);
      await page.getByText("คลังชีทและข้อสอบ").click();
      await page.getByText("อ่าน PDF").click();
      await page.locator("iframe").waitFor();
    }
    if (path.endsWith("school-map")) {
      await page.getByPlaceholder("เลขห้อง ชื่อ หรือฝ่าย").fill("211");
      assert.match(await page.locator("main h3").first().innerText(), /211/);
    }
    await page.setViewportSize({ width: 375, height: 812 });
    if (!path) {
      await page.screenshot({ path: "/tmp/mobile.png" });
      assert.equal(await page.locator(".bottom a:visible").count(), 6);
      await page.getByRole("button", { name: "เมนู", exact: true }).click();
      await page.locator(".drop").waitFor();
      await page.getByRole("button", { name: "เมนู", exact: true }).click();
    }
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      path + " overflow",
    );
    await page.setViewportSize({ width: 1440, height: 980 });
  }
  for (const [url, data] of [
    [
      "/api/upload/presign",
      { kind: "sheet", type: "application/pdf", size: 100 },
    ],
    ["/api/manage", { op: "delete", k: "news", id: "unauthorized" }],
  ]) {
    assert.equal((await page.request.post(url, { data })).status(), 403);
  }
  assert.deepEqual(errors, []);
  console.log("Smoke OK");
} finally {
  await browser.close();
}
