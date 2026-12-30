import {moreModels} from './more-models3d.js?v=132';
import {paintPhotoMesh,photoFurColor} from './photo-coat3d.js?v=111';
export {paintPhotoMesh,photoFurColor};
import * as T from './vendor/three.module.js';
import {paintCalicoMesh} from './coat-patterns.js?v=111';
export {paintCalicoMesh};
import {catGrowthProfile} from './cat-shape.js?v=92';
export {catGrowthProfile};
export {T};
const materials=new Map(),geometries=new Map();
export function mat(color,extra={}){const key=color+JSON.stringify(extra);if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,roughness:.88,flatShading:true,...extra}));return materials.get(key);}
function geom(key,fn){if(!geometries.has(key)){const g=fn();g.userData.shared=true;geometries.set(key,g);}return geometries.get(key);}
export function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g;}
export function mesh(parent,geo,color,x=0,y=0,z=0,sx=1,sy=1,sz=1,extra={}){const m=new T.Mesh(geo,mat(color,extra));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent?.add(m);return m;}
export const box=(p,c,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>mesh(p,geom('box',()=>new T.BoxGeometry(1,1,1)),c,x,y,z,sx,sy,sz);
export const ball=(p,c,x=0,y=0,z=0,sx=1,sy=sx,sz=sx)=>mesh(p,geom('ico1',()=>new T.IcosahedronGeometry(1,1)),c,x,y,z,sx,sy,sz);
export const sphere=(p,c,x=0,y=0,z=0,sx=1,sy=sx,sz=sx)=>mesh(p,geom('sphere',()=>new T.SphereGeometry(1,12,8)),c,x,y,z,sx,sy,sz);
export function cyl(p,c,x=0,y=0,z=0,rt=.5,rb=rt,h=1,n=10){return mesh(p,geom(`c${rt},${rb},${h},${n}`,()=>new T.CylinderGeometry(rt,rb,h,n)),c,x,y,z);}
export function cone(p,c,x=0,y=0,z=0,r=.5,h=1,n=6){return cyl(p,c,x,y,z,0,r,h,n);}
export function line(p,points,color='#765b44',r=.012){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),Math.max(3,points.length*3),r,5,false),color);}
export function polygon(p,points,color,depth=.06){const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return mesh(p,new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),color);}
export function star(p,c='#e6c477',size=.3){const pts=Array.from({length:10},(_,i)=>{const a=i*Math.PI/5+Math.PI/2,r=i%2?size*.45:size;return[Math.cos(a)*r,Math.sin(a)*r];});return polygon(p,pts,c,.08);}
export function heart(p,c='#dca5a0',size=.3){const g=group(p);ball(g,c,-size*.28,size*.16,0,size*.5,size*.48,size*.25);ball(g,c,size*.28,size*.16,0,size*.5,size*.48,size*.25);const m=cone(g,c,0,-size*.15,0,size*.6,size*.9,4);m.rotation.z=Math.PI;return g;}
export function fish(p,c='#b3cacc',size=.4){const g=group(p);ball(g,c,0,0,0,size,size*.46,size*.3);const tail=cone(g,c,size*.95,0,0,size*.45,size*.55,3);tail.rotation.z=Math.PI/2;ball(g,'#493d30',-size*.48,size*.08,size*.29,size*.065);return g;}
export function poop(p,size=.25){const g=group(p);cyl(g,'#947052',0,size*.16,0,size*.62,size*.72,size*.32,7);ball(g,'#a27c56',0,size*.4,0,size*.55,size*.35,size*.5);cone(g,'#ad865e',-.03,size*.7,0,size*.38,size*.6,7);return g;}
export function flower(p,c='#d8a19c',size=.18){const g=group(p);for(let i=0;i<6;i++){const a=i*Math.PI/3;ball(g,c,Math.cos(a)*size*.65,Math.sin(a)*size*.65,0,size*.5,size*.5,size*.3);}ball(g,'#e8c76d',0,0,.04,size*.45,size*.45,size*.32);return g;}
// v108 holiday & face items ------------------------------------------------------------------------------
const heartPts=(s,n=20)=>Array.from({length:n},(_,i)=>{const t=i/n*Math.PI*2;return[s*Math.pow(Math.sin(t),3),s*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16+s*.12];});
const glowMat=(c,k=.55)=>mat(c,{emissive:c,emissiveIntensity:k,roughness:.45});
// Face gear is built in head space; surf(x,y) gives the z of the face surface there, so lenses and pins rest on it.
export function faceAccessory(head,item,surf){const g=group(head);g.name='cat-face-gear';const kind=item?.kind,c=item?.color||'#3f3b3d';g.userData.kind=kind||'none';if(!kind||kind==='none')return g;if(EXTRA.face[kind]){EXTRA.face[kind](g,c,surf);return g;}
 if(kind==='sunglasses'||kind==='heartglasses'){
  const ex=.285,ey=-.01,frame=kind==='heartglasses'?'#c36a82':'#2c2a2b';
  for(const side of [-1,1]){const x=side*ex,z=surf(x,ey)+.045,lens=group(g,x,ey,z);lens.rotation.y=side*.32;
   if(kind==='sunglasses'){const glass=mesh(lens,new T.CylinderGeometry(1,1,1,14),c,0,0,0,.165,.03,.14,{roughness:.22,metalness:.25});glass.rotation.x=Math.PI/2;const rim=mesh(lens,new T.TorusGeometry(1,.09,4,14),frame,0,0,0,.17,.145,1.4);rim.position.z=.005;ball(lens,'#ffffff',-.06*side,.05,.022,.035,.018,.008).material=mat('#ffffff',{transparent:true,opacity:.55});}
   else{const back=polygon(lens,heartPts(.2),frame,.03);back.position.z=-.012;const glass=polygon(lens,heartPts(.17),c,.03);glass.material=mat(c,{roughness:.25,metalness:.1});glass.position.z=.008;ball(lens,'#ffffff',-.05*side,.06,.04,.03,.016,.008).material=mat('#ffffff',{transparent:true,opacity:.6});}
  }
  const zb=surf(0,ey+.06)+.05;line(g,[[-ex+.15,ey+.04,surf(-ex+.15,ey)+.05],[0,ey+.07,zb],[ex-.15,ey+.04,surf(ex-.15,ey)+.05]],frame,.016);
  for(const side of [-1,1])line(g,[[side*(ex+.16),ey+.03,surf(side*(ex+.12),ey)+.02],[side*.56,ey+.05,.18],[side*.57,ey+.02,-.05]],frame,.014);
 }else if(kind==='pin'){
  const x=.33,y=.33,z=surf(x,y)+.015,p=group(g,x,y,z);p.rotation.z=-.5;p.rotation.y=.35;
  box(p,'#d9c08a',.05,-.02,-.005,.2,.03,.018);const h=polygon(p,heartPts(.075),c,.035);h.position.set(-.02,0,.01);ball(p,'#fff6f0',-.045,.035,.05,.014);
 }
 return g;
}
function holidayHat(g,kind,c){
 if(kind==='dinohat'){sphere(g,c,0,.6,-.06,.6,.3,.5);const belly='#e3ecc2';for(let i=0;i<5;i++){const a=-.9+i*.45,y=.6+Math.cos(a)*.3,z=-.06+Math.sin(a)*.5,s=cone(g,belly,0,y+.07,z,.1-.012*Math.abs(i-2),.2,4);s.rotation.x=a;}for(const x of [-.25,.25]){ball(g,'#f8f2df',x,.8,.33,.07);ball(g,'#3e3a33',x,.81,.39,.035);}for(const x of [-.36,-.18,0,.18,.36]){const t=cone(g,'#f8f4e6',x,.38,.4,.04,.08,4);t.rotation.x=Math.PI;}}
 else if(kind==='berryhat'){sphere(g,c,0,.63,-.04,.57,.3,.47);const seed='#f2d887';for(let i=0;i<14;i++){const a=i*2.4,r=.25+(i%3)*.1;ball(g,seed,Math.cos(a)*r*.95,.63+Math.sqrt(Math.max(.02,1-(r/.6)**2))*.29,Math.sin(a)*r*.8-.04,.025,.035,.02);}for(let i=0;i<6;i++){const a=i*Math.PI/3,l=sphere(g,'#8fb27a',Math.cos(a)*.15,.92,Math.sin(a)*.13-.04,.17,.035,.075);l.rotation.y=-a;}cyl(g,'#7a9a62',0,1.0,-.04,.03,.035,.14,6);}
 else if(kind==='bunnyhat'){sphere(g,c,0,.62,-.04,.58,.3,.47);const rim=mesh(g,new T.TorusGeometry(.5,.07,6,20),'#e9dfd2',0,.5,-.03);rim.rotation.x=Math.PI/2;rim.scale.y=.86;for(const x of [-.24,.24]){const e=ball(g,c,x,1.1,-.06,.12,.36,.08);e.rotation.z=-x*.45;const inn=ball(g,'#f2c9c9',x*1.02,1.1,.0,.06,.26,.03);inn.rotation.z=-x*.45;}ball(g,'#f2c9c9',.32,.6,.38,.07,.07,.04);ball(g,'#fffaf3',0,.93,-.35,.11);}
 else if(kind==='treehat'){const dark=new T.Color(c).multiplyScalar(.82).getStyle();cyl(g,'#9a7656',0,.6,0,.5,.52,.08,12);cone(g,c,0,.86,0,.45,.5,9);cone(g,dark,0,1.12,0,.34,.42,9);cone(g,c,0,1.34,0,.22,.34,9);const bulbs=['#e26b6b','#f0cf72','#8dbbe0','#f4efe2'];for(let i=0;i<9;i++){const y=.72+i*.075,r=.43-(y-.65)*.52,a=i*2.3;ball(g,bulbs[i%4],Math.cos(a)*r,y,Math.sin(a)*r,.045).material=glowMat(bulbs[i%4],.35);}const s=star(g,'#f2d27a',.13);s.position.set(0,1.58,0);s.material=glowMat('#f2d27a',.4);}
 else if(kind==='santahat'||kind==='elfhat'){const elf=kind==='elfhat',rimC=elf?'#cf6d69':'#f7f1e8';const rim=mesh(g,new T.TorusGeometry(.5,elf?.06:.1,6,20),rimC,0,.58,-.02);rim.rotation.x=Math.PI/2;rim.scale.y=.86;
  const h=elf?.95:.7,bx=elf?.5:.5,droop=elf?.25:.38,geo=new T.CylinderGeometry(.035,.47,1,14,10),pos=geo.attributes.position,tipAt=t=>[bx*t*t,.58+t*h-droop*t*t*t,-.05-.12*t];
  for(let i=0;i<pos.count;i++){const t=pos.getY(i)+.5,[ox,oy,oz]=tipAt(t);pos.setXYZ(i,pos.getX(i)+ox,oy,pos.getZ(i)*(1-.12*(1-t))+oz);}geo.computeVertexNormals();mesh(g,geo,c,0,0,0,1,1,1,{flatShading:true});
  const tip=tipAt(1);if(elf){ball(g,'#e4c46f',tip[0]+.03,tip[1]-.07,tip[2],.09).material=mat('#e4c46f',{metalness:.35,roughness:.35});}else ball(g,'#fbf6ee',tip[0]+.03,tip[1]-.08,tip[2],.13);}
}
// v117 Christmas room items. Each is built in a scaled inner group so it sits at the size of the
// items it replaces in its slot; seats name their pad 'cat-rest-surface' for restAnchor().
const XR='#cf5e5c',XR_D='#b44c4b',XG='#6f9e6e',XG_D='#5c8a5c',XGOLD='#e4c46f',XGOLD_D='#d2ae55',XCREAM='#f6efe6',XICE='#fffaf0',XGIN='#c8935f',XGIN_D='#a9764a',XWOOD='#8b6b4f',XDARK='#4a3a32';
const xglow=(c,k)=>({emissive:c,emissiveIntensity:k});
const xtorus=(p,c,x,y,z,r,t,rs=5,ts=16,arc=Math.PI*2)=>mesh(p,new T.TorusGeometry(r,t,rs,ts,arc),c,x,y,z);
const xscaled=(g,sx,sy=sx,sz=sx)=>{const s=group(g);s.scale.set(sx,sy,sz);return s;};
function xmasStocking(g,c,x,y,z){box(g,c,x,y-.16,z,.2,.34,.07);box(g,c,x+.08,y-.36,z,.34,.14,.07);box(g,XICE,x,y+.04,z,.26,.1,.09);}
function xmasFlake(g,x,z,r,y){for(let i=0;i<3;i++){const b=box(g,XICE,x,y,z,r*2,.012,.045);b.rotation.y=i*Math.PI/3;b.castShadow=false;}for(let i=0;i<6;i++){const a=i*Math.PI/3,b=box(g,XICE,x+Math.cos(a)*r*.62,y,z-Math.sin(a)*r*.62,r*.5,.012,.035);b.rotation.y=a+Math.PI/2;b.castShadow=false;}}
export function snowflakeRugPattern(rug,y=.135){for(const [x,z,r] of [[0,0,.44],[-.95,-.3,.22],[.98,-.27,.22],[-.61,.61,.18],[.67,.61,.18]])xmasFlake(rug,x,z,r,y);}
const XMAS_MODELS={
 gingertower(root,color){const g=xscaled(root,.8),ginger=color||XGIN;
  box(g,XGIN_D,0,.06,0,2.1,.12,1.4);
  // v133: the cookie house is hollow with a wide doorway, so the second cat rests inside on its cushion.
  const hx=-.45,half=.6,top=1.1,peak=1.7,door=.48,spring=.78,front=.5,back=-.62;
  const wall=(z,hole)=>{const sh=new T.Shape();sh.moveTo(-half,.1);sh.lineTo(half,.1);sh.lineTo(half,top);sh.lineTo(0,peak-.06);sh.lineTo(-half,top);sh.closePath();if(hole){const d=new T.Path();d.moveTo(-door,.12);d.lineTo(-door,spring);d.absarc(0,spring,door,Math.PI,0,true);d.lineTo(door,.12);d.closePath();sh.holes.push(d);}return mesh(g,new T.ExtrudeGeometry(sh,{depth:.08,bevelEnabled:false,curveSegments:10}),ginger,hx,0,z);};
  wall(front-.08,true);wall(back,false);for(const s of [-1,1])box(g,ginger,hx+s*(half-.04),(top+.1)/2,(front+back)/2,.08,top-.1,front-back-.1);
  const slope=Math.atan2(peak-top,half+.12),run=Math.hypot(half+.12,peak-top)+.06;for(const s of [-1,1]){const r=box(g,XGIN_D,hx+s*(half+.12)/2,(top+peak)/2+.02,(front+back)/2,run,.08,front-back+.16);r.rotation.z=-s*slope;for(const z of [front+.09,back-.07]){const ic=box(g,XICE,hx+s*(half+.12)/2,(top+peak)/2+.06,z,run,.08,.08);ic.rotation.z=-s*slope;}}
  for(let i=0;i<5;i++)for(const s of [-1,1])ball(g,XICE,hx+s*(.13+i*.13),peak+.0-i*.108,front+.13,.035,.05,.03);
  const arch=xtorus(g,XICE,hx,spring,front+.01,door+.03,.035,5,20,Math.PI);for(const s of [-1,1])box(g,XICE,hx+s*(door+.03),(spring+.12)/2,front+.01,.07,spring-.12,.07);
  const nest=cyl(g,'#f0c9c4',hx,.17,-.02,.47,.5,.12,18);nest.scale.z*=1.02;nest.name='cat-nest-surface';nest.userData.isCatRestSurface=true;nest.userData.frontZ=front;
  ball(g,XR,hx-.53,1.03,front+.02,.06);ball(g,XG,hx+.53,1.03,front+.02,.06);ball(g,XGOLD,hx,1.45,front+.03,.085);
  const px=.6,pz=-.1;cyl(g,XCREAM,px,.95,pz,.12,.12,1.7,10);
  for(let i=0;i<7;i++){const r=xtorus(g,XR,px,.24+i*.23,pz,.122,.035,4,14);r.rotation.x=Math.PI/2+.35;}
  cyl(g,ginger,px,1.84,pz,.58,.58,.13,14).name='cat-rest-surface';
  const ic=xtorus(g,XICE,px,1.91,pz,.47,.03,4,28);ic.rotation.x=Math.PI/2;
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2+.3;ball(g,[XR,XG,XGOLD][i%3],px+Math.cos(a)*.3,1.92,pz+Math.sin(a)*.3,.045);}
  line(g,[[px+.5,1.78,pz+.2],[px+.52,1.55,pz+.22],[px+.5,1.4,pz+.2]],XWOOD,.012);ball(g,XGOLD,px+.5,1.36,pz+.2,.07);},
 sleighbed(root,color){const g=xscaled(root,.75,.75,.9375),red=color||XR,dark=new T.Color(red).multiplyScalar(.86).getStyle();
  for(const z of [-.48,.48]){box(g,XGOLD,0,.05,z,2.0,.06,.07);const curl=xtorus(g,XGOLD,1.0,.22,z,.17,.035,4,10,Math.PI);curl.rotation.z=-Math.PI/2;for(const x of [-.6,.5])cyl(g,XGOLD_D,x,.16,z,.035,.035,.2,6);}
  box(g,red,0,.38,0,1.85,.28,1.16);for(const z of [-.55,.55])box(g,red,-.05,.62,z,1.75,.3,.08);
  box(g,red,-.9,.64,0,.12,.34,1.16);box(g,red,.92,.78,0,.14,.62,1.16);
  const front=cyl(g,red,1.02,1.1,0,.17,.17,1.16,10);front.rotation.x=Math.PI/2;const knob=cyl(g,dark,1.02,1.1,0,.08,.08,1.2,8);knob.rotation.x=Math.PI/2;
  for(const z of [-.55,.55])box(g,XGOLD,-.05,.78,z,1.75,.04,.1);
  box(g,XGOLD,-.9,.82,0,.14,.04,1.18);box(g,XGOLD,.6,.38,.59,.5,.05,.02);box(g,XGOLD,-.5,.38,.59,.5,.05,.02);
  box(g,XCREAM,-.02,.57,0,1.66,.14,.98).name='cat-rest-surface';
  box(g,XG,.5,.655,0,.62,.04,1.02);for(const x of [.32,.5,.68])box(g,XGOLD,x,.68,0,.04,.02,1.03);for(const z of [-.3,0,.3])box(g,XGOLD,.5,.68,z,.63,.02,.04);
  for(const z of [-.4,.4])ball(g,XGOLD,.82,.58,z*1.3,.04);},
 fireplace(root,color){const g=xscaled(root,.7),brick=color||'#c98a76',mortar=new T.Color(brick).multiplyScalar(.88).getStyle();
  box(g,XWOOD,0,.05,.05,2.0,.1,.8);box(g,brick,0,.75,0,1.8,1.3,.6);
  for(let i=1;i<6;i++)box(g,mortar,0,.1+i*.21,.302,1.8,.025,.01);
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){const x=-.75+j*.75+(i%2?.37:0);if(x<.88)box(g,mortar,x,.2+i*.21,.302,.025,.19,.01);}
  box(g,XDARK,0,.47,.29,.9,.74,.05);const arch=cyl(g,XDARK,0,.84,.29,.45,.45,.05,14);arch.rotation.x=Math.PI/2;
  for(const [x,r] of [[-.12,.4],[.14,-.3]]){const l=cyl(g,XWOOD,x,.2,.36,.07,.07,.55,6);l.rotation.z=Math.PI/2;l.rotation.y=r;}
  const fire=mat('#e89a5c',xglow('#e8792f',.9)),core=mat('#f0d27d',xglow('#f0c04a',1)),flames=[];
  for(const [r,h,x,y,z,m] of [[.2,.48,-.08,.46,.38,fire],[.15,.36,.16,.4,.38,fire],[.1,.26,.02,.36,.42,core]]){const f=mesh(g,new T.ConeGeometry(r,h,6),'#e89a5c',x,y,z);f.material=m;f.castShadow=false;flames.push(f);}
  box(g,XWOOD,0,1.46,.04,2.05,.13,.76).name='cat-rest-surface';
  xmasStocking(g,XR,-.55,1.32,.44);xmasStocking(g,XG,.45,1.32,.44);
  for(const [x,h] of [[-.88,.28],[-.72,.2],[.86,.24]]){cyl(g,XICE,x,1.53+h/2,0,.05,.05,h,8);mesh(g,new T.SphereGeometry(.035,6,4),'#ffd77a',x,1.56+h,0,1,1.5,1,xglow('#ffc94a',1.2)).castShadow=false;}
  for(let i=0;i<9;i++)ball(g,i%3===1?XR:XG_D,-.95+i*.24,1.5,.36,.07);
  // The hearth glows warmer at night and when the room is dimmed for sleep.
  const light=new T.PointLight('#ffb36b',0,3.2,1.6);light.position.set(0,.55,.75);g.add(light);
  flames[0].onBeforeRender=()=>{const t=performance.now()/1000,h=new Date().getHours(),night=(globalThis.nyangRoomDim||1)<1||h>=18||h<6,w=.86+.1*Math.sin(t*7.3)+.06*Math.sin(t*12.7+1.3);fire.emissiveIntensity=(night?1.5:.9)*w;core.emissiveIntensity=(night?1.7:1)*w;light.intensity=(night?4.2:2.2)*w;flames[0].scale.y=.94+.08*Math.sin(t*8.1);flames[1].scale.y=.95+.07*Math.sin(t*9.4+2);};
  root.userData.hearth=[0,0,.95*.7];root.userData.fireLight=light;},
 giftcushion(root,color){const g=xscaled(root,.96),red=color||XR;
  const body=mesh(g,new T.BoxGeometry(2,2,2,3,3,3),red,0,.24,0,.5,.24,.5),pos=body.geometry.attributes.position,v=new T.Vector3();
  for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);const k=1-.12*(Math.abs(v.x)*Math.abs(v.z));v.x*=k;v.z*=k;if(v.y>0)v.y*=1+.15*(1-Math.abs(v.x))*(1-Math.abs(v.z));pos.setXYZ(i,v.x,v.y,v.z);}body.geometry.computeVertexNormals();body.name='cat-rest-surface';
  box(g,XGOLD,0,.25,0,.15,.52,1.02);box(g,XGOLD,0,.25,0,1.02,.52,.15);
  // A flat bow keeps the top soft enough to knead on.
  for(const s of [-1,1]){const l=ball(g,XGOLD,s*.17,.54,0,.18,.055,.09);l.rotation.z=s*.25;}
  ball(g,XGOLD_D,0,.54,0,.07,.05,.07);
  for(const s of [-1,1]){const t=box(g,XGOLD,s*.08,.52,.14,.06,.02,.22);t.rotation.y=s*.4;}},
 candylamp(root){const g=xscaled(root,.8);
  cyl(g,XWOOD,0,.04,0,.3,.34,.08,10);
  const pts=[];for(let i=0;i<=12;i++)pts.push([0,.08+i*(1.55/12),0]);
  for(let i=1;i<=10;i++){const a=Math.PI-i/10*Math.PI;pts.push([.28+Math.cos(a)*.28,1.63+Math.sin(a)*.28,0]);}
  pts.push([.56,1.5,0]);
  for(let i=0;i<pts.length-1;i++)line(g,[pts[i],pts[i+1]],i%2?XR:XICE,.055);
  for(let i=1;i<pts.length-1;i++)ball(g,i%2?XR:XICE,...pts[i],.055);
  line(g,[[.56,1.5,0],[.56,1.4,0]],'#9c8a6c',.012);
  cyl(g,XGOLD,.56,1.24,0,.1,.3,.3,8).name='lamp-glow';xtorus(g,XGOLD_D,.56,1.09,0,.3,.02,4,16).rotation.x=Math.PI/2;
  const bulb=mesh(g,new T.SphereGeometry(.09,8,6),'#fff3cc',.56,1.08,0,1,1,1,xglow('#ffe39a',1.3));bulb.castShadow=false;bulb.name='lamp-glow';},
 poinsettia(root,color){const g=group(root),red=color||XR;
  cyl(g,XGOLD,0,.2,0,.3,.22,.4,10);cyl(g,XGOLD_D,0,.41,0,.33,.33,.06,10);cyl(g,XG,0,.2,0,.275,.255,.08,10);cyl(g,'#6f5442',0,.42,0,.28,.28,.03,10);
  const leaf=(c,a,len,w,tilt,y)=>{const p=group(g,0,y,0);p.rotation.y=a;const l=ball(p,c,len*.55,0,0,len*.55,.035,w);l.rotation.z=tilt;return l;};
  for(let i=0;i<6;i++)leaf(XG,i/6*Math.PI*2+.25,.46,.12,.35,.48);
  for(let i=0;i<7;i++)leaf(red,i/7*Math.PI*2,.5,.14,.22,.56);
  for(let i=0;i<5;i++)leaf(new T.Color(red).multiplyScalar(.86).getStyle(),i/5*Math.PI*2+.4,.32,.1,.35,.6);
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2;ball(g,XGOLD,Math.cos(a)*.05,.64,Math.sin(a)*.05,.035);}},
 gingerman(root,color){const g=xscaled(root,1.28),c=color||XGIN,t=group(g,0,.1,0);t.rotation.x=-Math.PI/2;t.scale.setScalar(1.7);
  ball(t,c,0,.2,0,.15,.15,.06);ball(t,c,0,-.02,0,.14,.18,.065);
  for(const s of [-1,1]){const a=ball(t,c,s*.17,.04,0,.12,.06,.055);a.rotation.z=s*.35;const l=ball(t,c,s*.08,-.22,0,.065,.12,.055);l.rotation.z=-s*.25;ball(t,XICE,s*.25,.08,.05,.03,.012,.012);ball(t,XICE,s*.1,-.31,.05,.035,.012,.012);}
  for(const x of [-.05,.05])ball(t,'#5a3d2b',x,.23,.06,.02);
  ball(t,XICE,0,.15,.06,.05,.012,.012);ball(t,XR,0,.04,.065,.03);ball(t,XG,0,-.06,.065,.03);ball(t,XR,0,-.16,.06,.028);
  for(const x of [-.09,.09])ball(t,'#e2a19a',x,.17,.055,.025,.02,.01);},
 wreath(root,color){const g=xscaled(root,.85),green=color||XG_D;
  xtorus(g,green,0,0,0,.36,.12,5,14);
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2,r=.36+(i%2?.06:-.04);const l=ball(g,i%2?XG:'#86b184',Math.cos(a)*r,Math.sin(a)*r,.08,.12,.06,.04);l.rotation.z=a+Math.PI/2;}
  for(const a of [.6,.75,.68,2.2,2.32,4.1,4.22,5.4])ball(g,XR,Math.cos(a)*.38,Math.sin(a)*.38,.14,.045);
  for(const a of [1.5,3.2,5.0])ball(g,XGOLD,Math.cos(a)*.37,Math.sin(a)*.37,.14,.05);
  for(const s of [-1,1]){const b=ball(g,XR,s*.12,-.38,.16,.13,.07,.05);b.rotation.z=s*.4;const tail=box(g,XR,s*.07,-.52,.15,.06,.22,.02);tail.rotation.z=-s*.3;}
  ball(g,XR_D,0,-.38,.18,.05);line(g,[[0,.48,.02],[0,.75,0]],XR,.02);}
};
function holidayObject(g,kind,color){
 if(XMAS_MODELS[kind]){XMAS_MODELS[kind](g,color);return true;}
 if(kind==='xmastree'){const dark=new T.Color(color).multiplyScalar(.8).getStyle();cyl(g,'#c08a66',0,.12,0,.27,.21,.24,10);const rim=mesh(g,new T.TorusGeometry(.27,.035,5,16),'#e8d6b8',0,.24,0);rim.rotation.x=Math.PI/2;cyl(g,'#8a6a4c',0,.3,0,.06,.07,.14,6);
  cone(g,color,0,.62,0,.58,.62,10);cone(g,dark,0,.94,0,.47,.56,10);cone(g,color,0,1.22,0,.34,.48,10);
  // v109: 3 strands of fairy lights; they glow and twinkle when the room is dimmed for sleep (scene.userData.roomDim).
  const cols=['#ffd36b','#ff8f8a','#8fd0ff','#fff4dc','#b9f08f'],rad=y=>y<.92?.58*(1-(y-.31)/.66)+.075:y<1.2?.47*(1-(y-.66)/.62)+.065:.34*(1-(y-.98)/.5)+.05;
  const bulbMats=cols.map(c=>mat(c,{emissive:c,emissiveIntensity:.7,roughness:.35,toneMapped:false})),haloMats=cols.map(c=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})),haloGeo=new T.IcosahedronGeometry(1,1);
  let first=null;
  for(let s=0;s<3;s++){const wire=[];for(let i=0;i<26;i++){const t=i/25,y=.36+t*1.04,a=s*Math.PI*2/3+t*Math.PI*5.2,rr=rad(y);const x=Math.cos(a)*rr,z=Math.sin(a)*rr;wire.push([x,y,z]);const k=(i+s*2)%cols.length,b=ball(g,cols[k],x,y,z,.034);b.material=bulbMats[k];const h=new T.Mesh(haloGeo,haloMats[k]);h.scale.setScalar(.06);h.position.set(x,y,z);h.renderOrder=2;g.add(h);if(!first)first=b;}line(g,wire,'#3b5a3a',.006);}
  const starMat=mat('#ffd970',{emissive:'#ffd970',emissiveIntensity:.8,toneMapped:false}),starHalo=new T.Mesh(haloGeo,new T.MeshBasicMaterial({color:'#ffe59a',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));starHalo.scale.setScalar(.19);starHalo.position.set(0,1.56,0);g.add(starHalo);
  first.onBeforeRender=()=>{const dark=(globalThis.nyangRoomDim||1)<1,t=performance.now()/1000;bulbMats.forEach((m,k)=>{const w=.65+.35*Math.sin(t*(1.7+k*.23)+k*1.9);m.emissiveIntensity=dark?1.6*w+.5:.75;haloMats[k].opacity=dark?.2*w+.05:0;});starMat.emissiveIntensity=dark?2.6:.85;starHalo.material.opacity=dark?.26+.06*Math.sin(t*1.3):0;};
  g.userData.fairyLights={bulbMats,haloMats};
  for(const [a,y,cl] of [[.5,.55,'#d1605e'],[2.6,.62,'#e5c06c'],[4.4,.5,'#d1605e'],[1.4,.88,'#e5c06c'],[3.5,.92,'#d1605e'],[5.4,.84,'#e5c06c'],[.2,1.15,'#d1605e'],[2.9,1.18,'#e5c06c']]){const rr=y<.92?.58*(1-(y-.31)/.66)+.07:.47*(1-(y-.66)/.62)+.06;ball(g,cl,Math.cos(a)*rr,y-.04,Math.sin(a)*rr,.065).material=mat(cl,{metalness:.3,roughness:.35});}
  const s=star(g,'#f4d37a',.18);s.position.set(0,1.56,0);s.material=starMat;
  for(const [x,z,cl] of [[.34,.22,'#d98b8a'],[-.3,.26,'#a9c3d9']]){box(g,cl,x,.11,z,.22,.2,.2);box(g,'#f7efe0',x,.11,z,.23,.21,.04);box(g,'#f7efe0',x,.11,z,.04,.21,.21);}
  return true;}
 if(kind==='xmasgarland'){const dark=new T.Color(color).multiplyScalar(.78).getStyle(),Y=x=>-Math.sin((x+1.9)/3.8*Math.PI)*.32;
  for(let i=0;i<34;i++){const x=-1.9+i*3.8/33,y=Y(x);const t=sphere(g,i%2?color:dark,x,y,0,.15,.1,.09);t.rotation.z=(i%3-1)*.5;}
  const cols=['#f6d77c','#f2a3a0','#a9cfe6','#fbf3e2'];for(let i=0;i<12;i++){const x=-1.75+i*3.5/11;ball(g,cols[i%4],x,Y(x)+.07,.08,.035).material=glowMat(cols[i%4],.8);}
  for(const [x,cl] of [[-1.2,'#d1605e'],[-.6,'#e5c06c'],[.6,'#e5c06c'],[1.2,'#d1605e']]){const y=Y(x);line(g,[[x,y,0],[x,y-.16,0]],'#a28f6e',.008);ball(g,cl,x,y-.24,0,.085).material=mat(cl,{metalness:.3,roughness:.35});cyl(g,'#cdb77c',x,y-.16,0,.025,.025,.03,6);}
  const bow=(x,y,z,s=1)=>{for(const side of [-1,1]){const b=cone(g,'#cf5e5c',x+side*.08*s,y,z,.08*s,.16*s,3);b.rotation.z=-side*Math.PI/2;}ball(g,'#b94f4f',x,y,z+.01,.045*s);for(const side of [-1,1]){const t=box(g,'#cf5e5c',x+side*.04*s,y-.12*s,z,.035*s,.18*s,.02);t.rotation.z=side*.3;}};
  bow(-1.9,0,.06);bow(1.9,0,.06);
  const wy=Y(0)-.48;line(g,[[0,Y(0),0],[0,wy+.3,0]],'#a28f6e',.01);const w=mesh(g,new T.TorusGeometry(.27,.085,6,20),dark,0,wy,.02);for(let i=0;i<16;i++){const a=i*Math.PI/8;sphere(g,i%2?color:dark,Math.cos(a)*.27,wy+Math.sin(a)*.27,.06,.08,.06,.05).rotation.z=a;}for(const a of [.9,2.4,4.2,5.4])ball(g,'#d1605e',Math.cos(a)*.27,wy+Math.sin(a)*.27,.1,.035);bow(0,wy+.26,.12,1.1);
  return true;}
 return false;
}
export function accessory(p,item,slot){const g=group(p),c=item?.color||'#d8a19c',kind=item?.kind;if(!kind||kind==='none')return g;if(EXTRA[slot]?.[kind]){EXTRA[slot][kind](g,c);return g;}
 if(slot==='head'){
  if(kind==='crown'){cyl(g,c,0,.67,0,.38,.32,.15,8);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;cone(g,c,Math.cos(a)*.3,.86,Math.sin(a)*.3,.11,.3,4);}ball(g,'#de9995',0,.77,.33,.065);}
  else if(kind==='wizard'){cyl(g,'#8f7caa',0,.66,0,.59,.59,.07,10);cone(g,c,0,1.06,0,.42,.85,7);const s=star(g,'#f1d887',.12);s.position.set(0,1.03,.29);}
  else if(kind==='beret'){sphere(g,c,0,.68,0,.56,.15,.45);cyl(g,'#7c9271',0,.87,0,.035,.035,.16,6);}
  else if(kind==='rabbit'){sphere(g,c,0,.63,-.06,.58,.2,.43);for(const x of [-.26,.26]){const e=ball(g,c,x,1.02,-.02,.14,.45,.12);e.rotation.z=-x*.6;ball(g,'#f4d1cd',x,1.04,.08,.065,.3,.035);}}
  else if(kind==='strawhat'){cyl(g,c,0,.65,0,.71,.71,.065,18).scale.z=.85;cyl(g,c,0,.79,0,.37,.44,.27,14).scale.z=.88;cyl(g,'#d2a79b',0,.72,0,.44,.44,.075,14).scale.z=.88;}
  else if(kind==='beanie'){sphere(g,c,0,.64,-.02,.55,.27,.44);const rim=mesh(g,new T.TorusGeometry(.46,.065,6,20),c,0,.59,0);rim.rotation.x=Math.PI/2;rim.scale.y=.85;ball(g,'#eee1d3',0,.95,0,.12);}
  else if(kind==='froghat'){sphere(g,c,0,.62,-.05,.56,.23,.45);for(const x of [-.3,.3]){ball(g,c,x,.87,.06,.14);ball(g,'#f8f0d8',x,.89,.17,.095,.10,.035);ball(g,'#555844',x,.90,.20,.037,.05,.015);}}
  else if(kind==='partyhat'){cone(g,c,0,.94,0,.30,.73,9);ball(g,'#f5dfab',0,1.33,0,.09);for(const [x,y] of [[-.1,.83],[.08,1.02]]){const s=star(g,'#fff0c8',.065);s.position.set(x,y,.18);}}
  else if(['dinohat','berryhat','bunnyhat','treehat','santahat','elfhat'].includes(kind))holidayHat(g,kind,c);
  else if(kind==='headphones'){line(g,[[-.61,.12,-.05],[-.59,.54,-.05],[0,.77,-.05],[.59,.54,-.05],[.61,.12,-.05]],'#eee3cb',.06);for(const x of [-.61,.61]){sphere(g,c,x,.17,-.02,.13,.22,.22);sphere(g,'#f6e9d4',x,.17,.09,.14,.15,.12);}}
  else {const f=flower(g,c,kind==='sunflower'?.25:.2);f.position.set(.49,.53,.29);if(kind==='sunflower'){f.children.at(-1).material=mat('#a88452');}}
 }else if(slot==='neck'){
  if(kind==='collar'){const tor=mesh(g,new T.TorusGeometry(.35,.045,4,12),'#9dbbd0',0,0,0);tor.rotation.x=Math.PI/2;ball(g,'#e4c477',0,-.1,.36,.09);}
  else if(kind==='bow'){for(const x of [-.17,.17]){const b=cone(g,c,x,0,.37,.14,.27,3);b.rotation.z=x<0?-Math.PI/2:Math.PI/2;}ball(g,c,0,0,.39,.09);}
  else if(kind==='pearls'){for(let i=0;i<15;i++){const a=i*Math.PI*2/15;ball(g,c,Math.cos(a)*.34,0,Math.sin(a)*.4,.047);}const f=flower(g,'#ecd08b',.095);f.position.set(0,-.06,.44);}
  else if(kind==='tie'){const knot=box(g,c,0,-.03,.40,.13,.13,.06);knot.rotation.z=Math.PI/4;const tie=polygon(g,[[-.055,-.07],[.055,-.07],[.10,-.35],[0,-.44],[-.10,-.35]],c,.035);tie.position.z=.4;line(g,[[-.06,-.16,.445],[.07,-.21,.445]],'#ece6ca',.015);}
  else if(kind==='lace'){for(let i=0;i<12;i++){const a=i*Math.PI*2/12;ball(g,c,Math.cos(a)*.32,-.035,Math.sin(a)*.38,.09,.035,.10);}const f=flower(g,'#d6a4ad',.07);f.position.set(0,-.08,.43);}
  else{const v=polygon(g,[[-.38,.1],[.38,.1],[0,-.38]],c,.06);v.position.z=.3;if(kind==='sailor'){box(g,'#f6edda',0,-.02,.37,.52,.035,.02);}}
 }else{
  if(['wings','angel'].includes(kind)){for(const x of [-1,1]){const w=ball(g,c,x*.5,.2,-.1,.4,.55,.12);w.rotation.z=-x*.45;for(let i=0;i<3;i++)ball(g,c,x*(.45+i*.12),.15-i*.1,-.03,.16,.25,.1);}}
  else if(kind==='backpack'){for(const x of [-.23,.23])line(g,[[x,.36,.14],[x,.1,.35],[x,-.24,.05]],'#dccba7',.03);sphere(g,c,0,.02,-.58,.31,.35,.14);box(g,'#d9c29e',0,-.09,-.73,.33,.20,.06);box(g,'#e5d193',0,.16,-.74,.10,.08,.025);}
  else if(kind==='backbow'){for(const x of [-.24,.24]){const loop=ball(g,c,x,.12,-.50,.27,.22,.09);loop.rotation.z=-x;}ball(g,'#d7c8e1',0,.12,-.57,.09);for(const x of [-.11,.11]){const ribbon=box(g,c,x,-.16,-.51,.14,.34,.045);ribbon.rotation.z=x;}}
  else{line(g,[[-.3,.55,.31],[0,.2,.42],[.46,-.2,.1]],'#b28a64',.025);const bag=kind==='heartbag'?heart(g,c,.32):star(g,c,.3);bag.position.set(.5,-.12,.32);}
 }return g;
}
// v107: clothes fitted to the seated Jellybean body (built in its preview units, so they hug the chest instead of
// ballooning). Shirts end at the waist so the hips, thighs and paws stay visible; sleeves ride on the front legs.
function createSeatedOutfit(parent,item,fit){
 const g=group(parent);g.name='cat-outfit';const kind=item?.kind,c=item?.color||'#95b8c8';g.userData.kind=kind||'none';g.userData.sleeves=[];if(!kind||kind==='none')return g;
 const P=group(g);P.scale.set(fit.CX,fit.CY,fit.CZ);const {bw,bh}=fit,trim='#f8ecd0',FS={flatShading:CAT_FLAT,roughness:.86};
 const cy=.36*bh,rx=.36*bw+.035,ry=.34*bh+.03,rz=.33+.05,Y=t=>cy+t*ry;
 const frontZ=(x,y,extra=.012)=>rz*Math.sqrt(Math.max(.03,1-(x/rx)**2-((y-cy)/ry)**2))+extra;
 const bottom=Math.acos(Math.max(-1,Math.min(1,(kind.startsWith('dress')?.2*bh-cy:.17*bh-cy)/ry))),top=.42;
 const shell=mesh(P,new T.SphereGeometry(1,18,12,kind==='cape'?Math.PI*.78:0,kind==='cape'?Math.PI*1.44:Math.PI*2,top,bottom-top),c,0,cy,0,rx,ry,rz,{side:T.DoubleSide,...FS});shell.name='outfit-shell';g.userData.shell=shell;
 const at=(m,x,t,extra)=>{m.position.set(x,Y(t),frontZ(x,Y(t),extra));return m;};
 if(kind==='cape'){const pin=star(P,'#e8cb81',.07);at(pin,0,.86,.03);return g;}
 function band(t,color,tube=.014){const y=Y(t),f=Math.sqrt(Math.max(.05,1-t*t)),m=mesh(P,new T.TorusGeometry(1,tube,4,18),color,0,y,0,(rx+.004)*f,(rz+.004)*f,1);m.rotation.x=Math.PI/2;return m;}
 const FULL=['santasuit','treesuit','elfsuit','spacesuit','dinosuit'].includes(kind),fluff='#f8f2ea',gold='#e3c36f',red='#cf5e5c';g.userData.fullBody=FULL;
 band(Math.cos(bottom)*1.0,kind==='bee'?'#78644f':kind==='santasuit'?fluff:kind==='treesuit'?gold:kind==='elfsuit'?red:trim,kind==='santasuit'?.05:.014);
 if(FULL){for(const i of [1,3,4]){const p=fit.parts?.[i];if(!p)continue;const m=mesh(g,p.geometry,c,p.position.x,p.position.y,p.position.z,p.scale.x*1.07,p.scale.y*1.07,p.scale.z*1.07,FS);m.name='outfit-pants';}
  if(['santasuit','elfsuit'].includes(kind)){band(-.12,'#3f3532',.03);const buckle=box(P,gold,0,0,0,.11,.08,.02);at(buckle,0,-.12,.03);box(P,'#3f3532',buckle.position.x,buckle.position.y,buckle.position.z+.012,.06,.035,.01);}
  if(kind==='santasuit'){line(P,[[0,Y(.95),frontZ(0,Y(.95),.015)],[0,Y(.05),frontZ(0,Y(.05),.015)]],fluff,.035);for(const t of [.25,.6])at(ball(P,fluff,0,0,0,.035),0,t,.04);}
  if(kind==='treesuit'){const pts=[];for(let i=0;i<=12;i++){const t=-.45+i*.11,x=(i%2?.22:-.22)*Math.sqrt(Math.max(.1,1-t*t));pts.push([x,Y(t),frontZ(x,Y(t),.02)]);}line(P,pts.map(p=>[p[0],p[1],p[2]+.012]),gold,.024);const cols=['#d1605e','#e5c06c','#8dbbe0','#d1605e','#f4efe2'];[[-.14,-.3],[.16,-.05],[-.12,.2],[.13,.45],[0,-.48]].forEach(([x,t],i)=>at(ball(P,cols[i],0,0,0,.035),x,t,.03).material=mat(cols[i],{metalness:.3,roughness:.35}));const s=star(P,gold,.075);at(s,0,.75,.03);s.material=mat(gold,{emissive:gold,emissiveIntensity:.35});}
  if(kind==='elfsuit'){for(let i=0;i<9;i++){const a=-Math.PI*.8+i*Math.PI*1.6/8,x=Math.sin(a)*rx*.62,y=Y(.86),z=Math.cos(a)*rz*.62,pt=cone(P,red,x,y-.05,z,.075,.15,3);pt.rotation.x=Math.PI;pt.rotation.y=a;if(Math.abs(a)<1.3)ball(P,gold,x*1.08,y-.14,z*1.08+.01,.022).material=mat(gold,{metalness:.4,roughness:.3});}}
 }
 if(kind==='tee'||kind==='bee'){for(const t of (kind==='bee'?[-.2,.15,.5]:[-.15,.25,.6]))band(t,kind==='bee'?'#78644f':trim);}
 if(kind==='hoodie'||kind==='raincoat'){
  const hood=ball(P,c,0,Y(.88),-.17,.24*bw,.13,.15);hood.material=mat(c,FS);const rim=mesh(P,new T.TorusGeometry(1,.02,4,16),trim,0,Y(.9),-.05,.2*bw,.11,1);rim.rotation.x=-.25;
 }
 if(kind==='hoodie'){for(const x of [-.06,.06])line(P,[[x,Y(.9),frontZ(x,Y(.9))],[x,Y(.5),frontZ(x,Y(.5))]],trim,.01);const pocket=box(P,'#cfe0c5',0,0,0,.22,.09,.02);at(pocket,0,-.3,.01);
 }else if(kind.startsWith('dress')){
  const yT=Y(-.2),yB=.03,rT=rx*Math.sqrt(1-.04),rB=.44*bw,zs=Math.min(rz/rx,.3/rB);const skirt=mesh(P,new T.CylinderGeometry(rT,rB,1,16,1,true),c,0,(yT+yB)/2,-.02,1,yT-yB,zs,{side:T.DoubleSide,...FS});
  const hem=mesh(P,new T.TorusGeometry(1,.016,4,18),trim,0,yB,-.02,rB,rB*zs,1);hem.rotation.x=Math.PI/2;
  if(kind==='dress-berry'){for(const x of [-.1,.1])at(sphere(P,trim,0,0,0,.09,.05,.025),x,.86,.01);const berry=at(ball(P,'#c68188',0,0,0,.05,.06,.025),0,.4,.03);flower(P,'#94a57b',.02).position.copy(berry.position).add(new T.Vector3(0,.055,.01));}
  else if(!EXTRA.outfit[kind]){const f=flower(P,'#f6e2b9',.055);at(f,.15,.4,.02);}
 }else if(kind==='overalls'){
  const bib=box(P,'#7298b3',0,0,0,.24,.17,.025);at(bib,0,-.05,.012);for(const x of [-.12,.12]){line(P,[[x,Y(.95),frontZ(x,Y(.95),.02)],[x,Y(.15),frontZ(x,Y(.15),.02)]],c==='#7298b3'?trim:'#7298b3',.022);at(ball(P,'#e7ce85',0,0,0,.022),x,.28,.035);}
 }else if(kind==='cardigan'){
  line(P,[[0,Y(.95),frontZ(0,Y(.95),.02)],[0,Y(-.55),frontZ(0,Y(-.55),.02)]],trim,.013);for(const t of [-.25,.15,.55])at(ball(P,'#b49973',0,0,0,.02),.03,t,.03);
 }else if(kind==='sailor'){
  for(const side of [-1,1]){const collar=polygon(P,[[side*.02,Y(.97)],[side*.23,Y(.95)],[side*.12,Y(.55)]],trim,.018);collar.position.z=frontZ(side*.1,Y(.8),.0);}
  for(const side of [-1,1]){const bow=cone(P,'#718fae',side*.05,Y(.6),frontZ(0,Y(.6),.03),.04,.1,3);bow.rotation.z=side*Math.PI/2;}
 }else if(kind==='raincoat'){
  for(const t of [-.3,.1,.5])at(ball(P,'#efe2b7',0,0,0,.018),0,t,.02);const duck=at(ball(P,'#f6df94',0,0,0,.055,.058,.02),.15,.25,.025);ball(P,'#a78350',duck.position.x+.015,duck.position.y+.015,duck.position.z+.02,.007);cone(P,'#d89d61',duck.position.x+.05,duck.position.y,duck.position.z+.01,.012,.03,4).rotation.z=-Math.PI/2;
 }else if(kind==='pajama'){
  for(const t of [-.3,.1,.5])at(ball(P,trim,0,0,0,.014),0,t,.015);for(const [x,t] of [[-.15,.2],[.15,-.2]])at(star(P,'#f1d68c',.04),x,t,.015);
 }
 EXTRA.outfit[kind]?.sit({P,g,fit,c,Y,at,band,frontZ,FS,rx,ry,rz,cy});if(kind==='vest')return g;
 // sleeves: a looser hex tube over the upper front leg, with a trim cuff, so the paw stays joined to the body
 for(const leg of fit.legs){const s=mesh(leg,leg.geometry,c,0,.18,0,1.32,.64,1.32,FS);s.name='outfit-sleeve';g.userData.sleeves.push(s);if(FULL){const cuff=mesh(leg,leg.geometry,kind==='santasuit'?fluff:kind==='treesuit'?gold:kind==='elfsuit'?red:kind==='spacesuit'?'#c3cad0':'#eef0cf',0,-.13,0,kind==='santasuit'?1.55:1.42,.11,kind==='santasuit'?1.55:1.42,FS);cuff.name='outfit-cuff';g.userData.sleeves.push(cuff);}}
 return g;
}
export function createOutfit(parent,item,baby,teen){
 const g=group(parent);g.name='cat-outfit';const kind=item?.kind,c=item?.color||'#95b8c8';g.userData.kind=kind||'none';if(!kind||kind==='none')return g;
 const rx=.42-teen*.06-baby*.08,bh=.6-baby*.23,trim='#f8ecd0',sx=rx+.055,sy=bh+.045,sz=.465;
 const frontZ=(x,y,extra=.025)=>sz*Math.sqrt(Math.max(.05,1-(x/sx)**2-((y-.55)/sy)**2))+extra;
 const shell=mesh(g,new T.SphereGeometry(1,16,12,kind==='cape'?Math.PI*.85:0,kind==='cape'?Math.PI*1.3:Math.PI*2,.64,1.85),c,0,.55,0,sx,sy,sz,{side:T.DoubleSide});shell.name='outfit-shell';g.userData.shell=shell;
 if(kind==='cape'){
  const pin=star(g,'#e8cb81',.1);pin.position.set(0,.79,frontZ(0,.79,.04));return g;
 }
 for(const side of [-1,1]){const sleeve=sphere(g,c,side*.34,.49,.3,.145,.29-baby*.02,.17);sleeve.rotation.z=side*.1;}
 function band(y,color){const factor=Math.sqrt(Math.max(.1,1-((y-.55)/sy)**2)),m=mesh(g,new T.TorusGeometry(1,.018,4,16),color,0,y,0,(sx+.009)*factor,(sz+.009)*factor,1);m.rotation.x=Math.PI/2;return m;}
 if(kind==='tee'||kind==='bee'){for(const y of [.43,.55,.67])band(y,kind==='bee'?'#78644f':trim);}
 if(kind==='hoodie'){
  sphere(g,c,0,.83,-.14,rx*1.1,.29,.36);for(const x of [-.09,.09])line(g,[[x,.79,frontZ(x,.79)],[x,.59,frontZ(x,.59)]],trim,.012);box(g,'#cfe0c5',0,.43,frontZ(0,.43,.025),.27,.12,.025);
 }else if(kind.startsWith('dress')){
  const skirt=cyl(g,c,0,.33,0,sx,rx+.18,bh*.6,16);skirt.scale.z=sz*1.04/(rx+.18);const hem=mesh(g,new T.TorusGeometry(1,.018,4,16),trim,0,.33-bh*.3,0,rx+.18,sz*1.04,1);hem.rotation.x=Math.PI/2;const f=flower(g,'#f6e2b9',.075);f.position.set(.19,.64,frontZ(.19,.64,.035));
 }else if(kind==='overalls'){
  band(.79,trim);box(g,'#7298b3',0,.53,frontZ(0,.53),.32,.22,.035);for(const x of [-.17,.17]){line(g,[[x,.83,frontZ(x,.83,.035)],[x,.6,frontZ(x,.6,.035)]],c,.035);ball(g,'#e7ce85',x,.67,frontZ(x,.67,.06),.03);}
  if(kind==='dress-berry'){for(const x of [-.15,.15])sphere(g,trim,x,.80,frontZ(x,.80,.035),.14,.08,.035);const berry=ball(g,'#c68188',0,.64,frontZ(0,.64,.065),.07,.085,.035);flower(g,'#94a57b',.025).position.copy(berry.position).add(new T.Vector3(0,.08,.01));}
 }else if(kind==='cardigan'){
  line(g,[[0,.84,frontZ(0,.84,.04)],[0,.26,frontZ(0,.26,.04)]],trim,.018);for(const y of [.39,.53,.67])ball(g,'#b49973',.035,y,frontZ(.035,y,.06),.027);
 }else if(kind==='sailor'){
  for(const side of [-1,1]){const collar=polygon(g,[[side*.03,.81],[side*.32,.83],[side*.18,.60]],trim,.025);collar.position.z=.39;}for(const side of [-1,1]){const bow=cone(g,'#718fae',side*.08,.65,.48,.055,.14,3);bow.rotation.z=side*Math.PI/2;}
 }else if(kind==='raincoat'){
  sphere(g,c,0,.83,-.15,rx*1.12,.28,.35);for(const y of [.41,.58,.72])ball(g,'#efe2b7',0,y,frontZ(0,y,.035),.025);const duck=ball(g,'#f6df94',.19,.61,frontZ(.19,.61,.045),.075,.08,.025);ball(g,'#a78350',.21,.63,duck.position.z+.027,.009);cone(g,'#d89d61',.22,.58,duck.position.z+.03,.025,.06,4).rotation.x=Math.PI/2;
 }else if(kind==='pajama'){
  for(const y of [.43,.55,.67])ball(g,trim,0,y,frontZ(0,y),.019);for(const [x,y] of [[-.18,.57],[.19,.45]]){const s=star(g,'#f1d68c',.055);s.position.set(x,y,frontZ(x,y));}
 }
 return g;
}
// Jellybean low-poly look: faceted icosahedron (detail 2) with sphere-style UVs so
// texture-based coats (calico) land exactly where they did on the old smooth sphere.
// v101: turned so no polyhedron edge runs down the middle of the face (it lit one half lighter, like a split face).
const CAT_FACET_TURN=[0,0,Math.PI/2];
const CAT_FLAT=true; // v105: crisp low-poly facets, as in the approved Jellybean design
// Jellybean preview options per growth stage (port of preview3.html jelly()) and its world size (silhouette-matched to the game cat).
const JELLY={thigh:.8,headY:.3,bodyW:.95,bodyH:1,tail:1.15},JELLY_K=[[1,.7032],[10,.7797],[25,.9173],[40,1.0684],[50,1.194]];
function jellyOptions(level){const p=catGrowthProfile(level),A=catGrowthProfile(50),r=k=>p[k]/A[k];return{thigh:JELLY.thigh,bodyW:JELLY.bodyW*r('torsoX'),bodyH:JELLY.bodyH*r('torsoY'),headY:JELLY.headY*r('headY'),tail:JELLY.tail*r('tail'),tailTip:level>=10,neck:.55-(1-r('torsoY'))*.2};}
function jellyWorldScale(level){const L=Math.max(1,Math.min(50,level));for(let i=1;i<JELLY_K.length;i++){const [l0,k0]=JELLY_K[i-1],[l1,k1]=JELLY_K[i];if(L<=l1)return k0+(k1-k0)*(L-l0)/(l1-l0);}return JELLY_K.at(-1)[1];}
function facetedCatGeometry(detail=2){const g=new T.IcosahedronGeometry(1,detail);g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...CAT_FACET_TURN)));{const np=g.attributes.position,nn=new Float32Array(np.count*3),nv=new T.Vector3();for(let i=0;i<np.count;i++){nv.fromBufferAttribute(np,i).normalize();nn[i*3]=nv.x;nn[i*3+1]=nv.y;nn[i*3+2]=nv.z;}g.setAttribute('normal',new T.BufferAttribute(nn,3));}const pos=g.attributes.position,uv=new Float32Array(pos.count*2),v=new T.Vector3();
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).normalize();let u=Math.atan2(v.z,-v.x)/(Math.PI*2);if(u<0)u+=1;uv[i*2]=u;uv[i*2+1]=1-Math.acos(Math.max(-1,Math.min(1,v.y)))/Math.PI;}
 for(let i=0;i<pos.count;i+=3){const us=[uv[i*2],uv[i*2+2],uv[i*2+4]];if(Math.max(...us)-Math.min(...us)>.5)for(let k=0;k<3;k++)if(us[k]<.5)uv[(i+k)*2]+=1;}
 g.setAttribute('uv',new T.BufferAttribute(uv,2));
 // Stretch so the bounds are exactly ±1 like the old sphere: contacts, anchors and fits stay unchanged.
 g.computeBoundingBox();const b=g.boundingBox;g.scale(1/Math.max(-b.min.x,b.max.x),1/Math.max(-b.min.y,b.max.y),1/Math.max(-b.min.z,b.max.z));g.computeBoundingBox();g.computeBoundingSphere();return g;}
// Fuller lower cheeks shaped into the face itself, so shading flows without a seam. Extents stay within ±1.
function chubbyFaceGeometry(){const g=facetedCatGeometry().clone(),pos=g.attributes.position,nor=g.attributes.normal,v=new T.Vector3(),n=new T.Vector3();
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);const c=Math.exp(-(((v.y+.5)/.27)**2)),sx=1+.075*c,sz=1+.05*c;pos.setXYZ(i,v.x*sx,v.y,v.z*sz);n.fromBufferAttribute(nor,i);n.set(n.x/sx,n.y,n.z/sz).normalize();nor.setXYZ(i,n.x,n.y,n.z);}
 pos.needsUpdate=true;nor.needsUpdate=true;g.computeBoundingBox();{const b=g.boundingBox,kx=1/Math.max(1,-b.min.x,b.max.x),kz=1/Math.max(1,-b.min.z,b.max.z);if(kx<1||kz<1)g.scale(kx,1,kz);}g.computeBoundingBox();g.computeBoundingSphere();return g;}
export const CAT_FACETED=true;
export function catRoundMesh(p,c,x=0,y=0,z=0,sx=1,sy=sx,sz=sx){return mesh(p,geom('cat-round-ico2t',()=>facetedCatGeometry(2)),c,x,y,z,sx,sy,sz,{flatShading:CAT_FLAT,roughness:.84});}
// Small body parts: in the facet style they use larger, cleaner facets.
export function catPartMesh(p,c,x=0,y=0,z=0,sx=1,sy=sx,sz=sx){return CAT_FLAT?mesh(p,geom('cat-round-ico1t',()=>facetedCatGeometry(1)),c,x,y,z,sx,sy,sz,{flatShading:true,roughness:.84}):catRoundMesh(p,c,x,y,z,sx,sy,sz);}
// Pear-shaped sitting torso: narrower chest, round bottom. Extents stay within ±1.
function pearTorsoGeometry(){const g=facetedCatGeometry(2).clone(),pos=g.attributes.position,nor=g.attributes.normal,v=new T.Vector3(),n=new T.Vector3();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);const k=1-.2*Math.max(0,v.y)**1.3,kz=1-.12*Math.max(0,v.y)**1.3;pos.setXYZ(i,v.x*k,v.y,v.z*kz);n.fromBufferAttribute(nor,i);n.set(n.x/k,n.y,n.z/kz).normalize();nor.setXYZ(i,n.x,n.y,n.z);}pos.needsUpdate=true;nor.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();return g;}
// Tail: rounded tube that tapers to a soft round tip.
export function catTail(p,points,color,r0=.085,r1=.05){const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),segs=points.length*6,radial=CAT_FLAT?5:8,g=new T.TubeGeometry(curve,segs,1,radial,false),pos=g.attributes.position,v=new T.Vector3();
 for(let i=0;i<=segs;i++){const t=i/segs,c=curve.getPointAt(t),r=r0+(r1-r0)*Math.pow(t,.85);for(let j=0;j<=radial;j++){const k=i*(radial+1)+j;v.fromBufferAttribute(pos,k).sub(c).multiplyScalar(r).add(c);pos.setXYZ(k,v.x,v.y,v.z);}}
 pos.needsUpdate=true;g.computeVertexNormals();const m=mesh(p,g,color,0,0,0,1,1,1,{flatShading:CAT_FLAT,roughness:.84});const end=points.at(-1),tip=catPartMesh(p,color,end[0],end[1],end[2],r1,r1,r1);const root=catPartMesh(p,color,...points[0],r0,r0,r0);return m;}
export function createCat(level=1,decor={},lookup=()=>null){
 const selectedCoat=lookup(decor.fur)?.furPalette||{id:'cheese',name:'치즈냥',body:'#dca970',face:'#e7b77d',ear:'#dca66c',paws:'#e8bd84',belly:'#f4deaf',muzzle:'#f8e5be',stripe:'#bd894f',tail:'#ce995f',eyes:'#473d32',whisker:'#a38561',pattern:'tabby'};
 const coat=selectedCoat.photoPattern?{...selectedCoat,eyes:'#473d32',whisker:'#a38561',lightEyes:false}:selectedCoat;
 const shape=catGrowthProfile(level),t=(level-1)/49,baby=Math.max(0,1-(level-1)/24),teen=Math.max(0,1-Math.abs(level-25)/20),g=group(),body=group(g),torso=group(body),head=group(body),feet=[],frontLegs=[],skinParts=[];
 // v105: the sitting cat is the approved Jellybean design (mycat.js preview), stage by stage.
 // Preview coordinates map onto the torso so outfits/gear (scaled by torso.scale) wrap the main body.
 const J=jellyOptions(level),K=jellyWorldScale(level),U=K/shape.scale,CX=.42/.36,CY=1.65,CZ=.37/.33;
 torso.scale.set(U/CX,U/CY,U/CZ);
 const roundCat=catRoundMesh,bw=J.bodyW,bh=J.bodyH,th=J.thigh;
 const jp=(part,x,y,z,sx,sy,sz)=>{part.position.set(x*CX,y*CY,z*CZ);part.scale.set(sx*CX,sy*CY,sz*CZ);return part;};
 head.scale.set(shape.headX*.86,shape.headY,shape.headZ);head.position.set(0,(.36*bh+.34*bh+J.headY*J.neck)*U,.04*U);
 const bodyCenter=.36*bh*CY,bodyHeight=.34*bh*CY;
 skinParts.push(jp(roundCat(torso,coat.body),0,.36*bh,0,.36*bw,.34*bh,.33));
 skinParts.push(jp(roundCat(torso,coat.body),0,.245*bh,-.04,.40*bw,.24*bh,.34));// v108: haunch base sits on the seat instead of sinking below the paws
 skinParts.push(jp(roundCat(torso,coat.belly),0,.33*bh,.24,.22*bw,.24*bh,.1));
 const backPaws=[];
 for(const sd of [-1,1]){
  skinParts.push(jp(roundCat(torso,coat.body),sd*(.25-(1-th)*.12)*bw,.16*bh,0,.15*th,.14*bh*th,.19*th));
  backPaws.push(jp(catPartMesh(torso,coat.paws),sd*.27*bw,.05,.15,.1,.05,.115));
  const leg=mesh(torso,geom('cat-leg-hex',()=>new T.CylinderGeometry(.068,.075,1,6)),coat.body,0,0,0,1,1,1,{flatShading:CAT_FLAT,roughness:.84});leg.position.set(sd*.12*bw*CX,.15*bh*CY,.22*CZ);leg.scale.set(CX,.26*bh*CY,CZ);leg.rotation.x=.08;frontLegs.push(leg);
  feet.push(jp(catPartMesh(torso,coat.paws),sd*.12*bw,.05,.275,.082,.05,.095));
 }
const faceMesh=roundCat(head,coat.face,0,0,0,.68+baby*.025,.56+baby*.035,.5);faceMesh.name='cat-head-surface';
 // v105: plain round face, no cheek bulge.
 // v105: Jellybean v5 head features, written in preview head units inside a group scaled onto this face.
 const PA=catGrowthProfile(50),pr=k=>shape[k]/PA[k],HX=.33*pr('headX'),HY=.3*pr('headY'),HZ=.3*pr('headZ'),FX=.68+baby*.025,FY=.56+baby*.035,FZ=.5,GX=FX/HX,GY=FY/HY,GZ=FZ/HZ;
 const pv=group(head);pv.scale.set(GX,GY,GZ);const pface=(x,y)=>HZ*Math.sqrt(Math.max(.05,1-(x/HX)**2-(y/HY)**2));
 const earK=level<=10?1:level>=25?.76:1-(level-10)/15*.24,earWK=level<=10?1:level>=25?.9:1-(level-10)/15*.1,EH=.26*pr('ear')*earK,EW=.14*(.75+.25*pr('ear'))*earWK,ETILT=.22+(1-pr('ear'))*.35;
 for(const sd of [-1,1]){const x=sd*.46,earColor=coat.photoPattern?photoFurColor(coat,'head',x<0?.12:.88,.05):coat.pattern==='calico'?(x<0?coat.patchWarm||'#c99769':coat.patchDark||'#69706c'):coat.ear;
  const ear=group(pv,sd*HX*.58,HY*.62,-HZ*.05);ear.rotation.set(-.12,sd*.3,-sd*ETILT);
  const e=mesh(ear,geom('cat-ear-4',()=>new T.ConeGeometry(1,1,4)),earColor,0,EH/2,0,EW,EH,EW*.62,{flatShading:true,roughness:.84});e.rotation.y=sd*Math.PI/4;
  const sh=new T.Shape();sh.moveTo(-EW*.55,0);sh.lineTo(EW*.55,0);sh.lineTo(0,EH*.78);sh.closePath();const inner=mesh(ear,new T.ShapeGeometry(sh),'#e9a59a',0,EH*.08,EW*.36,1,1,1,{side:T.DoubleSide,flatShading:true});inner.rotation.x=-.18;}
 const stripes=group(head);stripes.visible=coat.pattern==='tabby'&&!coat.photoPattern;
 // v102: stripes sit on the real (fuller, faceted) face surface, found by casting a ray at it.
 const faceProbe=new T.Mesh(faceMesh.geometry);faceMesh.updateMatrix();faceProbe.matrixAutoUpdate=false;faceProbe.matrix.copy(faceMesh.matrix);faceProbe.matrixWorld.copy(faceMesh.matrix);const faceRay=new T.Raycaster();
 const faceZ=(x,y)=>{faceRay.set(new T.Vector3(x,y,2),new T.Vector3(0,0,-1));const hit=faceRay.intersectObject(faceProbe,false)[0];return (hit?hit.point.z:.5*Math.sqrt(Math.max(.02,1-(x/(.68+baby*.025))**2-(y/(.56+baby*.035))**2)))+.009;};
 // v106: eyes, nose, mouth, whiskers and blush sit on the actual faceted face (surfG: head units, surfP: preview units).
 const surfG=(x,y)=>faceZ(x,y)-.009,surfP=(x,y)=>surfG(x*GX,y*GY)/GZ;
 function paintStripe(x0,x1,y0,y1){
  const v=[],ix=[],steps=5;for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){const x=x0+(x1-x0)*i/steps,y=y0+(y1-y0)*j/steps;v.push(x,y,faceZ(x,y)-.006);}
  for(let j=0;j<steps;j++)for(let i=0;i<steps;i++){const n=j*(steps+1)+i;ix.push(n,n+1,n+steps+1,n+1,n+steps+2,n+steps+1);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals();mesh(stripes,geo,coat.stripe,0,0,0,1,1,1,{side:T.DoubleSide,flatShading:false,roughness:.9});
 }
 for(const x of [-.15,0,.15])paintStripe(x-.018,x+.018,.30,.44);
 for(const side of [-1,1])for(let i=0;i<2;i++)paintStripe(side*.48,side*.62,-.02-i*.11-.011,-.02-i*.11+.011);
 const muzzleParts=[],MY=-HY*.36;for(const sd of [-1,1])muzzleParts.push(mesh(pv,geom('cat-ico1m',()=>new T.IcosahedronGeometry(1,1)),coat.muzzle,sd*.04,MY,surfP(sd*.04,MY)-.026,.084,.068,.056,{flatShading:true,roughness:.84}));for(const m of muzzleParts)m.name='cat-muzzle';// v107: plumper muzzle pads that touch
 if(coat.pattern==='calico'&&!coat.photoPattern){paintCalicoMesh(faceMesh,coat,'head');paintCalicoMesh(skinParts[0],coat,'body');}
 if(['tuxedo','bicolor'].includes(coat.pattern)&&!coat.photoPattern){const blaze=polygon(head,[[-.1,-.18],[.1,-.18],[0,.12]],coat.muzzle,.025);blaze.position.z=.493;}
 const nose=cone(head,'#b78078',0,(MY+.045)*GY,surfG(0,(MY+.045)*GY)+.014*GZ,.066,.05,3);nose.rotation.x=Math.PI/2+.2;nose.rotation.z=Math.PI;
 const eyes=group(head),closed=group(head),sad=group(head);
 // Eye/muzzle heights stay on the canonical face features (fur-design eyeY .44 / muzzleY .665)
 // so saved photo coats keep lining up with the face.
 const ER=.044*.85*pr('eye'),EYP=-.01,EXP=HX*.42,EY=EYP*GY,DY=EY-.07;
 for(const x of [-EXP*GX,EXP*GX]){
  const eyeX=ER*U/head.scale.x,eyeY=ER*1.3*U/head.scale.y; // v107: same on-screen size and 1.3 tall oval as the Jellybean draft at every stage
  // v106: eye lenses lie flat on the face (aligned to its surface normal), so they don't stick out in side view.
  {const gz=surfG(x,EY),n=new T.Vector3(x/FX**2,EY/FY**2,gz/FZ**2).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),n),disc=geom('cat-eye-lens',()=>new T.IcosahedronGeometry(1,1));
   const at=(dx,dy,lift)=>{const px=x+dx,py=EY+dy;return new T.Vector3(px,py,surfG(px,py)).addScaledVector(n,lift);};
   const eye=mesh(eyes,disc,coat.eyes,0,0,0,eyeX,.014,eyeY,{flatShading:true,roughness:.6});eye.position.copy(at(0,0,-.004));eye.quaternion.copy(q);eye.name=x<0?'cat-eye-left':'cat-eye-right';
   if(coat.lightEyes||['snow','black','silver','tuxedo'].includes(coat.id)){const iris=mesh(eyes,disc,'#3d4841',0,0,0,eyeX*.45,.012,eyeY*.7,{flatShading:true});iris.position.copy(at(0,0,-.001));iris.quaternion.copy(q);}
   const hl=geom('cat-ico0',()=>new T.IcosahedronGeometry(1,0));const h1=mesh(eyes,hl,'#ffffff',0,0,0,eyeX*.36,eyeX*.36,eyeX*.08,{flatShading:true,roughness:.3});h1.position.copy(at(-eyeX*.28,eyeY*.36,.011));h1.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2));
   const h2=mesh(eyes,hl,'#ffffff',0,0,0,eyeX*.2,eyeX*.2,eyeX*.05,{flatShading:true,roughness:.3});h2.position.copy(at(eyeX*.32,-eyeY*.32,.01));h2.quaternion.copy(h1.quaternion);}
  line(closed,[[x-.065,.045+DY,surfG(x-.065,.045+DY)+.006],[x,.085+DY,surfG(x,.085+DY)+.008],[x+.065,.045+DY,surfG(x+.065,.045+DY)+.006]],'#5c4936',.014);
  // v101 'wanting something' face: glossy pleading eyes and soft little brows instead of dark slits and heavy frowning brows.
  {const inward=-Math.sign(x),sadW=eyeX*1.1,sadH=eyeY*1.06;roundCat(sad,coat.eyes,x,EY-.008,surfG(x,EY-.008)-.01,sadW,sadH,.04);if(coat.lightEyes||['snow','black','silver','tuxedo'].includes(coat.id))roundCat(sad,'#3d4841',x,EY-.008,surfG(x,EY-.008)+.028,sadW*.37,sadH*.70,.014);ball(sad,'#fff8e8',x+inward*sadW*.22,EY+sadH*.36,surfG(x,EY)+.04,sadW*.40);ball(sad,'#fff8e8',x-inward*sadW*.3,EY-sadH*.4,surfG(x,EY)+.038,sadW*.17);line(sad,[[x-inward*.05,EY+.122,surfG(x-inward*.05,EY+.122)+.005],[x,EY+.13,surfG(x,EY+.13)+.006],[x+inward*.04,EY+.148,surfG(x+inward*.04,EY+.148)+.005]],'#8d6f57',.011);}
  {const sd=Math.sign(x),bx=sd*FX*.5,by=(EYP-HY*.24)*GY,bz=surfG(bx,by),n=new T.Vector3(bx/FX**2,by/FY**2,bz/FZ**2).normalize();const blush=mesh(head,geom('cat-eye-lens',()=>new T.IcosahedronGeometry(1,1)),'#ef9f95',0,0,0,.06*GX,.008,.06*.6*GY,{transparent:true,opacity:.9,flatShading:true});blush.position.set(bx,by,bz).addScaledVector(n,-.002);blush.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n);blush.visible=!coat.photoPattern;}
  {const sd=Math.sign(x),wx=sd*HX*.45;for(let i=0;i<2;i++)line(pv,[[wx,MY+.01-i*.035,surfP(wx,MY)],[sd*HX*1.15,MY+.03-i*.07,surfP(wx,MY)-.07]],coat.whisker,.0045);}
 }
 const smile=group(head);smile.scale.set(GX,GY,GZ);for(const sd of [-1,1])line(smile,[[0,MY+.02,surfP(0,MY)+.022],[sd*.02,MY-.012,surfP(0,MY)+.024],[sd*.045,MY+.002,surfP(sd*.04,MY)+.014]],'#8f6550',.006);
 const yawnMouth=group(head,0,(MY-.03)*GY,surfG(0,(MY-.03)*GY)+.004);roundCat(yawnMouth,'#a57876',0,0,0,.064,.078,.018);roundCat(yawnMouth,'#e7ada8',0,-.035,.019,.04,.025,.009);yawnMouth.visible=false;
 const dental=group(head,0,-.28,.535);roundCat(dental,'#cc9690',0,0,0,.25,.14,.055);roundCat(dental,'#edbbb2',0,-.075,.055,.12,.045,.01);
 roundCat(dental,'#fff6df',0,.075,.054,.22,.03,.025);roundCat(dental,'#fff6df',0,-.082,.057,.14,.023,.016);
 for(const x of [-.18,.18]){const tooth=cone(dental,'#fff9e8',x,.015,.07,.035,.11,5);tooth.rotation.z=Math.PI;}
 const toothSpots=[];for(let i=0;i<6;i++){const x=(i%3-1)*.115,y=i<3?.065:-.084;toothSpots.push(ball(dental,'#ae996e',x,y,.085,.025,.018,.012));}
 const tongue=roundCat(head,'#e3a19e',0,-.3,.588,.07,.095,.018);tongue.visible=false;
 const tl=J.tail,tail=group(body,-.18*U,.12*U,-.22*U);tail.scale.setScalar(U);{const pts=[[-.18,.12,-.22],[-.42*tl,.14,-.18],[-.5*tl,.34*tl,-.05],[-.43*tl,.52*tl,.04]].map(([x,y,z])=>[x+.18,y-.12,z+.22]);mesh(tail,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),12,.058,5,false),coat.tail,0,0,0,1,1,1,{flatShading:CAT_FLAT,roughness:.84});if(J.tailTip){const e=pts.at(-1);mesh(tail,geom('cat-tail-tip',()=>new T.IcosahedronGeometry(1,0)),coat.stripe||coat.tail,e[0],e[1]+.01,e[2],.065,.065,.065,{flatShading:CAT_FLAT,roughness:.84});}}
 // v107: the face features moved (Jellybean); saved and new photo coats are drawn for the canonical features
 // (eye .44, muzzle .665, mouth .68), so head UVs are bent to put those spots on the new eyes, muzzle and mouth.
 const yOld=v=>(.5-v)*2*FY,faceWarpPts=[[-FY,-FY],[(MY-.012)*GY,yOld(.68)],[MY*GY,yOld(.665)],[EY,yOld(.44)],[FY,FY]];
 const faceWarp=y=>{const P=faceWarpPts;if(y<=P[0][0])return y;for(let i=1;i<P.length;i++)if(y<=P[i][0]){const [a0,b0]=P[i-1],[a1,b1]=P[i];return b0+(b1-b0)*(y-a0)/(a1-a0);}return y;};
 if(coat.photoPattern){const headBasis=[0,0,.68+baby*.025,.56+baby*.035],bodyBasis=[0,bodyCenter,.42-teen*.06-baby*.08,bodyHeight];const warpKey='jb'+level;paintPhotoMesh(faceMesh,coat,'head',{basis:headBasis,warpY:faceWarp,warpKey});pv.updateMatrix();for(const part of muzzleParts)paintPhotoMesh(part,coat,'head',{basis:headBasis,parentMatrix:pv.matrix,warpY:faceWarp,warpKey});for(const part of [...skinParts,...frontLegs,...feet,...backPaws])paintPhotoMesh(part,coat,'body',{basis:bodyBasis});tail.traverse(n=>{if(n.isMesh)n.material=mat(photoFurColor(coat,'body',.85,.85),{flatShading:CAT_FLAT,roughness:.79});});}
 const outfitItem=lookup(decor.outfit),outfit=createSeatedOutfit(body,outfitItem,{bw,bh,CX,CY,CZ,legs:frontLegs,parts:skinParts}),covered=outfitItem&&!['none','cape'].includes(outfitItem.kind);
 outfit.scale.copy(torso.scale);if(covered)for(const part of outfit.userData.fullBody?skinParts:[skinParts[0],skinParts[2],...(String(outfitItem.kind).startsWith('dress')?[skinParts[1]]:[])])part.visible=false;
 const gearHead=accessory(head,lookup(decor.head),'head'),gearNeck=accessory(body,lookup(decor.neck),'neck'),gearFace=faceAccessory(head,lookup(decor.face),(x,y)=>{g.updateMatrixWorld(true);const skin=[];head.traverse(o=>{if(o.isMesh&&o.visible)skin.push(o);});const from=head.localToWorld(new T.Vector3(x,y,3)),hit=new T.Raycaster(from,head.localToWorld(new T.Vector3(x,y,-3)).sub(from).normalize()).intersectObjects(skin.filter(m=>{for(let p=m;p&&p!==head;p=p.parent)if(p===gearHead||p.name==='cat-face-gear')return false;return true;}),false)[0];return hit?head.worldToLocal(hit.point.clone()).z:.45;});{const nY=(.6+.04*Math.min(1,level/20))*bh,k=Math.sqrt(1-((nY-.36*bh)/(.34*bh))**2),outfitFit=(dx,dz)=>{if(!outfitItem||!outfit.children.length)return 0;g.updateMatrixWorld(true);const rc=new T.Raycaster();let best=0;for(const y of (['bandana','sailor','tie'].includes(lookup(decor.neck)?.kind)?[0,.05,.1,.15,.2,.24]:[0,.04,.08]).map(d=>nY*U-d)){const from=body.localToWorld(new T.Vector3(dx*5,y,dz*5)),to=body.localToWorld(new T.Vector3(0,y,0));rc.set(from,to.sub(from).normalize());const h=rc.intersectObject(outfit,true)[0];if(h){const p=body.worldToLocal(h.point.clone());best=Math.max(best,(dx?p.x:p.z)/U);}}return best;},rx=.36*bw*k+.03,rz=Math.max(.33*k+.03,outfitFit(0,1)+.035);gearNeck.position.set(0,nY*U,0);gearNeck.scale.set(rx/.35*U,rx/.35*U,rz/.35*U);}/* v108: collar sits around the chest just under the chin of the sitting pose */const backItem=lookup(decor.back),gearBack=accessory(body,backItem,'back');gearBack.scale.copy(torso.scale);gearBack.position.set(0,.55*torso.scale.y,['wings','angel'].includes(backItem?.kind)?-.2:.1);
 g.userData.cat={faceWarp,shape,headNarrow:.86,restHeadScale:head.scale.clone(),coat,outfit,outfitItem,skinParts,body,torso,head,eyes,closed,sad,smile,yawnMouth,dental,toothSpots,tongue,tail,feet,frontLegs,gearHead,gearNeck,gearBack,gearFace,baby};dental.visible=false;closed.visible=false;sad.visible=false;
 g.scale.setScalar(shape.scale);return g;
}
// Place grooming effects on the visible surface, including a worn garment.
export function catSurfaceAnchor(cat,area,x,y){
 const c=cat.userData.cat,parent=area==='head'?c.head:c.torso;cat.updateMatrixWorld(true);
 const origin=parent.localToWorld(new T.Vector3(x,y,3)),direction=parent.localToWorld(new T.Vector3(x,y,2)).sub(origin).normalize(),ray=new T.Raycaster(origin,direction);
 const hit=ray.intersectObjects(area==='head'?[c.head]:[c.torso,c.outfit],true).find(h=>{for(let n=h.object;n;n=n.parent)if(!n.visible||n.userData.furKnot)return false;return true;});
 if(!hit)return {position:new T.Vector3(x,y,.47),normal:new T.Vector3(0,0,1)};
 const normal=hit.face.normal.clone().applyMatrix3(new T.Matrix3().getNormalMatrix(hit.object.matrixWorld)).normalize().transformDirection(parent.matrixWorld.clone().invert());
 return {position:parent.worldToLocal(hit.point.clone()).addScaledVector(normal,.035),normal};
}
export function tool(kind){const g=group();
 if(kind==='pet'||kind==='pat'){
  const skin='#e8bb99';ball(g,skin,0,0,0,.22,.24,.075);for(let i=0;i<4;i++){const f=cyl(g,skin,-.16+i*.1,.28+(i===1||i===2?.04:0),0,.045,.05,.36,6);ball(g,skin,f.position.x,f.position.y+.18,0,.045,.05,.045);}const thumb=cyl(g,skin,-.27,.02,0,.065,.075,.25,6);thumb.rotation.z=-.6;box(g,'#92a28a',0,-.22,0,.32,.15,.17);g.rotation.z=-.25;
 }else if(kind==='brush'){
  box(g,'#b88962',0,-.28,0,.11,.55,.09);ball(g,'#91aaa1',0,.05,0,.24,.3,.08);box(g,'#d9c3a2',0,.05,.07,.32,.4,.04);for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)cyl(g,'#8e8069',x*.1,.05+y*.12,.14,.012,.012,.08,5).rotation.x=Math.PI/2;
 }else if(kind==='teeth'){
  box(g,'#87aaa9',.45,-.08,0,.95,.1,.08);box(g,'#bed9ce',-.05,0,0,.4,.16,.11);for(let i=0;i<6;i++)box(g,'#fff9e9',-.21+i*.065,.13,0,.045,.13,.09);g.rotation.z=-.15;
 }else if(kind==='shovel'){
  box(g,'#bc9877',0,.37,0,.1,.75,.08);box(g,'#c7a17e',0,.8,0,.34,.08,.09);box(g,'#97b198',0,-.18,0,.48,.52,.08);for(let i=0;i<4;i++)box(g,'#dce6ce',-.16+i*.11,-.2,.05,.035,.3,.025);
 }else if(kind==='bathsoap'){
  sphere(g,'#d7a9ae',0,0,0,.24,.11,.16);box(g,'#edd3c6',0,.075,.02,.20,.025,.14);const bubbles=group(g);for(let i=0;i<5;i++)sphere(bubbles,'#f9f9ef',Math.sin(i*2.4)*.19,.13+i%2*.06,Math.cos(i*2.4)*.08,.045+i%2*.025);g.userData.flow=bubbles;
 }else if(kind==='bathwater'){
  const handle=box(g,'#9fbdb8',.20,-.13,0,.11,.43,.10);handle.rotation.z=-.45;const head=cyl(g,'#cbd9ca',.04,.14,0,.18,.18,.065,14);head.rotation.x=Math.PI/2;for(let i=0;i<7;i++)ball(g,'#8da9ad',.04+Math.cos(i*2.4)*.10,.14+Math.sin(i*2.4)*.10,.043,.013);const spray=group(g);for(let i=0;i<5;i++)line(spray,[[.03+(i-2)*.045,.12,.07],[-.18+(i-2)*.07,-.18,.12]],'#b3d6d8',.010);g.userData.flow=spray;
 }else if(kind==='bathdryer'){
  sphere(g,'#b4b3cb',.18,.13,0,.28,.14,.13);const nozzle=cyl(g,'#9c9db4',-.10,.13,0,.10,.12,.24,12);nozzle.rotation.z=Math.PI/2;box(g,'#b2acc7',.33,-.12,0,.11,.34,.12);ball(g,'#e7d9bc',.34,-.10,.07,.03,.05,.02);const wind=group(g);for(let i=0;i<3;i++)line(wind,[[-.22,.05+i*.08,.03],[-.35,.08+i*.08,.03],[-.48,.03+i*.08,.04]],'#e3e9dc',.010);g.userData.flow=wind;
 }else if(kind==='clippers'){
  const jaws=[];for(const side of [-1,1]){const jaw=group(g,side*.065,0,.11),blade=mesh(jaw,new T.RingGeometry(.08,.145,14,1,side<0?Math.PI/2:-Math.PI/2,Math.PI),'#bfc8c7',0,0,0,1,1,1,{side:T.DoubleSide,roughness:.35,metalness:.45});jaws.push(jaw);const arm=box(g,'#bcc6c2',side*.12,-.27,.035,.075,.48,.07);arm.rotation.z=-side*.27;const handle=mesh(g,new T.TorusGeometry(.155,.045,7,22),'#94b9ac',side*.235,-.61,.03);handle.scale.y=1.27;}
  const pivot=cyl(g,'#e0d0a8',0,-.26,.09,.043,.043,.035,10);pivot.rotation.x=Math.PI/2;g.userData.clippers={jaws};
 }else if(kind==='churu'){
  const packet=group(g);packet.name='churu-packet';box(packet,'#d39b88',0,-.5,0,.22,1.15,.07);box(packet,'#efd5aa',0,.025,.015,.23,.1,.085);box(packet,'#fff1d6',0,-.42,.052,.14,.43,.015);const f=fish(packet,'#bc9074',.045);f.position.set(0,-.38,.08);for(let i=0;i<3;i++)box(packet,'#b98073',0,-1+i*.03,.05,.2,.012,.012);
  const paste=group(g,0,.075,0);paste.name='paste';const column=cyl(paste,'#deb28d',0,0,0,.025,.028,1,8);column.name='paste-column';const tip=sphere(paste,'#e5bc99',0,0,0,.025,.014,.025);tip.name='paste-tip';paste.visible=false;
  g.userData.churu={packet,paste,column,tip,length:0,squeeze:0};

 }return g;
}
export function animateChuruStick(stick,pending,pressed,dt=1/30){
 const data=stick.userData.churu;if(!data)return;
 const target=.085*Math.max(0,Math.min(1,pending/.25)),blend=1-Math.exp(-Math.max(0,Math.min(.1,dt))*11);
 data.length+=(target-data.length)*blend;data.squeeze+=((pressed?.08:0)-data.squeeze)*blend;
 data.packet.scale.x=1-data.squeeze;data.paste.visible=data.length>.001;
 data.column.scale.y=Math.max(.001,data.length);data.column.position.y=data.length/2;
 data.tip.position.y=data.length;data.tip.scale.y=Math.min(.014,data.length*.32);
}
export function curtainModel(item){
 const color=item.color,kind=item.kind,g=group();g.name='room-curtain';g.userData.style=kind||'linen';
 for(let i=0;i<5;i++){
  const px=(i-2)*.085,pz=Math.sin(i*1.7)*.045,tint=kind==='stripedcurtain'&&i%2?'#eee5d1':i%2?color:new T.Color(color).multiplyScalar(.94).getStyle();
  const panel=box(g,tint,px,0,pz,.09,2.15,.12);panel.rotation.z=(i-2)*.016;
  if(kind==='sheercurtain'){panel.material=mat(tint,{transparent:true,opacity:.58,roughness:1,depthWrite:false});panel.castShadow=false;}
  if(kind==='ginghamcurtain')for(let row=0;row<13;row++){const band=box(g,(row+i)%2?'#eee6d4':'#d1d8cd',px,-.98+row*.16,pz+.064,.087,.073,.009);band.material=mat(band.material.color.getStyle(),{transparent:true,opacity:.55});}
  if(kind==='scallopcurtain'){
   ball(g,'#eee3d0',px,1.005,pz+.07,.065,.11,.04);
   for(const y of [-1.03,.78])ball(g,'#e8dcc6',px,y,pz+.07,.035,.065,.03);
  }
 }
 box(g,'#c6a77e',0,-.33,.1,.47,.07,.1);return g;
}
function expandedRoomObject(g,kind,color){
 const cream='#eee2cb',wood='#b49a78';
 if(['cardboardbed','catboxbed'].includes(kind)){
  box(g,color,0,.105,0,1.43,.18,1.34);box(g,color,0,.36,-.62,1.43,.48,.07);
  for(const x of [-.68,.68])box(g,color,x,.31,0,.07,.38,1.28);
  box(g,color,0,.15,.64,1.43,.12,.07);
  const flap=box(g,color,0,.67,-.72,1.40,.35,.045);flap.rotation.x=-.48;
  const front=box(g,color,0,.075,.81,1.40,.045,.34);front.rotation.x=.10;
  for(const x of [-.60,.60])line(g,[[x,.20,.68],[x,.19,.94]],'#a98b68',.009);
  const pad=sphere(g,cream,0,.24,.06,.62,.105,.55);pad.name='cat-rest-surface';
  for(const x of [-.45,-.15,.15,.45])line(g,[[x,.316,-.23],[x,.342,.06],[x,.316,.34]],'#d1c2a5',.012);
  if(kind==='catboxbed'){ball(g,'#b59e83',0,.34,-.578,.10,.08,.014);for(const x of [-.13,-.045,.045,.13])ball(g,'#b59e83',x,.46,-.578,.035,.046,.014);}
 }else if(['roundpillow','daisypillow','heartpillow','bolsterpillow'].includes(kind)){
  if(kind==='roundpillow'){
   sphere(g,color,0,.17,0,.62,.18,.53).name='cat-rest-surface';
   const rim=mesh(g,new T.TorusGeometry(.54,.014,5,28),cream,0,.205,0);rim.rotation.x=Math.PI/2;rim.scale.y=.85;
   ball(g,'#b99f8e',0,.347,0,.044,.018,.044);for(let i=0;i<6;i++){const a=i*Math.PI/3;line(g,[[Math.cos(a)*.10,.338,Math.sin(a)*.085],[Math.cos(a)*.30,.31,Math.sin(a)*.255]],cream,.008);}
  }else if(kind==='daisypillow'){
   const petals=group(g);petals.name='cat-rest-surface';for(let i=0;i<8;i++){const a=i*Math.PI/4,petal=sphere(petals,color,Math.cos(a)*.40,.16,Math.sin(a)*.40,.30,.155,.22);petal.rotation.y=-a;}
   sphere(petals,'#dfc786',0,.21,0,.39,.155,.39);
  }else if(kind==='heartpillow'){
   const shape=new T.Shape();shape.moveTo(0,-.50);shape.bezierCurveTo(-.88,.02,-.59,.66,0,.31);shape.bezierCurveTo(.59,.66,.88,.02,0,-.50);
   const pillow=mesh(g,new T.ExtrudeGeometry(shape,{depth:.17,bevelEnabled:true,bevelThickness:.055,bevelSize:.055,bevelSegments:2,curveSegments:12}),color,0,.08,0);pillow.rotation.x=-Math.PI/2;pillow.name='cat-rest-surface';
  }else{
   sphere(g,color,0,.17,0,.72,.18,.40).name='cat-rest-surface';
   for(const side of [-1,1]){const tie=cone(g,color,side*.78,.17,0,.16,.28,6);tie.rotation.z=side*Math.PI/2;const band=mesh(g,new T.TorusGeometry(.28,.015,4,18),cream,side*.50,.17,0);band.rotation.y=Math.PI/2;band.scale.y=.53;}
  }
 }else if(['monstera','palm','bonsai','succulent'].includes(kind)){
  cyl(g,kind==='bonsai'?'#b4beb3':'#c7a382',0,.18,0,kind==='bonsai'?.35:.27,kind==='bonsai'?.30:.22,.34,12);
  cyl(g,'#dfc4a3',0,.35,0,kind==='bonsai'?.37:.29,kind==='bonsai'?.37:.29,.06,12);cyl(g,'#8f8064',0,.386,0,kind==='bonsai'?.31:.235,kind==='bonsai'?.31:.235,.025,12);
  if(kind==='monstera')for(let i=0;i<5;i++){
   const a=i*2.4,y=.68+i*.13,x=Math.cos(a)*.25,z=Math.sin(a)*.25;line(g,[[0,.39,0],[x*.55,y-.16,z*.55],[x,y,z]],'#80966c',.018);
   const leaf=polygon(g,[[0,-.19],[-.10,-.13],[-.07,-.04],[-.21,-.08],[-.27,.04],[-.13,.08],[-.28,.16],[-.14,.28],[0,.34],[.15,.28],[.26,.15],[.12,.09],[.26,.02],[.19,-.10],[.07,-.04],[.10,-.15]],color,.028);leaf.position.set(x,y,z);leaf.rotation.set(-.40,a,.18*Math.cos(a));
   line(leaf,[[0,-.17,.031],[0,.27,.031]],'#b3c29e',.009);
  }else if(kind==='palm'){
   line(g,[[0,.38,0],[.03,.87,0],[0,1.21,0]],wood,.035);
   for(let i=0;i<7;i++){const a=i*Math.PI*2/7;line(g,[[0,1.20,0],[Math.cos(a)*.27,1.38,Math.sin(a)*.27],[Math.cos(a)*.54,1.03,Math.sin(a)*.54]],color,.023);
    for(let j=1;j<5;j++){const r=j*.10,leaf=sphere(g,color,Math.cos(a)*r,1.32-r*.31,Math.sin(a)*r,.075,.025,.21);leaf.rotation.set(.25*Math.sin(a),-a,.22*Math.cos(a));}}
  }else if(kind==='bonsai'){
   line(g,[[0,.39,0],[-.07,.67,0],[.09,.93,0]],wood,.06);for(const [x,y,z]of [[-.25,.77,.04],[.25,.95,-.02],[-.07,1.14,-.06]]){line(g,[[0,.65,0],[x,y,z]],wood,.032);ball(g,color,x,y+.10,z,.30,.16,.24);ball(g,'#a9b695',x+.12,y+.15,z,.19,.12,.19);}
  }else{
   for(let ring=0;ring<2;ring++)for(let i=0;i<8;i++){const a=i*Math.PI/4+ring*.25,leaf=sphere(g,ring?'#b7cabc':color,Math.cos(a)*(.18-ring*.08),.46+ring*.12,Math.sin(a)*(.18-ring*.08),.105,.065,.24-ring*.06);leaf.rotation.set(Math.cos(a)*(.38+ring*.3),-a,Math.sin(a)*(.38+ring*.3));}
   for(let i=0;i<7;i++){const a=i*2.4;ball(g,'#d6c8ad',Math.cos(a)*.22,.414,Math.sin(a)*.22,.035,.024,.03);}
  }
 }else if(['rattancabinet','cubbycabinet','glasscabinet'].includes(kind)){
  box(g,color,0,.61,-.24,1.25,1.14,.08);for(const x of [-.61,.61])box(g,color,x,.61,0,.10,1.14,.52);
  for(const y of [.12,.61,1.16]){const shelf=box(g,color,0,y,0,1.35,.10,.58);if(y===1.16)shelf.name='cat-rest-surface';}
  box(g,color,0,.61,0,.055,1.0,.51);for(const x of [-.50,.50])for(const z of [-.16,.16])box(g,wood,x,.06,z,.09,.15,.08);
  if(kind==='cubbycabinet'){
   box(g,'#d6bf9a',-.31,.35,.02,.43,.32,.37);for(let i=0;i<6;i++)box(g,'#ac9474',-.31,.23+i*.043,.213,.40,.012,.012);box(g,'#9c896f',-.31,.38,.222,.13,.045,.015);
   for(let i=0;i<4;i++)box(g,['#c8b4c9','#aec0b2','#d9c793','#cdaea0'][i],.16+i*.10,.85,.02,.075,.35,.31);
   for(let i=0;i<3;i++)cyl(g,cream,.30,.21+i*.042,.05,.16,.16,.035,12);
   ball(g,'#b2c4b2',-.30,.86,0,.14,.20,.13);
  }else for(const x of [-.31,.31]){
   const front=box(g,kind==='glasscabinet'?'#c7d7d2':'#bba27e',x,.64,.265,.54,.96,.038);
   if(kind==='glasscabinet'){
    front.material=mat('#c7d7d2',{transparent:true,opacity:.26,roughness:.18,depthWrite:false});
    for(const y of [.39,.90]){cyl(g,cream,x,y,.02,.13,.12,.16,12);const handle=mesh(g,new T.TorusGeometry(.055,.014,4,12),cream,x+.13,y,.05);handle.rotation.y=Math.PI/2;}
    line(g,[[x-.17,.78,.29],[x+.05,1.02,.29]],'#f0eee0',.012);
   }else{
    for(let i=0;i<12;i++)box(g,'#dec7a4',x,.20+i*.072,.289,.50,.012,.013);
    for(let i=0;i<6;i++)box(g,'#d3b88e',x-.22+i*.086,.64,.294,.012,.90,.012);
   }
   for(const side of [-1,1])box(g,color,x+side*.263,.64,.292,.025,1.0,.025);
   for(const y of [.15,1.12])box(g,color,x,y,.292,.55,.04,.025);
   cyl(g,wood,x+(x<0?.19:-.19),.65,.30,.015,.015,.15,8);
  }
 }else if(['featherball','rattleball','kickerbunny'].includes(kind)){
  const core=group(g);g.userData.core=core;
  if(kind==='kickerbunny'){
   sphere(core,color,0,.18,0,.25,.18,.49);ball(core,cream,0,.18,-.44,.13);sphere(core,color,0,.25,.39,.22,.22,.20);
   for(const x of [-.105,.105]){const ear=sphere(core,color,x,.53,.37,.07,.24,.055);ear.rotation.z=-x;ball(core,'#e5d2ce',x,.55,.419,.035,.16,.014);ball(core,'#635952',x*.85,.29,.558,.014);}
   ball(core,'#c9979d',0,.22,.58,.027,.018,.016);
  }else{
   ball(core,color,0,.23,0,.23);for(let i=0;i<3;i++){const band=mesh(core,new T.TorusGeometry(.231,.012,4,20),cream,0,.23,0);band.rotation.set(i*Math.PI/3,i*.7,0);}
   if(kind==='featherball')for(let i=0;i<3;i++){const a=i*2.1,feather=sphere(core,[cream,'#c9b8ce','#ddc88f'][i],Math.cos(a)*.12,.58+i*.035,Math.sin(a)*.12,.065,.22,.035);feather.rotation.set(Math.sin(a)*.42,0,-Math.cos(a)*.42);}
   else{const handle=mesh(core,new T.TorusGeometry(.14,.022,5,18),wood,0,.49,0);ball(core,'#ddc78a',0,.24,.215,.075,.065,.035);box(core,'#a48b61',0,.23,.251,.018,.07,.012);}
  }
 }else if(['heartmobile','leafgarland','macrame'].includes(kind)){
  line(g,[[-2.1,0,0],[0,-.30,.05],[2.1,0,0]],wood,.015);
  if(kind==='macrame'){
   const rod=cyl(g,wood,0,-.25,.025,.025,.025,2.6,8);rod.rotation.z=Math.PI/2;
   for(let i=0;i<9;i++){const x=(i-4)*.24,length=.25+(1-Math.abs(i-4)/4)*.40;line(g,[[x,-.25,.04],[x*.55,-.25-length,.04],[x*.55,-.75-length,.04]],color,.014);for(let j=0;j<3;j++)line(g,[[x*.55+(j-1)*.022,-.75-length,.04],[x*.55+(j-1)*.025,-.86-length,.04]],color,.008);}
   for(const side of [-1,1])for(let i=0;i<3;i++)line(g,[[side*(.25+i*.24),-.30,.055],[side*(.52+i*.05),-.65-i*.09,.055],[side*.05,-.92,.055]],color,.014);
  }else for(let i=0;i<7;i++){
   const x=-1.88+i*.63,y=-Math.sin((i+1)/8*Math.PI)*.30;line(g,[[x,y,.025],[x,y-.18,.025]],wood,.01);
   if(kind==='heartmobile'){const h=heart(g,i%2?cream:color,.21);h.position.set(x,y-.34,.025);}
   else for(const side of [-1,1]){const leaf=sphere(g,color,x+side*.085,y-.25-(side>0?.15:0),.03,.08,.17,.03);leaf.rotation.z=-side*.55;}
  }
 }else return false;
 return true;
}
export function objectModel(kind,color='#a7b99d'){
 const g=group();if(EXTRA.room[kind]){EXTRA.room[kind](g,color);return g;}if(holidayObject(g,kind,color)||expandedRoomObject(g,kind,color))return g;
 if(kind==='cloudmobile'||kind==='lanterns'){
  line(g,[[-1.9,0,0],[0,-.20,.03],[1.9,0,0]],'#a89578',.015);for(let i=0;i<5;i++){const x=(i-2)*.75,y=-.18-Math.sin((i+1)/6*Math.PI)*.13;line(g,[[x,y,0],[x,y-.25,0]],'#b8ac92',.01);
   if(kind==='lanterns'){sphere(g,[color,'#e9d7a5','#b2c6b1'][i%3],x,y-.43,0,.21,.25,.21);cyl(g,'#b59f7e',x,y-.19,0,.08,.08,.05,8);}
   else if(i%2){const s=star(g,'#e4ce92',.13);s.position.set(x,y-.39,0);}
   else for(let j=0;j<3;j++)sphere(g,color,x+(j-1)*.14,y-.37+(j===1?.04:0),0,.18,.12,.07);
  }
 }else if(kind==='hammock'){
  for(const x of [-.68,.68])for(const z of [-.42,.42]){const leg=box(g,'#b89b77',x,.39,z,.075,.75,.075);leg.rotation.z=-x*.10;}for(const x of [-.68,.68])line(g,[[x,.74,-.44],[x,.78,.44]],'#c8af8a',.045);
  for(const side of [-1,1])line(g,[[side*.68,.73,-.35],[side*.50,.50,0],[side*.68,.73,.35]],'#daceb6',.025);sphere(g,color,0,.49,0,.64,.14,.42).name='cat-rest-surface';
 }else if(kind==='roundchair'){
  for(const x of [-.40,.40])for(const z of [-.3,.3])box(g,'#ac8f6e',x,.17,z,.10,.30,.10);sphere(g,color,0,.45,0,.69,.22,.57);sphere(g,color,0,.80,-.32,.69,.48,.25);sphere(g,'#e7d7bb',0,.59,.08,.55,.10,.41).name='cat-rest-surface';
 }else if(kind==='catperch'){
  cyl(g,color,0,.10,0,.73,.76,.20,16);for(const x of [-.42,.42]){cyl(g,'#c4ad88',x,.86,-.1,.09,.09,1.60,9);for(let i=0;i<10;i++)cyl(g,'#ddc9a7',x,.25+i*.12,-.1,.097,.097,.025,9);}box(g,color,-.25,.85,.23,.90,.13,.65);cyl(g,color,0,1.65,-.10,.64,.64,.14,16);sphere(g,'#e7dfcb',0,1.74,-.10,.56,.12,.46).name='cat-rest-surface';
 }else if(kind==='donutbed'){
  const ring=mesh(g,new T.TorusGeometry(.57,.16,8,24),color,0,.22,0);ring.rotation.x=Math.PI/2;ring.scale.y=.86;cyl(g,color,0,.10,0,.67,.62,.16,20).scale.z=.86;sphere(g,'#eee0c7',0,.20,0,.49,.10,.39).name='cat-rest-surface';
 }else if(kind==='balltrack'){
  cyl(g,color,0,.10,0,.55,.59,.17,20);for(const radius of [.31,.51]){const rim=mesh(g,new T.TorusGeometry(radius,.035,5,28),'#e3ddc5',0,.21,0);rim.rotation.x=Math.PI/2;}const runner=group(g,0,.23,0);ball(runner,'#dca69c',.40,0,0,.09);g.userData.runner=runner;
 }else if(kind==='springtoy'){
  cyl(g,'#c4b490',0,.08,0,.33,.37,.14,12);const topper=group(g,0,.14,0),points=Array.from({length:65},(_,i)=>{const a=i/64*Math.PI*10;return[Math.cos(a)*.06,i/64*.55,Math.sin(a)*.06];});line(topper,points,'#9a9d92',.014);const butterfly=group(topper,0,.64,0);for(const x of [-.14,.14]){const wing=ball(butterfly,color,x,0,0,.16,.20,.035);wing.rotation.z=-x;}ball(butterfly,'#dfc894',0,0,.04,.035,.16,.035);g.userData.spring=topper;
 }else if(kind==='plushfish'){
  const plush=fish(g,color,.40);plush.position.y=.19;plush.rotation.x=-.18;for(const z of [-.08,.08])line(plush,[[-.06,-.10,z],[.04,0,z],[.12,.1,z]],'#f2dfc1',.018);
 }else if(kind==='daisy-mirror'){
  for(let i=0;i<10;i++){const a=i*Math.PI/5,p=ball(g,color,Math.cos(a)*.36,Math.sin(a)*.36,0,.15,.22,.05);p.rotation.z=a-Math.PI/2;}sphere(g,'#b9d1cf',0,0,.055,.30,.30,.025);line(g,[[-.15,.03,.085],[.07,.22,.085]],'#edf0dc',.025);
 }else if(kind==='waterbowl'){
  mesh(g,new T.CylinderGeometry(.37,.31,.20,20,1,true),'#a1bcb5',0,.11,0);mesh(g,new T.CylinderGeometry(.285,.25,.17,20,1,true),'#dce9df',0,.12,0,1,1,1,{side:T.DoubleSide});cyl(g,'#dce9df',0,.035,0,.26,.26,.025,20);const rim=mesh(g,new T.TorusGeometry(.31,.055,7,24),'#dce9df',0,.22,0);rim.rotation.x=Math.PI/2;
  const liquid=group(g);liquid.name='drinking-water-group';const water=cyl(liquid,'#9bc3ce',0,.205,0,.285,.285,.018,24);water.material=mat('#9bc3ce',{roughness:.20,metalness:.12});water.name='drinking-water';line(liquid,[[-.14,.219,-.05],[-.04,.22,-.10],[.07,.22,-.08]],'#e1f1e9',.012);g.userData.waterHeight=.205;
 }else if(['paperlamp','starlamp','tuliplamp','cubelamp'].includes(kind)){
  cyl(g,'#bca080',0,.075,0,.28,.32,.13,12);const glow=mat(color,{emissive:color,emissiveIntensity:.18,roughness:.6});
  if(kind==='cubelamp'){box(g,'#c7ac89',0,.19,0,.58,.15,.50);const light=box(g,color,0,.51,0,.48,.52,.42);light.material=glow;light.name='lamp-glow';for(const x of [-.25,.25])box(g,'#d2be98',x,.51,0,.026,.55,.46);}
  else{cyl(g,'#c4a983',0,.53,0,.036,.045,.91,8);
   if(kind==='paperlamp'){const shade=sphere(g,color,0,1.04,0,.43,.46,.38);shade.material=glow;shade.name='lamp-glow';for(const y of [.75,.91,1.08,1.25]){const radius=.4*Math.sqrt(Math.max(.1,1-((y-1.04)/.46)**2)),band=mesh(g,new T.TorusGeometry(radius,.009,4,20),'#cdbd9c',0,y,0);band.rotation.x=Math.PI/2;}cyl(g,'#b59b75',0,1.48,0,.09,.09,.03,10);}
   if(kind==='starlamp'){const light=star(g,color,.48);light.position.set(0,1.12,0);light.material=glow;light.name='lamp-glow';ball(g,'#f3e6bb',-.10,1.22,.10,.04);}
   if(kind==='tuliplamp'){line(g,[[0,.15,0],[.06,.65,0],[0,1.02,0]],'#99ae8c',.04);for(let i=0;i<5;i++){const a=i*Math.PI*2/5,petal=sphere(g,color,Math.cos(a)*.18,1.12,Math.sin(a)*.18,.16,.27,.12);petal.rotation.z=-Math.cos(a)*.28;petal.rotation.x=Math.sin(a)*.28;petal.material=glow;petal.name='lamp-glow';}ball(g,'#efddb0',0,1.12,0,.18,.12,.18);sphere(g,'#a6bb98',-.15,.70,.03,.22,.07,.12).rotation.z=.4;}
  }
 }else if(['igloobed','suitcasebed','moonbed','hammockbed'].includes(kind)){
  if(kind==='igloobed'){sphere(g,color,0,.55,-.20,.73,.65,.61);sphere(g,'#8d9b9e',0,.40,.37,.43,.37,.06);cyl(g,'#a9bcc1',0,.10,.40,.70,.70,.16,20);}
  if(kind==='suitcasebed'){box(g,color,0,.20,0,1.45,.32,1.05);for(const x of [-.69,.69])box(g,'#a48b73',x,.36,0,.07,.32,1.05);box(g,color,0,.81,-.49,1.45,1.14,.12);box(g,'#ddd0b9',0,.81,-.41,1.25,.92,.025);for(const x of [-.38,.38])box(g,'#b39772',x,1.13,-.39,.10,.15,.035);}
  if(kind==='moonbed'){const ring=mesh(g,new T.TorusGeometry(.61,.13,8,24,Math.PI*1.45),color,0,.61,-.35);ring.rotation.z=-.75;ring.scale.y=1.05;star(g,'#e8dba5',.10).position.set(.43,1.12,-.20);cyl(g,color,0,.11,0,.76,.72,.18,20).scale.z=.80;}
  if(kind==='hammockbed'){for(const x of [-.65,.65]){box(g,'#b79d7a',x,.30,0,.10,.60,1.05);for(const z of [-.4,.4])line(g,[[x,.59,z],[x*.77,.41,z*.85]],'#d6c7aa',.025);}box(g,'#c3ab85',0,.08,0,1.45,.12,.90);}
  const y=kind==='hammockbed'?.40:kind==='suitcasebed'?.38:.23,z=kind==='igloobed'?.60:0,pad=cyl(g,'#eee2c8',0,y,z,.62,.62,.11,24);pad.scale.z=.72;pad.name='cat-rest-surface';
 }else if(kind==='bed'){
  box(g,'#bc9e79',0,.12,0,1.45,.22,1.25);box(g,'#bc9e79',0,.12,.45,1.45,.22,1.2);box(g,'#a68d70',0,.64,-.48,1.45,1.1,.24);for(const x of [-.61,.61])box(g,'#cfb58e',x,.56,0,.23,.95,1.1);box(g,'#d7c09b',0,1.04,.01,1.4,.25,1.15);const roof=cone(g,'#b39e7d',0,1.43,0,1.04,.62,4);roof.rotation.y=Math.PI/4;ball(g,'#9eaf8d',0,.28,.65,.5,.15,.4);
 }else if(kind==='sofa'){
  for(const x of [-.7,.7])for(const z of [-.28,.28])box(g,'#a78966',x,.16,z,.1,.3,.1);box(g,color,0,.52,-.27,1.85,.9,.32);box(g,color,0,.43,.15,1.7,.32,.85);for(const x of [-.88,.88])box(g,color,x,.62,.1,.25,.65,.95);for(const x of [-.4,.4])box(g,color,x,.63,.15,.76,.13,.7);const pillow=box(g,'#dfcda8',-.49,.88,-.1,.4,.4,.12);pillow.rotation.z=.2;
 }else if(kind==='tent'){
  const tent=cone(g,color,0,.75,0,1,1.65,4);tent.rotation.y=Math.PI/4;const doorway=polygon(g,[[-.4,0],[.4,0],[0,.95]],'#8f7663',.025);doorway.position.set(0,.02,.72);line(g,[[-.78,0,.72],[0,1.64,.1],[.78,0,.72]],'#b39572',.035);ball(g,'#d8c1a3',0,.06,.85,.4,.06,.3);
 }else if(['tree','tower'].includes(kind)){
  box(g,color,0,.09,0,1.25,.18,1.15);cyl(g,'#c5ad86',-.32,.7,0,.1,.1,1.2,9);box(g,color,0,1.28,0,1.2,.16,.95);/* v108: the sisal post ends inside the top board instead of poking through the cushion */for(let i=0;i<8;i++)cyl(g,'#dac5a2',-.32,.3+i*.11,0,.108,.108,.025,9);if(kind==='tower'){cyl(g,'#c5ad86',.43,1.16,-.24,.08,.08,2.15,9);box(g,color,.35,2.13,-.12,.95,.16,.75);box(g,'#d5ada0',.2,.5,.22,.6,.65,.65);box(g,'#987d6c',.2,.4,.56,.32,.44,.02);}else ball(g,'#cbd1b2',0,1.4,0,.48,.16,.37);
 }else if(['green','flower','cactus'].includes(kind)){
  cyl(g,'#c5a080',0,.22,0,.27,.19,.44,8);cyl(g,'#d7b394',0,.43,0,.29,.29,.08,8);cyl(g,'#7e7054',0,.477,0,.23,.23,.02,8);
  if(kind==='cactus'){cyl(g,color,0,.8,0,.14,.16,.65,8);ball(g,color,0,1.12,0,.14);for(const side of [-1,1]){const arm=cyl(g,color,side*.17,.83,0,.09,.09,.33,7);arm.rotation.z=Math.PI/2;cyl(g,color,side*.31,.92,0,.09,.09,.24,7);}const f=flower(g,'#dcabae',.12);f.position.set(0,1.23,0);}
  else for(let i=0;i<5;i++){const a=i*2.4,y=.67+i*.11;line(g,[[0,.46,0],[Math.cos(a)*.1,y,Math.sin(a)*.1]],'#7f9262',.018);if(kind==='flower'){const f=flower(g,color,.16);f.position.set(Math.cos(a)*.2,y+.17,Math.sin(a)*.2);f.rotation.x=-.2;}else{const leaf=ball(g,color,Math.cos(a)*.22,y,Math.sin(a)*.22,.15,.3,.08);leaf.rotation.z=-Math.cos(a)*.7;leaf.rotation.y=a;}}
 }else if(['mushroom','moonlamp','floorlamp'].includes(kind)){
  cyl(g,'#c9b18c',0,.08,0,.3,.36,.13,10);cyl(g,'#d6bd96',0,.58,0,.04,.055,1.1,8);
  if(kind==='mushroom'){const cap=sphere(g,color,0,.87,0,.55,.4,.45);cap.name='lamp-glow';cyl(g,'#f5dcb2',0,.77,0,.53,.5,.06,12).name='lamp-glow';for(const x of [-.2,.2])ball(g,'#f2d8c8',x,1.11,.22,.1,.03,.09);}
  else if(kind==='moonlamp'){const shape=new T.Shape();shape.absarc(0,0,.48,.65,Math.PI*1.9,false);shape.quadraticCurveTo(.1,-.16,.38,.29);const moon=mesh(g,new T.ExtrudeGeometry(shape,{depth:.13,bevelEnabled:false}),'#ebd18c',0,1.23,-.05);moon.name='lamp-glow';}
  else cyl(g,color,0,1.3,0,.32,.55,.56,10).name='lamp-glow';
 }else if(kind==='basketbed'||kind==='cloudbed'){
  if(kind==='basketbed'){
   const ring=mesh(g,new T.TorusGeometry(.56,.11,5,16),color,0,.23,0);ring.rotation.x=Math.PI/2;ring.scale.y=.82;
   cyl(g,'#c1a180',0,.11,0,.57,.51,.18,16).scale.z=.83;for(let i=0;i<16;i++){const a=i*Math.PI/8;ball(g,'#d7bd96',Math.cos(a)*.53,.23,Math.sin(a)*.44,.025,.06,.025);}
  }else{for(let i=0;i<8;i++){const a=i*Math.PI/4;ball(g,color,Math.cos(a)*.49,.18,Math.sin(a)*.36,.22,.19,.21);}}
  sphere(g,'#e9dbc0',0,.22,0,.47,.13,.36);
 }else if(kind==='berrybed'){
  sphere(g,color,0,.57,0,.72,.68,.6);sphere(g,'#896c62',0,.44,.51,.4,.4,.08);sphere(g,'#e7c7ab',0,.2,.84,.42,.1,.30);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5,leaf=ball(g,'#91a47c',Math.cos(a)*.21,1.2,Math.sin(a)*.2,.14,.04,.3);leaf.rotation.y=-a;}
  for(const [x,y] of [[-.46,.5],[.46,.5],[-.38,.87],[.38,.87],[0,.99]])ball(g,'#efd7af',x,y,.43,.035,.05,.018);
 }else if(kind==='bookcase'||kind==='chest'){
  const wood='#b9a181';box(g,color,0,.61,-.18,1.25,1.14,.12);for(const side of [-1,1])box(g,color,side*.61,.61,0,.1,1.14,.52);
  for(const y of [.12,.61,1.16])box(g,color,0,y,0,1.35,.1,.58);
  for(const x of [-.5,.5])box(g,wood,x,.06,0,.09,.15,.38);
  if(kind==='bookcase'){for(let row=0;row<2;row++)for(let i=0;i<5;i++){const book=box(g,['#aab99c','#d3b2a6','#d7c18f','#aab8ca','#c4afca'][i],-.43+i*.18,.35+row*.51,-.015,.12,.33+(i%2)*.05,.31);book.rotation.z=i===4?-.1:0;}}
  else for(const y of [.35,.86]){box(g,color,0,y,.2,1.09,.38,.1);box(g,wood,0,y,.27,.22,.05,.055);}
 }else if(kind==='tunnel'){
  const tube=mesh(g,new T.CylinderGeometry(.35,.35,.94,14,1,true),color,0,.37,0,1,1,1,{side:T.DoubleSide});tube.rotation.x=Math.PI/2;
  for(let i=0;i<7;i++){const rim=mesh(g,new T.TorusGeometry(.353,.02,4,14),'#dfd9bd',0,.37,-.46+i*.153);}
 }else if(kind==='mouse'){
  sphere(g,color,0,.18,0,.32,.18,.22);const nose=cone(g,color,0,.16,.25,.15,.29,6);nose.rotation.x=Math.PI/2;
  for(const x of [-.16,.16]){sphere(g,color,x,.36,.1,.12,.13,.045);sphere(g,'#dab9b0',x,.36,.139,.07,.085,.018);ball(g,'#4f5650',x*.6,.23,.25,.02);}
  ball(g,'#bd9290',0,.18,.39,.033);line(g,[[0,.12,-.18],[.3,.07,-.43],[.4,.03,-.7],[.64,.025,-.6]],'#b7a28c',.015);
 }else if(kind==='catwheel'){
  const wood='#bca184';
  box(g,wood,0,.09,0,2.35,.18,.95);for(const x of [-.65,.65]){const leg=box(g,color,x/2,.745,-.48,.13,Math.hypot(x,1.15),.16);leg.rotation.z=Math.atan2(x,1.15);}
  const rotor=group(g,0,1.32,0);rotor.name='catwheel-rotor';
  const belt=mesh(rotor,new T.CylinderGeometry(1.06,1.06,.78,48,1,true),'#a8b497',0,0,0,1,1,1,{side:T.DoubleSide});belt.rotation.x=Math.PI/2;
  for(const z of [-.42,.42])mesh(rotor,new T.TorusGeometry(1.12,.065,8,48),color,0,0,z);
  for(let i=0;i<36;i++){const a=i*Math.PI/18,tread=box(rotor,'#d3d9bd',Math.sin(a)*1.055,-Math.cos(a)*1.055,0,.045,.022,.73);tread.rotation.z=a;}
  for(let i=0;i<8;i++){const a=i*Math.PI/4;line(rotor,[[0,0,-.44],[Math.sin(a)*1.10,Math.cos(a)*1.10,-.44]],wood,.025);}
  const hub=cyl(g,wood,0,1.32,-.48,.09,.09,.24,12);hub.rotation.x=Math.PI/2;g.userData.catWheel={rotor,radius:1.06,centerY:1.32};
 }else if(kind==='scratcher'){
  const base=box(g,color,0,.16,0,1.15,.25,.55);base.rotation.z=-.13;
  for(let i=0;i<20;i++){const x=-.54+i*.057;const edge=box(g,i%2?'#e0caaa':'#a68d6a',x,.3-x*.13,0,.018,.025,.5);edge.rotation.z=-.13;}
 }else if(kind==='beanbag'){
  sphere(g,color,0,.28,0,.77,.3,.63);sphere(g,color,0,.48,-.23,.65,.44,.4);sphere(g,'#eadac0',0,.55,.12,.49,.05,.4);
 }else if(kind==='ottoman'||kind==='bench'){
  const width=kind==='bench'?1.65:1.1;for(const x of [-width*.37,width*.37])for(const z of [-.25,.25]){const leg=box(g,'#a78b6a',x,.24,z,.09,.4,.09);leg.rotation.z=-x*.08;}
  box(g,color,0,.47,0,width,.17,.75);if(kind==='bench'){box(g,color,0,.9,-.33,width,.64,.11);sphere(g,'#b6c0a2',0,.59,.06,.62,.09,.3);}else sphere(g,color,0,.58,0,.55,.15,.4);
 }else if(kind?.startsWith('frame-')){
  box(g,'#b99c77',0,0,0,.85,1.03,.09);box(g,kind==='frame-night'?'#8b9bb4':'#eee2c9',0,0,.06,.72,.9,.025);
  if(kind==='frame-flower'){const f=flower(g,color,.18);f.position.set(0,.1,.08);line(g,[[0,-.3,.08],[0,.08,.08]],'#98a07e',.018);}
  if(kind==='frame-paw'){ball(g,color,0,-.08,.09,.17,.14,.025);for(let i=0;i<4;i++)ball(g,color,-.24+i*.16,.13+(i===1||i===2?.07:0),.09,.07,.1,.025);}
  if(kind==='frame-rainbow')for(let i=0;i<3;i++){const points=Array.from({length:10},(_,n)=>{const a=n/9*Math.PI;return [Math.cos(a)*(.28-i*.07),Math.sin(a)*(.3-i*.07)-.1,.1];});line(g,points,['#d1a49c','#d8c18b','#a7baa4'][i],.025);}
  if(kind==='frame-night')for(const [x,y,size] of [[-.12,.2,.11],[.19,-.08,.07],[-.16,-.22,.055]]){const s=star(g,'#ead79e',size);s.position.set(x,y,.085);}
  if(kind==='frame-cat'){ball(g,color,0,.06,.09,.25,.23,.025);for(const x of [-.17,.17])cone(g,color,x,.28,.09,.11,.20,3);for(const x of [-.09,.09])ball(g,'#696d58',x,.08,.12,.022);line(g,[[-.045,-.02,.125],[0,-.04,.125],[.045,-.02,.125]],'#9b8170',.012);}
  if(kind==='frame-moon'){const moon=objectModel('moon','#e8d59a');moon.rotation.x=Math.PI/2;moon.scale.setScalar(.45);moon.position.set(-.09,.13,.11);g.add(moon);for(const x of [-.17,.05,.2])ball(g,'#d2dfe1',x,-.19,.10,.13,.065,.025);}
 }else if(kind==='clock'){
  const frame=cyl(g,color,0,0,0,.46,.46,.09,16);frame.rotation.x=Math.PI/2;const face=cyl(g,'#f7edd4',0,0,.055,.39,.39,.02,16);face.rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){const a=i*Math.PI/6,m=box(g,'#ad9672',Math.sin(a)*.33,Math.cos(a)*.33,.075,.024,.044,.015);m.rotation.z=-a;}
  const hour=box(g,'#7e866d',-.075,.065,.1,.2,.035,.02);hour.rotation.z=-.65;box(g,'#7e866d',0,.13,.1,.025,.26,.02);ball(g,'#bdaa83',0,0,.12,.035);
 }else if(kind==='bowl'){
  cyl(g,'#eadfc9',0,.14,0,.36,.27,.28,12);cyl(g,'#aa9676',0,.29,0,.3,.3,.015,12);cyl(g,'#d2bda0',0,.3,0,.25,.25,.015,12);
 }else if(kind==='toilet'){
  box(g,'#a3b6a4',0,.13,0,1.3,.27,1);box(g,'#d0cbb4',0,.28,0,1.15,.04,.86).name='cat-rest-surface';for(const x of [-.61,.61])box(g,'#b9cbb7',x,.33,0,.1,.26,1.08);for(const z of [-.49,.49])box(g,'#b9cbb7',0,.33,z,1.3,.26,.1);
 }else if(kind==='yarn'){
  const core=group(g,0,.24,0);g.userData.core=core;ball(core,color,0,0,0,.26);for(let i=0;i<5;i++){const tor=mesh(core,new T.TorusGeometry(.254,.012,4,12),'#e8c4aa');tor.rotation.set(i*.5,i*.7,.3);}line(g,[[.18,.05,.1],[.4,.025,.2],[.55,.02,.1],[.72,.02,.24]],color,.016);
 }else if(kind==='square'){ball(g,color,0,.15,0,.53,.18,.46);box(g,color,0,.12,0,.8,.12,.6);ball(g,'#bb8c87',0,.31,0,.04);}
 else if(kind==='star'){const s=star(g,color,.56);s.rotation.x=-Math.PI/2;s.position.y=.18;}
 else if(kind==='fish'){const f=fish(g,color,.45);f.rotation.x=-Math.PI/2;f.position.y=.16;}
 else if(kind==='moon'){const shape=new T.Shape();shape.absarc(0,0,.5,.72,Math.PI*1.9,false);shape.quadraticCurveTo(.12,-.18,.375,.33);const m=mesh(g,new T.ExtrudeGeometry(shape,{depth:.16,bevelEnabled:true,bevelThickness:.045,bevelSize:.035,bevelSegments:1,steps:1,curveSegments:14}),color,0,.115,0);m.rotation.x=-Math.PI/2;}
 else if(kind==='coin'){cyl(g,'#e3bd72',0,.12,0,.45,.45,.15,10);star(g,'#f3d79b',.22).rotation.x=-Math.PI/2;}
 else if(kind==='bin'){box(g,'#8da994',0,.45,0,.7,.85,.6);box(g,'#b4c6a6',0,.9,0,.8,.12,.72);for(const x of [-.2,0,.2])box(g,'#d0d8bd',x,.46,.31,.035,.6,.02);}
 else if(kind==='card'){box(g,color,0,.1,0,.7,.08,.95);const s=star(g,'#f2dfb0',.2);s.rotation.x=-Math.PI/2;s.position.y=.16;}
 else if(kind==='box'){box(g,'#c5a078',0,.33,0,.65,.65,.65);box(g,'#e8d2ab',0,.665,0,.14,.015,.65);}
 else if(kind==='none'){const tor=mesh(g,new T.TorusGeometry(.45,.04,4,12),'#b9b7a6',0,.2,0);line(g,[[-.3,-.1,.05],[.3,.5,.05]],'#b9b7a6',.04);}
 // Name the actual padded support, excluding roofs, backrests and ornaments.
 const seats={bed:[0,.28,.65],tent:[0,.06,.85],tree:[0,1.4,0],tower:[.35,2.13,-.12],basketbed:[0,.22,0],cloudbed:[0,.22,0],berrybed:[0,.2,.84],beanbag:[0,.55,.12],ottoman:[0,.58,0],bench:[0,.59,.06],square:[0,.15,0],bookcase:[0,1.16,0],chest:[0,1.16,0]};
 if(kind==='sofa'){const pads=g.children.filter(n=>n.isMesh&&Math.abs(n.position.y-.63)<.001&&Math.abs(n.position.z-.15)<.001),surface=group(g);surface.name='cat-rest-surface';pads.forEach(n=>surface.add(n));}
 else if(seats[kind]){const point=new T.Vector3(...seats[kind]),surface=g.children.filter(n=>n.isMesh).sort((a,b)=>a.position.distanceToSquared(point)-b.position.distanceToSquared(point))[0];if(surface)surface.name='cat-rest-surface';}
 else if(['star','fish','moon'].includes(kind)&&g.children[0])g.children[0].name='cat-rest-surface';

 return g;
}
// v132: themed items (more-models3d.js) built with the helpers above.
export const EXTRA=moreModels({T,group,box,ball,sphere,cyl,cone,line,polygon,star,flower,mat,mesh});
