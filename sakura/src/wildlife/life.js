import * as T from "three";
import { geometry, random, sin, cos, ease, vec, lerp } from "../core/math.js";
import { material, soft } from "../shaders/common.js";

// Local +Z is forward. Signed wing weights fold the feathers at the shoulders.
function flock(scene, u, count, insect) {
  const pos = [],
    weights = [],
    tones = [];
  function triangle(a, b, c, tone, wing = 0) {
    pos.push(...a, ...b, ...c);
    weights.push(wing, wing, wing);
    tones.push(tone, tone, tone);
  }
  for (const d of [-1, 1]) {
    const chest = [0.18 * d, 0, 0.23],
      head = [0, 0.21, 0.52],
      tail = [0, 0.04, -0.55],
      belly = [0, -0.18, 0.095];
    triangle(chest, head, tail, 0.16);
    triangle(chest, belly, head, 0.78);
    triangle(chest, tail, belly, 0.52);
    triangle(chest, [0, 0.09, 0.79], head, 0.9);
    triangle(tail, [0.23 * d, 0.065, -0.92], chest, 0.05);
    if (insect) {
      for (let j = 0; j < 2; j++) {
        const lobe = (a) => [
          d * ((j ? 0.46 : 0.63) + cos(a) * (j ? 0.32 : 0.49)),
          0.015,
          (j ? -0.32 : 0.31) + sin(a) * 0.46,
        ];
        for (let k = 0; k < 12; k++)
          triangle(
            [0, 0, 0],
            lobe(k * 0.524),
            lobe((k + 1) * 0.524),
            k % 3 ? 0.96 : 0.62,
            d,
          );
      }
    } else {
      const wrist = [0.83 * d, 0.085, 0.14],
        tip = [1.48 * d, 0.0, -0.27],
        base = [0.08 * d, 0, -0.34],
        edge = [0.85 * d, 0, -0.32];
      triangle(chest, wrist, base, 0.32, d);
      triangle(base, wrist, edge, 0.18, d);
      triangle(edge, wrist, tip, 0.065, d);
    }
  }
  const g = geometry({
    position: [pos, 3],
    weight: [weights, 1],
    tone: [tones, 1],
  });
  const beats = new T.InstancedBufferAttribute(
    new Float32Array(count),
    1,
  ).setUsage(T.DynamicDrawUsage);
  g.setAttribute("beat", beats);
  g.setAttribute(
    "resting",
    new T.InstancedBufferAttribute(new Float32Array(count), 1),
  );
  const m = material(
    u,
    `
 attribute float weight,tone,beat,resting;
 varying float shade;
 void main(){
 vec3 p=position;
 if(weight!=0.){
 p.y+=sin(beat)*abs(p.x);
 p.x*=cos(beat);
 }
 shade=tone;
 vec3 world=(instanceMatrix*vec4(p,1.)).xyz;world=mix(world,bend(world),resting);gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
 }`,
    `
 varying float shade;
 void main(){
 #ifdef INSECT
 vec3 c=mix(vec3(.075,.013,.01),vec3(1.5,.69,.11),shade);
 #else
 vec3 c=mix(vec3(.009,.016,.036),vec3(.77,.63,.48),shade*shade);
 #endif
 gl_FragColor=vec4(c*(daylight+.41+flash),1.);
 }`,
    { side: T.DoubleSide, defines: insect ? { INSECT: 1 } : {} },
  );
  const mesh = new T.InstancedMesh(g, m, count);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  return mesh;
}

export function wildlife(scene, u, tree, s) {
  const rnd = random(882),
    obj = new T.Object3D(),
    dest = vec(),
    delta = vec(),
    lead = vec();
  const birds = flock(scene, u, 7, false),
    bugs = flock(scene, u, 9, true);
  const states = Array.from({ length: 7 }, (_, i) => ({
    p: vec(4 + i * 0.46, 5 + i * 0.25, -i * 0.44),
    v: vec(0, 0, 1),
    anchor: tree.perches[(3 + i * 5) % tree.perches.length],
  }));
  const blooms = [];
  for (let i = 0; i < 81; i++) {
    const b = vec().fromBufferAttribute(
      tree.buds,
      Math.floor(rnd() * tree.buds.count),
    );
    blooms.push(b);
  }
  const specks = Array.from({ length: 64 }, () => [
    rnd() * 10 - 5,
    rnd() * 3 + 0.3,
    rnd() * 8 - 4,
  ]).flat();
  const flies = new T.Points(
    geometry({ position: [specks, 3] }),
    material(
      u,
      `
 varying float light;
 void main(){
 vec3 p=position;
 float a=p.x*17.+clockT;
 p+=vec3(cos(a*.55),sin(a*.81)*.35,cos(a*.38));
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(.29*pixels/-mv.z,3.,38.);
 light=night*(.52+.46*sin(a*2.2))*(1.-rainfall)*(1.-snowing);
 }`,
      `
 varying float light;
 void main(){
 float r=length(gl_PointCoord-.5);
 gl_FragColor=vec4(vec3(2.1,2.5,.43),light*(exp(-11.*r)+.89*exp(-230.*r*r)));
 }`,
      { ...soft, blending: T.AdditiveBlending },
    ),
  );
  flies.renderOrder = 6;
  scene.add(flies);
  function animateBirds(t, dt, activity) {
    const a = t * 0.38;
    lead.set(5.4 * cos(a), 5.2 + sin(0.71 * t), 4.7 * sin(a));
    for (let i = 0; i < birds.count; i++) {
      const { p, v, anchor } = states[i];
      // Cohesion around a moving leader, velocity matching and near-field separation.
      dest.copy(lead);
      dest.y += sin(i * 7.1) * 0.63;
      dest.x += i * 0.39 - 1;
      dest.z -= i * 0.39;
      delta.subVectors(dest, p).multiplyScalar(0.84);
      for (let j = 0; j < birds.count; j++) {
        if (i === j) continue;
        const other = states[j];
        delta.addScaledVector(other.v, 0.047);
        const distance = p.distanceToSquared(other.p);
        if (distance < 0.45)
          delta.addScaledVector(
            dest.subVectors(p, other.p),
            0.66 / (distance + 0.015),
          );
      }
      v.lerp(delta.clampLength(0, 3.5), 1 - Math.exp(-dt * 3));
      p.addScaledVector(v, dt);
      const cycle = (t + 4 * i) % 23;
      const rest = i < 3 ? ease(5, 9, cycle) * (1 - ease(13, 17, cycle)) : 0;
      birds.geometry.attributes.resting.setX(i, rest);
      obj.position.copy(p).lerp(anchor, rest);
      obj.position.y += 0.12 * rest;
      obj.rotation.set(
        0.08 * sin(i + t),
        Math.atan2(v.x, v.z),
        0.19 * cos(a + i) * (1 - rest),
      );
      obj.scale.setScalar(0.138 * activity);
      obj.updateMatrix();
      birds.setMatrixAt(i, obj.matrix);
      birds.geometry.attributes.beat.setX(
        i,
        lerp(
          0.72 * sin(19 * t + i) * (0.64 + 0.36 * cos(2 * t + i)),
          1.39,
          rest,
        ),
      );
    }
    birds.geometry.attributes.resting.needsUpdate =
      birds.instanceMatrix.needsUpdate =
      birds.geometry.attributes.beat.needsUpdate =
        true;
  }
  function animateBugs(t, activity) {
    for (let i = 0; i < bugs.count; i++) {
      const phase = t * 0.255 + i * 8.33,
        index = Math.floor(phase) % blooms.length;
      const f = ease(0.21, 0.92, phase % 1),
        arc = sin(f * Math.PI);
      bugs.geometry.attributes.resting.setX(i, 1 - arc);
      obj.position
        .copy(blooms[index])
        .lerp(blooms[(index + 1) % blooms.length], f);
      obj.position.y += 0.15 + arc * 0.73 + 0.08 * sin(7 * t + i);
      obj.position.x += arc * 0.54 * sin(3 * t + i);
      obj.position.z += 0.21 + 0.52 * arc * cos(t * 3.1 + i);
      obj.rotation.set(0.11, phase * 3 + sin(2.3 * t + i), 0.28 * cos(phase));
      obj.scale.set(0.091, 0.091, 0.091);
      obj.scale.multiplyScalar(activity);
      obj.updateMatrix();
      bugs.setMatrixAt(i, obj.matrix);
      bugs.geometry.attributes.beat.setX(i, 0.64 + 0.72 * sin(t * 26 + i));
    }
    bugs.geometry.attributes.resting.needsUpdate =
      bugs.instanceMatrix.needsUpdate =
      bugs.geometry.attributes.beat.needsUpdate =
        true;
  }
  return (t, dt) => {
    const activity =
      (1 - u.night.value) *
      (1 - ease(0.12, 0.87, u.rainfall.value + u.snowing.value));
    birds.visible = s.birds && activity > 0.015 && u.timber.value > 0.5;
    if (birds.visible)
      animateBirds(
        t,
        dt,
        ease(0.01, 0.55, activity) * ease(0.5, 0.99, u.timber.value),
      );
    bugs.visible = s.butterflies && activity > 0.05 && u.flower.value > 0.5;
    if (bugs.visible)
      animateBugs(t, ease(0.05, 0.62, activity) * ease(0.5, 1, u.flower.value));
    flies.visible =
      s.flies &&
      u.night.value > 0.02 &&
      u.timber.value > 0.6 &&
      u.rainfall.value + u.snowing.value < 0.92;
  };
}
