import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,createCat,objectModel} from '../dist/models3d.js';
import * as poses from '../dist/poses3d.js';
import {restBounds,restAnchor} from '../dist/rest-surfaces.js';
import {createRoomPathfinder} from '../dist/room-paths.js';
import {roomHidingSpots} from '../dist/room-hiding.js';
import {familyRestTarget,familyContactGap,sharedRestLayout} from '../dist/family3d.js';
import {createRoomPlayGraphics} from '../dist/room-antics3d.js';
import {fixture} from './room-motion-integration.test.mjs';
import '../dist/bath-rules.js';

// Repeated quadruped -> seated kneading transitions used to retain a low head
// under the unchanged tall outfit after the first blend frame.
for(const level of [1,25,50]){
 const cat=createCat(level,{outfit:'purple'},()=>({kind:'hoodie',color:'#af8abb'})),c=cat.userData.cat,head=c.head.position.clone(),torso=c.torso.scale.clone(),outfit=c.outfit.scale.clone();poses.applyRoomRunPose(cat,.7);let last=poses.captureRoomPose(cat);
 for(let j=0;j<50;j++){poses.resetCatPose(cat);poses.applyKneadPose(cat,j*.04);poses.blendRoomPose(cat,last,Math.min(1,(j+1)/8));last=poses.captureRoomPose(cat);}
 assert(c.head.position.distanceTo(head)<.00001,'A kneading cat regains its seated head height');assert(c.torso.scale.distanceTo(torso)<.00001&&c.outfit.scale.distanceTo(outfit)<.00001,'The purple outfit and torso regain their own proportions');poses.resetCatPose(cat);assert(c.head.position.distanceTo(head)<.00001,'Reset also works when the quadruped rig was already hidden');
}
const geometry=JSON.parse(fs.readFileSync(new URL('./fixtures/meal-room-geometry.json',import.meta.url))),{bounds}=geometry;
function room(level,id,start){const f=fixture('sofa',[level,level]),ctx=f.context,cat=f.actors.get(id);ctx.floorObstacles=()=>geometry.obstacles;ctx.roomWalkBounds=()=>bounds;ctx.roomPaths=createRoomPathfinder({getObstacles:()=>geometry.obstacles,getBounds:()=>bounds});cat.position.fromArray(start);cat.userData.logicalPosition.copy(cat.position);const other=f.actors.get(id==='first'?'second':'first');other.position.set(5.5,0,-2);other.userData.logicalPosition.copy(other.position);return f;}
for(const level of [1,50])for(const id of ['first','second'])for(const start of [[-3,0,3],[3,0,3]]){
 const f=room(level,id,start),ctx=f.context,cat=f.actors.get(id),data=ctx.familyCat(id),bed=objectModel('bed');bed.position.set(-3.1,0,-.05);bed.scale.setScalar(1.12);bed.userData.action='bed';ctx.bedModel=bed;ctx.familyModels=()=>({bed,furniture:f.furniture,actors:[...f.actors.values()]});vm.runInContext(familyRestTarget.toString(),ctx);
 data.sleeping=true;data.sleepSpot='bed';data.familyRest={key:'floor',shared:false,position:start.slice()};let walked=false,jumped=false,arrived=false;
 for(let j=0;j<800;j++){f.step(j*.04);walked ||=cat.userData.walking;jumped ||=cat.userData.ascent?.phase==='jump';if(cat.userData.restModel===bed&&!cat.userData.walking){arrived=true;break;}}
 assert(walked&&jumped&&arrived,JSON.stringify({sleep:id,level,start,position:cat.userData.logicalPosition.toArray(),rest:data.familyRest,ascent:cat.userData.ascent}));assert.equal(data.familyRest.key,'bed','An old failed floor-sleep save returns to its requested bed');assert(cat.position.distanceTo(new T.Vector3(...start))>.75);assert(!cat.userData.cat.eyes.visible,'The sleep face starts at the bed');
}
{
 const f=room(50,'first',[-3,0,3]),ctx=f.context,bed=objectModel('bed');bed.position.set(-3.1,0,-.05);bed.scale.setScalar(1.12);bed.userData.action='bed';ctx.bedModel=bed;ctx.familyContactGap=familyContactGap;ctx.growthProgress=()=>({level:50});ctx.familyModels=()=>({bed,actors:[...f.actors.values()]});Object.assign(ctx,{sharedRestLayout,restSize:id=>({scale:f.actors.get(id).userData.cat.shape.scale,head:familyContactGap([f.actors.get(id)])+.015})});vm.runInContext(familyRestTarget.toString(),ctx);
 const second=f.actors.get('second');second.position.set(3,0,3);second.userData.logicalPosition.copy(second.position);for(const [i,data]of f.data.entries()){data.sleeping=true;data.sleepSpot='bed';data.familyRest={key:'bed',shared:true,side:i?-1:1};}
 for(let j=0;j<1000;j++){f.step(j*.04);if([...f.actors.values()].every(cat=>cat.userData.restModel===bed&&!cat.userData.walking))break;}
 assert([...f.actors.values()].every(cat=>cat.userData.restModel===bed&&!cat.userData.walking),'Both sleep commands reach the actual shared bed');
}
const keys=['state','familyPair','catAntic','wandPlay','roomSceneApi','familyCanJoinShared','familyCat','familyCount','growthProgress','otherFamilyCat','$','advanceRoomPlay','advanceFamilyPair','roomObjectMess','roomPlayOwnerId','bathActive','bathInProgress','save','renderBathStatus'];const saved=new Map(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
try{
 for(const level of [1,50])for(const id of ['first','second'])for(const start of [[-3,0,3],[3,0,3]]){
  const f=room(level,id,start),ctx=f.context,cat=f.actors.get(id),scene=new T.Scene();if(id==='second'){ctx.state=f.data[1];ctx.state.family={cats:[{id:'first'},{id:'second'}]};}ctx.activeCatId=()=>id;
  for(const key of keys)Object.defineProperty(globalThis,key,{configurable:true,get:()=>ctx[key],set:v=>ctx[key]=v});
  Object.assign(ctx,{bathInProgress:()=>!!ctx.state.bath?.active,bathActive:false,familyCanJoinShared:()=>false,roomPlayOwnerId:()=>id,roomObjectMess:()=>null,advanceRoomPlay(){},advanceFamilyPair(){},save(){},renderBathStatus(){}});
  const getHidingContext=(actor,{narrow=false}={})=>{const s=actor.userData.cat.shape.scale,radius=1.03*s+.12,pathOptions={radius:(narrow?.28:.46)*s+(narrow?.08:.12),wallRadius:(narrow?.46:1.03)*s+.12};return{spots:roomHidingSpots(geometry.obstacles,{from:actor.userData.logicalPosition.toArray(),viewer:[0,0,10],radius,bounds,navigation:ctx.roomPaths,pathOptions}),pathOptions};};
  const play=createRoomPlayGraphics({scene,camera:new T.PerspectiveCamera(),canvas:{getBoundingClientRect:()=>({left:0,top:0,width:900,height:600})},navigation:ctx.roomPaths,getCatById:key=>f.actors.get(key),getSelectedCat:()=>cat,getPlayCenter:()=>[0,0,.8],getHidingContext});ctx.roomPlayGraphics=play;ctx.state.bath=NyangBath.fresh(()=>.2);ctx.state.bath.zones[2].soap=.31;let moved=false,previous=cat.userData.logicalPosition.clone();
  for(let j=0;j<850&&ctx.state.bath.mode!=='hidden';j++){f.step(j*.04);const gap=cat.userData.logicalPosition.distanceTo(previous);assert(gap<.161,'Bath escape walks continuously');if(gap>.01)moved=true;previous.copy(cat.userData.logicalPosition);}
  assert(moved&&cat.userData.logicalPosition.distanceTo(new T.Vector3(...start))>.5,JSON.stringify({bath:id,level,start,position:cat.userData.logicalPosition.toArray(),saved:ctx.state.bath.hideSpot,normal:getHidingContext(cat).spots.length,narrow:getHidingContext(cat,{narrow:true}).spots.length,nav:cat.userData.navigation,mode:ctx.state.bath.mode}));assert.equal(ctx.state.bath.mode,'hidden','Flee status ends only at the hiding position');assert.equal(ctx.state.bath.zones[2].soap,.31,'Escape never resets washing progress');assert(cat.userData.logicalPosition.distanceTo(new T.Vector3(...ctx.state.bath.hideSpot.position))<.15);
 }
}finally{for(const [key,d]of saved)if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key];}
console.log('Passed: seated head/outfit recovery; eight real-layout bed approaches including old floor saves; eight actual-render bath escapes, both cats and growth sizes, bounded movement and washing continuity.');
