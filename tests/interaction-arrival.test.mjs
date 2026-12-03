import assert from 'node:assert/strict';
import {T,objectModel} from '../dist/models3d.js';
import {applyBugHuntPose,bugWithinReach} from '../dist/poses3d.js';
import {createRoomPlayGraphics} from '../dist/room-antics3d.js';
import {createFamilyGraphics} from '../dist/family3d.js';
import {fixture} from './room-motion-integration.test.mjs';

// A reachable projected endpoint beside an awake cat is not the food anchor.
for(const age of [1,25,50])for(const id of ['first','second']){
 const f=fixture('sofa',[age,age]),cat=f.actors.get(id),other=f.actors.get(id==='first'?'second':'first'),i=id==='first'?0:1,goal=f.context.eatingAnchor(cat,f.context.familyMealPoint(id),f.context.familyMealYaw(id));
 other.position.set(goal[0]-.4,0,goal[2]-.93);other.userData.logicalPosition.copy(other.position);cat.position.set(-3,0,3);cat.userData.logicalPosition.copy(cat.position);
 const meal={type:'kibble',phase:'approach',started:Date.now(),elapsed:0,duration:4000,gain:28,credited:0};f.data[i].meal=meal;
 let eating=false,walked=false,previous=cat.userData.logicalPosition.clone();
 for(let j=0;j<650;j++){
  const before=meal.elapsed;f.step(j*.04);const distance=cat.userData.logicalPosition.distanceTo(previous);if(distance>.01)walked=true;
  assert(distance<.077,'Approach stays continuous');previous.copy(cat.userData.logicalPosition);
  if(meal.elapsed>before){eating=true;assert(cat.userData.logicalPosition.distanceTo(new T.Vector3(...goal))<.10,'Food decreases only at the actual bowl');}
  if(cat.userData.logicalPosition.distanceTo(new T.Vector3(...goal))>.15)assert.equal(meal.elapsed,0,'The far-away approach never eats');
 }
 assert(walked&&eating);assert.equal(f.data[i].meal,null,`${id}/${age}: a nearby idle cat cannot strand the meal at a projected endpoint`);
}

// A far toy cannot animate/play merely because a navigation waypoint was reached.
for(const id of ['first','second']){
 const f=fixture('sofa',[50,50]),cat=f.actors.get(id),toy=objectModel('mouse');toy.position.set(-2.4,0,1.7);f.context.toyModel=toy;f.data[id==='first'?0:1].roomMotion={kind:'toy',token:'toy-contact'};
 cat.position.set(5,0,3);cat.userData.logicalPosition.copy(cat.position);let ready=false;
 for(let j=0;j<450;j++){f.step(j*.04);if(cat.userData.interactionReady){ready=true;assert(Math.hypot(cat.position.x-toy.position.x,cat.position.z-toy.position.z)<1.3);}else assert(cat.userData.interactionPending,'An unfinished object approach remains pending');}
 assert(ready,'Both cats reach the actual toy');
}

const keys=['state','familyPair','catAntic','wandPlay','roomSceneApi','familyCanJoinShared','familyCat','familyCount','growthProgress','otherFamilyCat','$','advanceRoomPlay','advanceFamilyPair','roomObjectMess','roomPlayOwnerId','bathActive','bathInProgress','save','renderBathStatus'];
const saved=new Map(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
try{
 for(const ages of [[1,50],[50,1],[50,50]])for(const ownerId of ['first','second']){
  const f=fixture('sofa',ages),ctx=f.context,scene=new T.Scene();for(const key of keys)Object.defineProperty(globalThis,key,{configurable:true,get:()=>ctx[key],set:value=>ctx[key]=value});
  Object.assign(ctx,{roomPlayOwnerId:()=>ctx.catAntic?.ownerId||ownerId,familyCanJoinShared:()=>true,growthProgress:d=>({level:ages[f.data.indexOf(d)]}),roomObjectMess:()=>null,advanceRoomPlay(){},advanceFamilyPair(){},bathActive:false,bathInProgress:()=>false,save(){},renderBathStatus(){}});
  const play=createRoomPlayGraphics({scene,camera:new T.PerspectiveCamera(),canvas:{getBoundingClientRect:()=>({left:0,top:0,width:900,height:600})},navigation:ctx.roomPaths,getPlayCenter:()=>[0,0,.8],getCatById:id=>f.actors.get(id),getSelectedCat:()=>f.actors.get(ownerId)});
  ctx.roomPlayGraphics=play;ctx.roomSceneApi={sharedTarget:()=>play.sharedTarget()};ctx.familyGraphics=createFamilyGraphics({scene,getActor:id=>f.actors.get(id),navigation:ctx.roomPaths,getPlayCenter:()=>[0,0,.8]});
  for(const [id,cat]of f.actors){cat.position.set(id===ownerId?-3.5:4.8,0,3);cat.userData.logicalPosition.copy(cat.position);applyBugHuntPose(cat,[0,.132,.8],.5,0);assert(cat.userData.cat.quad.front[1].upper.scale.y*2<1,'A distant bug cannot elongate an arm');}
  if(ages[0]===50&&ages[1]===50){const index=ownerId==='first'?0:1;f.data[index].roomMotion={kind:'furniture',token:'bug-after-perch'};for(let j=0;j<500;j++)f.step(-20+j*.04);assert(f.actors.get(ownerId).userData.restModel,'The bug can start after a furniture visit');f.data[index].roomMotion=null;}
  ctx.catAntic={...play.prepareAntic('bug','bug',ownerId),kind:'bug',key:'bug',ownerId,elapsed:0};ctx.advanceRoomPlay=dt=>{const a=ctx.catAntic;if(a){a.elapsed+=dt*.88*((f.actors.get(ownerId).userData.motionLag||0)>.22?0:1);if(a.elapsed>=a.duration)ctx.catAntic=null;}};
  const watched=new Set(),walked=new Set();
  for(let j=0;j<1100&&ctx.catAntic;j++){
   f.step(j*.04);const target=play.sharedTarget()?.point;
   for(const [id,cat]of f.actors){if(cat.userData.walking)walked.add(id);const paw=cat.userData.cat.quad.front[1];if(target&&cat.userData.playPose==='bug-watch'){assert(bugWithinReach(cat,target),JSON.stringify({id,ages,ownerId,elapsed:ctx.catAntic?.elapsed,point:target,position:cat.userData.logicalPosition.toArray(),frame:cat.userData.playPose,offset:cat.userData.contactOffset?.toArray()}));watched.add(id);assert(paw.paw.position.distanceTo(new T.Vector3(.23,.43,.32))<.851,'Even a nearby swat has a natural arm length');}}
  }
  assert.equal(ctx.catAntic,null,'The real bug approach and reaction finish');assert.equal(walked.size,2,'Both far cats walk toward the bug');assert.equal(watched.size,2,`Both cats reach and watch the bug: ${ages}/${ownerId}`);
 }
}finally{for(const [key,d]of saved)if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key];}
console.log('Passed: both cats walk to food, toys and bugs before interacting; awake blockers yield, actual-contact food progress, bounded bug arms, and full bug sessions across growth sizes.');
