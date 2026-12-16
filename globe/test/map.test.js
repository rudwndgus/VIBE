import { test } from "node:test";
import assert from "node:assert/strict";
import { land } from "../tools/map.js";
import { plan } from "../src/globe/layout.js";
import { Orbit, gestures } from "../src/animation/orbit.js";
import { readFileSync } from "node:fs";
const map = land();
test("lifting one finger after a pinch locks scale during the remaining drag", () => {
  const canvas = new EventTarget();
  canvas.setPointerCapture = () => {};
  const o = new Orbit();
  gestures(
    canvas,
    o,
    () => 300,
    () => {},
    new AbortController().signal,
  );
  function touch(type, pointerId, x) {
    canvas.dispatchEvent(
      Object.assign(new Event(type), {
        pointerId,
        pointerType: "touch",
        x,
        y: 200,
      }),
    );
  }
  touch("pointerdown", 1, 120);
  touch("pointerdown", 2, 210);
  touch("pointermove", 2, 300);
  o.tick(0.016);
  touch("pointerup", 2, 300);
  const { zoom, lon } = o;
  for (let x = 130; x <= 210; x += 10) {
    touch("pointermove", 1, x);
    o.tick(0.016);
    assert.equal(o.zoom, zoom);
  }
  assert.notEqual(o.lon, lon);
  touch("pointerup", 1, 210);
  o.tick(0.5);
  assert.equal(o.zoom, zoom);
});
const langs = JSON.parse(readFileSync("src/data/languages.json", "utf8"));
const items = Object.fromEntries(
  langs.map((w) => [w.code, { ...w, aspect: 3.9, rect: [0, 0, 1, 1] }]),
);
test("the date line does not fill Alaska with Siberian text", () => {
  assert.deepEqual(map.missing, []);
  const { spans, regions } = map;
  let siberia = false;
  for (let i = 0; i < spans.length; i += 4) {
    const y = spans[i],
      a = spans[i + 1],
      b = spans[i + 2];
    assert.ok(a < b && b - a < 180000 && a >= -180000 && b <= 180000);
    if (regions[spans[i + 3]].iso === "RU") {
      assert.ok(!(a < -74000 && b > -74000));
      if (y > 66000 && y < 67000 && a < 126000 && b > 126000) siberia = true;
    }
  }
  assert.ok(siberia);
});
test("Korean, Japanese, Brazilian Portuguese and other regional scripts", () => {
  assert.equal(items.ko_like.text, "좋아해");
  assert.ok(langs.every((w) => !w.text.includes("?")));
  for (const compact of [false, true]) {
    const layout = plan(map, items, compact);
    const korean = layout.labels
      .filter((_, i) => map.regions[layout.countries[i]].iso === "KR")
      .map((k) => items[k].text);
    const name = korean.indexOf("성주야");
    assert.deepEqual(korean.slice(name - 1, name + 2), [
      "좋아해",
      "성주야",
      "좋아해",
    ]);
    assert.equal(
      layout.labels.filter((key) => items[key].text === "성주야").length,
      1,
    );
    assert.equal(
      layout.labels.filter((key) => items[key].text === "사랑해").length,
      1,
    );
    const points = layout.labels.map((key, i) => ({
      key,
      iso: map.regions[layout.countries[i]].iso,
      lon: (layout.data[i * 6] * 180) / Math.PI,
      lat: (layout.data[i * 6 + 1] * 180) / Math.PI,
    }));
    const at = (lon, lat) =>
      points
        .filter(
          (p) => Math.abs(p.lon - lon) < 0.02 && Math.abs(p.lat - lat) < 0.02,
        )
        .map((p) => [p.iso, p.key]);
    assert.deepEqual(at(130.87, 37.5), [["KR", "ko_like"]]);
    assert.deepEqual(at(131.87, 37.24), [["KR", "ko"]]);
    assert.deepEqual(at(129.4, 34.555), [["JP", "ja"]]);
    assert.deepEqual(at(129.27, 34.265), [["JP", "ja"]]);
    assert.ok(
      points.filter((p) => p.iso === "KP").every((p) => p.key === "ko_like"),
    );
    assert.equal(layout.labels.length, compact ? 35692 : 43330);
    for (const [iso, key] of Object.entries({
      KR: "ko_like",
      JP: "ja",
      CN: "zh",
      US: "en",
      CA: "fr",
      BR: "pt",
      IN: "hi",
      EG: "ar",
      ES: "es",
      RU: "ru",
    })) {
      assert.ok(
        layout.labels.some(
          (label, i) =>
            map.regions[layout.countries[i]].iso === iso && label === key,
        ),
        iso,
      );
    }
  }
});
test("New York, Seoul, spin, reset and replay", () => {
  const o = new Orbit();
  o.tick(3.5);
  assert.ok(Math.abs(o.lon + 74.006) > 90);
  o.tick(4.5);
  assert.equal(o.lon, -74.006);
  o.tick(1.15);
  assert.equal(o.lon, -74.006);
  o.tick(0.425);
  assert.ok(o.lon < -150 && o.lon > -158);
  o.tick(0.425);
  assert.ok(Math.abs(o.lon + 360 - 126.978) < 0.001);
  o.tick(2);
  const start = o.lon;
  o.tick(1);
  assert.ok(o.lon < start);
  o.focus("ny", 1);
  o.tick(3);
  assert.ok(Math.abs(o.lon + 74.006) < 0.001);
  o.replay();
  assert.equal(o.time, 0);
});
