import assert from 'node:assert/strict';
import {createCat} from '../dist/models3d.js';
import {resetCatPose,applyLoafPose,applySharedRestPose,applySharedPlayPose,applyCuddleSleepPose} from '../dist/poses3d.js';
import {chooseRoomDropTarget} from '../dist/room-drop-targets.js';
for(const level of [1,10,25,40,50]){
 const cat=createCat(level),c=cat.userData.cat,scale=cat.scale.clone();applyLoafPose(cat,0);const body=c.quad.body.scale.clone(),head=c.head.scale.clone();
 for(const pose of [applySharedRestPose,applySharedPlayPose,applyCuddleSleepPose]){resetCatPose(cat);pose(cat,1,-1);assert(cat.scale.equals(scale),'Root scale stays at the cat’s own age');assert(c.head.scale.equals(head),'Social contact never miniaturizes the head');assert(c.quad.body.scale.distanceTo(body)<.01,'Body keeps the normal loaf dimensions');}
}
const rect=(left,top,width,height)=>({left,top,width,height});
const candidates=[{action:'water',rect:rect(100,100,30,25)},{action:'rug',rect:rect(50,70,240,150)},{action:'bowl',rect:rect(170,100,30,25)},{action:'family-bowl:second',rect:rect(210,100,30,25)}];
assert.equal(chooseRoomDropTarget({x:145,y:112},candidates,{direct:'rug',catId:'first'}).action,'water','Nearby bowl wins over the rug beneath it');
assert.equal(chooseRoomDropTarget({x:218,y:112},candidates,{direct:'family-bowl:second',catId:'first'}).action,'bowl','Nearby drops respect bowl ownership');
assert.equal(chooseRoomDropTarget({x:218,y:112},candidates,{direct:'family-bowl:second',catId:'second'}).action,'family-bowl:second');
assert.equal(chooseRoomDropTarget({x:500,y:400},candidates),null,'Distant releases are not captured');
assert.equal(chooseRoomDropTarget({x:145,y:112},candidates,{direct:'water'}).action,'water','Direct furniture contact keeps priority');
console.log('Passed: normal head/body scale across five ages and shared poses, forgiving edge drops, rug priority, bowl ownership and distant release.');
