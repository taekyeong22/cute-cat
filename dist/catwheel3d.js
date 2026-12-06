import {T} from './models3d.js?v=117';
import {applyRoomRunPose} from './poses3d.js?v=126';
export function catWheelAnchor(model){if(!model?.userData.catWheel)return null;model.updateWorldMatrix(true,true);const p=model.localToWorld(new T.Vector3(0,0,.04));p.y=0;return p.toArray();}
export function catWheelDropPoint(cat,model,point){
 if(!model?.userData.catWheel)return null;model.updateWorldMatrix(true,true);const p=model.worldToLocal(new T.Vector3(...point)),room=Math.max(.12,model.userData.catWheel.radius-.64*cat.userData.cat.shape.scale/model.scale.x-.10);p.x=Math.max(-room,Math.min(room,p.x));p.z=Math.max(-.08,Math.min(.08,p.z));p.y=0;const result=model.localToWorld(p);result.y=0;return result.toArray();
}
export function applyCatWheelPose(cat,model,time=0){
 applyRoomRunPose(cat,time*1.30);cat.rotation.y=model.rotation.y+Math.PI/2;const c=cat.userData.cat;c.head.rotation.x=-.03;
}
// The body rests on a fixed stance envelope; animated feet follow the belt.
// Using the highest animated paw to lift the whole cat made every stride shake it.
function wheelHeight(model,point){const wheel=model.userData.catWheel,p=model.worldToLocal(point.clone()),x=Math.max(-wheel.radius+.02,Math.min(wheel.radius-.02,p.x)),height=wheel.centerY-Math.sqrt(Math.max(.01,wheel.radius**2-x*x))+.016;return model.localToWorld(new T.Vector3(x,height,p.z)).y;}
export function placeCatOnWheel(cat,model,{previousY,dt=.04}={}){
 if(!model?.userData.catWheel)return false;model.updateWorldMatrix(true,true);cat.updateMatrixWorld(true);const q=cat.userData.cat.quad;let lift=-Infinity;
 for(const side of [-1,1])for(const z of [.59,-.38])for(const xEdge of [-.18,.18])for(const zEdge of [-.20,.20]){const p=q.root.localToWorld(new T.Vector3(side*.24+xEdge,0,z+zEdge));lift=Math.max(lift,wheelHeight(model,p)-p.y);}
 if(Number.isFinite(lift)){const wanted=cat.position.y+lift;cat.position.y=Number.isFinite(previousY)?Math.max(previousY-1.6*dt,Math.min(previousY+1.2*dt,wanted)):wanted;}cat.updateMatrixWorld(true);
 for(const [front,feet]of [[true,q.front],[false,q.back]])for(const f of feet){const swing=Math.max(0,f.paw.position.y-.11)*cat.scale.y,bounds=new T.Box3().setFromObject(f.paw,true);let top=-Infinity;for(const x of [bounds.min.x,bounds.max.x])for(const z of [bounds.min.z,bounds.max.z])top=Math.max(top,wheelHeight(model,new T.Vector3(x,0,z)));const p=f.paw.getWorldPosition(new T.Vector3());p.y+=top+swing-bounds.min.y;f.paw.position.copy(q.root.worldToLocal(p));const start=new T.Vector3(f.side*.23,front?.47:.33,front?.32:-.36),end=f.paw.position,delta=start.clone().sub(end),leg=front?f.upper:f.shin,radius=front?.125:.13;leg.position.copy(start).add(end).multiplyScalar(.5);leg.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());leg.scale.set(radius,delta.length()/2+.055,radius*1.10);}
 cat.updateMatrixWorld(true);return true;
}
export function animateCatWheel(model,dt,running=false){const wheel=model?.userData.catWheel;if(wheel&&running)wheel.rotor.rotation.z-=Math.max(0,Math.min(.06,dt))*2.25;}
