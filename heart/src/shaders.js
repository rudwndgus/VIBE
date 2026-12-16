const common = `
uniform float t, pixelScale, turn;
varying vec3 tint;
float rand(float i){return fract(sin(i*12.413+7.1)*4125.924);}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 flight(float id){
 float r=rand(id),s=rand(id+4312.),a=rand(id+872.);
 float phi=6.283*r+t*(.65+.21*s);
 float radius=.58+.89*s+.17*sin(3.*phi+t);
 vec3 p=vec3(radius*cos(phi),.64*radius*sin(phi)+.18*sin(t+phi*3.),.86*sin(2.*phi+.61*t));
 p+=vec3(.42*(a-.5),.52*(rand(id+114.)-.5),1.35*(a-.5));
 p.xy=rot(.39*sin(.83*t))*p.xy;
 p.z+=.4*sin(t*.91);
 return p;
}
float dissolve(float id){return smoothstep(3.1,5.3,t-rand(id)*1.03);}
`;

export const birdVertex =
  common +
  `
void main(){
 float i=float(gl_InstanceID);
 float a=rand(i+872.);
 vec3 p=flight(i);
 vec3 wing=position;
 float flap=sin(t*(9.+4.*a)+i);
 wing.y+=.69*abs(wing.x)*flap;
 wing.x*=1.-.26*abs(flap);
 wing.yz=rot(.55*sin(t+i))*wing.yz;
 wing.xz=rot(6.283*rand(i)+t*.79)*wing.xz;
 float fade=(1.-dissolve(i))*smoothstep(0.,.87,t+.21);
 vec4 mv=modelViewMatrix*vec4(p+wing*(.009+.035*pow(a,5.))*fade,1.);
 tint=mix(vec3(.55,.71,.79),a>.95?vec3(.15,1.,.51):vec3(1.,.14,.25),step(.82,a))*(.27+.62*a)*fade;
 gl_Position=projectionMatrix*mv;
}`;

export const pointVertex =
  common +
  `
attribute vec4 trait;
void main(){
 float id=trait.x, r=trait.y, s=trait.z;
 float dust=dissolve(id);
 float collect=smoothstep(5.,9.,t-1.26*s);
 float vanish=smoothstep(17.6,21.7,t-1.35*r+.54*position.y);
 vec3 dest=position;
 float heartbeat=mod(t,1.43);
 float pulse=exp(-105.*pow(abs(heartbeat-.32),2.))+.56*exp(-127.*pow(abs(heartbeat-.59),2.));
 dest*=1.+pulse*.026;
 dest.xz=rot(turn)*dest.xz;
 dest.yz=rot(.095*sin(t*1.2))*dest.yz;
 vec3 p=dest;
 if(collect<1.){
 vec3 cloud=flight(id);
 cloud+=dust*vec3(sin(s*67.+t),cos(r*38.+t),sin(63.*r))*r*.96;
 cloud.xy=rot(dust*(1.-collect)*1.42)*cloud.xy;
 p=mix(cloud,dest,collect);
 }
 if(vanish>0.){
 float angle=6.283*s+vanish*2.1;
 p+=vec3(cos(angle)*r*2.6,1.15*sin(13.*r)-2.7*vanish,sin(angle)*r*2.7)*vanish;
 p.xy=rot(vanish*.83)*p.xy;
 }
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 float front=smoothstep(-.08,.22,dest.z);
 vec3 red=vec3(1.,.055,.165);
 vec3 white=vec3(1.,.89,.84);
 vec3 green=vec3(.13,1.,.54);
 vec3 text=trait.w>2.5?green:trait.w>1.5?red:white;
 float shimmer=.73+.27*sin(4.*t+s*32.);
 vec3 surface=red*(.044+.085*r+.48*pow(r,19.))*shimmer;
 float edge=1.-smoothstep(.0,.23,abs(dest.z));
 surface+=vec3(.29,.013,.032)*edge;
 float glyph=step(.5,trait.w);
 vec3 finalColor=mix(surface,text*(.64+.27*s),glyph)*mix(.065,1.,front);
 vec3 motes=mix(vec3(.78,.84,1.),s>.88?green:red,step(.52,s))*(.054+.5*pow(r,11.));
 tint=mix(motes,finalColor,collect*(1.-vanish))*dust*(1.-smoothstep(.43,1.,vanish));
 gl_PointSize=clamp(pixelScale*(.75+.6*r+.32*glyph)/-mv.z,.84,5.);
}`;
export const pointFragment = `
varying vec3 tint;
void main(){
 vec2 q=gl_PointCoord-.5;
 gl_FragColor=vec4(tint*(1.-smoothstep(.03,.32,dot(q,q))),1.);
}`;
export const birdFragment = `
varying vec3 tint;
void main(){gl_FragColor=vec4(tint,1.);}
`;
