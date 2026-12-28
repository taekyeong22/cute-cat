import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,EXTRA,group,objectModel,createCat} from '../dist/models3d.js';
import {restAnchor,restBounds,restSurface,placeOnGround,placeOnRestSurface,fitRestingCat} from '../dist/rest-surfaces.js';
import {buildWindow,buildWallShelf,windowSwatch,wallShelfSwatch} from '../dist/nooks3d.js';
import {catCoreBounds} from '../dist/room-contact.js';
import * as P from '../dist/poses3d.js';

// v132: themed rugs, window frames, wall shelves, fireplaces and cat wear.
const src=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
let saved;const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{hidden:true,textContent:'',focus(){},setAttribute(){},classList:{toggle(){},add(){},remove(){},contains(){return false;}},scrollIntoView(){}});return nodes.get(id);};
const state={coins:5000,owned:[],theme:'sage',energy:60,joy:60,sleeping:false,meal:null,quests:{play:0}};
const context=vm.createContext({state,storageOK:true,document:{visibilityState:'visible',addEventListener(){}},window:{addEventListener(){}},$:node,commit(){saved=JSON.stringify(state);},render(){},save(){},sound(){},toast(){},say(){},progress(){},stopCareMode(){},stopRoomMovement(){},renderStats(){},setTimeout:()=>0,clearTimeout(){},questEvent(){},clamp:n=>Math.max(0,Math.min(100,n))});
const run=s=>vm.runInContext(s,context);
for(const f of ['decor.js','extras.js','decor-more.js','customize.js','decor-collection.js','decor-holiday.js','cozy-decor.js','decor-christmas.js','decor-nooks.js','decor-themes.js','room-life.js','water.js','family.js','room-play.js'])run(src(f));
run('renderDecorRoom=()=>{};renderDecorCatalog=()=>{};');
const html=src('index.html');assert(html.indexOf('decor-themes.js')>html.indexOf('decor-nooks.js')&&html.indexOf('decor-themes.js')<html.indexOf('game.js'),'The themed items load with the other decor scripts');

// The catalogue: 46 buyable items, unique ids, and exactly one model for each kind.
const all=JSON.parse(JSON.stringify(run('DECOR_ITEMS'))),own=[];new Function('DECOR_ITEMS',src('decor-themes.js'))(own);
assert.equal(own.length,46);assert.equal(new Set(all.map(i=>i.id)).size,all.length,'Item ids stay unique');
for(const i of own)assert(i.price>=25&&i.price<=75&&i.name&&i.desc&&/^#[0-9a-f]{6}$/.test(i.color),i.id+' is a buyable shop item');
const of=slot=>own.filter(i=>i.slot===slot),count={rug:8,sill:6,wallshelf:6,shelf:5,outfit:6,head:6,neck:3,back:3,face:3};
for(const [slot,n] of Object.entries(count)){assert.equal(of(slot).length,n,slot);assert.deepEqual(of(slot).map(i=>i.kind).sort(),Object.keys(EXTRA[slot==='shelf'?'room':slot]).sort(),slot+' kinds all have a model');}
const box=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o);},size=o=>box(o).getSize(new T.Vector3()),finite=o=>o.traverse(n=>{if(n.isMesh){const p=n.geometry.attributes.position.array;for(let i=0;i<p.length;i++)if(!Number.isFinite(p[i]))assert.fail('A mesh has a broken point');}});

// Buying, wearing and reloading use the normal shop path.
state.decor={...JSON.parse(JSON.stringify(run('DEFAULT_DECOR')))};run('initDecorState();');
for(const i of own){const coins=state.coins;assert(run(`applyDecorSelection(decorItem('${i.id}'),true)`),i.id);assert.equal(state.coins,coins-i.price);assert.equal(state.decor[i.slot],i.id);}
{const last=JSON.parse(saved);state.decor=last.decor;state.owned=last.owned;run('initDecorState();');for(const slot of Object.keys(count))assert.equal(state.decor[slot],last.decor[slot],slot+' survives a reload');}

// Rugs: two flat walkable layers at the old heights, inside the space of the round rug, with a pattern that casts no shadow.
for(const i of of('rug')){const g=group(),[base,top]=EXTRA.buildRug(g,i),b=box(base),t=box(top);finite(g);
 assert(Math.abs(b.min.y-.052)<.01&&t.max.y>.12&&t.max.y<.132,`${i.id} lies on the floor (${b.min.y}, ${t.max.y})`);
 assert(b.max.x<1.95&&b.min.x>-1.95&&b.max.z<1.5&&b.min.z>-1.5,i.id+' fits the rug space '+JSON.stringify(b));assert(box(g).max.y<.17,i.id+' has nothing to trip over');
 let parts=0;g.traverse(n=>{if(n.isMesh)parts++;});assert(parts>=4&&parts<14,`${i.id} has a pattern in few parts (${parts})`);const ray=new T.Raycaster(new T.Vector3(0,2,0),new T.Vector3(0,-1,0));assert(ray.intersectObject(top).length,i.id+' can be tapped in the middle');}

// Windows and wall shelves: the seats stay exactly where they were, and nothing stands where the cat sits.
const near=(a,b)=>a.min.distanceTo(b.min)<1e-6&&a.max.distanceTo(b.max)<1e-6;
// Triangle by triangle, because leaves and petals of one colour are a single mesh.
const clear=(root,area,message)=>{root.updateWorldMatrix(true,true);const tri=new T.Box3(),v=new T.Vector3();root.traverse(n=>{if(!n.isMesh||n.name==='cat-rest-surface')return;const p=n.geometry.attributes.position,ix=n.geometry.index,count=ix?ix.count:p.count;for(let i=0;i<count;i+=3){tri.makeEmpty();for(let k=0;k<3;k++)tri.expandByPoint(v.fromBufferAttribute(p,ix?ix.getX(i+k):i+k).applyMatrix4(n.matrixWorld));assert(!tri.intersectsBox(area),message);}});};
const plainWindow=group();plainWindow.position.set(-2.65,2.07,-3.37);const sillPad=box(buildWindow(plainWindow).sill),plainShelf=group();buildWallShelf(plainShelf);const shelfPad=restBounds(plainShelf);
for(const i of of('sill')){const g=group();g.position.set(-2.65,2.07,-3.37);const {sill}=buildWindow(g,i);finite(g);assert(near(box(sill),sillPad)&&sill.userData.isCatRestSurface,i.id+' keeps the window seat');assert(box(g).max.y<3.66,`${i.id} stays below the top of the wall (${box(g).max.y.toFixed(2)})`);
 const cat=new T.Box3(new T.Vector3(-3.45,sillPad.max.y+.12,-2.95),new T.Vector3(-1.85,sillPad.max.y+1.15,-2.5));clear(g,cat,i.id+' leaves room for a cat on the sill');
 assert(size(windowSwatch(i)).toArray().every(n=>n>.05&&n<3),i.id+' has a thumbnail');}
for(const i of of('wallshelf')){const g=group();buildWallShelf(g,i);finite(g);assert(near(restBounds(g),shelfPad),i.id+' keeps the shelf seat');
 const cat=new T.Box3(new T.Vector3(-.45,2.06,-3.25),new T.Vector3(1.75,3,-2.45));clear(g,cat,i.id+' leaves room for a cat on the shelf');
 assert(size(wallShelfSwatch(i)).toArray().every(n=>n>.05&&n<3),i.id+' has a thumbnail');}

// Fireplaces: a warm seat on top, a light, and the hearth spot in front that cats visit.
for(const i of of('shelf')){const m=objectModel(i.kind,i.color),s=size(m),a=restAnchor(m),pad=restSurface(m);finite(m);
 assert(s.x<2.1&&s.y<2.4&&s.z<1.1,`${i.id} is room-sized (${s.toArray()})`);assert(pad&&a.y>.7&&a.y<1.15,`${i.id} seat height ${a?.y}`);
 let light=null;m.traverse(n=>{if(n.isPointLight)light=n;});assert(light&&m.userData.hearth&&m.userData.fireLight===light,i.id+' warms the room');
 run(`state.decor.shelf='${i.id}'`);assert.equal(run("furnitureTarget('hearth').name"),'벽난로 앞에서 불을 쬐며 꾸벅꾸벅 졸아요');assert.equal(run("furnitureTarget('shelf').name"),'벽난로 선반 위에 사뿐 올라가 쉬고 있어요');}
run("state.decor.shelf='shelf-none'");assert.equal(run("furnitureTarget('hearth')"),null,'No fire, no hearth');
assert.match(src('scene3d.js'),/startsWith\('fireplace'\)/);assert.match(src('room-play.js'),/startsWith\('fireplace'\)/);

// Cat wear at every age, sitting and on four paws.
const CAT=['outfit','head','neck','back','face'],wear=['outfit','head','neck','back','face'].flatMap(of),sit=c=>{P.resetCatPose(c);P.applyRoomAwakePose(c,1);},poses=[sit,c=>P.applyRoomRunPose(c,.3),c=>P.applyLiePose(c,.3),c=>P.applyLoafPose(c,.3),c=>P.applyStretchPose(c,1),c=>P.applyEatPose(c,'kibble',.4)];
const visible=(root,name)=>{let f=null;root.traverseVisible(n=>{if(n.name===name)f=n;});return f;};
for(const level of [1,12,25,50])for(const i of wear){const bare=createCat(level,{},()=>null),cat=createCat(level,{[i.slot]:i.id},id=>id===i.id?i:null),c=cat.userData.cat;
 for(const pose of poses){pose(bare);pose(cat);placeOnGround(bare);placeOnGround(cat);cat.updateMatrixWorld(true);bare.updateMatrixWorld(true);
  const a=box(bare),b=box(cat);assert(b.min.toArray().concat(b.max.toArray()).every(Number.isFinite),i.id);assert(Math.abs(cat.position.y-bare.position.y)<.03,`${i.id} does not lift the cat (level ${level})`);
  if(i.slot==='outfit')assert(b.min.x>a.min.x-.75&&b.max.x<a.max.x+.75&&b.max.y<a.max.y+.35,i.id+' stays around the body');}
 if(i.slot==='back'&&i.kind!=='balloons'){// The shell and rockets rest on the back in both bodies, never twice.
  sit(cat);assert(!visible(cat,'quad-back-gear')&&c.gearBack.userData.flat.visible,i.id+' is on the seated back');
  for(const pose of poses.slice(1)){pose(cat);const g=visible(cat,'quad-back-gear');assert(g&&!c.gearBack.userData.flat.visible,i.id+' moves to the walking back');cat.updateMatrixWorld(true);assert(box(g).intersectsBox(box(c.quad.body)),i.id+' touches the back');}}
}
// Cats of every size fit on each fire's seat beside the chimney, pot and candles.
for(const i of of('shelf'))for(const level of [1,25,50])for(const pose of [c=>P.applyLoafPose(c),c=>P.applyGroomPose(c,.5,1)]){
 const m=objectModel(i.kind,i.color);m.rotation.y=Math.PI/2;m.updateMatrixWorld(true);const cat=createCat(level),pad=restSurface(m),seat=restBounds(m);cat.position.copy(restAnchor(m));cat.rotation.y=Math.PI/2;pose(cat);placeOnRestSurface(cat,m);fitRestingCat(cat,m);cat.updateMatrixWorld(true);
 m.traverseVisible(n=>{if(!n.isMesh||n===pad)return;const solid=new T.Box3().setFromObject(n,true);if(solid.max.y<=seat.max.y+.09)return;for(const core of catCoreBounds(cat)){const d=['x','y','z'].map(k=>Math.min(solid.max[k],core.max[k])-Math.max(solid.min[k],core.min[k]));assert(Math.min(...d)<.01,`${i.id}: a level ${level} cat clears the parts above the seat (${d})`);}});}
// No item is much heavier to draw than the ones before it (a bare cat is about 67 parts).
{const parts=o=>{let n=0;o.traverse(m=>{if(m.isMesh)n++;});return n;},bare=parts(createCat(25,{},()=>null));
 for(const i of own){let o=group();if(i.slot==='rug')EXTRA.buildRug(o,i);else if(i.slot==='sill')buildWindow(o,i);else if(i.slot==='wallshelf')buildWallShelf(o,i);else if(i.slot==='shelf')o=objectModel(i.kind,i.color);else o=createCat(25,{[i.slot]:i.id},id=>id===i.id?i:null);assert(parts(o)-(CAT.includes(i.slot)?bare:0)<90,`${i.id} draws ${parts(o)} parts`);}}
// Sleeves: a vest leaves the front legs bare, the hanbok has striped ones.
{const pick=id=>own.find(i=>i.id===id),dress=id=>{const c=createCat(25,{outfit:id},k=>k===id?pick(id):null);P.applyRoomRunPose(c,.3);return c.userData.cat;};
 const vest=dress('outfit-vest'),bare='#'+new T.Color(vest.coat.body).getHexString();for(const f of vest.quad.front)assert.equal('#'+f.upper.material.color.getHexString(),bare,'The vest has no sleeves');
 let stripes=0;dress('outfit-hanbok').quad.root.traverse(n=>{if(n.name==='quad-sleeve-stripe')stripes++;});assert.equal(stripes,10);}
console.log('Passed: 46 themed items — shop and reload, rugs, window and shelf seats, five fireplaces with hearth, cat wear at four ages in six poses.');
