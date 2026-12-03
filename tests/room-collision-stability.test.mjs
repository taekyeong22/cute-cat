import assert from 'node:assert/strict';
import {T} from '../dist/models3d.js';
import {applyRoomRunPose,applyLoafPose} from '../dist/poses3d.js';
import {catCoreBounds} from '../dist/room-contact.js';
import {createRoomPathfinder} from '../dist/room-paths.js';
import {fixture} from './room-motion-integration.test.mjs';
const ids=['first','second'],overlaps=(a,b)=>catCoreBounds(a).some(x=>catCoreBounds(b).some(y=>x.intersectsBox(y)));
const scenarios=[
 ['parallel',[[-2,2],[-2,2.7]],[[4,2],[4,3.8]]],
 ['head-on',[[-2,2],[2,2]],[[2,2],[-2,2]]],
 ['crossing',[[-2,2],[0,3]],[[2,2],[0,-2]]],
 ['held-contact',[[0,2],[.7,2]],[[0,2],[.7,2]]]
];
for(const levels of [[1,50],[50,1],[50,50]])for(const dt of [.02,.05])for(const[name,starts,ends]of scenarios){
 const f=fixture('sofa',levels),ctx=f.context;ctx.familyGraphics.pose=(cat,frame,t)=>frame.paused?applyLoafPose(cat,t):applyRoomRunPose(cat,t);
 ctx.roomPlayGraphics.plan=()=>({position:[ends[0][0],0,ends[0][1]],yaw:0,pose:'family-walk',family:true,arrivalTarget:[ends[0][0],0,ends[0][1]],arrivalYaw:0});ctx.familyGraphics.plan=id=>id==='second'?{position:[ends[1][0],0,ends[1][1]],yaw:0,pose:'family-walk',family:true,arrivalTarget:[ends[1][0],0,ends[1][1]],arrivalYaw:0}:null;
 for(const[i,id]of ids.entries()){const a=f.actors.get(id);a.position.set(starts[i][0],0,starts[i][1]);a.userData.logicalPosition.copy(a.position);}
 const metrics=ids.map(()=>({flips:0,switches:0,lateTravel:0})),last=ids.map(id=>f.actors.get(id).userData.logicalPosition.clone()),directions=[],walk=[];
 for(let j=0;j<Math.ceil(24/dt);j++){f.step(j*dt,dt);for(const[i,id]of ids.entries()){const a=f.actors.get(id),point=a.userData.logicalPosition,d=point.clone().sub(last[i]).setY(0);assert(d.length()<4.1*dt+.002,'Contact and avoidance stay within the movement budget');if(d.length()>.003&&directions[i]?.dot(d)<-.00001)metrics[i].flips++;if(d.length()>.003)directions[i]=d;if(walk[i]!==a.userData.walking)metrics[i].switches++;walk[i]=a.userData.walking;if(j*dt>20)metrics[i].lateTravel+=d.length();last[i].copy(point);}}
 for(const[i,id]of ids.entries()){const a=f.actors.get(id),m=metrics[i];assert(m.flips<=4&&m.switches<=6,JSON.stringify({name,levels,dt,id,...m}));assert(m.lateTravel<.015,`${name}: a settled contact must not walk back into the old target every frame`);if(name!=='held-contact')assert(Math.hypot(a.position.x-ends[i][0],a.position.z-ends[i][1])<.15,`${name}: both cats continue to their own destinations`);}
 assert(!overlaps(...f.actors.values()),`${name}: both settled heads and bodies remain separate`);
}
// Real furniture rectangles: walking around, starting inside a restored object,
// arriving at an obstructed goal, and a narrow passage. The second cat stays far.
for(const kind of ['sofa','tree','bookcase'])for(const level of [1,50])for(const start of [[0,0,-.7],[2.5,0,-.7]]){
 const f=fixture(kind,[level,50]),cat=f.actors.get('first');cat.position.fromArray(start);cat.userData.logicalPosition.copy(cat.position);f.data[0].roomMotion={kind:'home',token:'solid:'+kind,position:[5,0,-.7]};let previous=cat.userData.logicalPosition.clone(),direction=null,flips=0,switches=0,walking=false;
 for(let j=0;j<550;j++){f.step(j*.04);const delta=cat.userData.logicalPosition.clone().sub(previous).setY(0);assert(delta.length()<.077,'Furniture recovery never teleports');if(delta.length()>.003&&direction?.dot(delta)<-.00001)flips++;if(delta.length()>.003)direction=delta;if(walking!==cat.userData.walking)switches++;walking=cat.userData.walking;previous.copy(cat.userData.logicalPosition);}
 assert(flips<=3&&switches<=4,JSON.stringify({kind,level,flips,switches}));assert(Math.hypot(cat.position.x-5,cat.position.z+.7)<.06,'A real furniture collision recovers and finishes its route');
}
// Only one adult fits through this passage at a time. Both actors must finish
// instead of choosing the same escape direction and repeatedly shoving back.
{
 const f=fixture('sofa',[50,50]),ctx=f.context,walls=[{key:'upper-cabinet',minX:-1.1,maxX:1.1,minZ:.78,maxZ:5},{key:'lower-cabinet',minX:-1.1,maxX:1.1,minZ:-3.5,maxZ:-.78}],bounds={minX:-5,maxX:7,minZ:-3.5,maxZ:5};ctx.floorObstacles=()=>walls;ctx.roomPaths=createRoomPathfinder({getBounds:()=>bounds,getObstacles:()=>walls});ctx.familyGraphics.pose=(cat,frame,t)=>frame.paused?applyLoafPose(cat,t):applyRoomRunPose(cat,t);
 ctx.roomPlayGraphics.plan=()=>({position:[2.5,0,0],arrivalTarget:[2.5,0,0],arrivalYaw:0,yaw:0,pose:'family-walk',family:true});ctx.familyGraphics.plan=id=>id==='second'?{position:[-2.5,0,0],arrivalTarget:[-2.5,0,0],arrivalYaw:0,yaw:0,pose:'family-walk',family:true}:null;
 for(const[i,id]of ids.entries()){const cat=f.actors.get(id);cat.position.set(i?2.5:-2.5,0,0);cat.userData.logicalPosition.copy(cat.position);}
 let before=ids.map(id=>f.actors.get(id).userData.logicalPosition.clone());for(let j=0;j<1100;j++){f.step(j*.04);for(const[i,id]of ids.entries()){const point=f.actors.get(id).userData.logicalPosition;assert(point.distanceTo(before[i])<.165,'Passing cannot teleport through the other cat');before[i].copy(point);}}
 for(const[i,id]of ids.entries())assert(Math.hypot(f.actors.get(id).position.x-(i?-2.5:2.5),f.actors.get(id).position.z)<.15,JSON.stringify({corridor:id,actors:[...f.actors].map(([key,cat])=>({id:key,pos:cat.userData.logicalPosition.toArray(),nav:cat.userData.navigation,offset:cat.userData.contactOffset?.toArray(),walking:cat.userData.walking}))}));
}
// A moving/restored prop near a stopped cat must push out if necessary, without
// pulling it back toward a slightly different projected boundary each frame.
let shift=0;const nav=createRoomPathfinder({getBounds:()=>({minX:-4,maxX:4,minZ:-4,maxZ:4}),getObstacles:()=>[{key:'moving-prop',minX:-.5+shift,maxX:.5+shift,minZ:-.5,maxZ:.5}]}),state={};let point=[-2,0,0],lateDistance=0,lastDelta=0,reversals=0;
for(let j=0;j<650;j++){if(j>100)shift=Math.sin(j*.32)*.075;const step=nav.follow(point,[0,0,0],.06,{radius:.4},state),delta=step.position[0]-point[0];if(j>300){lateDistance+=Math.hypot(delta,step.position[2]-point[2]);if(Math.abs(delta)>.001&&delta*lastDelta<0)reversals++;}if(Math.abs(delta)>.001)lastDelta=delta;point=step.position;}
assert(lateDistance<.03&&reversals<=1,JSON.stringify({movingProp:point,lateDistance,reversals}));
console.log('Passed: 24 cat contact/parallel/head-on/crossing cases across growth and frame rates, bounded corrections, settled contact without repeated walk/sit or reverse steps; 12 real furniture escape/avoidance routes and moving-prop boundary stability.');
