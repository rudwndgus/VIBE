import test from "node:test";
import assert from "node:assert/strict";
import { flock } from "../src/shape.js";
import { phrases } from "../src/phrases.js";
test("multilingual text", () => {
  assert.ok(phrases.includes("사랑해") && phrases.includes("I love you"));
  assert.ok(new Set(phrases).size >= 100);
});
test("bird instances share one wire mesh", () => {
  const birds = flock(4000);
  assert.equal(birds.instanceCount, 4000);
  assert.equal(birds.attributes.position.count, 24);
  birds.dispose();
});
