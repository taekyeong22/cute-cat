import assert from 'node:assert/strict';
import {createRoomPathfinder,roomSegmentBlocked,pointInRoomObstacle} from '../dist/room-paths.js';
const bounds={minX:-5,maxX:7,minZ:-3.5,maxZ:5};
let obstacles=[{key:'house',minX:-1,maxX:1,minZ:-1,maxZ:1}];
const nav=createRoomPathfinder({getBounds:()=>bounds,getObstacles:()=>obstacles});
for(const radius of [.3,.58]){
 const path=nav.route([-3,0,0],[3,0,0],{radius});assert(path.reachable);assert(path.points.length>2);assert(path.length>6);
 const padded={minX:-1-radius,maxX:1+radius,minZ:-1-radius,maxZ:1+radius};
 for(let i=1;i<path.points.length;i++)assert(!roomSegmentBlocked(path.points[i-1],path.points[i],padded),'Every leg clears the whole furniture footprint');
 let last=nav.sample([-3,0,0],[3,0,0],0,{radius}).position;
 for(let i=1;i<=100;i++){const p=nav.sample([-3,0,0],[3,0,0],i/100,{radius});assert(!pointInRoomObstacle(p.position,padded));assert(Math.hypot(p.position[0]-last[0],p.position[2]-last[2])<.1,'No corner jumps');last=p.position;}
 assert(Math.hypot(last[0]-3,last[2])<1e-8);
}
let blocked=nav.route([-3,0,0],[0,0,0]);assert(blocked.reachable);assert(!pointInRoomObstacle(blocked.goal,{minX:-1.45,maxX:1.45,minZ:-1.45,maxZ:1.45}),'An unreachable target inside furniture moves to a usable edge');
assert.equal(nav.route([-3,0,0],[3,0,0],{ignore:['house']}).points.length,2,'Intentional plant impacts can exclude their own target');
let escaped=[0,0,0];for(let i=0;i<180;i++){const next=nav.step(escaped,[3,0,0],.08).position;assert(Math.hypot(next[0]-escaped[0],next[2]-escaped[2])<=.08001,'Recovery and corner turns never jump to a projected path point');escaped=next;}assert(Math.hypot(escaped[0]-3,escaped[2])<.01,'A saved position inside furniture walks out and finishes its route');
obstacles=[{key:'wall',minX:-.5,maxX:.5,minZ:-4,maxZ:6}];
const sealed=nav.route([-3,0,0],[3,0,0]);assert.equal(sealed.reachable,false);assert.equal(nav.step([-3,0,0],[3,0,0],.1).moving,false,'No endless running when a passage is sealed');
obstacles=[];assert.deepEqual(nav.step([0,0,0],[0,0,0],.1).position,[0,0,0]);
assert(nav.route([-3,0,0],[3,0,0],{extra:[{key:'other-cat',minX:-.2,maxX:.2,minZ:-.2,maxZ:.2}]}).points.length>2,'The companion leaves space around the other cat');assert.equal(nav.route([-3,0,0],[3,0,0]).points.length,2,'Per-cat clearance does not mutate room furniture');
console.log('Passed: kitten/adult clearance, corner continuity, projected targets, trapped-position recovery, intentional impacts, changed furniture and sealed passages.');
