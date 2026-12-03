import assert from 'node:assert/strict';
import {T,createCat} from '../dist/models3d.js';
import {familyGroomGap,createFamilyGraphics} from '../dist/family3d.js';
import {applyFamilyGroomPose,resetCatPose} from '../dist/poses3d.js';
import {placeOnGround,catContactBounds} from '../dist/rest-surfaces.js';
import {catCoreBounds,separateRoomCats} from '../dist/room-contact.js';
for(const ages of [[1,50],[50,1],[25,50],[50,50]]){
 const actors=ages.map(age=>createCat(age)),gap=familyGroomGap(actors);
 for(let tick=0;tick<60;tick++){
  actors.forEach((a,i)=>{resetCatPose(a);a.position.set((i?1:-1)*gap/2,0,.8);a.rotation.y=i?-Math.PI/2:Math.PI/2;applyFamilyGroomPose(a,tick*.15,i,tick*.15);placeOnGround(a);});
  separateRoomCats(...actors,{dt:.04});const faces=actors.map(a=>new T.Box3().setFromObject(a.userData.cat.head.children[0],true)),space=faces[1].min.x-faces[0].max.x;
  assert(space>=-.001&&space<.10,`${ages}: grooming faces stay close without merging (${space})`);
 }
}
const names=['state','familyPair','familyCount','familyCat','roomSceneApi','familyCanJoinShared','otherFamilyCat'],saved=new Map(names.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
try{
 const ids=['first','second'],actors=new Map(ids.map((id,i)=>{const a=createCat(i?50:1);a.position.set(i?1:-1,0,1);return[id,a];}));Object.assign(globalThis,{state:{family:{cats:ids.map(id=>({id}))}},familyPair:null,familyCount:()=>2,familyCat:()=>({name:'cat'}),roomSceneApi:{sharedTarget:()=>null},familyCanJoinShared:()=>false,otherFamilyCat:()=>({id:'second'})});
 const graphics=createFamilyGraphics({scene:new T.Scene(),getActor:id=>actors.get(id),getPlayCenter:()=>[0,0,1]});
 for(const side of [-1,1]){
  const plan=graphics.prepare('sideLie');globalThis.familyPair={...plan,kind:'sideLie',lieSide:side,leadId:'first',approachReady:true,engagedAt:plan.approachDuration,elapsed:plan.approachDuration+2,start:[-1,0,1],otherStart:[1,0,1]};
  for(const id of ids){const a=actors.get(id),frame=graphics.plan(id,.04,2,'first');assert.equal(frame.pose,'family-sideLie');a.position.fromArray(frame.position);a.rotation.y=frame.yaw;resetCatPose(a);graphics.pose(a,frame,2);placeOnGround(a);assert(Math.abs(a.userData.cat.body.rotation.z-side*Math.PI*.43)<1e-6,'Both cats lie parallel on the same side');assert(catContactBounds(a).min.y>=.05549,'Side-lying bodies clear the floor');}
  const a=actors.get('first'),b=actors.get('second');for(let i=0;i<20;i++)separateRoomCats(a,b,{dt:.04});assert(catCoreBounds(a).every(x=>catCoreBounds(b).every(y=>!x.intersectsBox(y))),'The side-by-side pose keeps both cats distinct');
 }
 console.log('Passed: close grooming contact across growth combinations, parallel side-lying in both directions, floor clearance and distinct bodies.');
}finally{for(const [k,d]of saved)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}
