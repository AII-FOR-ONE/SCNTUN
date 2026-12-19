import assert from "node:assert/strict";
import fs from "node:fs";
import { buildSync } from "esbuild";
import { chromium, devices } from "playwright";
import { shell } from "./shell.mjs";
const base = process.env.TEST_URL || "https://test.invalid";
const gl = process.argv.includes("--3d");
// Check the same coordinates the renderer uses, without a WebGL dependency.
const bundle = buildSync({
  entryPoints: ["app/campus.ts"],
  bundle: true,
  write: false,
  format: "esm",
});
const campus = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].contents).toString("base64")
);
const { places, rooms, footprint, links } = campus;
assert.ok(places[3].x < places[1].x && places[1].x < places[2].x);
const { two, three } = campus.blocks;
assert.ok(two.width > two.depth && three.depth > three.width);
assert.ok(places[5].x < three.x && three.x < places[1].x);
const [basketball, futsal, volleyball] = campus.sportsZones;
assert.deepEqual(campus.sportsZones.map((zone) => zone.title), [
  "บาสเกตบอล", "ฟุตซอล", "วอลเลย์บอล",
]);
assert.ok(basketball.z - basketball.width / 2 >= futsal.z + futsal.width / 2);
assert.ok(futsal.z - futsal.width / 2 >= volleyball.z + volleyball.width / 2);
assert.ok(basketball.depth * basketball.width > futsal.depth * futsal.width);
assert.ok(basketball.depth * basketball.width > volleyball.depth * volleyball.width);
assert.deepEqual(campus.sportsZones.map((zone) => zone.axis), ["z", "x", "x"]);
const { booth, scanner, gazebo, door } = campus.gateSites;
assert.ok(scanner.x < booth.x && booth.x < gazebo.x);
assert.deepEqual(campus.entryWalk[1], [door.x, door.z]);
assert.ok(campus.entryWalk[0][0] > door.x && door.x > scanner.x);
assert.equal(campus.entryWalk[3][0], campus.entryWalk[4][0]);
assert.equal(campus.entryWalk.at(-1)[0], campus.entranceX);
assert.ok(campus.entryWalk.at(-1)[1] < 16);
for(let grade=1;grade<=6;grade++) {
  for(let number=1;number<=(grade<=3?14:15);number++) {
    const name=grade+"/"+number;
    const hits=campus.directory.filter(r=>campus.matchesRoom(r,name));
    assert.equal(hits.length,1,name);
    assert.equal(hits[0].building,number<=3?2:1,name);
    assert.equal(hits[0].program,number<=3?"EP":number<=5?"Gifted":"ห้องปกติ");
  }
}
const passage = links.find((link) => link.building === 3);
assert.ok(places[27].x > passage.x1 && places[27].x < passage.x2);
assert.ok(places[26].x < places[7].x);
assert.equal(places[16].x, two.x);
assert.ok(places[16].z - places[16].depth / 2 > two.z + two.depth / 2);
for (const link of links) assert.ok(link.x2 > link.x1);
for (let f = 1; f <= 7; f++) {
  const first = rooms.filter((r) => r.building === 1 && r.floor === f);
  const big = first.find((r) => r.name === "ลิฟต์ใหญ่"),
    small = first.find((r) => r.name === "ลิฟต์เล็ก");
  assert.ok(
    footprint(big).x > places[1].x &&
      footprint(small).x < places[1].x &&
      big.x > small.x,
  );
}
for (const r of rooms) {
  const pos = footprint(r);
  if (r.building === 1) continue;
  const block = r.building === 2 ? two : three;
  assert.ok(Math.abs(pos.x - block.x) + pos.w / 2 <= block.width / 2 + 1e-6, r.title);
  assert.ok(Math.abs(pos.z - block.z) + pos.d / 2 <= block.depth / 2 + 1e-6, r.title);
}
const roomX = (code) => footprint(rooms.find((r) => r.code === code)).x;
assert.ok(roomX("1411") < roomX("1419"));
assert.ok(roomX("2701") < roomX("2705"));
assert.ok(roomX("3205") < roomX("3208"));
const roomZ = (code) => footprint(rooms.find((r) => r.code === code)).z;
assert.ok(roomZ("3101") > roomZ("3105"));
const plans = JSON.parse(fs.readFileSync("app/floors.json"));
assert.equal(Object.keys(plans).length, 16);
const codes = [];
for (const [
  id,
  {
    crop: [x, y, w, h],
    rooms,
  },
] of Object.entries(plans)) {
  assert.ok(fs.existsSync("public/floor-" + id + ".png"));
  for (const [code, label, u, v, a, b] of rooms) {
    assert.ok(
      u >= x &&
        v >= y &&
        u + a <= x + w &&
        v + b <= y + h &&
        a > 0 &&
        b > 0 &&
        label.length,
      id + " " + label,
    );
    if (code) codes.push(code);
  }
}
assert.equal(codes.length, 166);
assert.deepEqual(
  codes.filter((n, i) => codes.indexOf(n) !== i),
  [2502],
);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    gl ? "--enable-unsafe-swiftshader" : "--disable-webgl",
  ],
  proxy:
    process.env.TEST_URL && process.env.HTTPS_PROXY
      ? { server: process.env.HTTPS_PROXY }
      : undefined,
});
try {
  const page = await browser.newPage({
    userAgent: devices["iPhone 13"].userAgent,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  if (!process.env.TEST_URL) {
    const rows = JSON.parse(fs.readFileSync("app/seed.json"));
    await page.route("**/*", (route) => {
      const req = route.request(),
        url = new URL(req.url()),
        path = url.pathname;
      if (url.origin !== base) return route.abort();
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
  await page.goto(base + "/policies");
  await page.locator(".find-trigger").click();
  await page.getByLabel("คำค้น", { exact: true }).fill("2/3");
  const ep = page.locator('a[href="/policies/school-map#room-class-2-3"]');
  assert.match(await ep.innerText(), /EP.*อาคาร 2 ชั้น 2/);
  await page.getByLabel("คำค้น", { exact: true }).fill("ม.4/7");
  await page.locator('a[href="/policies/school-map#room-13-1315"]').click();
  const input = page.locator(".cm-search input");
  const info = page.locator(".cm-info");
  await page
    .locator(gl ? ".cm-stage[data-mode=ready]" : ".cm-stage[data-mode=paper]")
    .waitFor();
  assert.match(await info.innerText(), /1315/);
  await input.fill("ม.๒/๓");
  await input.press("Enter");
  assert.match(await info.innerText(), /ม.2\/3 · EP/);
  assert.match(await info.innerText(), /อาคาร 2 ชั้น 2/);
  assert.equal(new URL(page.url()).hash, "#room-class-2-3");
  await input.fill("2502");
  const matches = page.getByRole("listbox").getByRole("option");
  assert.equal(await matches.count(), 2);
  await matches.last().click();
  assert.match(await info.innerText(), /ชั้น 6/);
  await input.fill("ม.4/7");
  await input.press("Enter");
  assert.match(await info.innerText(), /1315/);
  await input.fill("๑๗๑๙");
  assert.match(await info.innerText(), /ชั้น 7/);
  await input.press("Enter");
  if (gl) {
    await page.getByRole("button", { name: "ดูผังชั้น", exact: true }).click();
  }
  const widths = [320, 375, 393, 430, 768, 1024, 1366];
  let index = 0;
  for (const [id, data] of Object.entries(plans)) {
    const width = widths[index++ % widths.length];
    await page.setViewportSize({ width, height: 850 });
    assert.ok(await page.locator(".cm-intro .school-skyline").evaluate((el) => {
      const art = el.getBoundingClientRect();
      const search = document.querySelector(".cm-search").getBoundingClientRect();
      return art.width > 0 && (art.right <= search.left || art.bottom <= search.top);
    }), "Map illustration leaves room for search at " + width);
    const code = data.rooms.find(([n]) => n && n !== 2502)[0];
    await input.fill(String(code));
    await page.waitForFunction((n) => {
      const el = document.querySelector(".cm-plan img");
      return el?.src.endsWith("/floor-" + n + ".png") && el.naturalWidth > 0;
    }, id);
    const selected = page.locator(".cm-plan button[aria-pressed=true]");
    await selected.waitFor();
    assert.match(
      await selected.getAttribute("aria-label"),
      new RegExp(String(code)),
    );
    assert.ok(
      await selected.evaluate((el) => {
        const a = el.getBoundingClientRect(),
          v = document.querySelector(".cm-scroll").getBoundingClientRect();
        return (
          a.left < v.right &&
          a.right > v.left &&
          a.top < v.bottom &&
          a.bottom > v.top &&
          // On mobile innerWidth itself can grow to fit overflowing content.
          document.documentElement.scrollWidth <= document.documentElement.clientWidth &&
          document.querySelector(".cm-source").scrollWidth <= document.querySelector(".cm").clientWidth
        );
      }),
      id,
    );
  }
  await page.locator(".cm-expand").click();
  await page.locator(".cm-full").waitFor();
  assert.equal(await page.locator(".school-skyline").count(), 0);
  await page.setViewportSize({ width: 568, height: 320 });
  await page.getByLabel("สถานที่ทั้งหมด", {exact:true}).selectOption("28");
  assert.equal(new URL(page.url()).hash, "#place-28");
  assert.ok(await page.locator(".cm-places").evaluate((strip) => {
    const active = strip.querySelector("[aria-pressed=true]").getBoundingClientRect();
    const frame = strip.getBoundingClientRect();
    return active.left >= frame.left && active.right <= frame.right &&
      document.documentElement.scrollWidth <= document.documentElement.clientWidth;
  }));
  if (gl) {
    const guarded = await page.locator(".cm-full").evaluate((map) => {
      const fire = (selector, x, count = 1) => {
        const event = Object.assign(
          new Event("touchstart", { bubbles: true, cancelable: true }),
          { touches: Array(count).fill({ clientX: x, clientY: 150 }) },
        );
        return !map.querySelector(selector).dispatchEvent(event);
      };
      return {
        left: fire("canvas", 15),
        right: fire("canvas", innerWidth - 22),
        center: fire("canvas", innerWidth / 2),
        pinch: fire("canvas", 15, 2),
        controls: fire(".cm-expand", innerWidth - 25),
        search: fire(".cm-search input", 15),
      };
    });
    assert.deepEqual(guarded, {
      left: true, right: true, center: true,
      pinch: false, controls: false, search: false,
    });
    const toolbar = await page.locator(".cm-tools").boundingBox();
    const walk = await page.locator(".cm-walk").boundingBox();
    assert.ok(toolbar && walk && toolbar.x >= walk.x + walk.width);
  }
  await page.setViewportSize({ width: 393, height: 852 });
  await page.keyboard.press("Escape");
  await page.locator(".cm-full").waitFor({ state: "detached" });
  if (gl) {
    await page.getByLabel("สถานที่ทั้งหมด", {exact:true}).selectOption("0");
    await page.locator(".cm-switch button").first().click();
    await page.locator(".cm-stage[data-mode=ready]").waitFor();
    const pan = page.getByRole("button", { name: "เลื่อนแผนที่ด้วยนิ้วเดียว" });
    const rotate = page.getByRole("button", { name: "หมุนแผนที่ด้วยนิ้วเดียว" });
    assert.equal(await pan.getAttribute("aria-pressed"), "true");
    await rotate.click();
    assert.equal(await pan.getAttribute("aria-pressed"), "false");
    await pan.click();
    assert.equal(await rotate.getAttribute("aria-pressed"), "false");
    await page.locator(".cm-walk").click();
    await page.locator(".cm-eye").waitFor();
  }
  await page
    .locator(".cm-places")
    .getByRole("button", { name: "ทางเข้า–ออก", exact: true })
    .click();
  assert.equal(new URL(page.url()).hash, "#place-12");
  assert.match(await info.innerText(), /รามคำแหง 110/);
  if (!gl) {
    await page.waitForFunction(() => {
      const poster = document.querySelector(".cm-poster img");
      return (
        poster?.currentSrc.includes("campus-access-") && poster.naturalWidth > 0
      );
    });
  }
  for (const [term, number, label] of [
    ["บ้านไม้เอไอ", 16, "สนามหญ้าหน้าอาคาร 2"],
    ["ตึกอีพี", 2, "ฝั่งขวา"],
    ["อาคารอเนกประสงค์", 3, "ฝั่งซ้าย"],
    ["หอนาฬิกา", 20, "ปีกขวาของอาคาร 1"],
    ["ป้ายรถ", 14, "ป้ายรถเมล์"],
    ["ป้อมยาม", 13, "ป้อมยาม"],
    ["อัศจันทร์", 10, "อัฒจันทร์"],
    ["ศาลาไม้", 21, "ศาลาไม้"],
    ["แนวถังน้ำ", 22, "แนวถังน้ำ"],
    ["โถงชั้นล่าง", 23, "โถงชั้นล่าง"],
    ["ม้านั่งใต้ต้นไม้", 24, "ม้านั่งใต้ต้นไม้"],
    ["ป้ายโรงเรียน", 25, "ป้ายโรงเรียน"],
    ["สระว่ายน้ำ", 26, "สระว่ายน้ำ"],
    ["สหกรณ์", 27, "สหกรณ์"],
    ["ทางม้าลาย", 28, "ทางเดินไปอาคาร 1"],
    ["กระจก", 29, "จุดสแกนหน้า"],
    ["ฟุตซอล", 5, "สนามกีฬาในร่ม"],
    ["ทางออก", 12, "ทางเข้า–ออก"],
  ]) {
    await input.fill(term);
    await input.press("Enter");
    assert.equal(new URL(page.url()).hash, "#place-" + number);
    assert.ok((await info.innerText()).includes(label));
    if (gl && number === 26) {
      // A diagonal drag starting on a label should move the map by the same
      // distance in both axes, without selecting another landmark.
      const stage = page.locator(".cm-stage");
      await stage.scrollIntoViewIfNeeded();
      const pin = stage.locator('[data-place="26"]');
      await pin.waitFor();
      const before = await pin.boundingBox();
      const session = await page.context().newCDPSession(page);
      const scroll = await page.evaluate(() => [scrollX, scrollY]);
      const touch = (type, touchPoints) =>
        session.send("Input.dispatchTouchEvent", { type, touchPoints });
      const x = before.x + before.width / 2, y = before.y + before.height / 2;
      await touch("touchStart", [{ x, y }]);
      await touch("touchMove", [{ x: x - 38, y: y + 42 }]);
      await touch("touchEnd", []);
      await session.detach();
      await page.waitForFunction(({ x, y }) => {
        const rect = document.querySelector('[data-place="26"]').getBoundingClientRect();
        return Math.abs(rect.x - x + 38) < 6 && Math.abs(rect.y - y - 42) < 6;
      }, before);
      assert.deepEqual(await page.evaluate(() => [scrollX, scrollY]), scroll);
      assert.equal(new URL(page.url()).hash, "#place-26");
    }
  }
  if (gl) {
    await page.locator(".cm-places button").filter({hasText:"ทางเชื่อม 1–3"}).click();
    assert.equal(new URL(page.url()).hash, "#place-19");
    await page.getByRole("button", {name:"ดูจากมุมสูง",exact:true}).click();
    await page.getByRole("button", {name:"มุมระดับสายตา",exact:true}).click();
    await page.getByRole("button", {name:"ดูจากมุมสูง",exact:true}).waitFor();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Campus search, deep link, duplicate 2502, 16 floor plans and responsive layout passed",
    gl ? "3D" : "fallback",
  );
} finally {
  await browser.close();
}
