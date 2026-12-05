import {T,group,ball,sphere,line,mat,catSurfaceAnchor} from './models3d.js?v=117';

function makeVisual(cat){
 const c=cat.userData.cat,face=group(c.head);face.name='bath-annoyed-face';const eyeColor=['black','tuxedo'].includes(c.coat.id)?'#d1c28a':'#574d40';
 for(const side of [-1,1]){sphere(face,eyeColor,side*.27,.06,.49,.068,.026,.022);line(face,[[side*.35,.16,.48],[side*.20,.11,.51]],c.coat.whisker||'#9b7d61',.013);}
 line(face,[[-.09,-.26,.59],[0,-.23,.61],[.09,-.26,.59]],'#92705d',.010);face.visible=false;
 const zones=NyangBath.ZONES.map((zone,i)=>{const root=group(c.body),foam=group(root),drops=group(root);root.name='bath-zone-'+i;
  for(let j=0;j<6;j++){const a=j*2.4,r=j?.065:0;sphere(foam,j%2?'#fffdf3':'#edf1e7',Math.cos(a)*r,Math.sin(a)*r,.025+j%2*.025,.06+j%3*.012,.055+j%3*.010,.045);}
  for(let j=0;j<4;j++){const x=Math.sin(j*2.4)*.065,y=Math.cos(j*2.4)*.07;sphere(drops,'#a3c6cf',x,y,.025,.018,.032,.012);ball(drops,'#edf6ed',x-.005,y+.013,.038,.006);}
  root.visible=false;return{root,foam,drops,zone,base:null,paw:false};
 });
 const materials=new Map(),v={face,zones,materials,quad:null,active:false,dispose(){for(const [mesh,saved]of materials){if(mesh.material===saved.material)mesh.material=saved.original;saved.material.dispose();}materials.clear();}};c.bathVisual=v;return v;
}
function captureWetMaterials(cat,v){
 const c=cat.userData.cat,parts=[...c.skinParts,...c.frontLegs,...c.feet,c.head.children[0]],q=c.quad;if(q)parts.push(q.body,q.hips,q.neck,...q.front.flatMap(f=>[f.upper,f.paw]),...q.back.flatMap(f=>[f.thigh,f.shin,f.paw]));
 for(const tail of [c.tail,q?.tail,q?.loafTail])tail?.traverse(n=>{if(n.isMesh)parts.push(n);});
 for(const part of parts){if(!part?.isMesh||v.materials.has(part))continue;const original=part.material,material=original.clone();part.material=material;v.materials.set(part,{original,material,color:original.color.clone(),roughness:original.roughness});}
}
function positionZones(cat,v){
 const c=cat.userData.cat,q=c.quad?.root.visible?c.quad:null;if(v.quad===!!q)return;v.quad=!!q;cat.updateMatrixWorld(true);
 for(const [i,z]of v.zones.entries()){
  if(z.zone.area==='head'&&z.base)continue;
  z.paw=false;
  if(!q||z.zone.area==='head'){const parent=z.zone.area==='head'?c.head:c.torso,anchor=catSurfaceAnchor(cat,z.zone.area,z.zone.x,z.zone.y);parent.add(z.root);z.root.position.copy(anchor.position);z.root.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),anchor.normal);z.base=new T.Vector3(1,1,1);}
  else if(i>=6){const paw=q.front[i-6].paw;paw.add(z.root);z.root.position.set(0,0,1.02);z.root.rotation.set(0,0,0);z.base=new T.Vector3(1/paw.scale.x,1/paw.scale.y,1/paw.scale.z);z.paw=true;}
  else{q.spine.add(z.root);z.root.position.set(i===3?-.22:i===4?.22:0,.23,i===5?-.18:.25);z.root.rotation.set(-Math.PI/3,0,0);z.base=new T.Vector3(1,1,1);}
 }
}
export function updateBathCat(cat,bath,time=0,active=false){
 const c=cat.userData.cat;if(!active&&!c.bathVisual)return;const v=c.bathVisual||makeVisual(cat);v.active=active;v.face.visible=active;
 if(!active){v.zones.forEach(z=>z.root.visible=false);if(v.materials.size)v.dispose();return;}
 captureWetMaterials(cat,v);positionZones(cat,v);
 const wet=bath.zones.reduce((s,_,i)=>s+NyangBath.wet(bath,i),0)/bath.zones.length;
 for(const saved of v.materials.values()){saved.material.color.copy(saved.color).multiplyScalar(1-wet*.23);saved.material.roughness=saved.roughness*(1-wet)+.24*wet;}
 for(const [i,z]of v.zones.entries()){const foam=NyangBath.foam(bath,i),water=NyangBath.wet(bath,i);z.root.visible=foam>.002||water>.002;z.root.scale.copy(z.base);z.foam.visible=foam>.002;z.drops.visible=water>.002;z.foam.scale.setScalar(Math.sqrt(foam));z.drops.scale.setScalar(Math.sqrt(water));}
 c.eyes.visible=false;c.closed.visible=false;c.sad.visible=false;c.smile.visible=false;c.tongue.visible=false;
 const tail=c.quad?.root.visible?c.quad.tail:c.tail;tail.rotation.y=Math.sin(time*7)*.22;
}
export function bathScreenZones(cat,camera,canvas){
 const v=cat?.userData.cat.bathVisual;if(!v?.active)return[];cat.updateMatrixWorld(true);const r=canvas.getBoundingClientRect(),project=p=>{const n=p.clone().project(camera);return{x:r.left+(n.x+1)*r.width/2,y:r.top+(1-n.y)*r.height/2};};
 return v.zones.map((z,id)=>{const world=z.root.getWorldPosition(new T.Vector3()),center=project(world),edge=project(world.clone().add(new T.Vector3(.15,0,0)));return{id,...center,radius:Math.max(16,Math.min(38,Math.abs(edge.x-center.x)))};});
}
