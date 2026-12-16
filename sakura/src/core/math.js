import * as T from "three";
export const { sin, cos, PI } = Math;
export const { lerp, clamp } = T.MathUtils;
export const ease = (a, b, v) => T.MathUtils.smoothstep(v, a, b);
export const vec = (...xyz) => new T.Vector3(...xyz);
export function random(seed) {
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
}
export function geometry(attributes, indices) {
  const g = new T.BufferGeometry();
  for (const [key, [data, size]] of Object.entries(attributes))
    g.setAttribute(key, new T.Float32BufferAttribute(data, size));
  if (indices) g.setIndex(indices);
  return g;
}
export function disposeScene(root) {
  const resources = new Set();
  root.traverse((o) => {
    if (o.isInstancedMesh) resources.add(o);
    if (o.geometry) resources.add(o.geometry);
    if (o.material) {
      resources.add(o.material);
      if (o.material.map) resources.add(o.material.map);
    }
  });
  resources.forEach((r) => r.dispose());
}
