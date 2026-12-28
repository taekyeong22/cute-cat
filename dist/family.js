'use strict';
const FAMILY_PERSONAL=['name','xp','xpCurve','full','joy','clean','energy','sleeping','sleepSpot','created','startedAt','updated','litter','litterVisit','meal','bowlMeal','foodChoice','churu','dental','nails','bath','furKnots','customFur','chat','chatMemory','chatBonus','roomLocation','roomMotion','roomIdle','roomNextActivity','familyRest','drinking','lastDrink','afterMealGroom','merge2048'];
const FAMILY_LOOK=['fur','head','neck','back','outfit','face'];
const SECOND_CAT_LEVEL=20;
let familyPair=null,nextFamilyPair=Date.now()+12000,familySwitchBusy=false;
const familyClone=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value));
function familyCount(){return state.family?.cats?.length||1;}
function activeCatId(){return state.family?.activeId||'first';}
function familyRecord(id){return state.family?.cats.find(c=>c.id===id);}
function familyCat(id){return id===activeCatId()?state:familyRecord(id)?.data;}
// Facility ownership uses stable cat IDs, independently of the selected tab.
function familyBowlPoint(id=activeCatId()){return id==='second'&&familyCount()>1?[2.50,0,2.70]:[1.65,0,2.70];}
function familyToiletPoint(id=activeCatId()){return id==='second'&&familyCount()>1?[5.45,.03,1.95]:[3.95,.03,1.95];}
function familyToiletScale(){return 1;}
function familyWaterYaw(id=activeCatId()){return familyCount()>1?(id==='first'?.70:-.70):0;}
function familyWaterPitch(){return .38;}
function familyWaterPoint(id=activeCatId()){return familyCount()>1?(id==='first'?[.05,0,2.72]:[.45,0,2.72]):[.25,0,2.72];}
function familyMealPoint(id=activeCatId()){return familyBowlPoint(id);}
function familyMealYaw(id=activeCatId()){return familyCount()>1?(id==='first'?.28:-.28):0;}
function frontLoafYaw(roll=Math.random()){return roll<.78?0:roll<.89?Math.PI/2:-Math.PI/2;}
function familyRoomLayout(){const expanded=familyCount()>1;return expanded?{width:12.4,depth:8.6,x:1,z:.70,viewScale:1.17}:{width:10.4,depth:7.3,x:0,z:.05,viewScale:1};}
function otherFamilyCat(){return state.family?.cats.find(c=>c.id!==activeCatId());}
function familyCapture(){const data={};for(const key of FAMILY_PERSONAL)if(state[key]!==undefined)data[key]=familyClone(state[key]);data.look=Object.fromEntries(FAMILY_LOOK.map(k=>[k,state.decor[k]]));return data;}
function stashFamilyCat(){if(familySwitchBusy)return;const record=familyRecord(activeCatId());if(record)record.data=familyCapture();}
function initFamilyState(){
 const saved=state.family,hasSecond=saved?.cats?.some(c=>c.id==='second'&&c.data&&typeof c.data==='object');
 const first=saved?.cats?.find(c=>c.id==='first'),second=saved?.cats?.find(c=>c.id==='second');
 state.family={version:1,activeId:hasSecond&&saved.activeId==='second'?'second':'first',cats:[{id:'first',data:first?.data||familyCapture()}],extra:{bed:'none',tower:'none',...saved?.extra}};
 if(hasSecond)state.family.cats.push({id:'second',data:second.data});
 for(const c of state.family.cats){const d=c.data;d.name=typeof d.name==='string'&&d.name.trim()?d.name.slice(0,8):c.id==='first'?'모찌':'두부';migrateGrowth(d);for(const k of ['full','joy','clean','energy'])d[k]=clamp(Number.isFinite(d[k])?d[k]:80);d.sleeping=d.sleeping===true;if(!Number.isFinite(d.updated))d.updated=Date.now();if(!Number.isFinite(d.created))d.created=Date.now();if(!Number.isFinite(d.startedAt))d.startedAt=d.created;d.look={...Object.fromEntries(FAMILY_LOOK.map(k=>[k,DEFAULT_DECOR[k]])),...d.look};for(const k of FAMILY_LOOK)if(!decorItem(d.look[k]))d.look[k]=DEFAULT_DECOR[k];}
 const extra=state.family.extra,resolve=(slot,value,fallback)=>{const item=decorItem(value)||DECOR_ITEMS.find(i=>i.slot===slot&&i.kind===value);return item&&item.kind!=='none'&&(item.price===0||state.owned.includes(item.id))?item.id:fallback;};
 state.family.extra={version:2,bed:resolve('bed',extra.bed,'bed-house'),tower:resolve('furniture',extra.tower,'tree')};
 for(const r of state.family.cats){const d=familyCat(r.id);if(!d.roomMotion&&['bed','furniture','bed2','tower2','cushion','window','shelf','wallShelf','hearth','yarn','toy'].includes(d.roomLocation?.kind)){const target=furnitureTarget(d.roomLocation.kind);if(target)d.roomMotion={...target,kind:d.roomLocation.kind,ownerId:r.id,token:'saved:'+r.id,arrived:true,arrivesAt:Date.now(),automatic:true};}if(!Number.isFinite(d.roomNextActivity))d.roomNextActivity=Date.now()+4500;}
 stashFamilyCat();
}
function familyWardrobe(cat){return cat===state?state.decor:{...state.decor,...cat.look};}
function familyItemFor(cat){return id=>{const item=decorItem(id);return item?.slot==='fur'&&id===PHOTO_FUR_ID&&cat.customFur?.palette?{...item,color:cat.customFur.palette.face,furPalette:cat.customFur.palette}:item;};}
function progressFamilyCats(now=Date.now()){
 if(familyCount()<2)return;
 for(const record of state.family.cats){if(record.id===activeCatId())continue;const d=record.data,minutes=Math.max(0,Math.min(120,(now-d.updated)/60000));d.full=clamp(d.full-minutes*.45);d.joy=clamp(d.joy-minutes*.25);d.clean=clamp(d.clean-minutes*.25);d.energy=clamp(d.energy+minutes*(d.sleeping?8:-.2));d.updated=now;
  if(d.meal)applyMealProgress(record.id);
  const l=d.litter;if(l&&Array.isArray(l.waste)){if(!d.litterVisit&&document.hidden&&now>=l.nextVisit){const missed=Math.min(3,1+Math.floor((now-l.nextVisit)/LITTER_INTERVAL));for(let i=0;i<missed&&l.waste.length<MAX_LITTER_WASTE;i++){const spot=WASTE_SPOTS.findIndex((_,i)=>!l.waste.some(w=>w.spot===i)),id=++l.serial;l.waste.push({id,spot,digSteps:3+(id%2===0?1:0),dug:0});const before=d.clean;d.clean=clamp(d.clean-10);l.cleanDebt+=before-d.clean;}l.nextVisit=now+LITTER_INTERVAL;}d.clean=Math.min(d.clean,Math.max(0,100-l.waste.length*8));}
 }
}
function familySelectionBlocked(allowStudio=false){return (typeof serving!=='undefined'&&!!serving)||(typeof catCarry!=='undefined'&&!!catCarry)||careMode||churuActive||dentalActive||nailsActive||bathActive||bathInProgress()||['modal','decorStudio','litterZoom','photoFur'].some(id=>!(allowStudio&&id==='decorStudio')&&$('#'+id)?.open);}
function selectFamilyCat(id,{allowStudio=false}={}){
 if(id===activeCatId())return true;if(!familyRecord(id))return false;if(familySelectionBlocked(allowStudio)){toast('지금 돌보기를 마친 뒤 이름을 눌러주세요.');return false;}
 progress();state.roomMotion=roomMovement;state.roomIdle=catIdle;state.roomNextActivity=nextRoomActivity;stashFamilyCat();familySwitchBusy=true;
 const d=familyRecord(id).data;for(const key of FAMILY_PERSONAL){if(d[key]===undefined)delete state[key];else state[key]=familyClone(d[key]);}state.decor={...state.decor,...d.look};state.family.activeId=id;familySwitchBusy=false;
 roomMovement=state.roomMotion||null;catIdle=state.roomIdle||null;nextRoomActivity=Number.isFinite(state.roomNextActivity)?state.roomNextActivity:Date.now()+5000;clearTimeout(roomMoveTimer);roomMoveTimer=null;
 initGrowthState();initPhotoFurState();initDecorState();initLitterState(false);initMealState();initNailState();initBathState();initChatState();statDisplay=null;moodSpeechKey='';speechUntil=0;careStrokeCount=0;syncRoomMotionClasses();
 if(allowStudio&&$('#decorStudio').open){if(decorStudioMode==='cat'){previewDecor=null;selectedDecorId=state.decor[decorCategory];}else if(previewDecor)for(const k of FAMILY_LOOK)previewDecor[k]=state.decor[k];}commit();if(allowStudio&&$('#decorStudio').open)renderDecorCatalog();renderChat();document.dispatchEvent(new Event('family-selected'));syncMoodSpeech(true);return true;
}
function familyCanAdopt(){return familyCount()===1&&growthProgress(familyCat('first')).level>=SECOND_CAT_LEVEL;}
function openAdoption(){
 if(!familyCanAdopt())return;if(familySelectionBlocked()){toast('돌보기를 마친 뒤 둘째를 맞이해 주세요.');return;}
 const furs=DECOR_ITEMS.filter(i=>i.slot==='fur'&&!i.hidden&&i.price===0);openModal('우리 집 둘째를 맞이해요',`<form id="adoptForm"><p class="modal-copy">첫째가 20레벨에 도달했어요! 둘째는 1레벨 아기 고양이로 시작하고, 방이 넓어지고 기본 침대·캣타워와 전용 밥그릇·화장실이 하나씩 더 생겨요.</p><label for="adoptName">둘째 이름</label><input class="name-input" id="adoptName" maxlength="8" value="두부" required autocomplete="off"><label for="adoptFur">처음 만날 털색</label><select id="adoptFur" class="family-select"></select><p class="modal-copy">입양 비용은 없어요. 이름·털색·옷은 나중에도 바꿀 수 있어요.</p><button class="primary family-wide" type="submit">둘째 입양하기 ♡</button></form>`);
 const select=$('#adoptFur');for(const fur of furs){const o=document.createElement('option');o.value=fur.id;o.textContent=fur.name;select.append(o);}select.value=furs.find(i=>i.id==='fur-silver')?.id||furs[0]?.id;
 $('#adoptForm').addEventListener('submit',e=>{e.preventDefault();const name=$('#adoptName').value.trim();if(name)adoptSecondCat(name,select.value);});$('#adoptName').focus();
}
function adoptSecondCat(name,fur){
 if(!familyCanAdopt())return false;stopRoomMovement(false);stashFamilyCat();const now=Date.now(),look={...Object.fromEntries(FAMILY_LOOK.map(k=>[k,DEFAULT_DECOR[k]])),fur:decorItem(fur)?.slot==='fur'?fur:DEFAULT_DECOR.fur};
 state.family.cats.push({id:'second',data:{name:String(name||'두부').trim().slice(0,8)||'두부',xp:0,xpCurve:XP_CURVE_VERSION,full:82,joy:85,clean:92,energy:85,sleeping:false,created:now,startedAt:now,updated:now,foodChoice:'kibble',litter:{waste:[],serial:0,nextVisit:now+LITTER_INTERVAL,cleanDebt:0},bath:null,chat:[],chatMemory:{},look,roomLocation:{position:[1,0,.9],yaw:-.3,kind:'home'}}});
 nextFamilyPair=now+6000;modal.close();commit();sound('coin');hearts();say('새 가족이 왔다냥! 이제 같이 놀자 ♡');return true;
}
function familyRestKeys(){const keys=['bed'];if(!state.family)return keys;if(!['scratcher','catwheel'].includes(decorItem(state.decor.furniture)?.kind))keys.push('furniture');if(familyCount()>1&&decorItem(state.family?.extra.bed)?.kind!=='none')keys.push('bed2');if(familyCount()>1&&!['none','scratcher','catwheel'].includes(decorItem(state.family?.extra.tower)?.kind))keys.push('tower2');if(decorItem(state.decor.cushion)?.kind!=='none')keys.push('cushion');return keys;}
function arrangeFamilyRest(kind='bed',sleeping=false,roll=Math.random(),spotRoll=Math.random()){
 if(!familyRestKeys().includes(kind))kind='bed';if(!sleeping){state.familyRest={key:kind,shared:false,side:0,facingYaw:frontLoafYaw()};return;}
 const places=familyRestKeys().filter(key=>['bed','bed2','cushion'].includes(key)&&familySeatFitsTwo(key)),sharedKey=places[Math.min(places.length-1,Math.floor(spotRoll*places.length))],together=roll<.5&&!!sharedKey;
 for(const [i,r]of state.family.cats.entries()){const d=familyCat(r.id),key=together?sharedKey:i===0?'bed':'bed2';d.familyRest={key,shared:together,side:together?(i===0?-1:1):0,facingYaw:frontLoafYaw(),position:d.roomLocation?.position?.slice()};d.sleepSpot=key;}
}
function familySeatFitsTwo(kind){return typeof window==='undefined'||window.nyang3d?.seatFitsTwo?.(kind)!==false;}
function joinFamilyFurniture(kind,id=activeCatId(),together=false){
 if((kind==='furniture'&&decorItem(state.decor.furniture)?.kind==='catwheel')||(kind==='tower2'&&decorItem(state.family?.extra.tower)?.kind==='catwheel'))return false;
 const other=state.family?.cats.find(r=>r.id!==id),o=other&&familyCat(other.id);if(!o||o.meal||o.drinking||o.litterVisit||o.bath?.active||familyPopupHeld(other.id))return false;const used=o.familyRest?.key||o.roomMotion?.kind||(o.sleeping?o.sleepSpot:null);if(!together&&used!==kind)return false;
 const resting=['bed','bed2','furniture','tower2','cushion','shelf','wallShelf','window'].includes(kind)&&!(kind==='furniture'&&decorItem(state.decor.furniture)?.kind==='scratcher')&&!(kind==='tower2'&&decorItem(state.family.extra.tower)?.kind==='scratcher');
 if(resting&&!familySeatFitsTwo(kind)){if(used===kind&&!o.sleeping&&typeof sendCatToRug==='function')sendCatToRug(other.id);return false;}// v133: a seat too small for both: the one there makes room
 if(!resting&&!['toy','yarn','furniture','tower2'].includes(kind))return false;if(kind==='toy'&&decorItem(state.decor.toy)?.kind==='none')return false;
 // A seat with a house below (gingerbread tower): the newcomer takes the free half; together, the smaller cat goes inside.
 const lower=(familyCat('first')?.xp||0)<(familyCat('second')?.xp||0)?'first':'second';
 if(id===activeCatId())stopRoomMovement(false);else{const visitor=familyCat(id);visitor.roomMotion=null;visitor.roomIdle=null;visitor.familyRest=null;}for(const [i,r]of state.family.cats.entries()){const d=familyCat(r.id);d.roomIdle=null;d.roomNextActivity=Date.now()+roomStayDuration(kind);if(resting){d.roomMotion=null;d.familyRest={key:kind,shared:true,side:i===0?-1:1,facingYaw:0,nest:used===kind?(o.familyRest?.nest===true)!==(r.id===id):r.id===lower};}else{const target=furnitureTarget(kind);d.familyRest=null;d.roomMotion={...target,kind,shared:true,side:i===0?-1:1,ownerId:r.id,token:'shared:'+Date.now(),arrived:true,automatic:true,facingYaw:0};}}
 roomMovement=state.roomMotion;catIdle=null;nextRoomActivity=state.roomNextActivity;syncRoomMotionClasses();questEvent('furniture');save();return true;
}
function familySleepChanged(roll=Math.random()){
 if(!state.sleeping){const key=state.familyRest?.key||state.sleepSpot||'bed';state.familyRest={...state.familyRest,key,facingYaw:state.familyRest?.facingYaw??0};state.roomNextActivity=Date.now()+24000;nextRoomActivity=state.roomNextActivity;return;}
 const desired=familyRestKeys().includes(state.sleepSpot)?state.sleepSpot:'bed',other=otherFamilyCat()?.data,occupied=other?.sleeping?other.familyRest?.key||other.sleepSpot:other?.familyRest?.key||other?.roomMotion?.kind;
 if(other?.sleeping&&roll<.5&&familyRestKeys().includes(occupied)&&familySeatFitsTwo(occupied)){
  const side=activeCatId()==='first'?-1:1,point=other.roomLocation?.logicalPosition,anchor=point?.[1]>.10&&other.roomLocation?.kind===occupied?point.slice():null,shared={key:occupied,shared:true,facingYaw:0,...(anchor?{anchorPosition:anchor,anchorSide:-side}:{})};
  const inside=other.familyRest?.nest===true;other.familyRest={...shared,side:-side,nest:inside};state.sleepSpot=occupied;state.familyRest={...shared,side,nest:!inside};return;
 }
 const key=desired!==occupied?desired:familyRestKeys().find(k=>k!==occupied)||'floor';
 state.sleepSpot=key;state.familyRest={key,shared:false,side:0,facingYaw:frontLoafYaw(),position:state.roomLocation?.position?.slice()};
}
function sleepBothCats(roll=Math.random(),spotRoll=Math.random()){
 if(typeof interruptCalmRoutine==='function'&&!familySelectionBlocked())for(const {id}of drinkingCats())interruptCalmRoutine(id);
 if(drinkingCats().some(({data})=>data.litterVisit||data.meal||data.drinking)){toast('지금 하던 일을 마치면 함께 재워주세요.');return;}
 if(familyCount()<2||familySelectionBlocked())return;progress();stopRoomMovement(false);stopFamilyPair();stopRoomAntic();stopWandPlay();
 for(const {data}of drinkingCats()){data.sleeping=true;data.roomMotion=null;data.roomIdle=null;data.afterMealGroom=null;}
 arrangeFamilyRest('bed',true,roll,spotRoll);commit();say(state.familyRest.shared?'같은 잠자리에 꼬옥 붙어서 코~ 자자냥…':'오늘은 각자 폭신한 잠자리에서 자자냥…');
}
function wakeBothCats(){
 if(familyCount()<2||familySelectionBlocked())return false;stopFamilyPair();for(const {data}of drinkingCats()){data.sleeping=false;data.roomMotion=null;data.roomIdle=null;data.afterMealGroom=null;if(data.familyRest)data.familyRest={...data.familyRest};data.roomNextActivity=Date.now()+24000;}
 roomMovement=null;catIdle=null;nextRoomActivity=state.roomNextActivity;commit();say('둘 다 잘 잤다냥! 잠깐 쉬었다 같이 놀자 ♡');sound('wake');return true;
}
function toggleBothCatsSleep(){if(state.family.cats.every(c=>familyCat(c.id).sleeping))wakeBothCats();else sleepBothCats();}
function setFamilyFurniture(slot,value){
 if(familyCount()<2||!['bed','tower'].includes(slot))return false;const category=slot==='bed'?'bed':'furniture',item=decorItem(value)||DECOR_ITEMS.find(i=>i.slot===category&&i.kind===value);if(!item||item.slot!==category||!ownsDecor(item))return false;state.family.extra[slot]=item.id;commit();sound('place');return true;
}
// v116: a cat the player has a popup open for, or just closed one for, stays where it was
function familyPopupHeld(id){return !!(typeof popupStayActive==='function'&&popupStayActive(id)||id===activeCatId()&&typeof playerPopupOpen==='function'&&playerPopupOpen());}
function familyCanJoinShared(id=otherFamilyCat()?.id){const d=familyCat(id);return familyCount()===2&&!!d&&!familyPopupHeld(id)&&!d.sleeping&&!d.meal&&!d.drinking&&!d.litterVisit&&!d.afterMealGroom&&!d.bath?.active&&!(id===activeCatId()&&(careMode||churuActive||dentalActive||nailsActive||bathActive))&&d.energy>1&&d.roomMotion?.kind!=='toilet-refusal';}
function familyPairReady(){return familyCount()===2&&!(typeof dogVisitHoldsAny==='function'&&dogVisitHoldsAny())&&!roomInteractionBlocked()&&!state.family.cats.some(c=>familyPopupHeld(c.id))&&!otherFamilyCat()?.data.sleeping&&!otherFamilyCat()?.data.bath?.active&&!otherFamilyCat()?.data.meal&&!otherFamilyCat()?.data.drinking&&!otherFamilyCat()?.data.litterVisit&&!otherFamilyCat()?.data.afterMealGroom&&otherFamilyCat()?.data.roomMotion?.kind!=='toilet-refusal'&&!catAntic&&!catIdle&&!wandPlay&&!familyPair&&!$('#room').classList.contains('is-walking');}
function startFamilyPair(kind='groom',key=null){
 if(!familyPairReady())return false;const anchored=kind==='nuzzle'&&state.familyRest?.shared&&otherFamilyCat()?.data.familyRest?.key===state.familyRest.key&&!window.nyang3d?.seatHasNest?.(state.familyRest.key);
 const play=['toyplay','ballpass','ambush','sideLie','rollTogether'].includes(kind)?roomSceneApi?.prepareFamilyPlay?.(kind):null;if(['toyplay','ballpass','ambush','sideLie','rollTogether'].includes(kind)&&!play)return false;if(!anchored)stopRoomMovement(false);const other=otherFamilyCat(),start=state.roomLocation?.logicalPosition||state.roomLocation?.position||[-.7,0,.9],otherStart=other.data.roomLocation?.logicalPosition||other.data.roomLocation?.position||[.7,0,.9];
 if(kind==='chase'){const choices=roomAnticChoices(),dashes=choices.filter(c=>c.kind==='dash'),style=takeRoomChoice('both','chase-style',dashes.length?['dash','zoomies']:['zoomies']),choice=key?choices.find(c=>c.key===key):style==='dash'?dashes[Math.floor(Math.random()*dashes.length)]:null;if(!startRoomAntic(choice?.kind||'zoomies',choice?.key||'room'))return false;if(catAntic.kind==='push')return true;catAntic.paired=true;}
 if(!anchored){other.data.roomMotion=null;other.data.roomIdle=null;}
 familyPair={kind,anchored:!!anchored,leadId:activeCatId(),otherId:other.id,...play,elapsed:0,duration:play?.duration?play.duration+4:(kind==='chase'?catAntic.duration:kind==='groom'?18:14),start:[...start],otherStart:[...otherStart]};if(!anchored){state.familyRest=null;other.data.familyRest=null;}nextFamilyPair=Date.now()+18000+Math.random()*8000;$('#moodText').textContent=kind==='chase'?'둘이서 집 안을 우다다 달리고 있어요':kind==='groom'?'서로의 머리와 볼을 다정하게 그루밍해요':kind==='fight'?'잠깐 티격태격! 앞발을 들고 장난을 쳐요':kind==='nuzzle'?'꼭 붙어서 서로에게 볼을 부비고 있어요':kind==='toyplay'?'같은 장난감을 번갈아 앞발로 톡톡 만져요':kind==='ballpass'?'서로에게 공을 데굴데굴 굴려 주고 있어요':kind==='rollTogether'?'둘이 나란히 배를 보이며 함께 뒹굴뒹굴해요':kind==='sideLie'?'둘이 나란히 옆으로 누워 편안하게 쉬어요':kind==='ambush'?'한 고양이가 물건 뒤에 살금살금 숨어 다른 고양이를 기다려요':'번갈아 앞발로 냥냥펀치!';return true;
}
function stopFamilyPair(){if(!familyPair)return;familyPair=null;const now=Date.now();nextFamilyPair=now+10000+Math.random()*6000;for(const {id,data}of drinkingCats()){data.roomNextActivity=now;if(id===activeCatId())nextRoomActivity=data.roomNextActivity;}}
function shouldWaitFamilyPair(){return familyCount()===2&&Date.now()>=nextFamilyPair&&!familyPair&&!catAntic&&!wandPlay&&drinkingCats().every(({id})=>familyCanJoinShared(id));}
function waitForFamilyPair(id){const d=familyCat(id);if(d&&!d.roomMotion&&!d.familyRest){const point=(d.roomLocation?.logicalPosition||d.roomLocation?.position||[id==='first'?-.6:.7,0,.9]).slice();point[1]=0;d.familyRest={key:'floor',position:point,facingYaw:d.roomLocation?.yaw||0};}}
const ROOM_PAIR_KINDS=Object.freeze(['nuzzle','groom','toyplay','ballpass','sideLie','rollTogether','ambush','paw','fight','chase']);
function tickFamilyPair(){if(Date.now()>=nextFamilyPair&&typeof dogVisitTakesTurn==='function'&&dogVisitTakesTurn())return false;if(!familyPairReady()||Date.now()<nextFamilyPair||drinkingCats().some(({id,data})=>(data.roomMotion||data.familyRest)&&Date.now()<data.roomNextActivity||data.roomMotion&&!data.roomMotion.arrived||id!==activeCatId()&&data.roomIdle&&data.roomIdle.elapsed<Math.min(10,data.roomIdle.duration*.8)))return false;// Chase and ambush get extra chances: on 12.5% of pair turns one of them is tried first,
 // so each lands at about 15% of pair behaviors (0.125*0.5 + 0.875*0.1); the other 8 are about 8.75% each.
 const kinds=ROOM_PAIR_KINDS.slice();if(Math.random()<.125){const playful=['chase','ambush'];while(playful.length){const kind=takeRoomChoice('both','pair-playful',playful);if(startFamilyPair(kind))return true;playful.splice(playful.indexOf(kind),1);}}for(let attempt=0;attempt<kinds.length;attempt++){const kind=takeRoomChoice('both','pair',kinds);if(startFamilyPair(kind))return true;kinds.splice(kinds.indexOf(kind),1);attempt--;}return false;}
function advanceFamilyPair(dt){if(!familyPair)return;if(roomInteractionBlocked(true)||otherFamilyCat()?.data.sleeping){stopFamilyPair();return;}const lag=Math.max(...state.family.cats.map(c=>roomSceneApi?.motionLag?.(c.id)||0));familyPair.elapsed+=Math.min(.1,Math.max(0,dt))*(familyPair.kind==='chase'?.88:1)*((lag>.22||familyPair.approachWaiting)&&!(typeof roomRestoreUntil==='number'&&roomPlayClock<roomRestoreUntil)?0:1);if(familyPair.elapsed>=familyPair.duration){stopFamilyPair();if(typeof continueRoomActions==='function')continueRoomActions();}}
function renderFamily(){
 const tabs=$('#familyTabs');if(!tabs)return;$('#catStatusPanel').setAttribute('aria-label',state.name+' 상태');tabs.hidden=familyCount()<2;tabs.replaceChildren();for(const record of state.family?.cats||[]){const d=familyCat(record.id),b=document.createElement('button');b.type='button';b.textContent=d.name;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(record.id===activeCatId()));b.setAttribute('aria-controls','catStatusPanel');b.addEventListener('click',()=>selectFamilyCat(record.id));tabs.append(b);}
 for(const [id,text]of [['#careTargetTitle',state.name+'와 시간 보내기'],['#bathEscapeNote','도망친 '+state.name+'부터 잡아요'],['#bathReturnHelp','도망가면 방에서 '+state.name+'를 눌러, 하던 목욕을 그대로 이어가요.']]){const node=$(id);if(node)node.textContent=text;}
 $('#statusTitle').textContent=`지금 ${state.name}는`;$('#familyActionTarget').hidden=familyCount()<2;$('#familyActionTarget').textContent=`${state.name}와 시간 보내기 · 위의 이름을 눌러 바꿀 수 있어요`;
 const bothAsleep=familyCount()===2&&state.family.cats.every(c=>familyCat(c.id).sleeping);$('#sleepBoth').textContent=bothAsleep?'둘 다 깨우기 ☀':'둘 다 재우기 ☾';$('#sleepBoth').setAttribute('aria-pressed',String(bothAsleep));const adopted=familyCount()===2,gate=familyCanAdopt(),info=growthProgress(familyCat('first'));$('#adoptPanel').hidden=adopted;$('#adoptBtn').disabled=!gate;$('#adoptCondition').textContent=gate?`첫째가 ${SECOND_CAT_LEVEL}레벨에 도달했어요! 새 가족을 맞이할 수 있어요.`:`첫째가 ${SECOND_CAT_LEVEL}레벨이 되면 입양할 수 있어요. (현재 Lv. ${info.level})`;$('#familyFacilities').hidden=!adopted;
 if(adopted)$('#familyLitterNote').textContent='기본 침대·캣타워와 밥그릇·화장실을 하나씩 더 준비했어요. 가구는 방 꾸미기에서 직접 지정해 바꿔요.';
}
document.addEventListener('DOMContentLoaded',()=>{$('#adoptBtn').addEventListener('click',openAdoption);$('#sleepBoth').addEventListener('click',toggleBothCatsSleep);$('#familyTabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;const list=state.family.cats,i=list.findIndex(c=>c.id===activeCatId()),next=e.key==='Home'?0:e.key==='End'?list.length-1:(i+(e.key==='ArrowRight'?1:list.length-1))%list.length;e.preventDefault();if(selectFamilyCat(list[next].id))$('#familyTabs button[aria-selected=true]').focus();});});
