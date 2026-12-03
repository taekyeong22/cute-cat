import assert from 'node:assert/strict';
import {T,objectModel,createCat} from '../dist/models3d.js';
import {applySleepPose} from '../dist/poses3d.js';
import {restSurface,restBounds,restAnchor,catContactBounds,placeOnRestSurface} from '../dist/rest-surfaces.js';
for(const kind of ['bed','basketbed','cloudbed','berrybed','sofa','tower','tree','tent','beanbag','ottoman','bench','square','star','fish','moon','hammock','roundchair','catperch','donutbed']){
 const furniture=objectModel(kind,'#b9b99a');furniture.position.set(2,.07,-.8);furniture.scale.setScalar(1.12);assert(restSurface(furniture),kind+' has a named padded surface');
 for(const level of [1,25,50]){
  const cat=createCat(level),c=cat.userData.cat,anchor=restAnchor(furniture);cat.position.copy(anchor);cat.rotation.y=.37;c.body.rotation.x=.10;c.feet.forEach((f,i)=>f.position.y=.12+Math.sin(i*Math.PI+.7)*.035);
  assert(placeOnRestSurface(cat,furniture));let contact=catContactBounds(cat),surface=restBounds(furniture);assert(Math.abs(contact.min.y-surface.max.y-.004)<1e-6,kind+' supports the actual '+level+' cat pose');
  cat.scale.y*=.60;applySleepPose(cat);placeOnRestSurface(cat,furniture);const before=cat.position.clone();c.skinParts[0].visible=false;placeOnRestSurface(cat,furniture);assert(cat.position.distanceTo(before)<1e-7,'Dressing a sleeping cat retains its resting position');
  contact=catContactBounds(cat);assert(contact.min.y>=surface.max.y,'Sleeping cat skin does not pass into the cushion');
 }
}
const tower=objectModel('tower');assert(restBounds(tower).max.y>2.2,'Use the upper tower pad, not its old fixed offset');
const bed=objectModel('bed');assert(restBounds(bed).max.y<.5,'A house roof is not its sleeping surface');
const beanbag=objectModel('beanbag');assert(restBounds(beanbag).max.y<.7,'A backrest is not the sitting cushion');// v110: the cushion now sits on top of the bag (top ~.60); the backrest top is ~.92
console.log('Passed: all 19 cushion/bed/tower surfaces; baby, adolescent and adult support; kneading and sleep clearance; stable sleeping position when dressing; roofs and backrests excluded.');
