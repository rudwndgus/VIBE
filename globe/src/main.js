import * as T from "three";
import { atlas } from "./typography/atlas.js";
import { plan } from "./globe/layout.js";
import { earth } from "./globe/earth.js";
import { atmosphere } from "./shaders/sky.js";
import { Orbit, gestures } from "./animation/orbit.js";
import { panel } from "./ui/panel.js";

const status = document.querySelector("[role=status]");
async function start() {
  const canvas = document.querySelector("canvas");
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 25);
  camera.position.z = 5;
  const compact =
    matchMedia("(pointer:coarse)").matches || navigator.hardwareConcurrency < 5;
  const [map, { texture, items }] = await Promise.all([
    fetch("./land.json").then((r) => r.json()),
    atlas(),
  ]);
  const layout = plan(map, items, compact);
  const u = {
    zoom: { value: 1 },
    bounds: { value: new T.Vector2() },
    elapsed: { value: 0 },
    glow: { value: 1 },
    radiusPx: { value: 0 },
  };
  const sky = atmosphere(u),
    letters = earth(texture, layout, u);
  scene.add(sky, letters);
  const orbit = new Orbit(),
    events = new AbortController();
  const ui = panel(orbit, u, layout, items, map.regions, events.signal);
  let base,
    ratio,
    quality = 1,
    elapsed = 0,
    frames = 0;
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    base = Math.min(w * 0.444, h * 0.41, Math.max(108, h * 0.5 - 82));
    ratio =
      quality *
      Math.min(
        devicePixelRatio,
        2.5,
        Math.sqrt((compact ? 1500000 : 2900000) / (w * h)),
      );
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h);
  }
  window.addEventListener("resize", resize, { signal: events.signal });
  resize();
  gestures(canvas, orbit, () => base * orbit.zoom, ui.tap, events.signal);
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (e.buttons) ui.manual();
    },
    { signal: events.signal },
  );
  let last = performance.now(),
    raf;
  function draw() {
    const radius = base * orbit.zoom;
    const w = innerWidth / (2 * radius),
      h = innerHeight / (2 * radius);
    camera.left = -w;
    camera.right = w;
    camera.top = h;
    camera.bottom = -h;
    camera.updateProjectionMatrix();
    u.bounds.value.set(w, h);
    u.radiusPx.value = radius * ratio;
    u.zoom.value = orbit.zoom;
    u.elapsed.value = orbit.time;
    letters.rotation.set(
      (orbit.lat * Math.PI) / 180,
      (-orbit.lon * Math.PI) / 180,
      0,
      "XYZ",
    );
    renderer.render(scene, camera);
    ui.update();
  }
  function frame(now) {
    const dt = Math.max(0, (now - last) / 1000);
    last = now;
    if (!document.hidden) {
      orbit.tick(Math.min(dt, 0.3));
      if (orbit.time > 1.5 && quality > 0.71) {
        frames++;
        elapsed += dt;
        if (elapsed >= 3) {
          if (frames / elapsed < 26) {
            quality = Math.max(0.7, quality * 0.84);
            resize();
          }
          frames = elapsed = 0;
        }
      }
      draw();
    }
    raf = requestAnimationFrame(frame);
  }
  draw();
  status.hidden = true;
  const query = new URLSearchParams(location.search);
  const diagnostic = query.has("inspect");
  if (diagnostic)
    orbit.tick(Math.min(12, Math.max(0, Number(query.get("seek")) || 0)));
  if (diagnostic)
    window.inspectGlobe = () => ({
      time: orbit.time,
      lon: orbit.lon,
      lat: orbit.lat,
      zoom: orbit.zoom,
      auto: orbit.auto,
      quality,
      ratio,
      count: layout.labels.length,
      drawCalls: renderer.info.render.calls,
    });
  last = performance.now();
  raf = requestAnimationFrame(frame);
  window.addEventListener(
    "pagehide",
    (e) => {
      if (e.persisted) return;
      cancelAnimationFrame(raf);
      events.abort();
      for (const object of [letters, sky]) {
        object.geometry.dispose();
        object.material.dispose();
      }
      texture.dispose();
      renderer.dispose();
      delete window.inspectGlobe;
    },
    { signal: events.signal },
  );
}
start().catch((error) => {
  console.error(error);
  status.textContent =
    "지구를 불러올 수 없습니다. WebGL 2를 지원하는 브라우저에서 새로고침해 주세요.";
});
