import { chromium } from "playwright-core";
import { context } from "esbuild";
import assert from "node:assert/strict";
const local = process.argv[2]
  ? null
  : await context({ entryPoints: [], write: false });
const url =
  process.argv[2] ||
  "http://127.0.0.1:" +
    (await local.serve({ host: "127.0.0.1", servedir: "../docs" })).port +
    "/globe/";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1024, height: 720 },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: mobile ? 2 : 1,
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    page.on("requestfailed", (r) => errors.push(r.url()));
    const state = () => page.evaluate(() => inspectGlobe());
    const click = (selector) =>
      page.locator(selector)[mobile ? "tap" : "click"]();
    await page.goto(url + "?inspect" + (mobile ? "&seek=7.6" : ""));
    await page.waitForFunction(() => window.inspectGlobe !== undefined);
    if (!mobile) {
      await page.waitForFunction(() => inspectGlobe().time > 2);
      assert.ok(Math.abs((await state()).lon + 74.006) > 20);
    }
    assert.equal(await page.evaluate(() => document.fonts.size), 37);
    await page.waitForFunction(() => inspectGlobe().time > 7.65);
    assert.equal((await state()).lon, -74.006);
    const total = Number(
      (await page.locator("#words").innerText()).replaceAll(",", ""),
    );
    assert.equal(total, (await state()).count);
    assert.equal(total, mobile ? 35692 : 43330);
    await page.waitForFunction(() => inspectGlobe().time > 10.03);
    const korea = await state();
    assert.ok(Math.abs(korea.lon + 360 - 126.978) < 0.1);
    await page.waitForFunction(() => inspectGlobe().time > 11.55);
    const fps = await page.evaluate(async () => {
      const start = performance.now();
      let n = 0;
      while (performance.now() - start < 3200) {
        await new Promise(requestAnimationFrame);
        n++;
      }
      return (n * 1000) / (performance.now() - start);
    });
    const spin = await state();
    console.log({
      mobile,
      url,
      fps,
      ...spin,
      languages: await page.locator("#languages").innerText(),
    });
    assert.ok(spin.lon < korea.lon);
    await click("#spin");
    const fixed = await state();
    await page.waitForTimeout(250);
    assert.equal((await state()).lon, fixed.lon);
    if (mobile) {
      const session = await page.context().newCDPSession(page);
      for (const pinch of [false, true]) {
        for (let i = 0; i <= 6; i++)
          await session.send("Input.dispatchTouchEvent", {
            type: i ? "touchMove" : "touchStart",
            touchPoints: pinch
              ? [
                  { id: 1, x: 150 - i * 10, y: 410 },
                  { id: 2, x: 240 + i * 10, y: 410 },
                ]
              : [{ id: 1, x: 125 + i * 17, y: 365 + i * 4 }],
          });
        await session.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
        if (!pinch) assert.equal((await state()).zoom, fixed.zoom);
      }
      const pinched = await state();
      assert.ok(pinched.zoom > 1.25);
      for (let i = 0; i <= 6; i++) {
        await session.send("Input.dispatchTouchEvent", {
          type: i ? "touchMove" : "touchStart",
          touchPoints: [{ id: 1, x: 185, y: 475 - i * 19 }],
        });
        assert.equal((await state()).zoom, pinched.zoom);
      }
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      assert.ok(Math.abs((await state()).lat - pinched.lat) > 2);
    } else {
      await page.mouse.move(356, 300);
      await page.mouse.down();
      await page.mouse.move(488, 341, { steps: 6 });
      await page.mouse.up();
      await page.mouse.wheel(0, -312);
    }
    await page.waitForTimeout(430);
    const moved = await state();
    assert.ok(Math.abs(moved.lon - fixed.lon) > 2 && moved.zoom > 1.25);
    await click("#spin");
    await click("#placesBtn");
    await click("[data-place=kr]");
    await page.waitForFunction(() => Math.abs(inspectGlobe().zoom - 24) < 0.01);
    await page.waitForFunction(() =>
      document.querySelector("#caption").textContent.includes("좋아해"),
    );
    await click("#reset");
    await page.waitForFunction(
      () =>
        Math.abs(inspectGlobe().lon + 74.006) < 0.01 &&
        inspectGlobe().zoom === 1,
    );
    await click("#optionsBtn");
    await page.locator("#glow").fill("135");
    await click("#hide");
    if (mobile) await page.touchscreen.tap(190, 370);
    else await page.mouse.click(520, 378);
    await click("#replay");
    assert.ok((await state()).time < 1);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("OK");
} finally {
  await browser.close();
  await local?.dispose();
}
