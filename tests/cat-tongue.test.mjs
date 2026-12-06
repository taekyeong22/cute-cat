import assert from 'node:assert/strict';
import fs from 'node:fs';
import {T,createCat} from '../dist/models3d.js';
import {resetCatPose,applyDrinkPose,applyEatPose,applyGroomPose,applyFamilyGroomPose,catMouthAnchor,placeTongue} from '../dist/poses3d.js';

// v126: the cat's tongue comes out of its mouth (it used to float in front of the face after the v107 face change).
const faceZ=(cat,x,y)=>{const c=cat.userData.cat,h=c.head;cat.updateMatrixWorld(true);const meshes=[];h.traverseVisible(n=>{if(n.isMesh&&n!==c.tongue)meshes.push(n);});
 const from=h.localToWorld(new T.Vector3(x,y,3)),dir=h.localToWorld(new T.Vector3(x,y,-3)).sub(from).normalize(),hit=new T.Raycaster(from,dir).intersectObjects(meshes,false)[0];return hit?h.worldToLocal(hit.point.clone()).z:null;};
// The tongue's top edge (where it leaves the lip), in head space.
const tongueTop=c=>{const t=c.tongue;t.updateMatrix();return new T.Vector3(0,1,0).applyMatrix4(t.matrix);};
const tongueTip=c=>{const t=c.tongue;t.updateMatrix();return new T.Vector3(0,-1,0).applyMatrix4(t.matrix);};

for(const level of [1,6,12,18,25]){
 const cat=createCat(level,{fur:'fur-cheese'},()=>null),c=cat.userData.cat,m=catMouthAnchor(cat);
 // The mouth sits just under the smile lines, on the muzzle surface.
 const smile=new T.Box3();c.smile.updateMatrix();c.smile.traverse(n=>{if(n.isMesh){n.geometry.computeBoundingBox();const mm=new T.Matrix4();for(let o=n;o!==c.head;o=o.parent){o.updateMatrix();mm.premultiply(o.matrix);}smile.union(n.geometry.boundingBox.clone().applyMatrix4(mm));}});
 assert(Math.abs(m.y-smile.min.y)<.01&&Math.abs(m.x)<1e-9,`level ${level}: mouth is at the bottom of the smile`);
 const surface=faceZ(cat,0,m.y);assert(surface!==null&&Math.abs(m.z-surface)<.035,`level ${level}: mouth sits on the face (${m.z.toFixed(3)} vs ${surface?.toFixed(3)})`);
 assert.equal(catMouthAnchor(cat),m,'The mouth is measured once per cat');

 const poses=[];
 for(let i=0;i<120;i++){const t=i*.021;
  poses.push(['drink',()=>applyDrinkPose(cat,t)],['drink-low',()=>applyDrinkPose(cat,t,.12)],['eat-wet',()=>applyEatPose(cat,'wet',t)],
   ['groom',()=>applyGroomPose(cat,(i%60)/60,t)],['family-lick',()=>applyFamilyGroomPose(cat,t*3,0,t)]);}
 const seen=new Set();
 for(const [name,apply] of poses){resetCatPose(cat);apply();if(!c.tongue.visible)continue;seen.add(name.replace('-low',''));
  const top=tongueTop(c),tip=tongueTip(c),gap=top.distanceTo(new T.Vector3(m.x,m.y,m.z).add(new T.Vector3(c.tongue.position.x-m.x,0,0)));
  assert(gap<.035,`level ${level} ${name}: tongue top stays at the lip (gap ${gap.toFixed(3)})`);
  assert(tip.y<m.y,`level ${level} ${name}: tongue hangs down from the mouth`);
  assert(tip.z>=top.z-1e-6,`level ${level} ${name}: tongue tips forward, out of the mouth`);
  assert(Math.abs(c.tongue.position.x)<.05,`level ${level} ${name}: tongue stays near the middle of the mouth`);
 }
 for(const name of ['drink','eat-wet','groom','family-lick'])assert(seen.has(name),`level ${level}: ${name} shows the tongue`);
 // A longer tongue (e.g. reaching down to the water) grows from the lip, not around its middle.
 placeTongue(cat,{length:.05});const shortTop=tongueTop(c);placeTongue(cat,{length:.2});assert(tongueTop(c).distanceTo(shortTop)<.03,'Length changes keep the top at the lip');
 resetCatPose(cat);assert(!c.tongue.visible&&tongueTop(c).distanceTo(m)<.035,'Reset hides the tongue at the mouth');
}

// The care close-up (churu licking) uses the same placement, and every module asks for the same poses3d.js.
const src=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
assert.match(src('closeups3d.js'),/placeTongue\(cat,\{length:licking\?/);
const versions=new Set();for(const f of fs.readdirSync(new URL('../dist/',import.meta.url)).filter(f=>f.endsWith('.js')))for(const v of src(f).matchAll(/poses3d\.js\?v=(\d+)/g))versions.add(v[1]);
assert.deepEqual([...versions],['126'],'All importers load one poses3d.js');
console.log('Passed: mouth anchor at every growth stage; drinking, wet food, grooming and family licking tongues come out of the mouth.');
