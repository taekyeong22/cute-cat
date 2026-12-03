import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,objectModel} from '../dist/models3d.js';
import {createFamilyGraphics} from '../dist/family3d.js';
import {createRoomPlayGraphics} from '../dist/room-antics3d.js';
import {fixture} from './room-motion-integration.test.mjs';

// Run real family/play planners through the production room renderer. A pose
// sampled on its own cannot catch a clock switching poses before arrival.
const keys=['state','familyPair','catAntic','wandPlay','roomSceneApi','familyCanJoinShared','familyCat','familyCount','growthProgress','otherFamilyCat','$','advanceRoomPlay','advanceFamilyPair','roomObjectMess','roomPlayOwnerId','bathActive','bathInProgress','save','renderBathStatus'],saved=new Map(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
const familySource=fs.readFileSync(new URL('../dist/family.js',import.meta.url),'utf8');
function globals(f,ages){
 const ctx=f.context;for(const key of keys)Object.defineProperty(globalThis,key,{configurable:true,get:()=>ctx[key],set:value=>ctx[key]=value});
 Object.assign(ctx,{roomPlayOwnerId:()=>ctx.catAntic?.ownerId||ctx.familyPair?.leadId||'first',roomSceneApi:{sharedTarget:()=>null,motionLag:id=>f.actors.get(id).userData.motionLag||0},familyCanJoinShared:()=>false,growthProgress:d=>({level:ages[f.data.indexOf(d)]||1}),otherFamilyCat:()=>({id:'second',data:f.data[1]}),roomInteractionBlocked:()=>false,stopFamilyPair:()=>ctx.familyPair=null,roomObjectMess:()=>null,advanceRoomPlay(){},bathActive:false,bathInProgress:()=>false,renderBathStatus(){}});
 vm.runInContext(familySource.slice(familySource.indexOf('function advanceFamilyPair('),familySource.indexOf('function renderFamily(')),ctx);
 return ctx;
}
try{
 for(const leadId of ['first','second'])for(const kind of ['groom','paw','nuzzle','fight','toyplay','ballpass','sideLie','rollTogether'])for(const ages of [[1,50],[50,50]]){
  const f=fixture('sofa',ages),ctx=globals(f,ages),graphics=createFamilyGraphics({scene:new T.Scene(),getActor:id=>f.actors.get(id),navigation:ctx.roomPaths,getPlayCenter:()=>[0,0,.8],getToyKind:()=> 'mouse',getGroundSurfaces:()=>[]});ctx.familyGraphics=graphics;
  if(leadId==='second')for(const [id,cat]of f.actors){cat.position.x=id==='first'?5.5:-2;cat.userData.logicalPosition.copy(cat.position);}
  ctx.familyPair={kind,leadId,otherId:leadId==='first'?'second':'first',elapsed:0,duration:18,...graphics.prepare(kind),start:f.actors.get(leadId).userData.logicalPosition.toArray(),otherStart:f.actors.get(leadId==='first'?'second':'first').userData.logicalPosition.toArray()};ctx.roomPlayGraphics.plan=(_cat,dt)=>{ctx.advanceFamilyPair(dt);return null;};
  let slid=0,engaged=false;const held=new Map(),headPositions=new Map([...f.actors].map(([id,a])=>[id,a.userData.cat.head.getWorldPosition(new T.Vector3())])),walkStates=new Map(),walkSwitches=new Map();let previous=new Map([...f.actors].map(([id,a])=>[id,a.position.clone()]));
  for(let frame=0;frame<1300&&ctx.familyPair;frame++){
   f.step(frame*.04);const pair=ctx.familyPair;if(!pair)break;
   for(const [id,cat]of f.actors){const face=cat.userData.cat.head.getWorldPosition(new T.Vector3());assert(face.distanceTo(headPositions.get(id))<.32,`${kind}: approach and contact cannot pop the face`);headPositions.set(id,face);if(!pair.approachReady&&walkStates.get(id)!==cat.userData.walking){walkSwitches.set(id,(walkSwitches.get(id)||0)+1);walkStates.set(id,cat.userData.walking);}const step=cat.position.clone().sub(previous.get(id)).setY(0).length();assert(step<.16,`${kind}: walking/approaching cannot teleport`);if(step>.014&&!cat.userData.walking&&!['run','family-walk'].includes(cat.userData.playPose)&&!pair.approachReady)slid++;previous.set(id,cat.position.clone());
    if(pair.approachReady&&pair.elapsed>(pair.engagedAt||0)+1){engaged=true;const p=cat.userData.logicalPosition.clone();if(!held.has(id))held.set(id,p);assert(p.distanceTo(held.get(id))<.025,`${kind}/${ages}: contact cannot repeatedly push/pull a resting action`);}
   }
   if(kind==='paw'&&pair.approachReady){const a=f.actors.get('first'),b=f.actors.get('second'),[left,right]=[new T.Box3().setFromObject(a.userData.cat.head.children[0]),new T.Box3().setFromObject(b.userData.cat.head.children[0])].sort((x,y)=>x.min.x-y.min.x);assert(right.min.x-left.max.x>.35,'Nyang punches keep visible space between both faces');}
  }
  assert(engaged,JSON.stringify({kind,ages,pair:ctx.familyPair,actors:[...f.actors].map(([id,a])=>({id,pos:a.userData.logicalPosition.toArray(),yaw:a.rotation.y,lag:a.userData.motionLag,nav:a.userData.navigation,pose:a.userData.playPose,offset:a.userData.contactOffset?.toArray()}))}));assert.equal(ctx.familyPair,null,`${kind}/${ages}: the entire action completes`);assert([...walkSwitches.values()].every(n=>n<=4),`${kind}: approach cannot chatter between walking and sitting`);assert(slid<=2,`${kind}: approach cannot repeatedly slide without walking (${slid} frames)`);
 }
 // Real zoomies, prop dashes and shared chasing retain bounded running poses.
 for(const kind of ['zoomies','dash','chase'])for(const age of [1,50]){
  const f=fixture('sofa',[age,50]),ctx=globals(f,[age,50]),scene=new T.Scene(),play=createRoomPlayGraphics({scene,camera:new T.PerspectiveCamera(),canvas:{getBoundingClientRect:()=>({left:0,top:0,width:900,height:600})},navigation:ctx.roomPaths,getPlayCenter:()=>[0,0,.8],getCatById:id=>f.actors.get(id),getSelectedCat:()=>f.actors.get('first')});ctx.roomPlayGraphics=play;ctx.familyGraphics=createFamilyGraphics({scene,getActor:id=>f.actors.get(id),navigation:ctx.roomPaths,getPlayCenter:()=>[0,0,.8]});
  const prop=objectModel('green');prop.position.set(2.4,0,1.9);scene.add(prop);play.setProps([{key:'plant',itemId:'test-plant',label:'plant',object:prop}]);const antic=kind==='dash'?'dash':'zoomies',key=kind==='dash'?'plant':'room';ctx.catAntic={...play.prepareAntic(antic,key,'first'),kind:antic,key,ownerId:'first',elapsed:0,paired:kind==='chase'};
  if(kind==='chase')ctx.familyPair={kind:'chase',leadId:'first',otherId:'second',elapsed:0,duration:ctx.catAntic.duration};
  ctx.advanceRoomPlay=dt=>{const a=ctx.catAntic;if(a){a.elapsed+=dt*.88*((f.actors.get(a.ownerId).userData.motionLag||0)>.22?0:1);if(a.elapsed>=a.duration)ctx.catAntic=null;}};
  let before=new Map([...f.actors].map(([id,a])=>[id,a.position.clone()])),heads=new Map([...f.actors].map(([id,a])=>[id,a.userData.cat.head.getWorldPosition(new T.Vector3())])),shown=false;
  for(let frame=0;frame<1300&&(ctx.catAntic||ctx.familyPair);frame++){f.step(frame*.04);for(const [id,cat]of f.actors){const distance=cat.position.clone().sub(before.get(id)).setY(0).length(),head=cat.userData.cat.head.getWorldPosition(new T.Vector3());assert(distance<(kind==='chase'?.21:.17),`${kind}: root cannot pop between waypoints`);assert(head.distanceTo(heads.get(id))<.32,`${kind}: starting/turning cannot pop the face`);if(distance>.02&&cat.userData.playPose==='run'){shown=true;assert(cat.userData.cat.quad?.root.visible,'Running retains visible walking legs');}before.set(id,cat.position.clone());heads.set(id,head);}}
  assert(shown);assert.equal(ctx.catAntic,null,`${kind}: the run completes`);assert.equal(ctx.familyPair,null,`${kind}: shared chasing cannot leave an unfinished pair`);
 }
 // A same-frame owner handoff must never send the new cat's frame to the old cat.
 {
  const f=fixture('sofa',[50,50]),ctx=globals(f,[50,50]),scene=new T.Scene();let handoff=false;
  const play=createRoomPlayGraphics({scene,camera:new T.PerspectiveCamera(),canvas:{getBoundingClientRect:()=>({left:0,top:0,width:900,height:600})},navigation:ctx.roomPaths,getPlayCenter:()=>[0,0,.8],getCatById:id=>f.actors.get(id),getSelectedCat:()=>f.actors.get('first')});ctx.roomPlayGraphics=play;
  ctx.catAntic={...play.prepareAntic('zoomies','room','first'),kind:'zoomies',key:'room',ownerId:'first',elapsed:0};ctx.advanceRoomPlay=()=>{if(!handoff){handoff=true;ctx.catAntic={...play.prepareAntic('zoomies','room','second'),kind:'zoomies',key:'room',ownerId:'second',elapsed:.3};}};
  const first=f.actors.get('first').userData.logicalPosition.clone();f.step(0);assert.equal(f.actors.get('first').userData.playPose,null,'The old owner keeps its own action');assert(f.actors.get('first').userData.logicalPosition.distanceTo(first)<.001);assert.equal(f.actors.get('second').userData.playPose,'run','The new action owner receives the run');
 }
 console.log('Passed: real planner/render handoffs; all eight formation-based pair actions show walking until arrival, settle without contact chatter, complete across growth sizes, leave punch spacing, and keep same-frame owner changes isolated.');
}finally{for(const [key,d]of saved)if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key];}
