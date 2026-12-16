import test from "node:test";
import assert from "node:assert/strict";
import { grow } from "../src/tree/grow.js";
import { climate, defaults } from "../src/environment/climate.js";
import { uniforms } from "../src/shaders/common.js";

test("path lengths, canopy and perches", () => {
  const { bark, twigs, buds, perches } = grow();
  assert.ok(buds.attributes.position.count > 30000);
  assert.ok(perches.length >= 7);
  for (const g of [bark, twigs]) {
    assert.ok(g.attributes.progress.array.every((x) => x >= 0 && x <= 1));
    assert.ok(g.attributes.position.array.every(Number.isFinite));
  }
  assert.equal(Math.max(...twigs.attributes.progress.array), 1);
});
test("snow accumulates, melts and rain leaves the ground wet", () => {
  const s = { ...defaults, weather: "snow", time: "night" },
    u = uniforms(),
    step = climate(u, s);
  step(0, 0, true);
  step(9, 9);
  const depth = u.cover.value;
  assert.ok(depth > 0.5);
  s.weather = "rain";
  step(0.01, 9.01);
  assert.ok(u.snowing.value > 0.6 && u.rainfall.value < 0.1);
  step(6, 15);
  assert.ok(u.cover.value < depth && u.wet.value > 0.8);
  assert.equal(u.night.value, 1);
  s.weather = "clear";
  step(15, 30);
  assert.equal(u.cover.value, 0);
  assert.equal(u.wet.value, 0);
});
test("wind heading and lightning", () => {
  const s = { ...defaults, weather: "storm", direction: 90 },
    u = uniforms(),
    step = climate(u, s);
  step(0, 0, true);
  step(1.01, 1.01);
  assert.ok(u.wind.value.y > 0 && u.flash.value > 0.5);
  step(1, 2);
  assert.ok(u.flash.value < 0.01);
});
