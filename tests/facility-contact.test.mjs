import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,createCat,objectModel} from '../dist/models3d.js';
import {applyLoafPose,applyGroomPose,applyEatPose,applyDrinkPose,drinkingAnchor,eatingAnchor,resetCatPose} from '../dist/poses3d.js';
import {restSurface,restAnchor,restBounds,placeOnRestSurface,placeOnGround,fitRestingCat,catContactBounds} from '../dist/rest-surfaces.js';
import {catCoreBounds} from '../dist/room-contact.js';

const familySource=fs.readFileSync(new URL('../dist/family.js',import.meta.url),'utf8'),ctx=vm.createContext({familyCount:()=>2,activeCatId:()=> 'first'});
vm.runInContext(familySource.slice(familySource.indexOf('function familyBowlPoint('),familySource.indexOf('function frontLoafYaw(')),ctx);
const bounds=obj=>new T.Box3().setFromObject(obj,true);
for(const age of [1,25,50])for(const id of ['first','second'])for(const kind of ['kibble','wet','fish','water']){
 const cat=createCat(age),water=kind==='water',bowl=objectModel(water?'waterbowl':'bowl'),center=water?[.25,0,2.72]:ctx.familyBowlPoint(id),point=water?ctx.familyWaterPoint(id):ctx.familyMealPoint(id),yaw=water?ctx.familyWaterYaw(id):ctx.familyMealYaw(id),pitch=ctx.familyWaterPitch(id);bowl.position.set(center[0],.03,center[2]);const rim=bounds(bowl);
 for(const waterHeight of water?[.235,.19,.13]:[.38])for(let i=0;i<45;i++){
  resetCatPose(cat);cat.position.fromArray(water?drinkingAnchor(cat,point,yaw,pitch):eatingAnchor(cat,point,yaw));cat.rotation.y=yaw;
  const pose=()=>water?applyDrinkPose(cat,i*.14,waterHeight,pitch):applyEatPose(cat,kind,i*.14);pose();placeOnGround(cat);pose();cat.updateMatrixWorld(true);
  const c=cat.userData.cat;for(const part of [c.quad.body,c.quad.hips,...c.quad.front.map(f=>f.paw)])assert(!bounds(part).intersectsBox(rim),`${age}/${id}/${kind}: body and paws remain outside the real bowl`);
  const face=c.head.children[0],vertices=face.geometry.attributes.position;
  for(let n=0;n<vertices.count;n++){const v=new T.Vector3().fromBufferAttribute(vertices,n).applyMatrix4(face.matrixWorld);const r=Math.hypot(v.x-center[0],v.z-center[2]),y=v.y-.03;if(water)assert(Math.hypot(r-.31,y-.22)>.055&&!(y<.21&&r<.37),`${age}/${id}/${kind}: the face clears the actual rim tube and bowl wall`);else if(v.y<rim.max.y+.001)assert(r>.36,`${age}/${id}/${kind}: the face clears the food bowl`);}
 }
}
for(const kind of ['bed','sofa','roundchair','bookcase','tree','tower','square'])for(const age of [1,25,50]){
 const model=objectModel(kind),cat=createCat(age);model.scale.setScalar(1.12);const pad=restSurface(model),surface=restBounds(model),anchor=restAnchor(model);cat.position.copy(anchor);applyLoafPose(cat);placeOnRestSurface(cat,model);fitRestingCat(cat,model);const fitted=cat.position.clone();
 for(let i=0;i<=40;i++){
  resetCatPose(cat);cat.position.copy(fitted);applyGroomPose(cat,i/40,i*.2);placeOnRestSurface(cat,model);assert(catContactBounds(cat).min.y>=surface.max.y-.0001,`${kind}: grooming retains the actual support`);
  model.traverseVisible(mesh=>{if(!mesh.isMesh||mesh.name==='soft-contact-shadow')return;for(let p=mesh;p;p=p.parent)if(p===pad)return;const solid=bounds(mesh);if(solid.max.y<=surface.max.y+.09)return;for(const core of catCoreBounds(cat)){const x=Math.min(solid.max.x,core.max.x)-Math.max(solid.min.x,core.min.x),y=Math.min(solid.max.y,core.max.y)-Math.max(solid.min.y,core.min.y),z=Math.min(solid.max.z,core.max.z)-Math.max(solid.min.z,core.min.z);assert(Math.max(0,x)*Math.max(0,y)*Math.max(0,z)<.00003,`${kind}/${age}: grooming clears raised backs, roofs and rims`);}});
 }
 const weight=cat.userData.cat.quad.body.getWorldPosition(new T.Vector3());assert(weight.x>=surface.min.x-.1&&weight.x<=surface.max.x+.1&&weight.z>=surface.min.z-.1&&weight.z<=surface.max.z+.1,'The body remains centered over the usable seat rather than moving off its furniture');
}
console.log('Passed: both cats and three growth stages, food and three water levels, bowl body/paw/face clearance, seven real seats with roof/back/rim clearance through grooming, centered support.');
