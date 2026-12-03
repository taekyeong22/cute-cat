import assert from 'node:assert/strict';
import {T,createCat,objectModel} from '../dist/models3d.js';
import {createFamilyGraphics} from '../dist/family3d.js';
import {createRoomPlayGraphics} from '../dist/room-antics3d.js';
import {roomHidingSpots} from '../dist/room-hiding.js';
import {createRoomPathfinder} from '../dist/room-paths.js';
import {continuousCatStep,continuousCatYaw} from '../dist/cat-motion.js';
import {resetCatPose} from '../dist/poses3d.js';
import {placeOnGround,placeRoomToyOnGround} from '../dist/rest-surfaces.js';
import '../dist/bath-rules.js';

const keys=['state','familyPair','roomSceneApi','familyCanJoinShared','familyCat','familyCount','growthProgress','otherFamilyCat','$','catAntic','wandPlay','bathActive','bathInProgress','advanceRoomPlay','advanceFamilyPair','roomObjectMess','save','renderBathStatus'];
const saved=new Map(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),random=Math.random;
let seed=1028;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
try{
 const ids=['first','second'],actors=new Map(ids.map((id,i)=>{const a=createCat(i?50:1);a.userData.familyId=id;a.position.set(i?1.8:-1.8,0,3);a.userData.logicalPosition=a.position.clone();return[id,a];})),scene=new T.Scene();
 const state={name:'모찌',bath:null,family:{activeId:'first',cats:ids.map(id=>({id}))}};
 Object.assign(globalThis,{state,familyPair:null,roomSceneApi:{sharedTarget:()=>null},familyCanJoinShared:()=>false,familyCat:id=>({name:id==='first'?'모찌':'두부'}),familyCount:()=>2,growthProgress:()=>({level:20}),otherFamilyCat:()=>({id:'second'}),$:()=>({textContent:''}),catAntic:null,wandPlay:null,bathActive:false,bathInProgress:()=>!!state.bath?.active,advanceRoomPlay(){},advanceFamilyPair(){},roomObjectMess:()=>null,save(){},renderBathStatus(){}});
 const rug=new T.Mesh(new T.BoxGeometry(4,.08,2),new T.MeshBasicMaterial());rug.position.set(0,.085,1.5);scene.add(rug);
 const objects=[{key:'bed',label:'숨숨집',minX:-3,maxX:-1.6,minZ:-1,maxZ:.4},{key:'tower',label:'캣타워',minX:2,maxX:3.4,minZ:-.7,maxZ:.7},{key:'toy',label:'장난감',minX:-.3,maxX:.3,minZ:1.2,maxZ:1.8},{key:'plant',label:'화분',minX:4.2,maxX:4.7,minZ:1,maxZ:1.5}],bounds={minX:-6,maxX:7,minZ:-5,maxZ:6};
 const navigation=createRoomPathfinder({getBounds:()=>bounds,getObstacles:()=>objects});
 const getHidingContext=cat=>{const radius=.46*cat.userData.cat.shape.scale+.12;return{radius,bounds,spots:roomHidingSpots(objects,{from:cat.position.toArray(),viewer:[0,0,10],radius,navigation,bounds})};};
 const graphics=createFamilyGraphics({scene,getActor:id=>actors.get(id),getPlayCenter:()=>[0,0,1.05],getToyKind:()=> 'mouse',getGroundSurfaces:()=>[rug],navigation,getHidingContext});
 globalThis.familyPair={kind:'ballpass',leadId:'first',...graphics.prepare('ballpass'),elapsed:0,start:actors.get('first').position.toArray(),otherStart:actors.get('second').position.toArray()};
 for(let frame=0;frame<500;frame++){
  familyPair.elapsed=frame*.04;graphics.plan('first',.04,frame*.04,'first');
  const ball=scene.getObjectByName('shared-passing-ball');assert(ball);
  assert(new T.Box3().setFromObject(ball).min.y>=.13099,'Every rotated ball clears the actual rug, including its handle and bands');
 }
 const ball=objectModel('rattleball');ball.scale.setScalar(.65);
 for(const z of [0,.4,1.4])for(const angle of [0,.5,1.2,2.1,3.5,5.8]){ball.position.set(0,0,z);ball.rotation.set(.2,.4,angle);placeRoomToyOnGround(ball,[]);assert(Math.abs(new T.Box3().setFromObject(ball).min.y-.0555)<1e-6,'Rotation-dependent ball contact also clears bare floor');}

 const hiders=new Set(),hidingKeys=new Set();
 for(let turn=0;turn<10;turn++){
  for(const [i,id]of ids.entries()){const a=actors.get(id);a.position.set(i?1.8:-1.8,0,3);a.userData.logicalPosition.copy(a.position);a.userData.motionLag=0;}
  const plan=graphics.prepare('ambush');assert(plan);hiders.add(plan.hiderId);hidingKeys.add(plan.hideSpot.key);
  globalThis.familyPair={kind:'ambush',leadId:'first',elapsed:0,...plan,start:actors.get('first').position.toArray(),otherStart:actors.get('second').position.toArray()};
  let jumped=false,startled=false,triggered=false;
  for(let frame=0;frame<1800&&familyPair.elapsed<familyPair.duration;frame++){
   const lag=Math.max(...ids.map(id=>actors.get(id).userData.motionLag||0));if(lag<=.22)familyPair.elapsed+=.04;
   for(const id of ids){
    const a=actors.get(id),before=a.userData.logicalPosition.toArray(),f=graphics.plan(id,.04,frame*.04,'first');assert(f);
    a.userData.logicalPosition.fromArray(continuousCatStep(before,f.position,.04,{speed:f.fast?4:2.7}));a.userData.motionLag=a.userData.logicalPosition.distanceTo(new T.Vector3(...f.position));a.position.copy(a.userData.logicalPosition);a.rotation.y=continuousCatYaw(a.rotation.y,f.yaw??0,.04);
    assert(Math.hypot(a.position.x-before[0],a.position.z-before[2])<=.16001,'Hide-and-surprise routes cannot teleport');
    resetCatPose(a);graphics.pose(a,f,frame*.04);placeOnGround(a);a.position.y+=f.hop||0;
    if(f.pose==='family-ambush')jumped=true;if(f.pose==='family-startled')startled=true;
    if(a.userData.cat.quad?.root.visible){a.updateMatrixWorld(true);assert(new T.Box3().setFromObject(a.userData.cat.head.children[0]).intersectsBox(new T.Box3().setFromObject(a.userData.cat.quad.neck)),'New reactions keep the head joined to the body');}
   }
   triggered ||=familyPair.startledAt!==undefined;
  }
  assert(triggered&&jumped&&startled,'A nearby passing cat triggers both the pop-out and surprised reaction');
  assert(familyPair.elapsed>=familyPair.duration,'The entire interaction finishes instead of getting stuck');
 }
 assert.equal(hiders.size,2,'Either cat can hide');assert(hidingKeys.size>=3,'Ambushes use varied room objects');

 globalThis.familyPair=null;
 const cat=actors.get('first'),play=createRoomPlayGraphics({scene,camera:new T.PerspectiveCamera(),canvas:{getBoundingClientRect:()=>({left:0,top:0,width:900,height:600})},navigation,getPlayCenter:()=>[0,0,1],getHidingContext,getSelectedCat:()=>cat});
 // Re-seed so the bath-escape check does not depend on how many random draws the ambush section above used.
 seed=1028;let previous=null;const escapeKeys=new Set();state.bath=NyangBath.fresh(()=>.2);state.bath.zones[2].soap=.31;
 for(let escape=0;escape<5;escape++){
  if(escape)NyangBath.pause(state.bath);const progress=JSON.stringify(state.bath.zones);
  for(let tick=0;tick<1500&&state.bath.mode!=='hidden';tick++){
   const f=play.plan(cat,.04,tick*.04),position=continuousCatStep(cat.userData.logicalPosition.toArray(),f.position,.04,{speed:4});
   cat.userData.logicalPosition.fromArray(position);cat.userData.motionLag=new T.Vector3(...position).distanceTo(new T.Vector3(...f.position));cat.position.fromArray(position);resetCatPose(cat);play.pose(cat,f,tick*.04);placeOnGround(cat);
  }
  assert.equal(state.bath.mode,'hidden','Bath escape reaches an available hiding spot');
  assert.notEqual(state.bath.hideSpot.key,previous,'Repeated escapes change hiding objects');previous=state.bath.hideSpot.key;escapeKeys.add(previous);
  assert.equal(JSON.stringify(state.bath.zones),progress,'Choosing a hiding location never changes washing progress');
  const spot=JSON.stringify(state.bath.hideSpot);state.bath=NyangBath.normalize(JSON.parse(JSON.stringify(state.bath)),true);play.plan(cat,.04,100);
  assert.equal(JSON.stringify(state.bath.hideSpot),spot,'Reloading retains an available saved hiding location');
 }
 assert(escapeKeys.size>=3,'Bath escapes are not tied to the bed');
 console.log('Passed: rolling-ball floor/rug contact, ten complete two-cat ambushes with both roles and varied objects, continuous movement and connected reactions; varied bath escapes and saved washing/location continuity.');
}finally{
 Math.random=random;for(const [k,descriptor]of saved)if(descriptor)Object.defineProperty(globalThis,k,descriptor);else delete globalThis[k];
}
