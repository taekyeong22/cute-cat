import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,createCat,objectModel} from '../dist/models3d.js';
import * as poses from '../dist/poses3d.js';
import * as surfaces from '../dist/rest-surfaces.js';
import * as motion from '../dist/cat-motion.js';
import * as wheel from '../dist/catwheel3d.js';
import {separateRoomCats,roomCatObstacle,catCoreBounds} from '../dist/room-contact.js';
import {createRoomPathfinder} from '../dist/room-paths.js';

// Exercise the production render/update functions without a WebGL renderer or user storage.
const source=fs.readFileSync(new URL('../dist/scene3d.js',import.meta.url),'utf8'),start=source.indexOf('function otherRoomCatObstacles('),end=source.indexOf('let catHotspot=',start);
assert(start>=0&&end>start);
const noop=()=>{},bounds={minX:-5,maxX:7,minZ:-3.5,maxZ:5};
function fixture(kind='sofa',levels=[1,50]){
 let now=Date.now();const baseTime=now;const ids=['first','second'],actors=new Map(ids.map((id,i)=>{const a=createCat(levels[i]);a.userData.familyId=id;a.position.set(i?5.5:-2,0,2.8);a.userData.logicalPosition=a.position.clone();return[id,a];}));
 const data=ids.map((id,i)=>({name:id,full:80,joy:80,clean:80,energy:80,sleeping:false,decor:{furniture:kind},roomLocation:{logicalPosition:actors.get(id).position.toArray()}})),furniture=objectModel(kind);furniture.position.set(2.5,0,-.7);if(kind==='catwheel')furniture.scale.setScalar(1.12);
 const obstacles=()=>{const b=new T.Box3().setFromObject(furniture);return[{key:'furniture',minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z}];},navigation=createRoomPathfinder({getBounds:()=>bounds,getObstacles:obstacles});
 const context=vm.createContext({Date:class extends Date{static now(){return now;}},stopRoomMovement:()=>{data[0].roomMotion=null;},nextRoomActivity:0,T,...poses,...surfaces,...motion,...wheel,separateRoomCats,roomCatObstacle,catCoreBounds,catActors:actors,roomPaths:navigation,floorObstacles:obstacles,roomWalkBounds:()=>bounds,getCatActor:id=>actors.get(id),familyCat:id=>data[ids.indexOf(id)],familyCount:()=>2,familyMealPoint:id=>[id==='first'?1.45:2.70,0,2.70],familyMealYaw:()=>0,waterSurfaceHeight:()=>.235,markDrinkingArrival:id=>{const d=data[ids.indexOf(id)].drinking;if(d?.phase==='approach'){d.phase='drink';d.started=Date.now();}},GROOM_AFTER_MS:6800,renderMeal:noop,save:noop,commit:noop,say:noop,sound:noop,queueLitterVisit:noop,clamp:n=>Math.max(0,Math.min(100,n)),beginAfterMealGroom:id=>{data[ids.indexOf(id)].afterMealGroom={started:Date.now(),duration:6800,position:actors.get(id).position.toArray(),yaw:0,retreating:true};},markAfterMealGroomArrival:id=>{const g=data[ids.indexOf(id)].afterMealGroom;if(g?.retreating){g.retreating=false;g.started=Date.now();}},activeCatId:()=> 'first',familyWardrobe:d=>d.decor,decorItem:()=>({kind}),decorExtraAppearance:()=>({}),familyModels:()=>({furniture,actors:[...actors.values()]}),state:Object.assign(data[0],{decor:{furniture:kind},family:{cats:ids.map(id=>({id}))}}),roomPlayOwnerId:()=> 'first',roomPlayGraphics:{plan:()=>null,sharedTarget:()=>null,lightPosition:()=>null,syncCarry:noop,pose:(cat,f,t)=>f.pose==='toilet-sniff'?poses.applyLoafPose(cat,t):poses.applyRoomRunPose(cat,t,true)},familyGraphics:{plan:()=>null},registerCat:noop,familyToiletPoint:id=>[id==='first'?3.95:5.45,.03,1.95],finishLitterRefusal:id=>{data[ids.indexOf(id)].roomMotion=null;},continueRoomActions:noop,roomCat:null,catPosition:null,activeRestModel:null,previewDecor:null,careMode:null,dentalActive:false,churuActive:false,catCarry:null,reduced:false,familyPair:null,catAntic:null,wandPlay:null,roomMovement:null,furnitureModel:furniture,bedModel:null,secondBedModel:null,secondTowerModel:null,shelfModel:null,wallShelfModel:null,windowSill:null,cushionModel:null,yarnModel:null,toyModel:null,groundSurfaces:[],toiletModels:{},targets:{home:[0,0,1],furniture:[2.5,1,-.7]},document:{querySelector:()=>({classList:{contains:()=>false}})},updateBathCat:noop,roomCatActors:actors,lampLight:{},LAMP:{point:16},lampShine:()=>{},decorTargets:{},ambient:{},sun:{},$:()=>({classList:{contains:()=>false}})});
 const meals=fs.readFileSync(new URL('../dist/extras.js',import.meta.url),'utf8');vm.runInContext(meals.slice(meals.indexOf('const MEAL_DURATION='),meals.indexOf('function foodArt(')),context);const facilities=fs.readFileSync(new URL('../dist/family.js',import.meta.url),'utf8');vm.runInContext(facilities.slice(facilities.indexOf('function familyBowlPoint('),facilities.indexOf('function frontLoafYaw(')),context);const serving=fs.readFileSync(new URL('../dist/serving.js',import.meta.url),'utf8');vm.runInContext(serving.slice(serving.indexOf('function beginAfterMealGroom('),serving.indexOf('function canPrepareFood(')),context);vm.runInContext(source.slice(start,end),context);return{context,actors,data,furniture,step(t,dt=.04){now=baseTime+t*1000;vm.runInContext(`updateCat(state.decor,${t},${dt})`,context);}};
}
for(const kind of ['sofa','tree','tower'])for(const level of [1,50]){
 const f=fixture(kind,[level,25]),cat=f.actors.get('first');f.data[0].roomMotion={kind:'furniture',token:'climb:'+kind,arrived:false};
 let jumped=false,crouched=false,landed=false,previous=cat.userData.logicalPosition.clone();
 for(let frame=0;frame<900;frame++){
  f.step(frame*.04);const m=cat.userData.ascent,logical=cat.userData.logicalPosition;
  if(cat.userData.cat.quad?.root.visible){const c=cat.userData.cat;assert(new T.Box3().setFromObject(c.head.children[0]).intersectsBox(new T.Box3().setFromObject(c.quad.neck)),'Crouching, jumping and landing keep the head connected');}
  assert(Math.hypot(logical.x-previous.x,logical.z-previous.z)<=.07601,'Actual rendering cannot teleport to the launch or landing spot');
  assert(Math.abs(logical.y-previous.y)<=.12801,'Actual ascent has bounded height changes');previous.copy(logical);
  if(m?.phase==='approach')assert(logical.y<.001,'Approach stays on the floor instead of floating diagonally');
  if(m?.phase==='crouch'){crouched=true;assert(Math.hypot(logical.x-m.launch[0],logical.z-m.launch[2])<.08,'Crouching happens directly below the selected furniture');}
  if(m?.phase==='jump'){jumped=true;assert(crouched,'A jump always follows the floor approach and crouch');}
  if(m?.phase==='land')landed=true;
  if(cat.userData.restModel===f.furniture&&!cat.userData.walking)break;
 }
 assert(crouched&&jumped&&landed,JSON.stringify({kind,level,crouched,jumped,landed,position:cat.userData.logicalPosition.toArray(),ascent:cat.userData.ascent,rest:!!cat.userData.restModel,walking:cat.userData.walking}));
 assert.equal(cat.userData.restModel,f.furniture);assert(!cat.userData.walking);
 assert(surfaces.catContactBounds(cat).min.y>=surfaces.restBounds(f.furniture).max.y,'Landing clears the real furniture support');
}
// Every ordinary room frame, not just shared toy play, resolves overlap.
const f=fixture('sofa',[50,50]),a=f.actors.get('first'),b=f.actors.get('second');
a.position.set(-1.8,0,2.5);b.position.copy(a.position);a.userData.logicalPosition.copy(a.position);b.userData.logicalPosition.copy(b.position);
for(let i=0;i<80;i++)f.step(i*.04);
assert(catCoreBounds(a).every(x=>catCoreBounds(b).every(y=>!x.intersectsBox(y))),'Ordinary seated cats are separated by head and body bounds');
const gap=a.position.distanceTo(b.position);for(let i=0;i<80;i++)f.step(4+i*.04);assert(Math.abs(a.position.distanceTo(b.position)-gap)<.02,JSON.stringify({gap,after:a.position.distanceTo(b.position),offsets:[a.userData.contactOffset?.toArray(),b.userData.contactOffset?.toArray()]}));
const shared=fixture('sofa',[50,50]);for(const [i,id]of ['first','second'].entries())shared.data[i].roomMotion={kind:'furniture',token:'same-pad:'+id};
for(let i=0;i<1000;i++)shared.step(i*.04);
const [one,two]=[...shared.actors.values()];assert(one.userData.restModel===shared.furniture&&two.userData.restModel===shared.furniture,'Both cats finish approaching the same furniture');
assert(catCoreBounds(one).every(x=>catCoreBounds(two).every(y=>!x.intersectsBox(y))),'Two adult cats on the same furniture remain separate');
const crossing=fixture('sofa',[25,50]);for(const [i,id]of ['first','second'].entries()){const c=crossing.actors.get(id);c.position.set(i?1.5:-1.5,0,2.5);c.userData.logicalPosition.copy(c.position);crossing.data[i].roomMotion={kind:'home',token:'cross:'+id,position:[i?-1.5:1.5,0,2.5]};}
for(let i=0;i<600;i++){crossing.step(i*.04);const [a,b]=[...crossing.actors.values()];assert(catCoreBounds(a).every(x=>catCoreBounds(b).every(y=>!x.intersectsBox(y))),'Crossing paths leave space around the other head and body');}
// Starting and stopping must blend the shared face/gear transforms even when
// the visible body switches between upright and quadruped geometry.
for(const age of [1,50]){
 const f=fixture('sofa',[age,25]),cat=f.actors.get('first');f.data[0].roomMotion={kind:'home',token:'steady-walk',position:[1,0,2.8]};let head=cat.userData.cat.head.getWorldPosition(new T.Vector3()),switches=0,wasWalking=false;
 for(let i=0;i<200;i++){f.step(i*.04);const next=cat.userData.cat.head.getWorldPosition(new T.Vector3());assert(next.distanceTo(head)<.18,'Walking/arrival never pops the face by half a body in one frame');if(cat.userData.walking!==wasWalking)switches++;wasWalking=cat.userData.walking;head=next;}
 assert(switches<=2,'Arrival cannot oscillate between moving and still poses');assert(Math.hypot(cat.position.x-1,cat.position.z-2.8)<.02,'The cat continues to its destination');
}
// Meals follow floor routes too, so the clock remains at zero throughout a
// detour and begins only once the actual rendered cat arrives and faces food.
for(const age of [1,50]){
 const f=fixture('sofa',[age,25]),cat=f.actors.get('first');f.furniture.position.set(-.6,0,1.3);f.data[0].meal={type:'kibble',phase:'approach',elapsed:0,started:Date.now()-60000,duration:8000,gain:20,credited:0};let sawWalking=false,sawEating=false;
 for(let i=0;i<800&&f.data[0].meal;i++){
  f.step(i*.04);const m=f.data[0].meal,b=new T.Box3().setFromObject(f.furniture);assert(!(cat.position.x>b.min.x&&cat.position.x<b.max.x&&cat.position.z>b.min.z&&cat.position.z<b.max.z),'A meal approach detours around the furniture');
  if(cat.userData.walking){sawWalking=true;if(!sawEating)assert.equal(m?.elapsed,0,'Walking never consumes food');}
  if(m?.elapsed>0){sawEating=true;assert(!cat.userData.walking);const target=poses.eatingAnchor(cat,f.context.familyMealPoint('first'),f.context.familyMealYaw('first'));assert(Math.hypot(cat.position.x-target[0],cat.position.z-target[2])<.09,'Food consumption matches actual bowl contact');}
 }
 assert(sawWalking&&sawEating);assert.equal(f.data[0].meal,null,'The detour still ends in a complete meal');assert(f.data[0].afterMealGroom);
}
for(const level of [1,50]){
 const f=fixture('catwheel',[level,25]),cat=f.actors.get('first');f.data[0].roomMotion={kind:'furniture',token:'wheel:'+level};
 for(let i=0;i<500;i++)f.step(i*.04);assert.equal(cat.userData.pose,'wheel');assert(!cat.userData.walking);assert(Math.hypot(cat.userData.logicalPosition.x-f.furniture.position.x,cat.userData.logicalPosition.z-f.furniture.position.z)<.12,'The running cat is actually inside its wheel');assert(Math.abs(f.furniture.userData.catWheel.rotor.rotation.z)>1,'The wheel rotates while its cat runs');
 const info=f.furniture.userData.catWheel;for(const foot of [...cat.userData.cat.quad.front,...cat.userData.cat.quad.back]){const b=new T.Box3().setFromObject(foot.paw,true),p=f.furniture.worldToLocal(b.getCenter(new T.Vector3())),height=info.centerY-Math.sqrt(info.radius**2-Math.min(info.radius-.02,Math.abs(p.x))**2);const top=f.furniture.localToWorld(new T.Vector3(p.x,height,p.z)).y;assert(b.min.y>=top-.002,'Running paws stay above the curved wheel belt');}
 const angle=info.rotor.rotation.z;f.data[0].roomMotion=null;for(let i=0;i<10;i++)f.step(21+i*.04);assert.equal(info.rotor.rotation.z,angle,'Unused wheels do not keep turning');
}
const refused=fixture('sofa',[25,50]),refuser=refused.actors.get('first');refuser.position.set(3.95,.33,1.95);refuser.userData.logicalPosition.copy(refuser.position);refused.data[0].roomMotion={kind:'toilet-refusal',token:'refusal',elapsed:0};
for(let i=0;i<120&&refused.data[0].roomMotion;i++)refused.step(i*.04);
assert.equal(refused.data[0].roomMotion,null,'The refusal animation completes');assert(Math.hypot(Math.max(0,Math.abs(refuser.userData.logicalPosition.x-3.95)-.65),Math.max(0,Math.abs(refuser.userData.logicalPosition.z-1.95)-.54))>.45&&Math.abs(refuser.userData.logicalPosition.y)<.07,'The cat chooses a clear front/side exit and lands outside its tray');assert(!refused.data[0].litterVisit,'Refusing never starts defecation');
const waiting=fixture('sofa',[50,50]),sleepPoint=[1.45,0,1.80];for(const cat of waiting.actors.values()){cat.position.fromArray(sleepPoint);cat.userData.logicalPosition.copy(cat.position);}waiting.data[1].sleeping=true;waiting.context.familyRestTarget=()=>({position:sleepPoint.slice(),yaw:0});waiting.data[0].meal={type:'kibble',phase:'approach',elapsed:0,started:Date.now(),duration:8000,gain:20,credited:0};
for(let i=0;i<60;i++){waiting.step(i*.04);const sleeper=waiting.actors.get('second');assert(Math.hypot(sleeper.position.x-sleepPoint[0],sleeper.position.z-sleepPoint[2])<1e-8,'An approaching hungry cat yields instead of pushing a sleeping cat');assert.equal(waiting.data[0].meal.elapsed,0,'A blocked approach leaves the food intact');}
// Timed walking frames retain their action but steer around actual furniture.
const timed=fixture('sofa',[50,25]),runner=timed.actors.get('first');timed.context.roomPlayGraphics.plan=()=>({position:[4.6,0,-1.2],pose:'run',fast:true});
for(let i=0;i<260;i++){timed.step(i*.04);const b=new T.Box3().setFromObject(timed.furniture);assert(!(runner.position.x>b.min.x&&runner.position.x<b.max.x&&runner.position.z>b.min.z&&runner.position.z<b.max.z),'Timed walking avoids furniture instead of cutting through it');}
assert(Math.hypot(runner.position.x-4.6,runner.position.z+1.2)<.08,'Avoiding contact still completes the same action');
const sealed=fixture('sofa',[50,25]);sealed.context.roomPaths=createRoomPathfinder({getBounds:()=>bounds,getObstacles:()=>[{key:'sealed',minX:0,maxX:1,minZ:-5,maxZ:6}]});sealed.context.roomPlayGraphics.plan=()=>({position:[4,0,2.8],pose:'run'});
for(let i=0;i<25;i++)sealed.step(i*.04);assert.equal(sealed.actors.get('first').userData.playPose,'paused');assert(sealed.actors.get('first').userData.motionLag<.01,'An impossible route does not freeze the timed-action clock or run into the wall indefinitely');
// Food and water switch directly to grooming at the existing logical position.
// Both current sessions and legacy saved retreats preserve that position.
for(const sourceKind of ['food','water'])for(const legacy of [false,true])for(const ages of [[1,50],[50,1],[50,50]]){
 const f=fixture('sofa',ages),ids=['first','second'],bowls=(sourceKind==='food'?ids:['water']).map((id,i)=>{const b=objectModel(sourceKind==='food'?'bowl':'waterbowl');b.position.set(sourceKind==='food'?(i?2.50:1.65):.25,.03,sourceKind==='food'?2.70:2.72);return new T.Box3().setFromObject(b,true);});
 for(const [i,id]of ids.entries()){const c=f.actors.get(id);c.position.fromArray(sourceKind==='food'?poses.eatingAnchor(c,f.context.familyMealPoint(id),f.context.familyMealYaw(id)):poses.drinkingAnchor(c,f.context.familyWaterPoint(id),f.context.familyWaterYaw(id),f.context.familyWaterPitch(id)));c.userData.logicalPosition.copy(c.position);if(sourceKind==='food')f.data[i].meal={type:i?'wet':'kibble',phase:'approach',elapsed:0,started:Date.now(),duration:8000,gain:28,credited:0};else f.data[i].drinking={phase:'approach',started:Date.now(),duration:6000};}
 for(let i=0;i<100;i++)f.step(i*.04);
 const origins=ids.map(id=>f.actors.get(id).userData.logicalPosition.clone());
 for(const [i,id]of ids.entries()){const c=f.actors.get(id);assert(c.userData.feedingPose&&!c.userData.walking,'Both cats finish at their own food/water contact');f.data[i].meal=null;f.data[i].drinking=null;if(legacy)f.data[i].afterMealGroom={source:sourceKind,started:Date.now(),duration:6800,yaw:c.rotation.y,position:c.userData.logicalPosition.toArray(),retreatTarget:[-3,0,-2],layoutVersion:2,retreating:true};else f.context.beginAfterMealGroom(id,sourceKind);}
 for(let frame=0;frame<200;frame++){
  f.step(4+frame*.04);
  for(const [index,id]of ids.entries()){const c=f.actors.get(id),g=f.data[index].afterMealGroom;assert(!c.userData.walking&&!g.retreating&&g.inPlace,'No walking/retreat phase can interrupt grooming');assert(c.userData.logicalPosition.distanceTo(origins[index])<.00001,'The eating/drinking position stays fixed for the entire grooming motion');
   const q=c.userData.cat.quad;for(const part of [q.body,q.hips])assert(!bowls.some(b=>new T.Box3().setFromObject(part,true).intersectsBox(b)),JSON.stringify({sourceKind,legacy,ages,id,frame,part:part.name,position:c.position.toArray()}));for(const part of [c.userData.cat.head.children[0],...q.front.map(f=>f.paw)])for(const bowl of bowls){if(!new T.Box3().setFromObject(part,true).intersectsBox(bowl))continue;const center=bowl.getCenter(new T.Vector3()),vertices=part.geometry.attributes.position;for(let n=0;n<vertices.count;n++){const v=new T.Vector3().fromBufferAttribute(vertices,n).applyMatrix4(part.matrixWorld),r=Math.hypot(v.x-center.x,v.z-center.z),y=v.y-.03;assert(sourceKind==='food'?v.y>bowl.max.y+.001||r>.36:Math.hypot(r-.31,y-.22)>.055&&!(y<.21&&r<.37),JSON.stringify({sourceKind,legacy,ages,id,frame,vertex:v.toArray()}));}}assert(new T.Box3().setFromObject(q.neck).intersectsBox(new T.Box3().setFromObject(c.userData.cat.head.children[0])),'Compact grooming keeps the head and neck connected');
  }
 }
}
// Production walking keeps the same support while paws cycle along a rug edge.
{
 const f=fixture('sofa',[50,25]),cat=f.actors.get('first'),rug=new T.Mesh(new T.CylinderGeometry(1.62,1.62,.025,24));rug.scale.z=.76;rug.position.y=.113;f.context.groundSurfaces=[rug];cat.position.set(-.55,0,1.8);cat.userData.logicalPosition.copy(cat.position);f.data[0].roomMotion={kind:'home',token:'rug-edge',position:[.55,0,1.8]};const heights=[];
 for(let i=0;i<180;i++){f.step(i/30,1/30);if(i>12&&cat.userData.walking)heights.push(cat.position.y);}
 assert(heights.length>10);assert(Math.max(...heights)-Math.min(...heights)<.001,'The actual walking renderer cannot bounce between rug and floor on successive steps');
}
// Leaving a raised seat clears its footprint before ordinary floor navigation.
for(const age of [1,50]){
 const f=fixture('sofa',[age,25]),cat=f.actors.get('first');f.data[0].roomMotion={kind:'furniture',token:'depart-seat'};
 for(let i=0;i<700;i++){f.step(i*.04);if(cat.userData.restModel===f.furniture&&!cat.userData.walking)break;}
 assert.equal(cat.userData.restModel,f.furniture);f.data[0].roomMotion={kind:'home',token:'after-seat',position:[-2,0,2.8]};let descending=false,landed=false,previous=cat.userData.logicalPosition.clone();
 for(let i=0;i<650;i++){f.step(30+i*.04);const d=cat.userData.descent,p=cat.userData.logicalPosition;assert(p.clone().sub(previous).setY(0).length()<=.07601,'Leaving a seat has no sideways teleport');assert(Math.abs(p.y-previous.y)<=.12801,'Leaving a seat has no vertical teleport');previous.copy(p);if(d){descending=true;const b=new T.Box3().setFromObject(f.furniture),r=.46*cat.userData.cat.shape.scale+.12;assert(d.target[0]<=b.min.x-r||d.target[0]>=b.max.x+r||d.target[2]<=b.min.z-r||d.target[2]>=b.max.z+r,'The landing is outside the old furniture');}if(descending&&!d&&p.y<.06)landed=true;if(landed&&!cat.userData.walking)break;}
 assert(descending&&landed,'A resting cat descends to a clear floor point before walking');assert(!cat.userData.walking);assert(cat.userData.logicalPosition.distanceTo(new T.Vector3(-2,0,2.8))<.06);
}
// Stable wall goals do not alternate between projected corners or restart gait.
for(const age of [1,50]){
 const f=fixture('sofa',[age,25]),cat=f.actors.get('first');f.data[0].roomMotion={kind:'home',token:'wall',position:[99,0,-99]};let previous=cat.position.clone(),arrivals=0,lastWalking=false,stable=[];
 for(let i=0;i<500;i++){f.step(i*.04);assert(cat.position.clone().sub(previous).setY(0).length()<.077,'A room-edge route has no position spikes');if(cat.userData.walking!==lastWalking)arrivals++;lastWalking=cat.userData.walking;previous.copy(cat.position);if(i>420)stable.push(cat.position.clone());}
 assert(!cat.userData.walking);assert(arrivals<=2,'A wall arrival does not restart walking');assert(stable.every(p=>p.clone().sub(stable[0]).setY(0).length()<.005),'Wall contact remains still');for(const b of catCoreBounds(cat))assert(b.min.x>=bounds.minX-.005&&b.max.x<=bounds.maxX+.005&&b.min.z>=bounds.minZ-.005&&b.max.z<=bounds.maxZ+.005,'The full cat clears the room boundary');
}
for(const age of [1,50]){const f=fixture('bookcase',[age,25]),cat=f.actors.get('first');f.furniture.position.set(-4.70,0,-1.70);f.context.shelfModel=f.furniture;f.data[0].roomMotion={kind:'shelf',token:'wall-shelf',facingYaw:0};for(let i=0;i<550;i++){f.step(i*.04);if(i>80)for(const b of catCoreBounds(cat))assert(b.min.x>=bounds.minX-.015,JSON.stringify({age,frame:i,min:b.min.toArray(),position:cat.position.toArray(),yaw:cat.rotation.y,phase:cat.userData.ascent?.phase,progress:cat.userData.ascent?.elapsed,fit:cat.userData.cat.restFit?.offset.toArray()}));}assert.equal(cat.userData.restModel,f.furniture);assert(!cat.userData.walking);}
// Both cats reach a shared water bowl and keep their own contact poses.
for(const ages of [[1,50],[50,1],[50,50]]){
 const f=fixture('sofa',ages),ids=['first','second'];for(const id of ids)f.data[ids.indexOf(id)].drinking={phase:'approach',started:Date.now(),duration:6000};for(let i=0;i<450;i++)f.step(i*.04);
 for(const [i,id]of ids.entries()){const c=f.actors.get(id),point=poses.drinkingAnchor(c,f.context.familyWaterPoint(id),f.context.familyWaterYaw(id),f.context.familyWaterPitch(id));assert.equal(f.data[i].drinking.phase,'drink',JSON.stringify({ages,id,point,position:c.position.toArray(),walking:c.userData.walking,feeding:c.userData.feedingPose,transition:c.userData.poseTransition?.elapsed,nav:c.userData.navigation}));assert(c.userData.feedingPose&&!c.userData.walking,'Both drinking poses remain stable');assert(Math.hypot(c.position.x-point[0],c.position.z-point[2])<.10,'The cat remains at its drinking contact');}
}
// Hand placement on the wheel preserves the actual dropped spot.
for(const level of [1,50]){
 const f=fixture('catwheel',[level,25]),cat=f.actors.get('first'),drop=wheel.catWheelDropPoint(cat,f.furniture,[f.furniture.position.x+.30,0,f.furniture.position.z+.04]);cat.position.fromArray(drop);cat.userData.logicalPosition.copy(cat.position);f.data[0].roomMotion={kind:'furniture',token:'placed-wheel',wheelPosition:drop.slice(),arrived:true};for(let i=0;i<60;i++){f.step(i*.04);assert(Math.hypot(cat.position.x-drop[0],cat.position.z-drop[2])<.002,'A hand-placed wheel runner never walks back from a different center');}
}
console.log('Passed: production render/update paths; floor approach, crouch, jump and grounded landing for kittens/adults on sofa/tree/tower; bounded movement; ordinary head/body separation without oscillation; fixed food/water grooming and legacy retreat saves, whole-pose bowl clearance.');

export {fixture};
