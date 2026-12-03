import assert from 'node:assert/strict';
import {continuousCatStep,continuousCatYaw} from '../dist/cat-motion.js';
let point=[0,0,0];
for(let i=0;i<600;i++){
 const target=[Math.sin(i*2)*30,i%2?4:0,Math.cos(i*3)*30],next=continuousCatStep(point,target,.04,{speed:2});
 assert(Math.hypot(next[0]-point[0],next[2]-point[2])<=.080001,'A route change cannot teleport the cat sideways');
 assert(Math.abs(next[1]-point[1])<=.128001,'Floor and perch transitions have bounded vertical movement');point=next;
}
const resumed=continuousCatStep([0,0,0],[100,100,100],8,{speed:2});assert(Math.hypot(resumed[0],resumed[2])<=.120001,'Resuming a background tab cannot cause a large jump');
assert.deepEqual(continuousCatStep([1,2,3],[30,20,10],0),[1,2,3]);
const yaw=continuousCatYaw(Math.PI-.01,-Math.PI+.01,.04);assert(Math.abs(yaw-(Math.PI-.01))<.021,'Turns cross the angle boundary by the shortest route');assert(Math.abs(continuousCatYaw(0,Math.PI,.04))<=.160001,'Sudden direction changes turn gradually');
console.log('Passed: abrupt route changes, bounded floor/perch movement, tab resume and smooth shortest-angle turns.');
