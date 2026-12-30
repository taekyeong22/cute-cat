import {EXTRA,T,group,mesh,catRoundMesh as plush,line,box,star,flower,cone,paintCalicoMesh,paintPhotoMesh} from './models3d.js?v=137';

// The same soft head, short rounded limbs and coat are used in every posture.
function ensureQuad(cat){
 const c=cat.userData.cat;if(c.quad)return c.quad;
 const root=group(c.body);root.name='cat-quadruped';
 const item=c.outfitItem,kind=item?.kind||'none',dressed=!['none','cape'].includes(kind),color=dressed?item.color:c.coat.body,rx=.35-c.baby*.025;
 const spine=group(root,0,.48,0),body=plush(spine,color,0,0,0,rx,.33,.55),hips=plush(root,color,0,.57,-.34,rx+.02,.33,.30),neck=plush(root,color,0,.59,.36,.25,.25,.27);
 if(!dressed&&!c.coat.photoPattern){plush(neck,c.coat.belly,0,-.03,.22,.17,.17,.055);if(c.coat.pattern==='calico')for(const p of [body,hips])paintCalicoMesh(p,c.coat,'body');}
 body.name='quad-body';hips.name='pat-rump';c.rump=hips;
 const front=[],back=[];
 for(const side of [-1,1]){
  const upper=plush(root,color,side*.23,.29,.43,.125,.20,.135),paw=plush(root,c.coat.paws,side*.24,.11,.61,.17,.11,.19);front.push({side,upper,paw});
  const thigh=plush(root,color,side*.23,.40,-.33,.21,.24,.23),shin=plush(root,c.coat.body,side*.24,.25,-.36,.13,.18,.14),foot=plush(root,c.coat.paws,side*.24,.11,-.38,.18,.11,.20);back.push({side,thigh,shin,paw:foot});
 }
 if(!dressed&&c.coat.photoPattern){paintPhotoMesh(body,c.coat,'body',{top:true});paintPhotoMesh(hips,c.coat,'body',{top:true,rect:[0,0,1,.40]});paintPhotoMesh(neck,c.coat,'body',{top:true,rect:[.1,.65,.8,.35]});}
 for(const f of [...front,...back])if(c.coat.photoPattern){const rect=[f.side<0?0:.65,0,.35,.30];paintPhotoMesh(f.paw,c.coat,'body',{rect});if(f.upper&&!dressed)paintPhotoMesh(f.upper,c.coat,'body',{rect:[rect[0],.2,.35,.5]});if(f.thigh&&!dressed)paintPhotoMesh(f.thigh,c.coat,'body',{rect:[rect[0],.05,.35,.4]});if(f.shin)paintPhotoMesh(f.shin,c.coat,'body',{rect});}
 const tail=group(root,0,.88,-.54);line(tail,[[0,0,0],[.02,.20,-.04],[.08,.43,.01],[.20,.55,.08],[.27,.49,.12]],c.coat.tail,.067);
 const wardrobe=group(spine);wardrobe.name='quad-outfit';const trim='#f6e9cd';
 if(kind==='tee'||kind==='bee')for(const z of [-.26,0,.26]){const f=Math.sqrt(1-(z/.61)**2);mesh(wardrobe,new T.TorusGeometry(1,.022,5,20),kind==='bee'?'#78644f':trim,0,0,z,(rx+.012)*f,.341*f,1);}
 if(kind==='hoodie'||kind==='raincoat'){const hood=mesh(wardrobe,new T.TorusGeometry(.25,.055,6,18),item.color,0,.09,.40);hood.scale.y=.85;}
 if(kind.startsWith('dress')){const skirt=mesh(wardrobe,new T.CylinderGeometry(rx+.04,rx+.14,.32,16,1,true),item.color,0,-.025,-.28);skirt.rotation.x=Math.PI/2;const bloom=flower(wardrobe,trim,.07);bloom.rotation.x=-Math.PI/2;bloom.position.set(.15,.33,.14);}
 if(kind==='cardigan')for(const z of [-.24,0,.24])plush(wardrobe,'#ba9c74',0,.337,z,.025,.014,.025);
 if(kind==='sailor'){for(const x of [-.17,.17]){const collar=box(wardrobe,trim,x,.23,.36,.27,.055,.21);collar.rotation.z=-x*.4;}}
 if(kind==='overalls'){box(wardrobe,'#7298b3',0,.342,-.14,.27,.035,.21);for(const x of [-.15,.15]){line(wardrobe,[[x,.32,-.24],[x,.33,.10],[x,.23,.39]],trim,.022);plush(wardrobe,'#e9cf7c',x,.347,.14,.028);}}
 if(kind==='pajama')for(const [x,z] of [[-.14,.12],[.15,-.18],[-.1,-.34]]){const s=star(wardrobe,'#f1d58c',.06);s.rotation.x=-Math.PI/2;s.position.set(x,.335,z);}
 if(['santasuit','treesuit','elfsuit'].includes(kind)){const gold='#e3c36f',red='#cf5e5c',fluff='#f8f2ea',topY=z=>.335*Math.sqrt(Math.max(.05,1-(z/.56)**2));
  if(kind!=='treesuit'){mesh(wardrobe,new T.TorusGeometry(1,.03,5,20),'#3f3532',0,0,-.08,rx+.014,.343,1);for(const x of [-1,1])box(wardrobe,gold,x*(rx+.03),0,-.08,.02,.08,.11);}
  if(kind==='santasuit'){mesh(wardrobe,new T.TorusGeometry(1,.06,5,20),fluff,0,0,-.47,(rx+.01)*.55,.34*.55,1);mesh(wardrobe,new T.TorusGeometry(1,.06,5,20),fluff,0,.0,.46,(rx+.01)*.5,.34*.5,1);}
  if(kind==='treesuit'){const pts=[];for(let i=0;i<=10;i++){const z=-.42+i*.084,x=(i%2?.17:-.17);pts.push([x,topY(z)+.012,z]);}line(wardrobe,pts,gold,.018);[[-.26,.12,'#d1605e'],[.27,-.1,'#e5c06c'],[-.27,-.26,'#8dbbe0'],[.25,.25,'#d1605e']].forEach(([x,z,cl])=>{plush(wardrobe,cl,x*(rx/.3),.12,z,.045,.045,.045);});const s=star(wardrobe,gold,.08);s.rotation.x=-Math.PI/2;s.position.set(0,topY(.3)+.02,.3);}
  if(kind==='elfsuit'){for(let i=0;i<10;i++){const a=i*Math.PI*2/10,x=Math.cos(a)*.27,y=Math.sin(a)*.27+.11,pt=cone(wardrobe,red,x,y,.4,.07,.16,3);pt.rotation.x=-Math.PI/2;if(y>.05)plush(wardrobe,gold,x*1.1,y*1.05,.3,.025,.025,.025);}}
 }
 const flat=c.gearBack.userData.lying?.(wardrobe);if(flat){flat.name='quad-back-gear';flat.position.set(0,-.05,-.08);flat.rotation.x=Math.PI/2;flat.scale.setScalar(.8);}
 EXTRA.outfit[kind]?.quad({w:wardrobe,rx,front,fur:c.coat.body,c:item.color});
 if(kind==='cape'){mesh(wardrobe,new T.SphereGeometry(1,20,14,0,Math.PI*2,0,Math.PI*.53),item.color,0,.025,-.03,rx+.07,.35,.59,{side:T.DoubleSide});const pin=star(wardrobe,'#e9ca7d',.08);pin.position.set(0,.22,.48);}
 c.poseRest={torsoScale:c.torso.scale.clone(),outfitScale:c.outfit.scale.clone(),head:c.head.position.clone(),headScale:c.head.scale.clone(),neck:c.gearNeck.position.clone(),back:c.gearBack.position.clone(),neckScale:c.gearNeck.scale.clone(),backScale:c.gearBack.scale.clone()};
 const loafTail=group(root);loafTail.name='loaf-curled-tail';line(loafTail,[[-.29,.07,-.35],[-.45,.07,-.18],[-.44,.07,.27],[-.22,.07,.46],[.1,.07,.43]],c.coat.tail,.065);loafTail.visible=false;
 const groomForearm=plush(root,c.coat.body,0,.4,.3,.085,.20,.085);groomForearm.name='groom-forearm';groomForearm.visible=false;
 c.quad={root,spine,body,hips,neck,front,back,tail,loafTail,groomForearm,wardrobe,rx,dressed};root.visible=false;return c.quad;
}
function showQuad(cat){const c=cat.userData.cat,q=ensureQuad(cat);q.root.visible=true;q.loafTail.visible=false;q.groomForearm.visible=false;q.tail.visible=true;for(const f of [...q.front,...q.back])for(const key of ['upper','thigh','shin','paw'])if(f[key])f[key].visible=true;for(const f of q.front){f.paw.scale.set(.17,.11,.19);f.paw.rotation.set(0,0,0);}for(const f of q.back){f.paw.scale.set(.18,.11,.20);f.paw.rotation.set(0,0,0);}q.body.scale.set(q.rx,.33,.55);q.wardrobe.scale.setScalar(1);c.torso.visible=false;c.outfit.visible=false;c.tail.visible=false;c.body.position.set(0,0,0);c.body.rotation.set(0,0,0);c.gearNeck.position.set(0,.60,.36);c.gearNeck.rotation.x=.1;c.gearNeck.scale.setScalar(.78);c.gearBack.position.set(0,.79,-.08);c.gearBack.rotation.x=-.2;c.gearBack.scale.setScalar(.8);if(c.gearBack.userData.flat)c.gearBack.userData.flat.visible=false;return q;}
function legBetween(part,start,end,r=.125){const delta=start.clone().sub(end);part.position.copy(start).add(end).multiplyScalar(.5);part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());part.scale.set(r,delta.length()/2+.055,r*1.10);}
function legs(q,feet,hipY){
 for(let i=0;i<q.front.length;i++){const f=q.front[i];f.paw.position.copy(feet[i]);legBetween(f.upper,new T.Vector3(f.side*.23,.47,.32),feet[i]);}
 for(const b of q.back){b.thigh.position.set(b.side*.23,hipY-.16,-.33);b.paw.position.set(b.side*.24,.11,-.38);legBetween(b.shin,new T.Vector3(b.side*.24,hipY-.24,-.36),b.paw.position,.13);}
}
// v126: the tongue comes out of the mouth. The mouth point is read once from the smile lines (head space, every growth stage),
// and the tongue hangs from it, tipped forward by tilt; its top stays tucked at the lip however long it gets.
export function catMouthAnchor(cat){const c=cat.userData?.cat||cat;if(c.mouthAnchor)return c.mouthAnchor;const b=new T.Box3(),m=new T.Matrix4();
 c.smile.traverse(n=>{if(!n.isMesh)return;m.identity();for(let o=n;o&&o!==c.head;o=o.parent){o.updateMatrix();m.premultiply(o.matrix);}n.geometry.computeBoundingBox();b.union(n.geometry.boundingBox.clone().applyMatrix4(m));});
 c.mouthAnchor=b.isEmpty()?new T.Vector3(0,-.24,.5):new T.Vector3(0,b.min.y+.004,b.max.z-.014);return c.mouthAnchor;}
export function placeTongue(cat,{x=0,length=.095,tilt=.45}={}){const c=cat.userData?.cat||cat,m=catMouthAnchor(c),r=Math.max(0,length-.018);
 c.tongue.position.set(m.x+x,m.y-Math.cos(tilt)*r,m.z+Math.sin(tilt)*r);c.tongue.rotation.set(-tilt,0,0);c.tongue.scale.y=length;}
export function resetCatPose(cat){const c=cat.userData.cat;if(c.gearBack.userData.flat)c.gearBack.userData.flat.visible=true;c.tail.rotation.z=0;c.body.position.set(0,0,0);c.body.rotation.set(0,0,0);c.wandGrab=null;c.rolling=c.exactContact=false;c.yawnMouth.visible=false;c.grooming=null;c.tongue.visible=false;placeTongue(cat);if(!c.poseRest)return;c.quad.root.visible=false;c.torso.scale.copy(c.poseRest.torsoScale);c.outfit.scale.copy(c.poseRest.outfitScale);c.torso.visible=true;c.outfit.visible=true;c.tail.visible=true;c.head.position.copy(c.poseRest.head);c.head.scale.copy(c.poseRest.headScale);c.head.rotation.set(0,0,0);c.gearNeck.position.copy(c.poseRest.neck);c.gearBack.position.copy(c.poseRest.back);for(const [gear,scale] of [[c.gearNeck,c.poseRest.neckScale],[c.gearBack,c.poseRest.backScale]]){gear.rotation.set(0,0,0);gear.scale.copy(scale);}}
export function applyPatPose(cat,pulse=0,time=0){
 const c=cat.userData.cat,q=showQuad(cat);cat.rotation.y=Math.PI*.78;
 q.spine.position.set(0,.53-pulse*.012,0);q.spine.rotation.set(.25,0,0);q.hips.position.set(0,.78-pulse*.022,-.34);q.hips.scale.set(q.rx+.02,.34-pulse*.012,.30);
 q.neck.position.set(0,.46,.39);q.neck.scale.set(.25,.24,.27);
 c.head.position.set(0,.74,.60);c.head.scale.copy(c.restHeadScale).multiplyScalar(.98);c.head.rotation.set(.02,-.32,.02*Math.sin(time*1.8));
 legs(q,q.front.map(f=>new T.Vector3(f.side*.24,.11,.63)),q.hips.position.y);
 q.tail.position.set(0,.99-pulse*.015,-.55);q.tail.rotation.set(-.06,Math.sin(time*1.7)*.10,Math.sin(time*2)*.04+pulse*.06);return q.hips;
}
export function applyPlayPose(cat,kind,time=0){
 const c=cat.userData.cat,q=showQuad(cat),scratching=kind==='scratcher',tunnel=kind==='tunnel';
 q.spine.position.set(0,.47+Math.sin(time*3)*.007,0);q.spine.rotation.set(.035+Math.sin(time*3)*.01,0,Math.sin(time*2)*.012);q.hips.position.set(0,.57,-.34);q.hips.scale.set(q.rx+.02,.33,.30);
 q.neck.position.set(0,.64,.35);q.neck.scale.set(.25,.26,.27);
 c.head.position.set(0,tunnel?.90:1.02,.44);c.head.scale.copy(c.restHeadScale).multiplyScalar(tunnel?.92:1);c.head.rotation.set(.05+Math.sin(time*2)*.028,Math.sin(time*1.7)*.06,Math.sin(time*2.2)*.02);
 const feet=q.front.map((f,i)=>{const wave=Math.sin(time*(scratching?7:4)+i*Math.PI),lift=Math.max(0,wave),reach=Math.max(0,Math.sin(time*(scratching?7:4)+i*Math.PI-.7));return new T.Vector3(f.side*(.24+(!scratching?.04*reach:0)),.11+lift*(scratching?.17:.14),.61+reach*(scratching?.13:.15));});
 legs(q,feet,q.hips.position.y);q.tail.position.set(0,.78,-.55);q.tail.rotation.set(.23,Math.sin(time*2.4)*.13,Math.sin(time*2)*.065);
 c.gearNeck.position.set(0,.69,.38);c.gearBack.position.set(0,.74,-.06);return {left:feet[0].clone(),right:feet[1].clone()};
}
export function applyScratchPose(cat,scratcher,time=0){
 applyPlayPose(cat,'scratcher',time);cat.updateWorldMatrix(true,true);scratcher.updateWorldMatrix(true,true);
 const c=cat.userData.cat,q=c.quad,board=new T.Box3().setFromObject(scratcher),face=new T.Box3().setFromObject(c.head.children[0]);
 // Lift the shoulders as well as the head, keeping even a kitten joined above the board.
 const lift=Math.max(0,(board.max.y+.035-face.min.y)/cat.scale.y);
 c.head.position.y+=lift;q.neck.position.y+=lift;q.spine.position.y+=lift*.5;q.spine.rotation.x=-Math.min(.2,lift*.3);
 c.gearNeck.position.y+=lift;c.gearBack.position.y+=lift*.5;cat.updateWorldMatrix(true,true);
 const ray=new T.Raycaster();
 for(const [i,f] of q.front.entries()){
  const p=f.paw.getWorldPosition(new T.Vector3());ray.set(new T.Vector3(p.x,board.max.y+.5,p.z),new T.Vector3(0,-1,0));
  const hit=ray.intersectObject(scratcher,true)[0];if(!hit)continue;
  p.y=hit.point.y+.11*cat.scale.y+.004+Math.max(0,Math.sin(time*7+i*Math.PI))*.065*cat.scale.y;
  f.paw.position.copy(q.root.worldToLocal(p));legBetween(f.upper,new T.Vector3(f.side*.23,.47+lift,.32),f.paw.position);
 }
 return q;
}
export function applySleepPose(cat){
 const c=cat.userData.cat,q=showQuad(cat);
 q.spine.position.set(0,.33,0);q.spine.rotation.set(0,0,0);q.hips.position.set(0,.33,-.28);q.hips.scale.set(q.rx+.02,.27,.29);
 q.neck.position.set(0,.35,.31);q.neck.scale.set(.23,.20,.22);
 c.head.position.set(0,.38,.52);c.head.scale.copy(c.restHeadScale).multiplyScalar(.82);c.head.rotation.set(.02,-.12,.10);
 legs(q,q.front.map(f=>new T.Vector3(f.side*.21,.09,.45)),q.hips.position.y);
 q.tail.position.set(0,.32,-.5);q.tail.rotation.set(1.35,.35,.05);
 c.gearNeck.position.set(0,.37,.40);c.gearBack.position.set(0,.52,-.10);
 return q;
}
export function applyLoafPose(cat,time=0,sleeping=false){
 const c=cat.userData.cat,q=showQuad(cat),breath=Math.sin(time*(sleeping?1.3:1.8))*.004;
 q.spine.position.set(0,.30+breath,0);q.spine.rotation.set(0,0,0);q.body.scale.set(q.rx+.015,.30+breath,.49);q.wardrobe.scale.set((q.rx+.015)/q.rx,(.30+breath)/.33,.49/.55);q.hips.position.set(0,.31,-.25);q.hips.scale.set(q.rx+.02,.28,.29);
 q.neck.position.set(0,.57,.35);q.neck.scale.set(.24,.21,.25);c.head.position.set(0,.89+breath,.45);c.head.scale.copy(c.restHeadScale);c.head.rotation.set(sleeping?.04:0,sleeping?-.06:0,0);
 for(const f of q.front){f.upper.visible=false;f.paw.position.set(f.side*.12,.105,.30);f.paw.scale.set(.10,.075,.12);}
 for(const f of q.back){f.thigh.visible=false;f.shin.visible=false;f.paw.visible=false;}
 q.tail.visible=false;q.loafTail.visible=true;c.gearNeck.position.set(0,.58,.38);c.gearBack.position.set(0,.63,-.07);
 if(sleeping){c.eyes.visible=false;c.closed.visible=true;c.sad.visible=false;}return q;
}
export function applyLiePose(cat,time=0){
 const c=cat.userData.cat,q=showQuad(cat);q.spine.position.set(0,.32,0);q.spine.rotation.set(0,0,.15);q.hips.position.set(0,.32,-.28);q.hips.scale.set(q.rx+.02,.27,.29);q.neck.position.set(0,.49,.35);q.neck.scale.set(.25,.23,.27);
 c.head.position.set(0,.79,.51);c.head.scale.copy(c.restHeadScale);c.head.rotation.set(.04,0,.14);legs(q,q.front.map((f,i)=>new T.Vector3(f.side*.21,.11,.64+i*.06)),.37);q.tail.position.set(0,.34,-.5);q.tail.rotation.set(1.3,.35,.05);c.gearNeck.position.set(0,.48,.39);c.gearBack.position.set(0,.57,-.09);return q;
}
export function applySideLiePose(cat,time=0,side=1,amount=1){
 applyLiePose(cat,time);const c=cat.userData.cat,pivot=new T.Vector3(0,.40,0);c.body.rotation.z=side*Math.PI*.43*Math.max(0,Math.min(1,amount));c.body.position.copy(pivot).sub(pivot.clone().applyEuler(c.body.rotation));c.head.rotation.z=-side*.03;c.rolling=true;
 c.eyes.visible=false;c.closed.visible=true;c.sad.visible=false;c.smile.visible=true;c.quad.spine.position.y+=Math.sin(time*1.7)*.002;return c.quad;
}
export function applyStretchPose(cat,amount=1){
 const c=cat.userData.cat,q=showQuad(cat),p=Math.max(0,Math.min(1,amount));q.spine.position.set(0,.46-p*.03,0);q.spine.rotation.set(p*.23,0,0);q.hips.position.set(0,.57+p*.20,-.34);q.hips.scale.set(q.rx+.02,.33,.30);
 q.neck.position.set(0,.64-p*.15,.35+p*.16);q.neck.scale.set(.25,.26,.29);c.head.position.set(0,1.02-p*.21,.44+p*.27);c.head.scale.copy(c.restHeadScale);c.head.rotation.set(-p*.10,0,0);legs(q,q.front.map(f=>new T.Vector3(f.side*.24,.11,.61+p*.28)),q.hips.position.y);q.tail.position.set(0,.78+p*.24,-.55);q.tail.rotation.set(.05,0,p*.13);c.gearNeck.position.set(0,.69-p*.15,.38+p*.16);c.gearBack.position.set(0,.74,-.06);return q;
}
// Small attentive motions keep pauses alive without changing the resting anchor.
export function applyRoomAwakePose(cat,time=0,sad=false){
 const c=cat.userData.cat,t=time+c.shape.scale*7+(cat.userData.familyId==='second'?3.7:0);
 c.head.rotation.y+=Math.sin(t*.72)*Math.sin(t*.31)*.17;c.head.rotation.x+=Math.sin(t*1.05)*.025;c.head.rotation.z+=Math.sin(t*.57)*.02;
 if(!sad)c.eyes.scale.y=t%4.7<.17?.12:1;
 if(!c.quad?.root.visible)c.tail.rotation.y=Math.sin(t*.85)*.16;
}
export function applyRoomJumpPose(cat,phase,progress,time=0){
 applyRoomRunPose(cat,phase==='approach'?time:0);const c=cat.userData.cat,q=c.quad,p=Math.max(0,Math.min(1,progress));
 if(phase==='crouch'||phase==='land'){const squeeze=phase==='crouch'?Math.sin(p*Math.PI/2):Math.sin(p*Math.PI)*.65;q.spine.position.y-=squeeze*.10;q.hips.position.y-=squeeze*.08;q.neck.position.y-=squeeze*.08;c.head.position.y-=squeeze*.08;c.head.rotation.x=-squeeze*.06;}
 if(phase==='jump'){const reach=Math.sin(p*Math.PI);c.head.rotation.x=-reach*.12;q.spine.rotation.x=-reach*.07;for(const f of q.front){f.paw.position.y+=reach*.14;f.paw.position.z+=reach*.10;legBetween(f.upper,new T.Vector3(f.side*.23,.47,.32),f.paw.position,.125);}}
 return q;
}
const roomPoseParts=c=>[c.body,c.head,c.gearNeck,c.gearBack,...(c.quad?.root.visible?[c.quad.spine,c.quad.body,c.quad.hips,c.quad.neck,c.quad.wardrobe,...c.quad.front.flatMap(f=>[f.upper,f.paw]),...c.quad.back.flatMap(f=>[f.thigh,f.shin,f.paw])]:[])];
export function captureRoomPose(cat){const c=cat.userData.cat;return{quad:!!c.quad?.root.visible,loafTail:!!c.quad?.loafTail.visible,parts:roomPoseParts(c).map(p=>({position:p.position.clone(),quaternion:p.quaternion.clone(),scale:p.scale.clone(),visible:p.visible}))};}
export function blendRoomPose(cat,from,amount){
 const c=cat.userData.cat;if(!from)return;const p=Math.max(0,Math.min(1,amount)),quad=!!c.quad?.root.visible;
 roomPoseParts(c).forEach((part,i)=>{const old=from.parts[i];if(!old||i>=4&&from.quad!==quad||i===0&&from.quad!==quad)return;part.position.lerp(old.position,1-p);part.quaternion.slerpQuaternions(old.quaternion,part.quaternion.clone(),p);part.scale.lerp(old.scale,1-p);});
 if(quad&&!from.quad&&p<1){const neck=c.quad.neck;neck.position.y=(c.head.position.y+.42)/2;neck.scale.y=Math.max(neck.scale.y,(c.head.position.y-.42)/2+.14);}
 if(!quad&&c.poseRest){const ratio=Math.min(1,Math.max(.35,(c.head.position.y-.35)/(c.poseRest.head.y-.35)));c.torso.scale.y=c.poseRest.torsoScale.y*ratio;c.outfit.scale.y=c.poseRest.outfitScale.y*ratio;}
}

// v131: sitting and lying are two different body models. The sitting body first sinks under the head, then the lying
// body takes over in a matching crouch and slides its front paws out. Getting up plays the same path backwards.
// c.exactContact tells rest-surfaces.js to measure the tilted body itself, not a box around it, so the paws do not float.
export const SETTLE_TIME=.9;
const SETTLE_SWAP=.5,ease=(v,a=0,b=1)=>{const x=Math.max(0,Math.min(1,(v-a)/(b-a)));return x*x*(3-2*x);};
export function settlesDown(cat,from){
 const c=cat.userData.cat,quad=!!c.quad?.root.visible;if(!from||!c.quad||from.quad===quad)return false;
 const a=from.parts[1].position.y,b=c.head.position.y,low=quad?b:a;return low<.95&&(quad?a:b)-low>.05;
}
export function settleRoomPose(cat,from,amount){
 const c=cat.userData.cat,q=c.quad,down=!!q?.root.visible;if(!from||!q||from.quad===down)return blendRoomPose(cat,from,amount);
 const p=Math.max(0,Math.min(1,amount));if(p>=1)return;const k=down?p:1-p,now=captureRoomPose(cat),sit=down?from:now,low=down?now:from,lying=k>=SETTLE_SWAP;
 if(lying&&!down){showQuad(cat);q.tail.visible=!low.loafTail;q.loafTail.visible=low.loafTail;}
 if(!lying){q.root.visible=false;c.torso.visible=c.outfit.visible=c.tail.visible=true;if(c.gearBack.userData.flat)c.gearBack.userData.flat.visible=true;}
 const parts=roomPoseParts(c),mix=(i,v)=>{const a=sit.parts[i],b=low.parts[i],o=parts[i];o.position.lerpVectors(a.position,b.position,v);o.quaternion.slerpQuaternions(a.quaternion,b.quaternion,v);o.scale.lerpVectors(a.scale,b.scale,v);};
 const e=ease(k);mix(0,ease(k,SETTLE_SWAP));for(const i of [1,2,3])mix(i,e);
 // The nose dips while the weight goes down and comes back up at the end.
 c.head.position.z=sit.parts[1].position.z+(low.parts[1].position.z-sit.parts[1].position.z)*ease(k,.15,.95);c.head.rotation.x+=Math.sin(Math.PI*k)*(down?.16:.10);
 if(!lying){const ratio=Math.min(1,Math.max(.35,(c.head.position.y-.35)/(c.poseRest.head.y-.35)));c.torso.scale.y=c.poseRest.torsoScale.y*ratio;c.outfit.scale.y=c.poseRest.outfitScale.y*ratio;c.tail.rotation.z=.55*ease(k,0,SETTLE_SWAP);}
 else{
  c.exactContact=true;const j=ease(k,SETTLE_SWAP),up=1-j;for(let i=4;i<parts.length;i++){const b=low.parts[i],o=parts[i];o.position.copy(b.position);o.quaternion.copy(b.quaternion);o.scale.copy(b.scale);o.visible=b.visible;}
  q.spine.rotation.x-=.42*up;q.spine.position.y+=.09*up;q.hips.position.y+=.02*up;
  for(const f of q.front){if(c.grooming?.paw===f.paw)continue;const rest=f.paw.position.z,bent=Math.min(rest,.40);f.paw.position.z=rest+(bent-rest)*up;f.paw.position.y+=Math.sin(Math.PI*j)*.035;if(f.upper.visible)legBetween(f.upper,new T.Vector3(f.side*.23,.36+.12*up,.26),f.paw.position);}
  const top=c.head.position.y-.12,chest=q.spine.position.y+.10;q.neck.position.y=Math.max(low.parts[7].position.y,(top+chest)/2);q.neck.position.z=low.parts[7].position.z+(c.head.position.z-low.parts[1].position.z)*.6;q.neck.scale.y=Math.max(low.parts[7].scale.y,(top-chest)/2+.12);
 }
 if(k>.36&&k<.72&&c.eyes.visible){c.eyes.visible=false;c.closed.visible=true;}
}
export function applyRoomIdlePose(cat,kind,progress,time=0,resting=false,sad=false){
 const c=cat.userData.cat,p=Math.max(0,Math.min(1,progress)),pulse=Math.sin(p*Math.PI);
 if(kind==='roll')applyRollPose(cat,p,time);
 else if(kind==='groom')applyGroomPose(cat,p,time,sad);
 else if(kind==='loaf')applyLoafPose(cat,time);
 else if(kind==='lie'){applyLiePose(cat,time);c.exactContact=true;}
 else if(kind==='stretch')applyStretchPose(cat,pulse);
 else if(kind==='happySway'){c.body.rotation.z=Math.sin(p*Math.PI*4)*.10*pulse;c.head.rotation.z=-Math.sin(p*Math.PI*4)*.05*pulse;if(!sad){c.eyes.visible=false;c.closed.visible=true;c.smile.visible=true;}}
 else if(kind==='yawn'){if(resting)applyLoafPose(cat,time);c.head.rotation.x=-pulse*.16;c.yawnMouth.visible=pulse>.12;c.yawnMouth.scale.y=.25+pulse*.75;c.smile.visible=pulse<.12&&!sad;c.eyes.visible=pulse<.12&&!sad;c.closed.visible=pulse>=.12;c.sad.visible=pulse<.12&&sad;}
 return c.quad;
}
export function applyRollPose(cat,progress=0,time=0){
 applyLiePose(cat,time);const c=cat.userData.cat,q=c.quad,p=Math.max(0,Math.min(1,progress)),angle=Math.sin(p*Math.PI*4)*1.35*Math.sin(Math.min(1,p*5)*Math.PI/2)*Math.sin(Math.min(1,(1-p)*5)*Math.PI/2),pivot=new T.Vector3(0,.43,0);
 c.rolling=true;c.body.rotation.set(0,0,angle);c.body.position.copy(pivot).sub(pivot.clone().applyEuler(c.body.rotation));c.head.rotation.z=-Math.sin(time*2)*.035;
 for(const [i,f]of q.front.entries()){f.paw.position.set(f.side*.18,.34+Math.max(0,Math.sin(time*5+i*Math.PI))*.06,.60);legBetween(f.upper,new T.Vector3(f.side*.23,.47,.32),f.paw.position);}
 for(const b of q.back){b.paw.position.set(b.side*.18,.30,-.38);legBetween(b.shin,new T.Vector3(b.side*.24,.33,-.36),b.paw.position,.13);}
 c.eyes.visible=false;c.closed.visible=true;c.sad.visible=false;c.smile.visible=true;return q;
}
function feedingReach(cat,pitch=.38){const scale=cat.userData.cat.restHeadScale;return(.45+.60*scale.z*Math.cos(pitch)-.30*scale.y*Math.sin(pitch))*cat.userData.cat.shape.scale;}
export function drinkingAnchor(cat,point=[.25,0,2.72],yaw=0,pitch=.38){const distance=Math.max(feedingReach(cat,pitch),.49*cat.userData.cat.shape.scale+.48);return[point[0]-Math.sin(yaw)*distance,0,point[2]-Math.cos(yaw)*distance];}
export function applyDrinkPose(cat,time=0,waterHeight=.235,pitch=.38){
 const c=cat.userData.cat,q=applyLoafPose(cat,time),head=c.head,surface=Math.max(.27,waterHeight);head.rotation.set(pitch+Math.sin(time*8)*.025,0,0);const mouth=new T.Vector3(0,-.3,.60).multiply(head.scale).applyEuler(head.rotation);
 const realMouth=catMouthAnchor(c).clone().multiply(head.scale).applyEuler(head.rotation);
 head.position.set(0,(surface+.025-cat.position.y)/cat.scale.y-mouth.y,.45+mouth.z-realMouth.z);// v126: lean so the real mouth (not a point in front of it) is over the bowl.// v107: reaching up to the bowl lifts the chest on straight front legs instead of stretching a long neck.
 const lift=Math.max(0,head.position.y-.89)*.9,neckBase=.42+lift;if(lift>0){q.spine.position.y+=lift*.5;q.spine.rotation.x=-Math.atan2(lift*.5,.55);for(const f of q.front){const paw=new T.Vector3(f.side*.13,.105,.38);f.upper.visible=true;f.paw.position.copy(paw);f.paw.scale.set(.12,.09,.14);legBetween(f.upper,new T.Vector3(f.side*.2,.42+lift*.85,.3),paw,.1);}}q.neck.position.set(0,(head.position.y+neckBase)/2,.35);q.neck.scale.set(.25,Math.max(.22,(head.position.y-neckBase)/2+.14),.25);c.gearNeck.position.set(0,head.position.y-.25,.38);
 c.tongue.visible=Math.sin(time*12)>.05;// v126: the tongue hangs from the mouth; at each lap it reaches just under the actual water line, at every age and water level.
 const tilt=1.0,m=catMouthAnchor(c),dir=new T.Vector3(0,-Math.cos(tilt),Math.sin(tilt)),at=v=>v.clone().multiply(head.scale).applyEuler(head.rotation).y,
  mouthY=head.position.y+at(m),down=at(dir),target=(waterHeight-.02-cat.position.y)/cat.scale.y,reach=Math.max(.06,((target-mouthY)/down+.018)/2);
 placeTongue(cat,{length:reach*Math.min(1,.45+.65*Math.max(0,Math.sin(time*12))),tilt});c.eyes.visible=false;c.closed.visible=true;c.sad.visible=false;return q;
}
// The bowl's outer rim is .36 wide in radius. Keep tucked paws and torso
// behind it; the muzzle reaches the near edge of the food, not its center.
export function eatingAnchor(cat,point=[1.65,0,2.70],yaw=0){const distance=Math.max(feedingReach(cat),.49*cat.userData.cat.shape.scale+.45);return[point[0]-Math.sin(yaw)*distance,0,point[2]-Math.cos(yaw)*distance];}
export function afterMealGroomAnchor(cat,point,yaw=0){const distance=1.35*cat.userData.cat.shape.scale+.48;return[point[0]-Math.sin(yaw)*distance,0,point[2]-Math.cos(yaw)*distance];}
export function applyMealRetreatPose(cat,time=0){const q=applyLoafPose(cat,time);for(const [i,f]of q.front.entries()){const wave=Math.sin(time*11+i*Math.PI);f.upper.visible=true;f.paw.position.y+=Math.max(0,wave)*.035;f.paw.position.z+=Math.cos(time*11+i*Math.PI)*.035;legBetween(f.upper,new T.Vector3(f.side*.23,.43,.28),f.paw.position,.10);}for(const [i,b]of q.back.entries()){b.shin.visible=true;b.paw.visible=true;b.paw.position.set(b.side*.20,.09+Math.max(0,Math.sin(time*11+i*Math.PI))*.035,-.31);legBetween(b.shin,new T.Vector3(b.side*.22,.30,-.23),b.paw.position,.10);}return q;}
export function litterAnchor(cat,point,scale=1){return [point[0],point[1]+.30*scale,point[2]-.20*scale];}
export function applyLitterPose(cat,target,progress=null,time=0){
 const c=cat.userData.cat,q=applyLoafPose(cat,time),covering=progress!==null;
 q.spine.position.set(0,.35,0);q.spine.rotation.set(0,0,0);q.body.scale.set(q.rx,.29,.38);q.wardrobe.scale.set(1,.29/.33,.38/.55);
 q.hips.position.set(0,.35,-.23);q.hips.scale.set(q.rx,.28,.26);
 c.head.position.set(0,.88,.30);c.head.rotation.set(covering?.18:.03,0,0);
 q.neck.position.set(0,.55,.24);q.neck.scale.set(.25,.25,.24);
 q.loafTail.visible=false;q.tail.visible=true;q.tail.rotation.set(-.45,0,0);
 for(const b of q.back){for(const key of ['thigh','shin','paw'])if(b[key])b[key].visible=true;b.thigh.position.set(b.side*.22,.28,-.22);b.paw.position.set(b.side*.23,.105,-.25);legBetween(b.shin,new T.Vector3(b.side*.22,.30,-.23),b.paw.position,.12);}
 const stroke=Math.min(3,Math.floor((progress||0)*4)),phase=((progress||0)*4)%1;
 cat.updateMatrixWorld(true);const point=q.root.worldToLocal(new T.Vector3(...target));
 for(const [i,f]of q.front.entries()){
  f.upper.visible=true;f.paw.scale.set(.14,.10,.15);const rest=new T.Vector3(f.side*.21,.105,.34);f.paw.position.copy(rest);
  if(covering&&i===stroke%2){const reach=Math.sin(Math.min(1,phase/.22)*Math.PI/2)*(1-Math.max(0,(phase-.86)/.14)),rake=point.clone();rake.x+=f.side*.07;rake.z+=.16-phase*.26;rake.y=.11+Math.sin(Math.min(1,phase/.30)*Math.PI)*.15;f.paw.position.lerp(rake,reach);}
  legBetween(f.upper,new T.Vector3(f.side*.21,.43,.19),f.paw.position,.115);
 }
 c.gearNeck.position.set(0,.55,.27);c.gearBack.position.set(0,.64,-.05);return q;
}
export function applyEatPose(cat,food='kibble',time=0){
 const wet=food==='wet',q=applyDrinkPose(cat,time*(wet ? .90 : .72),.38),c=cat.userData.cat,chew=Math.sin(time*(wet?7:9));
 c.head.position.y+=chew*.006;c.head.rotation.z=wet?0:Math.sin(time*4.5)*.012;c.gearNeck.position.y+=chew*.006;
 c.tongue.visible=wet?Math.sin(time*10)>.15:food==='fish'&&Math.sin(time*7)>.82;c.smile.visible=true;return q;
}
export function applyGroomPose(cat,progress,time=0,sad=false,headLift=0,pawArc=0){
 const c=cat.userData.cat,q=applyLoafPose(cat,time),p=Math.max(0,Math.min(1,progress)),cycle=p*2,phase=cycle%1,side=cycle<1?-1:1,lick=phase<.44,blend=Math.min(1,p/.07,(1-p)/.07,phase/.07,(1-phase)/.07),paw=q.front.find(f=>f.side===side),u=Math.max(0,(phase-.44)/.56);
 c.head.rotation.set(lick?.10+Math.sin(phase*36)*.018:.04,side*.10,lick?-side*.035:-side*.025);
 c.head.position.y+=headLift;// v108: lifting the head over the bowl raises the chest on straight legs, the neck keeps its loaf length
 if(headLift>0){q.spine.position.y+=headLift*.5;q.spine.rotation.x=-Math.atan2(headLift*.5,.55);q.neck.position.y+=headLift*.9;q.neck.scale.y+=headLift*.08;q.hips.position.y+=headLift*.12;}c.gearNeck.position.y+=headLift;
 const x=lick?side*.12:side*(.43-.14*Math.sin(u*Math.PI)),y=lick?-.40:-.15+Math.sin(u*Math.PI)*.47,z=lick?.62:.5*Math.sqrt(Math.max(.08,1-(x/(.68+c.baby*.025))**2-(y/(.56+c.baby*.035))**2))+.07;
 const localTarget=new T.Vector3(x,y,z);if(!lick)localTarget.lerp(new T.Vector3(side*.12,-.40,.62),1-Math.min(1,u/.16));
 cat.updateMatrixWorld(true);const target=q.root.worldToLocal(c.head.localToWorld(localTarget)),rest=new T.Vector3(side*.12,.105,.30),shoulder=new T.Vector3(side*.23,.43+Math.max(0,headLift)*.85,.28);paw.paw.position.copy(rest).lerp(target,blend);paw.paw.position.y+=Math.sin(blend*Math.PI)*pawArc;paw.paw.scale.set(.115,.105,.14);paw.upper.visible=true;
 if(!lick&&blend>.15){const elbow=q.root.worldToLocal(c.head.localToWorld(new T.Vector3(side*.63,-.35,.55))).lerp(shoulder,1-blend);legBetween(paw.upper,shoulder,elbow,.10);q.groomForearm.visible=true;legBetween(q.groomForearm,elbow,paw.paw.position,.085);}else legBetween(paw.upper,shoulder,paw.paw.position,.10);
 if(headLift>0)for(const f of q.front)if(f!==paw){const p=new T.Vector3(f.side*.13,.105,.36);f.upper.visible=true;f.paw.position.copy(p);legBetween(f.upper,new T.Vector3(f.side*.2,.42+headLift*.85,.3),p,.1);}
 c.tongue.visible=lick&&blend>.7&&Math.sin(phase*44)>.05;placeTongue(cat,{x:side*.025,length:.095*(.42+Math.max(0,Math.sin(phase*44))*.35),tilt:.55});
 if(!sad){c.eyes.visible=false;c.closed.visible=true;c.sad.visible=false;c.smile.visible=true;}c.grooming={phase:lick?'lick':'wipe',side,paw:paw.paw};return q;
}
export function applyPostMealGroomPose(cat,progress,time=0,bowlTop=.34,groundY=.0555){const c=cat.userData.cat,lift=Math.max(0,(bowlTop+.03-groundY)/c.shape.scale-(.89-.68*c.restHeadScale.y));return applyGroomPose(cat,progress,time,false,lift,.22/c.shape.scale);}
export function applyKneadPose(cat,time=0){resetCatPose(cat);const c=cat.userData.cat;c.body.rotation.set(.10,0,0);c.feet.forEach((f,i)=>f.position.y=.12+Math.sin(time*5+i*Math.PI)*.035);return c;}
export function bugWithinReach(cat,target){const from=cat.userData.logicalPosition||cat.position;return from.y<.20&&Math.hypot(from.x-target[0],from.z-target[2])<1.28*cat.userData.cat.shape.scale+.06;}
export function applyBugHuntPose(cat,target,swat=0,time=0){
 applyPlayPose(cat,'mouse',0);const c=cat.userData.cat,q=c.quad,p=bugWithinReach(cat,target)?Math.max(0,Math.min(1,swat)):0;q.spine.position.y=.43;q.hips.position.y=.53;q.neck.position.set(0,.58,.38);c.head.position.set(0,.93,.46);c.head.rotation.set(.25+Math.sin(time*4)*.015,0,0);
 for(const f of q.front){f.paw.position.set(f.side*.24,.11,.61);legBetween(f.upper,new T.Vector3(f.side*.23,.43,.32),f.paw.position);}
 if(p>0){cat.updateMatrixWorld(true);const point=q.root.worldToLocal(new T.Vector3(target[0],cat.position.y+.11*cat.scale.y,target[2])),paw=q.front[1],shoulder=new T.Vector3(paw.side*.23,.43,.32),reach=Math.sin(p*Math.PI);point.sub(shoulder).clampLength(0,.85).add(shoulder);paw.paw.position.lerp(point,reach);paw.paw.position.y+=Math.max(0,Math.sin(p*Math.PI*2))*.28;paw.paw.position.sub(shoulder).clampLength(0,.85).add(shoulder);legBetween(paw.upper,shoulder,paw.paw.position);}
 return q;
}
export function animateRoomToy(obj,kind,time=0,active=false,away=null){
 if(!obj)return;const data=obj.userData;if(!data.playRest)data.playRest={position:obj.position.clone(),rotation:obj.rotation.clone()};obj.position.copy(data.playRest.position);obj.rotation.copy(data.playRest.rotation);
 if(data.core){data.core.rotation.set(0,0,0);}
 if(data.spring)data.spring.rotation.set(0,0,0);
 if(!active)return;
 const roll=(.5+.5*Math.sin(time*2.4))*.1,direction=away||new T.Vector3(-.85,0,.53);
 if(kind==='yarn'){obj.position.addScaledVector(direction,roll);if(data.core)data.core.rotation.set(Math.sin(time*2.4)*.65,0,Math.sin(time*2.4)*.35);}
 else if(kind==='mouse'){obj.position.addScaledVector(direction,roll);obj.position.y+=Math.max(0,Math.sin(time*4))*.035;obj.rotation.y+=Math.sin(time*2.4)*.22;}
 else if(kind==='tunnel'){obj.rotation.z+=Math.sin(time*6)*.012;obj.position.y+=Math.abs(Math.sin(time*3))*.008;}
 else if(kind==='scratcher'){obj.rotation.x+=Math.sin(time*7)*.006;}
 else if(kind==='balltrack'&&data.runner)data.runner.rotation.y=time*3;
 else if(kind==='springtoy'&&data.spring){data.spring.rotation.x=Math.sin(time*6)*.20;data.spring.rotation.z=Math.sin(time*4)*.22;}
 else if(kind==='gingerman'){obj.rotation.y+=Math.sin(time*5)*.25;obj.position.y+=Math.abs(Math.sin(time*5))*.04;}else if(kind==='plushfish'){obj.rotation.z+=Math.sin(time*6)*.20;obj.position.y+=Math.abs(Math.sin(time*5))*.05;}
 else if(kind==='featherball'||kind==='rattleball'){obj.position.addScaledVector(direction,roll);if(data.core){data.core.rotation.y=time*2.4;data.core.rotation.z=Math.sin(time*5)*.10;}obj.position.y+=Math.max(0,Math.sin(time*4))*.035;}
 else if(kind==='kickerbunny'){obj.rotation.z+=Math.sin(time*5)*.15;obj.position.addScaledVector(direction,roll*.6);obj.position.y+=Math.abs(Math.sin(time*6))*.025;}
}

export function applyRoomRunPose(cat,time=0,fast=false){
 applyPlayPose(cat,'mouse',0);const c=cat.userData.cat,q=c.quad,rate=fast?17:9,bob=Math.sin(time*rate*2)*.012;
 q.spine.position.y+=bob;c.head.position.y+=bob;c.gearNeck.position.y+=bob;c.gearBack.position.y+=bob;
 for(const [i,f] of q.front.entries()){const wave=Math.sin(time*rate+i*Math.PI),p=new T.Vector3(f.side*.24,.11+Math.max(0,wave)*.14,.59+wave*.12);f.paw.position.copy(p);legBetween(f.upper,new T.Vector3(f.side*.23,.47,.32),p);}
 for(const [i,b] of q.back.entries()){const wave=Math.sin(time*rate+i*Math.PI+Math.PI),p=new T.Vector3(b.side*.24,.11+Math.max(0,wave)*.12,-.38-wave*.10);b.paw.position.copy(p);legBetween(b.shin,new T.Vector3(b.side*.24,.33,-.36),p,.13);}
 c.head.rotation.y=Math.sin(time*2)*.045;return q;
}
export function applyRoomPushPose(cat,pulse=0,lift=.30){
 applyPlayPose(cat,'mouse',0);const q=cat.userData.cat.quad,f=q.front[1],p=new T.Vector3(f.side*.24,.11+Math.sin(Math.PI*Math.min(1,pulse))*lift,.57+Math.min(1,pulse)*.44);
 f.paw.position.copy(p);legBetween(f.upper,new T.Vector3(f.side*.23,.47,.32),p);cat.userData.cat.head.rotation.x=.07;return f.paw;
}
export function applyWandCatchPose(cat,target,progress=0,time=0){
 applyPlayPose(cat,'mouse',0);const c=cat.userData.cat,q=c.quad,p=Math.max(0,Math.min(1,progress)),ease=n=>{const v=Math.max(0,Math.min(1,n));return v*v*(3-2*v);};
 const reach=ease(p/.28),release=ease((p-.76)/.24),engage=reach*(1-release),clasp=ease((p-.20)/.12)*(1-release),windup=Math.sin(Math.min(1,p/.28)*Math.PI);
 q.spine.position.set(0,.46-windup*.045+clasp*.015,0);q.spine.rotation.set(-clasp*.045,0,0);q.hips.position.set(0,.55-windup*.025,-.34);
 q.neck.position.set(0,.64+engage*.09+clasp*.02,.35-engage*.05);q.neck.scale.set(.25,.26+engage*.04,.27);
 c.head.position.set(0,1.02+(.12+c.baby*.13)*engage+clasp*.025,.44-engage*.14-clasp*.025);c.head.scale.copy(c.restHeadScale).multiplyScalar(1-engage*.04);c.head.rotation.set(.10+clasp*.065,0,-Math.sin(time*3)*.015*clasp);
 c.gearNeck.position.set(0,.69+engage*.05,.38-engage*.05);c.gearBack.position.set(0,.74+clasp*.01,-.06);
 cat.updateWorldMatrix(true,true);const point=q.root.worldToLocal(new T.Vector3(...target));point.set(Math.max(-.35,Math.min(.35,point.x)),Math.max(.14,Math.min(1.05,point.y)),Math.max(.60,Math.min(1.18,point.z)));
 const spread=.17+.075/cat.scale.x+.20*(1-clasp);
 for(const f of q.front){const rest=new T.Vector3(f.side*.24,.11,.61),grip=point.clone();grip.x+=f.side*spread;grip.z-=.015;f.paw.position.copy(rest).lerp(grip,engage);f.paw.position.y+=Math.sin(Math.min(1,p/.30)*Math.PI)*.13*(1-release);f.paw.rotation.z=-f.side*clasp*.10;legBetween(f.upper,new T.Vector3(f.side*.23,.49,.32),f.paw.position);}
 for(const b of q.back){b.thigh.position.set(b.side*.23,q.hips.position.y-.16,-.33);b.paw.position.set(b.side*.24,.11,-.38);legBetween(b.shin,new T.Vector3(b.side*.24,q.hips.position.y-.24,-.36),b.paw.position,.13);}
 q.tail.rotation.set(.23,Math.sin(time*5)*.12,0);c.eyes.visible=clasp<.75;c.closed.visible=clasp>=.75;c.sad.visible=false;c.smile.visible=true;
 c.wandGrab={progress:p,holding:p>=.32&&p<=.76,target:[...target]};return q;
}
export function applyRoomCarryPose(cat,time=0,cushion=false){
 const q=applyRoomRunPose(cat,time);const c=cat.userData.cat;c.head.position.y=cushion?.66:.86;c.head.rotation.x=cushion?.12:.04;q.neck.position.y=cushion?.52:.60;c.gearNeck.position.y=cushion?.57:.65;return q;
}
export function applyFamilyGroomPose(cat,elapsed=0,role=0,time=0){
 const c=cat.userData.cat,q=applyLoafPose(cat,time),turn=Math.floor(elapsed/2)%2,licking=turn===role,pulse=Math.max(0,Math.sin(elapsed*9));
 c.head.rotation.set(licking?-.08+Math.sin(elapsed*9)*.035:.08,0,licking?-.035:.07);c.head.position.z+=licking?.035:0;
 c.tongue.visible=licking&&pulse>.15;placeTongue(cat,{length:.095*(.5+pulse*.45),tilt:.8});c.eyes.visible=false;c.closed.visible=true;c.sad.visible=false;c.smile.visible=true;
 q.spine.position.y+=Math.sin(elapsed*2)*.004;return q;
}
export function applyFamilyPawPose(cat,elapsed=0,role=0,feisty=false,time=0){
 const phase=(elapsed*(feisty?1.1:.85)+role*.5)%1,pulse=phase<.5?Math.sin(phase*Math.PI*2):0;applyRoomPushPose(cat,pulse,feisty?.38:.26);const c=cat.userData.cat;c.body.rotation.z=Math.sin(elapsed*5+role*Math.PI)*.025;c.head.rotation.z=-pulse*.055;
 c.eyes.visible=phase>.12;c.closed.visible=phase<=.12;c.sad.visible=false;c.smile.visible=!feisty;return c.quad;
}

export function applyPerchPose(cat,time,key){
 const c=cat.userData.cat;if(c.perchKey!==key){c.perchKey=key;c.perchSince=time;}
 const elapsed=Math.max(0,time-c.perchSince),slot=Math.floor(elapsed/8)%4,p=(elapsed%8)/8,kind=['groom','yawn','happySway','loaf'][slot];
 applyLoafPose(cat,time);applyRoomIdlePose(cat,kind,p,time,true,false);cat.userData.perchAction=kind;
}

export function applyCuddleSleepPose(cat,time=0,side=-1){
 const q=applyLoafPose(cat,time,true),c=cat.userData.cat;for(const f of q.front)f.paw.position.x-=side*.10;c.head.rotation.set(.06,-side*.08,side*.06);c.eyes.visible=false;c.sad.visible=false;c.closed.visible=true;c.smile.visible=true;return q;
}

export function applySharedRestPose(cat,time=0,side=-1,sleeping=false){
 const q=sleeping?applyCuddleSleepPose(cat,time,side):applyLoafPose(cat,time),c=cat.userData.cat;if(!sleeping){c.head.rotation.z=side*Math.sin(time*1.3)*.025;c.eyes.visible=Math.sin(time*.7+side)>.15;c.closed.visible=!c.eyes.visible;c.sad.visible=false;c.smile.visible=true;}return q;
}
export function applySharedPlayPose(cat,time=0,side=-1){
 const q=applySharedRestPose(cat,time,side,false);for(const [i,f]of q.front.entries()){f.upper.visible=true;f.paw.position.set(f.side*.14,.10,.38+Math.max(0,Math.sin(time*4+side*Math.PI+i*Math.PI))*.17);legBetween(f.upper,new T.Vector3(f.side*.19,.39,.16),f.paw.position,.10);}return q;
}
export function applyFamilyToyPose(cat,time=0,role=-1,kind='toyplay',phase=0,gap=1){
 applyPlayPose(cat,kind==='ballpass'?'rattleball':'mouse',time*.65);const c=cat.userData.cat,q=c.quad;
 const turn=Math.floor(phase/2.6)%2,ownTurn=(role<0?0:1)===turn,p=(phase%2.6)/2.6,pulse=ownTurn?Math.sin(Math.min(1,p/.35)*Math.PI):0;
 const f=kind==='toyplay'?q.front.find(f=>f.side===-role):q.front[0];
 f.paw.position.set(kind==='toyplay'?-role*Math.min(.78,gap/(2*c.shape.scale))*.82:f.side*.22,.11+Math.max(0,pulse)*.10,(kind==='ballpass'?.75:.62)+Math.max(0,pulse)*(kind==='ballpass'?.35:.27));
 legBetween(f.upper,new T.Vector3(f.side*.23,.47,.32),f.paw.position,.125);c.head.rotation.y=kind==='toyplay'?-role*.10:Math.sin(phase*.8)*.045;c.head.rotation.x=.05+Math.max(0,pulse)*.035;
 c.eyes.visible=Math.sin(time*.8)>.05;c.closed.visible=!c.eyes.visible;c.sad.visible=false;c.smile.visible=true;return q;
}
