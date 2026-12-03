import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {fixture} from './room-motion-integration.test.mjs';
import {createRoomPathfinder} from '../dist/room-paths.js';
import {T} from '../dist/models3d.js';

// Snapshot from the real furnished room: bowl row, tray row, cushion, yarn and
// rotated mouse. Sparse single-furniture fixtures miss these closed pockets.
const {obstacles,bounds}=JSON.parse(fs.readFileSync(new URL('./fixtures/meal-room-geometry.json',import.meta.url)));
for(const age of [1,20,50])for(const id of ['first','second'])for(const start of [[-3,0,3],[3,0,3],[5,0,.8],[-2,0,-1],[0,0,.8],[-3,0,3.2164548459],[3.4274000143,0,3.076]]){
 const f=fixture('sofa',[age,age]),ctx=f.context,cat=f.actors.get(id),other=f.actors.get(id==='first'?'second':'first'),index=id==='first'?0:1;
 ctx.floorObstacles=()=>obstacles;ctx.roomWalkBounds=()=>bounds;ctx.roomPaths=createRoomPathfinder({getBounds:()=>bounds,getObstacles:()=>obstacles});cat.position.fromArray(start);cat.userData.logicalPosition.copy(cat.position);other.position.set(5,0,-2);other.userData.logicalPosition.copy(other.position);
 const meal={type:'kibble',phase:'approach',started:Date.now(),elapsed:0,duration:8000,gain:28,credited:0};f.data[index].meal=meal;const goal=ctx.eatingAnchor(cat,ctx.familyMealPoint(id),ctx.familyMealYaw(id));let ate=false,previous=cat.userData.logicalPosition.clone();
 for(let j=0;j<700&&f.data[index].meal;j++){const before=meal.elapsed;f.step(j*.04);assert(cat.userData.logicalPosition.distanceTo(previous)<.077,'Recovering a path must walk, not teleport');previous.copy(cat.userData.logicalPosition);if(meal.elapsed>before){ate=true;assert(cat.userData.logicalPosition.distanceTo(new T.Vector3(...goal))<.10,'Food only decreases at the actual bowl');}}
 assert(ate&&f.data[index].meal===null&&!f.data[index].bowlMeal,JSON.stringify({age,id,start,position:cat.userData.logicalPosition.toArray()}));
}
// Crossing routes to adjacent bowls must not push two approaching cats back
// toward the same corner, or let an inflated eating/grooming box seal a bowl.
for(const ages of [[1,50],[50,1],[50,50]])for(const reverse of [false,true]){
 const f=fixture('sofa',ages),ctx=f.context;ctx.drinkingCats=()=>['first','second'].map((id,i)=>({id,data:f.data[i]}));ctx.floorObstacles=()=>obstacles;ctx.roomWalkBounds=()=>bounds;ctx.roomPaths=createRoomPathfinder({getBounds:()=>bounds,getObstacles:()=>obstacles});const fed=new Set();
 for(const [id,cat]of f.actors){cat.position.set((id==='first')!==reverse?-3:3,0,3);cat.userData.logicalPosition.copy(cat.position);f.data[id==='first'?0:1].meal={type:'kibble',phase:'approach',started:Date.now(),elapsed:0,duration:8000,gain:28,credited:0};}
 for(let j=0;j<1000;j++){f.step(j*.04);ctx.finishAfterMealGroom();for(const [id,cat]of f.actors)if(ctx.familyCat(id).meal?.phase==='eat')fed.add(id);if(fed.size===2&&f.data.every(d=>!d.meal&&!d.afterMealGroom))break;}
 assert(fed.size===2&&f.data.every(d=>!d.meal&&!d.bowlMeal),JSON.stringify({ages,reverse,data:f.data.map(d=>({meal:d.meal,bowlMeal:d.bowlMeal,position:d.roomLocation.logicalPosition}))}));
}
// A genuinely sealed route cannot hold the game hostage. Keep the paid-for
// bowl and partial credit while clearing the active meal/care lock.
for(const id of ['first','second']){
 const f=fixture('sofa',[50,50]),ctx=f.context,cat=f.actors.get(id),index=id==='first'?0:1,wall={key:'sealed',minX:-.5,maxX:.5,minZ:-10,maxZ:10};ctx.floorObstacles=()=>[wall];ctx.roomPaths=createRoomPathfinder({getBounds:()=>bounds,getObstacles:()=>[wall]});cat.position.set(-2,0,2);cat.userData.logicalPosition.copy(cat.position);
 const meal={type:'fish',phase:'approach',started:Date.now(),elapsed:2000,duration:8000,gain:28,credited:7};f.data[index].meal=meal;let falselyArrived=false;for(let j=0;j<300;j++){f.step(j*.04);if(cat.userData.navigation?.reachable===false&&cat.userData.navigation?.arrived)falselyArrived=true;}
 assert(!falselyArrived,'An unreachable path is never an arrival');assert.equal(f.data[index].meal,null);assert.equal(f.data[index].bowlMeal,meal);assert.equal(meal.elapsed,2000);assert.equal(meal.credited,7);assert.equal(ctx.mealInBowl(id),meal,'The visible food stays in its own bowl');
 if(id==='first'){const source=fs.readFileSync(new URL('../dist/room-life.js',import.meta.url),'utf8'),line=source.split('\n').find(l=>l.startsWith('function roomLifeBusy('));vm.runInContext(line,ctx);assert.equal(ctx.roomLifeBusy(),false,'Normal room interactions are unlocked');}
 ctx.floorObstacles=()=>[];ctx.roomPaths=createRoomPathfinder({getBounds:()=>bounds,getObstacles:()=>[]});assert(ctx.resumeBowlMeal(id));assert.equal(f.data[index].meal.elapsed,2000);assert.equal(f.data[index].bowlMeal,null);
 for(let j=0;j<650&&f.data[index].meal;j++)f.step(12+j*.04);assert.equal(f.data[index].meal,null);assert(!f.data[index].bowlMeal,'Tapping the same bowl can complete the retained meal');
}
console.log('Passed: 42 actual-room meal approaches across positions/growth/owners; six crossing simultaneous meals; sealed route unlocks care with food and partial credit intact; retry completes without false arrival.');
