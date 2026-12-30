import {initServingGraphics} from './serving3d.js?v=137';
import {restAnchor,centeredRestAnchor,restFacingYaw,fitRestingCat,restBounds,restSurface,placeOnRestSurface,placeOnGround,catContactBounds} from './rest-surfaces.js?v=131';
import {contactShadow,surfaceMaterial} from './render-quality.js?v=92';
import {addLights,softRenderer,updateRoomLight,lampShine,LAMP,unlit,createFrameWatch,lowerQuality,lightQuality} from './room-light3d.js?v=137';
import {initPlayGraphics} from './play3d.js?v=137';
import {buildWindow,buildWallShelf,SILL_FALLBACK,WALL_SHELF_FALLBACK} from './nooks3d.js?v=137';
import {EXTRA,T,group,box,ball,sphere,cyl,cone,line,mesh,mat,star,flower,fish,poop,objectModel,curtainModel,createCat,snowflakeRugPattern} from './models3d.js?v=137';
import {wallPatternMaterial,floorPlankColor,floorIcing} from './decor-patterns3d.js?v=122';
import {initCloseups} from './closeups3d.js?v=137';
import {initGraphics} from './graphics3d.js?v=137';
import {createRoomViewControls,roomCameraPose} from './view3d.js?v=118';
import {resetCatPose,applyPlayPose,applyScratchPose,applyLoafPose,applyRoomIdlePose,applyPostMealGroomPose,applyKneadPose,applyRoomAwakePose,applyRoomJumpPose,captureRoomPose,blendRoomPose,settlesDown,settleRoomPose,SETTLE_TIME,animateRoomToy,applyDrinkPose,drinkingAnchor,applyEatPose,eatingAnchor,applyMealRetreatPose,applyLitterPose,litterAnchor,applyPerchPose,applyCuddleSleepPose,applyRoomRunPose,applySharedRestPose,applySharedPlayPose,bugWithinReach} from './poses3d.js?v=137';
import {createBuriedWaste,updateBuriedWaste} from './litter-sand3d.js?v=137';
import {createRoomPlayGraphics} from './room-antics3d.js?v=137';
import {updateBathCat} from './bath3d.js?v=137';
import {createDogGraphics} from './dogs3d.js?v=137';
import {createFamilyGraphics,familyRestTarget,seatFitsTwo,familyGroomVeeGap,familyGroomLayout,familyContactGap} from './family3d.js?v=137';
import {createRoomPathfinder} from './room-paths.js?v=94';
import {continuousCatStep,continuousCatYaw,createCatAscent,createCatDescent,advanceCatAscent,advanceLitterRefusal} from './cat-motion.js?v=92';
import {chooseRoomDropTarget} from './room-drop-targets.js?v=92';
import {roomHidingSpots} from './room-hiding.js?v=92';
import {separateRoomCats,roomCatObstacle,catCoreBounds} from './room-contact.js?v=94';
import {catWheelAnchor,catWheelDropPoint,applyCatWheelPose,placeCatOnWheel,animateCatWheel} from './catwheel3d.js?v=137';

const room=document.querySelector('#room');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const targets={home:[0,0,.9],bed:[-3.1,0,.3],window:[-2.65,1.02,-2.72],cushion:[-1.6,.34,1.5],yarn:[-4.0,0,2.1],toilet:[3.9,.28,1.8],bowl:[1.65,0,2.70],furniture:[3.1,1.4,-.85],toy:[-2.0,0,2.85],shelf:[-4.72,1.21,-1.70],wallShelf:[-.08,2.04,-2.90],water:[.25,0,2.72]};
let renderer,scene,camera,world,roomCat,roomPlayGraphics,familyGraphics,dogGraphics,renderCatId='',catSignature='',decorSignature='',weatherSignature='',wasteSignature='',last=0,hovered=null;
let decorTargets={},studioHighlight=null,highlightKey='',highlightPairs=[],highlightMaterial=null;
const obstacleBounds=new WeakMap();
function floorObstacles(){const objects=[['bed',bedModel],['bed2',secondBedModel],['furniture',furnitureModel],['tower2',secondTowerModel],['shelf',shelfModel],['window',windowSill],['plant',decorTargets.plant?.[0]],['lamp',decorTargets.lamp?.[0]],['water',waterBowlModel],['cushion',cushionModel],['toy',toyModel],['yarn',yarnModel],...Object.entries(bowlModels).map(([id,obj])=>['bowl:'+id,obj]),...Object.entries(toiletModels).map(([id,obj])=>['toilet:'+id,obj])];return objects.filter(([,obj])=>obj).map(([key,obj])=>{obj.updateWorldMatrix(true,true);const signature=obj.matrixWorld.elements.join(','),saved=obstacleBounds.get(obj);if(saved?.signature===signature)return{key,...saved.rect};const b=new T.Box3();obj.traverseVisible(n=>{if(n.isMesh&&n.name!=='soft-contact-shadow')b.union(new T.Box3().setFromObject(n,true));});const rect={minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z};obstacleBounds.set(obj,{signature,rect});return{key,...rect};});}
function roomWalkBounds(){const l=familyRoomLayout();return{minX:l.x-l.width/2+.12,maxX:l.x+l.width/2-.12,minZ:l.z-l.depth/2+.12,maxZ:l.z+l.depth/2-.12};}
const roomPaths=createRoomPathfinder({getObstacles:floorObstacles,getBounds:roomWalkBounds});
function roomHidingContext(cat,{narrow=false}={}){
 const entries=hotspots.filter(h=>!h.obj.userData.familyId&&!['cat','rug'].includes(h.obj.userData.action)).map(h=>({key:h.obj.userData.action,object:h.obj,label:h.obj.userData.label?.split(' · ')[0]}));
 for(const [key,objects]of Object.entries(decorTargets))if(!['wall','floor','rug'].includes(key))for(const [index,object]of objects.entries())if(object&&!entries.some(e=>e.object===object))entries.push({key:key+':'+index,object,label:'장식'});
 for(const [index,object]of curtains.entries())entries.push({key:'curtain:'+index,object,label:'커튼'});
 const objects=entries.map(e=>{e.object.updateWorldMatrix(true,true);const b=new T.Box3();e.object.traverseVisible(n=>{if(n.isMesh&&n.name!=='soft-contact-shadow')b.union(new T.Box3().setFromObject(n,true));});return{key:e.key,label:e.label,minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,maxY:b.max.y};}).filter(o=>o.maxY>.10);
 const scale=cat.userData.cat.shape.scale,radius=1.03*scale+.12,pathOptions={radius:(narrow?.28:.46)*scale+(narrow?.08:.12),wallRadius:(narrow?.46:1.03)*scale+.12,ignore:[cat.userData.restModel?.userData.action].filter(Boolean)},bounds=roomWalkBounds(),from=cat.userData.logicalPosition?.toArray()||cat.position.toArray();
 return{spots:roomHidingSpots(objects,{from,viewer:camera.position.toArray(),radius,navigation:roomPaths,bounds,pathOptions}),bounds,radius,pathOptions};
}
function placeCentralRug(model){const l=familyRoomLayout(),preferred=[l.x+(familyCount()>1?.2:0),1.05],rects=floorObstacles().filter(r=>!r.key.startsWith('toilet:')),candidates=[];for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++)candidates.push([preferred[0]+i*.1,preferred[1]+j*.1]);candidates.sort((a,b)=>Math.hypot(a[0]-preferred[0],a[1]-preferred[1])-Math.hypot(b[0]-preferred[0],b[1]-preferred[1]));const center=candidates.find(([x,z])=>x-1.8>l.x-l.width/2&&x+1.8<l.x+l.width/2&&z-1.4>l.z-l.depth/2&&z+1.4<l.z+l.depth/2&&!rects.some(r=>{const dx=x-Math.max(r.minX,Math.min(r.maxX,x)),dz=z-Math.max(r.minZ,Math.min(r.maxZ,z));return(dx/1.82)**2+(dz/1.40)**2<1;}))||preferred;model.position.set(center[0],0,center[1]);targets.rug=[center[0],0,center[1]];}
let toiletModels={},bowlModels={},foodGroups=new Map(),shelfModel=null,wallShelfModel=null,waterBowlModel=null,shelfClimb=null,bedModel,furnitureModel,secondBedModel=null,secondTowerModel=null,secondWasteGroup=null,secondWasteSignature='',activeRestModel=null,groundSurfaces=[],wasteGroup,sky,weatherParticles,lampLight,windowSill,yarnModel,toyModel,cushionModel,curtains=[],hotspots=[],viewControls,cutaway={left:[],back:[]};
const cursor=new T.Vector2(),ray=new T.Raycaster();let catPosition=new T.Vector3(...targets.home);const catActors=new Map();
const carryHint=document.createElement('div');carryHint.id='carryHint';carryHint.hidden=true;room.append(carryHint);const waterSupply=document.querySelector('#waterSupply');
const hint=document.createElement('div');hint.className='room-object-hint';hint.setAttribute('aria-hidden','true');room.append(hint);
const familyNameTags=['first','second'].map(id=>{const tag=document.createElement('span');tag.className='family-cat-badge';tag.hidden=true;room.append(tag);return{id,tag};});
const hotspotLayer=document.createElement('div');hotspotLayer.className='room-hotspots';room.append(hotspotLayer);

export function makeRenderer({shadows=false,alpha=true}={}){
 const r=new T.WebGLRenderer({antialias:true,alpha,powerPreference:'high-performance'});
 r.setPixelRatio(Math.min(devicePixelRatio||1,2));r.outputColorSpace=T.SRGBColorSpace;r.shadowMap.enabled=shadows;
 return softRenderer(r);
}
export const lightScene=addLights;
export function clearGroup(g){
 if(!g)return;g.userData.cat?.bathVisual?.dispose();g.traverse(n=>{if(n.isMesh&&!n.geometry.userData.shared)n.geometry.dispose();});g.removeFromParent();
}
export function projectPoint(point,cam,el){const r=el.getBoundingClientRect(),v=point.clone().project(cam);return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2};}
export function projectBounds(obj,cam,el){
 const bounds=new T.Box3().setFromObject(obj),points=[];
 for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])points.push(projectPoint(new T.Vector3(x,y,z),cam,el));
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y);return new DOMRect(Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
}
function register(obj,action,label){obj.userData.action=action;obj.userData.label=label;
 const button=document.createElement('button');button.className='room-hotspot';button.type='button';button.setAttribute('aria-label',label);button.dataset.action=action;button.addEventListener('click',e=>activate(button.dataset.action,e.detail===0));
 button.addEventListener('focus',()=>showHint(obj,label));button.addEventListener('blur',()=>{hint.classList.remove('visible');});
 hotspotLayer.append(button);hotspots.push({obj,button});return obj;
}
const DROP_ACTIONS=new Set(['rug','hearth','bed','bed2','tower2','window','cushion','yarn','furniture','toy','shelf','wallShelf','water','bowl','family-bowl:second','toilet','family-toilet:second','shelf-book-0','shelf-book-1','shelf-book-2','shelf-book-3','shelf-plant']);
function activate(action,keyboard=false,picked=null){
 if($('#decorStudio').open){const obj=picked||hotspots.find(h=>h.obj.userData.action===action)?.obj,id=obj?.userData.familyId||(action==='cat'?activeCatId():action?.startsWith('family-cat:')?action.slice(11):null);if(id){touchRoomCat(id);return;}if(decorStudioMode==='room'&&obj?.userData.decorSlot)selectDecorInstance(obj.userData.decorSlot,obj.userData.decorIndex||0);return;}

 if(catCarry){if(DROP_ACTIONS.has(action)){const origin=catCarry.origin.slice(),dropPoint=catCarry.point.slice(),ok=endCatCarry(action);if(!ok)catPosition.fromArray(origin);else positionDroppedCat(action,dropPoint);}return;}
 if(action==='cat'&&bathInProgress()){catchBathCat();return;}
 if(bathInProgress()&&!bathActive&&state.bath.mode==='hidden'&&action===state.bath.hideSpot?.key){catchBathCat();return;}
 if(action==='bowl'||action.startsWith('family-bowl:')){openFoodServing(action==='bowl'?'first':action.slice(12));return;}
 if(action==='water'){openWaterServing();return;}
 if(action.startsWith('family-toilet:')){if(selectFamilyCat(action.slice(14)))openLitterZoom();return;}
 if(action==='toilet'){if(familyCount()<2||selectFamilyCat('first'))openLitterZoom();return;}
 if(restoreRoomObject(action))return;
 if(action.startsWith('family-cat:')){touchRoomCat(action.slice(11));return;}
 if(action==='cat'){touchRoomCat(activeCatId());return;}
 if(DROP_ACTIONS.has(action))toast('고양이를 길게 눌러 들어 올린 뒤 여기에 놓아주세요.');
}
let carryPointerStart=null;
function pointerWorld(e){const r=renderer.domElement.getBoundingClientRect();cursor.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(cursor,camera);return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-1),new T.Vector3());}
function dropObjectAt(e){if(!e)return null;const r=renderer.domElement.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return null;cursor.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(cursor,camera);let direct=null;for(const hit of ray.intersectObjects(world.children,true)){if(!objectVisible(hit.object))continue;let obj=hit.object;while(obj&&!obj.userData.action)obj=obj.parent;if(obj&&DROP_ACTIONS.has(obj.userData.action)){direct=obj.userData.action;break;}}const candidates=hotspots.filter(h=>DROP_ACTIONS.has(h.obj.userData.action)&&objectVisible(h.obj)).map(h=>({action:h.obj.userData.action,obj:h.obj,rect:projectBounds(h.obj,camera,renderer.domElement)}));return chooseRoomDropTarget({x:e.clientX,y:e.clientY},candidates,{direct,margin:e.pointerType==='mouse'?30:44,catId:catCarry?.id||activeCatId()})?.obj||null;}
function clearDropHint(){for(const h of hotspots)h.button.classList.remove('drop-ready');}
function liftCat(e,candidate){const obj=pickObject(e),id=typeof candidate==='string'?candidate:obj?.userData.action==='cat'?activeCatId():obj?.userData.familyId;if(!id||!beginCatCarry(id))return false;carryPointerStart=pointerWorld(e);hint.classList.remove('visible');return true;}
function moveLiftedCat(e){if(!catCarry)return;const point=pointerWorld(e);if(point&&carryPointerStart){const layout=familyRoomLayout();catCarry.point=[Math.max(-4.7,Math.min(layout.x+layout.width/2-.4,catCarry.origin[0]+point.x-carryPointerStart.x)),catCarry.origin[1],Math.max(-2.9,Math.min(layout.z+layout.depth/2-.4,catCarry.origin[2]+point.z-carryPointerStart.z))];}const obj=dropObjectAt(e);catCarry.drop=obj?.userData.action||null;clearDropHint();if(obj)hotspots.find(h=>h.obj===obj)?.button.classList.add('drop-ready');carryHint.textContent=obj?'여기에 놓기 · '+obj.userData.label:'가구나 그릇 위에 내려놓아 주세요';}
function positionDroppedCat(action,dropPoint=null){const id=activeCatId();let point=action==='toilet'||action.startsWith('family-toilet:')?litterAnchor(roomCat,familyToiletPoint(id),familyToiletScale(id)):action==='water'?drinkingAnchor(roomCat,familyWaterPoint(id),familyWaterYaw(id),familyWaterPitch(id)):action==='bowl'||action.startsWith('family-bowl:')?eatingAnchor(roomCat,familyMealPoint(id),familyMealYaw(id)):null;if(!point){const key=/^shelf-book-/.test(action)||action==='shelf-plant'?'wallShelf':action,model=key==='wallShelf'?wallShelfModel:key==='shelf'?shelfModel:familyModels()[key];point=model?.userData.catWheel?catWheelDropPoint(roomCat,model,dropPoint||catPosition.toArray()):key==='window'?targets.window:restAnchor(model)?.toArray()||targets[key]||targets.home;if(model?.userData.catWheel&&roomMovement){roomMovement.wheelPosition=point.slice();roomMovement.arrived=true;state.roomMotion=roomMovement;}}catPosition.fromArray(point);roomCat.userData.ascent=null;roomCat.userData.descent=null;roomCat.userData.contactOffset=new T.Vector3();roomCat.userData.navigation=null;roomCat.userData.lastRoomPose=null;roomCat.userData.restModel=null;if(['shelf','wallShelf'].includes(roomMovement?.kind))roomCat.userData.shelfClimb={token:roomMovement.token,from:catPosition.clone(),elapsed:1.7};}
function dropLiftedCat(e,cancel=false){if(!catCarry)return;const origin=catCarry.origin.slice(),dropPoint=catCarry.point.slice(),action=cancel?null:dropObjectAt(e)?.userData.action,ok=endCatCarry(action,cancel);if(ok)positionDroppedCat(action,dropPoint);else catPosition.fromArray(origin);carryPointerStart=null;clearDropHint();}
function addObject(kind,color,position,scale=1,action,label){const obj=objectModel(kind,color);obj.position.set(...position);obj.scale.setScalar(scale);world.add(obj);if(['bed','sofa','green','basketbed','cloudbed','berrybed','floorlamp','beanbag','ottoman','hammock','roundchair','catperch','donutbed','cardboardbed','catboxbed','sleighbed','gingertower','candylamp','poinsettia'].includes(kind))contactShadow(obj,.75,.5,.18);if(action)register(obj,action,label);return obj;}
function addCurtain(x,item){const g=curtainModel(item);g.position.set(x,2.25,-3.05);world.add(g);curtains.push(g);return g;}
function ornament(item,parent=world){const kind=item.kind,g=group(parent,3.0,3.25,-3.35);g.name='room-ornament';
 if(kind==='none')return g;
 if(['cloudmobile','lanterns','heartmobile','leafgarland','macrame','xmasgarland'].includes(kind)){g.add(objectModel(kind,item.color));return g;}
 line(g,[[-2.1,0,0],[0,-.3,.05],[2.1,0,0]],'#9e896d',.018);
 const palette=['#c9978f','#ddc486','#a8b59a','#b9a9c5'];
 for(let i=0;i<7;i++){const x=-1.9+i*.63,y=-Math.sin((i+1)/8*Math.PI)*.3;
  if(kind==='garland'){const f=cone(g,palette[i%4],x,y-.18,.03,.16,.35,3);f.rotation.z=Math.PI;f.rotation.y=Math.PI/2;}
  else if(kind==='lights'){line(g,[[x,y,0],[x,y-.14,0]],'#8c8067',.012);const bulb=ball(g,'#f2d9a5',x,y-.2,0,.085,.11,.085);bulb.material=mat('#f2d9a5',{emissive:'#b08339',emissiveIntensity:.3});}
  else{line(g,[[x,y,0],[x,y-.26-(i%2)*.13,0]],'#b9aa8b',.009);const s=star(g,item.color,.15);s.position.set(x,y-.4-(i%2)*.13,0);}
 }return g;
}
function placeBeside(extra,original,gap=.16){const bounds=obj=>{obj.updateWorldMatrix(true,true);const b=new T.Box3();obj.traverseVisible(n=>{if(n.isMesh&&n.name!=='soft-contact-shadow')b.union(new T.Box3().setFromObject(n,true));});return b;};const a=bounds(original),b=bounds(extra);extra.position.x+=a.max.x-b.min.x+gap;extra.position.z=original.position.z;}
// v117: a fireplace in the cabinet slot adds a floor seat in front of it ('hearth'), clear of other furniture.
let hearthFront=null;
function clearFloorSpot(candidates,radius,avoid=[],skip=[]){const rects=floorObstacles().filter(r=>!skip.includes(r.key)),b=roomWalkBounds();return candidates.find(([x,,z])=>x-radius>b.minX&&x+radius<b.maxX&&z-radius>b.minZ&&z+radius<b.maxZ&&!rects.some(r=>Math.hypot(x-Math.max(r.minX,Math.min(r.maxX,x)),z-Math.max(r.minZ,Math.min(r.maxZ,z)))<radius)&&avoid.every(p=>Math.hypot(x-p[0],z-p[2])>=radius*2))||null;}
const HEARTH_RADIUS=.46*.8+.12,HEARTH_YAW=.35;
function buildHearth(shelf){
 delete targets.hearth;delete targets.hearth2;hearthFront=null;if(!shelf?.kind?.startsWith('fireplace')||!shelfModel)return;
 shelfModel.updateWorldMatrix(true,true);const at=(x,z)=>{const p=shelfModel.localToWorld(new T.Vector3(x,0,z));return[p.x,0,p.z];},near=[],far=[];
 // The hearth rug and the dozing cat sit right in front of the fire opening; a second cat lies beside it.
 // The raised window sill is no floor obstacle here.
 for(const z of [.95,1.1,1.25])for(const x of [0,.15,-.15,.3,-.3])near.push(at(x,z));for(const z of [1.95,1.75,2.15])for(const x of [-.5,.5,-.3,.3,-.7,.7])far.push(at(x,z));
 targets.hearth=clearFloorSpot(near,HEARTH_RADIUS,[],['window'])||at(0,1.05);targets.hearth2=clearFloorSpot([...near,...far],HEARTH_RADIUS,[targets.hearth],['window'])||targets.hearth;hearthFront=at(0,.9);
 const rugAt=at(0,1.1),rug=group(world,rugAt[0],0,rugAt[2]);rug.name='hearth-rug';rug.rotation.y=shelfModel.rotation.y;
 const base=cyl(rug,'#c98f6e',0,.058,0,.62,.62,.02,18),top=cyl(rug,'#e7c7a3',0,.07,0,.52,.52,.012,18);base.scale.z=top.scale.z=.72;for(const m of [base,top])m.castShadow=false;
 register(top,'hearth','벽난로 앞 · 불 쬐기');groundSurfaces.push(base,top);
}
// Mutual grooming sometimes starts by the fire: the spot by the hearth where the V fits, preferring the one where beds
// and towers hide the least of the two faces (they may be partly hidden). The cats may sit under the raised window sill.
// A cat counts as visible when a ray from its head toward the camera clears every tall object, the window sill included.
function viewBlockers(){const boxes=[];for(const o of [bedModel,secondBedModel,furnitureModel,secondTowerModel,decorTargets.plant?.[0],shelfModel,cushionModel,windowSill,decorTargets.lamp?.[0]])o?.traverseVisible(n=>{if(n.isMesh&&n.name!=='soft-contact-shadow')boxes.push(new T.Box3().setFromObject(n,true).expandByScalar(.03));});return boxes;}
function hiddenFromView(p,view,boxes,head=.5){const pitch=viewControls?.value?.pitch??.42,dir=new T.Vector3(Math.sin(view)*Math.cos(pitch),Math.sin(pitch),Math.cos(view)*Math.cos(pitch)),q=new T.Vector3();
 for(let t=.25;t<=6;t+=.1){q.set(p[0],head,p[2]).addScaledVector(dir,t);if(q.y>2.2)break;if(boxes.some(b=>b.containsPoint(q)))return true;}return false;}
function hearthGroomCenter(pair){
 if(!hearthFront||!pair||!shelfModel)return null;pair.atHearth??=Math.random()<.5;if(!pair.atHearth)return null;if(pair.hearthCenter)return pair.hearthCenter;
 const actors=(state.family?.cats||[]).map(c=>getCatActor(c.id));if(actors.length<2||actors.some(a=>!a))return null;
 const gap=familyGroomVeeGap(actors),radius=Math.max(...actors.map(a=>.46*a.userData.cat.shape.scale+.12)),view=pair.groomView??viewControls?.value?.yaw??0,boxes=viewBlockers();let best=null;
 // The V sits right in front of the fire opening and may turn up to ~35 degrees away from the camera to fit.
 // Hidden heads only break ties between those spots; only when no V fits there do the cats groom on the rug.
 for(let a=.3;a<=1.11;a+=.2)for(let b=-.4;b<=.41;b+=.2){const p=shelfModel.localToWorld(new T.Vector3(b,0,.9+a)),c=[p.x,0,p.z],dist=Math.hypot(a,b*.8);if(best&&dist>=best.score)continue;
  for(const turn of [0,-.3,.3,-.6,.6]){let score=dist+.8*Math.abs(turn);if(best&&score>=best.score)continue;const yaw=view+turn,vee=familyGroomLayout(c,gap,yaw);
   if(!vee.every(v=>clearFloorSpot([v.position],radius,[],['window'])))continue;for(const v of vee)for(const k of [.3,.75])if(hiddenFromView([c[0]-Math.sin(v.yaw)*k,0,c[2]-Math.cos(v.yaw)*k],view,boxes,.45))score+=.05;
   if(!best||score<best.score)best={c,yaw,score};}}
 if(!best){pair.atHearth=false;return null;}
 pair.hearthCenter=best.c;pair.groomView=best.yaw;pair.navigationIgnore=['window'];return best.c;
}
function buildRoom(d){
 clearGroup(world);world=group(scene);decorTargets={};toiletModels={};foodGroups=new Map();bowlModels={};hotspots=[];hotspotLayer.replaceChildren();curtains=[];cutaway={left:[],back:[]};shelfModel=null;wallShelfModel=null;waterBowlModel=null;cushionModel=null;toyModel=null;secondBedModel=null;secondTowerModel=null;secondWasteGroup=null;
 const playProps=[],prop=(object,key,label,useLabel='',supportY=null)=>{if(!object)return object;if(!object.userData.action)register(object,key,label);playProps.push({key,object,itemId:roomPropItem(key,d),label,useLabel,supportY});return object;};
 const wallItem=decorItem(d.wall),floorItem=decorItem(d.floor),wall=wallItem.color,floor=floorItem.color,icing=floorIcing(floorItem);const floorSelection=group(world);decorTargets.floor=[floorSelection];
 const layout=familyRoomLayout(),{width,depth,x:cx,z:cz}=layout;
 box(world,'#b4a28b',cx,-.24,cz,width-.05,.44,depth-.06).name='room-floor-base';
 box(world,'#d5c5aa',cx,-.055,cz,width,.12,depth-.01);
 const cols=familyCount()>1?6:5,rows=familyCount()>1?16:13,pw=width/cols,pd=(depth-.14)/rows;
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const shade=new T.Color(floorPlankColor(floorItem,row,col,floor)).multiplyScalar(.96+((row*3+col)%4)*.018).getStyle(),px=cx-width/2+pw*(col+.5),pz=cz-depth/2+.07+pd*(row+.5);
  const plank=box(floorSelection,shade,px,.012,pz,pw-.015,.075,pd-.013);plank.material=surfaceMaterial('wood',shade);plank.castShadow=false;
  if(icing)for(const e of [-1,1]){const line=box(floorSelection,icing,px+e*(pw/2-.07),.052,pz,.03,.008,pd-.12);line.castShadow=false;}
 }
 cutaway.left.push(box(world,wall,-5.12,1.8,cz,.2,3.7,depth-.05));
 const wallEnd=cx+width/2-.08,wallStart=-1.55;
 cutaway.back.push(box(world,new T.Color(wall).multiplyScalar(.96).getStyle(),(wallEnd+wallStart)/2,1.8,-3.50,wallEnd-wallStart,3.7,.2));
 cutaway.back.push(box(world,wall,-4.435,1.8,-3.50,1.37,3.7,.2));
 cutaway.back.push(box(world,wall,-2.65,.46,-3.50,2.2,1.02,.2));
 cutaway.back.push(box(world,wall,-2.65,3.38,-3.50,2.2,.54,.2));
 box(world,'#c4b598',cx,.15,-3.34,width-.3,.23,.13);box(world,'#c4b598',-4.98,.15,cz,.13,.23,depth-.35);
 box(world,'#e9deca',cx,3.66,-3.50,width,.15,.25);box(world,'#e9deca',-5.1,3.66,cz,.25,.15,depth-.05);
 for(const piece of [...cutaway.left,...cutaway.back]){const side=piece===cutaway.left[0],s=piece.scale,o=piece.position,m=wallPatternMaterial(wallItem,'#'+piece.material.color.getHexString(),side?[s.z,s.y]:[s.x,s.y],side?[-(o.z+s.z/2),o.y-s.y/2]:[o.x-s.x/2,o.y-s.y/2]);if(m)piece.material=m;}
 decorTargets.wall=[...cutaway.left,...cutaway.back];for(const wall of decorTargets.wall)wall.castShadow=false;
 const windowGroup=group(world,-2.65,2.07,-3.37);
 // v125: the frame, sill and trims follow the bought 창틀 item (nooks3d.js); the sill seat keeps its place.
 const windowParts=buildWindow(windowGroup,decorItem(d.sill)||SILL_FALLBACK),windowFrame=windowParts.frame;cutaway.back.push(windowFrame);windowFrame.traverse(o=>{if(o.isMesh)o.castShadow=false;});
 sky=windowParts.sky;windowSill=windowParts.sill;register(windowGroup,'window','창문 전체 · 창가에서 바깥 구경하기');
 const curtain=decorItem(d.curtain);addCurtain(-3.79,curtain);addCurtain(-1.51,curtain);
 const rod=cyl(world,'#a08c6f',-2.65,3.33,-2.92,.035,.035,2.85,8);rod.rotation.z=Math.PI/2;
 for(const x of [-4.12,-1.18])ball(world,'#bba580',x,3.33,-2.92,.065);
 // A small gallery and shelf make the room read as a miniature home.
 const picture=objectModel(decorItem(d.wallart).kind,decorItem(d.wallart).color);picture.position.set(-5,2.65,0);picture.rotation.y=Math.PI/2;world.add(picture);decorTargets.wallart=[picture];
 wallShelfModel=group(world);wallShelfModel.name='raised-book-shelf';wallShelfModel.userData.restObstacles=[];
 buildWallShelf(wallShelfModel,decorItem(d.wallshelf)||WALL_SHELF_FALLBACK);register(wallShelfModel,'wallShelf','벽선반 · 위로 올라가기');
 for(let i=0;i<4;i++){const h=.46+(i%2)*.06,book=box(world,['#b4bba2','#d1aaa2','#d6bf8f','#b5b6c8'][i],.60+i*.17,2.04+h/2,-2.48,.12,h,.27);prop(book,'shelf-book-'+i,'선반 위 작은 책 '+(i+1),'',2.04);wallShelfModel.userData.restObstacles.push(book);}
 const tiny=objectModel('green','#93a079');tiny.scale.setScalar(.37);tiny.position.set(1.81,2.04,-2.49);world.add(tiny);prop(tiny,'shelf-plant','선반 위 작은 화분','',2.04);wallShelfModel.userData.restObstacles.push(tiny);
 const rug=decorItem(d.rug),rugModel=group(world);rugModel.name='central-room-rug';
 if(EXTRA.rug[rug.kind]){const [r,rugTop]=EXTRA.buildRug(rugModel,rug);register(rugTop,'rug','러그 · 뒹굴뒹굴하기');groundSurfaces=[r,rugTop];decorTargets.rug=[r,rugTop];}else{
 const r=cyl(rugModel,rug.palette?.[0]||rug.color,0,.08,0,1.74,1.74,.055,24);r.scale.z=.76;
 const rugTop=cyl(rugModel,rug.color,0,.113,0,1.62,1.62,.025,24);rugTop.scale.z=.76;register(rugTop,'rug','러그 · 뒹굴뒹굴하기');
 groundSurfaces=[r,rugTop];decorTargets.rug=[r,rugTop];
 for(let i=0;i<24;i++){const a=i*Math.PI/12,x=Math.cos(a)*1.5,z=Math.sin(a)*1.13;const stitch=box(rugModel,rug.palette?.[2]||'#d7debd',x,.132,z,.065,.008,.022);stitch.rotation.y=-a;}
 if(rug.kind==='snowflake')snowflakeRugPattern(rugModel);
 }
 const bed=decorItem(d.bed);bedModel=addObject(bed.kind,bed.color,targets.bed,1.12,'bed',bed.name+' · 쉬러 가기');
 const shelf=decorItem(d.shelf);if(shelf.kind!=='none'){shelfModel=addObject(shelf.kind,shelf.color,[targets.shelf[0],0,targets.shelf[2]],1,'shelf',shelf.name+' · 위로 올라가기');shelfModel.rotation.y=Math.PI/2;}
 const toy=decorItem(d.toy);if(toy.kind!=='none'){toyModel=addObject(toy.kind,toy.color,[-2.95,.03,2.40],.85,'toy',toy.name+' · 장난치기');toyModel.rotation.y=Math.atan2(.98,.62);prop(toyModel,'toy',toy.name,' · 함께 놀기');}
 const furn=decorItem(d.furniture);furnitureModel=addObject(furn.kind,furn.color,[3.1,0,-.85],1.12,'furniture',furn.name+' · 사용하기');
 if(familyCount()>1){const extra=decorExtraAppearance(),bedItem=decorItem(extra.bed)||decorItem('bed-house'),towerItem=decorItem(extra.tower)||decorItem('tree');if(bedItem.kind!=='none'){secondBedModel=addObject(bedItem.kind,bedItem.color,targets.bed,1.12,'bed2','추가 침대 · 쉬기');placeBeside(secondBedModel,bedModel,.025);}if(towerItem.kind!=='none'){secondTowerModel=addObject(towerItem.kind,towerItem.color,[3.1,0,-.85],1.12,'tower2','추가 캣타워 · 쉬기');placeBeside(secondTowerModel,furnitureModel);}}
 const rightSide=familyCount()>1?6.15:4.5,plant=decorItem(d.plant);if(plant.kind!=='none'){const model=prop(addObject(plant.kind,plant.color,[rightSide,0,-2.55],1.12),'plant',plant.name);decorTargets.plant=[model];}
 const cushion=decorItem(d.cushion);if(cushion.kind!=='none'){cushionModel=addObject(cushion.kind,cushion.color,[-1.6,.07,familyCount()>1?3.35:2.85],1.26,'cushion',cushion.name+' · 꾹꾹이 하기');prop(cushionModel,'cushion',cushion.name,' · 꾹꾹이 하기');}
 yarnModel=addObject('yarn','#d7a48e',[-4.35,.06,3.05],.9,'yarn','실뭉치 · 함께 놀기');prop(yarnModel,'yarn','실뭉치',' · 함께 놀기');
 for(const id of familyCount()>1?['first','second']:['first']){
  const point=familyBowlPoint(id),name=familyCat(id).name,model=addObject('bowl',null,[point[0],.03,point[2]],1,id==='first'?'bowl':'family-bowl:'+id,name+'의 밥그릇 · 선택한 밥 주기');model.name='food-bowl-'+id;model.userData.ownerId=id;bowlModels[id]=model;
  const food=group(world,point[0],.03,point[2]);food.name=id==='first'?'served-food':'served-food-second';food.userData.ownerId=id;foodGroups.set(id,food);
  const tp=familyToiletPoint(id),scale=familyToiletScale(id);toiletModels[id]=addObject('toilet',null,tp,scale,id==='first'?'toilet':'family-toilet:'+id,name+'의 화장실 · 감자캐기');
  const waste=group(world,...tp);waste.scale.setScalar(scale);if(id==='first'){wasteGroup=waste;wasteSignature='';}else{secondWasteGroup=waste;secondWasteSignature='';}
 }
 waterBowlModel=addObject('waterbowl',null,[.25,.03,2.72],1,'water','물그릇 · 물 마시기');waterBowlModel.name='default-water-bowl';
 const lamp=decorItem(d.lamp);if(lamp&&lamp.kind!=='none'){const model=prop(addObject(lamp.kind,lamp.color,[.85,0,-1.55],1.14),'lamp',lamp.name);decorTargets.lamp=[model];}
 if(lampLight)scene.remove(lampLight);lampLight=new T.PointLight('#ffd99a',0,5,1.7);lampLight.position.set(.85,1.2,-1.55);scene.add(lampLight);
 buildHearth(shelf);
 decorTargets.ornament=[ornament(decorItem(d.ornament))];Object.assign(decorTargets,{bed:[bedModel,secondBedModel],furniture:[furnitureModel,secondTowerModel],cushion:[cushionModel],shelf:[shelfModel],toy:[toyModel],curtain:curtains,sill:[windowGroup],wallshelf:[wallShelfModel]});placeCentralRug(rugModel);roomPaths.clear();for(const[slot,objects]of Object.entries(decorTargets))for(const[index,obj]of objects.entries())if(obj){obj.userData.decorSlot=slot;obj.userData.decorIndex=slot==='curtain'?0:index;}weatherSignature='';roomPlayGraphics.setProps(playProps);resize();applyRoomCamera(viewControls.value);
}
let roomSky={night:false,clear:false};
// v130: the room follows the sky outside its window: sunbeam on clear days, warm lights at night.
// nyangRoomDim below 1 also tells the fireplace and the fairy lights (models3d.js) to glow as in the dark.
const NIGHT_BACK=new T.Color('#34314f'),firePoint=new T.Vector3(),treePoint=new T.Vector3();
function lightRoom(){
 const dim=globalThis.nyangRoomDim||1,lamp=decorTargets.lamp?.[0],kind=decorItem((previewDecor||state.decor).lamp)?.kind;
 updateRoomLight(scene,{...roomSky,dim,window:cutaway.back[0]?.visible!==false,centerX:familyRoomLayout().x,fire:hearthFront&&shelfModel?shelfModel.localToWorld(firePoint.set(0,1,1.7)):null,tree:lamp&&kind==='xmastree'?treePoint.set(lamp.position.x+.5,1.7,lamp.position.z+1.6):null});
 renderer.setClearColor(NIGHT_BACK,roomSky.night?1:0);// by day the page's cream shows behind the room
 if(roomSky.night)globalThis.nyangRoomDim=Math.min(dim,.99);
}
const slowFrames=createFrameWatch();
function buildWeather(){
 const snapshot=usableWeather()?weatherSnapshot:null,info=snapshot?weatherCodeInfo(snapshot.code):{key:'unknown'},day=snapshot?snapshot.isDay:new Date().getHours()>=6&&new Date().getHours()<18;
 const sig=info.key+day;if(weatherSignature===sig)return;weatherSignature=sig;
 while(sky.children.length){const child=sky.children[0];clearGroup(child);}
 const night=!day,cloudy=['cloudy','rain','storm','fog'].includes(info.key);
 box(sky,night?'#536580':cloudy?'#b5c6c6':'#b7d6dd',0,0,0,2.12,1.93,.025);
 // Low hills stay inside the actual window opening.
 const hills=[[-.73,-.87,.4],[-.1,-.88,.38],[.65,-.9,.44]];
 for(const [x,y,s] of hills)ball(sky,night?'#71817f':'#a2b59a',x,y,.03,s,.2,.05);
 if(info.key==='unknown'){for(const x of [-.2,0,.2])ball(sky,'#d8e1d9',x,.1,.06,.035);}
 else if(!cloudy){if(day){ball(sky,'#f4d18d',.53,.46,.04,.2,.2,.04);for(let i=0;i<8;i++){const a=i*Math.PI/4;const b=box(sky,'#e9d099',.53+Math.cos(a)*.29,.46+Math.sin(a)*.29,.04,.065,.025,.02);b.rotation.z=a;}}
 else{ball(sky,'#66789a',.5,.43,.03,.3,.3,.02);ball(sky,'#fdf2c4',.5,.43,.05,.21,.21,.03);ball(sky,'#536580',.6,.5,.08,.18,.18,.03);for(const [x,y] of [[-.7,.65],[-.5,.1],[.02,.72],[.72,-.02]])ball(sky,'#e8e4cb',x,y,.04,.025);}}
 if(['partly','cloudy','rain','snow','storm','fog'].includes(info.key))for(const [x,y] of [[-.4,.45],[.5,.15]])for(let i=0;i<3;i++)ball(sky,night?'#8895a7':'#e1e6dc',x+(i-1)*.17,y+(i===1?.08:0),.08,.2,.12,.055);
 roomSky={night,clear:['clear','partly'].includes(info.key)};
 weatherParticles=group(sky);if(['rain','snow','storm'].includes(info.key))for(let i=0;i<18;i++){const x=-.95+((i*17)%19)/10,y=-.75+((i*7)%15)/10;if(info.key==='snow')ball(weatherParticles,'#f6f6e8',x,y,.12,.025);else{const p=box(weatherParticles,'#86a9b8',x,y,.12,.018,.11,.02);p.rotation.z=-.2;}}
 unlit(sky);
}
function updateFood(){for(const [id,food]of foodGroups)drawBowlFood(food,mealInBowl(id));}
function drawBowlFood(foodGroup,meal){
 const remaining=meal?1-mealFraction(meal):0;
 const sig=(meal?.type||'')+Math.ceil(remaining*22);if(sig===foodGroup.userData.signature)return;foodGroup.userData.signature=sig;
 while(foodGroup.children.length)clearGroup(foodGroup.children[0]);if(!meal)return;
 if(meal.type==='kibble')for(let i=0;i<Math.ceil(22*remaining);i++){const a=i*2.4,r=.04+Math.sqrt(i)*.043;ball(foodGroup,i%2?'#a47747':'#bc915c',Math.cos(a)*r,.32+((i%3)*.013),Math.sin(a)*r,.033,.025,.03);}
 else if(meal.type==='wet'){sphere(foodGroup,'#b58270',0,.32,0,.25*Math.sqrt(remaining),.05,.25*Math.sqrt(remaining));for(let i=0;i<Math.ceil(9*remaining);i++)ball(foodGroup,'#d1a28b',Math.cos(i*2.5)*i*.022,.36,Math.sin(i*2.5)*i*.022,.035,.02,.03);}
 else {const f=fish(foodGroup,'#cdb088',.2*Math.sqrt(remaining));f.position.y=.34;f.rotation.x=-Math.PI/2;}
}
function updateDecorHighlight(){
 const visible=$('#decorStudio').open&&decorStudioMode==='room';if(!studioHighlight){studioHighlight=new T.Group();studioHighlight.name='decor-selection-yellow';scene.add(studioHighlight);highlightMaterial=new T.MeshBasicMaterial({color:'#ffe066',transparent:true,opacity:.30,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});}
 studioHighlight.visible=visible;for(const objects of Object.values(decorTargets))for(const obj of objects)if(obj)obj.userData.selectedForDecor=false;
 if(!visible)return;const candidates=(decorTargets[decorCategory]||[]).filter(Boolean),multi=decorHasSecond(decorCategory),selected=multi?[candidates[decorInstanceIndex]||candidates[0]]:candidates,objects=selected.filter(Boolean),key=decorCategory+':'+decorInstanceIndex+objects.map(o=>o.uuid).join('|');
 highlightMaterial.opacity=multi?.28:.56;if(key!==highlightKey){studioHighlight.clear();highlightPairs=[];highlightKey=key;for(const obj of objects){obj.updateWorldMatrix(true,true);obj.traverseVisible(source=>{if(!source.isMesh||source.name==='soft-contact-shadow')return;const overlay=new T.Mesh(source.geometry,highlightMaterial);overlay.name='yellow-selected-furniture';overlay.matrixAutoUpdate=false;overlay.raycast=()=>{};overlay.renderOrder=30;studioHighlight.add(overlay);highlightPairs.push({source,overlay});});}}
 for(const obj of objects)obj.userData.selectedForDecor=true;for(const{source,overlay}of highlightPairs){source.updateWorldMatrix(true,false);overlay.matrix.copy(source.matrixWorld);overlay.visible=objectVisible(source);}
 for(const {obj,button}of hotspots){if(obj.userData.decorSlot)button.setAttribute('aria-pressed',String(!!obj.userData.selectedForDecor));}
}
function updateRoomWater(){if(!waterBowlModel)return;const liquid=waterBowlModel.getObjectByName('drinking-water-group'),amount=waterFillRatio();if(liquid){liquid.visible=amount>.001;liquid.position.y=-.105*(1-amount);}waterSupply.textContent=amount>.001?'물 '+Math.round(amount*100)+'%':'물 없음';waterSupply.title=amount>.001?'물그릇에 남은 물':'빈 물그릇을 눌러 물을 채워주세요';const hit=hotspots.find(h=>h.obj===waterBowlModel);if(hit){const label=amount>.001?'물그릇 · 물 '+Math.round(amount*100)+'%. 고양이를 들어 여기에 놓기':'빈 물그릇 · 눌러 물 채우기';waterBowlModel.userData.label=label;hit.button.setAttribute('aria-label',label);}}
function updateWaste(dt){
 function syncWaste(group,list,signature,isSelected,id){const sig=list.map(w=>w.id).join(',');if(sig!==signature){while(group.children.length)clearGroup(group.children[0]);for(const w of list){const [x,z]=WASTE_SPOTS[w.spot],p=createBuriedWaste(group,w,.19);p.position.set((x-50)/90,.3,(z-50)/90);}}for(const w of list){const p=group.children.find(g=>g.userData.wasteId===w.id);if(p){p.visible=!isSelected||w.id!==carriedWasteId;const visit=familyCat(id)?.litterVisit;updateBuriedWaste(p,w,dt,reduced,visit?.wasteId===w.id?litterCoverProgress(id):null);}}return sig;}
 wasteSignature=syncWaste(wasteGroup,familyCat('first')?.litter?.waste||[],wasteSignature,activeCatId()==='first','first');if(secondWasteGroup)secondWasteSignature=syncWaste(secondWasteGroup,familyCat('second')?.litter?.waste||[],secondWasteSignature,activeCatId()==='second','second');
}

function getCatActor(id){
 const data=familyCat(id),look=id===activeCatId()?bathDecor(previewDecor||state.decor):familyWardrobe(data),sig=growthProgress(data).level+JSON.stringify(FAMILY_LOOK.map(k=>look[k]))+JSON.stringify(data.customFur?.palette);let actor=catActors.get(id);
 if(!actor||actor.userData.lookSignature!==sig){const logical=actor?.userData.logicalPosition?.clone()||new T.Vector3(...(data.roomLocation?.logicalPosition||data.roomLocation?.position||[id==='first'?0:1,0,.9])),position=actor?.position.clone(),yaw=actor?.rotation.y,climb=actor?.userData.ascent,offset=actor?.userData.contactOffset,owner=actor?.userData.contactOwner;clearGroup(actor);actor=createCat(growthProgress(data).level,look,familyItemFor(data));contactShadow(actor,.77,.55,.28);actor.userData.logicalPosition=logical;actor.userData.ascent=climb;actor.userData.contactOffset=offset;actor.userData.contactOwner=owner;actor.userData.lookSignature=sig;if(position)actor.position.copy(position);else actor.position.copy(logical);actor.rotation.y=yaw??data.roomLocation?.yaw??.37;scene.add(actor);catActors.set(id,actor);}
 actor.userData.familyId=id;actor.userData.action=id===activeCatId()?'cat':'family-cat:'+id;actor.userData.label=data.name+(familyCount()<=1?' · 눌러서 사랑주기':' · 눌러서 선택 · 다시 눌러 사랑주기')+' · 길게 눌러 안아 들기';return actor;
}
function otherRoomCatObstacles(cat,height=0){return[...catActors.values()].filter(other=>other!==cat&&catCarry?.id!==other.userData.familyId&&Math.abs((other.userData.logicalPosition?.y||0)-height)<.55).map(other=>{const d=familyCat(other.userData.familyId),fixed=!!(d?.sleeping||d?.meal?.phase==='eat'||d?.drinking||d?.litterVisit||d?.afterMealGroom||other.userData.familyId===activeCatId()&&(careMode||dentalActive||churuActive));return{...roomCatObstacle(other,.45*cat.userData.cat.shape.scale),fixed};}).concat(typeof dogGraphics!=='undefined'&&dogGraphics?.obstacleFor(cat)||[]);}
function socialRoomCatObstacles(cat,target){
 const leader=familyPair?.leadId||'first',from=cat.userData.logicalPosition;return[...catActors.values()].filter(other=>other!==cat&&Math.abs((other.userData.logicalPosition?.y||0)-from.y)<.55).flatMap(other=>{
  const index=other.userData.familyId==='first'?0:1,goal=familyPair?.motionTargets?.[index]||other.userData.requestedTarget||other.userData.logicalPosition?.toArray(),p=other.userData.logicalPosition||other.position;
  if(Math.hypot(from.x-target[0],from.z-target[2])<1.8&&(!goal||Math.hypot(p.x-goal[0],p.z-goal[2])<.20))return[];
  const scale=other.userData.cat.shape.scale,r=.50*scale+.14,x=p.x+Math.sin(other.rotation.y)*.22*scale,z=p.z+Math.cos(other.rotation.y)*.22*scale;
  return[{key:'cat:'+other.userData.familyId,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,fixed:cat.userData.familyId!==leader}];
 });
}
function prepareRestFit(cat,model,point,yaw){
 const c=cat.userData.cat,key=model.uuid+':'+yaw+':'+c.shape.scale+':'+point.join(',');if(c.restFit?.key===key)return c.restFit.offset;
 const snapshot=[];cat.traverse(node=>snapshot.push([node,node.position.clone(),node.quaternion.clone(),node.scale.clone(),node.visible]));const wasQuad=!!c.quad?.root.visible,rolling=c.rolling;
 cat.position.fromArray(point);cat.rotation.set(0,yaw,0);cat.scale.setScalar(c.shape.scale);applyLoafPose(cat,0);placeOnRestSurface(cat,model);c.restFit=null;fitRestingCat(cat,model,model.userData.restObstacles||[]);const offset=c.restFit?.offset.clone()||new T.Vector3(),bounds=catCoreBounds(cat).reduce((b,p)=>b.union(p),new T.Box3()),limits=roomWalkBounds();
 offset.x+=Math.max(0,limits.minX+.025-bounds.min.x)-Math.max(0,bounds.max.x-limits.maxX+.025);offset.z+=Math.max(0,limits.minZ+.025-bounds.min.z)-Math.max(0,bounds.max.z-limits.maxZ+.025);
 for(const [node,position,rotation,scale,visible]of snapshot){node.position.copy(position);node.quaternion.copy(rotation);node.scale.copy(scale);node.visible=visible;}if(c.quad)c.quad.root.visible=wasQuad;c.rolling=rolling;c.restFit={object:model,key,offset};cat.updateMatrixWorld(true);return offset;
}
function centeredInteraction(cat,model,token,side=0){
 const base=model.userData.playRest?.position||model.position,key=token+':'+side+':'+model.uuid+':'+[base.x,base.z].join(',');const cached=cat.userData.interactionPoints?.get(key);if(cached)return cached.slice();
 const yaw=model.userData.playRest?.rotation.y??model.rotation.y,reach=.80*cat.userData.cat.shape.scale+.35,options={radius:.46*cat.userData.cat.shape.scale+.12,wallRadius:1.03*cat.userData.cat.shape.scale+.12,ignore:[model.userData.decorSlot|| (model===yarnModel?'yarn':'toy'),cat.userData.restModel?.userData.action].filter(Boolean)},angles=side<0?[-Math.PI/2,0,Math.PI,Math.PI/2]:side>0?[Math.PI/2,Math.PI,0,-Math.PI/2]:[yaw+Math.PI,yaw+Math.PI/2,yaw-Math.PI/2,yaw],from=cat.userData.logicalPosition.toArray();const center=targets.rug||targets.home||[0,0,.9],open=Math.hypot(base.x-center[0],base.z-center[2])>.6?Math.atan2(base.x-center[0],base.z-center[2]):null;if(side&&open!==null)angles.unshift(open+side*.8,open+side*.45,open+side*1.25);
 let point=null;for(const angle of angles){const candidate=[base.x-Math.sin(angle)*reach,0,base.z-Math.cos(angle)*reach],path=roomPaths.route(from,candidate,options);if(path.reachable&&Math.hypot(path.goal[0]-candidate[0],path.goal[2]-candidate[2])<.06){point=candidate;break;}}
 point??=[base.x,0,base.z+reach];cat.userData.interactionPoint={key,point:point.slice()};const points=cat.userData.interactionPoints??=new Map();if(points.size>8)points.clear();points.set(key,point.slice());return point;
}
// v133: two cats at one toy take the two reachable spots that lie furthest apart around it. Each used to look
// for its own spot, and beside a wall both ended up squeezed into the same one.
let pairSpots=null;
function pairedInteraction(cat,model,token,side){
 const base=model.userData.playRest?.position||model.position,ids=state.family?.cats.map(c=>c.id)||[],actors=ids.map(getCatActor);if(actors.length<2)return null;
 const key=[token,model.uuid,base.x.toFixed(2),base.z.toFixed(2),...actors.map(a=>a.userData.cat.shape.scale)].join(':');
 if(pairSpots?.key!==key){
  const steps=24,spot=(a,i,extra)=>{const s=a.userData.cat.shape.scale,yaw=i/steps*Math.PI*2,r=.80*s+.35+extra;return[base.x-Math.sin(yaw)*r,0,base.z-Math.cos(yaw)*r];},options=a=>{const s=a.userData.cat.shape.scale;return{radius:.46*s+.12,wallRadius:.80*s+.12,ignore:[model.userData.decorSlot||(model===yarnModel?'yarn':'toy'),a.userData.restModel?.userData.action].filter(Boolean)};};
  const open=(a,i,extra)=>{const p=spot(a,i,extra),path=roomPaths.route(p,p,options(a));return path.reachable&&Math.hypot(path.goal[0]-p[0],path.goal[2]-p[2])<.06;};
  const width=actors.reduce((sum,a)=>sum+familyContactGap([a])+.03,0);let best=null;
  for(let k=steps/2;k>=5&&!best;k--){const half=k/steps*Math.PI,s=Math.max(...actors.map(a=>a.userData.cat.shape.scale)),extra=Math.max(0,width/2/Math.sin(half)+.42*s-(.80*s+.35));
   for(let i=0;i<steps;i++){const j=(i+k)%steps;if(open(actors[0],i,extra)&&open(actors[1],j,extra)){const spots=[spot(actors[0],i,extra),spot(actors[1],j,extra)],walk=spots.reduce((sum,p,n)=>{const q=actors[n].userData.logicalPosition;return sum+Math.hypot(p[0]-q.x,p[2]-q.z);},0);if(!best||walk<best.walk)best={spots,walk};}}}
  pairSpots={key,spots:best?.spots||null};
 }
 return pairSpots.spots?.[ids.indexOf(cat.userData.familyId)]?.slice()||null;
}
function canSeparateRoomCat(cat,next){
 const limits=roomWalkBounds(),margin=.20*cat.userData.cat.shape.scale;if(next.x<limits.minX+margin||next.x>limits.maxX-margin||next.z<limits.minZ+margin||next.z>limits.maxZ-margin)return false;
 const support=cat.userData.restModel;if(support){const b=restBounds(support);return !b||next.x>=b.min.x-.12&&next.x<=b.max.x+.12&&next.z>=b.min.z-.12&&next.z<=b.max.z+.12;}
 if((cat.userData.logicalPosition?.y||0)>.15)return true;
 return !floorObstacles().some(r=>next.x>r.minX-margin&&next.x<r.maxX+margin&&next.z>r.minZ-margin&&next.z<r.maxZ+margin);
}
// v133: two cats heading for one seat go up one at a time. The one further from its jump waits a little way
// off, so they neither leap through each other nor squeeze past in a gap; it never waits longer than 8 s.
function waitsForSeatmate(cat,ascent,data,dt){
 if(!data.familyRest?.shared||ascent.phase!=='approach')return false;
 const peer=[...catActors.values()].find(a=>a!==cat),plan=peer?.userData.ascent,rest=familyCat(peer?.userData.familyId)?.familyRest;
 if(!plan||plan.phase==='done'||rest?.key!==data.familyRest.key||(ascent.waited||0)>8){ascent.holding=false;return false;}
 const away=(a,m)=>Math.hypot(a.userData.logicalPosition.x-m.launch[0],a.userData.logicalPosition.z-m.launch[2]),own=away(cat,ascent);
 if(!ascent.holding&&(own<2.4&&plan.phase==='approach'&&!plan.holding&&own>=away(peer,plan)||own<1.3&&plan.phase!=='approach'))ascent.holding=true;
 if(ascent.holding)ascent.waited=(ascent.waited||0)+dt;return !!ascent.holding;
}
function renderActor(id,data,t,dt,playFrame){
 const roomCat=getCatActor(id),catPosition=roomCat.userData.logicalPosition,d=familyWardrobe(data),roomMovement=data.roomMotion||null,catIdle=data.roomIdle||null,ownCare=id===activeCatId()&&(careMode||dentalActive||churuActive);let ascent=roomCat.userData.ascent||null;
 const previousYaw=roomCat.rotation.y,previousRenderedY=roomCat.position.y,previousGroundY=previousRenderedY-(roomCat.userData.roomHopHeight||0);if(!roomCat.userData.lastRoomPose)roomCat.userData.lastRoomPose=captureRoomPose(roomCat);resetCatPose(roomCat);
 if(catCarry?.id===id){roomCat.userData.roomHopHeight=0;const c=roomCat.userData.cat;roomCat.position.fromArray(catCarry.point);roomCat.position.y+=.82;roomCat.rotation.set(0,.22,Math.sin(t*2)*.025);c.eyes.visible=false;c.sad.visible=false;c.closed.visible=true;c.smile.visible=true;const shadow=roomCat.getObjectByName('soft-contact-shadow');if(shadow)shadow.visible=false;return;}
 const shadowReset=roomCat.getObjectByName('soft-contact-shadow');if(shadowReset)shadowReset.visible=true;
 const refusing=roomMovement?.kind==='toilet-refusal',leavingLitter=data.litterVisit?.phase==='exit';if(refusing||leavingLitter)playFrame=advanceLitterRefusal(leavingLitter?data.litterVisit:roomMovement,catPosition.toArray(),dt,{navigation:roomPaths,point:familyToiletPoint(id),radius:.46*roomCat.userData.cat.shape.scale+.12,wallRadius:1.03*roomCat.userData.cat.shape.scale+.12,extra:otherRoomCatObstacles(roomCat,0),id});
 if(data.sleeping&&data.familyRest?.key==='floor'&&data.sleepSpot!=='floor'&&familyModels()[data.sleepSpot||'bed']){data.familyRest={key:data.sleepSpot||'bed',shared:false,side:0};}
 let target=catPosition.toArray(),pose='sitting',support=null,restFrame=null,feedingPose=false;
 if(playFrame){target=playFrame.position;pose='room-play';if(playFrame.family&&familyPair?.anchored){const rest=familyRestTarget(id,familyModels());support=rest?.model;}}
 else if(data.sleeping&&familyCount()>1){const rest=familyRestTarget(id,familyModels());restFrame=rest;support=rest?rest.model:bedModel;target=rest?.position||targets.bed;pose='sleep';}
 else if(data.sleeping){support=data.sleepSpot==='cushion'&&cushionModel?cushionModel:data.sleepSpot==='furniture'&&restAnchor(furnitureModel)?furnitureModel:bedModel;target=restAnchor(support)?.toArray()||[-2.55,.22,-.22];pose='sleep';}
 else if(data.afterMealGroom){const groom=data.afterMealGroom;if(!groom.inPlace){groom.position=catPosition.toArray();groom.yaw=previousYaw;groom.inPlace=true;groom.retreating=false;groom.started=Date.now();delete groom.retreatTarget;}groom.groundY??=Math.max(.0555,data.roomLocation?.position?.[1]??previousRenderedY);target=groom.position.slice();target[1]=0;pose='after-groom';}
 else if(data.litterVisit){target=litterAnchor(roomCat,familyToiletPoint(id),familyToiletScale(id));pose='litter';support=toiletModels[id];}
 else if(data.drinking){target=drinkingAnchor(roomCat,familyWaterPoint(id),familyWaterYaw(id),familyWaterPitch(id));pose='drink';}
 else if(data.meal){target=eatingAnchor(roomCat,familyMealPoint(id),familyMealYaw(id));pose='eat';}
 else if(data.familyRest){const rest=familyRestTarget(id,familyModels());if(rest){restFrame=rest;support=rest.model;target=rest.position;pose='bed';}}
 else if(roomMovement){const kind=roomMovement.kind;target=kind==='home'&&roomMovement.position?roomMovement.position:kind==='bowl'?eatingAnchor(roomCat,familyMealPoint(id),familyMealYaw(id)):targets[kind]||targets.home;pose=kind;
  if((kind==='furniture'?furnitureModel:kind==='tower2'?secondTowerModel:null)?.userData.catWheel){target=roomMovement.wheelPosition?catWheelDropPoint(roomCat,kind==='furniture'?furnitureModel:secondTowerModel,roomMovement.wheelPosition):catWheelAnchor(kind==='furniture'?furnitureModel:secondTowerModel);pose='wheel';}
  else if(kind==='tower2'&&decorItem(decorExtraAppearance().tower)?.kind==='scratcher'){const base=secondTowerModel.position;target=[base.x,0,base.z+.68*roomCat.userData.cat.shape.scale+.22];pose='scratching2';}
  else if(['bed','bed2','tower2'].includes(kind)){support=familyModels()[kind];target=restAnchor(support)?.toArray()||targets.bed;pose='bed';}
  if(kind==='shelf'&&shelfModel){support=shelfModel;target=restAnchor(shelfModel)?.toArray()||targets.shelf;}
  if(kind==='wallShelf'&&wallShelfModel){support=wallShelfModel;target=[targets.wallShelf[0],restBounds(wallShelfModel).max.y,targets.wallShelf[2]];}
  if(kind==='hearth'){const otherId=state.family?.cats.find(c=>c.id!==id)?.id,shared=otherId&&familyCat(otherId)?.roomMotion?.kind==='hearth';target=(shared&&id==='second'?targets.hearth2:targets.hearth)?.slice()||targets.home;}
  if(kind==='window'){support=windowSill;const b=new T.Box3().setFromObject(windowSill);target=[-2.65,b.max.y,b.max.z-.3];}
  if(!support&&kind==='cushion'&&cushionModel){support=cushionModel;target=restAnchor(support)?.toArray()||targets.cushion;}
  if(kind==='yarn'&&yarnModel)target=centeredInteraction(roomCat,yarnModel,roomMovement.token);
  if(kind==='toy'&&toyModel)target=centeredInteraction(roomCat,toyModel,roomMovement.token);
  if(!support&&kind==='bed'){support=bedModel;target=restAnchor(support)?.toArray()||targets.bed;}if(!support&&kind==='furniture'&&pose!=='wheel'){if(decorItem(d.furniture)?.kind==='scratcher'){const base=furnitureModel.position;target=[base.x,0,base.z+.68*roomCat.userData.cat.shape.scale+.22];pose='scratching';}else{support=furnitureModel;target=restAnchor(support)?.toArray()||targets.furniture;}}}
 if(roomMovement?.shared&&!data.familyRest){const model=pose==='yarn'?yarnModel:pose==='toy'?toyModel:pose==='scratching2'?secondTowerModel:furnitureModel,base=model?.userData.playRest?.position||model?.position;if(base){const side=roomMovement.side||-1;target=pairedInteraction(roomCat,model,roomMovement.token,side)||centeredInteraction(roomCat,model,roomMovement.token,side);pose='shared-play';}}
 if(support&&!playFrame&&!data.familyRest?.shared){const preferred=restFrame?.yaw??roomMovement?.facingYaw??data.familyRest?.facingYaw??0;roomCat.userData.restFacing=restFacingYaw(roomCat,target,preferred,roomWalkBounds());const center=centeredRestAnchor(roomCat,support,roomCat.userData.restFacing);if(center)target=center.toArray();const fit=prepareRestFit(roomCat,support,target,roomCat.userData.restFacing);target[0]+=fit.x;target[2]+=fit.z;}
 const contactOwner=playFrame?(familyPair||catAntic||wandPlay||data.bath||'play'):data.familyRest||roomMovement?.token||data.drinking||data.meal||data.litterVisit||'home';if(roomCat.userData.contactOwner!==contactOwner){roomCat.userData.contactOwner=contactOwner;roomCat.userData.contactOffset=new T.Vector3();roomCat.userData.navigation={};roomCat.userData.yieldingApproach=false;roomCat.userData.narrowApproach=false;roomCat.userData.contactSettled=false;roomCat.userData.requestedTarget=null;}const contactOffset=roomCat.userData.contactOffset||new T.Vector3();target=target.slice();const canSettle=pose==='home'||!!(playFrame?.arrivalTarget&&(playFrame.family||playFrame.bug||playFrame.wand));roomCat.userData.canSettleContact=canSettle;if(canSettle&&roomCat.userData.contactSettled&&roomCat.userData.requestedTarget&&Math.hypot(target[0]-roomCat.userData.requestedTarget[0],target[2]-roomCat.userData.requestedTarget[2])>.20){contactOffset.set(0,0,0);roomCat.userData.contactSettled=false;}roomCat.userData.requestedTarget=target.slice();if(support&&data.familyRest?.shared)contactOffset.set(0,0,0);if(support&&!data.familyRest?.shared||canSettle&&roomCat.userData.contactSettled||playFrame&&!playFrame.bug&&!['run','family-walk','carry'].includes(playFrame.pose)){target[0]+=contactOffset.x;target[2]+=contactOffset.z;}if(playFrame?.arrivalTarget&&roomCat.userData.contactSettled)playFrame={...playFrame,arrivalTarget:target.slice()};
 if(!support&&!playFrame&&['sitting','after-groom'].includes(pose))target[1]=0;const floorTravel=!support&&!playFrame&&['home','hearth','yarn','toy','shared-play','wheel','eat','drink','bowl','scratching','scratching2'].includes(pose),floorPlay=!refusing&&!leavingLitter&&!support&&playFrame&&!['family-ambush','family-startled','wand-catch'].includes(playFrame.pose)&&target[1]<.12&&catPosition.y<.15&&(['run','family-walk','carry'].includes(playFrame.pose)||Math.hypot(target[0]-catPosition.x,target[2]-catPosition.z)>.055),pathOptions={arrivalRadius:playFrame?.family?.075:.035,targetTolerance:floorPlay?.02:.12,radius:.46*roomCat.userData.cat.shape.scale+.12,wallRadius:1.03*roomCat.userData.cat.shape.scale+.12,extra:playFrame?.family?socialRoomCatObstacles(roomCat,target):otherRoomCatObstacles(roomCat,0),ignore:pose==='wheel'?[roomMovement.kind==='tower2'?'tower2':'furniture']:pose==='drink'?['water']:pose==='hearth'?['window']:['eat','bowl'].includes(pose)?['bowl:'+id]:['toy','yarn','shared-play'].includes(pose)?[roomMovement.kind]:playFrame?.antic?.key?[playFrame.antic.key]:[]};// Near a shared facility, its precise contact poses govern the final spacing.
 // Shared play ignores the partner only on the last stretch; ignoring it for the whole trip
 // made both cats route through each other and push back and forth in a gap.
 if(['eat','drink','after-groom'].includes(pose)||Math.hypot(catPosition.x-target[0],catPosition.z-target[2])<1.4)pathOptions.extra=pathOptions.extra.filter(r=>{
  const otherId=r.key.slice(4),other=familyCat(otherId);let adjacentMeal=false;
  if(pose==='eat'&&(other?.meal||other?.afterMealGroom?.source==='food')){const actor=getCatActor(otherId),point=eatingAnchor(actor,familyMealPoint(otherId),familyMealYaw(otherId)),gap=Math.hypot(actor.userData.logicalPosition.x-point[0],actor.userData.logicalPosition.z-point[2]),ownGap=Math.hypot(catPosition.x-target[0],catPosition.z-target[2]);adjacentMeal=other?.meal?.phase==='approach'&&gap<1.3&&ownGap<1.3;}
  return !(adjacentMeal||pose==='drink'&&other?.drinking||pose==='after-groom'&&other?.afterMealGroom||data.familyRest?.shared&&other?.familyRest?.shared||roomMovement?.shared&&other?.roomMotion?.shared);
 });

 if(pose==='eat')pathOptions.extra=pathOptions.extra.map(r=>{const otherId=r.key.slice(4),other=familyCat(otherId);if(other?.meal?.phase==='eat'||other?.afterMealGroom?.source==='food'){const actor=getCatActor(otherId),b=catCoreBounds(actor).reduce((box,next)=>box.union(next),new T.Box3());return{...r,minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,fixed:true};}return r;});
 // Two meal approaches keep a stable right of way until reaching their own bowls.
 if(pose==='eat'&&data.meal?.phase==='approach')pathOptions.extra=pathOptions.extra.map(r=>familyCat(r.key.slice(4))?.meal?.phase==='approach'?{...r,fixed:id==='second'}:r);
 // Keep the physical contact anchor separate from a route's projected endpoint.
 const interactionTarget=target.slice(),needsContact=floorTravel&&!['home','hearth'].includes(pose)||!!(playFrame?.bug||playFrame?.bath||playFrame?.family);
 if(playFrame?.navigationOptions)Object.assign(pathOptions,playFrame.navigationOptions);
 if(['eat','drink','bowl'].includes(pose)){
  const ownKey=pose==='drink'?'water':'bowl:'+id,yaw=pose==='drink'?familyWaterYaw(id):familyMealYaw(id),blocked=pose==='drink'?floorObstacles().filter(r=>r.key.startsWith('bowl:')&&target[0]>r.minX-pathOptions.radius&&target[0]<r.maxX+pathOptions.radius&&target[2]>r.minZ-pathOptions.radius&&target[2]<r.maxZ+pathOptions.radius):[];
  let approach=roomCat.userData.facilityApproach;if(approach?.owner!==contactOwner){const behind=[target[0]-Math.sin(yaw)*.60,0,target[2]-Math.cos(yaw)*.60],stageOptions={...pathOptions,ignore:[],extra:pathOptions.extra.filter(r=>r.fixed!==false)};approach={owner:contactOwner,stage:roomPaths.route(behind,behind,stageOptions).goal};roomCat.userData.facilityApproach=approach;}
  if(Math.hypot(catPosition.x-target[0],catPosition.z-target[2])<.10||Math.hypot(catPosition.x-approach.stage[0],catPosition.z-approach.stage[2])<.08||(pose!=='drink'||!blocked.length)&&Math.hypot(catPosition.x-target[0],catPosition.z-target[2])<.90&&(catPosition.x-target[0])*Math.sin(yaw)+(catPosition.z-target[2])*Math.cos(yaw)<.08)approach.done=true;
  if(approach.done)pathOptions.ignore.push(...blocked.map(r=>r.key));else{target=approach.stage.slice();pathOptions.ignore=pathOptions.ignore.filter(key=>key!==ownKey);}
 }
 if((floorTravel||floorPlay)&&needsContact){
  const reaches=path=>path.reachable&&Math.hypot(path.goal[0]-target[0],path.goal[2]-target[2])<.12;
  if(roomCat.userData.narrowApproach){pathOptions.radius=.28*roomCat.userData.cat.shape.scale+.08;pathOptions.wallRadius=.46*roomCat.userData.cat.shape.scale+.12;}
  if(roomCat.userData.yieldingApproach)pathOptions.extra=pathOptions.extra.filter(r=>r.fixed!==false);
  if(!reaches(roomPaths.route(catPosition.toArray(),target,pathOptions))){
   const yielding={...pathOptions,extra:pathOptions.extra.filter(r=>r.fixed!==false)};
   if(reaches(roomPaths.route(catPosition.toArray(),target,yielding))){roomCat.userData.yieldingApproach=true;pathOptions.extra=yielding.extra;roomCat.userData.navigation={};}
   else if(!roomCat.userData.narrowApproach){const narrow={...pathOptions,radius:.28*roomCat.userData.cat.shape.scale+.08,wallRadius:.46*roomCat.userData.cat.shape.scale+.12};let route=roomPaths.route(catPosition.toArray(),target,narrow);if(!reaches(route)){narrow.extra=yielding.extra;route=roomPaths.route(catPosition.toArray(),target,narrow);}if(reaches(route)){roomCat.userData.narrowApproach=true;roomCat.userData.yieldingApproach=narrow.extra===yielding.extra;Object.assign(pathOptions,narrow);roomCat.userData.navigation={};}}
  }
 }

 if(floorTravel){roomCat.userData.navigation??={};roomPaths.follow(catPosition.toArray(),target,0,pathOptions,roomCat.userData.navigation);}
 const previousPosition=catPosition.clone(),destination=new T.Vector3(...target),distance=catPosition.distanceTo(destination);let walking=!playFrame&&distance>.055&&!ownCare;
 // Already on this furniture and only shifting over to make room: slide in the resting pose instead of
 // standing up (which dropped the body to floor height) or teleporting while asleep.
 const shiftOnSupport=!!support&&!playFrame&&roomCat.userData.restModel===support&&distance<.8&&!(ascent&&ascent.phase!=='done');if(shiftOnSupport)walking=false;
 let ascentFrame=null,climbing=false,floorStep=null,descent=roomCat.userData.descent||null;
 const leavingWheel=pose!=='wheel'&&roomCat.userData.wheelModel,previousSupport=roomCat.userData.restModel||leavingWheel,sourceKey=previousSupport&&Object.entries(familyModels()).find(([,model])=>model===(previousSupport.userData.nestOwner||previousSupport))?.[0];if(!descent&&previousSupport&&previousSupport!==support&&(!playFrame||['run','family-walk','carry'].includes(playFrame.pose))&&!ownCare&&(!data.sleeping||leavingWheel)&&!reduced){const from=leavingWheel?[catPosition.x,previousGroundY,catPosition.z]:catPosition.toArray(),toward=leavingWheel&&Math.hypot(from[0]-target[0],from[2]-target[2])<.8?targets.rug||targets.home:target;const house=previousSupport.userData?.nestOwner,door=house&&[from[0],0,new T.Box3().setFromObject(house).max.z+pathOptions.radius+.15];descent=(door&&createCatDescent(from,door,{navigation:roomPaths,sourceKey,radius:pathOptions.radius,wallRadius:pathOptions.wallRadius,extra:otherRoomCatObstacles(roomCat,0)}))||createCatDescent(from,toward,{navigation:roomPaths,sourceKey,radius:pathOptions.radius,wallRadius:pathOptions.wallRadius,extra:otherRoomCatObstacles(roomCat,0)});if(descent&&leavingWheel){catPosition.y=from[1];previousPosition.y=from[1];}}
 if(descent){ascent=null;ascentFrame=advanceCatAscent(descent,catPosition.toArray(),dt,roomPaths);catPosition.fromArray(ascentFrame.position);support=null;walking=true;climbing=ascentFrame.phase!=='done';roomCat.userData.descent=climbing?descent:null;if(!climbing)roomCat.userData.navigation={};}
 else if(support&&!playFrame&&!ownCare&&!reduced&&target[1]>.13){
  const key=support.uuid+':'+(roomMovement?.token||data.familyRest?.key||pose);
  if((distance>.055&&roomCat.userData.restModel!==support)||ascent?.key===key&&ascent.phase!=='done'){
   if(!ascent||ascent.key!==key){const bounds=new T.Box3().setFromObject(support.userData.nestOwner||support);if(support.userData.nestOwner){bounds.min.x=bounds.min.z=-1e3;bounds.max.x=1e3;}// into the cookie house only through its front door
    ascent=createCatAscent(catPosition.toArray(),target,{navigation:roomPaths,bounds:{minX:bounds.min.x,maxX:bounds.max.x,minZ:bounds.min.z,maxZ:bounds.max.z},radius:pathOptions.radius,wallRadius:pathOptions.wallRadius,extra:otherRoomCatObstacles(roomCat,0)});if(ascent)ascent.key=key;}
   if(!ascent){support=roomCat.userData.restModel||null;pose=support?'bed':'home';target=catPosition.toArray();if(!support)target[1]=0;ascentFrame={position:target,phase:'done',progress:1};walking=false;if(data.roomMotion){data.roomMotion=null;data.roomNextActivity=Date.now();if(typeof abandonRoomDestination==='function')abandonRoomDestination(id,!!support);}const key=support?Object.entries(familyModels()).find(([,model])=>model===(support.userData.nestOwner||support))?.[0]:'floor';if(!data.sleeping)data.familyRest=support?{key:key||'floor',shared:false,side:0,position:target.slice(),facingYaw:previousYaw}:null;}
   if(ascent){ascent.target=target.slice();ascent.options.extra=otherRoomCatObstacles(roomCat,0).filter(r=>!ascent.yielding||r.fixed!==false);ascentFrame=waitsForSeatmate(roomCat,ascent,data,dt)?{position:catPosition.toArray(),phase:'blocked',progress:0}:advanceCatAscent(ascent,catPosition.toArray(),dt,roomPaths);catPosition.fromArray(ascentFrame.position);climbing=ascentFrame.phase!=='done';walking=climbing;}
  }
 }else ascent=null;
 if(pose==='after-groom'){catPosition.copy(destination);walking=false;}else if(ascentFrame){}else if(floorPlay&&!reduced&&!ownCare){roomCat.userData.navigation??={};floorStep=roomPaths.follow(catPosition.toArray(),target,Math.min(distance,(playFrame.fast?4:playFrame.carrying?1.25:2.7)*dt),pathOptions,roomCat.userData.navigation);catPosition.fromArray(floorStep.position);{const dx=catPosition.x-previousPosition.x,dz=catPosition.z-previousPosition.z,len=Math.hypot(dx,dz);if(len>.02){const diff=Math.abs(Math.atan2(Math.sin(Math.atan2(dx,dz)-previousYaw),Math.cos(Math.atan2(dx,dz)-previousYaw))),k=diff<.6?1:Math.max(.2,1-(diff-.6)/2);if(k<1){catPosition.x=previousPosition.x+dx*k;catPosition.z=previousPosition.z+dz*k;}}}}else if(playFrame||reduced||distance<.055||pose==='sleep'&&!shiftOnSupport||ownCare)catPosition.copy(destination);
 else if(floorTravel){floorStep=roomPaths.follow(catPosition.toArray(),roomCat.userData.navigation.request,Math.min(distance,Math.max(.7,distance*3.3)*dt),pathOptions,roomCat.userData.navigation);catPosition.fromArray(floorStep.position);walking=floorStep.moving;}else catPosition.lerp(destination,Math.min(1,dt*3.3));
 if(refusing||leavingLitter)walking=!(leavingLitter?data.litterVisit:roomMovement).done;
 const interactionReady=!climbing&&catPosition.distanceTo(new T.Vector3(...interactionTarget))<.12;roomCat.userData.interactionReady=interactionReady;roomCat.userData.interactionPending=!!roomMovement&&(needsContact||!!support)&&!interactionReady;
 const plannedPosition=floorPlay&&floorStep?.reachable!==false?new T.Vector3(...(floorStep?.goal||target)):catPosition.clone();if(!reduced&&!ownCare)catPosition.fromArray(continuousCatStep(previousPosition.toArray(),catPosition.toArray(),dt,{speed:playFrame?.fast?4.0:playFrame?.carrying?1.25:playFrame?2.7:1.9}));
 roomCat.userData.motionLag=catPosition.distanceTo(plannedPosition);const traveled=catPosition.clone().sub(previousPosition).setY(0);roomCat.userData.gaitTime=(roomCat.userData.gaitTime||0)+traveled.length()/1.9;
 // Following a slowly moving target (bug, wand, partner) moves on some frames and not others;
 // a short grace keeps the run pose and heading instead of flipping run/stop every frame.
 const playGrace=roomCat.userData.playMoveGrace||0;if(!playFrame)roomCat.userData.playMoveGrace=0;
 if(playFrame&&(floorPlay||playGrace>0&&!['family-ambush','family-startled','wand-catch'].includes(playFrame.pose))){const moved=floorPlay&&traveled.length()>dt*.06;roomCat.userData.playMoveGrace=moved?.18:Math.max(0,playGrace-dt);const moving=moved||roomCat.userData.playMoveGrace>0;if(!['run','family-walk','carry'].includes(playFrame.pose)&&moving)playFrame={...playFrame,pose:playFrame.family?'family-walk':playFrame.carrying?'carry':'run'};if(moving&&!moved)playFrame={...playFrame,yaw:previousYaw};walking=moving;}
 if(playFrame&&['run','family-walk'].includes(playFrame.pose)){roomCat.userData.stillTime=traveled.length()<dt*.06?(roomCat.userData.stillTime||0)+dt:0;playFrame={...playFrame,paused:roomCat.userData.stillTime>.20||!walking&&floorPlay&&distance<.055};if(playFrame.paused)walking=false;else if(traveled.length()>.001){const yaw=Math.atan2(traveled.x,traveled.z),remaining=playFrame.arrivalTarget?Math.hypot(catPosition.x-playFrame.arrivalTarget[0],catPosition.z-playFrame.arrivalTarget[2]):Infinity,turn=Math.max(0,1-remaining/1.2);playFrame.yaw=playFrame.arrivalYaw===undefined?yaw:yaw+Math.atan2(Math.sin(playFrame.arrivalYaw-yaw),Math.cos(playFrame.arrivalYaw-yaw))*turn;}}const walkTime=(roomCat.userData.gaitTime||0)*(playFrame?.fast?9/17:1);
 roomCat.position.copy(catPosition);roomCat.rotation.set(0,playFrame?.yaw??data.roomLocation?.yaw??.37,0);
 const c=roomCat.userData.cat,base=c.shape.scale;
 roomCat.scale.set(base,base,base);
 c.body.position.y=!reduced&&pose!=='sleep'&&!(pose==='window'&&!walking)?Math.sin(t*2.2)*.008:0;c.body.rotation.set(0,0,0);c.head.rotation.set(0,0,0);
 const sad=['full','joy','clean','energy'].some(k=>data[k]<=30)&&!data.sleeping,relaxed=pose==='sleep'&&!walking||(id===activeCatId()&&document.querySelector('#catBtn').classList.contains('happy'));
 c.eyes.visible=!sad&&!relaxed;c.sad.visible=sad;c.closed.visible=relaxed;c.smile.visible=!sad;
 if(!reduced&&Math.sin(t*.45)> .998)c.eyes.scale.y=.1;else c.eyes.scale.y=1;
 c.tail.rotation.y=reduced?0:Math.sin(t*1.3)*.15;
 // A resting cat shoved aside by the other cat steps with its feet instead of sliding.
 const nudge=roomCat.userData.nudge;if(nudge){nudge.time-=dt;if(nudge.time<=0||walking||playFrame||support||ownCare||data.sleeping||!['sitting','home'].includes(pose))roomCat.userData.nudge=null;else if(!reduced&&nudge.total>=.03){walking=true;roomCat.userData.gaitTime=(roomCat.userData.gaitTime||0)+nudge.step/1.9;nudge.step=0;roomCat.rotation.y=nudge.yaw;}}
 c.feet.forEach((f,i)=>{f.position.y=.12+(walking&&!reduced?Math.max(0,Math.sin(t*15+i*Math.PI))*.1:pose==='cushion'&&!reduced?Math.sin(t*5+i*Math.PI)*.035:0);});
 if(walking&&!reduced){roomCat.rotation.y=playFrame?.yaw??(traveled.length()>.0001?Math.atan2(traveled.x,traveled.z):roomCat.rotation.y);applyRoomRunPose(roomCat,roomCat.userData.gaitTime);}
 if(pose==='sleep'&&!walking)roomCat.rotation.y=restFrame?.yaw??data.familyRest?.facingYaw??0;
 if((pose==='sleep'||pose==='bed'||pose==='furniture')&&!walking)applyLoafPose(roomCat,reduced?0:t,pose==='sleep');if(pose==='sleep'&&data.familyRest?.shared){roomCat.rotation.y=restFrame?.yaw||0;applyCuddleSleepPose(roomCat,reduced?0:t,data.familyRest.side);}
 if(pose==='litter'&&!walking){markLitterArrival(id);const point=litterWastePoint(id);roomCat.rotation.y=Math.atan2(point[0]-roomCat.position.x,point[2]-roomCat.position.z);applyLitterPose(roomCat,point,litterCoverProgress(id),reduced?0:t);}
 if(pose==='eat'&&!walking){const angle=Math.atan2(Math.sin(previousYaw-familyMealYaw(id)),Math.cos(previousYaw-familyMealYaw(id))),point=eatingAnchor(roomCat,familyMealPoint(id),familyMealYaw(id));roomCat.rotation.y=familyMealYaw(id);feedingPose=Math.abs(angle)<.10&&Math.hypot(catPosition.x-point[0],catPosition.z-point[2])<.10;if(feedingPose)applyEatPose(roomCat,data.meal.type,reduced?0:t);else applyLoafPose(roomCat,reduced?0:t);}
 if(pose==='window'&&!walking){roomCat.rotation.y=Math.PI-.2;c.head.rotation.y=.3;}
 if(pose==='hearth'&&!walking&&!catIdle){roomCat.rotation.y=HEARTH_YAW;applyLoafPose(roomCat,reduced?0:t,true);c.head.rotation.x=.12+(reduced?0:Math.max(0,Math.sin(t*.9))*.10);}
 if(pose==='wheel'&&!walking&&interactionReady)applyCatWheelPose(roomCat,roomMovement.kind==='tower2'?secondTowerModel:furnitureModel,reduced?0:t);
 if(pose==='scratching'){if(!walking)roomCat.rotation.y=Math.PI;if(!walking&&interactionReady)applyScratchPose(roomCat,furnitureModel,reduced?0:t);}
 if(['yarn','toy'].includes(pose)){const item=pose==='yarn'?yarnModel.position:toyModel?.position||new T.Vector3(-2.45,0,2.0);if(!walking)roomCat.rotation.y=Math.atan2(item.x-catPosition.x,item.z-catPosition.z);if(!walking&&interactionReady)applyPlayPose(roomCat,pose==='yarn'?'yarn':decorItem(d.toy).kind,reduced?0:t);}
 if(pose==='shelf'&&!walking)roomCat.rotation.y=climbing?-Math.PI/2:Math.PI/2;
 if(pose==='wallShelf'&&!walking)roomCat.rotation.y=climbing?Math.PI:0;
 if(pose==='drink'&&!walking){roomCat.rotation.y=familyWaterYaw(id);const point=drinkingAnchor(roomCat,familyWaterPoint(id),familyWaterYaw(id),familyWaterPitch(id)),angle=Math.atan2(Math.sin(previousYaw-familyWaterYaw(id)),Math.cos(previousYaw-familyWaterYaw(id)));if(Math.hypot(catPosition.x-point[0],catPosition.z-point[2])<.10&&Math.abs(angle)<.10){feedingPose=true;applyDrinkPose(roomCat,reduced?0:t,waterSurfaceHeight(),familyWaterPitch(id));}else applyLoafPose(roomCat,reduced?0:t);}
 if(pose==='cushion'&&!walking&&interactionReady&&!catIdle)applyKneadPose(roomCat,reduced?0:t);if(pose==='scratching2'){if(!walking)roomCat.rotation.y=Math.PI;if(!walking&&interactionReady)applyScratchPose(roomCat,secondTowerModel,reduced?0:t);}
 if(playFrame?.dog)dogGraphics.poseCat(roomCat,playFrame,reduced?0:playFrame.pose==='run'?walkTime:t);else if(playFrame?.family)familyGraphics.pose(roomCat,playFrame,reduced?0:['run','family-walk'].includes(playFrame.pose)?walkTime:t);else if(playFrame)roomPlayGraphics.pose(roomCat,playFrame,reduced?0:['run','carry'].includes(playFrame.pose)?walkTime:t);
 if((refusing||leavingLitter)&&playFrame?.pose==='run')applyMealRetreatPose(roomCat,reduced?0:roomCat.userData.gaitTime);
 if(catIdle&&!catIdle.postGroom&&support&&!playFrame){const safe=furnitureSafeIdleKind(catIdle.kind,true,support===cushionModel);if(safe!==catIdle.kind){catIdle.kind=safe;if(id===activeCatId()&&ROOM_IDLE_LINES[safe])document.querySelector('#moodText').textContent=ROOM_IDLE_LINES[safe];}}
 if(catIdle&&!walking&&!playFrame){if(catIdle.postGroom)applyPostMealGroomPose(roomCat,1,reduced?0:t,catIdle.postGroom.source==='water'?.31:.34,catIdle.postGroom.groundY);else applyRoomIdlePose(roomCat,catIdle.kind,catIdle.elapsed/catIdle.duration,reduced?0:t,!!support,sad);}
 if(!walking&&['shelf','wallShelf'].includes(pose)&&!catIdle)applyPerchPose(roomCat,reduced?0:t,pose);else if(!['shelf','wallShelf'].includes(pose))c.perchKey=null;
 if(pose==='after-groom'){roomCat.rotation.y=data.afterMealGroom.yaw;applyPostMealGroomPose(roomCat,(Date.now()-data.afterMealGroom.started)/GROOM_AFTER_MS,reduced?0:t,data.afterMealGroom.source==='water'?.31:.34,data.afterMealGroom.groundY);}
 if(pose==='bowl'&&!walking){roomCat.rotation.y=0;applyLoafPose(roomCat,t);c.head.rotation.y=Math.sin(t*2)*.14;c.head.rotation.x=.16;}
 if(!walking&&!playFrame&&support&&!data.familyRest?.shared)roomCat.rotation.y=roomCat.userData.restFacing??roomMovement?.facingYaw??data.familyRest?.facingYaw??0;
 if(!walking&&data.familyRest?.shared&&!playFrame){roomCat.rotation.y=restFrame?.yaw||0;applySharedRestPose(roomCat,reduced?0:t,data.familyRest.side,data.sleeping);if(restFrame?.yaw)roomCat.userData.cat.head.rotation.y=-.45;}// on a bookcase or mantel both still look toward the camera
 if(pose==='shared-play'&&!walking&&interactionReady){const model=roomMovement.kind==='yarn'?yarnModel:roomMovement.kind==='toy'?toyModel:furnitureModel,base=model?.userData.playRest?.position||model?.position;roomCat.rotation.y=base?Math.atan2(base.x-catPosition.x,base.z-catPosition.z):0;applySharedPlayPose(roomCat,reduced?0:t,roomMovement.side);}
 if(!reduced&&!walking&&!playFrame&&!catIdle&&!ownCare&&!data.sleeping&&!data.familyRest?.shared&&['sitting','home','bed','furniture','cushion','window'].includes(pose))applyRoomAwakePose(roomCat,t,sad);
 if(ascentFrame&&climbing){if(ascentFrame.phase==='blocked')applyLoafPose(roomCat,reduced?0:t);else applyRoomJumpPose(roomCat,ascentFrame.phase,ascentFrame.progress,reduced?0:roomCat.userData.gaitTime);const hop=descent||ascent,jumpYaw=Math.atan2(hop.target[0]-hop.launch[0],hop.target[2]-hop.launch[2]),landingYaw=descent?jumpYaw:roomCat.userData.restFacing??jumpYaw,turn=ascentFrame.phase==='land'?1:ascentFrame.phase==='jump'?Math.max(0,Math.min(1,(ascentFrame.progress-.05)/.60)):0;roomCat.rotation.y=ascentFrame.phase==='approach'&&traveled.length()>.001?Math.atan2(traveled.x,traveled.z):jumpYaw+Math.atan2(Math.sin(landingYaw-jumpYaw),Math.cos(landingYaw-jumpYaw))*turn;}
 const poseOwner=playFrame?contactOwner:catIdle||roomMovement?.token||pose,poseKind=playFrame?.paused?'paused':playFrame?.pose||pose;if(roomCat.userData.poseOwner!==poseOwner||roomCat.userData.poseKind!==poseKind||roomCat.userData.poseWalking!==walking||roomCat.userData.feedingPose!==feedingPose){roomCat.userData.poseOwner=poseOwner;roomCat.userData.poseKind=poseKind;roomCat.userData.poseWalking=walking;roomCat.userData.feedingPose=feedingPose;roomCat.userData.poseTransition={from:roomCat.userData.lastRoomPose,elapsed:0,settle:!walking&&!playFrame&&!feedingPose&&settlesDown(roomCat,roomCat.userData.lastRoomPose)};}const transition=roomCat.userData.poseTransition;if(transition&&!ownCare&&!['family-ambush','family-startled','wand-catch'].includes(playFrame?.pose)&&!climbing){transition.elapsed+=dt;if(transition.settle)settleRoomPose(roomCat,transition.from,transition.elapsed/SETTLE_TIME);else blendRoomPose(roomCat,transition.from,Math.min(1,transition.elapsed/.32));}

 roomCat.rotation.y=continuousCatYaw(previousYaw,roomCat.rotation.y,dt);
 const activeRestModel=!walking?support:null,beforeGroundY=roomCat.position.y;
 if(activeRestModel)placeOnRestSurface(roomCat,activeRestModel);
 else if(!(pose==='wheel'&&interactionReady))placeOnGround(roomCat,groundSurfaces,.0495,.006,walking&&catPosition.y<.12,{previousY:previousGroundY,dt});
 if(pose==='after-groom')roomCat.position.y=data.afterMealGroom.groundY;else if(catIdle?.postGroom&&!walking)roomCat.position.y=catIdle.postGroom.groundY;
 if(feedingPose&&!walking){const shift=(roomCat.position.y-beforeGroundY)/roomCat.scale.y;c.head.position.y-=shift;c.gearNeck.position.y-=shift;if(c.quad){c.quad.neck.position.y-=shift/2;c.quad.neck.scale.y=Math.max(.22,c.quad.neck.scale.y-shift/2);}}
 if(pose==='litter'&&!walking)applyLitterPose(roomCat,litterWastePoint(id),litterCoverProgress(id),reduced?0:t);
 roomCat.userData.wheelModel=pose==='wheel'&&interactionReady?(roomMovement.kind==='tower2'?secondTowerModel:furnitureModel):null;if(roomCat.userData.wheelModel)placeCatOnWheel(roomCat,roomCat.userData.wheelModel,{previousY:previousGroundY,dt});
 roomCat.userData.roomHopHeight=playFrame?.hop||0;if(playFrame?.hop)roomCat.position.y+=playFrame.hop;
 if(playFrame)roomPlayGraphics.syncCarry(roomCat,playFrame,reduced?0:t);
 const shadow=roomCat.getObjectByName('soft-contact-shadow');if(shadow)shadow.visible=!c.rolling;
 updateBathCat(roomCat,data.bath,reduced?0:t,!!data.bath?.active);
 if(!reduced&&!activeRestModel&&((!ownCare&&catPosition.y>.15)||(!walking&&!ascent&&previousRenderedY-roomCat.position.y>.05))){const wantedY=roomCat.position.y;// v98: a jump cut short mid-air falls at the normal descent speed instead of snapping to the floor
 roomCat.position.y=Math.max(previousRenderedY-dt*3.4,Math.min(previousRenderedY+dt*2.8,wantedY));roomCat.userData.motionLag=Math.max(roomCat.userData.motionLag||0,Math.abs(wantedY-roomCat.position.y));}
 if(pose==='eat'&&!feedingPose&&!document.hidden){const peerProgress=[...catActors.keys()].filter(key=>key!==id).reduce((n,key)=>n+(familyCat(key)?.meal?.elapsed||0),0);let wait=roomCat.userData.mealApproachWait;if(wait?.meal!==data.meal)wait=roomCat.userData.mealApproachWait={meal:data.meal,position:catPosition.clone(),elapsed:0,peerProgress};if(wait.position.distanceTo(catPosition)>.04||peerProgress>wait.peerProgress){wait.position.copy(catPosition);wait.elapsed=0;}else wait.elapsed+=dt;wait.peerProgress=peerProgress;if(wait.elapsed>=8&&typeof pauseMealApproach==='function'){pauseMealApproach(id);roomCat.userData.mealApproachWait=null;}}
 else roomCat.userData.mealApproachWait=null;
 if(pose==='drink'&&feedingPose&&(transition?.elapsed||0)>=.32)markDrinkingArrival(id);
 roomCat.userData.lastRoomPose=captureRoomPose(roomCat);roomCat.userData.ascent=ascent;roomCat.userData.restModel=activeRestModel;roomCat.userData.walking=walking;roomCat.userData.pose=pose;roomCat.userData.motionKind=roomMovement?.kind;roomCat.userData.playPose=playFrame?.paused?'paused':playFrame?.pose||null;data.roomLocation={logicalPosition:catPosition.toArray(),position:roomCat.position.toArray(),yaw:roomCat.rotation.y,kind:data.afterMealGroom?'after-groom':data.litterVisit?'litter':data.sleeping?data.familyRest?.key||data.sleepSpot||'bed':roomMovement?.kind||'home'};

}
function updateCat(d,t,dt){
 const ids=familyCount()>1?['first','second']:['first'];for(const id of ids)getCatActor(id);roomCat=getCatActor(activeCatId());catPosition=roomCat.userData.logicalPosition;
 const ownerCat=getCatActor(roomPlayOwnerId());roomPlayGraphics.cat=getCatActor(activeCatId());const primaryFrame=roomPlayGraphics.plan(ownerCat,dt,t),ownerId=roomPlayOwnerId();
 for(const id of ids){const actor=getCatActor(id),familyFrame=familyGraphics.plan(id,dt,t,ownerId,primaryFrame),frame=(typeof dogGraphics!=='undefined'&&dogGraphics?.catFrame(id))||familyFrame||(id===ownerId?primaryFrame:null);renderActor(id,familyCat(id),t,dt,frame);}
 for(const id of ids)if(familyCat(id).roomMotion?.kind==='toilet-refusal'&&familyCat(id).roomMotion.done){finishLitterRefusal(id);continueRoomActions();}
 if(ids.length===2){const a=getCatActor(ids[0]),b=getCatActor(ids[1]),sameRest=a.userData.restModel&&a.userData.restModel===b.userData.restModel,rest=sameRest?restBounds(a.userData.restModel):null,axis=rest?(rest.max.x-rest.min.x>=rest.max.z-rest.min.z?'x':'z'):null,fixed=(data,cat)=>!!(!cat.userData.walking&&(data.sleeping||data.meal?.phase==='eat'||data.drinking?.phase==='drink'||data.litterVisit&&data.litterVisit.phase!=='approach'||data.afterMealGroom&&!data.afterMealGroom.retreating||cat.userData.familyId===activeCatId()&&(careMode||dentalActive||churuActive)||typeof familyPopupHeld==='function'&&familyPopupHeld(cat.userData.familyId)));
  const sideBySide=sameRest&&familyCat(ids[0]).familyRest?.shared&&familyCat(ids[1]).familyRest?.shared&&!a.userData.walking&&!b.userData.walking;
  // v117: heads turned into the grooming V overlap as axis-aligned boxes while the meshes stay apart; at their V spots nothing pushes.
  const veeGroom=familyPair?.kind==='groom'&&!familyPair.anchored&&familyPair.motionTargets&&[a,b].every(cat=>{const p=cat.userData.logicalPosition||cat.position,g=familyPair.motionTargets[state.family.cats.findIndex(c=>c.id===cat.userData.familyId)];return g&&Math.hypot(p.x-g[0],p.z-g[2])<.25;});
  if(!sideBySide&&!veeGroom)separateRoomCats(a,b,{dt,fixedA:fixed(familyCat(ids[0]),a),fixedB:fixed(familyCat(ids[1]),b),preferredAxis:axis,memory:a.userData.canSettleContact||b.userData.canSettleContact?(a.userData.roomContactMemory??={}):null,canMove:canSeparateRoomCat,onMove:(cat,offset)=>{cat.userData.logicalPosition.x+=offset.x;cat.userData.logicalPosition.z+=offset.z;const landing=cat.userData.descent;if(landing){for(const point of [landing.launch,landing.target]){point[0]+=offset.x;point[2]+=offset.z;}}const peer=cat===a?b:a,peerGoal=peer.userData.requestedTarget,peerNear=!peerGoal||Math.hypot(peer.userData.logicalPosition.x-peerGoal[0],peer.userData.logicalPosition.z-peerGoal[2])<.70,near=peerNear&&cat.userData.canSettleContact&&cat.userData.requestedTarget&&Math.hypot(cat.userData.logicalPosition.x-cat.userData.requestedTarget[0],cat.userData.logicalPosition.z-cat.userData.requestedTarget[2])<.70;const idle=!cat.userData.walking||!!cat.userData.nudge;if(idle){const nudge=cat.userData.nudge??={time:0,step:0,total:0,yaw:0};nudge.time=.3;nudge.step+=offset.length();nudge.total+=offset.length();nudge.yaw=Math.atan2(offset.x,offset.z);}if(idle||near){cat.userData.contactOffset?.add(offset);if(near)cat.userData.contactSettled=true;}const data=familyCat(cat.userData.familyId);if(data.roomLocation){data.roomLocation.position=cat.position.toArray();data.roomLocation.logicalPosition=cat.userData.logicalPosition.toArray();}}});
 }

 for(const id of ids){const cat=getCatActor(id),data=familyCat(id),bugTarget=roomPlayGraphics.sharedTarget?.();if(bugTarget?.kind==='bug'&&cat.userData.playPose==='bug-watch'&&!bugWithinReach(cat,bugTarget.point)){roomPlayGraphics.pose(cat,{pose:'bug-observe',target:bugTarget.point,swat:0},reduced?0:t);cat.userData.playPose='bug-observe';cat.userData.lastRoomPose=captureRoomPose(cat);}if(data.meal){const point=eatingAnchor(cat,familyMealPoint(id),familyMealYaw(id)),atBowl=cat.userData.pose==='eat'&&cat.userData.feedingPose&&(cat.userData.poseTransition?.elapsed||0)>=.32&&!cat.userData.walking&&Math.hypot(cat.position.x-point[0],cat.position.z-point[2])<.09&&Math.abs(Math.atan2(Math.sin(cat.rotation.y-familyMealYaw(id)),Math.cos(cat.rotation.y-familyMealYaw(id))))<.10;advanceMealEating(id,dt,atBowl);}}
 for(const [key,model,kind]of [['yarn',yarnModel,'yarn'],['toy',toyModel,decorItem(d.toy)?.kind],['scratching',furnitureModel,'scratcher'],['scratching2',secondTowerModel,'scratcher']]){if(catAntic?.kind==='carry'&&catAntic.key===key&&!catAntic.restored&&['grab','walk','putdown'].includes(catAntic.carryMotion?.phase))continue;// the cat is holding it: keep it in the mouth
 const actor=ids.map(getCatActor).find(c=>(c.userData.pose===key||(c.userData.pose==='shared-play'&&c.userData.motionKind===key))&&!c.userData.walking&&c.userData.interactionReady);const away=actor&&model?(model.userData.playRest?.position||model.position).clone().sub(actor.position).setY(0).normalize():null;animateRoomToy(model,kind,t,!!actor&&!reduced,away);}
 for(const [key,model]of [['furniture',furnitureModel],['tower2',secondTowerModel]])animateCatWheel(model,dt,!reduced&&ids.some(id=>{const c=getCatActor(id);return c.userData.pose==='wheel'&&c.userData.motionKind===key&&!c.userData.walking&&c.userData.interactionReady;}));
 roomCat=getCatActor(activeCatId());catPosition=roomCat.userData.logicalPosition;activeRestModel=roomCat.userData.restModel;registerCat();
 const lampPoint=roomPlayGraphics.lightPosition();if(lampPoint)lampLight.position.copy(lampPoint);lampLight.intensity=ids.some(id=>familyCat(id).sleeping)&&decorItem(d.lamp)?.kind!=='none'?LAMP.point:0;lampShine(decorTargets.lamp?.[0],lampLight.intensity>0);const dim=ids.every(id=>familyCat(id).sleeping)?.55:1;globalThis.nyangRoomDim=dim;
}
let catHotspot=null,familyHotspot=null;
function familyModels(){return{bed:bedModel,furniture:furnitureModel,cushion:cushionModel,bed2:secondBedModel,tower2:secondTowerModel,window:windowSill,yarn:yarnModel,toy:toyModel,shelf:shelfModel,wallShelf:wallShelfModel,toilets:toiletModels,actors:Array.from(catActors.values()),walls:roomWalkBounds()};}
function registerCompanion(){const cat=familyGraphics.cat;if(!cat)return;if(familyHotspot){familyHotspot.obj=cat;familyHotspot.button.dataset.action=cat.userData.action;familyHotspot.button.setAttribute('aria-label',cat.userData.label);return;}register(cat,cat.userData.action,cat.userData.label);familyHotspot=hotspots.at(-1);}

function registerCat(){if(catHotspot){catHotspot.obj=roomCat;roomCat.userData.action='cat';roomCat.userData.label=state.name+' · 눌러서 돌보기 · 길게 눌러 안아 들기';return;}register(roomCat,'cat',state.name+' · 눌러서 돌보기 · 길게 눌러 안아 들기');catHotspot=hotspots.at(-1);}
function showHint(obj,label){const p=projectPoint(new T.Box3().setFromObject(obj).getCenter(new T.Vector3()),camera,renderer.domElement),r=room.getBoundingClientRect();hint.textContent=label;hint.style.left=`${Math.max(95,Math.min(r.width-95,p.x-r.left))}px`;hint.style.top=`${Math.max(12,p.y-r.top-48)}px`;hint.classList.add('visible');}
function updateHotspots(){const r=room.getBoundingClientRect();for(const {obj,button} of hotspots){if(!obj.parent)continue;button.style.display=objectVisible(obj)?'block':'none';if(!objectVisible(obj))continue;const b=projectBounds(obj,camera,renderer.domElement);button.style.left=`${b.x-r.x}px`;button.style.top=`${b.y-r.y}px`;button.style.width=`${Math.max(25,b.width)}px`;button.style.height=`${Math.max(25,b.height)}px`;}}
function speechPosition(){if(!roomCat||!camera||document.querySelector('#speech').hidden)return;const point=roomCat.userData.cat.head.getWorldPosition(new T.Vector3());point.y+=.67*roomCat.scale.y;const p=projectPoint(point,camera,renderer.domElement),r=room.getBoundingClientRect(),el=document.querySelector('#speech'),half=Math.min(el.offsetWidth,r.width-24)/2,x=Math.max(12+half,Math.min(r.width-12-half,p.x-r.left));el.style.left=`${x}px`;el.style.top=`${Math.max(8,Math.min(r.height-65,p.y-r.top-el.offsetHeight-15))}px`;el.style.setProperty('--bubble-tail',`${Math.max(12,Math.min(el.offsetWidth-18,p.x-r.left-x+half))}px`);}
function applyRoomCamera(view){const pose=roomCameraPose(view),layout=familyRoomLayout(),offset=new T.Vector3(layout.x,0,layout.z-.05);camera.position.fromArray(pose.position).add(offset);camera.lookAt(new T.Vector3(...pose.target).add(offset));camera.zoom=view.zoom;camera.updateProjectionMatrix();camera.updateMatrixWorld();}
function resize(){if(!renderer)return;const w=room.clientWidth,h=room.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);const aspect=w/h,height=Math.max(8.3,13.3/aspect)*familyRoomLayout().viewScale;camera.left=-height*aspect/2;camera.right=height*aspect/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();}
function animate(ms){requestAnimationFrame(animate);if(ms-last<(reduced?100:22)||document.hidden)return;if(!reduced){const steps=slowFrames(ms-last);if(steps)lowerQuality(steps);}const dt=Math.min(.06,(ms-last)/1000||.033);last=ms;const t=ms/1000;
 const d=previewDecor||state.decor,signature=JSON.stringify(decorExtraAppearance())+familyCount()+JSON.stringify(Object.fromEntries(Object.entries(d).filter(([k])=>!['head','neck','back','outfit','fur','face'].includes(k))));
 if(signature!==decorSignature){catHotspot=null;familyHotspot=null;buildRoom(d);if(roomCat){registerCat();}decorSignature=signature;}
 buildWeather();updateFood();updateRoomWater();updateWaste(dt);familyGraphics.prepare(familyModels(),groundSurfaces);dogGraphics?.update(dt,t);updateCat(d,t,dt);dogGraphics?.afterCats(reduced?0:t);registerCompanion();lightRoom();
 if(weatherParticles&&!reduced)weatherParticles.children.forEach((m,i)=>{m.position.y-=dt*(weatherSignature.startsWith('snow')?.14:.7);if(m.position.y<-.84)m.position.y=.77;});
 for(const [i,g] of curtains.entries())g.rotation.z=reduced?0:Math.sin(t*.7+i)*.007;
 const view=viewControls.value;for(const wall of cutaway.left)wall.visible=Math.sin(view.yaw)*Math.cos(view.pitch)*15> -4.85;for(const wall of cutaway.back)wall.visible=Math.cos(view.yaw)*Math.cos(view.pitch)*15> -3.29;
 scene.updateMatrixWorld();updateDecorHighlight();updateHotspots();updateFamilyNames();speechPosition();renderer.render(scene,camera);window.NyangBoot?.sceneReady();
}
function updateFamilyNames(){for(const id of foodGroups.keys()){const action=id==='first'?'bowl':'family-bowl:'+id,hit=hotspots.find(h=>h.obj.userData.action===action);if(hit){const label=familyCat(id).name+'의 밥그릇 · 선택한 밥 주기';hit.obj.userData.label=label;hit.button.setAttribute('aria-label',label);}}if(familyCount()>1)for(const [action,id]of [['toilet','first'],['family-toilet:second','second']]){const hit=hotspots.find(h=>h.obj.userData.action===action);if(hit){const d=familyCat(id),label=`${d.name}의 화장실 · 감자캐기, 남은 똥 ${d.litter?.waste?.length||0}개`;hit.obj.userData.label=label;hit.button.setAttribute('aria-label',label);}}const r=room.getBoundingClientRect();for(const {id,tag}of familyNameTags){const cat=id===activeCatId()?roomCat:familyGraphics.cat;tag.hidden=familyCount()<2||!cat;if(tag.hidden)continue;const p=projectPoint(cat.position.clone(),camera,renderer.domElement);tag.textContent=familyCat(id).name;tag.classList.toggle('selected',id===activeCatId());tag.style.left=`${Math.max(25,Math.min(r.width-25,p.x-r.left))}px`;tag.style.top=`${Math.min(r.height-4,p.y-r.top+29)}px`;}}
function objectVisible(obj){for(let n=obj;n;n=n.parent)if(!n.visible)return false;return true;}
function pickObject(e){const r=renderer.domElement.getBoundingClientRect();cursor.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(cursor,camera);for(const hit of ray.intersectObjects([world,roomCat,familyGraphics?.cat].filter(Boolean),true)){if(!objectVisible(hit.object))continue;let obj=hit.object;while(obj&&!obj.userData.action&&!($('#decorStudio').open&&obj.userData.decorSlot))obj=obj.parent;if(obj)return obj;}return null;}
function init(){
 try{renderer=makeRenderer({shadows:true});scene=new T.Scene();camera=new T.OrthographicCamera(-6,6,4,-4,.1,60);camera.position.set(8,7.5,11);camera.lookAt(0,1.25,0);lightScene(scene,true,true);
  renderer.domElement.className='room-canvas';renderer.domElement.setAttribute('aria-label','로우폴리 3D 고양이와 작은 방');renderer.domElement.setAttribute('role','img');room.prepend(renderer.domElement);
  document.body.classList.add('lowpoly-ready');document.querySelector('.room-art').setAttribute('aria-hidden','true');document.querySelectorAll('.room-art [tabindex]').forEach(n=>n.tabIndex=-1);
  renderer.domElement.addEventListener('pointermove',e=>{if(viewControls?.dragging){hint.classList.remove('visible');return;}const obj=pickObject(e);hovered=obj;if(obj)showHint(obj,obj.userData.label);else hint.classList.remove('visible');});
  renderer.domElement.addEventListener('pointerleave',()=>hint.classList.remove('visible'));
  roomPlayGraphics=createRoomPlayGraphics({scene,camera,canvas:renderer.domElement,projectBounds,navigation:roomPaths,getHidingContext:roomHidingContext,getPlayCenter:()=>targets.rug||targets.home,getCompanion:()=>{const other=state.family?.cats.find(r=>r.id!==roomPlayOwnerId());return other?getCatActor(other.id):null;},getSelectedCat:()=>getCatActor(activeCatId()),getCatById:getCatActor,onLabel:(obj,label)=>{if(obj.userData.label===label)return;obj.userData.label=label;const hit=hotspots.find(h=>h.obj===obj);hit?.button.setAttribute('aria-label',label);}});roomSceneApi=roomPlayGraphics;roomSceneApi.motionLag=id=>getCatActor(id).userData.motionLag||0;familyGraphics=createFamilyGraphics({getActor:getCatActor,navigation:roomPaths,getHidingContext:roomHidingContext,getGroundSurfaces:()=>groundSurfaces,getPlayCenter:(kind,pair)=>kind==='groom'&&hearthGroomCenter(pair)||targets.rug||targets.home,getViewYaw:()=>viewControls?.value?.yaw,scene,getToyKind:()=>decorItem(state.decor.toy)?.kind});roomSceneApi.prepareFamilyPlay=kind=>familyGraphics.prepare(kind);
  dogGraphics=createDogGraphics({scene,navigation:roomPaths,getObstacles:floorObstacles,getActor:getCatActor,getCatIds:()=>familyCount()>1?['first','second']:['first'],getBounds:roomWalkBounds,getCamera:()=>camera,reduced,getPlaces:()=>({water:waterBowlModel,rug:targets.rug||null,home:targets.home,house:bedModel,tower:furnitureModel,toy:toyModel?{model:toyModel,kind:decorItem(state.decor.toy)?.kind,key:'toy'}:null,yarn:yarnModel?{model:yarnModel,kind:'yarn',key:'yarn'}:null})});
  viewControls=createRoomViewControls({canvas:renderer.domElement,container:room,initial:state.roomView,onChange:view=>{applyRoomCamera(view);hint.classList.remove('visible');},onCommit:view=>{state.roomView=view;save();},canHold:e=>{if($('#decorStudio').open)return false;const obj=pickObject(e);return obj?.userData.action==='cat'?activeCatId():obj?.userData.familyId||false;},onHoldStart:liftCat,onHoldMove:moveLiftedCat,onHoldEnd:dropLiftedCat,onTap:e=>{const obj=pickObject(e);if(obj)activate(obj.userData.action,false,obj);}});
  // Invisible keyboard hit areas follow their corresponding 3D objects.
  hotspotLayer.style.pointerEvents='none';new ResizeObserver(resize).observe(room);resize();positionRoomSpeech=speechPosition;
  initCloseups({makeRenderer,lightScene,projectPoint,projectBounds,clearGroup});initServingGraphics({makeRenderer,lightScene,projectPoint,projectBounds,clearGroup});initGraphics({makeRenderer,lightScene,clearGroup});initPlayGraphics({makeRenderer,lightScene,clearGroup});
  const bounds=obj=>obj?new T.Box3().setFromObject(obj).clone():null;
  window.nyang3d={seatFitsTwo:key=>{const m=familyModels();return seatFitsTwo(m[key],state.family?.cats.map(c=>c.id)||[],m.actors);},seatHasNest:key=>!!familyModels()[key]?.getObjectByName?.('cat-nest-surface'),get light(){return {quality:lightQuality(),...roomSky,dim:globalThis.nyangRoomDim};},isCatMoving:id=>!!(catActors.get(id)?.userData.walking||catActors.get(id)?.userData.interactionPending),catState:id=>{const u=catActors.get(id)?.userData;return u?{walking:!!u.walking,pending:!!u.interactionPending,climbing:!!(u.ascent&&u.ascent.phase!=='done'||u.descent),ascending:!!(u.ascent&&u.ascent.phase!=='done'),ascentPhase:u.ascent?.phase||null,descending:!!u.descent,supported:!!u.restModel,pose:u.pose,play:u.playPose}:null;},get dog(){return dogGraphics?.debug()||null;},get room(){return {ready:true,water:bounds(waterBowlModel),shelf:bounds(shelfModel),companion:familyGraphics?.debug(),family:state.family?.cats.map(c=>({id:c.id,name:familyCat(c.id).name,level:growthProgress(familyCat(c.id)).level,sleeping:familyCat(c.id).sleeping,rest:familyCat(c.id).familyRest})),play:roomPlayGraphics?.debug(),objects:hotspots.map(({obj,button})=>({action:obj.userData.action,label:button.getAttribute('aria-label'),visible:objectVisible(obj),bounds:button.getBoundingClientRect().toJSON()})),cat:roomCat?.position.toArray(),feet:roomCat?.userData.cat.feet.map(bounds),sill:bounds(windowSill),yarn:bounds(yarnModel),yarnBall:bounds(yarnModel?.children[0]),torso:bounds(roomCat?.userData.cat.quad?.root.visible?roomCat.userData.cat.quad.body:roomCat?.userData.cat.torso),cushion:bounds(cushionModel),support:restBounds(activeRestModel),contact:roomCat?catContactBounds(roomCat):null,bed:bounds(bedModel),furniture:bounds(furnitureModel),view:viewControls?.value,appearance:roomCat?{fur:roomCat.userData.cat.coat.id,outfit:roomCat.userData.cat.outfit.userData.kind}:null,cutaway:{left:cutaway.left.every(n=>!n.visible),back:cutaway.back.every(n=>!n.visible)},level:levels(),sleeping:state.sleeping};}};
  requestAnimationFrame(animate);
 }catch(error){window.NyangBoot?.fail('3D 방을 불러오지 못했어요. 다시 시도해 주세요.');console.error('3D scene could not start',error);document.body.classList.remove('lowpoly-ready');const status=document.createElement('p');status.className='render-error';status.textContent='3D 화면을 불러오지 못했어요. 브라우저를 업데이트한 뒤 새로고침해 주세요.';room.append(status);}
}
if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
