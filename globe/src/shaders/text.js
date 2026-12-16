export const vertexShader = `
attribute vec4 locationSize;
attribute vec2 seed;
attribute vec4 tile;
uniform float elapsed, radiusPx;
uniform vec2 bounds;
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
 float arrival=smoothstep(.65+delay*.56,1.8+delay,elapsed);
 float loose=1.-arrival;
 float y=lat+position.y*height;
 float x=lon+position.x*width/max(.021,cos(y));
 vec3 normal=vec3(sin(x)*cos(y),sin(y),cos(x)*cos(y));
 vec3 view=(modelViewMatrix*vec4(normal,1.)).xyz;
 float face=dot(mat3(modelViewMatrix)*normal,vec3(0.,0.,1.));
 float front=smoothstep(-.01,.06,face);
 vec3 center=vec3(sin(lon)*cos(lat),sin(lat),cos(lon)*cos(lat));
 if(loose<.001 && (mat3(modelViewMatrix)*center).z<-.018){
 gl_Position=vec4(2.,2.,2.,1.);return;
 }
 float depth=fract(dot(seed,vec2(57.31,29.72)));
 float nearWord=pow(depth,132.);
 heightPx=radiusPx*height;
 if(loose>.0){
 // Independent drifting layers. Only the destination rotates with the Earth.
 vec2 field=fract(seed*mat2(37.17,91.3,73.8,43.9))-.5;
 vec2 drift=vec2(cos(a),sin(a));
 float distanceZ=10.-8.8*depth;
 vec3 from=vec3(field*bounds*6.,-distanceZ);
 from.xy+=(drift*.16+vec2(.14,.05))*elapsed/distanceZ;
 from.y+=.12*sin(a*17.+elapsed*.67);
 float tilt=.14*sin(a*7.+elapsed*.37);
 float size=.48+5./distanceZ+nearWord*24.;
 vec2 quad=position.xy*locationSize.zw*size;
 from.xy+=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*quad;
 view=mix(view,from,loose);
 view.xy+=drift*sin(arrival*3.14159)*.42;
 heightPx*=mix(1.,size,loose);
 }
 // Zoom only through the camera. Keep the surface fixed on the unit sphere.
 gl_Position=projectionMatrix*vec4(view,1.);
 cell=uv;
 atlasRect=tile;
 float twinkle=sin(elapsed*(.52+seed.y)+a*43.);
 float edge=pow(1.-max(0.,face),3.);
 vec3 pink=mix(vec3(1.,.32,.56),vec3(1.,.64,.78),seed.x);
 if(seed.y<.18)pink=vec3(.88,.56,.88);
 lightColor=pink*(.76+.23*seed.y+.053*twinkle+.08*edge);
 float spark=(.09+.33*depth*depth+.58*nearWord)*(.85+.15*twinkle);
 float landing=exp(-70.*(arrival-.85)*(arrival-.85));
 visibility=mix(spark*smoothstep(.0,1.3,elapsed+.35),front,smoothstep(.62,.99,arrival))*(1.+.65*landing);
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
 vec2 border=min(cell,1.-cell);
 halo*=smoothstep(0.,.22,border.y)*smoothstep(0.,.08,border.x);
 float light=alpha*(1.-.14*nearView)+glow*(.59*halo+.035*alpha)*(.36+.64*nearView);
 gl_FragColor=vec4(lightColor*light*visibility,1.);
}`;
