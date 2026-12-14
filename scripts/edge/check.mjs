import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 900 },
  });
  page.setDefaultTimeout(11000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message.slice(0, 100));
  });
  const base = JSON.parse(fs.readFileSync("app/seed.json"));
  const files = await page.pdf({ format: "A4" });
  const host = "https://test.invalid";
  let role = "guest";
  const rows = [
    ...base,
    {
      id: "test1",
      kind: "sheet",
      data: {
        title: "Reading",
        grade: "1",
        subject: "Math",
        url: "/first.pdf",
        more: "/second.pdf",
      },
    },
    {
      id: "question",
      kind: "quiz",
      data: {
        sheetId: "test1",
        title: "Review",
        body: "1 + 2",
        choices: "3\n2",
        answer: 1,
        explain: "OK",
      },
    },
    {
      id: "unrelated",
      kind: "quiz",
      data: { sheetId: "another", title: "Other quiz" },
    },
    {
      kind: "person",
      id: "pic",
      data: {
        year: "2569",
        tag: "สภา",
        order: "1",
        title: "Portrait",
        image: "/school-crest.png",
        position: "chair",
      },
    },
  ];
  await page.route("**/*", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname;
    if (url.origin !== host) return route.abort();
    if (path === "/api/page")
      return route.fulfill({
        json: {
          role,
          years: [2569],
          route: req.headers()["x-route"].slice(1),
          rows,
          extra: { board: [] },
          pm: null,
        },
      });
    if (path.endsWith(".pdf"))
      return route.fulfill({ contentType: "application/pdf", body: files });
    if (req.resourceType() === "document")
      return route.fulfill({
        contentType: "text/html",
        body: '<!doctype html><link rel="stylesheet" href="/app.css"><div id="app"></div><script type="module" src="/app.js"></script>',
      });
    return route.fulfill({ path: "scripts/edge/static" + path });
  });
  await page.goto(host + "/policies/academic#sheets");
  await page.getByText("อ่าน PDF", { exact: true }).click();
  assert.equal(await page.locator(".start-quiz").count(), 0);
  await page.getByText("ไฟล์ถัดไป").click();
  await page.locator(".start-quiz").waitFor();
  assert.ok(await page.locator("canvas").evaluate((c) => c.width > 500));
  await page.locator(".start-quiz").click();
  assert.equal(await page.getByText("Other quiz").count(), 0);
  await page.getByRole("button", { name: "3", exact: true }).click();
  assert.match(await page.locator("main").innerText(), /1 \/ 1/);
  const [card] = await Promise.all([
    page.waitForEvent("download"),
    page.getByText("ดาวน์โหลด IG Story").click(),
  ]);
  const file = fs.readFileSync(await card.path());
  assert.equal(file.readUInt32BE(16), 1080);
  assert.equal(file.readUInt32BE(20), 1920);
  await page.getByText("กลับไปทบทวนชีท").click();
  await page.locator('.paper[aria-busy="false"] canvas').waitFor();
  assert.ok(await page.locator("canvas").evaluate((c) => c.width > 500));
  await page.goto(host + "/directory");
  await page.locator(".portrait.lead img").waitFor();
  assert.match(
    await page
      .locator(".portrait-frame")
      .evaluate((el) => getComputedStyle(el).maskImage),
    /gradient/,
  );
  for (const [r, visible, hidden] of [
    ["academic_admin", "ข้อสอบ", "ตั้งค่าเว็บไซต์"],
    ["pr_admin", "ช่องทางติดต่อ", "สิทธิ์ผู้ใช้"],
    ["board_mod", "บอร์ด", "ข้อสอบ"],
    ["advisor", "กล่องรับเรื่อง", "บุคลากร"],
    ["activity_admin", "คณะสี", "ข้อสอบ"],
    ["president", "ตั้งค่าเว็บไซต์", "สิทธิ์ผู้ใช้"],
  ]) {
    role = r;
    await page.goto(host + "/admin");
    const main = page.locator("main");
    await main
      .getByRole("button", { name: visible, exact: true })
      .first()
      .click();
    assert.equal(
      await main.getByRole("button", { name: hidden, exact: true }).count(),
      0,
    );
    if (role === "academic_admin")
      assert.equal(await main.locator("select option[value=test1]").count(), 1);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Linked PDF files, quiz, score, portrait and admin role views passed",
  );
} finally {
  await browser.close();
}
