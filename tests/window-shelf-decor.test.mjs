import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,group} from '../dist/models3d.js';
import {restAnchor,restBounds} from '../dist/rest-surfaces.js';
import {buildWindow,buildWallShelf,windowSwatch,wallShelfSwatch,SILL_FALLBACK,WALL_SHELF_FALLBACK} from '../dist/nooks3d.js';
import {createDog,applyDogPose} from '../dist/dogs3d.js';

// v125: the window frame (창틀) and the wall shelf (벽선반) are room slots in the shop.
let saved;
const state={coins:1000,owned:[],theme:'sage'},context=vm.createContext({document:{addEventListener(){}},state,storageOK:true,commit(){saved=JSON.stringify(state);},render(){},toast(){},sound(){},$(){return {focus(){},textContent:''};}});
for(const file of ['decor.js','extras.js','decor-more.js','customize.js','decor-nooks.js'])new vm.Script(fs.readFileSync(new URL('../dist/'+file,import.meta.url),'utf8')).runInContext(context);
const run=code=>vm.runInContext(code,context);
run('renderDecorRoom=()=>{};renderDecorCatalog=()=>{};');
const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
assert(html.indexOf('decor-nooks.js')>html.indexOf('decor-christmas.js')&&html.indexOf('decor-nooks.js')<html.indexOf('game.js'),'The new items load with the other decor scripts');

const items=JSON.parse(JSON.stringify(run('DECOR_ITEMS'))),sills=items.filter(i=>i.slot==='sill'),shelves=items.filter(i=>i.slot==='wallshelf');
assert.equal(sills.length,6);assert.equal(shelves.length,5);assert.equal(new Set(items.map(i=>i.id)).size,items.length,'Item ids stay unique');
for(const item of [...sills,...shelves])assert(item.name&&item.desc&&/^#[0-9a-f]{6}$/.test(item.color),item.id+' is a shop item');
assert.deepEqual([...sills,...shelves].filter(i=>i.price===0).map(i=>i.id),['sill-cream','wallshelf-oak'],'Only the old look is free');
assert(run("DECOR_CATEGORIES.some(c=>c[0]==='sill')&&DECOR_CATEGORIES.some(c=>c[0]==='wallshelf')&&!CAT_DECOR_SLOTS.includes('sill')"),'Both are room tabs');
// The free defaults are exactly the old fixed window and shelf.
const cream=sills.find(i=>i.id==='sill-cream'),oak=shelves.find(i=>i.id==='wallshelf-oak');
assert.deepEqual([cream.color,cream.bars,cream.sill,oak.color],['#f3ead5','#fff0d7','#c6ae85','#bea381']);
assert.deepEqual([SILL_FALLBACK.color,SILL_FALLBACK.bars,SILL_FALLBACK.sill,WALL_SHELF_FALLBACK.color],[cream.color,cream.bars,cream.sill,oak.color]);

// An older save (no sill/wallshelf yet) gets the defaults and keeps everything else.
state.decor={wall:'wall-cream',floor:'floor-oak',rug:'sage',cushion:'cushion-moon'};state.owned=['wall-cream','cushion-moon'];
run('initDecorState();');
assert.equal(state.decor.sill,'sill-cream');assert.equal(state.decor.wallshelf,'wallshelf-oak');assert.equal(state.decor.wall,'wall-cream');assert.equal(state.decor.cushion,'cushion-moon');
// A broken value falls back too.
state.decor.sill='nope';run('initDecorState();');assert.equal(state.decor.sill,'sill-cream');
// Buying costs coins once, survives a reload and leaves the other slots.
const coins=state.coins,before={...state.decor};
assert(run("applyDecorSelection(decorItem('sill-xmas'),true)"));assert.equal(state.coins,coins-45);assert.equal(state.decor.sill,'sill-xmas');
for(const slot of Object.keys(before))if(slot!=='sill')assert.equal(state.decor[slot],before[slot]);
assert(run("applyDecorSelection(decorItem('wallshelf-cloud'),true)"));assert.equal(state.coins,coins-85);
state.decor=JSON.parse(saved).decor;state.owned=JSON.parse(saved).owned;run('initDecorState();');
assert.equal(state.decor.sill,'sill-xmas');assert.equal(state.decor.wallshelf,'wallshelf-cloud');
assert(run("ownsDecor(decorItem('sill-xmas'))"));assert(run("applyDecorSelection(decorItem('sill-xmas'),false)"));assert.equal(state.coins,coins-85,'Owned items are not charged again');

// Every look keeps the seats where they were: same sill pad and same shelf pad.
const box=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o);};
const near=(a,b)=>a.min.distanceTo(b.min)<1e-6&&a.max.distanceTo(b.max)<1e-6;
let sillPad=null,shelfPad=null;
for(const item of sills){const g=group();g.position.set(-2.65,2.07,-3.37);const parts=buildWindow(g,item),pad=box(parts.sill);
 assert(parts.sill.userData.isCatRestSurface&&parts.sill.name==='window-sill',item.id+' sill is still a cat seat');
 if(sillPad)assert(near(pad,sillPad),item.id+' sill keeps its place');else sillPad=pad;
 assert(Math.abs(pad.max.y-1.02)<1e-6,'The sill top stays at the old height');
 // Trims near seat height (where a sitting cat is) stay low and in front of the seat; the garland hangs at the top of the frame.
 g.traverse(n=>{if(n.isMesh&&n!==parts.sill&&/window-(flower|garland|bulb)/.test(n.name)){const b=box(n);if(b.max.y>pad.max.y&&b.min.y<pad.max.y+1.2)assert(b.min.z>pad.max.z-.12&&b.max.y<pad.max.y+.2,item.id+' trim stays in front of the seat');}});}
for(const item of shelves){const g=group();buildWallShelf(g,item);const pad=restBounds(g);
 if(shelfPad)assert(near(pad,shelfPad),item.id+' shelf pad keeps its place');else shelfPad=pad;
 assert(Math.abs(restAnchor(g).y-2.04)<1e-6,'The shelf top stays at the old height');
 g.traverse(n=>{if(n.isMesh&&n.name!=='cat-rest-surface')assert(box(n).max.y<=pad.max.y+1e-6,item.id+' trim stays under the shelf top');});}
for(const item of [...sills,...shelves]){const s=box(item.slot==='sill'?windowSwatch(item):wallShelfSwatch(item)).getSize(new T.Vector3());assert(s.toArray().every(n=>Number.isFinite(n)&&n>.05&&n<3),item.id+' has a thumbnail model');}

// The room and the shop use the shared builders; the decor studio highlights both.
const scene=fs.readFileSync(new URL('../dist/scene3d.js',import.meta.url),'utf8'),graphics=fs.readFileSync(new URL('../dist/graphics3d.js',import.meta.url),'utf8');
assert.match(scene,/buildWindow\(windowGroup,decorItem\(d\.sill\)/);assert.match(scene,/buildWallShelf\(wallShelfModel,decorItem\(d\.wallshelf\)/);
assert.match(scene,/sill:\[windowGroup\],wallshelf:\[wallShelfModel\]/);assert.match(graphics,/windowSwatch\(item\)/);

// v125: a rolling dog's head rolls over with the body (face upside down) but stays above the floor, facing the camera.
for(const id of ['meru','jjujju','kong'])for(const t of [0,.4,.8,1.2]){
 const dog=createDog(id),d=dog.userData.dog;applyDogPose(dog,'roll',t);dog.updateMatrixWorld(true);
 const head=new T.Box3();d.headMesh.updateWorldMatrix(true,false);head.setFromObject(d.headMesh);
 assert(head.min.y>0.04,`${id} head stays above the rug (${head.min.y.toFixed(3)})`);
 const q=d.head.getWorldQuaternion(new T.Quaternion()),up=new T.Vector3(0,1,0).applyQuaternion(q),forward=new T.Vector3(0,0,1).applyQuaternion(q);
 assert(up.y<-.5,`${id} face is upside down with the rolled body`);assert(forward.z>.6&&forward.y>.1,`${id} face looks forward and a little up`);
 assert(d.spin.rotation.z>2,'The body still rolls belly up');
}
console.log('Passed: window frame and wall shelf items, save defaults/migration, purchase and reload, unchanged seats, thumbnails, dog roll face.');
