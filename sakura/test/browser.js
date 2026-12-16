import { chromium } from "playwright-core";
import { strict as assert } from "node:assert";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
const url =
  process.argv[2] || pathToFileURL(resolve("../docs/sakura/index.html")).href;
const errors = [];
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 375, height: 812 }
        : { width: 800, height: 520 },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: mobile ? 2 : 1,
    });
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    const ev = (f) => page.evaluate(f);
    const act = (id) =>
      page.locator('[data-id="' + id + '"]')[mobile ? "tap" : "click"]();
    await page.goto(url + "?inspect=1");
    await page.waitForFunction(() => !!window.art);
    console.log(page.url(), mobile ? "mobile" : "desktop");
    await act("play");
    assert.equal(
      await ev(() => document.querySelector("[data-id=play]").title),
      "재생",
    );
    assert.ok(
      await ev(() => {
        const { seek, u } = art;
        seek(3);
        const green = u.growth.value > 0 && u.timber.value === 0;
        seek(6);
        const wood = u.timber.value > 0 && u.flower.value === 0;
        seek(9);
        const opening = u.flower.value > 0 && u.shedding.value === 0;
        seek(16);
        return green && wood && opening && u.shedding.value === 1;
      }),
    );
    if (!mobile) {
      const session = await page.context().newCDPSession(page);
      const samples = [];
      for (let i = 0; i < 4; i++) {
        await ev(() => {
          for (const weather of [
            "snow",
            "clear",
            "fog",
            "wind",
            "rain",
            "storm",
          ]) {
            for (const time of ["night", "dawn", "day", "morning", "sunset"]) {
              Object.assign(art.s, { weather, time });
              art.draw(4);
            }
          }
        });
        await session.send("HeapProfiler.collectGarbage");
        const { geometries, textures, programs } = await ev(() => art.stats());
        const { usedSize } = await session.send("Runtime.getHeapUsage");
        samples.push({ geometries, textures, programs, usedSize });
      }
      console.table(samples);
      for (const key of ["geometries", "textures", "programs"])
        assert.equal(samples[3][key], samples[1][key]);
      assert.ok(samples[3].usedSize - samples[1].usedSize < 2000000);
      assert.ok(
        await ev(() => {
          Object.assign(art.s, { time: "day", weather: "clear" });
          art.draw(6);
          const animals = art.scene.children.filter(
            (o) => o.geometry?.attributes.beat,
          );
          const before = animals.map((o) => o.geometry.attributes.beat.getX(4));
          art.draw(0.13);
          return (
            animals.length === 2 &&
            animals.every(
              (o, i) =>
                o.visible && o.geometry.attributes.beat.getX(4) !== before[i],
            )
          );
        }),
      );
      await page.mouse.move(280, 190);
      await page.mouse.down();
      await page.mouse.move(345, 240, { steps: 4 });
      await page.mouse.up();
      await page.mouse.wheel(0, 120);
    } else {
      const session = await page.context().newCDPSession(page);
      const gesture = async (dy, spread) => {
        for (let i = 0; i <= 5; i++) {
          await session.send("Input.dispatchTouchEvent", {
            type: i ? "touchMove" : "touchStart",
            touchPoints: [-1, 1].map((sign, id) => ({
              id: id + 1,
              x: 185 + sign * (55 + spread * i / 5),
              y: 380 + dy * i / 5,
            })),
          });
        }
        await session.send("Input.dispatchTouchEvent", {
          type: "touchEnd", touchPoints: [],
        });
        return ev(() => art.stats());
      };
      const initial = await ev(() => art.stats());
      const up = await gesture(-64, 0);
      assert.ok(up.cameraY < initial.cameraY - 0.2);
      assert.ok(up.targetY < initial.targetY - 0.2);
      assert.ok(Math.abs(up.distance - initial.distance) < 0.05);
      const down = await gesture(96, 0);
      assert.ok(down.cameraY > up.cameraY + 0.2);
      assert.ok(down.targetY > up.targetY + 0.2);
      const zoom = await gesture(0, 32);
      assert.ok(zoom.distance < down.distance);
      console.log("Two-finger pan and pinch OK");
    }
    await act("weather");
    for (const id of ["clear", "rain", "snow", "wind", "fog", "storm"])
      await act(id);
    await page.locator("input[name=wind]").fill("90");
    await act("time");
    await act("night");
    await act("nature");
    for (const key of ["birds", "butterflies", "flies"])
      await page.locator("input[name=" + key + "]").uncheck();
    assert.ok(
      await ev(
        () =>
          art.s.wind === 90 &&
          art.s.time === "night" &&
          art.s.weather === "storm" &&
          !art.s.flies &&
          !art.s.birds &&
          !art.s.butterflies,
      ),
    );
    await act("reset");
    assert.ok(
      await ev(
        () =>
          art.s.birds && art.s.time === "sunset" && art.s.weather === "clear",
      ),
    );
    await act("hide");
    assert.ok(await ev(() => document.querySelector("main").hidden));
    if (mobile) await page.touchscreen.tap(150, 170);
    else await page.keyboard.press("h");
    await act("replay");
    assert.ok(await ev(() => art.stats().t < 2));
    assert.ok(
      await ev(
        () =>
          document.querySelector("nav").getBoundingClientRect().right <=
          innerWidth,
      ),
    );
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("OK");
} finally {
  await browser.close();
}
