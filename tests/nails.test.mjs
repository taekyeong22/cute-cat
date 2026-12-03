import assert from 'node:assert/strict';
import '../dist/nail-rules.js';
import {nailPose,nailPoint} from '../dist/nails3d.js';
const N=globalThis.NyangNails,now=1800000000000;
let data=N.normalize(null,now);assert.equal(data.claws.length,18);assert.equal(N.PAWS.reduce((n,p)=>n+p.count,0),18);assert(data.claws.every(c=>N.ready(c,now)));
for(const paw of N.PAWS)for(let i=0;i<paw.count;i++){
 const id=paw.offset+i,pose=nailPose(paw,i),samples=Array.from({length:25},(_,j)=>{const p=nailPoint(pose,j/24);return{x:p.x*100,y:p.y*100,t:j/24};}),point=nailPoint(pose,.625),geometry={jaw:{x:point.x*100,y:point.y*100},radius:8,nails:[{id,samples}]};
 const hit=N.aim(geometry,data,now);assert(hit?.valid);assert(Math.abs(hit.cut-.625)<1e-7,'The actual blade position determines the cut length');
 assert.equal(N.aim({...geometry,jaw:{x:geometry.jaw.x+30,y:geometry.jaw.y}},data,now),null,'A click beside a nail does not trim it');
 const deep=nailPoint(pose,.2);assert(!N.aim({...geometry,jaw:{x:deep.x*100,y:deep.y*100}},data,now).valid,'The protected base cannot be cut');
 assert(N.clip(data,id,hit.cut,now));assert(!N.clip(data,id,.5,now),'The same nail cannot be cut twice');assert(!N.aim(geometry,data,now).valid);
 assert.equal(N.length(data.claws[id],now),.625);assert(Math.abs(N.length(data.claws[id],now+N.REGROW_MS/2)-.8125)<1e-10,'Regrowth is gradual');assert(!N.ready(data.claws[id],now+N.REGROW_MS-1));assert(N.ready(data.claws[id],now+N.REGROW_MS));
}
assert.equal(data.totalClipped,18);assert(data.claws.every(c=>!N.ready(c,now)));const saved=JSON.parse(JSON.stringify(data));data=N.normalize(saved,now+60000);assert(data.claws.every(c=>!N.ready(c,now+60000)),'Reloading retains all cooldowns and cut lengths');assert.deepEqual(data,saved);
assert(!N.clip(data,-1,.6,now));assert(!N.clip(data,0,NaN,now+N.REGROW_MS));assert(!N.clip(data,0,.1,now+N.REGROW_MS));assert(N.clip(data,0,.8,now+N.REGROW_MS),'Fully grown nails can be clipped again');assert.equal(data.totalClipped,19);
const malformed=N.normalize({claws:[{id:1,trimmedAt:Infinity,cutLength:-5},{id:2,trimmedAt:now+100000,cutLength:.7},{id:88}],totalClipped:-9},now);assert.equal(malformed.claws.length,18);assert.equal(malformed.totalClipped,0);assert.equal(malformed.claws[2].trimmedAt,now);assert(malformed.claws.every(c=>Number.isFinite(N.length(c,now))));
console.log('Passed: all 18 anatomically assigned nails; actual projected blade alignment and chosen cut depth; protected base and missed clicks; one trim per full regrowth; gradual 20-minute growth; exact unlock boundary, reload/offline persistence and malformed saved state.');
