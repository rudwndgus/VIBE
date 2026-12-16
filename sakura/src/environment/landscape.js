import * as T from "three";
import { material } from "../shaders/common.js";
import { random, cos, sin } from "../core/math.js";
export function landscape(scene, u) {
  const sky = new T.Mesh(
    new T.SphereGeometry(100, 48, 32),
    material(
      u,
      `
 varying vec3 ray;
 void main(){
 ray=position;
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
 }`,
      `
 varying vec3 ray;
 void main(){
 vec3 d=normalize(ray);
 if(d.y<-.10){gl_FragColor=vec4(horizon*.5,1.);return;} float h=max(0.,d.y);
 vec3 c=mix(horizon,zenith,1.-exp(-h*4.4));
 float distanceSun=length(d-sunDir);
 float visibility=(1.-.93*rainfall)*(1.-.83*snowing)*(1.-.92*haze);
 float disc=1.-smoothstep(.043,.045,distanceSun);
 c+=sunColor*(disc*3.5+(.35+.65*warmth)*exp(-distanceSun*5.)+.55*exp(-distanceSun*22.))*visibility;
 vec2 coord=d.xz/(.13+h)*2.+vec2(.011*clockT,0.);
 float clouds=noise(coord)+.45*noise(coord*2.8)+.22*noise(coord*6.);
 c=mix(c,sunColor*(.19+.65*daylight),smoothstep(.82,1.45,clouds)*(.21+.35*rainfall));
 vec2 cell=vec2(atan(d.z,d.x),asin(d.y))*220.;
 float star=hash(floor(cell));
 c+=night*visibility*step(.993,star)*(1.-smoothstep(.0,.27,length(fract(cell)-.5)))*(.62+.31*sin(clockT+star*4000.))*smoothstep(.05,.32,h);
 // Three overlapping ridges with different frequency and aerial perspective.
 for(int i=0;i<3;i++){
 float f=float(i);
 vec2 p=d.xz*(5.+f*3.)+f*33.;
 float ridge=.018-.035*f+.09*noise(p)+.035*noise(p*3.1)+.012*noise(p*10.)+.005*noise(p*35.);
 vec3 mountain=mix(zenith*.38,horizon,.53-.18*f+.13*smoothstep(-.10,ridge,d.y)*-1.);
 c=mix(c,mountain,1.-smoothstep(ridge-.002,ridge+.002,d.y));
 }
 c=mix(c,horizon,.68*min(haze,1.));
 gl_FragColor=vec4(c*(.09+.91*timber)+flash*vec3(.68,.82,1.2),1.);
 }`,
      { side: T.BackSide, depthWrite: false },
    ),
  );
  sky.renderOrder = -10;
  scene.add(sky);
  const floor = new T.Mesh(
    new T.PlaneGeometry(160, 160),
    material(
      u,
      `
 varying vec3 world;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      `
 varying vec3 world;
 void main(){
 vec2 p=world.xz;
 float r=length(p);
 if(r>60.){gl_FragColor=vec4(mist(horizon*.6*(.12+.88*timber)+flash*.37,length(cameraPosition-world)),1.);return;} float grain=noise(p*3.)*.32+noise(p*19.)*.15+noise(p*.75)*.53;
 float pool=wet*smoothstep(.29,.49,grain+.18*wet-.12);
 vec3 eye=normalize(cameraPosition-world);
 vec3 bounce=reflect(-eye,vec3(0.,1.,0.));
 float ripple=noise(p*vec2(4.,22.)+clockT*.7);
 float glint=pow(max(dot(bounce,sunDir),0.),28.)*(.32+.68*ripple);
 float lake=smoothstep(5.4,8.,r+grain);
 vec3 color=mix(vec3(.014,.012,.023),vec3(.13,.096,.125),grain)*(.26+daylight);
 vec3 water=mix(zenith,horizon,.49+.18*ripple)*.46+sunColor*glint*(1.4-rainfall);
 color=mix(color,water,max(pool*.83,lake));
 float snow=smoothstep(.59,.85,cover*1.13+.57*grain)*(1.-lake);
 color=mix(color,mix(vec3(.22,.32,.5),vec3(.97,.96,1.),daylight),snow);
 vec2 shadow=p+sunDir.xz*shadowLength*.63;
 float shade=exp(-dot(shadow,shadow)*.16)+.66*exp(-r*r*2.);
 color*=1.-min(.84,shade*timber*(.52+.14*grain));
 float horizonMix=smoothstep(12.,60.,r);
 color=mix(color,horizon*.6,horizonMix);
 float ring=1.-smoothstep(.009,.027,abs(r-(2.+.14*min(6.,clockT))));
 color*=.12+.88*timber; color+=ring*(1.-timber)*vec3(.14,1.6,.65);
 gl_FragColor=vec4(mist(color+flash*.37,length(cameraPosition-world)),1.);
 }`,
    ),
  );
  floor.material.depthWrite = false;
  floor.renderOrder = -9;
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const stones = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    material(
      u,
      `
 varying float up,depth;
 void main(){depth=length(cameraPosition-(instanceMatrix*vec4(position,1.)).xyz);up=(mat3(instanceMatrix)*normal).y;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      `
 varying float up,depth;
 void main(){
 vec3 c=mix(vec3(.06,.049,.07)*(.68+up),vec3(.8,.86,1.),smoothstep(.13,.32,up+cover*.27)*cover);
 gl_FragColor=vec4(mist(c*(.36+daylight+flash),depth),1.);
 }`,
    ),
    22,
  );
  const obj = new T.Object3D(),
    rnd = random(82);
  for (let i = 0; i < stones.count; i++) {
    const a = rnd() * 6.28,
      d = 0.52 + rnd() * 1.26,
      size = 0.08 + rnd() * 0.32;
    obj.position.set(d * cos(a), 0.09 * size, d * sin(a));
    obj.rotation.set(rnd(), rnd() * 5, rnd());
    obj.scale.set(size, size * 0.61, size * 0.91);
    obj.updateMatrix();
    stones.setMatrixAt(i, obj.matrix);
  }
  scene.add(stones);
}
