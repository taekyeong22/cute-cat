import {T,group,sphere,line,mesh,mat,tool,photoFurColor} from './models3d.js?v=117';

export function nailPose(paw,digit){
 if(digit===4)return{x:paw.thumb*1.23,y:-.15,angle:paw.thumb*.36,span:.35};
 return{x:[-.68,-.23,.23,.68][digit],y:[.63,.85,.85,.63][digit],angle:(digit-1.5)*.045,span:.39};
}
export function nailPoint(pose,t){return new T.Vector3(pose.x+Math.sin(pose.angle)*pose.span*t-(pose.x>0?1:-1)*.09*t*t,pose.y+Math.cos(pose.angle)*pose.span*t,.25+Math.sin(t*Math.PI)*.045);}
function clawGeometry(pose,end=1,start=0){
 const positions=[],indices=[],rings=14,sides=9;
 for(let j=0;j<=rings;j++){const t=start+(end-start)*j/rings,p=nailPoint(pose,t),r=.055*Math.pow(Math.max(0,1-t),.7)+.014;for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2;positions.push(p.x+Math.cos(a)*r,p.y,p.z+Math.sin(a)*r);}}
 for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){const a=j*sides+i,b=j*sides+(i+1)%sides;indices.push(a,a+sides,b,b,a+sides,b+sides);}
 const tip=nailPoint(pose,end),index=positions.length/3;positions.push(...tip.toArray());for(let i=0;i<sides;i++)indices.push(rings*sides+i,index,rings*sides+(i+1)%sides);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
export function createNailGraphics({scene,camera,canvas,projectPoint,projectBounds,clearGroup}){
 const root=group(scene);root.name='nail-care-paw';root.visible=false;root.position.x=-.28;
 const clipper=tool('clippers');clipper.name='cat-nail-clippers';scene.add(clipper);clipper.visible=false;
 const guide=new T.Mesh(new T.RingGeometry(.17,.185,32),mat('#a4b49b',{side:T.DoubleSide,transparent:true,opacity:.6}));guide.name='clipper-alignment-guide';clipper.add(guide);guide.position.z=.14;
 let signature='',nails=[],bits=null,lastClip=null;
 const frontPlane=new T.Plane(new T.Vector3(0,0,1),-.41),ray=new T.Raycaster();
 function screen(point){return projectPoint(point,camera,canvas);}
 function rebuild(){
  while(root.children.length)clearGroup(root.children[0]);nails=[];bits=null;
  const paw=NyangNails.PAWS[nailPaw],coat=decorItem(state.decor.fur)?.furPalette||{},fur=coat.photoPattern?photoFurColor(coat,'body',.5,.85):coat.paws||coat.body||'#e8bd84',body=coat.photoPattern?fur:coat.body||fur;
  sphere(root,body,0,-1.08,-.02,.55,.60,.32);sphere(root,fur,0,-.38,0,.90,.83,.35);sphere(root,'#d7a29c',0,-.39,.335,.43,.32,.045);sphere(root,'#e1b1a6',-.24,-.21,.345,.24,.19,.035);sphere(root,'#e1b1a6',.24,-.21,.345,.24,.19,.035);
  for(let digit=0;digit<paw.count;digit++){
   const id=paw.offset+digit,pose=nailPose(paw,digit),toeY=digit===4?-.40:pose.y-.31,toeX=digit===4?paw.thumb*1.08:pose.x;
   sphere(root,fur,toeX,toeY,.03,digit===4?.27:.30,.36,.29);sphere(root,'#dbaba2',toeX,toeY-.045,.305,.13,.15,.035);
   const claw=mesh(root,clawGeometry(pose), '#f8ebcf');claw.name='cat-claw-'+id;
   const quick=group(root);quick.name='protected-nail-base-'+id;const quickPoints=Array.from({length:7},(_,i)=>{const t=.04+i*.035,p=nailPoint(pose,t);p.z+=.055*Math.pow(1-t,.7)+.016;return p.toArray();});line(quick,quickPoints,'#dfb7b0',.012);
   nails.push({id,pose,claw,quick,length:1});
  }
 }
 function resize(){const aspect=(canvas.clientWidth||1)/(canvas.clientHeight||1),height=Math.max(3.6,3.6/aspect);camera.left=-height*aspect/2;camera.right=height*aspect/2;camera.top=height/2;camera.bottom=-height/2;camera.position.set(0,.10,6);camera.lookAt(0,.10,0);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);}
 function syncTool(){
  const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(nailTool.x*2-1,1-nailTool.y*2),camera);const point=ray.ray.intersectPlane(frontPlane,new T.Vector3());if(point)clipper.position.copy(point);clipper.updateMatrixWorld(true);return r;
 }
 function geometry(){if(!root.visible)return null;syncTool();root.updateMatrixWorld(true);const jaw=screen(clipper.localToWorld(new T.Vector3())),edge=screen(clipper.localToWorld(new T.Vector3(.08,0,0)));return{jaw,radius:Math.hypot(edge.x-jaw.x,edge.y-jaw.y),nails:nails.map(n=>({id:n.id,samples:Array.from({length:25},(_,i)=>{const t=i/24*n.length,p=screen(root.localToWorld(nailPoint(n.pose,t)));return{x:p.x,y:p.y,t};})}))};}
 function activate(on){root.visible=on;clipper.visible=on;if(!on){canvas.parentElement?.classList.remove('nails-ready');return;}signature='';resize();}
 function update(ms){
  const sig=nailPaw+JSON.stringify([state.decor.fur,decorItem(state.decor.fur)?.furPalette]);if(sig!==signature){rebuild();signature=sig;}
  root.visible=true;clipper.visible=true;const now=Date.now();for(const n of nails){const length=NyangNails.length(state.nails.claws[n.id],now);if(Math.abs(length-n.length)>.0003){n.claw.geometry.dispose();n.claw.geometry=clawGeometry(n.pose,length);n.length=length;}}
  const r=syncTool(),target=NyangNails.aim(geometry(),state.nails,now);renderNailAlignment(target);guide.material=mat(target?.valid?'#86a970':'#a4b49b',{side:T.DoubleSide,transparent:true,opacity:target?.valid?.88:.40});
  const pulse=nailLastClip?Math.max(0,1-(ms-nailLastClip.at)/260):0;for(const [i,jaw]of clipper.userData.clippers.jaws.entries())jaw.position.x=(i?1:-1)*.065*(1-Math.sin(pulse*Math.PI));
  if(nailLastClip&&nailLastClip!==lastClip){lastClip=nailLastClip;if(bits)clearGroup(bits);const n=nails.find(n=>n.id===lastClip.id);if(n){bits=mesh(root,clawGeometry(n.pose,1,lastClip.cut),'#f8ebcf');bits.name='clipped-nail-tip';}}
  if(bits&&lastClip){const age=(ms-lastClip.at)/700;if(age>=1){clearGroup(bits);bits=null;}else{bits.position.set(.13*age,-age*age*1.2,.14*age);bits.rotation.z=age*.35;}}
  clipper.updateMatrixWorld(true);const b=projectBounds(clipper,camera,canvas),handle=document.querySelector('#nailClipperHandle');handle.style.left=`${b.x-r.x-9}px`;handle.style.top=`${b.y-r.y-9}px`;handle.style.width=`${b.width+18}px`;handle.style.height=`${b.height+18}px`;canvas.parentElement?.classList.add('nails-ready');
 }
 window.nyangNailView={geometry,hide:()=>activate(false),get debug(){return{...geometry(),paw:nailPaw,nails:nails.map(n=>({id:n.id,length:n.length,bounds:projectBounds(n.claw,camera,canvas).toJSON()}))};}};
 return{activate,update,resize};
}
