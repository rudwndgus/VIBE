import { vec, random, geometry, cos, sin, PI } from "../core/math.js";

// Forks inherit their parent's path length. Normalize after discovering the longest path.
export function grow() {
  const roll = random(84373),
    bloom = random(311);
  const vertices = [],
    normals = [],
    path = [],
    triangles = [],
    edges = [],
    edgePath = [],
    flowers = [],
    traits = [],
    perches = [];
  let longest = 0;
  function limb(start, heading, length, width, level, travel) {
    const count = level < 2 ? 10 : level < 5 ? 5 : 2;
    const sides = level < 2 ? 12 : level < 4 ? 7 : level < 6 ? 4 : 0;
    let p = start.clone(),
      v = heading.clone(),
      right = vec(0, 0, 1).cross(v).normalize();
    const turn = roll() * 6.28;
    for (let j = 0; j <= count; j++) {
      const f = j / count;
      if (j) {
        edges.push(...p.toArray());
        edgePath.push(travel);
        const jitter = level < 2 ? 0.1 : 0.23;
        v.addScaledVector(
          vec(roll() - 0.5, roll() - 0.5, roll() - 0.5),
          jitter,
        );
        if (!level) v.x += 0.17 * cos(j * 0.72);
        else if (level < 5) v.y += 0.05;
        else v.y -= 0.058;
        v.normalize();
        p.addScaledVector(v, length / count);
        travel += length / count;
        edges.push(...p.toArray());
        edgePath.push(travel);
      }
      if (!sides) continue;
      right.addScaledVector(v, -v.dot(right)).normalize();
      const side = vec().crossVectors(v, right);
      const offset = path.length;
      for (let i = 0; i < sides; i++) {
        const a = (2 * PI * i) / sides;
        const normal = right
          .clone()
          .multiplyScalar(cos(a))
          .addScaledVector(side, sin(a));
        const radius =
          width *
          (1 - 0.38 * f) *
          (level === 0 ? 1 + 0.58 * Math.exp(-f * 8) : 1);
        vertices.push(
          ...normal.clone().multiplyScalar(radius).add(p).toArray(),
        );
        normals.push(...normal.toArray());
        path.push(travel);
        if (j) {
          const n = offset + i,
            m = offset + ((i + 1) % sides);
          triangles.push(n - sides, m - sides, n, m - sides, m, n);
        }
      }
    }
    longest = Math.max(longest, travel);
    if (level === 4 && v.y < 0.58 && p.y > 2.2) perches.push(p.clone());
    if (level >= 8) {
      for (let i = 0; i < 11; i++) {
        flowers.push(
          p.x + 0.42 * (bloom() - 0.5),
          p.y + 0.34 * (bloom() - 0.43),
          p.z + 0.42 * (bloom() - 0.5),
        );
        traits.push(travel, bloom(), bloom());
      }
      return;
    }
    const children = level < 4 ? 3 : roll() < 0.49 ? 3 : 2;
    for (let n = 0; n < children; n++) {
      const phi =
        level === 0
          ? n * 2.094 + 0.2
          : turn + (2 * PI * (n + 0.3 * roll())) / children;
      const tilt = level === 0 ? [0.92, 0.35, 1.03][n] : 0.39 + 0.55 * roll();
      const direction = v
        .clone()
        .multiplyScalar(cos(tilt))
        .addScaledVector(right, sin(tilt) * cos(phi))
        .addScaledVector(vec().crossVectors(v, right), sin(phi) * sin(tilt));
      if (level < 4) direction.y = Math.max(direction.y, 0.14);
      limb(
        p,
        direction.normalize(),
        length * (0.704 + 0.115 * roll()),
        width * (0.55 + 0.122 * roll()),
        level + 1,
        travel,
      );
    }
  }
  limb(vec(0, -0.045, 0), vec(0.08, 1, 0.07).normalize(), 1.76, 0.305, 0, 0);
  for (const list of [path, edgePath, traits]) {
    for (let i = 0; i < list.length; i += list === traits ? 3 : 1)
      list[i] /= longest;
  }
  return {
    bark: geometry(
      { position: [vertices, 3], normal: [normals, 3], progress: [path, 1] },
      triangles,
    ),
    twigs: geometry({ position: [edges, 3], progress: [edgePath, 1] }),
    buds: geometry({ position: [flowers, 3], trait: [traits, 3] }),
    perches,
  };
}
