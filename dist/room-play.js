'use strict';
// Saved object placement is separate from furniture ownership and camera state.
const ROOM_PROP_SLOTS={cushion:'cushion',toy:'toy',plant:'plant',lamp:'lamp'};
let catAntic=null,catIdle=null,wandPlay=null,roomSceneApi=null,roomPlayClock=0,roomRestoreUntil=0,nextGroomAt=Date.now()+7000,nextBugVisit=Date.now()+12000;
function roomPropItem(key,decor=state.decor){
 if(/^shelf-book-[0-3]$/.test(key)||key==='shelf-plant'||key==='yarn')return key;
 const item=decorItem(decor?.[ROOM_PROP_SLOTS[key]]);return item&&item.kind!=='none'?item.id:null;
}
function cleanRoomTransform(value){
 if(!value||!Array.isArray(value.position)||!Array.isArray(value.rotation)||value.position.length!==3||value.rotation.length!==3||![...value.position,...value.rotation].every(Number.isFinite))return null;
 const layout=typeof familyRoomLayout==='function'?familyRoomLayout():null,maxX=layout?layout.x+layout.width/2-.3:4.9,maxZ=layout?layout.z+layout.depth/2-.4:3.3;return {itemId:value.itemId,position:value.position.map((v,i)=>Math.max(i===1?-.5:i===2?-3.1:-4.9,Math.min(i===1?3.5:i===2?maxZ:maxX,v))),rotation:value.rotation.map(v=>Math.max(-Math.PI,Math.min(Math.PI,v)))};
}
function initRoomPlayState(){
 const input=state.roomMess?.objects,objects={};if(input&&typeof input==='object')for(const [key,value] of Object.entries(input)){const itemId=roomPropItem(key),clean=cleanRoomTransform(value);if(itemId&&clean&&clean.itemId===itemId)objects[key]=clean;}
 state.roomMess={version:1,objects};
}
function roomObjectMess(key,decor=state.decor){const value=state.roomMess?.objects?.[key];return value&&value.itemId===roomPropItem(key,decor)?value:null;}
function roomInteractionBlockedFor(id,allowDecor=false){const data=familyCat(id);return !data||data.roomMotion?.kind==='toilet-refusal'||data.litterVisit||data.afterMealGroom||data.drinking||data.meal||data.sleeping||data.bath?.active||document.hidden||(id===activeCatId()&&((typeof catCarry!=='undefined'&&catCarry)||(typeof serving!=='undefined'&&serving)||careMode||churuActive||dentalActive||nailsActive||['decorStudio','litterZoom','modal','photoFur','audioSettings','nailZoom','bathZoom'].some(key=>!(allowDecor&&(key==='decorStudio'||key==='litterZoom'||key==='photoFur'&&$('#decorStudio').open))&&$('#'+key)?.open)));}
function roomInteractionBlocked(allowDecor=false){return roomInteractionBlockedFor(activeCatId(),allowDecor);}
function roomPlayOwnerId(){if(typeof bathInProgress==='function'&&(bathInProgress()||bathActive))return activeCatId();return catAntic?.ownerId||wandPlay?.ownerId||familyPair?.leadId||activeCatId();}
function roomAnticChoices(){
 const result=[{kind:'zoomies',key:'room'}];for(const key of ['shelf-book-0','shelf-book-1','shelf-book-2','shelf-book-3','shelf-plant','yarn','toy','cushion','plant','lamp']){
  if(!roomPropItem(key)||roomObjectMess(key)&&!['yarn','toy','cushion'].includes(key)||!roomSceneApi?.describe(key))continue;
  const kind=key.startsWith('shelf-')?'push':key==='plant'||key==='lamp'?'dash':'carry';
  if(key==='toy'&&!['mouse','plushfish','featherball','rattleball','kickerbunny','gingerman'].includes(decorItem(state.decor.toy)?.kind))continue;
  result.push({kind,key});
 }return result.length?result:[{kind:'zoomies',key:'room'}];
}
const roomChoiceDecks=new Map();
function takeRoomChoice(id,category,values,choice=Math.random()){
 const key=id+':'+category;let deck=roomChoiceDecks.get(key);if(!deck){deck={counts:new Map(),last:null};roomChoiceDecks.set(key,deck);}const unique=[...new Set(values)];if(!unique.length)return null;const minimum=Math.min(...unique.map(value=>deck.counts.get(value)||0));let pool=unique.filter(value=>(deck.counts.get(value)||0)===minimum);if(pool.length>1)pool=pool.filter(value=>value!==deck.last);const value=pool[Math.min(pool.length-1,Math.floor(Math.max(0,Math.min(.999999,choice))*pool.length))];deck.counts.set(value,(deck.counts.get(value)||0)+1);deck.last=value;return value;

}
function roomStayDuration(kind){return ['shelf','wallShelf','window','hearth'].includes(kind)?36000+Math.random()*18000:['bed','bed2','furniture','tower2','cushion'].includes(kind)?28000+Math.random()*14000:18000+Math.random()*10000;}
function roomIdleDuration(kind){return{roll:11,groom:14,stretch:8,yawn:7,happySway:12,loaf:16,lie:16}[kind]||12;}
function chooseCatRoomActivity(id,roll=Math.random(),choice=Math.random()){
 const data=familyCat(id),motion=data.roomMotion,resting=!!data.familyRest||['bed','bed2','furniture','tower2','cushion','window','shelf','wallShelf','hearth'].includes(motion?.kind),antics=roomAnticChoices();
 if(roll<.20&&antics.length){if(Date.now()>=nextBugVisit)return{type:'antic',kind:'bug',key:'bug'};const key=takeRoomChoice(id,'antics',antics.map(a=>a.kind+':'+a.key),choice);return{type:'antic',...antics.find(a=>a.kind+':'+a.key===key)};}
 const quiet=['groom','happySway','stretch','loaf','lie','yawn','roll'];
 if(roll<.68&&!roomWheelKind(motion?.kind)){const kind=takeRoomChoice(id,'quiet',quiet,choice);if(resting&&['roll','lie','stretch'].includes(kind))return{type:'simple',kind:'home',position:[typeof familyRoomLayout==='function'?familyRoomLayout().x:0,0,1],idleAfter:kind,mode:'solo'};return{type:'idle',kind};}
 const moves=['bed','furniture','window','wallShelf'];if(decorItem(state.decor.shelf)?.kind!=='none')moves.push('shelf');if(decorItem(state.decor.shelf)?.kind?.startsWith('fireplace'))moves.push('hearth');if(decorItem(state.decor.cushion)?.kind!=='none')moves.push('cushion');if(decorItem(state.decor.toy)?.kind!=='none')moves.push('toy');moves.push('yarn');if(familyCount()>1)moves.push('bed2','tower2');
 const otherRecord=drinkingCats().find(r=>r.id!==id),other=otherRecord?.data,used=other?.familyRest?.key||other?.roomMotion?.kind,occupied=other?.sleeping?used||other.sleepSpot:null,shareable=k=>moves.includes(k)&&!roomWheelKind(k)&&k!=='hearth'&&(typeof familySeatFitsTwo!=='function'||familySeatFitsTwo(k)),canShare=!!otherRecord&&typeof familyCanJoinShared==='function'&&familyCanJoinShared(otherRecord.id),joinable=canShare&&shareable(used)&&!other.roomIdle&&(other.familyRest||other.roomMotion?.arrived)&&!data.familyRest?.shared,freeOther=canShare&&!other.roomIdle&&(!other.roomMotion||other.roomMotion.arrived)&&Date.now()>=(other.roomNextActivity||0),modes=['solo',...(joinable?['join']:[]),...(freeOther?['together']:[])],mode=takeRoomChoice('both','furniture-mode',modes,choice);
 if(mode==='join')return{type:'simple',kind:used,mode};
 const candidates=moves.filter(k=>k!==motion?.kind&&k!==data.familyRest?.key&&k!==occupied&&!(mode==='solo'&&k===used)&&!(roomWheelKind(k)&&roomWheelBusy(k,id))&&(mode!=='together'||shareable(k)));
 const kind=candidates.length?takeRoomChoice(id,'places',candidates,choice):'home';return{type:'simple',kind,mode:kind==='home'?'solo':mode};

}
function chooseRoomActivity(roll=Math.random(),choice=Math.random()){return chooseCatRoomActivity(activeCatId(),roll,choice);}
const ROOM_IDLE_LINES={happySway:'눈웃음을 지으며 몸을 살랑살랑 흔들어요',stretch:'앞발을 쭉 뻗어 기지개를 켜고 있어요',loaf:'앞발을 쏙 접고 식빵을 굽고 있어요',lie:'편안하게 누워 잠깐 쉬고 있어요',yawn:'아~ 하고 작게 하품하고 있어요',groom:'앞발을 핥고 볼과 귀를 쓱쓱 닦고 있어요',roll:'폭신한 자리에서 배를 보이며 뒹굴뒹굴해요'};
// Rolling on the back and full-length lying/stretching need open floor. On furniture
// they clip through walls, rims and backrests, so swap them for poses that fit a seat.
function furnitureSafeIdleKind(kind,onFurniture,onCushion=false){if(!onFurniture)return kind;if(kind==='roll'&&!onCushion)return 'groom';if(kind==='lie'||kind==='stretch')return 'yawn';return kind;}
function startRoomIdle(kind){
 if(roomInteractionBlocked()||(typeof familyPair!=='undefined'&&familyPair)||(catAntic&&catAntic.ownerId===activeCatId())||(wandPlay&&wandPlay.ownerId===activeCatId())||catIdle||$('#room').classList.contains('is-walking')||!ROOM_IDLE_LINES[kind])return false;
 if(kind==='roll'&&roomMovement&&!['home','cushion'].includes(roomMovement.kind))kind='groom';
 if(!roomMovement&&state.familyRest&&state.familyRest.key!=='floor')kind=furnitureSafeIdleKind(kind,true,state.familyRest.key==='cushion');
 if(['bed','furniture','cushion','window','shelf','wallShelf','hearth'].includes(roomMovement?.kind)&&['stretch','lie'].includes(kind))kind='yawn';
 if(kind==='happySway'&&typeof catNeeds==='function'&&catNeeds().length)kind='loaf';
 catIdle={kind,elapsed:0,duration:roomIdleDuration(kind)};state.roomIdle=catIdle;if(kind==='groom')nextGroomAt=Date.now()+35000+Math.random()*20000;nextRoomActivity=Math.max(nextRoomActivity,Date.now()+catIdle.duration*1000);state.roomNextActivity=nextRoomActivity;$('#moodText').textContent=ROOM_IDLE_LINES[kind];return true;
}
function stopRoomIdle(){state.roomIdle=null;if(!catIdle)return;catIdle=null;nextRoomActivity=Date.now()+1800;}
function recordRoomMess(antic){
 if(antic.restored||antic.kind==='zoomies'||antic.kind==='bug')return;
 if(antic.committed||roomPropItem(antic.key)!==antic.itemId)return;state.roomMess??={version:1,objects:{}};state.roomMess.objects[antic.key]=cleanRoomTransform(antic.moved);antic.committed=true;save();
}
function startRoomAntic(kind,key,id=activeCatId()){
 if(roomInteractionBlockedFor(id)||(typeof familyPair!=='undefined'&&familyPair)||catAntic||wandPlay||(kind!=='carry'&&roomObjectMess(key)))return false;
 const plan=roomSceneApi?.prepareAntic(kind,key,id);if(!plan)return false;const owner=familyCat(id);if(id===activeCatId()){stopRoomIdle();stopRoomMovement(false);}else{owner.roomMotion=null;owner.roomIdle=null;owner.familyRest=null;}catAntic={...plan,ownerId:id,kind,key,elapsed:0,committed:false};
 if(kind==='bug')nextBugVisit=Date.now()+60000+Math.random()*30000;
 const lines={push:'선반에 올라가 물건을 슬쩍 밀어보고 있어요',carry:key==='cushion'?'쿠션을 물고 끌어 옮기려 해요':'장난감을 물고 다른 곳으로 가려 해요',dash:'집 안을 우다다 달리고 있어요',zoomies:'러그 주위를 짧게 우다다 달리고 있어요!',bug:'작은 벌레를 발견했어요! 눈으로 쫓다가 앞발로 톡톡!'};$('#moodText').textContent=lines[kind];return true;
}
function stopRoomAntic(settle=true,stayUp=false){if(!catAntic)return;if(settle&&catAntic.elapsed>=catAntic.impactAt)recordRoomMess(catAntic);catAntic=null;roomSceneApi?.cancelAntic(stayUp);nextRoomActivity=Date.now()+4500;}
function restoreRoomObject(key){
 const active=catAntic?.key===key;if(!roomObjectMess(key)&&!active)return false;
 roomRestoreUntil=roomPlayClock+.8;if(active)catAntic.restored=true;if(state.roomMess?.objects)delete state.roomMess.objects[key];save();sound('place');toast('제자리에 정리했어요 ♡');return true;
}
function startWandPlay(){
 if(wandPlay){stopWandPlay();return false;}if(typeof interruptCalmRoutine==='function'&&!careMode)interruptCalmRoutine();if(roomInteractionBlocked()){toast(state.sleeping?`${state.name}가 자고 있어요. 먼저 깨워주세요.`:'지금 돌보기를 마친 뒤 낚싯대로 놀아주세요.');return false;}
 if(state.energy<2){toast('낮잠으로 에너지를 회복한 뒤 놀아주세요.');return false;}
 progress();stopCareMode();stopRoomIdle();stopRoomMovement(false);wandPlay={ownerId:activeCatId(),grip:[1.2,1.55,2.1],pointerId:null,lastPoint:null,lastMove:-100,activeSeconds:0,credit:0,quest:false,catches:0};renderRoomPlayState();sound('play');$('#moodText').textContent=typeof familyCanJoinShared==='function'&&familyCanJoinShared()?'두 고양이가 같은 낚싯대 장난감을 따라가요':'낚싯대를 움직이면 고양이가 장난감을 따라가요';$('#room').scrollIntoView?.({behavior:'smooth',block:'center'});return true;
}
function moveWandGrip(grip,distance){
 if(!wandPlay||!Array.isArray(grip)||!grip.every(Number.isFinite)||distance<.004)return false;
 const next=[Math.max(-3.8,Math.min(4.4,grip[0])),1.55,Math.max(-2.3,Math.min(3.1,grip[2]))];if(Math.hypot(next[0]-wandPlay.grip[0],next[2]-wandPlay.grip[2])<.004)return false;wandPlay.grip=next;wandPlay.lastMove=roomPlayClock;return true;
}
function stopWandPlay(){
 if(!wandPlay)return;const id=wandPlay.pointerId;wandPlay=null;if(id!==null)try{$('#wandHandle').releasePointerCapture(id);}catch(e){}renderRoomPlayState();renderStats();save();nextRoomActivity=Date.now()+4500;
}
function advanceRoomPlay(dt){
 const delta=Math.min(.1,Math.max(0,Number.isFinite(dt)?dt:0));if(document.hidden)return;roomPlayClock+=delta;let completed=false;
 for(const {id,data}of drinkingCats()){const idle=data.roomIdle;if(!idle)continue;idle.elapsed+=delta;if(idle.elapsed>=idle.duration){data.roomIdle=null;data.roomNextActivity=Math.max(Date.now(),data.roomNextActivity||0);completed=true;if(id===activeCatId()){catIdle=null;nextRoomActivity=data.roomNextActivity;}}}
 if(catIdle&&(careMode||churuActive||dentalActive||(typeof nailsActive!=='undefined'&&nailsActive)))stopRoomIdle();
 if(typeof bathInProgress==='function'&&(bathInProgress()||bathActive))return;
 // popups that leave roaming alone (game picker, scooping) still pause a push up on the shelf
 if(catAntic&&!catAntic.heldUntil&&typeof perchedAntic==='function'&&perchedAntic()&&typeof playerPopupOpen==='function'&&playerPopupOpen())catAntic.heldUntil=Date.now()+SEAT_STAY_MS;
 const owner=roomPlayOwnerId(),anticHeld=!!(catAntic?.heldUntil&&(catAntic.heldUntil>Date.now()||typeof playerPopupOpen==='function'&&playerPopupOpen()||typeof popupStayActive==='function'&&popupStayActive(catAntic.ownerId)));
 // v116: a book push paused by a popup waits up on the wall shelf, instead of being cut short
 if(catAntic?.heldUntil&&!anticHeld)catAntic.heldUntil=0;
 if((catAntic&&!anticHeld||wandPlay)&&roomInteractionBlockedFor(owner,true)){if(!anticHeld)stopRoomAntic();stopWandPlay();if(!anticHeld)return;}
 if(anticHeld){catAntic.elapsed=Math.max(catAntic.elapsed,Math.min(2.6,catAntic.elapsed+delta*.88));}
 else if(catAntic){catAntic.elapsed+=delta*.88*((roomSceneApi?.motionLag?.(catAntic.ownerId)||0)>.22&&roomPlayClock>=roomRestoreUntil?0:1);if(catAntic.elapsed>=catAntic.impactAt)recordRoomMess(catAntic);if(catAntic.elapsed>=catAntic.duration){const d=familyCat(catAntic.ownerId);if(d){d.roomNextActivity=Date.now();completed=true;if(catAntic.ownerId===activeCatId())nextRoomActivity=d.roomNextActivity;}catAntic=null;}}
 if(wandPlay&&roomPlayClock-wandPlay.lastMove<.28){const d=familyCat(wandPlay.ownerId),active=Math.min(delta,Math.max(0,d.energy)/.8);wandPlay.activeSeconds+=active;wandPlay.credit+=active;d.joy=clamp(d.joy+active*1.2);d.energy=clamp(d.energy-active*.8);
  if(wandPlay.activeSeconds>=8&&!wandPlay.quest){wandPlay.quest=true;state.quests.play++;questEvent('wand');}
  const other=state.family?.cats.find(r=>r.id!==wandPlay.ownerId);if(other&&familyCanJoinShared(other.id)){const q=familyCat(other.id);q.joy=clamp(q.joy+active*1.2);q.energy=clamp(q.energy-active*.8);}
  if(wandPlay.credit>=.5){wandPlay.credit=0;renderStats();save();}if(d.energy<.15)stopWandPlay();
 }
 if(completed&&typeof continueRoomActions==='function')continueRoomActions();
}
function renderRoomPlayState(){const active=!!wandPlay;$('#wandHandle').hidden=!active;$('#wandPlayPanel').hidden=!active;$('#wandBtn').setAttribute('aria-pressed',String(active));$('#wandBtn').classList.toggle('care-selected',active);$('#room').classList.toggle('wand-playing',active);}
function initRoomPlay(){
 const panel=$('#wandPlayPanel'),origin=panel.parentNode,next=panel.nextSibling,mobile=window.matchMedia?.('(max-width:760px), (hover:none) and (pointer:coarse)');const placePanel=()=>{if(mobile?.matches)$('#room').insertAdjacentElement('afterend',panel);else origin.insertBefore(panel,next?.parentNode===origin?next:null);};placePanel();if(mobile?.addEventListener)mobile.addEventListener('change',placePanel);else mobile?.addListener?.(placePanel);
 $('#wandBtn').addEventListener('click',startWandPlay);$('#stopWandPlay').addEventListener('click',stopWandPlay);
 const handle=$('#wandHandle');handle.addEventListener('pointerdown',e=>{if(!wandPlay||e.button!==0||wandPlay.pointerId!==null)return;e.preventDefault();e.stopPropagation();wandPlay.pointerId=e.pointerId;wandPlay.lastPoint={x:e.clientX,y:e.clientY};handle.setPointerCapture(e.pointerId);handle.classList.add('dragging');});
 handle.addEventListener('pointermove',e=>{if(!wandPlay||wandPlay.pointerId!==e.pointerId)return;e.preventDefault();e.stopPropagation();const p=wandPlay.lastPoint,grip=roomSceneApi?.pointerToGrip(e.clientX,e.clientY),distance=Math.hypot(e.clientX-p.x,e.clientY-p.y)/200;if(grip)moveWandGrip(grip,distance);wandPlay.lastPoint={x:e.clientX,y:e.clientY};});
 const release=e=>{if(wandPlay?.pointerId!==e.pointerId)return;try{handle.releasePointerCapture(e.pointerId);}catch(error){}wandPlay.pointerId=null;wandPlay.lastPoint=null;handle.classList.remove('dragging');save();};handle.addEventListener('pointerup',release);handle.addEventListener('pointercancel',release);handle.addEventListener('lostpointercapture',release);
 handle.addEventListener('keydown',e=>{if(!wandPlay)return;if(e.key==='Escape'){e.preventDefault();stopWandPlay();return;}if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const grip=[...wandPlay.grip];grip[0]+=e.key==='ArrowRight'?.22:e.key==='ArrowLeft'?-.22:0;grip[2]+=e.key==='ArrowDown'?.22:e.key==='ArrowUp'?-.22:0;moveWandGrip(grip,.1);});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){stopRoomIdle();stopRoomAntic();stopWandPlay();}});window.addEventListener('pagehide',()=>{stopRoomIdle();stopRoomAntic();stopWandPlay();});renderRoomPlayState();
}
document.addEventListener('DOMContentLoaded',initRoomPlay);
