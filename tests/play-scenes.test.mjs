import assert from 'node:assert/strict';
import {T} from '../dist/models3d.js';
import {createPlaySet,createPlayProp} from '../dist/play-scenes3d.js';
import {surfaceMaterial} from '../dist/render-quality.js';
for(const kind of ['ball','catch','jump','fishing','maze','sequence','tetris']){
 const set=createPlaySet(kind),b=new T.Box3().setFromObject(set.root);assert(!b.isEmpty()&&b.getSize(new T.Vector3()).toArray().every(Number.isFinite),kind+' has a complete 3D set');
 if(kind==='fishing'){assert.equal(set.swimmers.length,3);assert.equal(set.ripples.length,4);assert(set.cat&&set.rod&&set.bobber,'Fishing includes a cat, fishing line and water interaction');}
 if(kind==='maze')assert(set.root.children.length>=49,'The maze has physical tiles');
}
for(const kind of ['basket','fish','bone','crate','yarn','block-cluster']){
 const p=createPlayProp(kind),b=new T.Box3().setFromObject(p);assert(b.getSize(new T.Vector3()).toArray().every(n=>n>0&&Number.isFinite(n)),kind+' is real geometry');
}
const wood=surfaceMaterial('wood','#bfa887');assert.equal(wood,surfaceMaterial('wood','#bfa887'),'Materials are shared instead of recreated per frame');assert.equal(wood.map.image.data.length,96*96*4);
console.log('Passed: seven live play sets, distinct interactive props, animated fishing geometry, maze tiles and shared surface textures.');

{const set=createPlaySet('tetris'),b=new T.Box3().setFromObject(set.root),height=22.4,cam=new T.OrthographicCamera(-height/4,height/4,height/2,-height/2,.1,40);cam.position.set(0,0,25);cam.lookAt(0,0,0);cam.updateMatrixWorld(true);for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const p=new T.Vector3(x,y,z).project(cam);if(Math.abs(p.x)>1||Math.abs(p.y)>1)throw Error('The portrait Tetris frame is clipped');}}
