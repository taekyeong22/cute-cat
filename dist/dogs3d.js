// v123: visiting dogs (머루·쭈쭈·콩). Soft rounded toy-figure models (approved v5 design),
// their walking/hopping/lying poses, and the play frames that bring a held cat to the dog.
// The visit schedule, the held cat and the activity choice come from dog-visit.js.
import {T} from './models3d.js?v=133';
import {applyFamilyGroomPose,applyFamilyPawPose,applyRollPose,applyLoafPose,applyRoomRunPose,applyRoomIdlePose,animateRoomToy,applyPlayPose,applyKneadPose} from './poses3d.js?v=133';
import {roomInteractionPoint} from './room-paths.js?v=94';
import {roomCatObstacle} from './room-contact.js?v=94';
import {contactShadow} from './render-quality.js?v=92';
import {familyGroomGap} from './family3d.js?v=133';

export const DOG_LOOKS={
 meru:{kind:'yorkie',size:.78,c:{tan:'#c99a5e',gold:'#d9ad6e',steel:'#6a737e',nose:'#2b2523',eyes:'#231d1b',bow:'#df6f72'}},
 jjujju:{kind:'poodle',c:{fur:'#f4f0e8',muzzle:'#f7f4ee',nose:'#2b2523',eyes:'#231d1b',chin:null,ribbon:'#f0a3b1'}},
 kong:{kind:'poodle',c:{fur:'#b97a4c',muzzle:'#bd7f51',nose:'#33241f',eyes:'#231d1b',chin:'#eadbc6',ribbon:null}},
};

// ---- model ----------------------------------------------------------------------------------
let furTex=null;
function furTexture(){if(furTex)return furTex;if(typeof document==='undefined')return null;const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');if(!x)return null;x.fillStyle='#fff';x.fillRect(0,0,256,256);
 let s=7;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
 for(let i=0;i<1700;i++){const px=r()*256,py=r()*256,l=6+r()*12,dark=r()<.6;x.strokeStyle=dark?`rgba(70,50,30,${.05+r()*.06})`:`rgba(255,255,255,${.25+r()*.3})`;x.lineWidth=1+r()*1.2;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+(r()-.5)*3,py+l/2,px+(r()-.5)*2,py+l);x.stroke();}
 furTex=new T.CanvasTexture(cv);furTex.wrapS=furTex.wrapT=T.RepeatWrapping;furTex.repeat.set(4,2);furTex.colorSpace=T.SRGBColorSpace;return furTex;}
const mats=new Map(),geos=new Map();
function M(color,{fur=true,rough=.9}={}){const k=color+fur+rough;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,roughness:rough,map:fur?furTexture():null}));return mats.get(k);}
function put(p,geo,mat,x,y,z,sx=1,sy=1,sz=1){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;p.add(m);return m;}
// Soft round blob: a sphere pushed slightly toward a cube; wave>0 adds round scallops (poodle curls) on every outline.
function softBox(e=.88,wave=0,freq=70){const k=`${e},${wave},${freq}`;if(geos.has(k))return geos.get(k);
 const g=new T.SphereGeometry(1,72,48),p=g.attributes.position,v=new T.Vector3(),sp=c=>Math.sign(c)*Math.abs(c)**e;
 const pts=[],ga=Math.PI*(3-Math.sqrt(5));for(let i=0;i<freq;i++){const y=1-2*(i+.5)/freq,r=Math.sqrt(1-y*y);pts.push(new T.Vector3(Math.cos(i*ga)*r,y,Math.sin(i*ga)*r));}
 const rad=Math.sqrt(4*Math.PI/freq)*.62;
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);let w=1;
  if(wave){let best=0;for(const q of pts){const a=Math.acos(Math.min(1,v.dot(q)));if(a<rad){const d=Math.sqrt(1-(a/rad)**2);if(d>best)best=d;}}w=1+wave*(best-.6);}
  p.setXYZ(i,sp(v.x)*w,sp(v.y)*w,sp(v.z)*w);}
 g.computeVertexNormals();g.userData.shared=true;geos.set(k,g);return g;}
const SB=(p,c,x,y,z,sx,sy,sz,o={})=>put(p,softBox(o.e??.88,o.wave||0,o.freq||70),M(c,o),x,y,z,sx,sy,sz);
const dot=new T.SphereGeometry(1,16,12),cone=new T.ConeGeometry(1,1,16),lid=new T.TorusGeometry(1,.22,6,14,Math.PI);
const HIP=.3;
// A leg hangs from its hip pivot, so rotating the pivot swings the whole leg and foot.
function leg(rig,c,x,z,h,r,foot){const hip=new T.Group();hip.position.set(x,HIP,z);rig.add(hip);put(hip,new T.CapsuleGeometry(r,h-2*r,6,14),M(c),0,h/2-HIP,0);foot(hip,HIP);return hip;}
function onFace(headMesh,x,y){const probe=new T.Mesh(headMesh.geometry);headMesh.updateMatrix();probe.matrixAutoUpdate=false;probe.matrix.copy(headMesh.matrix);probe.matrixWorld.copy(headMesh.matrix);
 const h=new T.Raycaster(new T.Vector3(x,y,3),new T.Vector3(0,0,-1)).intersectObject(probe,false)[0];return h?h.point.z:.2;}
function face(head,headMesh,c,{eyeX,eyeY,muzzleZ,noseY}){
 const open=new T.Group(),closed=new T.Group();head.add(open,closed);closed.visible=false;
 for(const sd of [-1,1]){const z=onFace(headMesh,sd*eyeX,eyeY);put(open,dot,M(c.eyes,{fur:false,rough:.35}),sd*eyeX,eyeY,z-.004,.03,.034,.016);
  put(open,dot,M('#ffffff',{fur:false,rough:.3}),sd*eyeX-.008,eyeY+.01,z+.008,.008,.008,.004);
  const l=put(closed,lid,M(c.eyes,{fur:false,rough:.5}),sd*eyeX,eyeY-.012,z+.004,.026,.026,.02);l.castShadow=false;}
 put(head,dot,M(c.nose,{fur:false,rough:.4}),0,noseY,muzzleZ+.002,.04,.03,.028);
 put(head,dot,M('#ffffff',{fur:false,rough:.3}),-.012,noseY+.012,muzzleZ+.026,.01,.006,.004);
 const tongue=put(head,dot,M('#ee8f90',{fur:false,rough:.5}),0,noseY-.085,muzzleZ-.03,.035,.045,.015);tongue.visible=false;
 return{open,closed,tongue};
}
function yorkie(rig,c){
 const torso=new T.Group();rig.add(torso);
 SB(torso,c.steel,0,.47,-.04,.28,.23,.36);
 SB(torso,c.steel,0,.38,-.06,.3,.18,.33);                       // silky coat hanging lower
 SB(torso,c.tan,0,.44,.22,.24,.24,.18);                         // tan chest
 const legs=[[-.15,.22],[.15,.22],[-.15,-.24],[.15,-.24]].map(([x,z])=>leg(rig,c.tan,x,z,.28,.088,(hip,y)=>SB(hip,c.tan,0,.05-y,.02,.1,.06,.11)));
 const tail=new T.Group();tail.position.set(0,.62,-.36);tail.rotation.x=-.55;torso.add(tail);SB(tail,c.steel,0,.07,0,.06,.1,.06);
 const head=new T.Group();head.position.set(0,.82,.33);head.rotation.z=-.06;rig.add(head);
 const hm=SB(head,c.gold,0,0,0,.25,.23,.23);
 SB(head,c.tan,0,-.11,.05,.21,.1,.18);
 SB(head,c.gold,0,-.06,.22,.115,.09,.1);
 SB(head,c.tan,0,-.12,.2,.09,.05,.09);
 const ears=[-1,1].map(sd=>{const ear=new T.Group();ear.position.set(sd*.14,.17,-.01);ear.rotation.set(-.08,0,-sd*.3);head.add(ear);
  put(ear,cone,M(c.tan),0,.09,0,.075,.18,.035);put(ear,cone,M('#e3a596',{fur:false}),0,.075,.022,.045,.12,.012);return ear;});
 SB(head,c.gold,0,.22,0,.07,.065,.07);
 for(const sd of [-1,1]){const b=put(head,dot,M(c.bow,{fur:false,rough:.6}),sd*.06,.28,.01,.06,.036,.03);b.rotation.z=sd*.35;}
 put(head,dot,M(c.bow,{fur:false,rough:.6}),0,.28,.022,.025,.025,.025);
 return{torso,legs,tail,head,headMesh:hm,ears,face:face(head,hm,c,{eyeX:.1,eyeY:.045,muzzleZ:.32,noseY:-.02}),tailX:-.55,earsDown:false};
}
function poodle(rig,c){
 const W={wave:.13,freq:30},torso=new T.Group();rig.add(torso);
 SB(torso,c.fur,0,.46,-.03,.29,.25,.36,W);
 const legs=[[-.15,.22],[.15,.22],[-.15,-.24],[.15,-.24]].map(([x,z])=>leg(rig,c.fur,x,z,.28,.09,(hip,y)=>SB(hip,c.fur,0,.07-y,.01,.11,.085,.115,{wave:.16,freq:10})));
 const tail=new T.Group();tail.position.set(0,.64,-.36);tail.rotation.x=-.5;torso.add(tail);SB(tail,c.fur,0,.06,0,.04,.07,.04);SB(tail,c.fur,0,.15,0,.09,.09,.09,{wave:.16,freq:10});
 const head=new T.Group();head.position.set(0,.84,.33);head.rotation.z=c.chin?.07:-.07;rig.add(head);
 const hm=SB(head,c.fur,0,0,0,.25,.24,.23,W);
 SB(head,c.muzzle,0,-.07,.22,.12,.095,.1,{wave:.1,freq:14});
 if(c.chin)SB(head,c.chin,0,-.15,.2,.075,.055,.075,{wave:.08,freq:12});
 const ears=[-1,1].map(sd=>{const ear=new T.Group();ear.position.set(sd*.24,.02,0);ear.rotation.z=sd*.14;head.add(ear);SB(ear,c.fur,0,-.1,0,.08,.17,.13,{wave:.16,freq:14});return ear;});
 if(c.ribbon){for(const sd of [-1,1]){const b=put(head,dot,M(c.ribbon,{fur:false,rough:.6}),sd*.055,.25,.04,.055,.034,.028);b.rotation.z=sd*.35;}put(head,dot,M(c.ribbon,{fur:false,rough:.6}),0,.25,.05,.023,.023,.023);}
 return{torso,legs,tail,head,headMesh:hm,ears,face:face(head,hm,c,{eyeX:.1,eyeY:.045,muzzleZ:.32,noseY:-.03}),tailX:-.5,earsDown:true};
}
// Root (room position, yaw, pop-in scale) > spin (body centre pivot for rolling/tilting) > rig (the dog).
export function createDog(id){
 const look=DOG_LOOKS[id]||DOG_LOOKS.meru,size=look.size||1,g=new T.Group(),body=new T.Group(),spin=new T.Group(),rig=new T.Group();
 // body carries the dog's own size (머루 is the smallest); the root's scale stays free for the pop-in.
 body.scale.setScalar(size);g.add(body);spin.position.y=.42;rig.position.y=-.42;body.add(spin);spin.add(rig);
 const parts=look.kind==='yorkie'?yorkie(rig,look.c):poodle(rig,look.c);
 const shadow=contactShadow(body,.42,.55,.2);
 g.userData.dog={id,size,spin,rig,shadow,...parts,headBase:parts.head.position.clone(),headRot:parts.head.rotation.clone(),earRot:parts.ears.map(e=>e.rotation.clone())};
 return g;
}

// ---- dog poses ----------------------------------------------------------------------------
function resetDog(d){d.spin.position.set(0,.42,0);d.spin.rotation.set(0,0,0);d.rig.position.set(0,-.42,0);d.rig.rotation.set(0,0,0);d.torso.rotation.set(0,0,0);d.torso.position.set(0,0,0);d.torso.scale.set(1,1,1);
 d.head.position.copy(d.headBase);d.head.rotation.copy(d.headRot);d.legs.forEach(l=>l.rotation.set(0,0,0));d.tail.rotation.set(d.tailX,0,0);d.ears.forEach((e,i)=>e.rotation.copy(d.earRot[i]));
 d.face.open.visible=true;d.face.closed.visible=false;d.face.tongue.visible=false;d.face.tongue.scale.y=.045;if(d.shadow)d.shadow.visible=true;}
const wag=(d,t,speed=12,amount=.45)=>{d.tail.rotation.z=Math.sin(t*speed)*amount;};
function lieDown(d,amount=1){d.spin.position.y=.42-.2*amount;d.legs.forEach((l,i)=>{l.rotation.x=(i<2?-1.35:1.25)*amount;});d.head.position.y-=.06*amount;}
export function applyDogPose(dog,pose,t=0,{gait=0,hop=0,progress=0}={}){
 const d=dog.userData.dog;resetDog(d);
 if(pose==='walk'||pose==='run'){const amp=pose==='run'?.85:.5,s=Math.sin(gait);d.legs[0].rotation.x=d.legs[3].rotation.x=s*amp;d.legs[1].rotation.x=d.legs[2].rotation.x=-s*amp;d.spin.position.y+=Math.abs(Math.cos(gait))*(pose==='run'?.05:.025);d.head.rotation.x+=Math.sin(gait*2)*.04;wag(d,t,pose==='run'?16:10,.35);if(d.earsDown)d.ears.forEach((e,i)=>{e.rotation.x+=Math.sin(gait)*.25;});}
 else if(pose==='hop'){d.spin.position.y+=hop;const tuck=Math.min(1,hop*6);d.legs.forEach((l,i)=>{l.rotation.x=(i<2?-.55:.55)*tuck;});wag(d,t,18,.55);d.head.rotation.x-=.12*tuck;if(d.earsDown)d.ears.forEach((e,i)=>{e.rotation.z+=(i?1:-1)*.35*tuck;});d.face.tongue.visible=true;}
 else if(pose==='greet'){d.spin.position.y+=Math.max(0,Math.sin(t*6))*.05;d.legs[0].rotation.x=d.legs[1].rotation.x=-Math.max(0,Math.sin(t*6))*.3;wag(d,t,20,.6);d.face.tongue.visible=true;d.head.rotation.z+=Math.sin(t*2)*.08;}
 else if(pose==='bow'){d.spin.rotation.x=.3;d.spin.position.y-=.06;d.legs[0].rotation.x=d.legs[1].rotation.x=-.95;d.legs[2].rotation.x=d.legs[3].rotation.x=-.25;d.head.rotation.x-=.3;wag(d,t,18,.6);d.face.tongue.visible=true;}
 else if(pose==='lie'){lieDown(d);wag(d,t,6,.3);}
 else if(pose==='groomed'){lieDown(d);d.head.rotation.x+=.12;d.head.rotation.z+=.12;wag(d,t,4,.25);d.face.open.visible=false;d.face.closed.visible=true;}
 else if(pose==='sleep'){lieDown(d);d.head.position.y-=.07;d.head.position.z+=.04;d.head.rotation.x+=.28;d.torso.scale.y=1+Math.sin(t*1.8)*.025;d.face.open.visible=false;d.face.closed.visible=true;d.tail.rotation.x=d.tailX+.9;}
 else if(pose==='roll'){const a=Math.PI*.82+Math.sin(t*4)*.32;d.spin.rotation.z=a;d.spin.position.y=.3;d.legs.forEach((l,i)=>{l.rotation.x=Math.sin(t*9+i*1.7)*.45;});
  // v125: the head rolls over with the body (face upside down, belly up), but sits closer to the chest, a little forward and
  // chin up toward the camera, so it no longer sinks into the rug and the face shows.
  const flip=Math.PI+.18+Math.sin(t*4)*.12,hy=.16,hz=.42;d.head.position.set(hy*Math.sin(a),.42+hy*Math.cos(a),hz);d.head.rotation.order='ZXY';d.head.rotation.set(.5,0,flip-a);
  d.face.tongue.visible=true;wag(d,t,14,.5);}
 else if(pose==='drink'||pose==='sniff'){d.spin.rotation.x=.14;d.head.position.y-=.16;d.head.position.z+=.06;d.head.rotation.x+=.6;d.legs[0].rotation.x=d.legs[1].rotation.x=-.12;
  if(pose==='drink'){d.face.tongue.visible=Math.sin(t*10)>-.2;d.face.open.visible=false;d.face.closed.visible=true;wag(d,t,6,.3);}else{d.head.rotation.y=Math.sin(t*3.2)*.35;wag(d,t,9,.35);}}
 else if(pose==='paw'){const up=Math.max(0,Math.sin(t*6));d.legs[1].rotation.x=-.7-up*.6;d.spin.rotation.x=.06;d.head.rotation.x+=.25;wag(d,t,16,.5);}
 else if(pose==='boop'){const k=Math.max(0,Math.sin(t*2.4));d.head.position.z+=.03*k;d.head.rotation.x+=.1*k;wag(d,t,14,.5);if(k>.7){d.face.open.visible=false;d.face.closed.visible=true;}}
 else if(pose==='lick'){d.head.rotation.x+=.08+Math.sin(t*7)*.08;d.head.rotation.z+=Math.sin(t*3.5)*.12;d.head.position.z+=.02;d.face.tongue.visible=true;d.face.tongue.scale.y=.045*(1.2+Math.sin(t*7)*.4);wag(d,t,16,.55);}
 else if(pose==='tailWag'){wag(d,t,22,.9);d.tail.rotation.x=d.tailX-.15;d.head.rotation.y=Math.sin(t*1.1)>0?.7:-.7;d.spin.position.y+=Math.max(0,Math.sin(t*5))*.02;d.face.tongue.visible=true;}
 else{wag(d,t,8,.3);d.head.rotation.z+=Math.sin(t*1.3)*.05;}
 if(progress<0)d.face.tongue.visible=false;
}

// ---- cat poses while playing with a dog (the scene already reset the cat) ------------------
export function applyDogPlayCatPose(cat,frame,time=0){
 const p=frame.pose,e=frame.elapsed||0;
 if(p==='run'){if(!frame.paused)applyRoomRunPose(cat,time,!!frame.fast);return;}
 if(p==='dog-greet')applyRoomIdlePose(cat,'happySway',Math.min(1,e/6),time);
 else if(p==='dog-groom')applyFamilyGroomPose(cat,e,Math.floor(e/2)%2,time);
 else if(p==='dog-punch')applyFamilyPawPose(cat,e,0,true,time);
 else if(p==='dog-roll')applyRollPose(cat,Math.min(1,e/10),time);
 else if(p==='dog-nap')applyLoafPose(cat,time,true);
 else if(p==='dog-loaf')applyLoafPose(cat,time);
 else if(p==='dog-chase-wait')applyFamilyPawPose(cat,e,0,false,time);
 else if(p==='dog-boop'){const c=cat.userData.cat,k=Math.max(0,Math.sin(time*2.4));c.head.rotation.x=.12*k;if(k>.7){c.eyes.visible=false;c.closed.visible=true;c.smile.visible=true;}}
 else if(p==='dog-licked'){applyRoomIdlePose(cat,'happySway',(e%4)/4,time);const c=cat.userData.cat;c.head.rotation.z+=.1;c.eyes.visible=false;c.closed.visible=true;c.smile.visible=true;}
 else if(p==='dog-tail')applyFamilyPawPose(cat,e,0,false,time);
 else if(p==='dog-knead')applyKneadPose(cat,time);
 else if(p==='dog-toy')applyPlayPose(cat,frame.toyKind||'yarn',time);
}

// ---- behaviour ----------------------------------------------------------------------------
const turnToward=(from,to,max)=>{const d=Math.atan2(Math.sin(to-from),Math.cos(to-from));return from+Math.max(-max,Math.min(max,d));};
const flat=v=>Array.isArray(v)?[v[0],0,v[2]]:[v.x,0,v.z];
// v128: a still dog's floor footprint (measured from the models: nose .70, tail .55, flank .35 of its size,
// a rolling dog's legs splay to .47). Ear and tail tips may brush past, so the box is a little smaller.
export function dogFootprint(pose='stand',size=1){return{front:.68*size,back:.5*size,half:(pose==='roll'?.44:.3)*size};}
// v128: is the whole still dog — not just its centre — clear of the furniture and inside the walls?
// `touch` lets the front `contact` metres (the muzzle) reach into one object: the bowl it drinks from, the toy it paws.
export function dogFootprintClear(p,yaw,{front,back,half},rects=[],bounds=null,{touch=null,contact=0}={}){
 const f=[Math.sin(yaw),Math.cos(yaw)],r=[Math.cos(yaw),-Math.sin(yaw)],nu=Math.max(2,Math.ceil((front+back)/.06)),nv=Math.max(2,Math.ceil(half*2/.06));
 for(let i=0;i<=nu;i++){const u=-back+(front+back)*i/nu;for(let j=0;j<=nv;j++){const v=-half+half*2*j/nv,x=p[0]+f[0]*u+r[0]*v,z=p[2]+f[1]*u+r[1]*v;
  if(bounds&&(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ))return false;
  for(const o of rects)if(x>o.minX&&x<o.maxX&&z>o.minZ&&z<o.maxZ&&!(o.key===touch&&u>front-contact))return false;}}
 return true;}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const easeBack=x=>{const c=1.7;x=Math.max(0,Math.min(1,x));return 1+(c+1)*(x-1)**3+c*(x-1)**2;};
const SPEED={walk:1.25,trot:2.0,run:2.9};

export function createDogGraphics({scene,navigation,getActor,getCatIds,getBounds,getPlaces,getCamera,getObstacles=()=>[],reduced=false,api=globalThis}){
 let model=null,pos=null,yaw=0,nav={},gait=0,pose='stand',hop=0,popIn=0,popOut=-1,exec=null,rest=0,leaving=false,catFrames=new Map(),toyPlay=null,lastProgress=0;
 const camYaw=p=>{const c=getCamera?.();return c?Math.atan2(c.position.x-p[0],c.position.z-p[2]):.63;};
 const bounds=()=>getBounds(),dogSize=()=>model?.userData.dog?.size||1;
 const entry=()=>{const b=bounds();return[Math.max(b.minX+.6,Math.min(b.maxX-.6,-.8)),0,b.maxZ-.35];};
 const pathOptions=(ignoreCat=null,ignore=[])=>({radius:.3,wallRadius:.42,ignore,extra:getCatIds().filter(id=>id!==ignoreCat).map(getActor).filter(c=>c&&!(api.dogVisitHoldsCat?.(c.userData.familyId))).map(c=>roomCatObstacle(c,.02))});
 function remove(){if(model){scene.remove(model);model=null;}exec=null;catFrames.clear();toyPlay=null;}
 function spawn(id){remove();model=createDog(id);model.userData.dogId=id;pos=new T.Vector3(...entry());yaw=Math.PI;model.position.copy(pos);model.scale.setScalar(.001);scene.add(model);popIn=0;popOut=-1;leaving=false;nav={};rest=.4;}
 // walk toward a point; returns true on arrival
 function moveTo(target,speed,dt,options){const from=pos.toArray();if(dist(from,target)<.04){gait=0;return true;}
  const step=navigation.follow(from,target,speed*dt,options,nav);const next=step.position,moved=dist(from,next);
  pos.set(next[0],0,next[2]);if(moved>1e-4){yaw=turnToward(yaw,Math.atan2(next[0]-from[0],next[2]-from[2]),dt*9);gait+=moved*(speed>2.3?7.5:9);}
  nav.still=moved<speed*dt*.15?(nav.still||0)+dt:0;
  return !!step.arrived||dist(next,target)<.05||nav.still>1.0||step.reachable===false&&moved<1e-4;}
 function placeFor(target,distance,preferYaw,options){return roomInteractionPoint(navigation,pos.toArray(),flat(target),{distance,yaw:preferYaw,...options})||null;}
 const objectRadius=obj=>{const b=new T.Box3().setFromObject(obj);return Math.max(b.max.x-b.min.x,b.max.z-b.min.z)/2;};
 function catScale(cat){return cat?.userData.cat?.shape?.scale||.6;}
 // Nose-tip reach from each body centre: the cat's from its real face length (as in cat–cat play), the dog's from its model.
 function catReach(cat){try{return familyGroomGap([cat])-.058;}catch(err){return .75*catScale(cat);}}
 const dogReach=()=>.68*dogSize(),dogTail=()=>.52*dogSize(),dogHalfWidth=()=>.32*dogSize();
 function catPoint(cat){return(cat.userData.logicalPosition||cat.position).toArray();}
 // v128: the dog's whole body, in the pose it will hold, must fit beside the furniture.
 const fits=(p,yaw,pose,{touch=null,contact=0,extra=[]}={})=>dogFootprintClear(p,yaw,dogFootprint(pose,dogSize()),[...getObstacles().filter(r=>!r.key.startsWith('cat:')),...extra],bounds(),{touch,contact});
 const reaches=(pt,options)=>{const r=navigation.route(pos.toArray(),pt,options);return !!r?.reachable&&dist(r.goal,pt)<.06;};
 // Stand facing an object with only the muzzle touching it: try each side (nearest first), stepping back until the body fits.
 function besideObject(obj,key,pose,contact,ignore=[]){if(!obj)return null;const c=flat(obj.position),r=objectRadius(obj),from=Math.atan2(pos.x-c[0],pos.z-c[2]),opts=pathOptions(null,ignore);
  for(const turn of [0,-.4,.4,-.8,.8,-1.2,1.2,-1.6,1.6,-2.1,2.1,-2.6,2.6,Math.PI])for(let d=.2;d<=r+1.1;d+=.04){const q=from+turn,pt=[c[0]+Math.sin(q)*d,0,c[2]+Math.cos(q)*d],yaw=Math.atan2(c[0]-pt[0],c[2]-pt[2]);
   if(!fits(pt,yaw,pose,{touch:key,contact}))continue;if(reaches(pt,opts))return{pt,yaw};break;}
  return null;}
 // Lie down beside a sleeping cat: as close as its bed lets the dog's body come, side by side or nose to it, seen from the camera.
 function besideSleeper(P,s,catId){const cam=camYaw(P),catRect={key:'sleeper',minX:P[0]-.36*s,maxX:P[0]+.36*s,minZ:P[2]-.36*s,maxZ:P[2]+.36*s},list=[];
  for(let k=0;k<24;k++){const q=k/24*Math.PI*2,c=Math.cos(q-cam),view=c>=0?.15*c:.5*-c;
   for(let d=.2;d<=2.4;d+=.04){const pt=[P[0]+Math.sin(q)*d,0,P[2]+Math.cos(q)*d],toCat=Math.atan2(P[0]-pt[0],P[2]-pt[2]),ok=[toCat,toCat+Math.PI/2,toCat-Math.PI/2].filter(y=>fits(pt,y,'sleep',{extra:[catRect]}));if(!ok.length)continue;
    for(const y of ok){const front=dogFootprint('sleep',dogSize()).front*.6,head=[pt[0]+Math.sin(y)*front,pt[2]+Math.cos(y)*front],face=(1-Math.cos(y-camYaw(pt)))/2;list.push({pt,yaw:y,score:Math.hypot(head[0]-P[0],head[1]-P[2])+view+.08*face});}break;}}
  list.sort((a,b)=>a.score-b.score);const opts=pathOptions(catId);for(const c of list.slice(0,16))if(reaches(c.pt,opts))return c;return null;}
 function room(){const p=getPlaces();return{water:!!p.water,rug:!!p.rug,house:!!p.house,tower:!!p.tower,toy:!!(p.toy||p.yarn)};}

 // Build what the dog (and its held cat) will do for one activity.
 function plan(a){
  const places=getPlaces(),e={...a,stage:'approach',elapsed:0,approachTime:0,dogPose:'stand',dogYaw:null,goal:null,cat:null,catGoal:null,catYaw:0,catPose:null,ignore:[],hop:0};
  const cat=a.catId?getActor(a.catId):null;e.cat=cat;
  if(cat){const P=catPoint(cat),s=catScale(cat),view=camYaw(P),side=[Math.cos(view),-Math.sin(view)];e.P=P;e.s=s;
   // Where the dog stands, best seen first: beside the cat (as seen from the camera), then turned toward the camera,
   // then in front, and only last behind the cat.
   const meet=(D,first=1,ok=()=>true)=>{const opts=pathOptions(a.catId),order=[];for(const k of [0,.45,.9,-.45,1.25,-.8])for(const sd of [first,-first])order.push(view+sd*(Math.PI/2+k));order.push(view+Math.PI,view);
    for(const q of order){const pt=[P[0]-Math.sin(q)*D,0,P[2]-Math.cos(q)*D];if(ok(pt)&&reaches(pt,opts))return pt;}return null;};
   const facing=(pose,back=false)=>pt=>fits(pt,Math.atan2(P[0]-pt[0],P[2]-pt[2])+(back?Math.PI:0),pose);
   const reach=catReach(cat);
   if(['greet','punch','groom','boop','lick','tailSwat'].includes(a.kind)){
    // Face to face (tail to face for tailSwat): nose tips meet with a small margin for the motion.
    const margin={greet:.1+.04*s,punch:.2+.2*s,groom:.05+.08*s,boop:.015,lick:.03+.05*s,tailSwat:.12+.15*s}[a.kind],D=reach+(a.kind==='tailSwat'?dogTail():dogReach())+margin;
    const dogPose={greet:'greet',punch:'bow',groom:'groomed',boop:'boop',lick:'lick',tailSwat:'tailWag'}[a.kind];e.goal=meet(D,Math.random()<.5?1:-1,facing(dogPose,a.kind==='tailSwat'));if(!e.goal)return null;e.catGoal=P;e.catYaw=Math.atan2(e.goal[0]-P[0],e.goal[2]-P[2]);e.dogYaw=a.kind==='tailSwat'?e.catYaw:e.catYaw+Math.PI;
    e.dogPose=dogPose;e.catPose={greet:'dog-greet',punch:'dog-punch',groom:'dog-groom',boop:'dog-boop',lick:'dog-licked',tailSwat:'dog-tail'}[a.kind];}
   else if(a.kind==='knead'){// the dog lies with its side to the cat; the cat kneads its flank
    const flanks=pt=>{const cy=Math.atan2(pt[0]-P[0],pt[2]-P[2]),toCam=camYaw(pt);return[cy+Math.PI/2,cy-Math.PI/2].sort((x,y)=>Math.abs(Math.atan2(Math.sin(x-toCam),Math.cos(x-toCam)))-Math.abs(Math.atan2(Math.sin(y-toCam),Math.cos(y-toCam)))).filter(y=>fits(pt,y,'lie'));};
    e.goal=meet(reach+dogHalfWidth()+.02,1,pt=>flanks(pt).length>0);if(!e.goal)return null;e.catGoal=P;e.catYaw=Math.atan2(e.goal[0]-P[0],e.goal[2]-P[2]);
    e.dogYaw=flanks(e.goal)[0];e.dogPose='lie';e.catPose='dog-knead';}
   else if(a.kind==='toyTogether'){// both on opposite sides of the toy, both pawing it
    const t=places.toy||places.yarn;if(!t)return null;const c=flat(t.model.position),r=objectRadius(t.model),from=Math.atan2(c[0]-P[0],c[2]-P[2]);
    const cg=roomInteractionPoint(navigation,P,c,{distance:r+.5*s+.16,yaw:from,radius:.46*s+.12,wallRadius:1.03*s+.12});// the cat's own route keeps clear of the toy
    if(!cg)return null;
    const away=Math.atan2(c[0]-cg[0],c[2]-cg[2]),dg=placeFor(c,r+.18+.4*dogSize(),away+Math.PI,pathOptions(a.catId,[t.key]));if(!dg||!fits(dg,Math.atan2(c[0]-dg[0],c[2]-dg[2]),'paw',{touch:t.key,contact:.3}))return null;
    e.toy=t;e.goal=dg;e.catGoal=cg;e.catYaw=away;e.dogYaw=Math.atan2(c[0]-dg[0],c[2]-dg[2]);e.ignore=[t.key];e.dogPose='paw';e.catPose='dog-toy';e.toyKind=t.kind;}
   else if(['roll','nap','bounce'].includes(a.kind)){const gap=a.kind==='bounce'?0:.38*s+dogHalfWidth()+.08,sd=Math.random()<.5?1:-1;e.catGoal=P;e.catYaw=view;e.dogYaw=view;e.side=-sd;
    if(a.kind==='bounce'){e.R=reach+.5*dogSize()+.18;e.theta=Math.atan2(pos.x-P[0],pos.z-P[2]);e.goal=[P[0]+Math.sin(e.theta)*e.R,0,P[2]+Math.cos(e.theta)*e.R];e.dogPose='hop';e.catPose='dog-loaf';}
    else{const lying=a.kind==='roll'?'roll':'sleep',ok=pt=>fits(pt,view,lying),near=placeFor([P[0]+side[0]*gap*sd,0,P[2]+side[1]*gap*sd],.001,view,pathOptions(a.catId));
     e.goal=near&&ok(near)?near:meet(gap,sd,ok);if(!e.goal)return null;e.dogPose=a.kind==='roll'?'roll':'sleep';e.catPose=a.kind==='roll'?'dog-roll':'dog-nap';}}
   else if(a.kind==='chase'){const c=places.rug||places.home||[0,0,1],b=bounds(),rx=Math.min(1.6,(b.maxX-b.minX)/2-.7),rz=Math.min(1.05,(b.maxZ-b.minZ)/2-.7);
    e.loop=Array.from({length:6},(_,i)=>{const q=i/6*Math.PI*2;return[Math.max(b.minX+.5,Math.min(b.maxX-.5,c[0]+Math.cos(q)*rx)),0,Math.max(b.minZ+.5,Math.min(b.maxZ-.5,c[2]+Math.sin(q)*rz))];});
    e.trail=reach+.55*dogSize()+.3;e.leg=0;e.catLeg=3;e.goal=e.loop[0];e.dogPose='run';e.catPose='dog-chase-wait';e.stage='act';}
   else if(a.kind==='napJoin'){const spot=besideSleeper(P,s,a.catId);if(!spot)return null;e.goal=spot.pt;e.dogYaw=spot.yaw;e.dogPose='sleep';e.cat=null;}
   return e;}
  // The muzzle reaches the bowl / toy / furniture; the rest of the dog stays beside it.
  const pick=(obj,key,pose,contact,ignore=[])=>{const spot=besideObject(obj,key,pose,contact,ignore);if(!spot)return null;e.dogYaw=spot.yaw;return spot.pt;};
  if(a.kind==='water'){e.goal=pick(places.water,'water','drink',.3,['water']);e.dogPose='drink';}
  else if(a.kind==='sniffHouse'){e.goal=pick(places.house,'bed','sniff',.1);e.dogPose='sniff';}
  else if(a.kind==='sniffTower'){e.goal=pick(places.tower,'furniture','sniff',.1);e.dogPose='sniff';}
  else if(a.kind==='toy'){const t=places.toy||places.yarn;e.toy=t;e.goal=t?pick(t.model,t.key,'paw',.3,[t.key].filter(Boolean)):null;e.dogPose='paw';}
  else if(a.kind==='rugRoll'){const r=flat(places.rug||places.home),view=camYaw(r);
   for(let d=0;d<=1.2&&!e.goal;d+=.15)for(let k=0;k<(d?8:1)&&!e.goal;k++){const pt=[r[0]+Math.sin(k*Math.PI/4)*d,0,r[2]+Math.cos(k*Math.PI/4)*d];if(fits(pt,camYaw(pt),'roll')&&reaches(pt,pathOptions()))e.goal=pt;}
   if(!e.goal)return null;e.dogYaw=camYaw(e.goal);e.dogPose='roll';}
  else{const b=bounds();for(let i=0;i<10&&!e.goal;i++){const q=[b.minX+.6+Math.random()*(b.maxX-b.minX-1.2),0,b.minZ+.6+Math.random()*(b.maxZ-b.minZ-1.2)],y=Math.atan2(q[0]-pos.x,q[2]-pos.z);if(fits(q,y,'sniff')&&reaches(q,pathOptions())){e.goal=q;e.dogYaw=y;}}e.dogPose='sniff';e.duration=2.5;}
  return e.goal?e:null;
 }
 function catFrame(e,pose,position,extra={}){if(!e.cat)return;const id=e.catId;catFrames.set(id,{dog:true,pose,position:position.slice(),yaw:extra.yaw??e.catYaw,arrivalTarget:position.slice(),arrivalYaw:extra.yaw??e.catYaw,fast:!!extra.fast,elapsed:e.elapsed,side:e.side,toyKind:e.toyKind,progress:Math.min(1,e.elapsed/Math.max(1,e.duration))});}
 function catAt(e,goal,tolerance=.14){const c=e.cat;return !!c&&!c.userData.walking&&dist(catPoint(c),goal)<tolerance;}
 function step(e,dt,t){
  if(e.stage==='approach'){
   e.approachTime+=dt;const arrived=moveTo(e.goal,e.kind==='bounce'?SPEED.trot:SPEED.trot,dt,pathOptions(e.catId,e.ignore));
   pose=arrived?'stand':'walk';if(e.cat)catFrame(e,'dog-sit',e.catGoal);
   if(arrived){if(e.dogYaw!=null)yaw=turnToward(yaw,e.dogYaw,dt*6);if((e.dogYaw==null||Math.abs(Math.atan2(Math.sin(e.dogYaw-yaw),Math.cos(e.dogYaw-yaw)))<.08)&&(!e.cat||catAt(e,e.catGoal,.2)))e.stage='act';}
   if(e.approachTime>12)return true;return false;
  }
  e.elapsed+=dt;
  if(e.kind==='chase'){const half=e.elapsed<e.duration/2;
   if(half){if(moveTo(e.loop[e.leg],SPEED.run,dt,pathOptions(e.catId))){e.leg=(e.leg+1)%e.loop.length;nav={};}pose='run';
    const behind=[pos.x-Math.sin(yaw)*e.trail,0,pos.z-Math.cos(yaw)*e.trail];catFrame(e,'dog-chase-wait',behind,{fast:true,yaw});}
   else{const c=e.cat,cp=catPoint(c),goal=e.loop[e.catLeg];if(dist(cp,goal)<.25)e.catLeg=(e.catLeg+1)%e.loop.length;catFrame(e,'dog-chase-wait',e.loop[e.catLeg],{fast:true,yaw:Math.atan2(goal[0]-cp[0],goal[2]-cp[2])});
    const cy=c.rotation.y,follow=[cp[0]-Math.sin(cy)*e.trail,0,cp[2]-Math.cos(cy)*e.trail];if(dist(pos.toArray(),cp)>e.trail+.05)moveTo(follow,SPEED.run*.95,dt,pathOptions(e.catId));pose=dist(pos.toArray(),cp)>e.trail+.1?'run':'bow';}
  }
  else if(e.kind==='bounce'){e.theta+=dt*1.5;const P=e.P,target=[P[0]+Math.sin(e.theta)*e.R,0,P[2]+Math.cos(e.theta)*e.R];moveTo(target,SPEED.trot,dt,pathOptions(e.catId));yaw=turnToward(yaw,e.theta+Math.PI/2,dt*8);pose='hop';hop=reduced?0:Math.abs(Math.sin(t*7))*.2;catFrame(e,'dog-loaf',e.catGoal);}
  else if(e.kind==='punch'){pose=Math.sin(e.elapsed*2.2)>.6?'hop':'bow';hop=pose==='hop'&&!reduced?Math.abs(Math.sin(e.elapsed*8))*.14:0;catFrame(e,e.catPose,e.catGoal);}
  else{pose=e.dogPose;if(e.cat)catFrame(e,e.catPose,e.catGoal);if(e.dogYaw!=null)yaw=turnToward(yaw,e.dogYaw,dt*6);}
  if((e.kind==='toy'||e.kind==='toyTogether')&&e.toy)toyPlay={...e.toy,away:new T.Vector3(e.toy.model.position.x-pos.x,0,e.toy.model.position.z-pos.z).normalize()};
  return e.elapsed>=e.duration;
 }
 // Safety net: a still pair never shows the dog's head inside the cat's head (posed meshes, not just centres).
 const STILL=new Set(['greet','groom','punch','boop','lick','knead','roll','nap','toyTogether']),boxA=new T.Box3(),boxB=new T.Box3(),dir=new T.Vector3();
 function separateHeads(){
  const e=exec,cat=e?.cat;if(!model||!cat||e.stage!=='act'||!STILL.has(e.kind))return;
  const head=cat.userData.cat?.head?.children?.[0],dogHead=model.userData.dog.headMesh;if(!head||!dogHead)return;
  model.position.copy(pos);model.updateMatrixWorld(true);cat.updateMatrixWorld(true);boxA.setFromObject(head).expandByScalar(-.01);boxB.setFromObject(dogHead).expandByScalar(-.01);if(!boxA.intersectsBox(boxB))return;
  dir.set(pos.x-cat.position.x,0,pos.z-cat.position.z);if(dir.lengthSq()<1e-6)dir.set(Math.sin(yaw),0,Math.cos(yaw)).negate();dir.normalize();
  const x=Math.min(boxA.max.x,boxB.max.x)-Math.max(boxA.min.x,boxB.min.x),z=Math.min(boxA.max.z,boxB.max.z)-Math.max(boxA.min.z,boxB.min.z),need=Math.min(Math.abs(dir.x)>.01?(x+.02)/Math.abs(dir.x):Infinity,Math.abs(dir.z)>.01?(z+.02)/Math.abs(dir.z):Infinity);
  pos.addScaledVector(dir,Math.min(need,.03));model.position.copy(pos);
 }
 function finishActivity(){if(exec?.kind==='water'&&exec.stage==='act')api.dogDrinkWater?.(api.DOG_WATER_SIP??.08);exec=null;catFrames.clear();toyPlay=null;api.dogVisitActivityDone?.();rest=.5+Math.random()*.8;}
 return{
  update(dt,t){
   catFrames.clear();toyPlay=null;hop=0;
   const v=api.dogVisitScene?.();
   if(!v){if(model&&popOut<0)popOut=0;if(model&&popOut>=0){popOut+=dt;model.scale.setScalar(Math.max(.001,1-popOut/.35));if(popOut>.35)remove();}return;}
   if(!model||model.userData.dogId!==v.dog)spawn(v.dog);
   popIn=Math.min(1,popIn+dt/.45);let scale=reduced?1:easeBack(popIn);
   if(v.phase==='leave'){if(exec){exec=null;}
    const out=entry(),arrived=moveTo(out,SPEED.trot,dt,pathOptions());pose=arrived?'hop':'walk';
    if(arrived){popOut=popOut<0?0:popOut+dt;hop=reduced?0:Math.sin(Math.min(1,popOut/.35)*Math.PI)*.2;scale=Math.max(.001,1-popOut/.4);if(popOut>.4){remove();api.finishDogVisit?.();return;}}}
   else{
    if(exec&&(!v.activity||v.activity.kind!==exec.kind)){exec=null;}
    if(!exec&&popIn>=1){rest-=dt;if(rest<=0){const a=v.activity||api.dogVisitNextActivity?.(room());if(a){exec=plan(a);if(!exec){api.dogVisitActivityDone?.();rest=.6;}}}
     if(!exec){const home=getPlaces().rug||getPlaces().home;pose=v.phase==='enter'&&home&&dist(pos.toArray(),flat(home))>1.4?(moveTo(flat(home),SPEED.walk,dt,pathOptions())?'stand':'walk'):'stand';}}
    if(exec&&step(exec,dt,t))finishActivity();
   }
   model.position.copy(pos);model.rotation.set(0,yaw,0);model.scale.setScalar(scale);
   applyDogPose(model,pose,reduced?0:t,{gait,hop});
  },
  afterCats(t){if(toyPlay?.model)animateRoomToy(toyPlay.model,toyPlay.kind,t,!reduced,toyPlay.away);separateHeads();},
  catFrame(id){return api.dogVisitHoldsCat?.(id)?catFrames.get(id)||null:null;},
  poseCat:applyDogPlayCatPose,
  obstacleFor(cat){if(!model||!pos||api.dogVisitHoldsCat?.(cat.userData.familyId))return[];const r=.42*dogSize();return[{key:'dog',minX:pos.x-r,maxX:pos.x+r,minZ:pos.z-r,maxZ:pos.z+r,fixed:false}];},
  debug(){return model?{dog:model.userData.dogId,position:pos.toArray(),yaw,pose,activity:exec?.kind||null,stage:exec?.stage||null}:null;},
 };
}
