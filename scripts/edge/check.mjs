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
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message.slice(0, 100));
  });
  const base = JSON.parse(fs.readFileSync("app/seed.json"));
  await page.setContent(`<p>สรุปก่อนสอบ : สุขศึกษา ม.6</p><p>Gravity is a force that attracts two objects.</p>
    <p>Velocity is the speed of an object in a direction.</p>
    <p>Acceleration is a change in velocity over time.</p>
    <p>Friction is a force that opposes motion.</p>`);
  const files = await page.pdf({ format: "A4" });
  const host = "https://test.invalid";
  let role = "guest";
  const rows = [
    ...base,
    ...[1, 2, 3, 4, 5].map((n) => ({
      id: "bulletin-" + n,
      kind: "news",
      data: {
        title: "ประกาศ " + n,
        date: "2026-01-0" + n,
        pinned: n === 1,
      },
    })),
    ...["2021-04-12", "2099-04-14", "2099-04-13"].map((date) => ({
      id: "holiday-" + date,
      kind: "event",
      data: { title: "วันสงกรานต์", date, end: date, tag: "วันหยุดไทย" },
    })),
    ...Array.from({ length: 4 }, (_, i) => ({
      kind: "person",
      id: "person" + i,
      data: {
        year: "2569",
        tag: "สภา",
        order: String(i + 2),
        title: "Member " + i,
      },
    })),
    ...["Red", "Blue"].flatMap((dep, index) =>
      Array.from({ length: 7 }, (_, i) => ({
        kind: "house",
        id: dep + i,
        data: {
          year: "2569",
          dep,
          order: String(7 - i),
          houseOrder: String(2 - index),
          title: dep + (7 - i),
        },
      })),
    ),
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
    if (path === "/api/board" && url.searchParams.get("q") === "นาฬิกา") {
      return route.fulfill({
        json: {
          rows: [
            {
              id: "1",
              tag: "ของหาย",
              body: "สายสีดำ",
              excerpt: "นาฬิกา",
              created: "2026-12-01",
            },
          ],
        },
      });
    }
    if (
      path === "/api/manage" &&
      req.postDataJSON().op === "save" &&
      req.postDataJSON().k === "sheet"
    ) {
      rows.push({ kind: "sheet", id: "new-sheet", data: req.postDataJSON().d });
      return route.fulfill({ json: { ok: true } });
    }
    if (path === "/api/practice") {
      const {rows: excerpts} = req.postDataJSON();
      assert.ok(excerpts.every(r => !r.line.includes("สรุปก่อนสอบ")));
      return route.fulfill({status: 503, body: ""}); // Exercise the local fallback.
    }
    if (path === "/api/manage")
      return route.fulfill({
        json:
          req.postDataJSON().op === "vote"
            ? { counts: [1, 0], pick: 1 }
            : { rows: [], more: false, count: 0 },
      });
    if (path === "/api/board")
      return route.fulfill({
        json: {
          rows:
            url.searchParams.get("tag") === "โพล"
              ? [
                  {
                    id: "poll",
                    body: "คำถาม",
                    choices: ["ตัวเลือก ก", "ตัวเลือก ข"],
                    counts: [0, 0],
                    tag: "โพล",
                    created: "2026-12-01",
                  },
                ]
              : [],
        },
      });
    if (path === "/api/conditions")
      return route.fulfill({ json: { weather: null, pm: null } });
    if (path === "/api/upload/presign")
      return route.fulfill({
        json: {
          signed: host + "/mock-put",
          url:
            host +
            (req.postDataJSON().type === "video/mp4"
              ? "/cover.mp4"
              : req.postDataJSON().type === "application/pdf"
                ? "/sheet/reading.pdf"
                : "/school-crest.png"),
        },
      });
    if (path === "/cover.mp4") return route.fulfill({ status: 404, body: "" });
    if (path === "/mock-put") return route.fulfill({ status: 200, body: "" });
    if (path === "/api/discover")
      return route.fulfill({ json: { rows: [], times: {} } });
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
      .first()
      .evaluate((el) => getComputedStyle(el).maskImage),
    /gradient/,
  );
  async function layout() {
    return page
      .locator(".people")
      .first()
      .locator("article")
      .evaluateAll((cards) => {
        const counts = new Map();
        for (const card of cards)
          counts.set(card.offsetTop, (counts.get(card.offsetTop) || 0) + 1);
        return [...counts.values()];
      });
  }
  assert.deepEqual(await layout(), [1, 2, 2]);
  await page.getByRole("button", { name: "คณะสีประจำโรงเรียน" }).click();
  assert.deepEqual(await page.locator(".houses .lead h3").allTextContents(), [
    "Blue1",
    "Red1",
  ]);
  assert.deepEqual(await layout(), [1, 3, 3]);
  await page.goto(host + "/policies/academic");
  const score = page.getByLabel("คะแนนเก็บที่ได้");
  await score.fill("0");
  await score.clear();
  assert.equal(await score.inputValue(), "");
  await score.fill("60");
  assert.match(
    await page.locator(".grade-output").first().innerText(),
    /20 จาก 30/,
  );
  const gpax = page.locator(".grade-row input");
  await gpax.nth(0).fill("3.5");
  await gpax.nth(1).fill("1.5");
  assert.match(await page.locator(".grade-output").last().innerText(), /3.50/);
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
    await main.locator(".rail").waitFor();
    const group = {
      pr_admin: "เว็บไซต์",
      academic_admin: "ห้องเรียน",
      activity_admin: "ทำเนียบ",
      board_mod: "รับฟังนักเรียน",
      advisor: "รับฟังนักเรียน",
      president: "เว็บไซต์",
    }[role];
    await main
      .locator(".rail")
      .getByRole("button", { name: group, exact: true })
      .click();
    await main
      .getByRole("button", { name: visible, exact: true })
      .first()
      .click();
    assert.equal(
      await main.getByRole("button", { name: hidden, exact: true }).count(),
      0,
    );
    if (role === "academic_admin") {
      await main.locator(".save-bar button").first().click();
      assert.ok(
        await main
          .locator("select:invalid")
          .first()
          .evaluate((el) => document.activeElement === el),
      );
    }
    if (role === "academic_admin")
      assert.equal(await main.locator("select option[value=test1]").count(), 1);
  }
  role = "academic_admin";
  await page.goto(host + "/admin#sheet");
  const editor = page.locator(".editor-sheet .edit-form");
  const dt = await page.evaluateHandle((buffer) => {
    const dt = new DataTransfer();
    dt.items.add(
      new File([new Uint8Array(buffer)], "ฟิสิกส์_ม.4.pdf", {
        type: "application/pdf",
      }),
    );
    return dt;
  }, Array.from(files));
  await editor.dispatchEvent("drop", { dataTransfer: dt });
  await editor.locator(".practice-box details").first().waitFor();
  assert.equal(await editor.locator(".practice-box details").count(), 12);
  await editor.locator(".practice-box summary").first().click();
  await editor.locator(".remove-practice").first().click();
  await Promise.all([
    page.waitForResponse((r) => r.url().includes("/api/manage")),
    editor.locator(".save-bar .btn").click(),
  ]);
  const saved = rows.find((r) => r.id === "new-sheet")?.data;
  assert.equal(saved?.subject, "ฟิสิกส์");
  assert.equal(saved?.grade, "ม.4");
  const practice = JSON.parse(saved.practice);
  assert.equal(practice.length, 11);
  assert.ok(practice.every(q=>q.explain && !q.prompt.includes("_____")));
  // Let the admin refresh complete before changing the mock session's role.
  await page
    .locator(".editor-sheet .records")
    .getByText(saved.title, { exact: true })
    .waitFor();
  role = "student";
  await page.goto(host + "/policies/academic#sheets");
  await page.getByRole("button", { name: saved.title, exact: true }).click();
  await page.locator(".start-quiz").click();
  for (const [i, q] of practice.entries()) {
    const card = page.locator(".reader article").nth(i);
    await card
      .getByRole("button", { name: q.options[q.correct], exact: true })
      .click();
    assert.match(await card.locator("b").innerText(), /ถูกต้อง.*หน้า 1/);
  }
  await page.getByText("คะแนน 11 / 11", { exact: true }).waitFor();
  console.log("PDF drop, draft, approval, saved practice and score passed");
  role = "super_admin";
  for (const item of ["pin", "plan", "profiles"]) {
    await page.goto(host + "/admin#" + item);
    await page.waitForSelector(
      item === "profiles" ? ".account-filters" : ".editor-" + item,
    );
    for (const width of [1280, 1024, 375]) {
      await page.setViewportSize({ width, height: 850 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (item !== "profiles")
        assert.ok(
          await page.locator(".edit-form").evaluate((el) => {
            const box = el.getBoundingClientRect();
            return (
              box.left >= 0 &&
              box.right <= innerWidth &&
              box.width > 210 &&
              getComputedStyle(el.parentElement).position !== "absolute"
            );
          }),
        );
    }
    if (item === "profiles") {
      await page.getByText("แสดงนักเรียน", { exact: true }).click();
      await page.getByText("ซ่อนนักเรียน", { exact: true }).click();
    }
  }
  await page.goto(host + "/policies/community");
  await page.getByRole("button", { name: "โพล", exact: true }).click();
  await page.getByText("สร้างโพล", { exact: true }).click();
  await page.locator("textarea[name=options]").waitFor();
  await page.locator(".poll button").first().click();
  await page.locator(".poll button:disabled").first().waitFor();
  await page.locator(".poll").getByText("100%", { exact: true }).waitFor();
  assert.match(await page.locator(".poll").innerText(), /100%/);
  await page.getByText("คุยใต้โพสต์").click();
  await page.getByLabel("ข้อความแชท").waitFor();
  await page.getByRole("button", { name: "ของหาย", exact: true }).click();
  await page.getByLabel("ค้นหาโพสต์และแชท").fill("นาฬิกา");
  await page.getByText("ในแชท · นาฬิกา").waitFor();
  await page.goto(host + "/");
  await page.locator(".hero").waitFor();
  assert.deepEqual(await page.locator(".bulletin-entry h3").allTextContents(), [
    "ประกาศ 1",
    "ประกาศ 5",
    "ประกาศ 4",
    "ประกาศ 3",
  ]);
  assert.equal(await page.locator(".hero .atmosphere, nav.bottom").count(), 0);
  assert.equal(await page.locator('a[href="/admin"]').count(), 1);
  assert.equal(await page.locator('a[href^="/festival"]').count(), 0);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.locator(".find-trigger").click();
  await page.keyboard.press("Escape");
  assert.ok(
    await page
      .locator(".find-trigger")
      .evaluate((el) => document.activeElement === el),
  );
  await page.keyboard.press("Control+k");
  const finder = page.getByLabel("คำค้น", { exact: true });
  await finder.fill("สงกรานต์");
  const result = page.locator("dialog .find-results a").first();
  assert.equal(await result.getAttribute("href"), "/calendar#2099-04-13");
  await finder.fill("สงกรานต์ 2564");
  assert.equal(await result.getAttribute("href"), "/calendar#2021-04-12");
  await page.getByLabel("คำค้น", { exact: true }).fill("เกรด");
  await page.keyboard.press("Enter");
  await page.waitForURL(host + "/policies/academic");
  await page.goto(host + "/admin#site");
  const videoField = page.locator(
    '.editor-site input[placeholder*="cover.mp4"]',
  );
  await videoField.fill("javascript:invalid");
  assert.ok(await videoField.evaluate((el) => !el.validity.valid));
  await videoField.fill("");
  await page.locator('input[accept="video/mp4,video/webm"]').setInputFiles({
    name: "demo.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.from("test"),
  });
  await page.locator(".cover-preview video").waitFor();
  assert.equal(await videoField.inputValue(), host + "/cover.mp4");
  assert.ok(await videoField.evaluate((el) => el.validity.valid));
  await page.locator(".cover-preview button").click();
  assert.equal(await videoField.inputValue(), "");
  await page.goto(host + "/admin#news");
  const draft = page
    .locator(".editor-news .edit-form input[type=text]")
    .first();
  await draft.fill("ฉบับร่าง");
  await page.getByRole("checkbox", { name: /ปักหมุดบนหน้าแรก/ }).check();
  const drop = (type) =>
    page
      .locator(".editor-news .file-picker")
      .first()
      .evaluate((el, type) => {
        const transfer = new DataTransfer();
        transfer.items.add(new File(["fixture"], "example", { type }));
        el.dispatchEvent(
          new DragEvent("drop", {
            bubbles: true,
            cancelable: true,
            dataTransfer: transfer,
          }),
        );
      }, type);
  await drop("text/plain");
  await page.locator(".upload-note[role=alert]").waitFor();
  await drop("image/png");
  await page.locator(".media-preview img").waitFor();
  await Promise.all([
    page.waitForResponse((r) => r.url().includes("/api/page")),
    page.evaluate(() => window.dispatchEvent(new Event("scntun:refresh"))),
  ]);
  await page.waitForTimeout(250);
  assert.equal(await draft.inputValue(), "ฉบับร่าง");
  assert.deepEqual(errors, []);
  console.log(
    "Linked PDF files, quiz, score, portrait and admin role views passed",
  );
} finally {
  await browser.close();
}
