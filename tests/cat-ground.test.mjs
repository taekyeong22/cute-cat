import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,createCat,cyl,objectModel,group,catGrowthProfile} from '../dist/models3d.js';
import {applyPlayPose,applySleepPose,applyRoomRunPose,resetCatPose} from '../dist/poses3d.js';
import {placeOnGround,placeOnRestSurface,restBounds,catContactBounds} from '../dist/rest-surfaces.js';

const context=vm.createContext({document:{addEventListener(){}}});
for(const file of ['decor.js','extras.js','decor-more.js','customize.js','decor-collection.js'])new vm.Script(fs.readFileSync(new URL('../dist/'+file,import.meta.url),'utf8')).runInContext(context);
const items=vm.runInContext('DECOR_ITEMS',context),lookup=id=>items.find(i=>i.id===id);
const rug=group(),edge=cyl(rug,'#b4bf95',0,.08,.8,1.74,1.74,.055,24),top=cyl(rug,'#c7cfad',0,.113,.8,1.62,1.62,.025,24);edge.scale.z=top.scale.z=.76;
for(const level of [1,10,25,40,50])for(const outfit of ['outfit-none','outfit-dress','outfit-stripe']){
 const cat=createCat(level,{outfit},lookup),c=cat.userData.cat;
 for(const [x,z,height] of [[0,.9,.1255],[3,2,.0495]])for(const pose of ['sit','play','run']){
  resetCatPose(cat);cat.position.set(x,0,z);cat.rotation.y=.37;
  if(pose==='play')applyPlayPose(cat,'yarn',.7);if(pose==='run')applyRoomRunPose(cat,.4);
  placeOnGround(cat,[edge,top]);const contact=catContactBounds(cat);
  assert(contact.min.y>=height+.00599,`${level}/${outfit}/${pose}: feet and body clear the actual floor or rug`);
  assert(contact.min.y<height+.007,`${level}/${outfit}/${pose}: stays on its surface`);
  const y=cat.position.y;placeOnGround(cat,[edge,top]);assert(Math.abs(cat.position.y-y)<1e-7,'Repeated grounding never accumulates height');
 }
 cat.position.set(0,2,.9);placeOnGround(cat,[edge,top]);assert.equal(cat.position.y,2,'An airborne jump is not pulled down to the rug');
 const pillow=objectModel('square','#d4b2a0');pillow.position.set(-1.3,.07,1.3);pillow.scale.setScalar(1.12);
 resetCatPose(cat);cat.position.set(-1.3,0,1.3);placeOnGround(cat,[edge,top,pillow.getObjectByName('cat-rest-surface')]);
 for(const foot of c.feet){const center=foot.getWorldPosition(new T.Vector3()),hit=new T.Raycaster(new T.Vector3(center.x,2,center.z),new T.Vector3(0,-1,0)).intersectObject(pillow,true)[0];if(hit)assert(new T.Box3().setFromObject(foot).min.y>=hit.point.y,'Walking feet clear the curved cushion surface beneath them');}
 applySleepPose(cat);placeOnRestSurface(cat,pillow);assert(catContactBounds(cat).min.y>=restBounds(pillow).max.y,'Sleeping body clears the cushion');
}
// In the low PC view, both dress toes must be visible ahead of the skirt.
for(const level of [1,10,25,40,50]){
 const cat=createCat(level,{outfit:'outfit-dress'},lookup),c=cat.userData.cat;cat.scale.setScalar(1);cat.updateMatrixWorld(true);
 const meshes=[];cat.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});
 for(const foot of c.feet){
  const target=c.torso.localToWorld(new T.Vector3(foot.position.x,.18,.60)),direction=new T.Vector3(0,-Math.sin(.28),-Math.cos(.28));
  const ray=new T.Raycaster(target.clone().addScaledVector(direction,-4),direction),hit=ray.intersectObjects(meshes,false)[0];
  assert(hit?.object===foot,`Lv.${level}: a dress does not hide the toe at PC camera height (hit ${hit?.object?.name||hit?.object?.geometry?.type})`);
 }
}
const baby=catGrowthProfile(1),teen=catGrowthProfile(25),adult=catGrowthProfile(50);
assert(baby.headX/baby.torsoY>adult.headX/adult.torsoY*1.45,'Baby has a large round head and short torso independent of scene scale');
assert(baby.eye>adult.eye*1.15,'Baby keeps slightly larger round eyes');
assert(teen.ear>baby.ear*2,'The adolescent has prominent ears');
assert(teen.torsoY/teen.torsoX>adult.torsoY/adult.torsoX*1.4,'Adolescence is leaner and adulthood fills out');
console.log('Passed: five ages and three outfits; floor/rug/cushion clearance in seated/play/run/sleep poses; stable contact and airborne motion; dress toe visibility at the low PC angle; distinct head/eye/ear/body anatomy.');
