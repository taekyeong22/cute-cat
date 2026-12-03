import assert from 'node:assert/strict';
import {roomHidingSpots,chooseRoomHidingSpot,prepareRoomAmbush} from '../dist/room-hiding.js';
import {createRoomPathfinder,pointInRoomObstacle,roomSegmentBlocked} from '../dist/room-paths.js';

const bounds={minX:-6,maxX:7,minZ:-5,maxZ:6};
let objects=[{key:'bed',minX:-3,maxX:-1.6,minZ:-1,maxZ:.4},{key:'tower',minX:2,maxX:3.4,minZ:-.7,maxZ:.7},{key:'toy',minX:-.3,maxX:.3,minZ:1.2,maxZ:1.8},{key:'plant',minX:4.2,maxX:4.7,minZ:1,maxZ:1.5}];
const navigation=createRoomPathfinder({getBounds:()=>bounds,getObstacles:()=>objects}),from=[0,0,3.7];
for(const radius of [.42,.58]){
 const spots=roomHidingSpots(objects,{from,viewer:[0,0,10],radius,navigation,bounds});
 assert.equal(new Set(spots.map(s=>s.key)).size,objects.length,'Every reachable placed object can supply a hiding place, including small props');
 for(const spot of spots){
  const padded=objects.map(o=>({...o,minX:o.minX-radius,maxX:o.maxX+radius,minZ:o.minZ-radius,maxZ:o.maxZ+radius}));
  assert(padded.every(o=>!pointInRoomObstacle(spot.position,o)),'Hiding never puts the cat inside furniture');
  const path=navigation.route(from,spot.position,{radius});assert(path.reachable);
  for(let i=1;i<path.points.length;i++)assert(padded.every(o=>!roomSegmentBlocked(path.points[i-1],path.points[i],o)),'The approach goes around all furniture');
 }
 const selected=new Set();for(let i=0;i<100;i++)selected.add(chooseRoomHidingSpot(spots,null,()=>i/100).key);
 assert.equal(selected.size,objects.length,'Random choice covers object identities instead of weighting a fixed hiding location');
 assert.notEqual(chooseRoomHidingSpot(spots,'bed',()=>0).key,'bed','Consecutive escapes prefer another object');
 const plan=prepareRoomAmbush(spots,{from,otherFrom:[1,0,3.5],radius,otherRadius:.58,navigation,bounds,random:()=>.35});
 assert(plan,'A reachable hiding/pass-by/pop-out sequence can be prepared');
 assert(plan.duration>plan.approachDuration+plan.passDuration,'There is time for the surprised reaction');
 assert(Math.hypot(plan.triggerPosition[0]-plan.popPosition[0],plan.triggerPosition[2]-plan.popPosition[2])>radius+.58,'Popping out leaves room for the other cat');
}
const before=roomHidingSpots(objects,{from,navigation,bounds}).filter(s=>s.key==='toy');
objects=objects.map(o=>o.key==='toy'?{...o,minX:o.minX+1.1,maxX:o.maxX+1.1}:o);
const after=roomHidingSpots(objects,{from,navigation,bounds}).filter(s=>s.key==='toy');
assert(after.length&&before.every(a=>after.every(b=>Math.hypot(a.position[0]-b.position[0],a.position[2]-b.position[2])>.1)),'Moving a prop moves its hiding locations');
assert.equal(chooseRoomHidingSpot([]),null);assert.equal(prepareRoomAmbush([],{from,otherFrom:from}),null);
assert.deepEqual(roomHidingSpots([{key:'bad',minX:NaN,maxX:1,minZ:0,maxZ:1}]),[]);
console.log('Passed: random hiding behind all reachable objects, kitten/adult clearance, obstacle-safe paths, moved-prop locations, alternating escape choices and reachable ambush geometry.');
