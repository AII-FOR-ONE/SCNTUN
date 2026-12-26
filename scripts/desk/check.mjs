// Smoke test a deployed release with synthetic student data. Block outbound writes.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const base = new URL(process.argv[2] || "https://scntun.pages.dev").origin;
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
try {
  const errs = [];
  const ids = ["academic", "portfolio-camp", "community", "pm25", "school-map"];
  const d = {
    years: [2570],
    extra: { boardCount: 0 },
    rows: [
      {
        kind: "site",
        id: "site",
        data: {
          name: "SCNTUN",
          title: "สภานักเรียน",
          school: "โรงเรียน",
          theme: "default",
        },
      },
      ...ids.map((id) => ({
        id,
        kind: "policy",
        data: { title: id, body: "รายละเอียด", benefits: "บริการนักเรียน" },
      })),
    ],
  };
  async function exercise(width, guest = false, reduce = false) {
    let posts = 0;
    let p = await b.newPage({
      serviceWorkers: "block",
      viewport: { width, height: 900 },
      reducedMotion: reduce ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => {
      errs.push(e.message);
      console.log(e.message);
    });
    await p.route("**/*", async (r) => {
      const q = r.request(),
        u = new URL(q.url()),
        path = u.pathname;
      if (path === "/api/page" && !guest)
        return r.fulfill({
          json: {
            ...d,
            route: q.headers()["x-route"].slice(1),
            role: "student",
          },
        });
      if (path === "/api/my-tickets") return r.fulfill({ json: { rows: [] } });
      if (path === "/api/manage") {
        const a = q.postDataJSON();
        if (a.op === "ticket") {
          posts++;
          return r.fulfill({
            json: {
              ticket: {
                id: "test",
                body: a.d.body,
                status: "ทดสอบ",
                created: new Date().toISOString(),
              },
            },
          });
        }
        return r.fulfill({ json: { rows: [] } });
      }
      if (q.method() !== "GET") return r.abort();
      return r.continue();
    });
    const $ = (s) => p.locator(s);
    const fits = async () => {
      await p.evaluate(() => document.fonts.ready);
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        "overflow " + width + " " + p.url(),
      );
    };
    await p.goto(base + "/" + (guest ? "" : "policies"), {
      waitUntil: "domcontentloaded",
    });
    await $("button.mode").waitFor();
    await fits();
    if (guest && width <= 840) {
      await $("header .council-login").click({trial:true});
      await $("header .guest-switch").click();
      await $('.public-jumps a[href="#latest"]').click();
      await fits();
    }
    if (!guest) {
      assert.equal(await $(".policies .policy").count(), 6);
      assert.equal(await $('#navigation-menu a[href="/feedback"]').count(), 0);
      if (width <= 380) assert.ok(await $(".sign svg").isVisible());
      await $('.policies a[href="/feedback"]').click();
      await $(".report-fields select").waitFor();
      await fits();
      assert.ok(await $(".report-safety").isVisible());
      await $(".report-fields select").selectOption("ความปลอดภัย");
      await $(".incident-note").waitFor();
      await $(".report-fields select").selectOption("เสนอไอเดีย");
      assert.equal(await $(".incident-where").count(), 0);
      await $(".report-fields select").selectOption({ index: 1 });
      await $(".report-fields input").first().fill("ทดสอบ");
      await $(".report-fields textarea").fill("ตัวอย่างในเครื่อง");
      await $(".sc-action").click();
      await $(".review-report").waitFor();
      await fits();
      await $(".review-report button").first().click();
      assert.equal(
        await $(".report-fields textarea").inputValue(),
        "ตัวอย่างในเครื่อง",
      );
      assert.equal(posts, 0);
      await $(".sc-subnav button").last().click();
      await $(".report-empty").waitFor();
      await $(".report-empty button").click();
      await $(".sc-action").click();
      await $(".review-report .sc-action").click();
      await $(".sc-inbox details").waitFor();
      assert.equal(posts, 1);
      await fits();
    }
    await $("button.mode").click();
    await $(".page.dark").waitFor();
    const keyframes = await p.evaluate(() =>
      document
        .getAnimations()
        .map((a) => a.animationName)
        .filter(Boolean),
    );
    assert.ok(!keyframes.includes("desk-theme"));
    if (reduce) assert.ok(!keyframes.includes("sky-speed"));
    await p.waitForFunction(
      () => !document.documentElement.classList.contains("sky-flight"),
    );
    assert.equal(await p.evaluate(() => localStorage.mode), "dark");
    await p.reload({ waitUntil: "domcontentloaded" });
    await $(".page.dark").waitFor();
    await fits();
    if (!guest) await $(".report-empty").waitFor();
    await $("button.mode").click();
    await $(".page:not(.dark)").waitFor();
    console.log(
      "passed",
      width,
      guest ? "guest" : "student",
      reduce ? "reduce" : keyframes.includes("sky-speed") ? "flight" : "static",
    );
    await p.close();
  }
  for (const group of [
    [[320], [320, true], [375, true], [390, true], [390]],
    [[768], [1024, false, true], [1366]],
    [[1440, true], [1920]],
  ])
    await Promise.all(group.map((a) => exercise(...a)));
  assert.deepEqual(errs, []);
} finally {
  await b.close();
}
