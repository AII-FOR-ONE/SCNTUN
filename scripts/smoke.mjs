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
    "guide",
    "terms",
    "admin",
  ]) {
    const res = await page.goto("/" + path, { waitUntil: "networkidle" });
    assert.equal(res.status(), 200);
    console.log(path, await page.locator("h1").innerText());
    if (!path) {
      await page.waitForFunction(() => {
        const photo = document.querySelector(".hero img.campus-photo");
        return photo?.complete && photo.naturalWidth > 0;
      });
      assert.equal(await page.locator("header .brand .seal").count(), 1);
      assert.equal(await page.locator("header .hero-seals").count(), 0);
      assert.equal(await page.locator(".hero-copy .hero-seals > *").count(), 2);
      await page.locator(".hero-seals + .hero-kicker").waitFor();
      await page.screenshot({ path: "/tmp/desktop.png" });
    }
    assert.equal(await page.locator('a[href^="/festival"]').count(), 0);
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
      await page.getByRole("button", { name: "เพิ่มวิชา" }).click();
      await page.getByRole("button", { name: "ลบวิชา 2" }).click();
      await page
        .getByRole("button", { name: "ชีทเรียนและแบบทดสอบ", exact: true })
        .click();
      const heights = await page
        .locator(".filter-line > *")
        .evaluateAll((els) =>
          els.map((el) => el.getBoundingClientRect().height),
        );
      assert.equal(new Set(heights).size, 1);
    }
    if (path === "guide" || path === "terms" || path === "pdpa") {
      await page.locator(".info-chapter summary").nth(1).click();
      assert.ok(await page.locator(".info-chapter p").nth(1).isVisible());
    }
    await page.setViewportSize({ width: 375, height: 812 });
    if (!path) {
      await page.screenshot({ path: "/tmp/mobile.png" });
      assert.equal(
        await page.locator("nav.bottom, .hero .atmosphere").count(),
        0,
      );
      assert.equal(
        await page.locator(".hero-buttons .pill:visible").count(),
        4,
      );
      await page.locator('.hero-buttons a[href="#hub"]').click();
      await page.waitForFunction(
        () =>
          Math.abs(document.getElementById("hub").getBoundingClientRect().top) <
          2,
      );
      assert.ok((await page.locator(".bulletin-entry").count()) <= 4);
      await page.locator(".bulletin").waitFor();
      assert.equal(await page.locator('a[href="/admin"]').count(), 0);
      await page.getByRole("button", { name: "เมนู", exact: true }).click();
      await page.locator(".nav nav.expanded").waitFor();
      for (const path of [
        "/",
        "/announcements",
        "/calendar",
        "/directory",
        "/feedback",
        "/policies",
      ])
        await page
          .locator('.nav nav.expanded a[href="' + path + '"]')
          .waitFor();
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
