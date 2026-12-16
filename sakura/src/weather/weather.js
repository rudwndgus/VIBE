import * as T from "three";
import { random, geometry } from "../core/math.js";
import { material, soft } from "../shaders/common.js";

// A drop and its ripple use identical instance data and phase.
const drop = `
 attribute vec4 sampleData;
 varying vec2 coord;
 varying float opacity;
 void main(){
 coord=uv*2.-1.;
 float size=sampleData.w;
 float age=fract(clockT*(.85+.76*size)+sampleData.z);
 vec3 p=vec3(sampleData.x,0.,sampleData.y);
 #ifdef RING
 p.xz+=coord*(.025+age*.28);
 p.y=.014;
 opacity=(1.-age)*.49*rainfall;
 #else
 p.y=(1.-age)*11.+coord.y*(.064+.19*size);
 p.xz-=wind*p.y*.32;

 p+=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*coord.x*(.008+.009*size);
 opacity=rainfall*(.28+.42*size)*(.56-.38*coord.y);
 #endif
 vec4 mv=modelViewMatrix*vec4(p,1.);
 opacity*=smoothstep(1.,5.,-mv.z);
 gl_Position=projectionMatrix*mv;
 }`;
const water = `
 varying vec2 coord;
 varying float opacity;
 void main(){
 #ifdef RING
 float mask=1.-smoothstep(.015,.12,abs(length(coord)-.85));
 #else
 float mask=1.-abs(coord.x);
 #endif
 gl_FragColor=vec4(vec3(.63,.8,1.)+flash,opacity*mask);
 }`;
const flake = `
 varying float alpha;
 void main(){
 float speed=fract(position.y*4.17);
 vec3 p=position;
 p.y=mod(p.y-clockT*(.56+speed*1.36),12.);
 float phase=position.x*3.+clockT*1.25;
 p.xz+=wind*(6.-p.y)+vec2(sin(phase),cos(phase*.72))*.57;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 alpha=snowing*smoothstep(.0,.43,p.y)*smoothstep(.4,3.,-mv.z);
 gl_PointSize=clamp((.028+.082*speed)*pixels/-mv.z,1.,22.);
 gl_Position=projectionMatrix*mv;
 }`;
const puff = `
 varying float alpha;
 void main(){
 vec3 p=position;
 p.y*=.36;
 p.xz+=vec2(sin(clockT*.19+p.z),cos(clockT*.14+p.x))*1.45;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 alpha=haze*smoothstep(1.,5.,-mv.z)*.155;
 gl_PointSize=clamp(pixels*5./-mv.z,1.,360.);
 gl_Position=projectionMatrix*mv;
 }`;
export function weather(scene, u) {
  const rnd = random(79);
  const count = 3900,
    data = new Float32Array(count * 4),
    xyz = [];
  for (let i = 0; i < count; i++) {
    const x = 18 * rnd() - 9,
      z = 18 * rnd() - 9;
    data.set([x, z, rnd(), rnd()], 4 * i);
    xyz.push(x, rnd() * 12, z);
  }
  function attach(o) {
    o.renderOrder = 5;
    o.frustumCulled = false;
    scene.add(o);
    return o;
  }
  function rain(ring) {
    const g = new T.InstancedBufferGeometry();
    const plane = new T.PlaneGeometry();
    g.index = plane.index;
    g.attributes = plane.attributes;
    g.setAttribute("sampleData", new T.InstancedBufferAttribute(data, 4));
    const m = material(u, drop, water, {
      ...soft,
      defines: ring ? { RING: 1 } : {},
      side: T.DoubleSide,
    });
    m.forceSinglePass = true;
    return attach(new T.Mesh(g, m));
  }
  const drops = rain(false),
    rings = rain(true);
  const snow = attach(
    new T.Points(
      geometry({ position: [xyz, 3] }),
      material(
        u,
        flake,
        `
 varying float alpha;
 void main(){
 float d=length(gl_PointCoord-.5);
 gl_FragColor=vec4(vec3(.87,.94,1.),alpha*(1.-smoothstep(.18,.49,d)));
 }`,
        soft,
      ),
    ),
  );
  const fog = attach(
    new T.Points(
      geometry({ position: [xyz.slice(0, 216), 3] }),
      material(
        u,
        puff,
        `
 varying float alpha;
 void main(){
 vec2 q=gl_PointCoord-.5;q.y*=2.15;
 float a=max(0.,1.-4.*dot(q,q));
 gl_FragColor=vec4(horizon+.095,alpha*a*a);
 }`,
        soft,
      ),
    ),
  );
  const bolt = [];
  let x = -6;
  for (let i = 0; i <= 32; i++) {
    x += rnd() * 0.75 - 0.375;
    bolt.push(x, 13 - i * 0.39, -10 + rnd() * 0.4);
  }
  const lightning = attach(
    new T.Line(
      geometry({ position: [bolt, 3] }),
      new T.LineBasicMaterial({ color: 0xc1dfff, transparent: true }),
    ),
  );
  return (quality) => {
    const rain = u.rainfall.value,
      s = u.snowing.value;
    drops.visible = rings.visible = rain > 0;
    if (rain) {
      drops.geometry.instanceCount = Math.floor(quality * count * rain);
      rings.geometry.instanceCount = Math.floor(quality * 960 * rain);
    }
    snow.visible = s > 0;
    if (s) snow.geometry.setDrawRange(0, Math.floor(count * quality * s));
    fog.visible = u.haze.value > 0.01;
    if (fog.visible)
      fog.geometry.setDrawRange(
        0,
        Math.ceil(72 * quality * Math.min(1, u.haze.value * 1.4)),
      );
    lightning.visible = u.flash.value > 0.06;
    lightning.material.opacity = u.flash.value * 1.5;
  };
}
