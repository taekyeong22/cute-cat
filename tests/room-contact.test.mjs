import assert from 'node:assert/strict';
import {T,createCat} from '../dist/models3d.js';
import {applyRoomRunPose,applyLoafPose,applyLiePose} from '../dist/poses3d.js';
import {catCoreBounds,separateRoomCats,roomCatObstacle} from '../dist/room-contact.js';
const overlaps=(a,b)=>catCoreBounds(a).some(x=>catCoreBounds(b).some(y=>x.intersectsBox(y)));
for(const levels of [[1,50],[50,1],[50,50]])for(const pose of [applyLoafPose,applyRoomRunPose,applyLiePose]){
 const a=createCat(levels[0]),b=createCat(levels[1]);pose(a,.3);pose(b,.3);const sizes=[a.scale.clone(),b.scale.clone()];
 for(let i=0;i<100&&overlaps(a,b);i++){const old=[a.position.clone(),b.position.clone()];separateRoomCats(a,b,{dt:.04});assert(a.position.distanceTo(old[0])<=.04401&&b.position.distanceTo(old[1])<=.04401,'Overlap correction is gradual');}
 assert(!overlaps(a,b),'The head and body are both clear after correction');assert(a.scale.equals(sizes[0])&&b.scale.equals(sizes[1]),'Collision never shrinks either cat');
}
const a=createCat(50),b=createCat(50);applyLoafPose(a);applyLoafPose(b);const sleeping=a.position.clone();for(let i=0;i<100;i++)separateRoomCats(a,b,{dt:.04,fixedA:true});assert(a.position.equals(sleeping),'An awake visitor gives way to a sleeping cat');assert(!overlaps(a,b));
b.position.copy(a.position);b.position.y=3;const before=b.position.clone();assert(!separateRoomCats(a,b));assert(b.position.equals(before),'Cats on different levels are not pushed apart');
console.log('Passed: head/body separation across ages and poses, gradual correction, preserved size, sleeping priority and distinct furniture levels.');

const walker=createCat(50),clearance=roomCatObstacle(walker);for(let i=0;i<80;i++){applyRoomRunPose(walker,i*.04);walker.userData.cat.head.rotation.y=Math.sin(i)*.1;assert.deepEqual(roomCatObstacle(walker),clearance,'Navigation bounds stay stable while the face and paws animate');}
