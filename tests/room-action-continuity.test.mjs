import assert from 'node:assert/strict';
import {T,objectModel} from '../dist/models3d.js';
import {catWheelDropPoint} from '../dist/catwheel3d.js';
import {fixture} from './room-motion-integration.test.mjs';
// Check rendered height throughout the stride, not only the logical y=0 path.
for(const level of [1,25,50])for(const dt of [.025,.06])for(const id of ['first','second'])for(const offset of [0,.3]){
 const f=fixture('catwheel',[level,level]),cat=f.actors.get(id),drop=catWheelDropPoint(cat,f.furniture,[f.furniture.position.x+offset,0,f.furniture.position.z+.04]);cat.position.fromArray(drop);cat.userData.logicalPosition.copy(cat.position);f.data[id==='first'?0:1].roomMotion={kind:'furniture',token:'continuity-wheel',wheelPosition:drop,arrived:true};const heights=[],paws=[];let lastHead=null;
 for(let j=0;j<Math.ceil(8/dt);j++){f.step(1000+j*dt,dt);const head=cat.userData.cat.head.getWorldPosition(new T.Vector3());if(lastHead)assert(head.distanceTo(lastHead)<dt*4+.035,JSON.stringify({action:'wheel-entry',level,id,dt,offset,headStep:head.distanceTo(lastHead)}));lastHead=head;if(j*dt>2){heights.push(cat.position.y);paws.push(cat.userData.cat.quad.front[0].paw.position.y);}assert(Math.hypot(cat.position.x-drop[0],cat.position.z-drop[2])<.003,'Wheel running keeps the point where the cat was placed');}
 const range=Math.max(...heights)-Math.min(...heights);assert(range<.012,JSON.stringify({action:'wheel',level,id,dt,offset,range}));assert(Math.max(...paws)-Math.min(...paws)>.05,'Stable wheel contact retains visible running paws');
 const wheel=f.furniture.userData.catWheel;for(const foot of [...cat.userData.cat.quad.front,...cat.userData.cat.quad.back]){const b=new T.Box3().setFromObject(foot.paw,true),p=f.furniture.worldToLocal(b.getCenter(new T.Vector3())),y=wheel.centerY-Math.sqrt(Math.max(.01,wheel.radius**2-Math.min(wheel.radius-.02,Math.abs(p.x))**2));assert(b.min.y>=f.furniture.localToWorld(new T.Vector3(p.x,y,p.z)).y-.002,'Feet clear the curved running belt');}
}
console.log('Passed: 24 actual-render wheel runs across growth, selected/unselected cats, frame rates and hand-placed offsets; stable body height, curved paw contact and preserved running stride.');
// Traverse a real raised rug instead of sampling stationary feet at its edge.
for(const level of [1,25,50])for(const dt of [.025,.06])for(const id of ['first','second']){
 const f=fixture('sofa',[level,level]),cat=f.actors.get(id),rug=new T.Mesh(new T.BoxGeometry(6,.08,2),new T.MeshBasicMaterial());rug.position.set(-1,.085,0);f.context.groundSurfaces=[rug];cat.position.set(-2,0,-2);cat.userData.logicalPosition.copy(cat.position);const other=f.actors.get(id==='first'?'second':'first');other.position.set(6,0,4);other.userData.logicalPosition.copy(other.position);f.data[id==='first'?0:1].roomMotion={kind:'home',token:'cross-rug',position:[-2,0,2.8]};let previous=null,wasWalking=false,maxStep=0,minY=Infinity,maxY=-Infinity;
 for(let j=0;j<Math.ceil(9/dt);j++){f.step(1000+j*dt,dt);if(previous!==null&&cat.userData.walking&&wasWalking)maxStep=Math.max(maxStep,Math.abs(cat.position.y-previous));if(cat.userData.walking){minY=Math.min(minY,cat.position.y);maxY=Math.max(maxY,cat.position.y);}previous=cat.position.y;wasWalking=cat.userData.walking;}
 assert(maxY-minY>.05,'The cat really crosses between the floor and the raised rug');assert(maxStep<dt*.8+.004,JSON.stringify({action:'rug-crossing',level,id,dt,maxStep}));assert(Math.hypot(cat.position.x+2,cat.position.z-2.8)<.10,'Support smoothing does not stop a normal walk');
}
console.log('Passed: 12 rendered rug crossings across growth/cats/frame rates, gradual body height and completed walking routes.');
// Raised grooming/play paws are not weight-bearing floor probes.
for(const level of [1,25,50])for(const kind of ['groom','happySway','stretch','loaf','lie','yawn','roll']){
 const f=fixture('sofa',[level,level]),cat=f.actors.get('first'),rug=new T.Mesh(new T.BoxGeometry(6,.08,2),new T.MeshBasicMaterial());rug.position.set(-1,.085,0);f.context.groundSurfaces=[rug];cat.position.set(-2,0,1+.65*cat.scale.x);cat.rotation.y=Math.PI;cat.userData.logicalPosition.copy(cat.position);f.data[0].roomLocation.yaw=Math.PI;f.data[0].roomIdle={kind,elapsed:0,duration:14};let previous=null,maxAcceleration=0,lastDelta=null;
 for(let j=0;j<300;j++){f.data[0].roomIdle.elapsed=Math.min(14,j*.05);f.step(1000+j*.05,.05);if(previous!==null&&j>12){const delta=cat.position.y-previous;if(lastDelta!==null)maxAcceleration=Math.max(maxAcceleration,Math.abs(delta-lastDelta));lastDelta=delta;}previous=cat.position.y;}
 assert(maxAcceleration<.025,JSON.stringify({action:'quiet-edge/'+kind,level,maxAcceleration}));
}
// A collision during a shared landing must move the landing trajectory too.
{
 const f=fixture('sofa',[50,50]);for(const[id,cat]of f.actors){cat.position.set(0,0,2);cat.userData.logicalPosition.copy(cat.position);cat.userData.descent={phase:'land',elapsed:0,launch:[0,.4,2],target:[0,0,2],duration:.75,options:{}};f.data[id==='first'?0:1].roomMotion={kind:'home',token:'shared-land-'+id,position:[id==='first'?-2:2,0,2]};}
 for(let j=0;j<10;j++)f.step(1000+j*.025,.025);const cats=[...f.actors.values()];assert(cats[0].userData.logicalPosition.distanceTo(cats[1].userData.logicalPosition)>.38,'Two touching cats separate continuously instead of being pulled back to the same landing point');
}
console.log('Passed: all seven quiet actions at rug edges across three growth stages and collision recovery during a shared landing.');

// Passing a cushion on the floor must not use its raised top as a ground plane.
for(const level of [1,50]){const f=fixture('sofa',[level,50]),cat=f.actors.get('first'),cushion=objectModel('star');cushion.scale.setScalar(1.26);cushion.position.set(-1.6,.07,3.35);f.context.cushionModel=cushion;cat.position.set(-1.6,0,2.20);cat.userData.logicalPosition.copy(cat.position);f.data[0].roomMotion={kind:'home',token:'beside-cushion',position:[-1.6,0,0]};for(let j=0;j<130;j++){f.step(1000+j*.04);assert(cat.position.y<.08,'Walking away from a cushion cannot snap the body up onto its top');}}
console.log('Passed: walking past raised cushions stays on the floor; furniture ascent remains explicit.');

// Intentional pounce height must not become next frame's ground correction.
for(const dt of [.025,.06]){const f=fixture('sofa',[50,50]),cat=f.actors.get('first');cat.position.set(0,0,2);cat.userData.logicalPosition.copy(cat.position);f.context.roomPlayGraphics.plan=(_cat,_dt,t)=>({position:[0,0,2],yaw:0,pose:'bug-watch',bug:true,target:[0,.132,2.7],swat:.5,hop:Math.max(0,Math.sin(t*6))*.1});f.context.roomPlayGraphics.pose=(c,frame,t)=>f.context.applyBugHuntPose(c,frame.target,frame.swat,t);const heights=[];for(let j=0;j<300;j++){f.step(1000+j*dt,dt);if(j>30)heights.push(cat.position.y-(cat.userData.roomHopHeight||0));}assert(Math.max(...heights)-Math.min(...heights)<.015,'A repeating pounce keeps one ground plane instead of feeding its hop back into the next frame');}
// A normal wheel approach and exit are continuous too, not only a pre-placed run.
for(const level of [1,50])for(const dt of [.025,.06]){const f=fixture('catwheel',[level,50]),cat=f.actors.get('first');f.data[0].roomMotion={kind:'furniture',token:'enter-wheel'};let lastHead=null,stable=0,leaving=false,descended=false,finished=false;for(let j=0;j<Math.ceil(32/dt);j++){f.step(1000+j*dt,dt);const head=cat.userData.cat.head.getWorldPosition(new T.Vector3());if(lastHead)assert(head.distanceTo(lastHead)<dt*5+.04,JSON.stringify({action:'wheel-entry-exit',level,dt,step:head.distanceTo(lastHead)}));lastHead=head;if(!leaving&&cat.userData.pose==='wheel'&&!cat.userData.walking&&++stable>20){leaving=true;f.data[0].roomMotion={kind:'home',token:'leave-wheel',position:[-2,0,2.8]};}if(cat.userData.descent)descended=true;if(leaving&&Math.hypot(cat.position.x+2,cat.position.z-2.8)<.08){finished=true;break;}}assert(leaving&&descended&&finished,'The cat steps into its wheel and jumps down before walking to its next destination');}
console.log('Passed: two repeating pounce clocks without vertical feedback and four normal wheel entry/exit sequences with bounded face motion.');
