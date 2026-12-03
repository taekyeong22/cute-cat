import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,objectModel} from '../dist/models3d.js';

// v110: rolling on the back and full-length lying/stretching clip through house walls,
// donut rims and backrests, so on furniture they become seat-sized poses.
const source=fs.readFileSync(new URL('../dist/room-play.js',import.meta.url),'utf8');
const helper=source.match(/function furnitureSafeIdleKind\([^)]*\)\{.*?\n?\}/s)?.[0];
assert(helper,'furnitureSafeIdleKind exists in room-play.js');
const ctx=vm.createContext({});vm.runInContext(helper,ctx);
const safe=ctx.furnitureSafeIdleKind;
for(const kind of ['roll','lie','stretch','groom','loaf','yawn','happySway'])assert.equal(safe(kind,false),kind,'Floor keeps every idle pose: '+kind);
assert.equal(safe('roll',true),'groom','Rolling on furniture becomes grooming');
assert.equal(safe('roll',true,true),'roll','The floor cushion keeps its roll');
assert.equal(safe('lie',true),'yawn');assert.equal(safe('stretch',true,true),'yawn','Lying and stretching never run on a seat');
for(const kind of ['groom','loaf','yawn','happySway'])assert.equal(safe(kind,true),kind,'Seat-sized poses stay: '+kind);

// The idle start also checks a cat resting on furniture without a room movement (after waking, carrying).
assert.match(source,/if\(!roomMovement&&state\.familyRest&&state\.familyRest\.key!=='floor'\)kind=furnitureSafeIdleKind\(/);
// And the renderer applies the same rule, whatever path started the idle.
assert.match(fs.readFileSync(new URL('../dist/scene3d.js',import.meta.url),'utf8'),/furnitureSafeIdleKind\(catIdle\.kind,true,support===cushionModel\)/);

// Round lounge chair: the cat's seat pad must sit on top of the pink seat dome, not inside it.
const chair=objectModel('roundchair','#d9a7a5');chair.updateWorldMatrix(true,true);
const pad=chair.getObjectByName('cat-rest-surface'),padTop=new T.Box3().setFromObject(pad).max.y;
let seatTop=-Infinity;chair.traverse(n=>{if(!n.isMesh||n===pad||n.name==='soft-contact-shadow')return;const b=new T.Box3().setFromObject(n);const c=b.getCenter(new T.Vector3());if(Math.abs(c.z)<.05&&b.max.y<1)seatTop=Math.max(seatTop,b.max.y);});
assert(Number.isFinite(seatTop),'Found the chair seat dome');
assert(padTop>seatTop,`Chair seat pad top ${padTop.toFixed(3)} is above the seat dome ${seatTop.toFixed(3)}`);

// Beanbag: the cream seat pad sits on the top of the bag, not buried inside it.
const bag=objectModel('beanbag','#d8c39a');bag.updateWorldMatrix(true,true);
const bagPad=bag.getObjectByName('cat-rest-surface');assert(bagPad,'Beanbag has a seat pad');
const bagPadTop=new T.Box3().setFromObject(bagPad).max.y,base=bag.children.find(n=>n.isMesh&&n!==bagPad&&Math.abs(n.position.y-.28)<.001);
const baseTopAtPad=base.position.y+base.scale.y*Math.sqrt(1-(bagPad.position.z/base.scale.z)**2);
assert(bagPadTop>baseTopAtPad,`Beanbag pad top ${bagPadTop.toFixed(3)} is above the bag surface ${baseTopAtPad.toFixed(3)}`);

console.log('Passed: furniture-safe idle poses (roll/lie/stretch), resting and render guards, round chair and beanbag seat pads above their bodies.');
