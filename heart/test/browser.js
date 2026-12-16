import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const root = process.argv[2];
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 375, height: 812 }
        : { width: 900, height: 600 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    page.setDefaultTimeout(12500);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    const press = (selector) =>
      page.locator(selector)[mobile ? "tap" : "click"]();
    if (root) {
      await page.goto(root);
      assert.equal(await page.title(), "Joonghyunground");
      assert.ok(
        await page.evaluate(
          () =>
            document.images.length === 2 &&
            [...document.images].every((i) => i.naturalWidth > 0) &&
            document.body.scrollWidth <= innerWidth,
        ),
      );
      await press('a[href="./sakura/"]');
      await page.waitForSelector("#status[hidden]", { state: "attached" });
      assert.match(page.url(), /sakura\/$/);
      await press(".home");
      await press('a[href="./heart/"]');
    } else
      await page.goto(pathToFileURL(resolve("../docs/heart/index.html")).href);
    await page.waitForSelector("#status[hidden]", { state: "attached" });
    await page.waitForFunction(
      () => Number(document.querySelector("input").value) > 0.1,
    );
    await press("#play");
    const bar = page.locator("input");
    for (const t of [2, 4, 6, 10.7, 14, 20, 23]) {
      await bar.fill(String(t));
      await page.waitForTimeout(140);
      assert.equal(Number(await bar.inputValue()), t);
    }
    await bar.fill("10.7");
    await press("#hide");
    if (mobile) await page.touchscreen.tap(140, 240);
    else await page.mouse.click(350, 250);
    await press("#replay");
    assert.ok(Number(await bar.inputValue()) < 2);
    console.log(page.url(), mobile ? "mobile" : "desktop", "OK");
    if (root) {
      await press("#ui a");
      await page.waitForSelector("h1");
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
