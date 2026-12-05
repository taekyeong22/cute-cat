import assert from 'node:assert/strict';
import {T,createCat} from '../dist/models3d.js';
import {familyGroomGap,familyGroomVeeGap,familyGroomLayout,FAMILY_GROOM_VIEW,createFamilyGraphics} from '../dist/family3d.js';
import {applyFamilyGroomPose,resetCatPose} from '../dist/poses3d.js';
import {placeOnGround,catContactBounds} from '../dist/rest-surfaces.js';
import {catCoreBounds,separateRoomCats} from '../dist/room-contact.js';
// v117: grooming cats turn toward the camera in a V and meet nose to nose; both faces stay visible.
const headVerts=m=>{m.updateMatrixWorld(true);const p=m.geometry.attributes.position,out=[];for(let i=0;i<p.count;i++)out.push(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld));return out;};
const headPenetration=(h,vs)=>{if(!h.geometry.boundingBox)h.geometry.computeBoundingBox();const inv=h.matrixWorld.clone().invert(),bb=h.geometry.boundingBox,c=bb.getCenter(new T.Vector3()),r=bb.getSize(new T.Vector3()).multiplyScalar(.5);let depth=0;for(const v of vs){const l=v.clone().applyMatrix4(inv),e=((l.x-c.x)/r.x)**2+((l.y-c.y)/r.y)**2+((l.z-c.z)/r.z)**2;if(e<1)depth=Math.max(depth,1-Math.sqrt(e));}return depth;};
for(const ages of [[1,50],[50,1],[25,50],[50,50],[1,1],[13,40]]){
 const actors=ages.map(age=>createCat(age)),layout=familyGroomLayout([0,0,.8],familyGroomVeeGap(actors));
 assert(familyGroomVeeGap(actors)>familyGroomGap(actors),'The V leaves room for turned cheeks');
 const view=new T.Vector3(Math.sin(FAMILY_GROOM_VIEW),0,Math.cos(FAMILY_GROOM_VIEW));
 for(const {yaw} of layout)assert(new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)).dot(view)>.5,`${ages}: each grooming face turns toward the camera`);
 assert(layout[0].position[0]<layout[1].position[0],'The left cat stays on the left');
 for(let tick=0;tick<60;tick++){
  actors.forEach((a,i)=>{resetCatPose(a);a.position.set(...layout[i].position);a.rotation.y=layout[i].yaw;applyFamilyGroomPose(a,tick*.15,i,tick*.15);placeOnGround(a);});
  separateRoomCats(...actors,{dt:.04});const heads=actors.map(a=>a.userData.cat.head.children[0]),verts=heads.map(headVerts);let near=9;for(const a of verts[0])for(const b of verts[1])near=Math.min(near,a.distanceTo(b));
  const merged=Math.max(headPenetration(heads[0],verts[1]),headPenetration(heads[1],verts[0]));
  assert(near<.12,`${ages}: grooming faces stay close (${near})`);assert(merged<.01,`${ages}: grooming faces do not merge (${merged})`);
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
 console.log('Passed: nose-to-nose V grooming facing the camera, close grooming contact across growth combinations, parallel side-lying in both directions, floor clearance and distinct bodies.');
}finally{for(const [k,d]of saved)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}
