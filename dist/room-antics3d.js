import {T,group,box,ball,cyl,cone,line,mat} from './models3d.js?v=117';
import {applyRoomRunPose,applyRoomPushPose,applyRoomCarryPose,applyBugHuntPose,bugWithinReach,applyLoafPose,applyWandCatchPose,applyPlayPose} from './poses3d.js?v=117';
import {roomInteractionPoint} from './room-paths.js?v=94';
import {roomCatObstacle} from './room-contact.js?v=94';
import {chooseRoomHidingSpot} from './room-hiding.js?v=92';

const smooth=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const v3=value=>new T.Vector3(...value);
const direction=(a,b)=>{const v=v3(b).sub(v3(a));v.y=0;return v.length()>.001?v.normalize():new T.Vector3(0,0,1);};
const heading=v=>Math.atan2(v.x,v.z);
function transform(object,position,rotation){object.position.fromArray(position);object.rotation.set(...rotation);object.updateMatrixWorld(true);}
function solidPropBounds(object){const bounds=new T.Box3();object.updateMatrixWorld(true);object.traverseVisible(n=>{if(!n.isMesh||n.name==='soft-contact-shadow')return;if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();bounds.union(n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld));});return bounds;}
export function createRoomBug(parent){
 const bug=group(parent);bug.name='room-little-bug';ball(bug,'#ae956c',0,.05,0,.10,.055,.13);ball(bug,'#8b916f',0,.05,.11,.064,.04,.065);line(bug,[[0,.105,-.09],[0,.108,.075]],'#827c5b',.005);
 for(const x of [-.025,.025]){ball(bug,'#f3ead4',x,.077,.153,.015);ball(bug,'#4e5948',x,.079,.164,.007);line(bug,[[x,.077,.14],[x*2,.11,.20]],'#7b8160',.006);ball(bug,'#d9c18d',x*2,.11,.20,.009);}
 const legs=[];for(const side of [-1,1])for(let i=0;i<3;i++){const leg=group(bug,side*.065,.012,(i-1)*.07);line(leg,[[0,.025,0],[side*.065,0,side*(i-1)*.015],[side*.11,0,0]],'#73795b',.008);leg.userData.phase=i*Math.PI+side;legs.push(leg);}
 for(const x of [-.045,.045])for(const z of [-.035,.025])ball(bug,'#d7bb84',x,.10,z,.014,.006,.016);
 const shadow=new T.Mesh(new T.CircleGeometry(.17,18),mat('#788561',{transparent:true,opacity:.16,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.002;bug.add(shadow);bug.userData.legs=legs;bug.visible=false;return bug;
}
export function createRoomPlayGraphics({scene,camera,canvas,projectBounds,onLabel,getCompanion,getSelectedCat,getCatById,navigation,getPlayCenter,getHidingContext}){
 let props=new Map(),lastAntic=null,wandPosition=null,lurePosition=new T.Vector3(.4,.42,1),lastCatch=-10,lastGrabOwner=null,wandGrab=null,wandSession=null,abort=null,dropFrom=null,shared=null;
 const wand=group(scene);wand.name='room-fishing-wand';wand.visible=false;
 const bug=createRoomBug(scene);let bugPhase=null,bathMotion=null,lastBathHideKey=null;
 const pole=cyl(wand,'#bc9472',0,0,0,.022,.034,1,8),grip=box(wand,'#a7b79b',0,0,0,.14,.34,.14);grip.name='wand-grip';
 const ropeGeometry=new T.BufferGeometry();ropeGeometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(27),3));const rope=new T.Line(ropeGeometry,new T.LineBasicMaterial({color:'#917e66'}));wand.add(rope);
 const lure=group(wand);lure.name='wand-lure';ball(lure,'#dcb7b0',0,0,0,.11,.13,.11);for(let i=0;i<3;i++){const feather=cone(lure,['#b5c9aa','#d9b5ca','#dcca8e'][i],(i-1)*.075,-.14,.015,.065,.25,5);feather.rotation.z=(i-1)*.3;}ball(lure,'#ead391',0,.10,0,.05);
 const ray=new T.Raycaster(),cursor=new T.Vector2();
 const pathOptions=(ignore=[],actor=api.cat)=>({radius:.46*(actor?.userData.cat.shape.scale||.7)+.12,ignore});
 const walkMix=(from,to,p,ignore=[])=>{if(!navigation)return mix(from,to,p);const options=pathOptions(ignore);if(from[1]>.3){if(p<.18){const position=mix(from,navigation.route(from,to,options).points[0],smooth(p/.18));position[1]+=Math.sin(p/.18*Math.PI)*.18;return position;}p=(p-.18)/.82;}return navigation.sample(from,to,p,options).position;};
 function walkStep(from,to,distance,ignore=[]){return navigation?.step(from,to,distance,pathOptions(ignore));}
 function floorTransform(entry,position,rotation){const obj=entry.object,p=obj.position.clone(),r=obj.rotation.clone();transform(obj,position,rotation);const b=solidPropBounds(obj);const result=[position[0],position[1]+.065-b.min.y,position[2]];obj.position.copy(p);obj.rotation.copy(r);obj.updateMatrixWorld(true);return result;}
 function describe(key){const p=props.get(key);if(!p)return null;return{itemId:p.itemId,position:p.object.position.toArray(),rotation:p.object.rotation.toArray().slice(0,3),size:[...p.size],supportY:p.supportY};}
 function prepareAntic(kind,key,id=null){const actor=id?getCatById?.(id):null;
  if(kind==='bug')return{catStart:((actor||getSelectedCat?.()||api.cat)?.userData.logicalPosition||(actor||getSelectedCat?.()||api.cat)?.position)?.toArray()||[0,0,.9],itemId:null,duration:10,impactAt:Infinity};
  if(kind==='zoomies')return{catStart:((actor||getSelectedCat?.()||api.cat)?.userData.logicalPosition||(actor||getSelectedCat?.()||api.cat)?.position)?.toArray()||[0,0,.9],itemId:null,duration:5.6,impactAt:Infinity};
  const entry=props.get(key);if(!entry||!entry.object.parent)return null;const source=describe(key),cat=actor||getSelectedCat?.()||api.cat,base=cat?.userData.cat.shape.scale||.7,start=(cat?.userData.logicalPosition||cat?.position)?.toArray()||[0,0,.9];
  let dest=kind==='push'?[source.position[0]+.12,.06,.32]:kind==='dash'?[source.position[0]+.32,.06,source.position[2]+.25]:key==='cushion'?[.25,.08,2.55]:key==='toy'?[2.72,.04,.25]:[-1.62,.06,-.55];
  if(kind==='carry'){const center=getPlayCenter?.()||[0,0,.9],clearance=Math.hypot(source.size[0],source.size[2])*.5+.10;let found=false;for(const offset of [[0,0],[0,-1.3],[1.4,0],[-1.4,0],[0,1.4],[0,-2.6],[2.6,2.5],[4,2.5],[-2,0],[-2.4,1.6],[2.2,-1.6],[-2.6,-1.4]]){const candidate=[center[0]+offset[0],.06,center[2]+offset[1]],path=navigation?.route(candidate,candidate,{radius:clearance,wallRadius:clearance,ignore:[key]});if(Math.hypot(candidate[0]-source.position[0],candidate[2]-source.position[2])>1.7&&(!path||path.reachable&&Math.hypot(path.goal[0]-candidate[0],path.goal[2]-candidate[2])<.06)){dest=candidate;found=true;break;}}if(!found)return null;}
  const rotation=kind==='push'?[-Math.PI/2,source.rotation[1],.25]:kind==='dash'?[.12,source.rotation[1],1.48]:[0,source.rotation[1]+.7,0];
  const moved={itemId:source.itemId,position:floorTransform(entry,dest,rotation),rotation};
  const approach=direction(start,source.position),travel=direction(source.position,moved.position),distance=(.44+.6*(cat?.userData.cat.shape.headZ||.8))*base+source.size[2]*.38;
  const pickup=v3(source.position).addScaledVector(approach,-distance);pickup.y=0;pickup.x=Math.max(-4.65,Math.min(4.55,pickup.x));pickup.z=Math.max(-3.05,Math.min(3.2,pickup.z));
  const drop=v3(moved.position).addScaledVector(travel,-distance);drop.y=0;let carryOptions;if(kind==='carry'){const scale=cat?.userData.cat.shape.scale||.7,extra=(state.family?.cats||[]).map(r=>getCatById?.(r.id)).filter(other=>other&&other!==cat&&Math.abs(other.userData.logicalPosition?.y||0)<.55).map(other=>roomCatObstacle(other,.45*scale));for(const narrow of [false,true]){const options={radius:(narrow?.28:.46)*scale+(narrow?.08:.12),wallRadius:(narrow?.46:1.03)*scale+.12},point=roomInteractionPoint(navigation,start,source.position,{...options,extra,ignore:[key,cat?.userData.restModel?.userData.action].filter(Boolean),distance,yaw:heading(approach)});if(!point)continue;const finish=roomInteractionPoint(navigation,point,moved.position,{...options,extra,ignore:[key],distance,yaw:heading(travel)});if(!finish)continue;pickup.fromArray(point);drop.fromArray(finish);carryOptions=options;break;}if(!carryOptions)return null;}
  return{navigationOptions:carryOptions,itemId:source.itemId,source,moved,catStart:start,stand:[source.position[0]-.49*base,(source.supportY??1.70)+.015,source.position[2]-.50*base],pickup:pickup.toArray(),drop:drop.toArray(),pickupYaw:heading(direction(pickup.toArray(),source.position)),travelYaw:kind==='carry'?heading(direction(drop.toArray(),moved.position)):heading(travel),duration:kind==='push'?7.4:kind==='carry'?7.2:6.8,impactAt:kind==='push'?3.35:kind==='carry'?Infinity:3.4};
 }
 function setProps(list){props=new Map(list.map(p=>{const entry={...p,position:p.object.position.toArray(),rotation:p.object.rotation.toArray().slice(0,3),scale:p.object.scale.clone(),size:solidPropBounds(p.object).getSize(new T.Vector3()).toArray(),restoring:null,wasMess:roomObjectMess(p.key)?.itemId===p.itemId};const saved=roomObjectMess(p.key);if(saved?.itemId===p.itemId)transform(p.object,saved.position,saved.rotation);return[p.key,entry];}));}
 function updateProps(dt){for(const [key,entry] of props){const candidate=roomObjectMess(key),saved=candidate?.itemId===entry.itemId?candidate:null,active=catAntic?.key===key&&!catAntic.restored,desired=saved||entry;
   if(entry.wasMess&&!saved&&!active)entry.restoring={position:entry.object.position.toArray(),rotation:entry.object.rotation.toArray().slice(0,3),elapsed:0};entry.wasMess=!!saved;
   if(entry.restoring&&!active){const r=entry.restoring;r.elapsed+=dt;const progress=smooth(r.elapsed/.55),p=mix(r.position,entry.position,progress);p[1]+=Math.sin(progress*Math.PI)*.15;transform(entry.object,p,mix(r.rotation,entry.rotation,progress));if(progress>=1)entry.restoring=null;}
   else if(!active)transform(entry.object,desired.position,desired.rotation);
   entry.object.scale.copy(entry.scale);const shadow=entry.object.getObjectByName('soft-contact-shadow');if(shadow)shadow.visible=!saved&&!active&&!entry.restoring;if(entry.object.userData.playRest){entry.object.userData.playRest.position.copy(entry.object.position);entry.object.userData.playRest.rotation.copy(entry.object.rotation);}
   onLabel?.(entry.object,entry.label+(saved?' · 눌러서 제자리에 정리':entry.useLabel||''));
  }}
 function planBug(a){
  const t=a.elapsed,base=api.cat?.userData.cat.shape.scale||.7,home=getPlayCenter?.()||[0,0,.9],A=[home[0]+.30,.132,home[2]-.20],B=[home[0]-.45,.132,home[2]+.45],forward=direction(A,B),rawA=[A[0],0,A[2]-1.05*base],rawB=[B[0]-forward.x*1.05*base,0,B[2]-forward.z*1.05*base],standA=roomInteractionPoint(navigation,a.catStart,A,{...pathOptions(),wallRadius:1.03*base+.12,distance:1.05*base,yaw:0})||rawA,standB=roomInteractionPoint(navigation,standA,B,{...pathOptions(),wallRadius:1.03*base+.12,distance:1.05*base,yaw:heading(forward)})||rawB;let position,point=[...A],pose='bug-watch',swat=0,hop=0;
  if(t<1.6){position=walkMix(a.catStart,standA,smooth(t/1.6));pose='run';bugPhase='watch';}
  else if(t<3){position=standA;bugPhase='watch';}
  else if(t<4){position=standA;swat=t-3;bugPhase='swat';}
  else if(t<6.1){point=mix(A,B,smooth((t-4)/1.3));position=walkMix(standA,standB,smooth((t-4.2)/1.9));pose='run';bugPhase='chase';}
  else if(t<7.2){point=[...B];position=[...standB];swat=(t-6.1)/1.1;hop=Math.sin(swat*Math.PI)*.13*base;position[0]+=forward.x*Math.sin(swat*Math.PI)*.06*base;position[2]+=forward.z*Math.sin(swat*Math.PI)*.06*base;bugPhase='pounce';}
  else if(t<8.6){point=mix(B,[1.4,.132,.20],smooth((t-7.2)/1.4));position=standB;bugPhase='escape';}
  else{point=[1.4,.132,.20];position=walkMix(standB,home,smooth((t-8.6)/1.4));pose='run';bugPhase='return';}
  if(t<4){point[0]+=Math.sin(t*4)*.012;point[2]+=Math.sin(t*3)*.014;}
  bug.visible=t<8.6;bug.scale.setScalar(Math.max(0,Math.min(1,t/.3,(8.6-t)/.4))*(typeof familyCanJoinShared==='function'&&familyCanJoinShared()?1.15:1));bug.position.fromArray(point);bug.rotation.y=t<4?Math.sin(t*2)*.15:t<6.1?heading(forward):heading(direction(B,point));bug.userData.legs.forEach(leg=>leg.rotation.y=Math.sin(t*22+leg.userData.phase)*.30);
  const watchPhase=t>=1.6&&t<4||t>=6.1&&t<8.6,actual=api.cat.userData.logicalPosition||api.cat.position,settled=api.cat.userData.contactOwner===a&&api.cat.userData.contactSettled,offset=settled?api.cat.userData.contactOffset:null;if(pose==='bug-watch'&&!bugWithinReach(api.cat,point)){pose=settled&&Math.hypot(actual.x-position[0]-(offset?.x||0),actual.z-position[2]-(offset?.z||0))<=.12?'bug-observe':'run';swat=0;hop=0;}
  shared=bug.visible?{kind:'bug',point:[...point],phase:bugPhase,moving:pose==='run',swat}:null;
  const yaw=pose==='run'&&t>=8.6?heading(direction(standB,home)):heading(direction(position,point));return{position,yaw,arrivalTarget:watchPhase?position.slice():undefined,arrivalYaw:yaw,pose,swat,hop,target:point,pulse:0,carrying:false,fast:false,bug:true,antic:a};
 }
 function planBath(cat,dt,t){
  const b=state.bath,from=cat.userData.logicalPosition||cat.position,scale=cat.userData.cat.shape.scale;
  if(!bathMotion||bathMotion.session!==b||bathMotion.serial!==b.serial){
   let context=getHidingContext?.(cat),options=context?.pathOptions||{radius:.46*scale+.12,wallRadius:1.03*scale+.12},spots=context?.spots||[];
   const reachable=(spot,opts)=>{const path=navigation?.route(from.toArray(),spot.position,opts);return !path||path.reachable&&Math.hypot(path.goal[0]-spot.position[0],path.goal[2]-spot.position[2])<.06;};
   spots=spots.filter(spot=>reachable(spot,options));
   if(!spots.length){context=getHidingContext?.(cat,{narrow:true})||context;options=context?.pathOptions||{radius:.28*scale+.08,wallRadius:.46*scale+.12};spots=(context?.spots||[]).filter(spot=>reachable(spot,options));}
   const saved=b.hideSpot,retained=saved?.serial===b.serial?spots.find(spot=>spot.key===saved.key&&Array.isArray(saved.position)&&Math.hypot(spot.position[0]-saved.position[0],spot.position[2]-saved.position[2])<.15):null,away=spots.filter(spot=>Math.hypot(spot.position[0]-from.x,spot.position[2]-from.z)>.75),spot=retained||chooseRoomHidingSpot(away.length?away:spots,saved?.key||lastBathHideKey);
   let hide=spot?.position;if(!hide){const home=getPlayCenter?.()||from.toArray(),path=navigation?.route(from.toArray(),home,options);hide=path?.reachable?path.goal:from.toArray();}
   b.hideSpot={key:spot?.key||null,label:spot?.label||'방 구석',position:hide.slice(),yaw:spot?.yaw??.45,serial:b.serial};lastBathHideKey=spot?.key;
   bathMotion={session:b,serial:b.serial,hide:hide.slice(),yaw:spot?.yaw??.45,options:{radius:options.radius,wallRadius:options.wallRadius},elapsed:0};
   if(b.mode==='hidden'&&!retained&&Math.hypot(hide[0]-from.x,hide[2]-from.z)>.15)b.mode='flee';save();renderBathStatus();
  }
  const m=bathMotion;m.elapsed+=dt;const arrived=Math.hypot(from.x-m.hide[0],from.z-m.hide[2])<.10&&from.y<.15;
  if(b.mode==='flee'&&arrived&&m.elapsed>.20){b.mode='hidden';save();renderBathStatus();}
  return{position:m.hide.slice(),pose:b.mode==='flee'?'run':b.mode==='hidden'?'bath-hide':'bath-hold',yaw:b.mode==='flee'?Math.atan2(m.hide[0]-from.x,m.hide[2]-from.z):m.yaw,pulse:0,carrying:false,fast:b.mode==='flee',bath:true,navigationOptions:m.options};
 }
 function planCarry(a,dt){
  const actor=api.cat,actual=actor.userData.logicalPosition||actor.position;let m=a.carryMotion;if(!m)m=a.carryMotion={phase:'approach',time:0};if(a.restored&&m.phase!=='done'){m.phase='done';m.finish=[actual.x,0,actual.z];a.duration=a.elapsed+.12;}
  if(m.phase!=='done')a.duration=Math.max(a.duration,a.elapsed+1);let target=m.phase==='done'?m.finish:m.phase==='approach'||m.phase==='grab'?a.pickup:a.drop,yaw=m.phase==='approach'||m.phase==='grab'?a.pickupYaw:a.travelYaw;const close=Math.hypot(actual.x-target[0],actual.z-target[2])<.10&&actual.y<.15,aligned=Math.abs(Math.atan2(Math.sin(actor.rotation.y-yaw),Math.cos(actor.rotation.y-yaw)))<.16;
  if(m.phase==='approach'&&close&&aligned){m.phase='grab';m.time=0;}
  else if(m.phase==='grab'){m.time+=dt;if(m.time>=.65){m.phase='walk';m.time=0;}}
  else if(m.phase==='walk'&&close&&aligned){m.phase='putdown';m.time=0;}
  else if(m.phase==='putdown'){m.time+=dt;if(m.time>=.65){transform(props.get(a.key).object,a.moved.position,a.moved.rotation);a.impactAt=a.elapsed;m.phase='done';m.finish=[actual.x,0,actual.z];a.duration=a.elapsed+.12;}}
  if(m.phase==='done'&&!a.restored)transform(props.get(a.key).object,a.moved.position,a.moved.rotation);
  target=m.phase==='done'?m.finish:['approach','grab'].includes(m.phase)?a.pickup:a.drop;const carrying=['grab','walk','putdown'].includes(m.phase)&&!a.restored,pose=carrying?'carry':'run';return{position:target.slice(),yaw,arrivalTarget:target.slice(),arrivalYaw:yaw,pose,carrying,pickupProgress:m.phase==='grab'?Math.min(1,m.time/.65):1,releaseProgress:m.phase==='putdown'?Math.min(1,m.time/.65):0,navigationOptions:a.navigationOptions,antic:a,fast:false,pulse:0};
 }
 function planAntic(a,dt){if(a.kind==='carry')return planCarry(a,dt);const t=a.elapsed,s=a.source?.position||[0,0,.9],home=[0,0,.9];let position,yaw=0,pose='run',pulse=0,carrying=false;
  if(a.kind==='bug')return planBug(a);
  if(a.kind==='zoomies'){const center=getPlayCenter?.()||home,points=[a.catStart,[center[0]-.65,0,center[2]-.30],[center[0]+.65,0,center[2]-.10],[center[0]+.2,0,center[2]+.65],center],step=a.duration/4,i=Math.min(3,Math.floor(t/step)),p=smooth((t-i*step)/step);position=walkMix(points[i],points[i+1],p);return{position,yaw:heading(direction(points[i],points[i+1])),pose:'run',pulse:0,carrying:false,fast:true,antic:a};}
  if(a.kind==='push'){
   const rawFloor=[a.stand[0],0,a.stand[2]+.95],floor=navigation?.route(a.catStart,rawFloor,pathOptions()).goal||rawFloor;
   if(t<1.4)position=walkMix(a.catStart,floor,smooth(t/1.4));
   else if(t<2.4){const p=(t-1.4);position=mix(floor,a.stand,smooth(p));position[1]+=Math.sin(p*Math.PI)*.40;}
   else if(t<5.0){position=[...a.stand];pose='push';pulse=Math.max(0,Math.min(1,(t-2.8)/1.15));yaw=Math.atan2(.7,.714);}
   else if(t<6){const p=t-5;position=mix(a.stand,floor,smooth(p));position[1]+=Math.sin(p*Math.PI)*.22;}
   else position=walkMix(floor,home,smooth((t-6)/1.4));
   if(t<2.4)yaw=heading(direction(a.catStart,position));else if(t>=5)yaw=heading(direction(position,home));
   if(t>=3.35&&!a.restored){const p=smooth((t-3.35)/1.15),target=a.moved.position,drop=mix(s,target,p);drop[1]=s[1]+(target[1]-s[1])*Math.min(1,((t-3.35)/1.15)**2);transform(props.get(a.key).object,drop,mix(a.source.rotation,a.moved.rotation,p));}
  }else{
   const hit=[s[0]-.29,0,s[2]+.13],points=[a.catStart,[-2.4,0,1.65],[1.8,0,2.15],hit,home];
   if(t<3.4){const segment=Math.min(2,Math.floor(t/1.133)),p=(t-segment*1.133)/1.133;position=walkMix(points[segment],points[segment+1],smooth(p),segment===2?[a.key]:[]);yaw=heading(direction(points[segment],points[segment+1]));}
   else{position=walkMix(hit,home,smooth((t-3.4)/3.4),[a.key]);yaw=heading(direction(hit,home));}
   if(t>=3.4&&!a.restored){const p=smooth((t-3.4)/.8),entry=props.get(a.key),r=mix(a.source.rotation,a.moved.rotation,p),pos=mix(s,a.moved.position,p);transform(entry.object,pos,r);const b=solidPropBounds(entry.object);if(b.min.y<.065){entry.object.position.y+=.065-b.min.y;entry.object.updateMatrixWorld(true);}}
  }
  return{position,yaw,pose:a.restored&&pose==='carry'?'run':pose,pulse,carrying:carrying&&!a.restored,fast:a.kind==='dash',antic:a};
 }
 function updateWand(dt,t,cat){
  wand.visible=!!wandPlay;if(!wandPlay){wandPosition=null;wandGrab=null;wandSession=null;return null;}
  const gripPoint=v3(wandPlay.grip),tip=gripPoint.clone().add(new T.Vector3(-.75,.70,-.75)),target=new T.Vector3(tip.x,.42+Math.sin(t*5)*.02,tip.z),moving=roomPlayClock-wandPlay.lastMove<.35,primaryId=wandPlay.ownerId||activeCatId();
  if(wandSession!==wandPlay){wandSession=wandPlay;wandGrab=null;lastGrabOwner=null;lastCatch=t-2;wandPosition=cat.position.clone().setY(0);lurePosition.copy(target);}
  const buddy=state.family?.cats.find(r=>r.id!==primaryId),companion=buddy&&familyCanJoinShared(buddy.id)?getCompanion?.():null;
  if(wandGrab&&(t-wandGrab.started>=wandGrab.duration||wandGrab.owner!==primaryId&&!companion))wandGrab=null;
  if(!wandGrab)lurePosition.lerp(target,Math.min(1,dt*10));
  const to=lurePosition.clone().sub(wandPosition).setY(0),distance=to.length(),base=cat.userData.cat.shape.scale,reach=(wandGrab&&wandGrab.owner!==primaryId?1.40:.92)*base;
  let walking=false;if(!wandGrab||wandGrab.owner!==primaryId){if(Math.abs(distance-reach)>.025){let goal=lurePosition.clone().setY(0).addScaledVector(distance>.0001?to.clone().normalize():new T.Vector3(0,0,1),-reach);if(navigation){const edge=navigation.route(wandPosition.toArray(),lurePosition.toArray(),pathOptions()).goal;if(Math.hypot(edge[0]-lurePosition.x,edge[2]-lurePosition.z)>.04)goal.fromArray(edge);}const step=walkStep(wandPosition.toArray(),goal.toArray(),dt*(moving?2.3:1.4));if(step){walking=step.remaining>.07;wandPosition.fromArray(step.position);}else if(distance>reach)wandPosition.addScaledVector(to.normalize(),Math.min(distance-reach,dt*(moving?2.3:1.4)));else wandPosition.addScaledVector(distance>.0001?to.normalize():new T.Vector3(0,0,1),-Math.min(reach-distance,dt*1.4));}}
  if(!navigation){wandPosition.x=Math.max(-4.6,Math.min(4.6,wandPosition.x));wandPosition.z=Math.max(-2.95,Math.min(3.15,wandPosition.z));}
  if(!wandGrab&&moving&&t-lastCatch>1.30){
   const candidates=[{id:primaryId,cat,position:wandPosition.clone()}];if(companion)candidates.push({id:state.family.cats.find(r=>r.id!==primaryId).id,cat:companion,position:companion.position.clone().setY(0)});
   const available=candidates.map(c=>({...c,distance:c.position.distanceTo(lurePosition.clone().setY(0))})).filter(c=>c.distance>=.86*c.cat.userData.cat.shape.scale&&c.distance<=(c.id===primaryId?1.10*c.cat.userData.cat.shape.scale+.12:1.45*c.cat.userData.cat.shape.scale));
   available.sort((a,b)=>Number(a.id===lastGrabOwner)-Number(b.id===lastGrabOwner)||a.distance-b.distance);
   if(available.length){const c=available[0],forward=direction(c.position.toArray(),lurePosition.toArray());wandGrab={owner:c.id,started:t,duration:1.05,anchor:lurePosition.clone(),from:c.position,forward,yaw:heading(forward),scale:c.cat.userData.cat.shape.scale,counted:false};lastCatch=t;lastGrabOwner=c.id;}
  }
  let progress=null,catchPosition=null;
  if(wandGrab){
   const g=wandGrab;progress=Math.min(1,(t-g.started)/g.duration);const engage=smooth(progress/.28)*(1-smooth((progress-.76)/.24)),pull=smooth((progress-.20)/.16)*(1-smooth((progress-.72)/.28));
   catchPosition=g.from.clone().addScaledVector(g.forward,.10*g.scale*engage);lurePosition.copy(g.anchor).addScaledVector(g.forward,-.16*g.scale*pull);lurePosition.y+=.05*g.scale*pull;lurePosition.lerp(target,smooth((progress-.72)/.28));
   if(g.owner===primaryId)wandPosition.copy(catchPosition);
   if(progress>=.32&&!g.counted){g.counted=true;wandPlay.catches++;sound('toy');}
   lure.scale.set(1+pull*.08,1-pull*.08,1);
  }else lure.scale.setScalar(1);
  grip.position.copy(gripPoint);grip.rotation.z=-.6;pole.position.copy(gripPoint).add(tip).multiplyScalar(.5);const delta=tip.clone().sub(gripPoint);pole.scale.y=delta.length();pole.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
  const positions=ropeGeometry.attributes.position;for(let i=0;i<9;i++){const p=i/8,point=tip.clone().lerp(lurePosition,p);point.x+=Math.sin(p*Math.PI)*.10;point.z+=Math.sin(p*Math.PI)*.08;positions.setXYZ(i,point.x,point.y,point.z);}positions.needsUpdate=true;ropeGeometry.computeBoundingSphere();lure.position.copy(lurePosition);lure.rotation.z=Math.sin(t*7)*(wandGrab ? .06 : .15);
  const rect=projectBounds(grip,camera,canvas),r=canvas.getBoundingClientRect(),button=document.querySelector('#wandHandle');button.style.left=`${rect.x-r.x-13}px`;button.style.top=`${rect.y-r.y-10}px`;button.style.width=`${Math.max(48,rect.width+26)}px`;button.style.height=`${Math.max(48,rect.height+20)}px`;
  shared={kind:'wand',point:lurePosition.toArray(),moving,phase:wandGrab?'catch':moving?'chase':'rest',ownerId:wandGrab?.owner||null,progress,catchPosition:catchPosition?.toArray()||null,catchYaw:wandGrab?.yaw??0};
  const ownGrab=wandGrab?.owner===primaryId,p=wandPosition.toArray();
  return{position:p,yaw:ownGrab?wandGrab.yaw:heading(direction(p,lurePosition.toArray())),pose:ownGrab?'wand-catch':walking?'run':'wand-watch',target:lurePosition.toArray(),grabProgress:ownGrab?progress:null,pulse:0,fast:false,wand:true};
 }
 const api={cat:null,sharedTarget(){return shared;},setProps,describe,lightPosition(){const p=props.get('lamp');return p?.object.localToWorld(new T.Vector3(0,1.05,0));},prepareAntic,cancelAntic(stayUp=false){bug.visible=false;bugPhase=null;abort=api.cat&&!stayUp?{from:api.cat.position.toArray(),elapsed:0}:null;},pointerToGrip(x,y){const r=canvas.getBoundingClientRect();cursor.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(cursor,camera);return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-1.55),new T.Vector3())?.toArray();},plan(cat,dt,t){shared=null;api.cat=cat;bug.visible=false;bugPhase=null;advanceRoomPlay(dt);if(typeof advanceFamilyPair==='function')advanceFamilyPair(dt);cat=getCatById?.(roomPlayOwnerId())||cat;api.cat=cat;updateProps(dt);if(typeof bathInProgress==='function'&&(bathInProgress()||bathActive)){abort=null;wand.visible=false;return planBath(cat,dt,t);}bathMotion=null;const a=catAntic;if(a!==lastAntic){lastAntic=a;dropFrom=null;}if(a){wand.visible=false;return planAntic(a,dt);}const playing=updateWand(dt,t,cat);if(playing)return playing;if(abort){if(state.sleeping||abort.from[1]<.1)abort=null;else{abort.elapsed+=dt;const amount=Math.min(1,abort.elapsed/.65),position=mix(abort.from,[abort.from[0],0,abort.from[2]+.45],smooth(amount));position[1]+=Math.sin(amount*Math.PI)*.12;if(amount>=1)abort=null;return{position,yaw:cat.rotation.y,pose:'run',pulse:0};}}return null;},pose(cat,frame,t){
   if(frame.paused){applyLoafPose(cat,t);return;}if(frame.pose==='bath-hide'||frame.pose==='bath-hold'||frame.pose==='toilet-sniff'){applyLoafPose(cat,t);cat.userData.cat.head.rotation.y=.12+Math.sin(t*.7)*.06;}else if(frame.pose==='wand-catch')applyWandCatchPose(cat,frame.target,frame.grabProgress,t);else if(frame.pose==='wand-watch')applyPlayPose(cat,'mouse',0);else if(['bug-watch','bug-observe'].includes(frame.pose))applyBugHuntPose(cat,frame.target,frame.pose==='bug-observe'?0:frame.swat,t);else if(frame.pose==='push')applyRoomPushPose(cat,frame.pulse,frame.antic?.kind==='push'?Math.min(.85,Math.max(.25,(frame.antic.source.size[1]+.025)/cat.scale.y-.11)):.30);else if(frame.pose==='carry')applyRoomCarryPose(cat,t,frame.antic?.key==='cushion');else applyRoomRunPose(cat,t,frame.fast);
  },syncCarry(cat,frame,t){
   if(frame.pose==='wand-catch')applyWandCatchPose(cat,frame.target,frame.grabProgress,t);
   if(frame.carrying&&frame.antic&&!frame.antic.restored){const entry=props.get(frame.antic.key),object=entry.object;cat.updateMatrixWorld(true);const mouth=cat.userData.cat.head.localToWorld(new T.Vector3(0,-.21,.61)),forward=new T.Vector3(Math.sin(cat.rotation.y),0,Math.cos(cat.rotation.y));
    const p=mouth.addScaledVector(forward,entry.size[2]*.38);p.y-=entry.size[1]*.45;const pickupBlend=smooth(frame.pickupProgress??((frame.antic.elapsed-2.35)/.30));p.lerp(v3(frame.antic.source.position),1-pickupBlend);if(frame.releaseProgress)p.lerp(v3(frame.antic.moved.position),smooth(frame.releaseProgress));object.position.copy(p);object.rotation.set(0,cat.rotation.y,Math.sin(t*9)*.035);object.updateMatrixWorld(true);const b=solidPropBounds(object);if(b.min.y<.065)object.position.y+=.065-b.min.y;dropFrom=object.position.toArray();
   }
  },debug(){return{shared:shared?{...shared,point:[...shared.point]}:null,bath:typeof bathInProgress==='function'&&bathInProgress()?{mode:state.bath.mode,stage:state.bath.stage,undressed:state.bath.undressed}:null,bug:{visible:bug.visible,phase:bugPhase,position:bug.position.toArray()},idle:catIdle?{kind:catIdle.kind,elapsed:catIdle.elapsed,duration:catIdle.duration}:null,antic:catAntic?{kind:catAntic.kind,key:catAntic.key,elapsed:catAntic.elapsed,committed:catAntic.committed}:null,wand:wandPlay?{activeSeconds:wandPlay.activeSeconds,catches:wandPlay.catches,catching:wandGrab?{ownerId:wandGrab.owner,progress:shared?.progress??0}:null,lure:lurePosition.toArray(),grip:wandPlay.grip}:null,props:[...props].map(([key,p])=>({key,itemId:p.itemId,position:p.object.position.toArray(),rotation:p.object.rotation.toArray().slice(0,3),base:p.position,mess:!!roomObjectMess(key)}))};}};
 return api;
}
