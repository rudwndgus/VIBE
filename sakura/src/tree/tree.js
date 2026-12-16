import * as T from "three";
import { material, soft } from "../shaders/common.js";
import { grow } from "./grow.js";
import { petals } from "./petals.js";
const branch = `
attribute float progress;
varying float at;
varying vec3 p,n;
void main(){
 at=progress;p=bend(position);n=normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const line = `
varying float at;
varying vec3 p;
void main(){
 if(at>growth)discard;
 #ifdef WIRE
 if(at<timber)discard;
 #endif
 float front=1.-smoothstep(.0,.072,growth-at);
 vec3 green=vec3(.17,1.,.42)*(.66+front*.93);
 float wood=step(at,timber);
 vec3 c=mix(green,mix(vec3(.11,.042,.038),vec3(.8,.9,1.),cover),wood);
 float opacity=mix(.65,.52,wood);
 #ifdef WIRE
 opacity=.12;
 #endif
 gl_FragColor=vec4(mist(c,length(cameraPosition-p)),opacity);
}`;
const wood = `
varying float at;
varying vec3 p,n;
void main(){
 if(at>timber)discard;
 vec3 N=normalize(n);
 vec3 eye=normalize(cameraPosition-p);
 float textureBark=noise(p.xz*62.+p.y*1.7)+.38*noise(p.xz*138.+p.y*3.);
 float lit=max(0.,dot(N,sunDir));
 float rim=pow(1.-clamp(dot(N,eye),0.,1.),3.);
 vec3 c=mix(vec3(.034,.012,.014),vec3(.225,.104,.072),textureBark*.8);
 c*=mix(1.,.5,wet);
 c=mix(c,vec3(.8,.85,.97),smoothstep(.95,1.17,N.y+cover*.82+.1*textureBark)*cover);
 c*=.25+.42*daylight+sunColor*lit*1.6+flash;
 c+=sunColor*rim*.14+wet*pow(max(0.,dot(N,normalize(eye+sunDir))),27.)*(.52+flash);
 gl_FragColor=vec4(mist(c,length(cameraPosition-p)),1.);
}`;
const flowerVert = `
attribute vec3 trait;
varying vec3 color;
varying float rotation;
void main(){
 vec3 p=bend(position);
 #ifdef MIRROR
 p.y=-p.y;
 p.x+=.083*sin(p.y*44.+clockT*3.+p.z);
 #endif
 float seed=trait.y;
 float start=.71*trait.x+.2*seed;
 float size=smoothstep(start,start+.09,flower);
 float group=.5+.24*sin(4.*p.x+p.z*6.)+.18*cos(p.y*4.+p.z)+.34*(trait.z-.5);
 color=mix(vec3(.86,.049,.22),vec3(1.,.76,.81),clamp(group,0.,1.));
 color=mix(color,vec3(.86,.93,1.),smoothstep(.85,1.25,seed+cover*.9)*cover);
 float light=clamp(.48+.11*(p.y-3.)+dot(p.xz,sunDir.xz)*.082,.1,1.);
 color*=.42+.42*daylight+light*(.42+.34*warmth)+flash-.22*rainfall;
 color=mist(color,length(cameraPosition-p));
 rotation=trait.z*6.28+sin(clockT+seed*9.)*.24;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_PointSize=clamp((.069+.051*seed)*size*pixels/-mv.z,1.,56.);
 gl_Position=projectionMatrix*mv;
 if(size<.035)gl_Position.w=-1.;
}`;
const flowerFrag = `
varying vec3 color;
varying float rotation;
void main(){
 vec2 p=gl_PointCoord-.5;
 float a=atan(p.y,p.x)*5.+rotation;
 float d=length(p);
 float edge=.372+.099*cos(a)-.057*pow(max(0.,cos(a)),18.);
 if(d>edge)discard;
 vec3 c=color*(.72+.63*d);
 c=mix(vec3(1.,.58,.16),c,smoothstep(.02,.081,d));
  #ifdef MIRROR
 gl_FragColor=vec4(c,.17*wet*(1.-cover));
 #else
 gl_FragColor=vec4(c,.96);
 #endif
}`;
export function tree(scene, u) {
  const { bark, twigs, buds, perches } = grow();
  const trunk = new T.Mesh(bark, material(u, branch, wood));
  const wire = new T.Mesh(
    bark,
    material(u, branch, line, {
      ...soft,
      defines: { WIRE: 1 },
      wireframe: true,
    }),
  );
  const twine = new T.LineSegments(twigs, material(u, branch, line, soft));
  // A coprime stride keeps the whole canopy visible even with a smaller draw range.
  const n = buds.attributes.position.count;
  const order = Array.from({ length: n }, (_, i) => (i * 997) % n);
  buds.setIndex(order);
  const reflected = new T.BufferGeometry();
  reflected.attributes = { ...buds.attributes };
  reflected.setIndex(order.slice(0, Math.floor(n / 4)));
  const flowers = new T.Points(
    buds,
    material(u, flowerVert, flowerFrag, { transparent: true }),
  );
  const reflection = new T.Points(
    reflected,
    material(u, flowerVert, flowerFrag, { ...soft, defines: { MIRROR: 1 } }),
  );
  reflection.renderOrder = -3;
  reflection.frustumCulled = false;
  flowers.renderOrder = 1;
  scene.add(trunk, wire, twine, flowers, reflection);
  const fall = petals(scene, u, buds.attributes.position);
  return {
    perches,
    buds: buds.attributes.position,
    update(quality) {
      buds.setDrawRange(0, Math.floor(n * (0.43 + 0.57 * quality)));
      reflected.setDrawRange(0, Math.floor(n * 0.25 * quality));
      trunk.visible = u.timber.value > 0;
      wire.visible = u.timber.value < 1;
      flowers.visible = u.flower.value > 0;
      reflection.visible =
        flowers.visible && u.wet.value > 0.01 && u.cover.value < 0.97;
      fall(quality);
    },
  };
}
