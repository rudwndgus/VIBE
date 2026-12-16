import * as T from "three";
import { sin, cos, lerp, clamp } from "../core/math.js";

export const defaults = {
  weather: "clear",
  time: "sunset",
  strength: 72,
  wind: 22,
  direction: 15,
  birds: true,
  butterflies: true,
  flies: true,
};
// Upper sky, horizon, sunlight, solar elevation, ambient light, nocturnal activity
const sky = {
  dawn: [0x394783, 0xffb7a4, 0xffcfbb, 0.095, 0.48, 0.45],
  morning: [0x628fcb, 0xffebcd, 0xffdfad, 0.29, 0.88, 0],
  day: [0x307ec3, 0xbfe5ff, 0xfff3d5, 0.65, 1, 0],
  sunset: [0x38265e, 0xff9a78, 0xffb473, 0.145, 0.58, 0.25],
  night: [0x040824, 0x31466d, 0xc1dbff, 0.23, 0.12, 1],
};
export function climate(u, s) {
  const tint = new T.Color(),
    grey = new T.Color(),
    dir = new T.Vector3();
  const vars = { clear: 0, rain: 0, snow: 0, fog: 0, storm: 0, wind: 0 };
  let next = 1,
    age = 10,
    angle = 0,
    speed = 0;
  return function update(dt, t, initial = false) {
    const k = initial ? 1 : 1 - Math.exp(-dt * 1.95);
    for (const key in vars) {
      const target = key === s.weather ? s.strength / 100 : 0;
      vars[key] = lerp(vars[key], target, k);
      if (vars[key] < 0.001) vars[key] = 0;
    }
    const rain = vars.rain + vars.storm;
    const storm = vars.storm;
    u.rainfall.value = rain;
    u.snowing.value = vars.snow;
    u.haze.value = vars.fog + 0.26 * rain + 0.38 * vars.snow;
    u.wet.value = clamp(
      u.wet.value + dt * (rain * 0.36 - (1 - rain) * 0.085),
      0,
      1,
    );
    u.cover.value = clamp(
      u.cover.value +
        dt * (vars.snow * 0.09 - (vars.snow > 0 ? 0 : 0.019 + 0.11 * rain)),
      0,
      1,
    );
    u.warmth.value = vars.clear;
    const delta = (s.direction * Math.PI) / 180 - angle;
    angle += k * Math.atan2(sin(delta), cos(delta));
    speed = lerp(speed, s.wind / 100, k);
    const breeze =
      0.74 +
      0.17 * sin(t * 1.71) +
      0.12 * sin(t * 3.83) +
      0.15 * sin(t * 0.79 + sin(t * 1.35));
    const force =
      clamp(speed + vars.wind * 0.95 + storm * 1.15, 0, 1.55) * breeze;
    u.gust.value = force;
    const a = angle + 0.22 * sin(0.83 * t) + 0.12 * sin(2.04 * t);
    u.wind.value.set(cos(a) * force, sin(a) * force);
    age += dt;
    if (storm > 0.1) {
      next -= dt;
      if (next <= 0) {
        age = 0;
        next = 3.5 + Math.random() * 5;
      }
    } else next = 1;
    u.flash.value =
      storm *
      (Math.exp(-14 * age) + 0.54 * Math.exp(-20 * Math.abs(age - 0.22)));
    const [top, bottom, sun, h, light, night] = sky[s.time];
    const cloud =
      0.55 * vars.rain + 0.86 * storm + 0.55 * vars.snow + 0.56 * vars.fog;
    const l = light * (1 - cloud * 0.59);
    u.daylight.value = lerp(u.daylight.value, l, k);
    u.night.value = lerp(u.night.value, night, k);
    grey
      .setRGB(0.12 + 0.5 * l, 0.17 + 0.54 * l, 0.25 + 0.61 * l)
      .multiplyScalar(1 - 0.68 * storm);
    u.horizon.value.lerp(tint.setHex(bottom).lerp(grey, cloud), k);
    u.zenith.value.lerp(
      tint.setHex(top).lerp(grey.multiplyScalar(0.34), cloud),
      k,
    );
    u.sunColor.value.lerp(
      tint.setHex(sun).lerp(grey.setHex(0xbfd8ff), cloud),
      k,
    );
    const portrait = clamp(
      2 * (1 - (globalThis.innerWidth || 1) / (globalThis.innerHeight || 1)),
      0,
      1,
    );
    u.sunDir.value
      .lerp(
        dir
          .set(0.655 - 0.215 * portrait, h + 0.115 * portrait, -0.756)
          .normalize(),
        k,
      )
      .normalize();
    u.shadowLength.value = 1.2 / (0.18 + u.sunDir.value.y);
  };
}
