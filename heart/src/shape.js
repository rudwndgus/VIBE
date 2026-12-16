import * as T from "three";
import { phrases } from "./phrases.js";

// Unwrap a rounded heart along its meridians. The cusp and the point
// are produced by the same vertical displacement on opposite hemispheres.
function surface(out, i, u, v, depth) {
  const lon = (u - 0.5) * Math.PI * 2,
    lat = (0.5 - v) * Math.PI;
  const x = Math.sin(lon) * Math.cos(lat);
  out[i] = x * 1.12 * depth;
  out[i + 1] =
    (0.88 * Math.sin(lat) + 0.68 * Math.abs(x) ** 0.58 - 0.295) * depth;
  out[i + 2] = 0.63 * Math.cos(lon) * Math.cos(lat) * depth;
}
function stencil() {
  const sheet = document.createElement("canvas");
  sheet.width = 2400;
  sheet.height = 1152;
  const ctx = sheet.getContext("2d", { willReadFrequently: true });
  ctx.textBaseline = "middle";
  ctx.font = "bold 41px Arial, sans-serif";
  let n = 0;
  for (let y = 29; y < sheet.height; y += 58) {
    let x = 10;
    while (x < sheet.width - 30) {
      const phrase = phrases[n % phrases.length];
      const w = ctx.measureText(phrase).width;
      if (x + w > sheet.width - 8) break;
      ctx.fillStyle = [
        "#fff",
        "#ff284a",
        "#fff",
        "#fff",
        "#40ff88",
        "#ff284a",
        "#fff",
      ][n % 7];
      ctx.fillText(phrase, x, y);
      x += w + 32;
      n++;
    }
  }
  const { data } = ctx.getImageData(0, 0, sheet.width, sheet.height);
  const dots = [];
  for (let y = 0; y < sheet.height; y += 2) {
    for (let x = 0; x < sheet.width; x += 2) {
      const i = 4 * (y * sheet.width + x);
      if (data[i + 3] < 110) continue;
      dots.push(
        x / sheet.width,
        y / sheet.height,
        data[i] < 100 ? 3 : data[i + 1] < 100 ? 2 : 1,
      );
    }
  }
  return dots;
}
export function particles(count, birds) {
  const marks = stencil();
  const targets = new Float32Array(count * 3),
    traits = new Float32Array(count * 4);
  const letters = Math.min(Math.floor(count * 0.69), marks.length / 3);
  for (let i = 0; i < count; i++) {
    const j = Math.floor((i * marks.length) / (3 * letters)) * 3;
    let type = 0;
    if (i < letters) {
      surface(targets, i * 3, marks[j], marks[j + 1], 1.006);
      type = marks[j + 2];
    } else {
      const r = Math.random();
      const shell =
        r < 0.82
          ? 1 + (Math.random() - 0.5) * 0.024
          : r < 0.96
            ? 0.56 + Math.random() * 0.44
            : 1 + Math.random() ** 3 * 0.72;
      surface(
        targets,
        i * 3,
        Math.random(),
        Math.acos(2 * Math.random() - 1) / Math.PI,
        shell,
      );
    }
    traits[4 * i] = i % birds;
    traits[4 * i + 1] = Math.random();
    traits[4 * i + 2] = Math.random();
    traits[4 * i + 3] = type;
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(targets, 3));
  g.setAttribute("trait", new T.BufferAttribute(traits, 4));
  return g;
}

export function flock(count) {
  const g = new T.InstancedBufferGeometry();
  const points = [];
  for (const d of [-1, 1]) {
    const head = [0, 0, 0.52],
      tail = [0, 0, -0.72],
      body = [d * 0.22, 0, 0],
      tip = [d * 1.33, 0.08, -0.23],
      joint = [d * 0.67, 0.19, 0.12];
    points.push(
      ...head,
      ...body,
      ...body,
      ...tail,
      ...body,
      ...joint,
      ...joint,
      ...tip,
      ...tip,
      ...tail,
      ...tail,
      ...joint,
    );
  }
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.instanceCount = count;
  return g;
}
