import * as T from './vendor/three.module.js';

export function catCoreBounds(cat){
 cat.updateMatrixWorld(true);const c=cat.userData.cat,q=c.quad?.root.visible?c.quad:null;
 return[c.head.children[0],...(q?[q.body,q.hips]:[c.skinParts[0]])].map(part=>new T.Box3().setFromObject(part,true));
}
// Navigation clearance must not grow/shrink with each footstep or head turn.
// Precise animated bounds are still used below for final contact correction.
export function roomCatObstacle(cat,clearance=0){const p=cat.userData.logicalPosition||cat.position,r=1.05*cat.userData.cat.shape.scale+clearance;return{key:'cat:'+cat.userData.familyId,minX:p.x-r,maxX:p.x+r,minZ:p.z-r,maxZ:p.z+r};}

// Resolve head AND body contact in every room activity, preserving each cat's size.
export function separateRoomCats(a,b,{dt=.04,fixedA=false,fixedB=false,preferredAxis=null,memory=null,canMove=()=>true,onMove=()=>{}}={}){
 const boxesA=catCoreBounds(a),boxesB=catCoreBounds(b),contacts=[];
 for(const x of boxesA)for(const y of boxesB)if(x.intersectsBox(y)&&Math.min(x.max.y,y.max.y)-Math.max(x.min.y,y.min.y)>.01)contacts.push([x,y]);
 if(!contacts.length){if(memory){memory.clearTime=(memory.clearTime||0)+dt;if(memory.clearTime>.25)memory.direction=null;}return false;}if(memory)memory.clearTime=0;if(fixedA&&fixedB)return false;
 const center=boxes=>boxes.reduce((r,p)=>r.union(p),new T.Box3()).getCenter(new T.Vector3()),direction=memory?b.position.clone().sub(a.position).setY(0):center(boxesB).sub(center(boxesA)).setY(0);if(memory?.direction)direction.copy(memory.direction);
 if(preferredAxis)direction.set(preferredAxis==='x'?Math.sign(direction.x)||1:0,0,preferredAxis==='z'?Math.sign(direction.z)||1:0);else if(direction.length()<.01)direction.set(1,0,0);direction.normalize();if(memory)memory.direction=direction.clone();
 let distance=0;for(const [x,y]of contacts){const px=Math.min(x.max.x,y.max.x)-Math.max(x.min.x,y.min.x),pz=Math.min(x.max.z,y.max.z)-Math.max(x.min.z,y.min.z);distance=Math.max(distance,Math.min(Math.abs(direction.x)>.001?(px+.012)/Math.abs(direction.x):Infinity,Math.abs(direction.z)>.001?(pz+.012)/Math.abs(direction.z):Infinity));}
 const limit=Math.min(distance,2.2*Math.max(0,Math.min(.06,dt))),weights=fixedA&&!fixedB?[0,1]:fixedB&&!fixedA?[1,0]:[.5,.5];let moved=false;
 // A cat pinned against a wall or furniture steps sideways instead of staying put;
 // otherwise the other cat is pushed back every frame and trembles in place.
 const plan=[[a,-1,weights[0]],[b,1,weights[1]]].map(([cat,sign,weight])=>{if(!weight)return null;const straight=direction.clone().multiplyScalar(sign*limit*weight),side=new T.Vector3(-straight.z,0,straight.x),toCenter=new T.Vector3(-cat.position.x,0,-cat.position.z);if(side.dot(toCenter)<0)side.negate();for(const offset of [straight,side,side.clone().negate()]){const next=cat.position.clone().add(offset);if(canMove(cat,next))return{cat,offset,next};}return null;});
 for(const step of plan)if(step){step.cat.position.copy(step.next);step.cat.updateMatrixWorld(true);onMove(step.cat,step.offset);moved=true;}
 return moved;
}
