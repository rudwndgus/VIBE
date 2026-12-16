const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (x) => {
  x = clamp(x, 0, 1);
  return x * x * x * (x * (6 * x - 15) + 10);
};
const mix = (a, b, x) => a + (b - a) * x;
const DEPART = 9.15,
  CROSSING = 0.85,
  LINGER = 1.35;
const delta = (end, start) => ((((end - start) % 360) + 540) % 360) - 180;
export const cities = {
  ny: ["뉴욕", -74.006, 40.7128],
  kr: ["서울", 126.978, 37.5665],
  jp: ["도쿄", 139.69, 35.68],
  fr: ["파리", 2.35, 48.86],
  br: ["상파울루", -46.63, -23.55],
  in: ["델리", 77.21, 28.61],
  eg: ["카이로", 31.24, 30.04],
  au: ["시드니", 151.21, -33.87],
  ke: ["나이로비", 36.82, -1.29],
};
export class Orbit {
  constructor() {
    this.auto = true;
    this.rate = 2.45;
    this.replay();
  }
  replay() {
    this.time = 0;
    this.lon = cities.ny[1];
    this.lat = cities.ny[2];
    this.zoom = this.goal = 0.74;
    this.hold = 0;
    this.velocityX = this.velocityY = 0;
    this.journey = null;
    this.intro = true;
    this.dragging = false;
  }
  focus(key, zoom) {
    this.interrupt();
    const [, lon, lat] = cities[key];
    this.journey = {
      lon: this.lon,
      lat: this.lat,
      zoom: this.zoom,
      dx: delta(lon, this.lon),
      toLat: lat,
      toZoom: zoom,
      t: 0,
      duration: CROSSING,
    };
  }
  interrupt() {
    this.intro = false;
    this.journey = null;
    this.hold = 1.9;
    this.velocityX = this.velocityY = 0;
  }
  zoomBy(ratio) {
    this.interrupt();
    this.goal = clamp(this.goal * ratio, 0.63, 59);
  }
  tick(dt) {
    this.time += dt;
    if (this.intro) {
      if (this.time < 7.5) {
        const phase = this.time / 7.5;
        const sweep = phase - Math.sin(2 * Math.PI * phase) / (2 * Math.PI);
        this.lon = cities.ny[1] - 360 * sweep;
        this.lat = cities.ny[2] - 26 * Math.sin(Math.PI * phase) ** 2;
        this.zoom = this.goal = 0.74 + 0.26 * ease(phase);
        return;
      }
      this.zoom = this.goal = 1;
      const s = ease((this.time - DEPART) / CROSSING);
      this.lon = cities.ny[1] + delta(cities.kr[1], cities.ny[1]) * s;
      this.lat = mix(cities.ny[2], cities.kr[2], s) + Math.sin(Math.PI * s) * 9;
      if (this.time >= DEPART + CROSSING + LINGER) this.intro = false;
      return;
    }
    if (this.journey) {
      const j = this.journey;
      j.t += dt;
      const s = ease(j.t / j.duration);
      this.lon = j.lon + j.dx * s;
      this.lat = mix(j.lat, j.toLat, s);
      const z = Math.exp(mix(Math.log(j.zoom), Math.log(j.toZoom), s));
      this.goal = this.zoom =
        1 + (z - 1) * Math.exp(-Math.abs(j.dx) * 0.054 * Math.sin(Math.PI * s));
      if (s === 1) {
        this.goal = this.zoom = j.toZoom;
        this.journey = null;
        this.hold = 2.1;
      }
      return;
    }
    this.zoom = Math.exp(
      mix(Math.log(this.zoom), Math.log(this.goal), 1 - Math.exp(-dt * 10)),
    );
    if (Math.abs(this.zoom - this.goal) < 0.00001) this.zoom = this.goal;
    if (this.dragging) return;
    this.hold = Math.max(0, this.hold - dt);
    this.lon += this.velocityX * dt;
    this.lat = clamp(this.lat + this.velocityY * dt, -86, 86);
    this.velocityX *= Math.exp(-dt * 6.8);
    this.velocityY *= Math.exp(-dt * 6.8);
    if (this.auto)
      this.lon -=
        (dt * this.rate * ease(1 - this.hold / 1.9)) /
        Math.max(1, this.zoom) ** 2;
  }
}

export function gestures(canvas, orbit, radius, tap, signal) {
  const pointers = new Map();
  let x, y, distance, last, travel, pinch;
  function position() {
    const it = pointers.values(),
      a = it.next().value,
      b = it.next().value;
    if (!a) return;
    x = b ? (a.x + b.x) / 2 : a.x;
    y = b ? (a.y + b.y) / 2 : a.y;
    distance = b ? Math.hypot(b.x - a.x, b.y - a.y) : 0;
  }
  function on(type, fn) {
    canvas.addEventListener(type, fn, { signal, passive: false });
  }
  on("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
    if (e.pointerType === "touch") orbit.goal = orbit.zoom;
    if (pointers.size === 1) {
      travel = 0;
      pinch = false;
    } else {
      pinch = true;
      orbit.interrupt();
    }
    position();
    last = e.timeStamp;
  });
  on("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    const ox = x,
      oy = y,
      od = distance;
    pointers.set(e.pointerId, e);
    position();
    const dx = x - ox,
      dy = y - oy;
    travel += Math.hypot(dx, dy);
    if (travel < 2 && !pinch) return;
    orbit.interrupt();
    orbit.dragging = true;
    if (pointers.size === 2 && od > 3 && distance > 3) {
      // Follow the pinch directly so no zoom animation spills into a drag.
      orbit.zoom = orbit.goal = clamp((orbit.zoom * distance) / od, 0.63, 59);
    } else if (e.pointerType === "touch") {
      orbit.goal = orbit.zoom;
    }
    const scale = 58 / radius();
    const dlon =
        (-dx * scale) / Math.max(0.24, Math.cos((orbit.lat * Math.PI) / 180)),
      dlat = dy * scale;
    orbit.lon += dlon;
    orbit.lat = clamp(orbit.lat + dlat, -86, 86);
    const dt = Math.max(0.016, (e.timeStamp - last) / 1000);
    if (!pinch) {
      orbit.velocityX = clamp(dlon / dt, -170, 170);
      orbit.velocityY = clamp(dlat / dt, -85, 85);
    }
    last = e.timeStamp;
  });
  function end(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size) {
      if (pointers.size === 1) orbit.goal = orbit.zoom;
      position();
      return;
    }
    orbit.dragging = false;
    if (e.timeStamp - last > 90) orbit.velocityX = orbit.velocityY = 0;
    if (travel < 5 && !pinch && e.type === "pointerup") tap();
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    on(type, end);
  on("wheel", (e) => {
    e.preventDefault();
    if (pointers.size && pointers.values().next().value.pointerType === "touch")
      return;
    orbit.zoomBy(
      Math.exp(
        clamp(
          -e.deltaY * (e.deltaMode ? 16 : 1) * (e.ctrlKey ? 0.009 : 0.0019),
          -0.52,
          0.52,
        ),
      ),
    );
  });
}
