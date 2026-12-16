import * as T from "three";
import { geometry, random } from "../core/math.js";
import { material, soft } from "../shaders/common.js";
export function petals(scene, u, buds) {
  const seeds = [],
    positions = [],
    randomize = random(83);
  for (let i = 0; i < 3600; i++) {
    const j = Math.floor(randomize() * buds.count);
    positions.push(buds.getX(j), buds.getY(j), buds.getZ(j));
    seeds.push(randomize(), randomize(), randomize());
  }
  const g = geometry({ position: [positions, 3], seed: [seeds, 3] });
  const points = new T.Points(
    g,
    material(
      u,
      `
 attribute vec3 seed;
 varying vec3 params;
 varying vec3 tint;
 void main(){
 vec3 p=bend(position);
 float cycle=mod(clockT*(.42+.45*seed.y)+seed.x*8.,8.);
 float air=min(p.y,cycle*(1.+rainfall*.65));
 float phase=seed.z*36.+clockT;
 float spin=air*gust*gust;
 p.xz+=air*(vec2(.15,0.)+wind*1.16)+(.26+spin*.28)*vec2(sin(phase+spin),cos(phase*.81+spin));
 p.y=max(.018,p.y-air+.26*gust*sin(phase*2.)*sin(3.14159*air/p.y));
 float landed=1.-smoothstep(.02,.07,p.y);
 params=vec3(mix(phase*2.,seed.z*15.,landed),mix(.46+.54*abs(sin(phase*2.)),.36,landed),shedding*smoothstep(0.,.32,cycle)*(1.-smoothstep(6.3,8.,cycle)));
 tint=mist(mix(vec3(1.,.24,.46),vec3(1.,.82,.92),seed.x)*(.72+daylight*.48+flash-.38*landed),length(cameraPosition-p));
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_PointSize=clamp((.068+.052*seed.y)*pixels/-mv.z,1.,26.);
 gl_Position=projectionMatrix*mv;
 }`,
      `
 varying vec3 params;
 varying vec3 tint;
 void main(){
 vec2 q=gl_PointCoord-.5;
 float a=params.x;
 q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
 q.x/=params.y*.68;
 if(length(q)>.47||q.y>.34+abs(q.x))discard;
 gl_FragColor=vec4(tint,params.z);
 }`,
      soft,
    ),
  );
  points.renderOrder = 3;
  points.frustumCulled = false;
  scene.add(points);
  return (quality) => {
    points.visible = u.shedding.value > 0;
    g.setDrawRange(
      0,
      Math.floor(quality * (1260 + 1250 * Math.min(u.gust.value, 1.5))),
    );
  };
}
