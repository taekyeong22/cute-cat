import assert from 'node:assert/strict';
import {T,createCat} from '../dist/models3d.js';
import {resetCatPose,applyLoafPose,applyGroomPose,applyPostMealGroomPose,applyKneadPose,applyRoomRunPose} from '../dist/poses3d.js';
import {restAnchor,restBounds,placeOnRestSurface,fitRestingCat} from '../dist/rest-surfaces.js';
import {catCoreBounds} from '../dist/room-contact.js';

for(const level of [1,25,50]){
 const cat=createCat(level),c=cat.userData.cat,head=c.head.position.clone();
 for(const top of [.31,.34])for(let i=0;i<80;i++){
  resetCatPose(cat);cat.position.set(0,.0555,0);applyPostMealGroomPose(cat,i/80,i/10,top);cat.updateMatrixWorld(true);
  assert.equal(c.head.position.z,.45,'Post-food/water grooming keeps its original forward head position');assert.equal(c.quad.spine.position.z,0);assert(new T.Box3().setFromObject(c.head.children[0]).intersectsBox(new T.Box3().setFromObject(c.quad.neck)),'Grooming retains a connected head and neck');
 }
 for(let i=0;i<80;i++){
  resetCatPose(cat);applyRoomRunPose(cat,i/10);applyKneadPose(cat,i/10);assert(!c.quad.root.visible&&c.torso.visible&&c.outfit.visible,'Kneading restores the original seated body after other actions');assert(c.head.position.distanceTo(head)<.0001,'A run/groom head offset cannot leak into kneading');assert(c.feet.every(f=>f.position.y>=.0849&&f.position.y<=.1551),'Kneading keeps its gentle alternating paw movement');
 }
 // The shelf books are separate objects, not children of the resting board.
 const scene=new T.Group(),board=new T.Mesh(new T.BoxGeometry(2.7,.16,1.2));board.position.set(.65,1.92,0);board.userData.isCatRestSurface=true;scene.add(board);
 const books=[.65,.84,1.03].map(x=>{const b=new T.Mesh(new T.BoxGeometry(.13,.55,.28));b.position.set(x,2.275,.36);scene.add(b);return b;});
 resetCatPose(cat);cat.position.copy(restAnchor(board));cat.rotation.set(0,0,0);applyLoafPose(cat);placeOnRestSurface(cat,board);fitRestingCat(cat,board,books);const anchor=cat.position.clone(),surface=restBounds(board);
 for(let i=0;i<80;i++){
  resetCatPose(cat);cat.position.copy(anchor);applyGroomPose(cat,i/80,i/10);placeOnRestSurface(cat,board);for(const book of books)for(const core of [...catCoreBounds(cat),...c.quad.front.map(f=>new T.Box3().setFromObject(f.paw,true)),...(c.quad.groomForearm.visible?[new T.Box3().setFromObject(c.quad.groomForearm,true)]:[])])assert(!core.intersectsBox(new T.Box3().setFromObject(book,true)),'The whole grooming motion clears separately placed shelf books');
 }
 const weight=c.quad.body.getWorldPosition(new T.Vector3());assert(weight.x>=surface.min.x-.1&&weight.x<=surface.max.x+.1&&weight.z>=surface.min.z-.1&&weight.z<=surface.max.z+.1,'Book avoidance keeps the cat on its shelf');
}
console.log('Passed: restored grooming head/body position and seated kneading after runs; three growth sizes; connected anatomy and book clearance throughout shelf grooming.');
