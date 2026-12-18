import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three/webgpu'
import {reflector,screenUV,vec2,vec3,float,uniform,positionWorld,positionLocal,cameraPosition,texture,atan,sin,cos,abs,mix,normalize,dot,reflect,smoothstep,exp,pow,max,length,clamp} from 'three/tsl'
const $=id=>document.getElementById(id),V=(...a)=>new T.Vector3(...a),pi=Math.PI,{sin:S,cos:C,min,max:M,random}=Math,cap=(n,a,b)=>M(a,min(n,b))
const scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.024,1500),canvas=$('view')
let r=new T.WebGPURenderer({canvas,antialias:true,alpha:false})
try{await r.init()}catch(e){$('loading').textContent='그래픽 가속을 켜고 WebGL 2 또는 WebGPU 지원 브라우저에서 열어 주세요.';throw e}
const loader=new T.TextureLoader()
const [photo,noise,wood,lightMap]=await Promise.all(['dusk.jpg','swell.png','teak.jpg','light.png'].map(f=>loader.loadAsync(f)))
for(let tex of [wood,noise,lightMap]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=tex===wood?4:1}
wood.colorSpace=T.SRGBColorSpace
let clock=uniform(0),boatPos=uniform(new T.Vector2()),axis=uniform(new T.Vector2(0,1)),drive=uniform(0),lure=uniform(new T.Vector2(-100,-100))
const center=uniform(new T.Vector2(-6.1,-13.4))
const sunDir=vec3(.48,.79,-.42).normalize()
function environment(d){
 const a=atan(d.x,d.z.negate()),edge=abs(a),u=clamp(a.div(2.55).add(.5),.002,.998)
 const back=texture(photo,vec2(a.sin().mul(.195).add(.25),clamp(d.y.mul(.82).add(.405),.002,.998))).rgb.mul(vec3(.93,.96,1))
 return mix(texture(photo,vec2(u,clamp(d.y.mul(.82).add(.405),.002,.998))).rgb,back,smoothstep(1.13,1.27,edge))
}
function surface(rgb){
 let m=new T.MeshBasicNodeMaterial()
 m.colorNode=pow(max(rgb,vec3(.00001)),vec3(2.2))
 m.side=T.DoubleSide
 return m
}
let sky=new T.Mesh(new T.SphereGeometry(1100,48,24),surface(environment(normalize(positionWorld.sub(cameraPosition)))))
sky.material.depthWrite=false;sky.renderOrder=-2;scene.add(sky)
let grid=new T.PlaneGeometry(2,2,260,260);grid.rotateX(-pi/2)
let attr=grid.attributes.position
for(let i=0;i<attr.count;i++){
 let expand=v=>v*(16+38*v*v+540*v**8)
 attr.setXYZ(i,expand(attr.getX(i)),0,expand(attr.getZ(i)))
}
const swells=[[.059,.39,.67,1.43],[.033,-.58,1.36,1.88],[.016,.81,2.56,2.46],[.007,-2.5,4,3.1]]
function waterHeight(x,z,t){return swells.reduce((h,[amp,k,l,f])=>h+amp*S(x*k+z*l+t*f),0)}
const mirror=reflector({resolutionScale:.48,bounces:false})
mirror.target.rotation.x=-pi/2;scene.add(mirror.target)
function sea(){
 const p=positionWorld.xz,t=clock,dist=length(p.sub(cameraPosition.xz))
 let h=float(0),grad=vec2(0,0)
 for(let [amp,k,l,f] of swells){
  h=h.add(sin(dot(positionLocal.xz.add(boatPos),vec2(k,l)).add(t.mul(f))).mul(amp))
  grad=grad.add(vec2(k,l).mul(cos(dot(p,vec2(k,l)).add(t.mul(f))).mul(amp)))
 }
 const sample=(s,x,y)=>texture(noise,p.mul(s).add(vec2(x,y).mul(t))).rgb.sub(.5)
 const a=sample(.067,.012,.042),b=sample(.203,-.023,.065),c=sample(.723,.06,-.08),d=sample(2.03,-.09,.14)
 const small=a.xy.mul(.235).add(b.xy.mul(.16)).add(c.xy.mul(.104)).add(d.xy.mul(.066))
 let slopes=grad.add(small).mul(mix(1,.46,smoothstep(28,240,dist)))
 const n=normalize(vec3(slopes.x.negate(),1,slopes.y.negate())),ray=normalize(positionWorld.sub(cameraPosition)),refl=reflect(ray,n)
 let facing=clamp(dot(n,ray.negate()),0,1),fres=pow(facing.oneMinus(),3.6).mul(.66).add(.17)
 mirror.uvNode=screenUV.flipX().add(slopes.mul(.072))
 const env=pow(max(mirror.rgb,vec3(.0001)),vec3(.455))
 // Refracted light on a shallow sandy bed with patches of reef.
 const local=p.sub(center)
 const bottom=p.add(ray.xz.mul(2)).sub(grad.mul(.95)).sub(small.mul(.49))
 const grain=texture(lightMap,bottom.mul(.029)).b
 const detail=texture(lightMap,bottom.mul(.137))
 const bedDistance=length(bottom.sub(center)).add(grain.mul(3)).add(detail.b.mul(.8))
 const beach=smoothstep(5,17,bedDistance).oneMinus()
 const shoals=texture(lightMap,bottom.mul(.012)).b
 const shallows=clamp(beach.mul(.88).add(shoals.mul(.43)).add(grain.mul(.23)),0,1)
 const base=mix(vec3(.008,.34,.744),vec3(.252,.728,.997),shallows)
 const reef=smoothstep(.23,.8,detail.g).mul(smoothstep(.51,.75,grain)).mul(.36)
 const ca=texture(lightMap,bottom.mul(.092).add(a.xy.mul(.023)).add(vec2(.005,.012).mul(t))).r
 const cb=texture(lightMap,bottom.yx.mul(.118).sub(b.xy.mul(.017)).sub(vec2(.008,.006).mul(t))).r
 const caustics=ca.mul(.61).add(cb.mul(.39)).sub(.16).mul(smoothstep(12,49,dist).oneMinus())
 const ocean=base.mul(reef.oneMinus()).add(vec3(.55,.61,.54).mul(caustics).mul(shallows.add(.38))).add(detail.b.mul(.055))
 let rgb=mix(ocean,env,fres.mul(1.13))
 const spec=clamp(dot(refl,sunDir),0,1)
 rgb=rgb.add(vec3(1,.94,.84).mul(pow(spec,110).mul(.19).add(pow(spec,1750).mul(2.4))))
 const shore=length(local.add(a.xy.mul(.36))).add(a.z.mul(1.38)).add(b.z.mul(.56))
 const islandShade=smoothstep(3.2,7.25,length(local.add(vec2(1.2,-.68)).add(small.mul(1.9))))
 rgb=rgb.mul(islandShade.mul(.64).add(.36))
 const surf=abs(shore.sub(5.92).add(sin(t.add(shore)).mul(.27)))
 rgb=mix(rgb,vec3(.84,.93,1),smoothstep(.04,.76,surf).oneMinus().mul(clamp(c.z.add(d.z).add(.4),0,.92)))
 const q=p.sub(boatPos),z=dot(q,axis),x=abs(dot(q,vec2(axis.y,axis.x.negate())))
 const shadow=exp(x.mul(x).mul(-.36).sub(z.mul(z).mul(.093)))
 rgb=rgb.mul(shadow.mul(-.67).add(1))
 const keel=abs(x.sub(z.sub(.53).mul(z.sub(.53)).mul(-.086).add(1.26)).add(foamNoise()))
 function foamNoise(){return b.z.add(c.z).mul(.28)}
 rgb=rgb.add(vec3(.54,.62,.66).mul(smoothstep(.01,.31,keel).oneMinus()).mul(smoothstep(2.8,3.45,abs(z)).oneMinus()).mul(d.z.add(.29)))
 const foam=a.z.add(b.z.mul(.55)).add(c.z.mul(.7)).add(d.z.mul(.55))
 const crest=abs(x.sub(1.43).sub(z.mul(.29)).add(foam.mul(.34)))
 const wake=smoothstep(-3.8,-1,z).mul(smoothstep(1,18,z).oneMinus()).mul(smoothstep(.05,.83,crest).oneMinus()).mul(drive)
 const ring=length(p.sub(lure))
 rgb=mix(rgb,vec3(.83,.91,.91),clamp(wake.mul(foam.add(.36)).add(smoothstep(.0,.045,abs(ring.sub(t.mul(.63).fract()))).oneMinus().mul(.5)),0,1))
 rgb=mix(rgb,environment(ray),smoothstep(120,470,dist))
 const m=surface(rgb);m.positionNode=positionLocal.add(vec3(0,h,0));return m
}
let water=new T.Mesh(grid,sea());water.frustumCulled=false;scene.add(water)
const sun=new T.DirectionalLight(0xffeccd,2.78);sun.position.set(21,33,-14);scene.add(sun,sun.target,new T.HemisphereLight(0xfff6e7,0x90bced,1.66))
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.1,far:92})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.024;sun.shadow.bias=-.00019

const group=(parent,x=0,y=0,z=0)=>{let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
let boat=group(scene)
function mat(color,specular=0x444444,shininess=25){return new T.MeshPhongMaterial({color,specular,shininess,side:T.DoubleSide})}
const teak=mat(0xffd1a0),bright=mat(0xffedcf),dark=mat(0x191c1d),brass=mat(0xd68a37,0xffdd9f,64),steel=mat(0x8b979a,0xffffff,70),rubber=mat(0x11151b,0x222222),rope=mat(0xa58d6d),red=mat(0xeb4022),ivory=mat(0xe8d8bd)
teak.map=bright.map=wood
function shape(g,geo,m,x=0,y=0,z=0){let o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o}
function box(g,m,x,y,z,w,h,d){return shape(g,new T.BoxGeometry(w,h,d),m,x,y,z)}
function rod(g,m,a,b,r,s=r,n=16){let delta=b.clone().sub(a),o=shape(g,new T.CylinderGeometry(s,r,delta.length(),n),m);o.position.lerpVectors(a,b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());return o}
function curve(g,m,points,w,n=64){return shape(g,new T.TubeGeometry(new T.CatmullRomCurve3(points),n,w,8),m)}
function hoop(g,m,x,y,z,r,w){return shape(g,new T.TorusGeometry(r,w,10,40),m,x,y,z)}
function ball(g,m,x,y,z,a,b=a,c=a){let o=shape(g,new T.SphereGeometry(1,20,14),m,x,y,z);o.scale.set(a,b,c);return o}
// Swept clinker planks, cut to the curve of the bow.
const width=z=>1.29*(1-((z-.6)/4.05)**2),top=z=>.78+.016*(z-.45)**2
for(let side of [-1,1]){
 function point(z,h,offset){return V(side*(width(z)*(1+min(0,h)*.23)+offset),top(z)+h,z)}
 function strip(m,h1,h2,o1,o2){
  let geo=new T.BufferGeometry(),pos=[],uv=[],idx=[]
  for(let j=0;j<=80;j++){
   let z=-3.4+6.8*j/80
   pos.push(...point(z,h1,o1).toArray(),...point(z,h2,o2).toArray());uv.push(0,j/24,1,j/24)
   let k=j*2;if(j)idx.push(k-2,k-1,k,k,k-1,k+1)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();shape(boat,geo,m)
 }
 for(let j=0;j<6;j++)strip(j%2?teak:bright,-j*.15-.16,-j*.15,0,0)
 strip(bright,0,.002,-.13,.068);strip(teak,-.09,0,-.13,-.13)
 for(let [m,h,o,w] of [[dark,-.005,.069,.022],[brass,.001,-.128,.009],[teak,-.075,-.119,.019]])curve(boat,m,Array.from({length:42},(_,j)=>point(-3.4+j*6.8/41,h,o)),w)
 for(let z=-3.05;z<=3;z+=.55){
 let p=point(z,0,-.045);rod(boat,teak,p,point(z,-.72,-.042),.046)
 for(let off of [-.09,.025])ball(boat,steel,...point(z,.005,off).toArray(),.014,.005,.014)
 }
 for(let z of [-2.75,-1.85,-.85,1,2.5]){
 let p=point(z,.01,-.025);rod(boat,steel,p,p.clone().add(V(0,.21,0)),.018);rod(boat,steel,p,p.clone().add(V(0,.022,0)),.056)
 }
 for(let start of [-2.75,1])curve(boat,steel,Array.from({length:20},(_,j)=>point(start+j*(start<0?1.9:1.5)/19,.214,-.025)),.019)
}
box(boat,teak,0,.62,-3.31,.12,.68,.14)
for(let i=-7;i<=7;i++){
 const l=4.05*Math.sqrt(1-(Math.abs(i*.145)+.074)/1.14)
 let end=min(l,2.7)
 box(boat,teak,i*.145,.29,.60+(end-l)/2,.141,.05,l+end)
}
for(let z of [-2.45,-1.76,1.8,2.86])for(let j=-1;j<2;j++)box(boat,bright,0,top(z)-.18,z+j*.128,width(z+j*.128)*1.9,.06,.124).rotation.y=pi
box(boat,teak,0,.57,3.32,1.41,.72,.12)
box(boat,bright,0,top(-3.08),-3.08,.36,.066,.4)
for(let z of [-3.14,-3.03])rod(boat,steel,V(0,1.015,z),V(0,1.123,z),.029)
rod(boat,steel,V(0,1.11,-3.25),V(0,1.11,-2.92),.026)
curve(boat,rope,Array.from({length:155},(_,i)=>{let a=i*.28;return V(-.09+(.08+i*.00083)*C(a),.748+i*.000031,-2.41+.146*S(a))}),.015,310)
scene.add(cam)
const pole=group(boat),shaft=group(pole)
const along=(m,y,end,r,s=r)=>rod(shaft,m,V(0,y,0),V(0,end,0),r,s,26)
along(dark,-.34,2.85,.028,.011)
along(rope,-.32,-.099,.032,.031);along(rubber,-.1,.077,.024)
along(rope,.077,.21,.027,.024)
for(let y of [-.112,-.099,-.074,.056,.075,.195,.21,.224,.242,.254,.27])along(y==.21?dark:brass,y,y+.006,.027-M(y,0)*.031)
for(let y of [.43,.99,1.48,1.91,2.29,2.6,2.85]){
 let size=.034-.0094*y,offset=.014+size*1.8
 for(let j of [-1,1])rod(shaft,steel,V(0,y+j*.038,0),V(0,y,-offset+size),.0024)
 hoop(shaft,steel,0,y,-offset,size,.0027).rotation.x=pi/2
 hoop(shaft,dark,0,y,-offset,size-.0027,.002).rotation.x=pi/2
 along(brass,y-.051,y-.044,.02-.0055*y)
 along(red,y-.044,y-.021,.02-.0055*y)
}
const reel=group(shaft,0,0,-.113)
rod(reel,dark,V(0,-.04,.105),V(0,-.076,0),.014,.024)
ball(reel,dark,0,-.05,0,.049,.081,.057)
for(let [y,h,s,m] of [[-.025,.042,.061,steel],[.015,.017,.064,dark],[.031,.01,.061,brass],[.04,.04,.052,ivory],[.08,.008,.063,brass],[.088,.012,.04,rubber]])rod(reel,m,V(0,y,0),V(0,y+h,0),s,s,44)
for(let i=0;i<13;i++)hoop(reel,rope,0,.042+.003*i,0,.052,.001).rotation.x=pi/2
curve(reel,steel,Array.from({length:25},(_,i)=>V(.071*C(i*pi/24),.075*S(i*pi/24),.074*S(i*pi/24))),.004)
rod(reel,brass,V(0,-.056,0),V(-.07,-.056,0),.016)
rod(reel,steel,V(-.07,-.056,0),V(-.099,.024,.025),.011,.006)
ball(reel,rubber,-.12,.024,.025,.028,.013,.019)
const thread=new T.MeshBasicMaterial({color:0xffefcd,transparent:true,opacity:.69})
curve(shaft,thread,[V(0,.075,-.052),V(0,.43,-.067),V(0,1,-.058),V(0,2.85,-.027)],.0009)
const bob=group(scene)
ball(bob,ivory,0,.06,0,.058,.104,.058);ball(bob,red,0,.129,0,.054,.068,.054)
rod(bob,dark,V(0,.17,0),V(0,.32,0),.009);rod(bob,new T.MeshBasicMaterial({color:0xff5620}),V(0,.26,0),V(0,.37,0),.019)
let line=rod(scene,thread,V(),V(0,1,0),.011,.008)
const gulls=[]
for(let i=0;i<9;i++){
 let bird=group(scene)
 for(let s of [-1,1]){let wing=new T.BufferGeometry();wing.setAttribute('position',new T.Float32BufferAttribute([0,0,0,s*.47,.17,0,s,.07,.2,s*.4,.125,.19,0,-.05,.24],3));wing.setIndex([0,1,3,3,1,2,0,3,4]);shape(bird,wing,dark)}
 gulls.push(bird)
}
// Nearby fishing buoys provide navigation references as the boat moves.
const [stoneMap,leafMap]=await Promise.all(['stone.jpg','leaves.jpg'].map(path=>loader.loadAsync(path)))
const island=group(scene,-6.1,0,-13.4)
let seed=372
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const paint=(c)=>mat(c,0x111111,10)
const plaster=paint(0xffedc8),tile=paint(0xae3820),timber=paint(0x673d29),glass=paint(0x233748),shutter=paint(0x31585a),linen=paint(0xffe9bd)
const stones=[0x746b63,0x8f8777,0xc1ab88,0x978977,0xbeb497].map(paint)
const shrub=[0x163e26,0x355f2a,0x59832d,0x89a339,0x919639,0x4f7626].map(paint)
const tiles=[0xcd4d22,0xbb361c,0xd05329,0xb83d22,0xe16a36].map(paint)
for(let m of [...stones,...shrub,plaster,tile,...tiles]){
 m.map=m.bumpMap=shrub.includes(m)?leafMap:stoneMap
 m.bumpScale=shrub.includes(m)?.044:stones.includes(m)?.14:.009
 if(m===plaster)m.color.multiplyScalar(1.28)
}
const leaves=paint(0x94b942)
let sprig=document.createElement('canvas')
sprig.width=sprig.height=128
let pen=sprig.getContext('2d')
for(let i=0;i<145;i++){
 let a=rand()*2*pi,d=rand()**.56*59
 pen.fillStyle=['#69833e','#859b53','#c6c58a','#f8f2ab','#ccd890'][i%5]
 pen.beginPath();pen.ellipse(64+d*C(a),64+d*S(a),3+rand()*6,1.8+rand()*3,a+rand()*.7,0,pi*2);pen.fill()
}
leaves.map=new T.CanvasTexture(sprig);leaves.alphaTest=.54
function choose(a){return a[Math.floor(rand()*a.length)]}
function stone(g,m,x,y,z,w,h,d,detail=0){
 let geo=new T.IcosahedronGeometry(1,detail),p=geo.attributes.position
 for(let j=0;j<p.count;j++){
 let a=p.getX(j),b=p.getY(j),c=p.getZ(j),f=1+.1*S(a*8+c*3)*S(b*7+a)
 p.setXYZ(j,a*f,b*f,c*f)
 }
 geo.computeVertexNormals()
 let o=shape(g,geo,m,x,y,z);o.rotation.set(rand()*.38,rand()*pi,rand()*.27);o.scale.set(w,h,d);return o
}
stone(island,stones[1],0,-.24,0,5.9,2.32,5.9,3)
rod(island,shrub[2],V(0,.8,0),V(0,1.83,0),5,3.95,48)
for(let j=0;j<112;j++){
 let a=j*2.4,l=4+rand()*2.1,w=.3+rand()*.96
 if(a%(pi*2)<.68&&a%(pi*2)>.135)continue
 stone(island,choose(stones),l*S(a),.04+(5.6-l)*.33,l*C(a),w,w*(.68+rand()*.6),w*.85,2)
}
for(let j=0;j<225;j++){
 let a=j*2.4,l=3.1+rand()*2.21;if(a%(pi*2)<.68&&a%(pi*2)>.135)continue
 stone(island,choose(shrub),l*S(a),1.75-(l-3.6)*.49,l*C(a),.23+rand()*.57,.22+rand()*.38,.29+rand()*.39,1)
}
for(let j=0;j<1250;j++){
 let a=j*2.4,l=3.05+rand()*2.35
 if(a%(pi*2)<.68&&a%(pi*2)>.135)continue
 let w=.26+rand()*.52
 let o=shape(island,new T.PlaneGeometry(w,w*.85),leaves,l*S(a),2.05-(l-3.6)*.49+rand()*.31,l*C(a));o.rotation.set(-rand()*1.85,rand()*pi,rand()*pi)
}
function tree(x,z,h){
 let root=group(island,x,1.48,z)
 rod(root,timber,V(),V(0,h*.78,0),.13,.03)
 for(let i=0;i<45;i++){
 let a=i*2.4,y=.2+.76*rand(),w=h*(.04+.056*S(y*pi))
 stone(root,shrub[Math.floor(rand()*3)],w*.65*S(a),y*h,w*.65*C(a),w*.83,w*1.67,w*.83,1)
 for(let k=0;k<4;k++){
  let o=shape(root,new T.PlaneGeometry(w*1.3,w*1.9),leaves,w*1.18*S(a+k),y*h,w*1.18*C(a+k))
  o.rotation.set(-rand(),a+k,rand()*.5-.25)
 }
 }
}
for(let [x,z,h] of [[-3.4,-.55,5.4],[-3.9,.31,4.1],[2.75,-2.4,4],[3.45,-1.72,3.3],[-2.9,1.32,3.9],[-2.1,-3,3.6]])tree(x,z,h)
function windowPane(g,x,y,z,scale=1){
 let a=group(g,x,y,z);a.scale.setScalar(scale)
 box(a,timber,0,0,0,.74,1.09,.1)
 box(a,glass,0,0,.058,.61,.96,.039)
 box(a,plaster,0,0,.085,.035,.95,.023);box(a,plaster,0,.1,.085,.65,.037,.02)
 box(a,timber,0,-.56,.09,.89,.09,.22)
 for(let sign of [-1,1]){
 box(a,shutter,.54*sign,0,.044,.3,1.05,.065)
 for(let j=0;j<5;j++)box(a,glass,.54*sign,j*.188-.38,.08,.26,.03,.01)
 }
}
function cottage(x,z,y,w,h,d,rot){
 let g=group(island,x,y,z);g.rotation.y=rot
 box(g,plaster,0,h/2,0,w,h,d)
 box(g,stones[1],0,.08,0,w+.08,.25,d+.08)
 for(let side of [-1,1]){
 let face=group(g,0,0,d*.5*side);face.rotation.y=side>0?0:pi
 for(let i of [-1,1])windowPane(face,i*w*.31,h-.86,0,.75)
 box(face,timber,0,.82,0,.83,1.67,.14)
 box(face,shutter,0,.79,.09,.67,1.56,.09)
 for(let i=0;i<4;i++)box(face,glass,0,.26+i*.32,.14,.49,.225,.015)
 ball(face,brass,.24,.86,.15,.05)
 let end=group(g,side*w*.5,0,0);end.rotation.y=side*pi/2
 windowPane(end,0,h-.87,0,.84)
 let tri=new T.BufferGeometry();tri.setAttribute('position',new T.Float32BufferAttribute([-d/2,h,0,d/2,h,0,0,h+d*.27,0],3));tri.computeVertexNormals();shape(end,tri,plaster)
 let roof=group(g,0,h+.27*d*.5,side*d*.25)
 roof.rotation.x=side*.5
 box(roof,tile,0,0,0,w+.55,.15,d*.58+.48)
 let l=d*.29+.23
 for(let i=0;i<w+.53;i+=.124){
 let dx=i-(w+.5)*.5
 rod(roof,choose(tiles),V(dx,.07,-l),V(dx,.07,l),.069,.067,7)
 }
 for(let j=-l;j<l;j+=.34)box(roof,tile,0,.12,j,w+.5,.016,.018)
 box(roof,timber,0,-.085,l*side,w+.58,.118,.085)
 }
 rod(g,tile,V(-w*.5-.28,h+d*.27+.09,0),V(w*.5+.28,h+d*.27+.09,0),.135)
 box(g,plaster,w*.31,h+.6,-.34,.46,1.48,.43)
 box(g,tile,w*.31,h+1.36,-.34,.56,.16,.56)
 return g
}
const villa=cottage(.96,.72,1.83,3.94,2.38,2.48,.19)
cottage(1.3,-1.54,1.82,2.56,3.18,1.99,-.18)
const mill=group(island,-1.39,1.86,-.45);mill.rotation.y=.34
rod(mill,plaster,V(),V(0,4.22,0),1.37,.98,36)
for(let y of [.22,2.84,4.22])rod(mill,timber,V(0,y,0),V(0,y+.11,0),y<1?1.42:1.15,y<1?1.42:1.15,32)
rod(mill,tile,V(0,4.31,0),V(0,5.4,0),1.35,.09,32)
for(let i=0;i<32;i++){let a=i*pi/16;rod(mill,choose(tiles),V(1.33*S(a),4.31,1.33*C(a)),V(0,5.43,0),.045,.02,6)}
windowPane(mill,0,2.07,1.16,.69)
rod(mill,timber,V(0,3.96,.8),V(0,3.96,1.73),.166)
const rotor=group(mill,0,3.96,1.68)
for(let j=0;j<4;j++){
 let wing=group(rotor);wing.rotation.z=j*pi/2
 box(wing,timber,0,1.31,0,.08,2.68,.086)
 box(wing,timber,.54,1.66,0,.042,1.9,.045)
 box(wing,linen,.29,1.77,-.016,.5,1.62,.022)
 for(let k=0;k<7;k++)box(wing,timber,.26,.76+k*.304,.025,.66,.032,.055)
}
ball(rotor,brass,0,0,.09,.19)
rotor.removeFromParent()
for(let i=0;i<125;i++){
 let a=i*2.4,l=5.7+rand()*1.34,w=.08+rand()*.38
 stone(island,choose(stones),l*S(a),.012,l*C(a),w,w*.85,w*1.26,1)
}
const dock=group(island,1.24,0,2.37);dock.rotation.y=.29
const level=j=>M(.54,2.024-M(0,j-7)*.145)
for(let j=0;j<28;j++){
 let h=level(j)
 box(dock,rand()<.5?bright:teak,0,h,j*.211,1.5,.13,.202)
 if(j%5===0)for(let side of [-1,1]){
 let x=side*.74;rod(dock,timber,V(x,-.23,j*.211),V(x,h+.44,j*.211),.104)
 rod(dock,rope,V(x,h+.23,j*.211),V(x,h+.34,j*.211),.114)
 if(j>0)curve(dock,rope,[V(x,level(j-5)+.31,(j-5)*.211),V(x,level(j-2.5)+.15,(j-2.5)*.211),V(x,h+.31,j*.211)],.022,9)
 }
}
for(let i=0;i<52;i++){
 let a=i*2.4,r=4+rand()*.5;if(a%(pi*2)<.68&&a%(pi*2)>.135)continue
 for(let k=0;k<5;k++)stone(island,rand()<.45?red:linen,r*S(a)+rand()*.26,1.82+rand()*.31,r*C(a),.059,.069,.059)
}
// Combine fixed architectural details by material.
function batch(root){
 root.updateWorldMatrix(true,true)
 let inv=root.matrixWorld.clone().invert(),parts=new Map()
 root.traverse(o=>{
 if(!o.isMesh)return
 let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 geo.applyMatrix4(inv.clone().multiply(o.matrixWorld))
 if(!o.material.map)geo.deleteAttribute('uv');else if(!geo.attributes.uv)geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2))
 if(!parts.has(o.material))parts.set(o.material,[])
 parts.get(o.material).push(geo)
 })
 root.clear()
 for(let [m,all] of parts){
 let mesh=shape(root,mergeGeometries(all),m)
 mesh.castShadow=mesh.receiveShadow=true
 }
}
batch(island);batch(rotor);mill.add(rotor)
rotor.position.applyAxisAngle(V(0,1,0),.34).add(mill.position)
rotor.scale.setScalar(.86);rotor.rotation.y=.34;island.add(rotor)
// Outboard, cooler, reserve fuel, life ring and navigation lights.
const navy=paint(0x182738),oilskin=paint(0xf4a226),blue=paint(0x345568),skin=paint(0xc3845c)
const motor=group(boat,0,.68,3.54)
box(motor,navy,0,-.31,0,.36,.97,.33)
box(motor,dark,0,.18,0,.54,.52,.59)
ball(motor,dark,0,.41,0,.27,.094,.295)
box(motor,red,0,.18,0,.551,.058,.601)
box(motor,ivory,0,.34,.301,.29,.04,.01)
box(boat,blue,-.62,.55,1.07,.64,.44,.79);box(boat,ivory,-.62,.8,1.07,.7,.099,.86)
box(boat,red,.65,.53,1.17,.36,.45,.54);box(boat,dark,.65,.78,1.17,.11,.085,.25)
const ring=group(boat,.45,.78,1.87);ring.rotation.x=-1.36
hoop(ring,red,0,0,0,.3,.084)
for(let j=0;j<4;j++){let part=shape(ring,new T.TorusGeometry(.3,.087,9,8,.32),ivory);part.rotation.z=j*pi/2}
for(let i of [-1,1]){
 let z=.68
 rod(boat,timber,V(i*1.22,.85,1.95),V(i*.87,.99,-1.54),.042)
 ball(boat,bright,i*.9,.97,-1.39,.077,.061,.43)
}
const angler=group(boat,.04,.32,.08)
function limb(a,b,r1,r2,m){rod(angler,m,V(...a),V(...b),r1,r2);ball(angler,m,...b,r2)}
for(let sign of [-1,1]){
 ball(angler,rubber,sign*.175,.071,-.064,.105,.089,.194)
 limb([sign*.17,.097,0],[sign*.135,.48,-.071],.086,.115,navy)
 limb([sign*.135,.48,-.071],[sign*.1,.86,.012],.115,.148,navy)
 limb([sign*.218,1.32,.018],[sign*.32,1.07,-.087],.108,.092,oilskin)
 limb([sign*.32,1.07,-.087],[sign===1?.37:.24,1.11,-.418],.092,.068,oilskin)
 ball(angler,skin,sign===1?.37:.24,1.11,-.458,.072,.07,.084)
}
ball(angler,navy,0,.88,0,.245,.189,.178)
rod(angler,oilskin,V(0,.81,0),V(0,1.35,0),.236,.258)
ball(angler,oilskin,0,1.34,0,.259,.128,.225)
ball(angler,oilskin,0,1.26,.165,.211,.18,.125)
for(let sign of [-1,1])rod(angler,navy,V(sign*.166,.95,.179),V(sign*.207,1.403,.13),.037)
ball(angler,skin,0,1.594,-.045,.141,.175,.147)
ball(angler,timber,0,1.631,.009,.147,.161,.139)
rod(angler,rope,V(0,1.684,-.025),V(0,1.71,-.025),.313,.303)
rod(angler,linen,V(0,1.698,-.025),V(0,1.835,-.025),.179,.138)
rod(angler,timber,V(0,1.702,-.025),V(0,1.749,-.025),.18,.17)
pole.removeFromParent();angler.removeFromParent();batch(boat);batch(angler);boat.add(angler);angler.add(pole)

const markers=[]
for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
 let x=86*i-19+12*S(j*37),z=j*78-39+12*C(i*43)
 let buoy=group(scene,x,0,z)
 rod(buoy,red,V(0,-.18,0),V(0,.33,0),.51,.42);rod(buoy,ivory,V(0,.33,0),V(0,.44,0),.42,.39)
 rod(buoy,red,V(0,.44,0),V(0,.98,0),.39,.15);rod(buoy,dark,V(0,.98,0),V(0,1.7,0),.037)
 ball(buoy,brass,0,1.72,0,.085)
 markers.push(buoy)
}
let X=0,Z=0,yaw=.48,look=innerWidth/innerHeight<.95?-.71:-.48,tilt=0,velocity=0,t=0,portrait=false
let quality=1,slow=0
function resize(){let a=innerWidth/innerHeight;portrait=a<.95;cam.aspect=a;cam.fov=portrait?67:55;cam.updateProjectionMatrix();r.setPixelRatio(min(devicePixelRatio,1.6,Math.sqrt(2000000/innerWidth/innerHeight))*quality);r.setSize(innerWidth,innerHeight,false)}
onresize=resize;resize()
let keys={},joyX=0,joyY=0,drag,stage='free',elapsed=0,biteAt,castAngle=0,castX=0,castZ=0,depth=12,toast=0
const dialog=document.querySelector('dialog'),hint=$('hint'),cast=$('cast')
let log=[]
try{log=JSON.parse(localStorage.padoLog||'[]')}catch{}
$('count').textContent=log.length
const species=[['전갱이',14,34],['고등어',22,48],['볼락',12,33],['참돔',27,74],['농어',34,95],['방어',43,112],['돌돔',23,61],['넙치',34,87]]
let ac,sound=false,amb
function beep(f,end,len=.24,delay=0){if(!sound)return
 let osc=ac.createOscillator(),g=ac.createGain(),at=ac.currentTime+delay
 osc.frequency.setValueAtTime(f,at);osc.frequency.exponentialRampToValueAtTime(end,at+len)
 g.gain.setValueAtTime(.074,at);g.gain.exponentialRampToValueAtTime(.0001,at+len)
 osc.connect(g).connect(ac.destination);osc.start(at);osc.stop(at+len)}
$('audio').onclick=()=>{
 if(!ac){ac=new AudioContext();let src=ac.createBufferSource(),buf=ac.createBuffer(1,4*ac.sampleRate,ac.sampleRate),data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=random()*2-1
 src.buffer=buf;src.loop=true;let f=ac.createBiquadFilter();f.frequency.value=520;amb=ac.createGain();src.connect(f).connect(amb).connect(ac.destination);src.start()}
 ac.resume();sound=!sound;amb.gain.value=sound?.12:0
 $('audio').ariaLabel=sound?'소리 끄기':'소리 켜기';$('wave').setAttribute('d',sound?'M16 9q3 3 0 6M19 6q6 6 0 12':'m16 10 5 5m0-5-5 5');beep(520,740)
}
function art(i){return '<span class="fish" style="background-position:'+((i%2)*100)+'% '+(Math.floor(i/2)*100/3)+'%"></span>'}
function modal(title,body){$('panel').innerHTML='<h2>'+title+'</h2>'+body;dialog.showModal();reset()}
$('help').onclick=()=>modal('조작법','<p><b>항해</b><br>W · S로 전진과 후진, A · D로 방향을 바꿔요. 방향키나 화면 왼쪽 조이스틱도 사용할 수 있어요.</p><p><b>둘러보기</b><br>좌우로 드래그하면 배 주위를 돌고, 위아래로 드래그하면 내려다보는 각도가 바뀌어요. 화면을 두 번 누르면 정면으로 돌아와요.</p><p><b>낚시</b><br>버튼이나 스페이스바로 찌를 던지고, 입질이 오면 3초 안에 같은 버튼으로 챔질하세요. 빨간 부표 근처에서 입질이 빨라져요.</p><small>수심에 따라 8종의 물고기가 나타나요. 어망은 이 브라우저에 저장돼요. · '+(r.backend.isWebGPUBackend?'WebGPU':'WebGL 2')+'</small>')
$('bag').onclick=()=>modal('어망 · '+log.length+'마리',log.length?'<p>발견한 어종 '+new Set(log.map(f=>f.id)).size+' / 8　 최장 '+log.reduce((a,b)=>M(a,b.cm),0)+' cm</p>'+species.map(([name],i)=>{let fish=log.filter(f=>f.id===i);return fish.length?'<article>'+art(i)+name+'　'+fish.length+'마리<b>'+fish.reduce((a,b)=>M(a,b.cm),0)+' cm</b></article>':''}).join('')+'<small>어종별로 가장 큰 물고기를 표시해요.</small>':'<p>아직 잡은 물고기가 없어요.<br>바다에 낚싯줄을 던져 보세요.</p>')
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
function reset(){keys={};drag=null;joyX=joyY=0;$('stick').firstElementChild.style.transform=''}
onblur=reset
onkeydown=e=>{if(dialog.open)return;if(e.code==='Space'){e.preventDefault();if(!e.repeat)act()}else keys[e.code]=1}
onkeyup=e=>delete keys[e.code]
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,look,tilt]}
canvas.onpointermove=e=>{if(drag&&stage==='free'){look=drag[2]-(e.clientX-drag[0])*.004;tilt=cap(drag[3]+(e.clientY-drag[1])*.002,-.41,.57)}}
canvas.onlostpointercapture=()=>drag=null
canvas.ondblclick=()=>look=tilt=0
const stick=$('stick')
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{if(!stick.hasPointerCapture(e.pointerId))return;let rect=stick.getBoundingClientRect(),x=e.clientX-rect.x-rect.width/2,y=e.clientY-rect.y-rect.height/2,k=M(28,Math.hypot(x,y));joyX=x/k;joyY=-y/k;stick.firstElementChild.style.transform='translate('+joyX*27+'px,'+(-joyY*27)+'px)'}
stick.onlostpointercapture=reset
function change(s,label,msg=''){stage=s;elapsed=0;$('label').textContent=label;hint.textContent=msg;cast.classList.toggle('bite',stage==='bite')}
function stop(msg){change('free','낚시 던지기',msg);toast=3.2}
function act(){
 if(stage==='free'){
 velocity=0;castAngle=yaw+look+(portrait?.17:.37);castX=X+S(castAngle)*9;castZ=Z-C(castAngle)*9
 if(Math.hypot(castX-island.position.x,castZ-island.position.z)<7.4){
 castAngle=Math.atan2(X-island.position.x,island.position.z-Z)
 let offset=Math.atan2(S(castAngle-yaw-look),C(castAngle-yaw-look))
 castAngle-=Math.sign(offset)*min(1.34,Math.abs(offset))
 castX=X+S(castAngle)*7;castZ=Z-C(castAngle)*7
 }
 biteAt=2.8+random()*3.1;if(markers.some(b=>Math.hypot(b.position.x-X,b.position.z-Z)<17))biteAt*=.64
 change('cast','줄 감기','입질을 기다리는 중…');beep(580,92,.5)
 }else if(stage==='bite'){
 let pool=depth<15?[0,0,1,2,2,6]:depth<27?[1,2,3,4,6,7]:[3,4,5,5,7]
 let id=pool[Math.floor(random()*pool.length)], [name,lo,hi]=species[id],cm=+(lo+(hi-lo)*random()).toFixed(1)
 log.push({id,cm});$('count').textContent=log.length
 try{localStorage.padoLog=JSON.stringify(log)}catch{}
 stop(name+'　'+cm+' cm  ·  낚시 성공!');hint.insertAdjacentHTML('afterbegin',art(id));beep(650,830);beep(990,1180,.36,.14)
 }else stop('낚싯줄을 감았어요')
}
cast.onclick=act
const ctx=$('compass').getContext('2d')
function compass(angle){
 let deg=angle*180/pi
 ctx.clearRect(0,0,680,130);ctx.textAlign='center';ctx.font='600 27px Arial'
 for(let i=Math.floor(deg/5)*5-50;i<=deg+50;i+=5){
  let x=340+(i-deg)*7.7;ctx.fillStyle='rgba(255,255,245,'+cap((337-Math.abs(x-340))/115,0,.94)+')'
  ctx.fillRect(x-1,49,2,i%15?10:20)
  if(i%15===0)ctx.fillText(['N','NE','E','SE','S','SW','W','NW'][((i/45)%8+8)%8]??((i%360+360)%360),x,34)
 }
 ctx.fillStyle='#ffd187';ctx.beginPath();ctx.moveTo(340,73);ctx.lineTo(331,90);ctx.lineTo(349,90);ctx.fill()
}
let last=performance.now(),tick=last
function update(){
 let now=performance.now(),delta=min(1,(now-tick)/1000);tick=now
 if(dialog.open||document.hidden)return
 elapsed+=delta
 if(stage==='free'){
 if(toast>0&&(toast-=delta)<=0)hint.textContent=''
 }else if(stage==='cast'&&elapsed>=biteAt){change('bite','챔질하기','입질!  지금 당기세요');beep(850,1260);beep(850,1260,.28,.16)}
 else if(stage==='bite'&&elapsed>3)stop('물고기가 달아났어요')
}
setInterval(update,40)
function frame(now){
 let dt=cap((now-last)/1000,0,.22);last=now
 if(dialog.open||document.hidden)return
 if(dt>.05&&quality>.71){if(++slow>6){quality*=.84;resize();slow=0}}else slow=M(0,slow-1)
 t+=dt;clock.value=t
 if(sound)amb.gain.value=.12+.046*S(t*1.63)+.009*Math.abs(velocity)
 let turn=(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0)+joyX
 let thrust=(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0)+joyY
 if(stage==='free'){
 if((turn||thrust)&&!drag)look*=Math.exp(-dt*4)
 yaw+=turn*dt*.76;velocity+=((thrust>0?6:2.6)*thrust-velocity)*dt*1.54
 X+=S(yaw)*velocity*dt;Z-=C(yaw)*velocity*dt
 let dx=X-island.position.x,dz=Z-island.position.z,rad=Math.hypot(dx,dz)
 if(rad<9.4){X=island.position.x+dx*9.4/rad;Z=island.position.z+dz*9.4/rad;velocity*=.45}
 }
 depth=20.4-8*C(X*.036+Z*.024)+6*S(Z*.028-X*.008)
 $('depth').textContent=depth.toFixed(1);$('speed').textContent=(Math.abs(velocity)*1.944).toFixed(1)
 $('place').textContent=depth<15?'풍차섬':depth<27?'등대 앞바다':'푸른 여울'
 let minutes=(952+Math.floor(t/60))%1440;$('hour').textContent=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
 let angle=yaw+look;compass(angle)
 island.position.set(-6.1+Math.round((X+6.1)/106)*106,0,-13.4+Math.round((Z+13.4)/106)*106)
 center.value.set(island.position.x,island.position.z)
 island.visible=Math.hypot(X-island.position.x,Z-island.position.z)<50
 rotor.rotation.z=t*.22
 sun.target.position.set(X,0,Z-6);sun.position.copy(sun.target.position).add(V(21,33,-14))

 axis.value.set(-S(yaw),C(yaw));boatPos.value.set(X,Z);drive.value=Math.abs(velocity)/6
 water.position.set(X,0,Z);let bobY=waterHeight(X,Z,t)*.69
 boat.position.set(X,bobY,Z);boat.rotation.set(.019*S(t*1.56)+velocity*.005,-yaw,.022*S(t*1.1),'YXZ')
 const behind=(island.position.z-Z)*C(angle)-(island.position.x-X)*S(angle)
 const sideDist=Math.abs((island.position.x-X)*C(angle)+(island.position.z-Z)*S(angle))
 const avoid=cap((behind-4)/4,0,1)*cap((23-behind)/6,0,1)*cap((10-sideDist)/6,0,1)
 const pitch=M(pi/4-tilt-.027,.15+avoid*.79),zoom=portrait?20.2:23.3
 const follow=zoom*C(pitch)-4.35
 cam.position.set(X-S(angle)*follow,zoom*S(pitch)+.51+bobY*.33,Z+C(angle)*follow)
 cam.rotation.set(-pitch,-angle,0,'YXZ');sky.position.copy(cam.position)
 const isOut=stage!=='free',arc=stage==='cast'?S(min(1,elapsed/.64)*pi):0
 angler.rotation.y=isOut?yaw-castAngle:0
 pole.position.set(.35,1.11+.018*S(t*1.6),-.466)
 pole.rotation.set(-.82+arc*1.16+(isOut?-.39:0)+.016*S(t*1.8)+(stage==='bite'?.13*S(t*20):0),isOut?-.21:-.72,0,'YXZ')
 line.visible=bob.visible=isOut
 if(isOut){
 bob.scale.setScalar(1.55);let u=stage==='cast'?min(elapsed/.68,1):1
 bob.position.set(X+(castX-X)*u,waterHeight(castX,castZ,t)+arc*2.25+1-u-(stage==='bite'?.15+.09*S(t*18):0),Z+(castZ-Z)*u)
 let tip=shaft.localToWorld(V(0,2.85,-.027)),end=bob.position.clone().add(V(0,.52,0))
 line.position.lerpVectors(tip,end,.5);line.scale.y=end.distanceTo(tip);line.quaternion.setFromUnitVectors(V(0,1,0),end.sub(tip).normalize())
 lure.value.set(castX,castZ)
 }else lure.value.set(X-99,Z-99)
 markers.forEach(b=>{let p=b.position;p.x-=602*Math.round((p.x-X)/602);p.z-=546*Math.round((p.z-Z)/546);p.y=waterHeight(p.x,p.z,t);b.rotation.z=.095*S(p.x+t*2);b.visible=p.distanceTo(cam.position)<180&&Math.hypot(p.x-island.position.x,p.z-island.position.z)>10&&p.distanceTo(cam.position)>3.9})
 gulls.forEach((g,i)=>{let a=t*.032+i*.065-.28;g.position.set(X+S(a)*86,10+3*S(i*5.3)+1.3*C(i+t*.8),Z-85*C(a));g.rotation.y=-a-.69;g.rotation.z=.22*S(i+t);g.children.forEach((w,j)=>w.rotation.z=(j?1:-1)*.29*S(t*4.5+i))})
 r.render(scene,cam);if($('loading').style.display!=='none')$('loading').style.display='none'
}
r.setAnimationLoop(frame)
