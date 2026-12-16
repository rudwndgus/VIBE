export const globals = `
uniform float clockT, growth, timber, flower, shedding, pixels, rainfall, snowing, cover, wet, haze, flash, daylight, gust, night, warmth, shadowLength;
uniform vec2 wind;
uniform vec3 horizon, zenith, sunDir, sunColor;
vec3 bend(vec3 p){
 float w=pow(clamp((p.y-.35)*.17,0.,1.),2.);
 float wave=sin(p.x*1.4+clockT*2.)+.45*sin(clockT*3.7+p.z*2.);
 float patter=rainfall*sin(dot(p,vec3(4.,7.,2.))+clockT*16.);
 p.xz+=wind*w*(.52+.18*wave)+vec2(.035*wave,.032*patter)*w;
 p.y+=w*(wave*.055*gust+.022*patter-.14*wet-.08*cover);
 return p;
}
vec3 mist(vec3 rgb,float depth){
 depth*=min(1.,17./max(1.,length(cameraPosition)));float f=1.-exp(-haze*haze*depth*depth*.0023);
 return mix(rgb,horizon,f);
}
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`;
import * as T from "three";
export function material(uniforms, vert, frag, opts = {}) {
  return new T.ShaderMaterial({
    uniforms,
    vertexShader: globals + vert,
    fragmentShader: globals + frag,
    ...opts,
  });
}
export const soft = { transparent: true, depthWrite: false };
export function uniforms() {
  const u = {};
  for (const key of "clockT growth timber flower shedding pixels rainfall snowing cover wet haze flash daylight gust night warmth shadowLength".split(
    " ",
  ))
    u[key] = { value: 0 };
  for (const key of ["horizon", "zenith", "sunColor"])
    u[key] = { value: new T.Color() };
  u.wind = { value: new T.Vector2() };
  u.sunDir = { value: new T.Vector3() };
  return u;
}
