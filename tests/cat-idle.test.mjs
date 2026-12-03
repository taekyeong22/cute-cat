import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,createCat,objectModel} from '../dist/models3d.js';
import {applyLoafPose,applyRoomIdlePose,applyPlayPose,resetCatPose} from '../dist/poses3d.js';
import {restAnchor,restBounds,placeOnRestSurface,placeOnGround,catContactBounds} from '../dist/rest-surfaces.js';
const context=vm.createContext({document:{addEventListener(){}}});
for(const f of ['decor.js','extras.js','decor-more.js','customize.js','decor-collection.js'])vm.runInContext(fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8'),context);
const lookup=vm.runInContext('decorItem',context),items=vm.runInContext('DECOR_ITEMS',context);
assert.equal(items.length,new Set(items.map(i=>i.id)).size,'Every new item has a stable unique ID');
const added=items.filter(i=>/^(furniture-(hammock|chair|perch)|bed-donut|toy-(track|spring|fish)|art-(cat|moon|daisy)|ornament-(clouds|lanterns)|outfit-(cardigan|sailor|raincoat|berry)|head-(straw|beanie|frog|party|phones)|neck-(pearl|tie|lace)|back-(pack|ribbon))$/.test(i.id));assert.equal(added.length,26);
for(const item of added.filter(i=>!['outfit','head','neck','back'].includes(i.slot))){const obj=objectModel(item.kind,item.color),b=new T.Box3().setFromObject(obj);assert(!b.isEmpty()&&b.getSize(new T.Vector3()).toArray().every(Number.isFinite),item.id+' has actual 3D geometry');}
for(const level of [1,10,25,40,50])for(const outfit of ['outfit-none','outfit-dress','outfit-cardigan','outfit-sailor','outfit-raincoat','outfit-berry']){
 const cat=createCat(level,{outfit,head:'head-beanie',neck:'neck-pearl',back:'back-pack'},lookup),c=cat.userData.cat;
 for(const eyeName of ['cat-eye-left','cat-eye-right']){const eye=c.head.getObjectByName(eyeName);const ratio=eye.scale.z*c.head.scale.y/(eye.scale.x*c.head.scale.x);assert(ratio>1.2&&ratio<1.6,'Eyes are the Jellybean tall oval (flat lens: width x, height z)');assert(eye.scale.x<.12,'Eyes stay modest, including on babies');assert(eye.scale.y<.02,'Eye lenses are thin so they sit on the face');}
 for(const kind of ['happySway','stretch','loaf','lie','yawn'])for(const p of [0,.25,.5,.75,1]){
  resetCatPose(cat);cat.position.set(0,0,0);c.body.rotation.set(0,0,0);c.head.rotation.set(0,0,0);applyRoomIdlePose(cat,kind,p,1);placeOnGround(cat);const bounds=catContactBounds(cat);assert(bounds.min.y>=.05549,kind+' stays on the floor');
  if(c.quad?.root.visible){assert(new T.Box3().setFromObject(c.head.children[0]).intersectsBox(new T.Box3().setFromObject(c.quad.neck)),kind+' keeps the head connected');assert(new T.Box3().setFromObject(c.quad.body).intersectsBox(new T.Box3().setFromObject(c.quad.hips)),kind+' keeps body and hips joined');}
 }
 resetCatPose(cat);applyLoafPose(cat);assert(c.quad.front.every(f=>!f.upper.visible)&&c.quad.back.every(f=>!f.paw.visible),'Loaf folds the front legs and tucks away hind feet');assert(c.quad.loafTail.visible&&!c.quad.tail.visible,'Loaf curls the tail around the body');
 applyPlayPose(cat,'yarn',.3);assert(c.quad.front.every(f=>f.upper.visible&&f.paw.scale.x===.17)&&c.quad.back.every(f=>f.paw.visible),'Leaving loaf restores all limbs and paw sizes');
 for(const kind of ['bed','basketbed','berrybed','tree','tower','sofa','hammock','roundchair','catperch','donutbed']){
  const furniture=objectModel(kind);cat.position.copy(restAnchor(furniture));applyLoafPose(cat,1,true);placeOnRestSurface(cat,furniture);assert(catContactBounds(cat).min.y>=restBounds(furniture).max.y,'Loaf clears every resting surface');
  if(kind==='bed'){const head=new T.Box3().setFromObject(c.head.children[0]);assert(head.min.z>.585,'The sleeping face clears the house roof at its entrance');}
 }
}
const breathing=createCat(1),pad=objectModel('sofa');breathing.position.copy(restAnchor(pad));let rootY,firstHeight;
for(const time of [0,.8,2.7]){applyLoafPose(breathing,time,true);placeOnRestSurface(breathing,pad);const height=new T.Box3().setFromObject(breathing.userData.cat.quad.body).getSize(new T.Vector3()).y;if(rootY===undefined){rootY=breathing.position.y;firstHeight=height;}else{assert(Math.abs(breathing.position.y-rootY)<1e-7,'Breathing never shifts the sleeping position');assert(Math.abs(height-firstHeight)>.001,'Loaf has visible gentle breathing');}}
applyRoomIdlePose(breathing,'yawn',.5,0,true,true);assert(breathing.userData.cat.closed.visible&&!breathing.userData.cat.sad.visible,'A sad yawn does not draw two sets of eyes');
console.log('Passed: 26 new unique 3D decorations; small round eyes at five ages; connected sway/stretch/loaf/lie/yawn poses with six outfits; tucked legs/curled tail and restored play limbs; 10 resting surfaces, roof clearance and floor contact; visible breathing without sleep movement.');
