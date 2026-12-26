import * as T from './vendor/three.module.js';
export function restSurface(object){return object?.userData?.isCatRestSurface?object:object?.getObjectByName('cat-rest-surface')||null;}
export function restBounds(object){const surface=restSurface(object);if(!surface)return null;surface.updateWorldMatrix(true,true);return new T.Box3().setFromObject(surface);}
export function restAnchor(object){const bounds=restBounds(object);if(!bounds)return null;const center=bounds.getCenter(new T.Vector3());return new T.Vector3(center.x,bounds.max.y,center.z);}
// Center the weight-bearing body on its pad using a neutral footprint, rather
// than recentering animated paws/head every frame (which causes visible sway).
export function centeredRestAnchor(cat,object,yaw=0){const anchor=restAnchor(object);if(!anchor)return null;const shift=.055*cat.userData.cat.shape.scale;anchor.x+=Math.sin(yaw)*shift;anchor.z+=Math.cos(yaw)*shift;return anchor;}
export function restFacingYaw(cat,point,preferred,bounds){
 const s=cat.userData.cat.shape.scale,candidates=[preferred,0,Math.PI/2,-Math.PI/2,Math.PI],fits=yaw=>{for(const x of [-.72*s,.72*s])for(const z of [-.72*s,1.06*s]){const px=point[0]+x*Math.cos(yaw)+z*Math.sin(yaw),pz=point[2]-x*Math.sin(yaw)+z*Math.cos(yaw);if(px<bounds.minX||px>bounds.maxX||pz<bounds.minZ||pz>bounds.maxZ)return false;}return true;};const valid=candidates.find(fits);if(valid!==undefined)return valid;const penalty=yaw=>{let value=0;for(const x of [-.72*s,.72*s])for(const z of [-.72*s,1.06*s]){const px=point[0]+x*Math.cos(yaw)+z*Math.sin(yaw),pz=point[2]-x*Math.sin(yaw)+z*Math.cos(yaw);value+=Math.max(0,bounds.minX-px,px-bounds.maxX)+Math.max(0,bounds.minZ-pz,pz-bounds.maxZ);}return value;};return candidates.sort((a,b)=>penalty(a)-penalty(b))[0];
}
// Keep the resting body over its seat while clearing raised backrests, rims
// and house walls. Cache the correction for this stay, so animated paws cannot
// pull the cat back and forth across the cushion.
export function fitRestingCat(cat,object,blockers=[]){
 const pad=restSurface(object),surface=restBounds(object);if(!pad||!surface)return false;cat.updateWorldMatrix(true,true);object.updateWorldMatrix(true,true);
 const c=cat.userData.cat,q=c.quad?.root.visible?c.quad:null,parts=[c.head.children[0],...(q?[q.body,q.hips]:[c.skinParts[0]])],boxes=parts.map(p=>new T.Box3().setFromObject(p,true)),solids=[];
 for(const root of [object,...blockers]){root.updateWorldMatrix(true,true);root.traverseVisible(n=>{if(!n.isMesh||n.name==='soft-contact-shadow')return;for(let p=n;p;p=p.parent)if(p===pad)return;const b=new T.Box3().setFromObject(n,true);if(b.max.y>surface.max.y+.09){if(root!==object){b.min.x-=.06;b.max.x+=.06;b.min.z-=.06;b.max.z+=.06;}solids.push(b);}});}
 if(!solids.length)return false;
 const previous=c.restFit?.object===object?c.restFit.offset:new T.Vector3(),base=cat.position.clone().sub(previous),body=boxes.slice(1).reduce((b,p)=>b.union(p),new T.Box3()).getCenter(new T.Vector3()).sub(previous),dir=new T.Vector3(0,0,1).applyAxisAngle(new T.Vector3(0,1,0),object.rotation.y);
 const score=offset=>{const shift=offset.clone().sub(previous);let overlap=0;for(const b of boxes)for(const obstacle of solids){const moved=b.clone().translate(shift);if(moved.intersectsBox(obstacle)){const x=Math.min(moved.max.x,obstacle.max.x)-Math.max(moved.min.x,obstacle.min.x),y=Math.min(moved.max.y,obstacle.max.y)-Math.max(moved.min.y,obstacle.min.y),z=Math.min(moved.max.z,obstacle.max.z)-Math.max(moved.min.z,obstacle.min.z);overlap+=Math.max(0,x)*Math.max(0,y)*Math.max(0,z);}}return overlap;};
 let chosen=previous.clone(),best=score(chosen);if(best<.00002){cat.position.copy(base).add(chosen);return false;}
 for(let step=0;step<=16;step++)for(const side of [0,-1,1]){const candidate=dir.clone().multiplyScalar(step*.045).add(new T.Vector3(dir.z,0,-dir.x).multiplyScalar(side*.055)),weight=body.clone().add(candidate);if(weight.x<surface.min.x-.10||weight.x>surface.max.x+.10||weight.z<surface.min.z-.10||weight.z>surface.max.z+.10)continue;const value=score(candidate);if(value<best-.000001){best=value;chosen=candidate;}if(best<.00002)break;}
 if(blockers.length&&best>=.00002)for(let step=1;step<=14;step++)for(const side of [-1,1])for(const forward of [0,.09,-.09]){const candidate=new T.Vector3(dir.z,0,-dir.x).multiplyScalar(side*step*.12).addScaledVector(dir,forward),weight=body.clone().add(candidate);if(weight.x<surface.min.x-.10||weight.x>surface.max.x+.10||weight.z<surface.min.z-.10||weight.z>surface.max.z+.10)continue;const value=score(candidate);if(value<best-.000001){best=value;chosen=candidate;}}
 const margin=chosen.clone().addScaledVector(dir,.05),weight=body.clone().add(margin);if(best<.00002&&weight.x>=surface.min.x-.10&&weight.x<=surface.max.x+.10&&weight.z>=surface.min.z-.10&&weight.z<=surface.max.z+.10&&score(margin)<.00002)chosen=margin;
 c.restFit={object,offset:chosen.clone()};cat.position.copy(base).add(chosen);cat.updateMatrixWorld(true);return chosen.distanceTo(previous)>.0001;
}
export function catContactBounds(cat){
 const c=cat.userData.cat,q=c.quad?.root.visible?c.quad:null,parts=q?[q.body,q.hips,c.head.children[0],...[...q.front,...q.back].filter(f=>f.paw.visible).map(f=>f.paw)]:[...c.feet,...c.skinParts.slice(0,2)],bounds=new T.Box3();// v108: the seated haunch base also rests on the seat
 // Core body proxies remain collidable when clothing hides the skin meshes.
 for(const part of parts)bounds.union(new T.Box3().setFromObject(part,!!(c.rolling||c.exactContact)));
 return bounds;
}
export function placeOnRestSurface(cat,object,clearance=.004){
 const surface=restBounds(object);if(!surface)return false;cat.updateMatrixWorld(true);const contact=catContactBounds(cat);if(contact.isEmpty())return false;
 cat.position.y+=surface.max.y+clearance-contact.min.y;cat.updateMatrixWorld(true);return true;
}
// Logical walking paths stay at y=0. Correct only the rendered pose to the
// actual floor/padded surface, and never pull an airborne cat down.
const groundRay=new T.Raycaster(),down=new T.Vector3(0,-1,0);
// Recompute contact after every toy rotation; its model origin is not its lowest point.
export function placeRoomToyOnGround(object,surfaces=[],clearance=.006,floorY=.0495){
 object.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(object),mid=bounds.getCenter(new T.Vector3());let top=floorY;
 for(const surface of surfaces){if(!surface)continue;surface.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(surface);if(bounds.max.x<b.min.x||bounds.min.x>b.max.x||bounds.max.z<b.min.z||bounds.min.z>b.max.z)continue;
  for(const [x,z]of [[mid.x,mid.z],[bounds.min.x,mid.z],[bounds.max.x,mid.z],[mid.x,bounds.min.z],[mid.x,bounds.max.z]]){groundRay.set(new T.Vector3(x,b.max.y+.5,z),down);const hit=groundRay.intersectObject(surface,true)[0];if(hit)top=Math.max(top,hit.point.y);}
 }
 if(bounds.isEmpty())return false;object.position.y+=top+clearance-bounds.min.y;object.updateMatrixWorld(true);return true;
}
export function placeOnGround(cat,surfaces=[],floorY=.0495,clearance=.006,walking=false,{previousY,dt=.04}={}){
 cat.updateMatrixWorld(true);const contact=catContactBounds(cat);if(contact.isEmpty())return false;
 const c=cat.userData.cat,q=c.quad?.root.visible?c.quad:null,allFeet=q?[...q.front,...q.back].filter(f=>f.paw.visible).map(f=>f.paw):c.feet,feet=walking||c.rolling?allFeet:allFeet.filter(f=>new T.Box3().setFromObject(f).min.y<=contact.min.y+.035*cat.scale.y);
 // A walking foot sweeps through its stride. Changing the ground probes with
 // every lifted paw makes the whole cat bounce between rug and floor height.
 const footprints=walking&&q?[-1,1].flatMap(side=>[.59,-.38].map(z=>new T.Box3(new T.Vector3(side*.24-.18,0,z-.30),new T.Vector3(side*.24+.18,0,z+.30)).applyMatrix4(cat.matrixWorld))):feet.map(f=>new T.Box3().setFromObject(f)),supportBounds=walking&&q?footprints.reduce((b,p)=>b.union(p),new T.Box3()):contact;let top=floorY;
 for(const surface of surfaces){
  if(!surface)continue;surface.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(surface);
  if(supportBounds.max.x<bounds.min.x||supportBounds.min.x>bounds.max.x||supportBounds.max.z<bounds.min.z||supportBounds.min.z>bounds.max.z)continue;
  for(const foot of footprints){
   const mid=foot.getCenter(new T.Vector3());
   for(const [x,z] of [[mid.x,mid.z],[foot.min.x,mid.z],[foot.max.x,mid.z],[mid.x,foot.min.z],[mid.x,foot.max.z]]){
    groundRay.set(new T.Vector3(x,bounds.max.y+.5,z),down);const hit=groundRay.intersectObject(surface,true)[0];if(hit)top=Math.max(top,hit.point.y);
   }
  }
 }
 // A stationary stance keeps its support plane while paws take turns lifting.
 const signature=surfaces.filter(Boolean).map(s=>s.uuid+':'+s.matrixWorld.elements.join(',')).join('|')+':'+floorY,held=cat.userData.groundStance;
 if(!walking&&!c.rolling){if(held&&held.signature===signature&&Math.hypot(cat.position.x-held.x,cat.position.z-held.z)<.025&&Math.abs(cat.rotation.y-held.yaw)<.04)top=held.top;else cat.userData.groundStance={signature,top,x:cat.position.x,z:cat.position.z,yaw:cat.rotation.y};}else cat.userData.groundStance=null;
 const lift=top+clearance-contact.min.y;if(lift<=0)return false;
 const wanted=cat.position.y+lift;cat.position.y=wanted;
 // Cross a rug edge with the body gradually, while the legs keep real contact.
 if(q&&!c.rolling&&Number.isFinite(previousY)&&Math.abs(wanted-previousY)<.18)cat.position.y=Math.max(previousY-.75*dt,Math.min(previousY+.75*dt,wanted));
 const footShift=(wanted-cat.position.y)/cat.scale.y;
 if(footShift)for(const [front,feet]of [[true,q.front],[false,q.back]])for(const f of feet){const leg=front?(c.grooming?.paw===f.paw&&q.groomForearm.visible?q.groomForearm:f.upper):f.shin,start=leg.position.clone().add(new T.Vector3(0,1,0).applyQuaternion(leg.quaternion).multiplyScalar(leg.scale.y-.055));f.paw.position.y+=footShift;const delta=start.sub(f.paw.position),radius=leg.scale.x;leg.position.copy(f.paw.position).addScaledVector(delta,.5);leg.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());leg.scale.set(radius,delta.length()/2+.055,radius*1.10);}
 cat.updateMatrixWorld(true);return true;
}
