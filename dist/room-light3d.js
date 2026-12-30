// v130 햇살 로우폴리: one place for the lights, soft shadows, corner shading and colour of every 3D canvas.
// scene3d.js owns the renderers and scenes; they pass through softRenderer() and addLights().
import * as T from './vendor/three.module.js';

/* ---------- looks ---------- */
export const LOOKS={
 day:{sky:'#f6f8ff',ground:'#e2c6b4',hemi:1.95,sun:'#fff3e6',sunI:2,fill:'#dbe6ff',fillI:.5,beam:'#fff0d4',beamI:5.4,warmI:0,exposure:1.13,sat:1.2,con:1.1,ao:1.05,aoTint:[.66,.44,.40],bleed:.5,bloom:.14,lift:[.008,.005,.004]},
 // Awake at night the lamps are on; only a sleeping night (asleep) is dark.
 night:{sky:'#eceaf4',ground:'#c9a68f',hemi:2,sun:'#fff1e4',sunI:1.35,fill:'#8f8fd0',fillI:.5,beam:'#b9ccff',beamI:2.2,warm:'#ffd6a4',warmI:1,exposure:1.13,sat:1.2,con:1.06,ao:1,aoTint:[.40,.28,.46],bleed:.7,bloom:.5,lift:[.012,.008,.022]},
 asleep:{sky:'#a9a6d8',ground:'#8a666c',hemi:1.2,sun:'#b3b6ec',sunI:.55,fill:'#8f8fd0',fillI:.35,beam:'#b9ccff',beamI:2.2,warmI:1,exposure:1.12,sat:1.12,con:1.06,ao:1.1,aoTint:[.40,.28,.46],bleed:.7,bloom:.5,lift:[.012,.008,.022]}
};
// What the room should look like now. dim is below 1 while every cat sleeps; the sleeping night is already dark, so it dims less.
export function roomLook({night=false,clear=false,dim=1}={}){
 const L=LOOKS[!night?'day':dim<1?'asleep':'night'],k=dim<1?(night?.8:.6):1,cloudy=!clear&&!night;
 return {...L,hemi:L.hemi*k*(cloudy?1.08:1),sunI:L.sunI*k*(cloudy?.85:1),fillI:L.fillI*k,beam:night&&dim<1?'#8fb4ff':L.beam,beamI:clear?(night&&dim<1?9:L.beamI*k):0,warmI:L.warmI*(dim<1?(night&&clear?.2:.6):1)};
}

/* ---------- picture quality ---------- */
// 3 full, 2 smaller canvas, 1 simple shadows without the screen effects, 0 plain drawing for old graphics chips.
export const QUALITY=[{ratio:1.25,post:false,ao:false,bloom:false,samples:0},{ratio:1.25,post:true,ao:false,bloom:false,samples:2},{ratio:1.5,post:true,ao:true,bloom:true,samples:4},{ratio:2,post:true,ao:true,bloom:true,samples:4}];
let level=QUALITY.length-1;
export const lightQuality=()=>level;
export function lowerQuality(steps=1){level=Math.max(0,level-steps);return level;}
// Watches the time between room frames and says how many steps to lower. The room loop aims for 25-33 ms.
// It takes the middle value, so a single hitch (new furniture, a dialog opening) never lowers the picture.
export function createFrameWatch({slow=50,verySlow=95,skip=20,count=24}={}){
 let wait=skip,times=[];
 return ms=>{if(!(ms>0)||ms>2000){times=[];return 0;}// back from a hidden tab
  if(wait>0){wait--;return 0;}if(times.push(ms)<count)return 0;const middle=times.sort((a,b)=>a-b)[count>>1];times=[];if(middle<=slow)return 0;wait=skip;return middle>verySlow?2:1;};
}

/* ---------- soft shadows + the sunbeam through the window ---------- */
const SPAN=20,DEPTH=34;// the shadow cameras below cover this many metres
const WINDOW={x:-2.65,y:2.1,z:-3.37,halfW:.93,halfH:.86};// opening built by scene3d.js / nooks3d.js
const f=(n,d=3)=>n.toFixed(d);
// shadow radius picks the cost: 2 soft (wider further from the object), 1 simple, 0 no shadow.
T.ShaderChunk.shadowmap_pars_fragment+=`
#ifdef USE_SHADOWMAP
float roomNoise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float roomShadow(sampler2D m,vec2 size,float strength,float bias,float radius,vec4 c){
 if(radius<.5)return 1.;
 c.xyz/=c.w;c.z+=bias;if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.;
 float a0=roomNoise(gl_FragCoord.xy)*6.2831853,pen=.07/${f(SPAN,1)},s=0.;
 if(radius<1.5){
  for(int i=0;i<6;i++){float r=sqrt((float(i)+.5)/6.)*pen,a=a0+float(i)*2.39996;s+=step(c.z-.0004,unpackRGBAToDepth(texture2D(m,c.xy+vec2(cos(a),sin(a))*r)));}
  return mix(1.,s/6.,strength);
 }
 float zb=0.,nb=0.;
 for(int i=0;i<10;i++){float r=sqrt((float(i)+.5)/10.)*${f(1.2/SPAN,4)},a=a0+float(i)*2.39996,d=unpackRGBAToDepth(texture2D(m,c.xy+vec2(cos(a),sin(a))*r));if(d<c.z-.0022){zb+=d;nb+=1.;}}
 // Contact shadows are too thin for the search above, so look once more close by before calling it lit.
 if(nb<.5){for(int i=0;i<4;i++){float a=a0+float(i)*1.5707963,d=unpackRGBAToDepth(texture2D(m,c.xy+vec2(cos(a),sin(a))*${f(.03/SPAN,5)}));if(d<c.z-.0006){zb+=d;nb+=1.;}}if(nb<.5)return 1.;}
 pen=clamp((c.z-zb/nb)*${f(DEPTH*.17)},.022,.62)/${f(SPAN,1)};
 for(int i=0;i<24;i++){float r=sqrt((float(i)+.5)/24.)*pen,a=a0+float(i)*2.39996;s+=step(c.z-pen*${f(SPAN*.024/DEPTH,5)},unpackRGBAToDepth(texture2D(m,c.xy+vec2(cos(a),sin(a))*r)));}
 return mix(1.,s/24.,strength);
}
#define getShadow roomShadow
#endif
`;
// Only the room has a third directional light. It is lit where its ray passes the window panes, and nowhere else.
{const call='getDirectionalLightInfo( directionalLight, directLight );';
 T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace(call,call+`
 #if NUM_DIR_LIGHTS > 2 && UNROLLED_LOOP_INDEX == 1
 if(directLight.visible){vec3 wp=(inverse(viewMatrix)*vec4(-vViewPosition,1.)).xyz,dl=normalize((inverse(viewMatrix)*vec4(directLight.direction,0.)).xyz);
  float t=(${f(WINDOW.z,2)}-wp.z)/dl.z;vec2 h=wp.xy+dl.xy*t-vec2(${f(WINDOW.x,2)},${f(WINDOW.y,2)}),open=vec2(${f(WINDOW.halfW,2)},${f(WINDOW.halfH,2)});float e=.012+.018*t;
  vec2 m=1.-smoothstep(open-e,open+e,abs(h)),bar=smoothstep(vec2(.045)-e*.6,vec2(.045)+e,abs(h));
  directLight.color*=t<.05?0.:m.x*m.y*bar.x*bar.y;if(directLight.color.r<=0.)directLight.visible=false;}
 #endif
 if(dot(geometryNormal,directLight.direction)<=0.)directLight.visible=false;// faces away: skip the shadow lookup
 `);}

/* ---------- shaft of light through the window ---------- */
// Sunlight by day and moonlight on a sleeping night, seen in the air: one soft beam from the window to the
// floor, slanting down to the left from the side where the sun and moon are drawn. They are glow only: no shadows, no depth and never tappable.
const RAY=new T.Vector3(.6,-3.4,8.2),FLOOR=.08;
export function shaftLook({night=false,clear=false,dim=1}={}){
 if(!clear||night&&dim>=1)return null;
 return night?{color:'#86a8f0',strength:.46}:{color:'#fff0bd',over:true,strength:dim<1?.5:.72};
}
const land=(p,part=1)=>p.clone().addScaledVector(RAY,(p.y-FLOOR)/-RAY.y*part);
// The beam is drawn as one soft volume: each pixel adds up the light its view ray crosses between the window and
// the floor, so there are no hard faces or stripes. Coordinates are "where on the window did this light come in".
const SOFT=.16;
const SHAFT_VERT='varying vec3 vWorld;void main(){vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const SHAFT_FRAG=`varying vec3 vWorld;uniform vec3 color;uniform float strength;
const vec3 W=vec3(${f(WINDOW.x)},${f(WINDOW.y)},${f(WINDOW.z)}),R=vec3(${f(RAY.x)},${f(RAY.y)},${f(RAY.z)});const vec2 OPEN=vec2(${f(WINDOW.halfW)},${f(WINDOW.halfH)});
vec3 beam(vec3 p){float t=(p.z-W.z)/R.z;return vec3(p.x-W.x-R.x*t,p.y-W.y-R.y*t,t);}
void clip(float a,float d,float lo,float hi,inout float s0,inout float s1){if(abs(d)<1e-5){if(a<lo||a>hi)s1=-1.;return;}float u=(lo-a)/d,v=(hi-a)/d;s0=max(s0,min(u,v));s1=min(s1,max(u,v));}
void main(){vec3 dir=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]),o=beam(vWorld),d=beam(vWorld+dir)-o;float s0=-.05,s1=40.;
 clip(o.x,d.x,-OPEN.x-${f(SOFT)},OPEN.x+${f(SOFT)},s0,s1);clip(o.y,d.y,-OPEN.y-${f(SOFT)},OPEN.y+${f(SOFT)},s0,s1);clip(o.z,d.z,0.,2.,s0,s1);clip(vWorld.y,dir.y,${f(FLOOR)},9.,s0,s1);
 if(s1<=s0)discard;float ds=(s1-s0)/16.,sum=0.;
 for(int i=0;i<16;i++){float s=s0+ds*(float(i)+.5);vec3 b=o+d*s;vec2 e=1.-smoothstep(OPEN-${f(SOFT)},OPEN+${f(SOFT)},abs(b.xy)),bar=.72+.28*smoothstep(vec2(0.),vec2(.2),abs(b.xy));
  float y=vWorld.y+dir.y*s,along=clamp((W.y+b.y-y)/(W.y+b.y-${f(FLOOR)}),0.,1.);sum+=e.x*e.y*bar.x*bar.y*(1.-along)*(1.-.35*along)*ds;}
 gl_FragColor=vec4(color,strength*(1.-exp(-sum*.75)));
#include <colorspace_fragment>
}`;
function createShafts(){
 const glow={blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,transparent:true,depthWrite:false,toneMapped:false};
 // Hull of the beam: the window opening (with its soft rim) and where it lands on the floor.
 const {x,y,z,halfW,halfH}=WINDOW,near=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sy])=>new T.Vector3(x+sx*(halfW+SOFT),y+sy*(halfH+SOFT),z+.04)),far=near.map(p=>land(p)),v=[...near,...far];
 const faces=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]],pos=[],mid=v.reduce((a,p)=>a.add(p),new T.Vector3()).divideScalar(8);
 for(const q of faces)for(const t of [[0,1,2],[0,2,3]]){const [a,b,c]=t.map(i=>v[q[i]]),out=b.clone().sub(a).cross(c.clone().sub(a)).dot(a.clone().sub(mid))>0;for(const p of out?[a,b,c]:[a,c,b])pos.push(p.x,p.y,p.z);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 const rays=new T.Mesh(g,new T.ShaderMaterial({vertexShader:SHAFT_VERT,fragmentShader:SHAFT_FRAG,uniforms:{color:{value:new T.Color()},strength:{value:0}},side:T.FrontSide,...glow}));
 const group=new T.Group();group.name='window-light';group.add(rays);group.visible=false;
 rays.frustumCulled=false;rays.renderOrder=5;rays.raycast=()=>{};
 group.userData.paint=look=>{rays.material.blendDst=look.over?T.OneMinusSrcAlphaFactor:T.OneFactor;rays.material.uniforms.color.value.set(look.color);rays.material.uniforms.strength.value=look.strength;};
 return group;
}

/* ---------- lights ---------- */
export function addLights(scene,shadows=false,room=false){
 const a=new T.HemisphereLight('#ffffff','#999999',1),d=new T.DirectionalLight('#ffffff',1),fill=new T.DirectionalLight('#ffffff',1);
 const cast=(light,size)=>{light.castShadow=true;light.shadow.mapSize.set(size,size);Object.assign(light.shadow.camera,{left:-SPAN/2,right:SPAN/2,top:SPAN/2,bottom:-SPAN/2,near:.1,far:DEPTH+.1});light.shadow.normalBias=.03;light.shadow.bias=-.0006;};
 d.position.set(3.4,9.5,7.2);fill.position.set(-5,3.5,5);if(shadows)cast(d,2048);scene.add(a,d,fill);
 const L=scene.userData.light={a,d,fill,room,look:null,beam:null,warm:[]};
 if(room){
  const {x,y,z}=WINDOW,beam=L.beam=new T.DirectionalLight('#ffffff',0);beam.position.set(x-RAY.x,y-RAY.y,z-RAY.z);beam.target.position.set(x,y,z);cast(beam,1024);beam.shadow.normalBias=.045;scene.add(beam,beam.target);
  // Night lights: the whole room, the fire, the tree. They stay in the scene (at 0 by day) so materials are not rebuilt at dusk.
  for(const [color,distance]of [['#ffb870',9],['#ff9040',7],['#ffc27a',7]]){const p=new T.PointLight(color,0,distance,1.5);scene.add(p);L.warm.push(p);}
  L.shafts=createShafts();scene.add(L.shafts);
 }
 setLook(scene,room?roomLook({clear:true}):{...LOOKS.day,sunI:LOOKS.day.sunI*1.05});return {ambient:a,sun:d};
}
function setLook(scene,look){
 const L=scene.userData.light;L.look=look;L.a.color.set(look.sky);L.a.groundColor.set(look.ground);L.a.intensity=look.hemi;L.d.color.set(look.sun);L.d.intensity=look.sunI;L.fill.color.set(look.fill);L.fill.intensity=look.fillI;
 if(L.beam){L.beam.color.set(look.beam);L.beam.intensity=look.beamI;L.warm[0]?.color.set(look.warm||'#ffb870');}
}
// fire / tree: world positions of a lit fireplace and Christmas tree, or null when the room has none.
export function updateRoomLight(scene,{night,clear,dim,centerX=0,fire=null,tree=null,window:shown=true}){
 const L=scene?.userData.light;if(!L?.room)return;const key=[night,clear,dim<1].join();if(L.key!==key){L.key=key;setLook(scene,roomLook({night,clear,dim}));const rays=shaftLook({night,clear,dim});L.shafts.userData.lit=!!rays;if(rays)L.shafts.userData.paint(rays);}
 L.shafts.visible=L.shafts.userData.lit&&shown;
 const [whole,hearth,lit]=L.warm,k=L.look.warmI;whole.position.set(centerX-.3,2.9,2.8);whole.intensity=(fire||tree?9:14)*k;
 hearth.intensity=fire?6*k:0;if(fire)hearth.position.copy(fire);lit.intensity=tree?7*k:0;if(tree)lit.position.copy(tree);
}
// The chosen lamp shines while the cats sleep: its shade lights up and a soft warm halo surrounds it.
export const LAMP={glow:1.15,halo:.55,size:2.1,point:16};
let haloMap=null;
function halo(){if(!haloMap){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);haloMap=new T.CanvasTexture(c);}return haloMap;}
export function lampShine(model,on){
 if(!model)return;let L=model.userData.shine;
 if(!L){const parts=[],at=new T.Box3();model.updateWorldMatrix(true,true);model.traverse(o=>{if(o.isMesh&&o.name==='lamp-glow'){const base=o.material.userData.base,own=o.material=o.material.clone();own.userData={glowReady:true};parts.push({own,color:base?new T.Color(base.color):own.color.clone(),emissive:base?new T.Color(base.emissive):own.emissive.clone(),k:own.emissiveIntensity});at.expandByObject(o);}});
  if(!parts.length){model.userData.shine={parts};return;}
  const s=new T.Sprite(new T.SpriteMaterial({map:halo(),color:'#ffc877',transparent:true,opacity:LAMP.halo,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));s.position.copy(model.worldToLocal(at.getCenter(new T.Vector3())));s.scale.setScalar(LAMP.size/model.scale.x);s.raycast=()=>{};s.renderOrder=6;model.add(s);L=model.userData.shine={parts,s};}
 if(!L.s||L.on===on)return;L.on=on;L.s.visible=on;
 for(const p of L.parts){if(on){p.own.color.copy(p.color).multiplyScalar(.35);p.own.emissive.copy(p.color).lerp(new T.Color('#ffd58a'),.55);p.own.emissiveIntensity=LAMP.glow;}else{p.own.color.copy(p.color);p.own.emissive.copy(p.emissive);p.own.emissiveIntensity=p.k;if(p.k>0&&p.emissive.getHex()){p.own.color.multiplyScalar(p.k>=.85?0:.3);p.own.emissive.multiplyScalar(.62);}}}
}

// The view outside the window has its own daylight, so the room lights do not touch it.
const flat=new Map();
export function unlit(group){group.traverse(o=>{if(!o.isMesh||o.material.isMeshBasicMaterial)return;const key=o.material.color.getHexString();if(!flat.has(key))flat.set(key,new T.MeshBasicMaterial({color:o.material.color.clone().multiplyScalar(1.05)}));o.material=flat.get(key);o.castShadow=false;});}

/* ---------- screen effects ---------- */
const VERT='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const NOISE='float n1(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
// Corner shading, half size: darkens creases (small radius) and under furniture (large radius), and picks up nearby colour.
const AO=`varying vec2 vUv;uniform sampler2D tD,tC;uniform vec2 res,ext;uniform float zr;${NOISE}
vec3 P(vec2 u){return vec3((u-.5)*ext,-texture2D(tD,u).x*zr);}
void main(){if(texture2D(tD,vUv).x>=.9999){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 vec2 e=1./res;vec3 p=P(vUv),r=P(vUv+vec2(e.x,0.))-p,l=p-P(vUv-vec2(e.x,0.)),u=P(vUv+vec2(0.,e.y))-p,b=p-P(vUv-vec2(0.,e.y));
 vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));float a0=n1(gl_FragCoord.xy)*6.2831853,j=n1(gl_FragCoord.yx+7.),o=0.;vec3 c=vec3(0.);
 for(int k=0;k<2;k++){float R=k==0?.34:1.25,w=0.;vec3 cc=vec3(0.);
  for(int i=0;i<12;i++){float q=(float(i)+j)/12.,a=a0+float(i)*2.39996+float(k);vec2 s=vUv+vec2(cos(a),sin(a))*R*q/ext;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.||texture2D(tD,s).x>=.9999)continue;
   vec4 cs=texture2D(tC,s);vec3 v=P(s)-p;float vv=dot(v,v),g=max(0.,R*R-vv)/(R*R);g=g*g*max(0.,(dot(v,N)-.02)/sqrt(vv+.0004));w+=g;cc+=min(cs.rgb/max(cs.a,.01),vec3(4.))*g;}
  o+=w/12.*(k==0?1.5:1.9);c+=cc/12.*(k==0?.6:1.);}
 gl_FragColor=vec4(c,clamp(1.-o,0.,1.));}`;
const BLUR=`varying vec2 vUv;uniform sampler2D tA,tD;uniform vec2 dir;uniform float zr;void main(){float d0=texture2D(tD,vUv).x*zr,w=0.;vec4 s=vec4(0.);
 for(int i=-4;i<=4;i++){vec2 u=vUv+dir*float(i);float k=exp(-float(i*i)/9.)*exp(-abs(texture2D(tD,u).x*zr-d0)*9.);s+=texture2D(tA,u)*k;w+=k;}gl_FragColor=s/w;}`;
const BRIGHT=`varying vec2 vUv;uniform sampler2D tC;uniform vec2 dir;void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)c+=max(vec3(0.),min(texture2D(tC,vUv+vec2(x,y)*dir).rgb,vec3(4.))-.82);gl_FragColor=vec4(c/9.,1.);}`;
const GLOW=`varying vec2 vUv;uniform sampler2D tC;uniform vec2 dir;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/15.);c+=texture2D(tC,vUv+dir*float(i)).rgb*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`;
const FINISH=`varying vec2 vUv;uniform sampler2D tC,tA,tB,tD;uniform vec2 half2;uniform float zr,exposure,sat,con,ao,bleed,bloom;uniform vec3 aoTint,lift;uniform vec4 back;
vec3 neutral(vec3 c){float s=.76,d=.24,x=min(c.r,min(c.g,c.b));c-=x<.08?x-6.25*x*x:.04;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float q=1.-d*d/(p+d-s);c*=q/p;return mix(c,vec3(q),1.-1./(.15*(p-q)+1.));}
void main(){vec4 s=texture2D(tC,vUv);float A=s.a;vec3 c=s.rgb/max(A,.001);const vec3 W=vec3(.2126,.7152,.0722);
 if(ao>0.){float d0=texture2D(tD,vUv).x*zr,w=0.;vec4 a=vec4(0.);
  for(int i=0;i<4;i++){vec2 u=vUv+(vec2(mod(float(i),2.),floor(float(i)/2.))-.5)*half2;float k=1./(.02+abs(texture2D(tD,u).x*zr-d0));a+=texture2D(tA,u)*k;w+=k;}
  a/=w;float o=pow(smoothstep(.12,.86,a.a),ao),L=dot(c,W);vec3 own=c/max(L,.02);own/=max(max(own.r,own.g),max(own.b,1.));c=c*mix(aoTint,vec3(1.),o)*mix(.72,1.,o)+own*a.rgb*bleed*.55;}
 if(bloom>0.)c+=texture2D(tB,vUv).rgb*bloom;
 c=neutral(c*exposure+lift);float L=dot(c,W),hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b));c=max(vec3(0.),mix(vec3(L),c,1.+(sat-1.)*(1.-.5*(hi-lo)/max(hi,.001))));
 c=clamp(mix(vec3(.5),pow(c,vec3(1./2.2)),con),0.,1.);gl_FragColor=vec4(c*A+back.rgb*back.a*(1.-A),A+back.a*(1.-A));}`;
let screen=null;
function screenKit(){
 if(screen)return screen;const quad=new T.Mesh(new T.PlaneGeometry(2,2)),scene=new T.Scene();quad.frustumCulled=false;scene.add(quad);
 return screen={quad,scene,camera:new T.OrthographicCamera(-1,1,1,-1,0,1)};
}
const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader:VERT,fragmentShader,uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,value])=>[k,{value}])),depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false});

// Wraps renderer.render(scene,camera). Everything else about the renderer (size, picking, toDataURL) stays the same.
export function softRenderer(r){
 const draw=r.render.bind(r),size=new T.Vector2(),clear=new T.Color(),hidden=[];let targets=null,mats=null,applied=-1,ratio=0,checked=false;
 r.shadowMap.type=T.PCFShadowMap;r.toneMapping=T.NeutralToneMapping;
 const target=(w,h,o={})=>new T.WebGLRenderTarget(Math.max(1,w),Math.max(1,h),{type:T.HalfFloatType,...o});
 function prepare(w,h,q){
  if(targets?.w===w&&targets.h===h&&targets.q===q)return;if(targets)for(const t of targets.list)t.dispose();
  const hw=Math.ceil(w/2),hh=Math.ceil(h/2),bw=Math.ceil(w/4),bh=Math.ceil(h/4),t=targets={w,h,q,main:target(w,h,{samples:q.samples})};t.list=[t.main];
  if(q.ao){t.main.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);t.list.push(t.a=target(hw,hh),t.a2=target(hw,hh));}if(q.bloom)t.list.push(t.b=target(bw,bh),t.b2=target(bw,bh));
  mats??={ao:pass(AO,{tD:null,tC:null,res:new T.Vector2(),ext:new T.Vector2(),zr:1}),blur:pass(BLUR,{tA:null,tD:null,dir:new T.Vector2(),zr:1}),bright:pass(BRIGHT,{tC:null,dir:new T.Vector2()}),glow:pass(GLOW,{tC:null,dir:new T.Vector2()}),
   finish:pass(FINISH,{tC:null,tA:null,tB:null,tD:null,half2:new T.Vector2(),zr:1,exposure:1,sat:1,con:1,ao:0,bleed:0,bloom:0,aoTint:new T.Vector3(),lift:new T.Vector3(),back:new T.Vector4()})};
 }
 function run(m,uniforms,to){for(const [k,v]of Object.entries(uniforms)){const u=m.uniforms[k];if(Array.isArray(v))u.value.set(...v);else u.value=v;}const kit=screenKit();kit.quad.material=m;r.setRenderTarget(to);draw(kit.scene,kit.camera);}
 // Lamps, bulbs and flames glow by themselves; with the new exposure their base colour steps back once (flames: fully).
 // The painted contact shadow is only needed while the corner shading is off.
 function visit(scene,q){hidden.length=0;scene.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(m.emissive&&!m.userData.glowReady){m.userData.glowReady=true;if(m.emissiveIntensity>0&&m.emissive.getHex()){m.userData.base={color:m.color.getHex(),emissive:m.emissive.getHex()};m.color.multiplyScalar(m.emissiveIntensity>=.85?0:.3);m.emissive.multiplyScalar(.62);}}if(q.ao&&o.visible&&o.name==='soft-contact-shadow'){o.visible=false;hidden.push(o);}});}
 function shadowsFor(scene){const L=scene.userData.light;L.d.shadow.radius=level>1?2:1;if(L.beam){const on=L.look.beamI>0&&level>1;L.beam.shadow.radius=on?2:0;L.beam.shadow.autoUpdate=on;}}
 const blank=(w,h)=>{const gl=r.getContext(),row=new Uint8Array(w*4);for(const y of [.35,.5,.65]){gl.readPixels(0,Math.floor(h*y),w,1,gl.RGBA,gl.UNSIGNED_BYTE,row);if(row.some((v,i)=>v!==row[i%4]))return false;}return true;};
 r.render=(scene,camera)=>{
  const L=scene.userData.light;if(!L||r.getRenderTarget())return draw(scene,camera);
  if(level===QUALITY.length-1&&!r.extensions.has('EXT_color_buffer_float')&&!r.extensions.has('EXT_color_buffer_half_float'))lowerQuality(QUALITY.length);
  if(applied!==level){if(applied<0)ratio=r.getPixelRatio();applied=level;const next=Math.min(ratio,QUALITY[level].ratio);if(next!==r.getPixelRatio())r.setPixelRatio(next);}
  const q=QUALITY[level],k=L.look;visit(scene,q);shadowsFor(scene);r.toneMappingExposure=k.exposure*1.04;
  if(!q.post){draw(scene,camera);return;}
  r.getDrawingBufferSize(size);const w=size.x,h=size.y;prepare(w,h,q);const t=targets,alpha=r.getClearAlpha();r.getClearColor(clear);
  r.setClearColor(0,0);r.setRenderTarget(t.main);draw(scene,camera);for(const o of hidden)o.visible=true;
  const zr=camera.far-camera.near,ext=[(camera.right-camera.left)/camera.zoom,(camera.top-camera.bottom)/camera.zoom],color=t.main.texture,depth=t.main.depthTexture;
  if(q.ao){const s=[1/t.a.width,1/t.a.height];run(mats.ao,{tD:depth,tC:color,res:[w,h],ext,zr},t.a);run(mats.blur,{tA:t.a.texture,tD:depth,dir:[s[0],0],zr},t.a2);run(mats.blur,{tA:t.a2.texture,tD:depth,dir:[0,s[1]],zr},t.a);}
  if(q.bloom){const s=[1/t.b.width,1/t.b.height];run(mats.bright,{tC:color,dir:[s[0]/2,s[1]/2]},t.b);for(const x of [1.5,3.5]){run(mats.glow,{tC:t.b.texture,dir:[s[0]*x,0]},t.b2);run(mats.glow,{tC:t.b2.texture,dir:[0,s[1]*x]},t.b);}}
  const g=v=>v**(1/2.2);
  run(mats.finish,{tC:color,tA:t.a?.texture||null,tB:t.b?.texture||null,tD:depth||null,half2:[2/w,2/h],zr,exposure:k.exposure,sat:k.sat,con:k.con,ao:q.ao?k.ao:0,bleed:k.bleed,bloom:q.bloom?k.bloom:0,aoTint:k.aoTint,lift:k.lift,back:[g(clear.r),g(clear.g),g(clear.b),alpha]},null);
  r.setClearColor(clear,alpha);
  // Some old phones accept these buffers but draw nothing. Look once at the first room picture and go plain if it is empty.
  if(!checked&&L.room){checked=true;if(blank(w,h)){lowerQuality(QUALITY.length);r.render(scene,camera);}}
 };
 return r;
}
