import assert from 'node:assert/strict';
import {T,createCat} from '../dist/models3d.js';
import {resetCatPose,applyRoomRunPose} from '../dist/poses3d.js';
import {placeOnGround,catContactBounds} from '../dist/rest-surfaces.js';

const rug=new T.Mesh(new T.CylinderGeometry(1.62,1.62,.025,24));rug.scale.z=.76;rug.position.y=.113;
for(const level of [1,25,50])for(const fast of [false,true])for(const yaw of [0,Math.PI/2])for(const margin of [.58,.60,.64,.67]){
 const cat=createCat(level),edge=1.62*(yaw?1:.76)+margin*cat.scale.x,position=yaw?[edge,0,0]:[0,0,edge];let min=Infinity,max=-Infinity,pawMin=Infinity,pawMax=-Infinity;
 for(let i=0;i<180;i++){
  resetCatPose(cat);cat.position.fromArray(position);cat.rotation.y=yaw;applyRoomRunPose(cat,i/30,fast);placeOnGround(cat,[rug],.0495,.006,true);
  min=Math.min(min,cat.position.y);max=Math.max(max,cat.position.y);assert(catContactBounds(cat).min.y>=.05549,'Walking feet remain above the floor');
  const pawY=cat.userData.cat.quad.front[0].paw.position.y;pawMin=Math.min(pawMin,pawY);pawMax=Math.max(pawMax,pawY);
 }
 assert(max-min<.0001,`${level}/${fast}/${yaw}: foot phases cannot bounce the root between floor and rug heights`);
 assert(pawMax-pawMin>.10,'The stable support keeps the visible footstep animation');
}
console.log('Passed: stable body height at rug edges through 180 walking phases, kitten/adolescent/adult, both directions and both gait speeds; floor clearance and foot animation retained.');
