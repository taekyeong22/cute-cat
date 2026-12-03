import assert from 'node:assert/strict';
import {createRoomPathfinder} from '../dist/room-paths.js';
import {createCat} from '../dist/models3d.js';
import {applyLoafPose} from '../dist/poses3d.js';
import {catCoreBounds,separateRoomCats} from '../dist/room-contact.js';

// 1) A corner kept from a route planned elsewhere (e.g. before jumping off a bed)
// must not send the cat back behind itself.
{
 const bounds={minX:-4,maxX:4,minZ:-3,maxZ:3},obstacles=[{key:'bowl',minX:-.4,maxX:.4,minZ:.8,maxZ:1.4},{key:'bed',minX:-2.6,maxX:-1.9,minZ:1.3,maxZ:2.4}];
 const nav=createRoomPathfinder({getBounds:()=>bounds,getObstacles:()=>obstacles});
 // Stale plan: first corner far to the west, now behind the bed the cat just jumped off.
 const state={request:[2,0,1.1],goal:[2,0,1.1],points:[[-3,0,1.6],[-.6,0,1.6],[2,0,1.1]],staticKey:null,reachable:true};
 let p=[-1.5,0,1.9],traveled=0,west=0;
 for(let i=0;i<200;i++){const s=nav.follow(p,[2,0,1.1],.06,{radius:.3},state);if(s.position[0]<p[0]-.001)west+=p[0]-s.position[0];traveled+=Math.hypot(s.position[0]-p[0],s.position[2]-p[2]);p=s.position;if(s.arrived)break;}
 assert(Math.hypot(p[0]-2,p[2]-1.1)<.05,'Reaches the goal');
 assert(west<.05,`Never walks back to the stale corner (walked west ${west.toFixed(2)})`);
 assert(traveled<4.4,`Route stays short (${traveled.toFixed(2)})`);
}

// 2) A cat pinned against a wall must step sideways, so the other cat is not pushed back every frame.
{
 const a=createCat(30),b=createCat(30);applyLoafPose(a);applyLoafPose(b);
 a.position.set(0,0,0);b.position.set(.25,0,.02);
 const wallX=.3,canMove=(cat,next)=>cat!==b||next.x<=wallX; // b cannot move further east
 const overlaps=()=>catCoreBounds(a).some(x=>catCoreBounds(b).some(y=>x.intersectsBox(y)&&Math.min(x.max.y,y.max.y)-Math.max(x.min.y,y.min.y)>.01));
 let bMoved=0;
 for(let i=0;i<200&&overlaps();i++){const before=b.position.clone();separateRoomCats(a,b,{dt:.04,canMove});bMoved+=b.position.distanceTo(before);a.position.x=Math.min(a.position.x+.02,0);} // a keeps walking east
 assert(!overlaps(),'Contact is resolved even though one cat is against a wall');
 assert(bMoved>.05,'The pinned cat steps aside');
 assert(b.position.x<=wallX+1e-9,'The pinned cat never crosses the wall');
}
// 3) A target swaying in and out of furniture must not make the cat lurch to a far
// projected point and back every few frames (nearest edges blocked by a neighbour).
{
 const bounds={minX:-3,maxX:3,minZ:-3,maxZ:3},obstacles=[{key:'R',minX:-.8,maxX:-.56,minZ:1.6,maxZ:2.5},{key:'S',minX:-.36,maxX:.3,minZ:2.1,maxZ:2.5}];
 const nav=createRoomPathfinder({getBounds:()=>bounds,getObstacles:()=>obstacles});
 const state={};let p=[-.40,0,1.97],moved=0;
 for(let i=0;i<60;i++){const target=i%5===3?[-.49,0,2.03]:[-.40,0,1.95+.01*Math.sin(i)];const s=nav.follow(p,target,.1,{radius:.1,targetTolerance:.02},state);moved+=Math.hypot(s.position[0]-p[0],s.position[2]-p[2]);p=s.position;}
 assert(moved<.3,`No repeated lurch toward a far projected point (moved ${moved.toFixed(2)})`);
}
console.log('review motion regressions passed');
