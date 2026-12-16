import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ease, lerp, sin, cos, disposeScene } from "./core/math.js";
import { uniforms } from "./shaders/common.js";
import { tree } from "./tree/tree.js";
import { weather } from "./weather/weather.js";
import { landscape } from "./environment/landscape.js";
import { climate, defaults } from "./environment/climate.js";
import { wildlife } from "./wildlife/life.js";
import { controls } from "./ui/controls.js";

function start() {
  const canvas = document.querySelector("canvas"),
    renderer = new T.WebGLRenderer({ canvas, alpha: false });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.08, 180);
  const u = uniforms(),
    s = { ...defaults },
    events = new AbortController();
  const climateUpdate = climate(u, s);
  climateUpdate(0, 0, true);
  landscape(scene, u);
  const cherry = tree(scene, u),
    rain = weather(scene, u),
    life = wildlife(scene, u, cherry, s);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = true;
  orbit.enablePan = true;
  orbit.screenSpacePanning = true;
  orbit.touches.TWO = T.TOUCH.DOLLY_PAN;
  orbit.minDistance = 3;
  orbit.maxDistance = 42;
  orbit.maxPolarAngle = Math.PI * 0.498;
  const pipeline = new EffectComposer(renderer);
  const glow = new UnrealBloomPass(new T.Vector2(1, 1), 0.44, 0.45, 0.89);
  pipeline.addPass(new RenderPass(scene, camera));
  pipeline.addPass(glow);
  pipeline.addPass(new OutputPass());
  const mobile = matchMedia("(pointer:coarse)").matches;
  let scale = 1,
    quality = mobile ? 0.72 : 1;
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    const ratio =
      scale *
      Math.min(
        devicePixelRatio,
        1.85,
        Math.sqrt((mobile ? 950000 : 2100000) / (w * h)),
      );
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h);
    pipeline.setPixelRatio(ratio);
    pipeline.setSize(w, h);
    u.pixels.value = ratio * h;
  }
  resize();
  window.addEventListener("resize", resize, { signal: events.signal });
  let transition = 0,
    t = 0,
    paused = false,
    manual = false,
    last = performance.now(),
    raf,
    elapsed = 0,
    frames = 0,
    dirty = true;
  const manualStart = () => {
    manual = true;
  };
  orbit.addEventListener("start", manualStart);
  const cameraChanged = () => {
    dirty = true;
  };
  orbit.addEventListener("change", cameraChanged);
  function replay() {
    t = 0;
    manual = false;
    dirty = true;
    orbit.reset();
  }
  controls(
    s,
    {
      toggle: () => (paused = !paused),
      paused: () => paused,
      replay,
      reset() {
        u.cover.value = u.wet.value = 0;
        dirty = true;
      },
    },
    events.signal,
  );
  function draw(dt, weatherDt = dt) {
    t += dt;
    u.clockT.value = t;
    u.growth.value = ease(0.35, 5, t);
    u.timber.value = ease(4.6, 7.8, t);
    u.flower.value = ease(7.6, 11.6, t);
    u.shedding.value = ease(10.4, 11.6, t);
    if (!manual) {
      const arc = 1.87 * ease(0, 16, t) - 0.34;
      const radius =
        Math.max(1, 0.96 / camera.aspect) *
        (lerp(11.9, 14.6, ease(0, 8, t)) - 0.96 * ease(12.6, 16, t));
      orbit.target.set(
        0,
        lerp(1.4, 3.06, ease(0.5, 6, t)) + 0.08 * ease(12, 16, t),
        0,
      );
      camera.position.set(
        cos(arc + 0.37) * radius,
        lerp(1.4, 3.92, ease(0, 12, t)),
        sin(arc + 0.37) * radius,
      );
      camera.lookAt(orbit.target);
    } else orbit.update();
    climateUpdate(weatherDt, t);
    cherry.update(quality);
    rain(quality);
    life(t, dt);
    glow.enabled = scale > 0.76 || t < 7.8;
    renderer.info.reset();
    renderer.info.autoReset = false;
    glow.strength = lerp(0.46, 0.24, u.timber.value);
    pipeline.render(dt);
    dirty = false;
  }
  function frame(now) {
    const raw = Math.max(0, (now - last) / 1000);
    last = now;
    if (!paused) {
      frames++;
      elapsed += raw;
      if (elapsed > 3) {
        const fps = frames / elapsed;
        if (fps < 27 && scale > 0.66) {
          scale = Math.max(0.65, scale * 0.82);
          quality = Math.max(0.42, quality * 0.83);
          resize();
        }
        frames = elapsed = 0;
      }
      draw(Math.min(raw, 0.22));
    } else {
      if (manual) orbit.update();
      if (dirty || transition > 0)
        draw(0, transition > 0 ? Math.min(raw, 0.16) : 0);
    }
    transition = Math.max(0, transition - raw);
    raf = requestAnimationFrame(frame);
  }
  // Editing while paused previews the new lighting without advancing the tree.
  const preview = () => {
    dirty = true;
    if (paused) transition = 3.8;
  };
  document.addEventListener("input", preview, { signal: events.signal });
  document.addEventListener(
    "click",
    (e) => {
      if (e.target.closest("section button,[data-id=reset]")) preview();
    },
    { signal: events.signal },
  );
  window.addEventListener(
    "resize",
    () => {
      dirty = true;
    },
    { signal: events.signal },
  );
  draw(0);
  document.querySelector("#status").hidden = true;
  last = performance.now();
  raf = requestAnimationFrame(frame);
  if (location.search.includes("inspect=1")) {
    window.art = {
      u,
      s,
      renderer,
      scene,
      draw,
      seek(v) {
        t = v;
        draw(0);
      },
      stats() {
        return {
          t,
          scale,
          quality,
          ...renderer.info.memory,
          calls: renderer.info.render.calls,
          cameraY: camera.position.y,
          targetY: orbit.target.y,
          distance: orbit.getDistance(),
          programs: renderer.info.programs.length,
        };
      },
    };
  }
  window.addEventListener(
    "pagehide",
    (e) => {
      if (e.persisted) return;
      cancelAnimationFrame(raf);
      events.abort();
      orbit.removeEventListener("start", manualStart);
      orbit.removeEventListener("change", cameraChanged);
      orbit.dispose();
      disposeScene(scene);
      pipeline.passes.forEach((p) => p.dispose());
      pipeline.dispose();
      renderer.dispose();
      delete window.art;
    },
    { signal: events.signal },
  );
}
try {
  start();
} catch (error) {
  document.querySelector("#status").textContent =
    "WebGL 2를 지원하는 브라우저에서 다시 열어 주세요.";
  console.error(error);
}
