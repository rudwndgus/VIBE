export const vertexShader = `
attribute vec4 locationSize;
attribute vec2 seed;
attribute vec4 tile;
uniform float elapsed, radiusPx;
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
 float arrival=smoothstep(.05+delay*.63,1.8+delay,elapsed);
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
 if(loose>.0){
 // Five sweeping streams. Each instance spirals toward its moving land coordinate.
 float scatter=fract(seed.y*71.51);
 float arm=floor(seed.x*5.)*1.256637;
 float jitter=(fract(seed.x*5.)-.5)*(.25+1.1*scatter);
 float angle=arm+jitter+scatter*2.7-elapsed*1.15+3.15*loose;
 float r=.72+1.78*scatter;
 vec2 tangent=vec2(cos(angle),sin(angle));
 vec3 from=vec3(tangent*r,-5.+1.65*sin(angle+a));
 float tilt=.47*sin(arm*2.+elapsed*.69);
 from.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*vec2(from.x,from.y*(.58+.35*seed.y));
 vec2 quad=position.xy*locationSize.zw*(1.25+1.55*scatter);
 from.xy+=mat2(tangent.y,-tangent.x,tangent.x,tangent.y)*quad;
 view=mix(view,from,loose);
 float arc=sin(arrival*3.14159);
 view.xy+=vec2(-tangent.y,tangent.x)*arc*.43;
 }
 // Zoom only through the camera. Keep the surface fixed on the unit sphere.
 gl_Position=projectionMatrix*vec4(view,1.);
 cell=uv;
 atlasRect=tile;
 heightPx=radiusPx*height;
 float twinkle=sin(elapsed*(.52+seed.y)+a*43.);
 float edge=pow(1.-max(0.,face),3.);
 vec3 pink=mix(vec3(1.,.32,.56),vec3(1.,.64,.78),seed.x);
 if(seed.y<.18)pink=vec3(.88,.56,.88);
 lightColor=pink*(.76+.23*seed.y+.053*twinkle+.08*edge);
 float spark=.084+.46*pow(fract(seed.x*17.),5.);
 float landing=exp(-70.*(arrival-.85)*(arrival-.85));
 visibility=mix(spark*smoothstep(.0,.8,elapsed+.3),front,smoothstep(.36,.98,arrival))*(1.+.65*landing);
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
