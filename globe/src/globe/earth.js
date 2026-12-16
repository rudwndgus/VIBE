import * as T from "three";
import { vertexShader, fragmentShader } from "../shaders/text.js";
export function earth(texture, layout, u) {
  const base = new T.PlaneGeometry(1, 1),
    geo = new T.InstancedBufferGeometry();
  geo.index = base.index;
  geo.attributes = { ...base.attributes };
  const values = new T.InstancedInterleavedBuffer(layout.data, 6);
  geo.setAttribute(
    "locationSize",
    new T.InterleavedBufferAttribute(values, 4, 0),
  );
  geo.setAttribute("seed", new T.InterleavedBufferAttribute(values, 2, 4));
  geo.setAttribute("tile", new T.InstancedBufferAttribute(layout.tiles, 4));
  geo.instanceCount = layout.labels.length;
  const material = new T.ShaderMaterial({
    uniforms: { ...u, glyphs: { value: texture } },
    vertexShader,
    fragmentShader,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    depthTest: false,
    blending: T.AdditiveBlending,
  });
  material.forceSinglePass = true;
  const mesh = new T.Mesh(geo, material);
  mesh.frustumCulled = false;
  return mesh;
}
