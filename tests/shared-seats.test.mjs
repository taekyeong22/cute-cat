import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,createCat,objectModel,group} from '../dist/models3d.js';
import {familyRestTarget,familyContactGap,seatFitsTwo} from '../dist/family3d.js';
import {restBounds,restSurface,placeOnRestSurface} from '../dist/rest-surfaces.js';
import {buildWindow,buildWallShelf} from '../dist/nooks3d.js';
import {catCoreBounds} from '../dist/room-contact.js';
import {applySharedRestPose} from '../dist/poses3d.js';

// v133: two cats on one piece of furniture never sit inside each other, at any size, on any seat.
const src=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
const shop=vm.createContext({state:{},document:{addEventListener(){}},window:{},$:()=>({})});
for(const f of ['decor.js','extras.js','decor-more.js','customize.js','decor-collection.js','decor-holiday.js','cozy-decor.js','decor-christmas.js','decor-nooks.js','decor-themes.js'])vm.runInContext(src(f),shop);
const items=JSON.parse(vm.runInContext('JSON.stringify(DECOR_ITEMS)',shop)),data={first:{},second:{}};
globalThis.familyCount=()=>2;globalThis.familyCat=id=>data[id];globalThis.state={family:{cats:[{id:'first'},{id:'second'}]}};
const seats=[];
for(const i of items){if(!['bed','furniture','cushion','shelf'].includes(i.slot)||['none','scratcher','catwheel'].includes(i.kind))continue;const m=objectModel(i.kind,i.color);m.scale.setScalar(['bed','furniture'].includes(i.slot)?1.12:i.slot==='cushion'?1.26:1);if(i.slot==='shelf')m.rotation.y=Math.PI/2;assert(restSurface(m),i.id);seats.push([i.id,m]);}
{const g=group();buildWallShelf(g);seats.push(['wallShelf',g]);const w=group();w.position.set(-2.65,2.07,-3.37);seats.push(['window',buildWindow(w).sill]);}
const deepest=cats=>{let deep=0;for(const a of catCoreBounds(cats[0]))for(const b of catCoreBounds(cats[1]))deep=Math.max(deep,Math.min(...['x','y','z'].map(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k]))));return deep;};
const small={},turned=new Set();
for(const levels of [[1,1],[25,1],[1,25],[50,25],[50,50]]){
 const cats=levels.map((l,i)=>{const c=createCat(l,{},()=>null);c.userData.familyId=i?'second':'first';return c;});
 for(const [name,model]of seats)for(const sleeping of [false,true]){
  data.first={familyRest:{key:'k',shared:true,side:-1}};data.second={familyRest:{key:'k',shared:true,side:1}};model.updateMatrixWorld(true);
  const targets=cats.map((c,i)=>{const t=familyRestTarget(c.userData.familyId,{k:model,actors:cats});c.position.fromArray(t.position);c.rotation.y=t.yaw;applySharedRestPose(c,0,i?1:-1,sleeping);if(t.yaw){c.userData.cat.head.rotation.y=-.45;turned.add(name);}placeOnRestSurface(c,t.model);c.updateMatrixWorld(true);return t;});
  const deep=deepest(cats);assert(deep<.012,`${name} ${levels}: the cats overlap by ${deep.toFixed(3)}`);
  if(!seatFitsTwo(model,['first','second'],cats)){(small[levels]??=new Set()).add(name);continue;}
  for(const [i,t]of targets.entries()){const pad=restBounds(t.model);assert(t.position[0]>pad.min.x-.02&&t.position[0]<pad.max.x+.02&&t.position[2]>pad.min.z-.1&&t.position[2]<pad.max.z+.3,`${name} ${levels} ${i}: the body stays over its seat`);}
 }
}
assert(small['50,50'].has('furniture-tent')&&small['50,50'].has('shelf-fire-stove'),'Two grown cats do not squeeze onto a tiny seat');
for(const roomy of ['tree','furniture-sofa','bed-house','cushion-daisy','shelf-fireplace','wallShelf','window','furniture-gingertower'])assert(!small['50,50'].has(roomy),roomy+' holds two grown cats');
assert(turned.has('shelf-fireplace')&&!turned.has('furniture-sofa'),'Only seats that run away from the camera turn the cats');

// The gingerbread tower: one cat on top, one inside the hollow house with its face in the doorway.
{
 const tower=objectModel('gingertower','#c8935f');tower.scale.setScalar(1.12);tower.updateMatrixWorld(true);const cats=[50,50].map((l,i)=>{const c=createCat(l,{},()=>null);c.userData.familyId=i?'second':'first';return c;});
 for(const inside of ['first','second']){for(const id of ['first','second'])data[id]={familyRest:{key:'k',shared:true,side:id==='first'?-1:1,nest:id===inside}};
  const at=Object.fromEntries(['first','second'].map(id=>[id,familyRestTarget(id,{k:tower,actors:cats})])),out=inside==='first'?'second':'first';
  assert(at[inside].nest&&at[inside].position[1]<.3&&at[out].position[1]>1.5,'Either cat can take the house');
  const cat=cats[inside==='first'?0:1];cat.position.fromArray(at[inside].position);cat.rotation.y=0;applySharedRestPose(cat,0,1,false);placeOnRestSurface(cat,at[inside].model);cat.updateMatrixWorld(true);
  const [head,...body]=catCoreBounds(cat),walls=[];tower.traverse(n=>{if(n.isMesh&&n.name!=='cat-nest-surface')walls.push(n);});
  const eye=head.getCenter(new T.Vector3()),ray=new T.Raycaster(new T.Vector3(eye.x,eye.y,6),new T.Vector3(0,0,-1),0,6-eye.z);assert.equal(ray.intersectObjects(walls).length,0,'The face looks out of the door');
  const box=body.reduce((a,b)=>a.union(b),new T.Box3()),house=new T.Box3().setFromObject(tower);assert(box.min.z>house.min.z&&box.max.z<house.max.z+.05,'The body rests inside');}
}

// Choosing a seat: a small one is never shared, and the cat already there makes room when the player sends the other.
{
 const sent=[],st={xp:900,roomMotion:null,roomIdle:null,familyRest:null},second={xp:100,familyRest:{key:'furniture',shared:false}};let fits=false;
 const c=vm.createContext({state:st,window:{nyang3d:{seatFitsTwo:()=>fits}},sent,Date,Math,console});
 const s=src('family.js'),cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
 vm.runInContext(`var roomMovement=null,catIdle=null,nextRoomActivity=0;const familyCat=id=>id==='first'?state:other,activeCatId=()=>'first',decorItem=()=>({kind:'tent'}),familyPopupHeld=()=>false,roomStayDuration=()=>1000,stopRoomMovement=()=>{},syncRoomMotionClasses=()=>{},questEvent=()=>{},save=()=>{},sendCatToRug=id=>sent.push(id);var other;`+cut('function familySeatFitsTwo','function familySleepChanged'),c);
 c.second=second;st.family={cats:[{id:'first'},{id:'second'}],extra:{}};st.decor={furniture:'x'};vm.runInContext('other=second',c);
 assert.equal(vm.runInContext("joinFamilyFurniture('furniture','first')",c),false);assert.deepEqual(sent,['second'],'The cat already there makes room');
 assert.equal(vm.runInContext("joinFamilyFurniture('furniture','first',true)",c),false,'They do not set off together for a small seat');
 fits=true;assert(vm.runInContext("joinFamilyFurniture('furniture','first')",c));assert(st.familyRest.shared&&second.familyRest.shared&&st.familyRest.nest===true&&second.familyRest.nest===false,'The newcomer takes the free half');
 assert(vm.runInContext("joinFamilyFurniture('furniture','second',false)",c));assert.equal(st.familyRest.nest,true,'The one in the house stays there');
}

// Mini games: every touch target refuses the double-tap and pinch zoom.
{const css=src('style.css');assert.match(css,/\*\{touch-action:manipulation\}/);assert.match(css,/#modal:has\(\.game-info\) \*\{touch-action:pan-y/);for(const f of ['game.js','social-play.js','extra-games.js','blocks-game.js','merge-game.js'])assert.match(src(f),/class="game-info"/,f+' carries the marker the zoom rule looks for');assert.match(src('social-play.js'),/gesturestart/);}
console.log('Two cats share every seat without overlapping; the cookie house, small seats and zoom rules hold');
