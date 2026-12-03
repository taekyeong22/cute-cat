import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,createCat,objectModel} from '../dist/models3d.js';
import {applyRoomIdlePose,applyBugHuntPose,resetCatPose} from '../dist/poses3d.js';
import {createRoomBug} from '../dist/room-antics3d.js';
import {placeOnGround,placeOnRestSurface,restAnchor,restBounds,catContactBounds} from '../dist/rest-surfaces.js';
const context=vm.createContext({document:{addEventListener(){}}});
for(const f of ['decor.js','extras.js','decor-more.js','customize.js','decor-collection.js'])vm.runInContext(fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8'),context);
const lookup=vm.runInContext('decorItem',context);
for(const level of [1,10,25,40,50])for(const outfit of ['outfit-none','outfit-cardigan','outfit-dress']){
 const cat=createCat(level,{outfit,fur:'fur-calico'},lookup),c=cat.userData.cat,positions={lick:[],wipe:[]},sides=new Set();let tongue=false;
 for(const p of [.06,.10,.16,.22,.28,.34,.43,.56,.62,.73,.83,.91]){
  resetCatPose(cat);cat.position.set(0,0,0);applyRoomIdlePose(cat,'groom',p,p*8);placeOnGround(cat);const q=c.quad,phase=c.grooming.phase;sides.add(c.grooming.side);positions[phase].push(c.grooming.paw.position.clone());tongue ||=c.tongue.visible;
  assert(new T.Box3().setFromObject(c.head.children[0]).intersectsBox(new T.Box3().setFromObject(q.neck)),'Grooming keeps the head joined to the neck');assert(new T.Box3().setFromObject(q.body).intersectsBox(new T.Box3().setFromObject(q.hips)),'Grooming keeps hips joined');assert(catContactBounds(cat).min.y>=.05549,'Grooming clears the floor');
  if(phase==='wipe'){assert(q.groomForearm.visible,'The wiping forearm remains visible in front of the cheek');assert(new T.Box3().setFromObject(q.groomForearm).intersectsBox(new T.Box3().setFromObject(c.grooming.paw)),'Wiping keeps the paw attached to its forearm');}
 }
 assert(tongue,'Licking visibly uses the tongue');assert.equal(sides.size,2,'Both front paws take turns');assert(positions.wipe.some(p=>p.distanceTo(positions.lick[0])>.08),'Wiping the face differs from licking the paw');
 for(const kind of ['bed','sofa','tree','tower']){const support=objectModel(kind);cat.position.copy(restAnchor(support));applyRoomIdlePose(cat,'groom',.12,1);placeOnRestSurface(cat,support);const location=cat.position.clone();applyRoomIdlePose(cat,'groom',.34,2.7);placeOnRestSurface(cat,support);assert(cat.position.distanceTo(location)<1e-7,'Grooming preserves the resting spot');assert(catContactBounds(cat).min.y>=restBounds(support).max.y,'The folded body clears the cushion');}
 resetCatPose(cat);assert(!c.tongue.visible);assert.equal(c.tongue.position.x,0,'Leaving grooming restores the mouth for other actions');assert(!c.grooming);
 for(const p of [0,.2,.5,.8,1]){cat.position.set(0,0,0);applyBugHuntPose(cat,[.05,.132,.61*cat.scale.x],p,1);placeOnGround(cat);assert(catContactBounds(cat).min.y>=.05549,'Bug swats never push a paw through the floor');assert(new T.Box3().setFromObject(c.head.children[0]).intersectsBox(new T.Box3().setFromObject(c.quad.neck)),'Watching and swatting retains a connected head');}
}
const bug=createRoomBug();assert.equal(bug.userData.legs.length,6);assert(!bug.visible,'The insect is absent outside its occasional event');const b=new T.Box3().setFromObject(bug);assert(!b.isEmpty()&&b.getSize(new T.Vector3()).x<.5,'The bug is a small actual 3D model');
console.log('Passed: five ages and three outfits; alternating paw licking, visible tongue and face wiping; connected body and floor contact; unchanged rest position on bed/sofa/towers; clean pose reset; physical bug swats and a small six-legged 3D insect.');
