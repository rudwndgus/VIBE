import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { particles, flock } from "./shape.js";
import {
  birdVertex,
  birdFragment,
  pointVertex,
  pointFragment,
} from "./shaders.js";
import "./style.css";

const status = document.querySelector("#status");
function start() {
  const canvas = document.querySelector("canvas"),
    ui = document.querySelector("#ui");
  const renderer = new T.WebGLRenderer({ canvas, antialias: false });
  renderer.setClearColor(0x050409);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.08, 55);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enablePan = false;
  orbit.enableDamping = true;
  orbit.minDistance = 1.7;
  orbit.maxDistance = 26;
  orbit.target.set(0, -0.15, 0);
  const compact =
    matchMedia("(pointer:coarse)").matches || navigator.hardwareConcurrency < 5;
  const count = compact ? 180000 : 460000,
    birds = compact ? 1800 : 4000;
  const u = { t: { value: 0 }, turn: { value: 0 }, pixelScale: { value: 1 } };
  function shader(vertexShader, fragmentShader) {
    return new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: u,
      blending: T.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });
  }
  const flight = new T.LineSegments(
    flock(birds),
    shader(birdVertex, birdFragment),
  );
  const heart = new T.Points(
    particles(count, birds),
    shader(pointVertex, pointFragment),
  );
  flight.frustumCulled = heart.frustumCulled = false;
  scene.add(flight, heart);
  const events = new AbortController();
  const on = (target, name, fn) =>
    target.addEventListener(name, fn, { signal: events.signal });
  let dirty = true;
  const change = () => {
    dirty = true;
  };
  orbit.addEventListener("change", change);
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(2200000 / (w * h)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.position.set(0, -0.15, 4.55 * Math.max(1, 0.91 / camera.aspect));
    u.pixelScale.value = 5.15 * Math.max(0.76, Math.min(2, (ratio * h) / 770));
    dirty = true;
  }
  on(window, "resize", resize);
  resize();
  const play = document.querySelector("#play"),
    seek = document.querySelector("input");
  const query = new URLSearchParams(location.search);
  let t = T.MathUtils.clamp(Number(query.get("t")) || 0, 0, 24),
    paused = false,
    raf,
    last = performance.now();
  function pause(value) {
    paused = value;
    play.title = value ? "재생" : "일시정지";
    play.setAttribute("aria-label", play.title);
    play
      .querySelector("path")
      .setAttribute("d", value ? "M7 4v16l13-8Z" : "M9 5v14M15 5v14");
  }
  function restart() {
    t = 0;
    seek.value = 0;
    orbit.reset();
    resize();
    pause(false);
  }
  function hide() {
    ui.hidden = !ui.hidden;
  }
  on(play, "click", () => pause(!paused));
  on(seek, "input", () => {
    t = seek.valueAsNumber;
    dirty = true;
  });
  on(document.querySelector("#replay"), "click", restart);
  on(document.querySelector("#hide"), "click", hide);
  let x, y;
  on(canvas, "pointerdown", (e) => {
    x = e.clientX;
    y = e.clientY;
  });
  on(canvas, "pointerup", (e) => {
    if (ui.hidden && Math.hypot(x - e.clientX, y - e.clientY) < 6) hide();
  });
  on(window, "keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    if (e.code === "KeyR") restart();
    if (e.code === "KeyH") hide();
    if (e.code === "Escape") ui.hidden = false;
    if (e.code === "Space" && e.target.tagName !== "BUTTON") {
      e.preventDefault();
      pause(!paused);
    }
  });
  function frame(now) {
    const dt = Math.max(0, Math.min(0.18, (now - last) / 1000));
    last = now;
    if (!paused) t = (t + dt) % 24;
    orbit.update();
    if (!paused || dirty) {
      u.t.value = t;
      u.turn.value =
        6.283 * T.MathUtils.smoothstep(t, 10.7, 17.25) +
        0.115 * Math.sin(t * 1.25);
      flight.visible = t < 6.36;
      heart.visible = t > 3.08 && t < 23.6;
      renderer.render(scene, camera);
      seek.value = t;
      dirty = false;
    }
    raf = requestAnimationFrame(frame);
  }
  frame(last);
  status.hidden = true;
  on(window, "pagehide", (e) => {
    if (e.persisted) return;
    cancelAnimationFrame(raf);
    events.abort();
    orbit.removeEventListener("change", change);
    orbit.dispose();
    for (const mesh of [flight, heart]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    renderer.dispose();
  });
}
try {
  start();
} catch (error) {
  status.textContent = "WebGL 2를 지원하는 브라우저에서 열어 주세요.";
  console.error(error);
}
