export const vertexShader = `
attribute vec4 locationSize;
attribute vec2 seed;
attribute vec4 tile;
uniform float elapsed, radiusPx, zoom;
varying vec2 cell;
varying vec4 atlasRect;
varying vec3 lightColor;
varying float heightPx, visibility;
void main(){
 float lon=locationSize.x;
 float lat=locationSize.y;
 float width=locationSize.z;
 float height=locationSize.w;
 float a=seed.x*6.283185;
 float delay=seed.y*4.52+.56*(sin(lon*3.+lat*4.)+1.);
 float arrival=smoothstep(.05+delay*.36,1.8+delay,elapsed);
 float loose=1.-arrival;
 float y=lat+position.y*height;
 float x=lon+position.x*width/max(.021,cos(y));
 vec3 normal=vec3(sin(x)*cos(y),sin(y),cos(x)*cos(y));
 vec3 p=normal*(1.+.00013*sin(seed.x*34.+elapsed*.62));
 vec3 view=(modelViewMatrix*vec4(p,1.)).xyz;
 float face=dot(mat3(modelViewMatrix)*normal,vec3(0.,0.,1.));
 float front=smoothstep(-.01,.06,face);
 vec3 center=vec3(sin(lon)*cos(lat),sin(lat),cos(lon)*cos(lat));
 if(loose<.001 && (mat3(modelViewMatrix)*center).z<-.018){
 gl_Position=vec4(2.,2.,2.,1.);return;
 }
 if(loose>.0){
 float distanceFromCenter=.12+2.2*sqrt(fract(seed.y*71.51));
 float angle=a+seed.y*108.+loose*1.38+.13*elapsed;
 vec3 from=vec3(cos(angle),sin(angle),.0)*distanceFromCenter;
 from.z=-4.+(seed.y-.5)*3.;
 from.xy+=position.xy*locationSize.zw*(1.05+seed.y*.55);
 view=mix(view,from,loose);
 }
 // Ease into an oblique reading angle as the camera approaches the type.
 float closeUp=smoothstep(3.,24.,zoom)*arrival;
 float dy=view.y*zoom; float depth=1.+closeUp*.39*dy*inversesqrt(2.35+dy*dy);
 view.xy/=depth;
 view.y*=1.-.13*closeUp;
 gl_Position=projectionMatrix*vec4(view,1.);
 cell=uv;
 atlasRect=tile;
 heightPx=radiusPx*height;
 float twinkle=sin(elapsed*(.52+seed.y)+a*43.);
 float edge=pow(1.-max(0.,face),3.);
 vec3 pink=mix(vec3(1.,.32,.56),vec3(1.,.64,.78),seed.x);
 if(seed.y<.18)pink=vec3(.88,.56,.88);
 lightColor=pink*(.76+.23*seed.y+.053*twinkle+.08*edge);
 visibility=mix((.055+.38*pow(seed.x,9.))*smoothstep(.0,.8,elapsed+.4),front,smoothstep(.05,.98,arrival));
}
`;
export const fragmentShader = `
uniform sampler2D glyphs;
uniform float glow;
varying vec2 cell;
varying vec4 atlasRect;
varying vec3 lightColor;
varying float heightPx,visibility;
void main(){
 vec2 uvText=atlasRect.xy+cell*atlasRect.zw;
 float ink=texture2D(glyphs,uvText,-.64).a;
 float halo=heightPx<5.?ink:texture2D(glyphs,uvText,1.87).a;
 float nearView=smoothstep(2.1,9.,heightPx);
 float micro=.69+.31*sin(3.14159*cell.y);
 float alpha=mix((.325+min(.49,ink*.94))*micro,ink,nearView);
 float light=alpha*(1.-.14*nearView)+glow*(.59*halo+.035*alpha)*(.36+.64*nearView);
 gl_FragColor=vec4(lightColor*light*visibility,1.);
}`;
