import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,createCat,catGrowthProfile,objectModel,tool,animateChuruStick,catSurfaceAnchor} from '../dist/models3d.js';
import {applyPatPose,applyPlayPose,applyScratchPose,resetCatPose,animateRoomToy} from '../dist/poses3d.js';
import {normalizeRoomView,DEFAULT_ROOM_VIEW} from '../dist/view3d.js';

const context=vm.createContext({document:{addEventListener(){}}});
for(const name of ['decor.js','extras.js','decor-more.js','customize.js','decor-collection.js'])new vm.Script(fs.readFileSync(new URL('../dist/'+name,import.meta.url),'utf8')).runInContext(context);
const items=vm.runInContext('DECOR_ITEMS',context),lookup=id=>items.find(i=>i.id===id);
const fur=items.filter(i=>i.slot==='fur'),outfits=items.filter(i=>i.slot==='outfit');
assert.equal(fur.length,8);assert.equal(outfits.length,12);assert.equal(new Set(items.map(i=>i.id)).size,items.length);
for(const coat of fur)for(const outfit of outfits)for(const level of [1,25,50]){
 const cat=createCat(level,{fur:coat.id,outfit:outfit.id},lookup),c=cat.userData.cat;
 assert.equal(c.coat.id,coat.furPalette.id);assert.equal(c.outfit.userData.kind,outfit.kind);
 assert.equal(c.head.parent,c.body);assert.equal(c.torso.parent,c.body);assert.equal(c.outfit.parent,c.body);
 const size=new T.Box3().setFromObject(cat).getSize(new T.Vector3());assert(size.toArray().every(n=>Number.isFinite(n)&&n>0));
}
for(const level of [1,13,25,40,50])for(const outfit of outfits.filter(i=>!['none','cape'].includes(i.kind))){
 const c=createCat(level,{outfit:outfit.id,fur:'fur-calico'},lookup).userData.cat;
 assert(!c.skinParts[0].visible&&!c.skinParts[2].visible,'Fur under a garment is not rendered through it');
 assert(c.frontLegs.every(l=>l.visible&&l.children.some(s=>s.name==='outfit-sleeve')),'Front legs stay joined to the paws, wearing sleeves');
 {const sh=new T.Box3().setFromObject(c.outfit.userData.shell).getSize(new T.Vector3()),body=new T.Box3().setFromObject(c.skinParts[0]).getSize(new T.Vector3());assert(sh.x<body.x*1.25&&sh.z<body.z*1.3,'Clothes hug the body instead of ballooning');}
}
// The chin meets the shoulders without burying the face in the torso.
for(const level of [1,10,25,40,50])for(const outfit of outfits){
 const cat=createCat(level,{outfit:outfit.id},lookup),c=cat.userData.cat;cat.scale.setScalar(1);cat.updateMatrixWorld(true);
 const face=new T.Box3().setFromObject(c.head.children[0]),torso=new T.Box3().setFromObject(c.skinParts[0]),overlap=torso.max.y-face.min.y;
 assert(overlap>0&&overlap<.3,'Only the lower chin overlaps the shoulder at every age (Jellybean: head rests on the shoulders)');{const m=new T.Box3();c.head.traverse(n=>{if(n.name==='cat-muzzle')m.union(new T.Box3().setFromObject(n));});const tc=torso.getCenter(new T.Vector3()),th=torso.getSize(new T.Vector3()).multiplyScalar(.5),z=(m.min.z+m.max.z)/2-tc.z,shoulder=tc.y+th.y*Math.sqrt(Math.max(0,1-(z/th.z)**2));assert(m.min.y>shoulder,'The muzzle and mouth stay above the torso surface in front, never buried');}
 assert(face.min.y-torso.min.y>torso.getSize(new T.Vector3()).y*.6,'The chest remains visible below the face');
 if(!['none','cape'].includes(outfit.kind))assert(new T.Box3().setFromObject(c.outfit.userData.shell).max.y>=face.min.y,'A worn shirt still joins the chin without a floating head');
}
// Clothes must be outside the chest at every growth stage, rather than buried in fur.
for(const level of [1,13,25,40,50])for(const outfit of outfits.filter(i=>!['none','cape'].includes(i.kind))){
 const cat=createCat(level,{outfit:outfit.id},lookup),c=cat.userData.cat;cat.scale.setScalar(1);cat.updateMatrixWorld(true);
 for(const [x,y] of [[0,.42],[0,.55],[.12,.62]]){
  const origin=c.torso.localToWorld(new T.Vector3(x,y,3)),ray=new T.Raycaster(origin,new T.Vector3(0,0,-1));
  const cloth=ray.intersectObject(c.outfit,true)[0],furHit=ray.intersectObject(c.torso,true)[0];
  assert(cloth&&furHit,`${outfit.kind} has chest coverage`);assert(cloth.point.z>furHit.point.z+.008,`${outfit.kind} is above the fur at level ${level}`);
  const anchor=catSurfaceAnchor(cat,'torso',x,y);assert(c.torso.localToWorld(anchor.position.clone()).z>cloth.point.z,'Grooming effects stay above worn clothes');
 }
}
for(const level of [1,25,50]){
 const cat=createCat(level,{outfit:'outfit-stripe',neck:'neck-bandana'},lookup),c=cat.userData.cat;cat.scale.setScalar(1);cat.updateMatrixWorld(true);
 let scarfSeen=false;for(let dy=-.2;dy<=.02;dy+=.02){const ray=new T.Raycaster(new T.Vector3(0,c.gearNeck.position.y+dy,3),new T.Vector3(0,0,-1)),scarf=ray.intersectObject(c.gearNeck,true)[0],shirt=ray.intersectObject(c.outfit,true)[0];if(scarf)scarfSeen=true;
  assert(!(scarf&&shirt)||scarf.point.z>shirt.point.z,'Neck accessories stay outside clothes');}
 assert(scarfSeen,'Neck accessory is in front of the chest');
 const head=new T.Box3().setFromObject(c.head),chest=new T.Box3().setFromObject(c.skinParts[0]);assert(c.gearNeck.position.y>chest.min.y+(chest.max.y-chest.min.y)*.7&&c.gearNeck.position.y<head.max.y,'Neck accessory sits at the neck, not around the belly');
}
for(const item of items.filter(i=>i.slot==='cushion'&&i.kind!=='none')){
 const pillow=objectModel(item.kind,item.color),bounds=new T.Box3().setFromObject(pillow);
 assert(bounds.max.y>.15,`${item.name} stays above the floor`);assert(bounds.min.y>-.06,`${item.name} is not buried under the floor`);
 let shown=0;pillow.traverseVisible(n=>{if(n.isMesh)shown++;});assert(shown>0,`${item.name} has visible geometry`);
}
// Rear-facing care keeps the head, rump and outfit on one skeleton at every age.
for(const level of [1,13,25,50]){
 const cat=createCat(level,{fur:'fur-cheese',outfit:'outfit-stripe'},lookup),c=cat.userData.cat;
 for(const pulse of [0,.5,1,0]){
  const rump=applyPatPose(cat,pulse,1);cat.updateMatrixWorld(true);
  assert.equal(c.quad.root.parent,c.body);assert.equal(c.head.parent,c.body);assert.equal(c.outfit.parent,c.body);assert.equal(c.quad.root.visible,true);assert.equal(c.torso.visible,false,'The seated body is replaced, not doubled');
  assert(cat.rotation.y>Math.PI/2);assert(new T.Box3().setFromObject(rump).getSize(new T.Vector3()).toArray().every(n=>Number.isFinite(n)&&n>0));
 }
 assert.equal(c.quad.root.children.filter(g=>g.name==='pat-rump').length,1,'Pose updates reuse one connected hip volume');
 const hips=c.rump.getWorldPosition(new T.Vector3()),neck=c.quad.neck.getWorldPosition(new T.Vector3());assert(hips.y>neck.y+.2*cat.scale.y,'The rump is raised above the shoulders');
 for(const f of [...c.quad.front,...c.quad.back])assert(Math.abs(new T.Box3().setFromObject(f.paw).min.y)<1e-6,'All four feet rest on the ground');
 resetCatPose(cat);assert(c.torso.visible&&c.outfit.visible&&!c.quad.root.visible);assert.equal(c.head.scale.x,c.restHeadScale.x);
 const first=applyPlayPose(cat,'yarn',.1);const second=applyPlayPose(cat,'yarn',.5);assert(first.left.distanceTo(second.left)>.025,'Playing moves the forepaws');resetCatPose(cat);
}
for(const level of [1,25,50])for(const kind of ['yarn','mouse','tunnel','scratcher']){
 const cat=createCat(level,{outfit:'outfit-stripe'},lookup),c=cat.userData.cat;cat.scale.setScalar(1);
 for(const time of [0,.17,.4,.8,1.3]){
  applyPlayPose(cat,kind,time);cat.updateMatrixWorld(true);
  assert(new T.Box3().setFromObject(c.head).intersectsBox(new T.Box3().setFromObject(c.quad.neck)),'The head remains joined to the neck throughout play');
  assert(new T.Box3().setFromObject(c.quad.body).intersectsBox(new T.Box3().setFromObject(c.quad.hips)),'The body stays connected to the hips');
  for(const leg of [...c.quad.front,...c.quad.back])assert(new T.Box3().setFromObject(leg.paw).min.y>=-1e-6,'Moving paws stay above the floor');
 }
 resetCatPose(cat);assert(!c.quad.root.visible&&c.torso.visible&&c.outfit.visible,'Finishing play restores the seated, dressed cat');
}
// A furniture scratcher is reached from the floor, with paws on the actual cardboard.
assert.equal(lookup('furniture-scratcher').slot,'furniture');
for(const level of [1,25,50]){
 const board=objectModel('scratcher'),cat=createCat(level,{outfit:'outfit-stripe'},lookup),base=cat.userData.cat.shape.scale;
 board.scale.setScalar(1.12);cat.position.set(0,0,.68*base+.22);cat.rotation.y=Math.PI;
 let previous;
 for(const time of [0,.2,.4,.7,1.1]){
  applyScratchPose(cat,board,time);cat.updateMatrixWorld(true);board.updateMatrixWorld(true);const c=cat.userData.cat;
  assert(new T.Box3().setFromObject(c.head.children[0]).min.y>new T.Box3().setFromObject(board).max.y,'The face clears the board at every age');
  assert(new T.Box3().setFromObject(c.head).intersectsBox(new T.Box3().setFromObject(c.quad.neck)),'Scratching keeps head and neck connected');
  assert(new T.Box3().setFromObject(c.quad.body).intersectsBox(new T.Box3().setFromObject(c.quad.hips)),'Scratching keeps the body connected');
  for(const f of c.quad.front){const p=f.paw.getWorldPosition(new T.Vector3()),ray=new T.Raycaster(new T.Vector3(p.x,2,p.z),new T.Vector3(0,-1,0)),hit=ray.intersectObject(board,true)[0];assert(hit,'Each paw reaches the board');assert(new T.Box3().setFromObject(f.paw).min.y>=hit.point.y-1e-6,'Paws stay above cardboard');}
  const current=c.quad.front[0].paw.position.clone();if(previous)assert(current.distanceTo(previous)>.005,'Scratching visibly alternates the forepaws');previous=current;
  assert.equal(cat.position.y,0,'Scratching does not perch in midair');
 }
 resetCatPose(cat);assert(!cat.userData.cat.quad.root.visible);
}
for(const item of items.filter(i=>['bed','shelf','toy','wallart','furniture'].includes(i.slot))){
 const model=objectModel(item.kind,item.color),bounds=new T.Box3().setFromObject(model);assert(!bounds.isEmpty(),item.id+' has geometry');assert(bounds.getSize(new T.Vector3()).toArray().every(Number.isFinite),item.id+' has finite bounds');
}
for(const kind of ['yarn','mouse','tunnel','scratcher']){
 const toy=objectModel(kind),origin=toy.position.clone();animateRoomToy(toy,kind,.1,true);toy.updateMatrix();const first=toy.matrix.clone();animateRoomToy(toy,kind,.5,true);toy.updateMatrix();assert(!toy.matrix.equals(first),'Each toy visibly responds to play');assert(toy.position.distanceTo(origin)<.2,'Toy motion stays beside its saved position');animateRoomToy(toy,kind,1,false);assert(toy.position.equals(origin),'Stopping play restores its saved placement');
}
const stick=tool('churu'),packet=stick.userData.churu.packet,top=packet.position.y;let previous=0;
for(let frame=0;frame<90;frame++){
 animateChuruStick(stick,frame<50?.25:0,true,1/30);const length=stick.userData.churu.length;
 assert(length>=0&&length<=.085);assert(Math.abs(length-previous)<.027);assert.equal(packet.position.y,top);previous=length;
}
assert(stick.userData.churu.length<.001,'Paste settles back into outlet');
assert.equal(normalizeRoomView({zoom:999,pitch:999}).zoom,4,"The room zooms in up to four times");assert.equal(normalizeRoomView({zoom:3.2}).zoom,3.2);assert.equal(normalizeRoomView({zoom:-9,pitch:-9}).zoom,.7);
assert.equal(normalizeRoomView({pitch:-10}).pitch,.28);assert.equal(normalizeRoomView({pitch:10}).pitch,1.2);
assert(Math.abs(normalizeRoomView(DEFAULT_ROOM_VIEW).yaw-DEFAULT_ROOM_VIEW.yaw)<1e-12);
console.log(`Passed: ${fur.length} coats × ${outfits.length} outfits × 3 growth stages; clothing coverage; quadruped care and play; visible cushions; grooming surfaces; room models; smooth paste; camera limits.`);

// Baby and adult silhouettes must differ by anatomy even with equal scene scale.
const babyCat=createCat(1),teenCat=createCat(25),adultCat=createCat(50);
assert(babyCat.scale.x<adultCat.scale.x*.6,'A newborn is visibly smaller than an adult');
const ratio=cat=>{const c=cat.userData.cat;cat.scale.setScalar(1);cat.updateMatrixWorld(true);return new T.Box3().setFromObject(c.head.children[0]).getSize(new T.Vector3()).x/new T.Box3().setFromObject(c.skinParts[0]).getSize(new T.Vector3()).x;};
assert(ratio(babyCat)>ratio(adultCat)*1.35,'The baby has a much larger head relative to its torso');
assert(catGrowthProfile(25).torsoY/catGrowthProfile(25).torsoX>catGrowthProfile(50).torsoY/catGrowthProfile(50).torsoX*1.2,'The teen is distinctively leaner than the adult');
for(let level=2;level<=50;level++){const a=catGrowthProfile(level-1),b=catGrowthProfile(level);assert(b.scale>=a.scale&&b.scale-a.scale<.015,'Growth is smooth without size jumps');}

// A painted calico coat follows the original skin rather than floating patches.
for(const level of [1,25,50]){const cat=createCat(level,{fur:'fur-calico'},lookup),c=cat.userData.cat,face=c.head.children[0];assert(face.material.map&&!face.material.vertexColors,'Calico boundaries use a surface map without vertex interpolation');const pixels=face.material.map.image.data,colors=new Set();for(let i=0;i<pixels.length;i+=4)colors.add(Array.from(pixels.slice(i,i+3)).join(','));assert.equal(colors.size,3,'Calico has exactly three solid fur colors');const before=c.head.scale.x;applyPlayPose(cat,'yarn',.5);assert(c.head.scale.x>=before*.9,'Play retains the seated cat head proportions');const size=new T.Box3().setFromObject(c.quad.body).getSize(new T.Vector3());assert(size.z/size.x<1.9,'The lying body is compact and round');assert(c.quad.body.material.flatShading===c.head.children[0].material.flatShading,'The body has the same faceted low-poly surface as the face (v97)');resetCatPose(cat);}

for(const level of [1,10,25,40,50]){const cat=createCat(level),c=cat.userData.cat;cat.updateMatrixWorld(true);const a=c.torso.worldToLocal(c.tail.getWorldPosition(new T.Vector3())),inside=body=>((a.x-body.position.x)/body.scale.x)**2+((a.y-body.position.y)/body.scale.y)**2+((a.z-body.position.z)/body.scale.z)**2<1;assert(inside(c.skinParts[0])||inside(c.skinParts[1]),'The resting tail starts inside the torso or haunches at every age');}
