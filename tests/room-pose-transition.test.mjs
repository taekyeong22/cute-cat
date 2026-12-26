import assert from 'node:assert/strict';
import fs from 'node:fs';
import {T,createCat} from '../dist/models3d.js';
import {resetCatPose,applyRoomIdlePose,captureRoomPose,blendRoomPose,settlesDown,settleRoomPose,applyRoomAwakePose} from '../dist/poses3d.js';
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
// v131: sitting <-> lying. The head must sink with a body under it, not glide down alone on a stretched neck.
for(const level of [1,10,25,50])for(const low of ['loaf','lie','groom'])for(const down of [true,false]){
 const cat=createCat(level),c=cat.userData.cat,scale=cat.scale.clone(),name=`${level}: ${down?'sit -> '+low:low+' -> sit'}`;
 const pose=kind=>{resetCatPose(cat);c.eyes.visible=true;c.closed.visible=false;c.body.rotation.set(0,0,0);cat.position.set(0,0,0);if(kind==='sit')applyRoomAwakePose(cat,1);else applyRoomIdlePose(cat,kind,.02,1);};
 const [from,to]=down?['sit',low]:[low,'sit'];pose('lie');pose(from);const start=captureRoomPose(cat);pose(to);assert(settlesDown(cat,start),name+' uses the settling motion');
 let last=null,swaps=0,body=down?false:true,blinked=false;
 for(let i=0;i<=30;i++){
  pose(to);settleRoomPose(cat,start,i/30);placeOnGround(cat);cat.updateMatrixWorld(true);
  const lying=c.quad.root.visible;if(lying!==body){swaps++;body=lying;}blinked||=c.closed.visible;
  assert.equal(c.torso.visible,!lying,name+' never shows two bodies');assert(cat.scale.equals(scale));
  assert(new T.Box3().setFromObject(c.head.children[0]).intersectsBox(new T.Box3().setFromObject(lying?c.quad.neck:c.torso)),name+' keeps the head on the body');
  if(lying)assert(c.quad.neck.scale.y<.42,name+' does not stretch the neck');
  assert(catContactBounds(cat).min.y>=.05549,name+' stays above the floor');
  const head=c.head.getWorldPosition(new T.Vector3());if(last)assert(head.distanceTo(last)<.075*scale.y,name+' moves the head without a jump');last=head;
 }
 assert.equal(swaps,1,name+' changes body once');if(low!=='groom')assert(blinked,name+' blinks on the way');
 // The last frame is exactly the target pose, so nothing snaps when the motion ends.
 const end=captureRoomPose(cat);pose(to);const target=captureRoomPose(cat);assert.deepEqual(end.parts.map(p=>[p.position.toArray(),p.scale.toArray()]),target.parts.map(p=>[p.position.toArray(),p.scale.toArray()]));
}
{
 const cat=createCat(50),c=cat.userData.cat;applyRoomIdlePose(cat,'lie',0,1);const lie=captureRoomPose(cat);resetCatPose(cat);applyRoomIdlePose(cat,'loaf',0,1);assert(!settlesDown(cat,lie),'Lying to loafing keeps the short blend');
 const scene=fs.readFileSync(new URL('../dist/scene3d.js',import.meta.url),'utf8');assert.match(scene,/settle:!walking&&!playFrame&&!feedingPose&&settlesDown/,'Walking, playing and eating keep their own motion');
}
console.log('Passed: blended quiet-action handoffs across kitten/adolescent/adult sizes, connected head/neck, unchanged scale and floor contact.');
