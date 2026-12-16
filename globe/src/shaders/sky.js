import * as T from "three";
export function atmosphere(u) {
  const mat = new T.ShaderMaterial({
    uniforms: u,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 ndc;
 void main(){ndc=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 varying vec2 ndc;
 uniform vec2 bounds;
 uniform float elapsed,glow;
 void main(){
 float d=length(ndc*bounds);
 float resolve=smoothstep(7.1,8.95,elapsed);
 vec3 black=vec3(.021,.012,.034);
 vec3 plum=vec3(.067,.028,.091);
 float outer=exp(-max(0.,d-1.)*22.);
 float atmosphere=exp(-abs(d-1.)*34.);
 float rim=exp(-abs(d-1.)*225.);
 vec3 c=mix(black,plum,resolve*outer);
 // Diffuse light builds behind the words before the limb appears.
 c+=vec3(.087,.021,.066)*exp(-d*d*.68)*(1.-resolve)*(.36+.64*smoothstep(1.,6.,elapsed));
 c+=vec3(.88,.22,.46)*resolve*glow*(.114*atmosphere+.18*rim+.038*exp(-abs(d-1.)*8.));
 gl_FragColor=vec4(c,1.);
 }`,
  });
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  sky.frustumCulled = false;
  sky.renderOrder = -5;
  return sky;
}
