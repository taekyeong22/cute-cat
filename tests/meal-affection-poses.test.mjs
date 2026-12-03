import assert from 'node:assert/strict';
import {T,createCat,objectModel} from '../dist/models3d.js';
import {eatingAnchor,afterMealGroomAnchor,applyEatPose,applyGroomPose,applyMealRetreatPose,resetCatPose} from '../dist/poses3d.js';
import {placeOnGround} from '../dist/rest-surfaces.js';
import {createKissLips,applyKissExpression} from '../dist/affection3d.js';

const bounds=obj=>new T.Box3().setFromObject(obj,true);
for(const level of [1,10,25,50])for(const yaw of [0,Math.PI/2]){
 const cat=createCat(level),bowl=objectModel('bowl'),rim=bounds(bowl),openingRadius=bounds(bowl.children[1]).getSize(new T.Vector3()).x/2,direction=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
 for(const food of ['kibble','wet','fish'])for(let i=0;i<48;i++){
  resetCatPose(cat);cat.position.fromArray(eatingAnchor(cat,[0,0,0],yaw));cat.rotation.y=yaw;applyEatPose(cat,food,i/6);placeOnGround(cat);applyEatPose(cat,food,i/6);cat.updateMatrixWorld(true);
  const c=cat.userData.cat,q=c.quad;
  for(const part of [q.body,q.hips,...q.front.map(f=>f.paw)])assert(!bounds(part).intersectsBox(rim),`${level}/${food}: torso and tucked paws stay outside the bowl`);
  // Test actual face vertices below the rim, rather than the empty corners of
  // a rotated ellipsoid's bounding box. None may penetrate the bowl shell.
  const face=c.head.children[0],vertices=face.geometry.attributes.position;
  for(let n=0;n<vertices.count;n++){const v=new T.Vector3().fromBufferAttribute(vertices,n).applyMatrix4(face.matrixWorld);if(v.y<=rim.max.y)assert(Math.hypot(v.x,v.z)>.36,`${level}: lowered face clears the rim`);}
  assert(bounds(q.neck).intersectsBox(bounds(face)),'The lowered head remains attached to its neck');
  const mouth=c.head.localToWorld(new T.Vector3(0,-.30,.60));assert(mouth.y>.36&&mouth.y<.46,'The mouth stays above the food instead of entering the bowl');assert(Math.abs(mouth.dot(direction))<openingRadius-.008,'The mouth reaches inside the actual bowl opening at every growth size');
 }
 const from=new T.Vector3(...eatingAnchor(cat,[0,0,0],yaw)),to=new T.Vector3(...afterMealGroomAnchor(cat,[0,0,0],yaw));
 for(let i=0;i<=20;i++){
  resetCatPose(cat);cat.position.copy(from).lerp(to,i/20);cat.rotation.y=yaw;applyMealRetreatPose(cat,i/5);placeOnGround(cat);
  for(const part of [cat.userData.cat.quad.body,...cat.userData.cat.quad.front.map(f=>f.paw)])assert(!bounds(part).intersectsBox(rim),'The retreat keeps body and feet behind the bowl');
 }
 for(let i=0;i<=100;i++){
  resetCatPose(cat);cat.position.copy(to);cat.rotation.y=yaw;applyGroomPose(cat,i/100,i/8);placeOnGround(cat);
  const c=cat.userData.cat;for(const part of [c.head,...c.quad.front.map(f=>f.paw)])assert(!bounds(part).intersectsBox(rim),`${level}: grooming paws and face clear the bowl through the whole motion`);
 }
 const c=cat.userData.cat,face=c.head.children[0],geometry=face.geometry,coat=c.coat;
 for(const reduced of [false,true]){applyKissExpression(cat,true,2,reduced);assert(c.kissExpression.visible&&!c.eyes.visible&&!c.closed.visible&&!c.sad.visible&&!c.smile.visible,'A kiss uses the squint rather than the happy or sad eyes');assert.equal(c.head.children[0].geometry,geometry);assert.equal(c.coat,coat);applyKissExpression(cat,false);assert(!c.kissExpression.visible,'The temporary expression disappears after contact');}
}
const lips=createKissLips(),lipBounds=bounds(lips);assert(lipBounds.max.x-lipBounds.min.x>.45&&lipBounds.max.y-lipBounds.min.y>.20,'The kiss tool has a visible lip silhouette');
console.log('Passed: eating, backward retreat and full grooming motion clear real bowls at four growth stages, food reach and head/neck contact, temporary kiss expression, unchanged coat/face geometry, lip silhouette.');
