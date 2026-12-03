import assert from 'node:assert/strict';
import {T,createCat} from '../dist/models3d.js';
import {resetCatPose,applyRoomIdlePose,captureRoomPose,blendRoomPose} from '../dist/poses3d.js';
import {placeOnGround,catContactBounds} from '../dist/rest-surfaces.js';
for(const level of [1,25,50])for(const from of ['loaf','groom','lie','yawn'])for(const to of ['loaf','groom','lie','yawn']){
 const cat=createCat(level),c=cat.userData.cat,scale=cat.scale.clone();applyRoomIdlePose(cat,from,.9,1,true);const previous=captureRoomPose(cat);
 for(const p of [.1,.3,.6,1]){
  resetCatPose(cat);c.head.rotation.set(0,0,0);c.body.rotation.set(0,0,0);cat.position.set(0,0,0);applyRoomIdlePose(cat,to,.02,2,true);blendRoomPose(cat,previous,p);placeOnGround(cat);
  assert(cat.scale.equals(scale),'A softened transition preserves growth scale');
  assert(new T.Box3().setFromObject(c.head.children[0]).intersectsBox(new T.Box3().setFromObject(c.quad.neck)),`${level}: ${from} -> ${to} keeps head and neck connected`);
  assert(catContactBounds(cat).min.y>=.05549,'Transition poses stay above the floor');
 }
}
console.log('Passed: blended quiet-action handoffs across kitten/adolescent/adult sizes, connected head/neck, unchanged scale and floor contact.');
