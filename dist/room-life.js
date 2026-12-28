'use strict';
const LITTER_INTERVAL=8*60000,MAX_LITTER_WASTE=6;
const WASTE_SPOTS=[[21,27],[49,24],[77,31],[27,64],[54,61],[79,69]];
const SHOVEL_SVG='<svg viewBox="0 0 110 150" xmlns="http://www.w3.org/2000/svg"><g transform="rotate(-22 55 85)"><path d="M49 64V25q-20-4-20-19h52q0 15-20 19v39" fill="#d3aa83" stroke="#ac825e" stroke-width="3"/><path d="M39 8h32" stroke="#f4dcc2" stroke-width="5"/><path d="m25 66-7 60q35 26 71 0l-7-60Z" fill="#a4ba9d" stroke="#778e70" stroke-width="3"/><path d="M33 81v36m14-36v43m14-43v43m14-43v36" stroke="#e5eedb" stroke-width="5" stroke-linecap="round"/><path d="M23 128q33 17 62 0" stroke="#718967" stroke-width="3" fill="none"/></g></svg>';
let roomMovement=null,roomMoveTimer=null,nextRoomActivity=0,roomActivityIndex=0,rollAfterMove=false;
let carriedWasteId=null,litterPointer=null,litterReturnFocus=null,litterDigPulseAt=-10000;
function poopArt(color='#95734f'){return `<svg viewBox="0 0 64 56" width="64" height="56" aria-hidden="true"><ellipse cx="32" cy="49" rx="26" ry="5" fill="#84734f22"/><path d="M12 46q-9-8 3-15-5-10 9-16 0-7 11-11-4 12 8 16 10 4 6 12 13 7 3 14Z" fill="${color}" stroke="#735737" stroke-width="2"/><path d="M18 33q15 5 29 0M23 21q8 4 17 0" fill="none" stroke="#b59870" stroke-width="3" stroke-linecap="round"/></svg>`;}
function litterDigGoal(w){return w.digSteps===3||w.digSteps===4?w.digSteps:3+(Math.abs(w.id)%2===0?1:0);}
function litterDug(w){return Math.max(0,Math.min(litterDigGoal(w),Number.isInteger(w.dug)?w.dug:0));}
function litterExposed(w){return litterDug(w)>=litterDigGoal(w);}
function buriedWasteArt(w){const progress=litterDug(w)/litterDigGoal(w);return `<span class="buried-poop">${poopArt()}</span>${progress<1?`<svg class="litter-sand-mound" viewBox="0 0 80 64" aria-hidden="true" style="transform:scaleY(${1-progress})"><path d="M4 55Q10 10 40 7q30 3 36 48Z" fill="#d1c5a9"/><path d="M4 55q35-20 72 0" fill="#c0b293"/><path d="m19 33 5-4m15-10 5 2m12 11 5 3m-29 7 5-2" stroke="#e7ddc5" stroke-width="3" stroke-linecap="round"/></svg>`:''}`;}
function digLitterWaste(id){
 const w=state.litter.waste.find(w=>w.id===id);if(!w||carriedWasteId!==null||litterExposed(w))return false;
 w.digSteps=litterDigGoal(w);w.dug=litterDug(w)+1;litterDigPulseAt=performance.now();sound('scoop');renderLitterZoom();renderToiletRoom();save();
 $('#litterFeedback').textContent=litterExposed(w)?'똥이 완전히 드러났어요! 이제 똥을 눌러 삽에 담아주세요.':`사각사각, 모래를 걷었어요! ${w.digSteps-w.dug}번 더 누르면 똥이 드러나요.`;return true;
}
function touchLitterWaste(id){const w=state.litter.waste.find(w=>w.id===id);if(!w)return false;return litterExposed(w)?pickWaste(id):digLitterWaste(id);}
function initLitterState(catchUp=true){
 const now=Date.now();if(!state.litter||typeof state.litter!=='object'){state.litter={waste:[],serial:0,nextVisit:now+LITTER_INTERVAL,cleanDebt:0};addLitterWaste();}
 const l=state.litter;if(!Array.isArray(l.waste))l.waste=[];l.waste=l.waste.filter((w,i,a)=>w&&Number.isInteger(w.id)&&Number.isInteger(w.spot)&&WASTE_SPOTS[w.spot]&&a.findIndex(v=>v.id===w.id||v.spot===w.spot)===i).slice(0,MAX_LITTER_WASTE);for(const w of l.waste){w.digSteps=litterDigGoal(w);w.dug=litterDug(w);}l.serial=Math.max(Number.isFinite(l.serial)?l.serial:0,...l.waste.map(w=>w.id));l.cleanDebt=Math.max(0,Number.isFinite(l.cleanDebt)?l.cleanDebt:0);if(!Number.isFinite(l.nextVisit))l.nextVisit=now+LITTER_INTERVAL;
 // Catch up gently after an absence; each new item is added once and persisted.
 if(catchUp&&!state.litterVisit&&now>l.nextVisit){const missed=Math.min(3,1+Math.floor((now-l.nextVisit)/LITTER_INTERVAL));for(let i=0;i<missed;i++)addLitterWaste();l.nextVisit=now+LITTER_INTERVAL;}enforceLitterCleanliness();
}
function addLitterWaste(data=state){const l=data.litter;if(!l||l.waste.length>=MAX_LITTER_WASTE)return false;const spot=[4,3,5,1,0,2].find(i=>!l.waste.some(w=>w.spot===i));const id=++l.serial;l.waste.push({id,spot,digSteps:3+(id%2===0?1:0),dug:0});const previous=data.clean;data.clean=clamp(data.clean-10);l.cleanDebt+=previous-data.clean;return true;}
const LITTER_SQUAT_MS=2400,LITTER_COVER_MS=3400;
function startLitterVisit(id=activeCatId(),automatic=false){
 const data=familyCat(id);if(!data||data.sleeping||data.afterMealGroom||data.meal||data.drinking||data.litterVisit||data.bath?.active||!data.litter)return false;
 if(automatic&&(Date.now()<data.litter.nextVisit||data.litter.waste.length>=MAX_LITTER_WASTE))return false;
 if(data===state){if(roomLifeBusy())return false;stopRoomMovement(false);}else if(familyPair||wandPlay||catAntic||careMode||document.querySelector('dialog[open]'))return false;
 if(Date.now()<data.litter.nextVisit||data.litter.waste.length>=MAX_LITTER_WASTE){if(automatic)return false;data.familyRest=null;data.roomMotion={kind:'toilet-refusal',ownerId:id,token:'refuse:'+id+':'+Date.now(),elapsed:0,arrived:false,arrivesAt:Date.now()+1600,name:'지금은 화장실에 가고 싶지 않아요. 폴짝 나와요',pose:'playing'};if(data===state){roomMovement=data.roomMotion;syncRoomMotionClasses();$('#moodText').textContent=data.name+'가 지금은 화장실에 가고 싶지 않아 폴짝 나와요';}save();return true;}
 data.familyRest=null;data.litterVisit={phase:'approach',started:Date.now()};data.litter.nextVisit=Date.now()+LITTER_INTERVAL;
 if(data===state){$('#moodText').textContent=data.name+'가 화장실로 가고 있어요';if(!automatic)say('화장실 다녀오겠다냥.');}save();return true;
}
function markLitterArrival(id=activeCatId()){
 const data=familyCat(id),visit=data?.litterVisit;if(visit?.phase!=='approach')return;
 visit.phase='squat';visit.started=Date.now();save();
}
function finishLitterRefusal(id){const data=familyCat(id);if(data?.roomMotion?.kind!=='toilet-refusal'||!data.roomMotion.done)return;data.roomMotion=null;data.roomNextActivity=Date.now();if(id===activeCatId()){roomMovement=null;nextRoomActivity=data.roomNextActivity;syncRoomMotionClasses();}save();}
function litterCoverProgress(id){const v=familyCat(id)?.litterVisit;return v?.phase==='cover'?Math.max(0,Math.min(1,(Date.now()-v.started)/LITTER_COVER_MS)):null;}
function litterWastePoint(id){const data=familyCat(id),visit=data?.litterVisit,w=data?.litter?.waste.find(w=>w.id===visit?.wasteId),point=familyToiletPoint(id),scale=familyToiletScale(id);if(!w)return [point[0],point[1]+.30*scale,point[2]+.12*scale];const [x,z]=WASTE_SPOTS[w.spot];return [point[0]+(x-50)/90*scale,point[1]+.30*scale,point[2]+(z-50)/90*scale];}
function updateLitterVisits(now=Date.now()){
 let changed=false;
 for(const {id,data}of drinkingCats()){
  const v=data.litterVisit;if(!v)continue;
  if(!['approach','squat','cover','exit'].includes(v.phase)||!Number.isFinite(v.started)){data.litterVisit=null;changed=true;continue;}
  if(v.phase==='approach'){if(now-v.started>20000){v.started=now;}continue;}if(v.phase==='exit'){if(v.done){data.litterVisit=null;data.roomMotion=null;data.roomIdle=null;data.roomNextActivity=now;if(data===state){roomMovement=null;catIdle=null;nextRoomActivity=now;syncRoomMotionClasses();}changed=true;}continue;}
  if(v.phase==='squat'&&now-v.started>=LITTER_SQUAT_MS){
   if(!addLitterWaste(data)){v.phase='exit';v.started=now;v.elapsed=0;changed=true;continue;}
   v.wasteId=data.litter.serial;v.phase='cover';v.started=now;changed=true;
   if(data===state){say('사각사각… 모래로 잘 덮어야지.');sound('scoop');}
  }else if(v.phase==='cover'&&now-v.started>=LITTER_COVER_MS){
   v.phase='exit';v.started=now;v.elapsed=0;changed=true;if(data===state){say('모래까지 덮었다냥! 이제 밖으로 나갈게 ♡');}
  }
 }
 if(changed){commit();if($('#litterZoom')?.open&&typeof renderLitterZoom==='function')renderLitterZoom();}
 // An awake companion can use its own tray without switching status tabs.
 if(!document.hidden&&!document.querySelector('dialog[open]'))for(const {id,data}of drinkingCats())if(data!==state&&data.litter&&now>=data.litter.nextVisit)startLitterVisit(id,true);
}
function enforceLitterCleanliness(){if(state.litter?.waste)state.clean=Math.min(state.clean,Math.max(0,100-state.litter.waste.length*8));}
function queueLitterVisit(){if(state.litter)state.litter.nextVisit=Math.min(state.litter.nextVisit,Date.now()+35000);}
function roomLifeBusy(){return (typeof dogVisitHoldsCat==='function'&&dogVisitHoldsCat(activeCatId()))||(typeof serving!=='undefined'&&!!serving)||(typeof catCarry!=='undefined'&&!!catCarry)||state.afterMealGroom||state.litterVisit||state.drinking||state.roomMotion?.kind==='toilet-refusal'||(typeof familyPair!=='undefined'&&!!familyPair)||(typeof bathActive!=='undefined'&&bathActive)||(typeof bathInProgress==='function'&&bathInProgress())||(typeof catIdle!=='undefined'&&!!catIdle)||(typeof catAntic!=='undefined'&&!!catAntic&&(catAntic.ownerId||activeCatId())===activeCatId())||(typeof wandPlay!=='undefined'&&!!wandPlay&&(wandPlay.ownerId||activeCatId())===activeCatId())||(typeof dentalActive!=='undefined'&&dentalActive)||(typeof nailsActive!=='undefined'&&nailsActive)||(typeof churuActive!=='undefined'&&churuActive)||state.meal||careMode||$('#catQuickMenu')?.open||$('#decorStudio').open||$('#litterZoom').open||$('#modal').open||document.visibilityState==='hidden';}
function roomPoint(x,y){const svg=$('.room-art'),matrix=svg.getScreenCTM?.();if(matrix)return{x:matrix.a*x+matrix.c*y+matrix.e,y:matrix.b*x+matrix.d*y+matrix.f};const r=$('#room').getBoundingClientRect();return{x:r.left+x/900*r.width,y:r.top+y/545*r.height};}
let roomSpeechAnchor=0;
function positionRoomSpeech(){
 const room=$('#room');if(!room.classList.contains('room-roaming')||$('#speech').hidden)return;
 const speech=$('#speech'),roomWidth=room.clientWidth||room.getBoundingClientRect().width;
 const speechWidth=speech.offsetWidth||speech.getBoundingClientRect().width;
 const half=Math.min(speechWidth,Math.max(0,roomWidth-24))/2;
 const center=Math.max(12+half,Math.min(roomWidth-12-half,roomSpeechAnchor));
 room.style.setProperty('--living-speech-x',`${center}px`);
 room.style.setProperty('--living-speech-tail',`${Math.max(12,Math.min(speechWidth-22,roomSpeechAnchor-center+speechWidth/2-5))}px`);
}
function placeRoomCat(x,y,width){
 const room=$('#room'),r=room.getBoundingClientRect(),p=roomPoint(x,y),pixels=r.width*width/100;
 room.style.setProperty('--living-cat-x',`${p.x-r.left-pixels/2}px`);
 room.style.setProperty('--living-cat-y',`${p.y-r.top-pixels*244/270}px`);
 room.style.setProperty('--living-cat-width',`${pixels}px`);
 roomSpeechAnchor=p.x-r.left;
 room.style.setProperty('--living-speech-y',`${Math.max(12,p.y-r.top-pixels*.96)}px`);
 room.classList.add('room-roaming');positionRoomSpeech();
}
function roomWheelKind(kind){return kind==='furniture'&&decorItem(state.decor.furniture)?.kind==='catwheel'||kind==='tower2'&&decorItem(decorExtraAppearance().tower)?.kind==='catwheel';}
function roomWheelBusy(kind,id=activeCatId()){return drinkingCats().some(r=>r.id!==id&&r.data.roomMotion?.kind===kind);}
function furnitureTarget(kind){const d=state.decor;if(roomWheelKind(kind))return{x:690,y:420,width:22,name:'캣휠 안에서 발을 번갈아 디디며 달려요',pose:'playing'};if(kind==='bed2'||kind==='tower2')return{x:kind==='bed2'?620:450,y:kind==='bed2'?398:290,width:20,name:kind==='bed2'?'추가 침대에서 포근하게 쉬어요':'추가 캣타워에서 식빵을 구워요',pose:'hiding'};
 if(kind==='bowl')return{x:620,y:450,width:22,name:'밥그릇 냄새를 킁킁 맡고 있어요',pose:'lounging'};
 if(kind==='home')return{x:439,y:430,width:24,name:'러그 위에서 느긋하게 집사를 바라보고 있어요',pose:'lounging'};
 if(kind==='furniture'&&decorItem(d.furniture)?.kind==='scratcher')return{x:694,y:420,width:22,name:'스크래쳐를 앞발로 쓱쓱 긁고 있어요',pose:'playing'};
 if(kind==='toy'&&decorItem(d.toy)?.kind!=='none'){const names={tunnel:'터널 입구에 앞발을 넣으며 놀고 있어요',mouse:'생쥐 인형을 앞발로 톡톡 치고 있어요',gingerman:'진저맨 인형을 앞발로 톡톡 굴리며 놀고 있어요',scratcher:'스크래처를 앞발로 쓱쓱 긁고 있어요'};return{x:430,y:450,width:22,name:names[decorItem(d.toy).kind]||'장난감을 앞발로 톡톡 치고 있어요',pose:'playing'};}
 if(kind==='shelf'&&decorItem(d.shelf)?.kind?.startsWith('fireplace'))return{x:190,y:318,width:20,name:'벽난로 선반 위에 사뿐 올라가 쉬고 있어요',pose:'perching'};
 if(kind==='hearth')return decorItem(d.shelf)?.kind?.startsWith('fireplace')?{x:215,y:405,width:20,name:'벽난로 앞에서 불을 쬐며 꾸벅꾸벅 졸아요',pose:'lounging'}:null;
 if(kind==='shelf'&&decorItem(d.shelf)?.kind!=='none')return{x:190,y:318,width:20,name:'책장 위에 사뿐 올라가 쉬고 있어요',pose:'perching'};
 if(kind==='wallShelf')return{x:530,y:230,width:20,name:'벽선반 위에 올라가 쉬고 있어요',pose:'perching'};
 if(kind==='furniture'){const item=decorItem(d.furniture);if(['hammock','roundchair','catperch'].includes(item.kind))return{x:695,y:390,width:22,name:item.name+'에서 앞발을 접고 식빵을 굽고 있어요',pose:'lounging'};if(['beanbag','ottoman','bench'].includes(item.kind))return{x:695,y:390,width:22,name:item.name+'에서 포근하게 쉬고 있어요',pose:'lounging'};if(item.kind==='sofa')return{x:695,y:377,width:22,name:'소파에서 앞발을 접고 식빵을 굽고 있어요',pose:'lounging'};if(item.kind==='tent')return{x:695,y:402,width:19,name:'텐트에 쏙 들어가 쉬고 있어요',pose:'hiding'};if(item.kind==='tower')return{x:725,y:221,width:18,name:'높은 캣타워에서 식빵을 굽고 있어요',pose:'perching'};return{x:694,y:274,width:20,name:'캣타워 위에서 포근하게 식빵을 굽고 있어요',pose:'perching'};}
 if(kind==='cushion'&&d.cushion!=='cushion-none')return{x:255,y:425,width:22,name:'폭신한 쿠션을 꾹꾹 누르고 있어요',pose:'kneading'};
 if(kind==='bed')return{x:153,y:397,width:18,name:decorItem(d.bed).name+'에서 식빵을 굽고 있어요',pose:'hiding'};
 if(kind==='window')return{x:185,y:248,width:18,name:'창가에서 바깥을 구경해요',pose:'perching'};
 if(kind==='yarn')return{x:300,y:455,width:24,name:'실뭉치를 앞발로 굴리며 놀고 있어요',pose:'playing'};
 if(kind==='toilet')return{x:790,y:455,width:18,name:'화장실을 사용하고 있어요',pose:'toileting'};return null;
}
function startRoomRoll(kind='home'){stopRoomIdle();if(roomLifeBusy()||state.sleeping)return false;const ok=useRoomFurniture(kind);if(ok){rollAfterMove=true;roomMovement.roll=true;}return ok;}
function syncRoomMotionClasses(){const room=$('#room'),m=roomMovement;room.classList.remove('is-walking','using-furniture','pose-kneading','pose-hiding','pose-perching','pose-playing','pose-lounging','pose-toileting');if(m){room.classList.add(m.arrived?'using-furniture':'is-walking');if(m.arrived)room.classList.add('pose-'+m.pose);}}
function stopRoomMovement(home=true){
 rememberLeftSeat();rollAfterMove=false;if(typeof stopFamilyPair==='function')stopFamilyPair();stopRoomIdle();
 if(catAntic&&(catAntic.ownerId||activeCatId())===activeCatId())stopRoomAntic();if(wandPlay&&(wandPlay.ownerId||activeCatId())===activeCatId())stopWandPlay();
 clearTimeout(roomMoveTimer);roomMoveTimer=null;roomMovement=null;state.roomMotion=null;if(!state.sleeping)state.familyRest=null;syncRoomMotionClasses();if(home)$('#room').classList.remove('room-roaming');nextRoomActivity=Date.now()+4500;state.roomNextActivity=nextRoomActivity;
}
// Care dialogs stop roaming, but a cat already sitting up on furniture (cushion, bed, tower,
// window, shelves) must stay there: clearing its arrival dropped it to floor height inside the
// furniture. An arrived perch is kept as is; anything else stops as before.
const SEAT_KINDS=['bed','bed2','tower2','cushion','furniture','shelf','wallShelf','window','hearth'];
function heldSeat(m=roomMovement){return !!(m&&m.arrived&&SEAT_KINDS.includes(m.kind));}
// v116: every player popup keeps the cat exactly where it is and for at least SEAT_STAY_MS after it
// closes, wherever that is (furniture, cat wheel, rug, toy). Browser tests found four gaps in v115:
// a cat that had just landed (arrival is only marked by the 200 ms timer) or had just started to
// leave dropped to floor height inside the furniture; a book push on the wall shelf hopped down;
// floor spots had no stay; a stale shared rest teleported a cat back onto furniture.
const SEAT_STAY_MS=10000,LEFT_SEAT_MS=4000,popupStayUntil={},leftSeats={};
function popupStayActive(id=activeCatId()){return (popupStayUntil[id]||0)>Date.now();}
function holdRoomStay(ms=SEAT_STAY_MS){nextRoomActivity=Math.max(nextRoomActivity,Date.now()+ms);state.roomNextActivity=nextRoomActivity;popupStayUntil[activeCatId()]=nextRoomActivity;if(roomMovement)roomMovement.stayUntil=Math.max(roomMovement.stayUntil||0,nextRoomActivity);}
function playerPopupOpen(){return !!(careMode||(typeof churuActive!=='undefined'&&churuActive)||(typeof dentalActive!=='undefined'&&dentalActive)||(typeof nailsActive!=='undefined'&&nailsActive)||(typeof serving!=='undefined'&&serving)||['servingZoom','litterZoom','modal'].some(id=>$('#'+id)?.open));}
function catBodyHeight(){return state.roomLocation?.position?.[1]||0;}
function catUpHigh(){return catBodyHeight()>.25;}
function catView(id=activeCatId()){return window.nyang3d?.catState?.(id)||{};}
// A seat the active cat has just left (a new activity began) while its body is still up there.
function rememberLeftSeat(){const id=activeCatId(),m=roomMovement,rest=state.familyRest;if(heldSeat(m))leftSeats[id]={movement:m,at:Date.now()};else if(rest&&!state.sleeping&&rest.key!=='floor')leftSeats[id]={rest,at:Date.now()};}
function recentLeftSeat(){const id=activeCatId(),left=leftSeats[id];return left&&Date.now()-left.at<=LEFT_SEAT_MS?left:null;}
// A seat it is jumping onto, or has landed on before the arrival timer marked it.
function landingSeat(m=roomMovement){if(!m||m.arrived||!SEAT_KINDS.includes(m.kind))return false;const view=catView(m.ownerId||activeCatId());return !!(view.ascending&&['crouch','jump','land'].includes(view.ascentPhase??'jump')||(view.supported||catUpHigh())&&!view.descending&&!view.walking);}
// Up on the wall shelf mid-push: the push is paused in place (room-play.js) instead of hopping down.
function perchedAntic(){return !!(typeof catAntic!=='undefined'&&catAntic?.kind==='push'&&(catAntic.ownerId||activeCatId())===activeCatId()&&catAntic.elapsed>=1.4&&catAntic.elapsed<5);}
function stopRoomMovementKeepSeat(home=true){
 const awake=!state.sleeping,id=activeCatId(),m=roomMovement,rest=state.familyRest;
 const perch=awake&&perchedAntic()?catAntic:null;
 const kept=!awake||perch?null:m&&m.arrived&&!['toilet','toilet-refusal','bowl','water'].includes(m.kind)?m:landingSeat(m)?m:null;
 const restKept=!awake||perch||kept?null:rest&&rest.key!=='floor'&&(catUpHigh()||catView(id).supported)?rest:null;
 const left=!awake||perch||kept||restKept||!catUpHigh()||catView(id).descending?null:recentLeftSeat();
 const partners=state.family?state.family.cats.filter(c=>c.id!==id).map(c=>({data:familyCat(c.id),next:familyCat(c.id).roomNextActivity})):[];
 if(perch)catAntic=null;stopRoomMovement(home);if(perch){catAntic=perch;perch.heldUntil=Date.now()+SEAT_STAY_MS;}
 if(!awake)return;
 if(kept){kept.arrived=true;if(kept.kind==='home'&&!kept.position){const loc=state.roomLocation,point=(loc?.logicalPosition||loc?.position)?.slice();if(point){point[1]=0;kept.position=point;}}roomMovement=kept;}
 else if(restKept)state.familyRest=restKept;
 else if(left?.movement){left.movement.arrived=true;roomMovement=left.movement;}
 else if(left?.rest)state.familyRest=left.rest;
 // anywhere else (on the floor, mid-walk, mid-play) it stops and stays right where it is
 else if(!roomMovement&&!catView(id).descending){const loc=state.roomLocation,point=(loc?.logicalPosition||loc?.position||[0,0,.9]).slice();point[1]=0;state.familyRest={key:'floor',position:point,facingYaw:loc?.yaw||0,popup:true};}
 if(roomMovement){state.roomMotion=roomMovement;syncRoomMotionClasses();}
 // a partner sharing the seat is not sent off by the popup either
 for(const p of partners){if(Number.isFinite(p.next))p.data.roomNextActivity=p.next;if(p.data.familyRest?.shared&&state.familyRest?.shared)p.data.roomNextActivity=Math.max(p.data.roomNextActivity||0,Date.now()+SEAT_STAY_MS);}
 holdRoomStay();
}
// v133: walk one cat down to the rug (to make room on a small seat, or because the visiting dog called it).
function sendCatToRug(id,tag='rug'){
 const d=familyCat(id),now=Date.now(),x=typeof familyRoomLayout==='function'?familyRoomLayout().x:0,motion={...furnitureTarget('home'),kind:'home',position:[x,0,1],ownerId:id,token:id+':'+tag+':'+now,arrivesAt:now+1600,arrived:false,automatic:true,facingYaw:0};
 if(id===activeCatId()){stopRoomIdle();stopRoomMovement(false);state.familyRest=null;roomMovement=motion;state.roomMotion=motion;syncRoomMotionClasses();}else{d.roomIdle=null;d.familyRest=null;d.roomMotion=motion;}
}
function abandonRoomDestination(id,stay=false){const d=familyCat(id);if(!d)return;d.roomMotion=null;d.roomNextActivity=Date.now()+(stay?8000:0);if(id===activeCatId()){roomMovement=null;nextRoomActivity=d.roomNextActivity;syncRoomMotionClasses();}}
function useRoomFurniture(kind,automatic=false,allowJoin=true){
 if(!automatic&&typeof interruptCalmRoutine==='function'&&!careMode&&!document.querySelector('dialog[open]'))interruptCalmRoutine();
 if(kind==='toilet')return startLitterVisit(activeCatId(),automatic);if(kind==='water')return startDrinking(automatic);if(!automatic)stopRoomIdle();
 if(roomLifeBusy()||state.sleeping){if(!automatic)toast(state.sleeping?'고양이가 자고 있어요. 먼저 깨워주세요.':'지금 하던 일을 마치면 가구를 사용할 수 있어요.');return false;}
 if(roomWheelKind(kind)&&roomWheelBusy(kind)){if(!automatic)toast('다른 고양이가 캣휠을 타고 있어요. 잠시 후 이용해 주세요.');return false;}
 if(allowJoin&&joinFamilyFurniture(kind))return true;const target=furnitureTarget(kind);if(!target)return false;if(!automatic)sound(['toy','yarn'].includes(kind)?'toy':'furniture');stopRoomMovement(false);
 roomMovement={kind,...target,ownerId:activeCatId(),token:activeCatId()+':'+Date.now(),arrivesAt:Date.now()+1600,arrived:false,automatic,facingYaw:frontLoafYaw()};state.roomMotion=roomMovement;state.familyRest=null;syncRoomMotionClasses();placeRoomCat(target.x,target.y,target.width);$('#moodText').textContent=josa(state.name,'이','가')+' 사뿐사뿐 이동하고 있어요';return true;
}
function updateRoomMotions(){for(const {id,data}of drinkingCats()){
 const m=data.roomMotion;if(!m||m.arrived||Date.now()<m.arrivesAt||window.nyang3d?.isCatMoving?.(id))continue;m.arrived=true;data.roomNextActivity=Date.now()+roomStayDuration(m.kind);m.stayUntil=data.roomNextActivity;
 if(m.roll)data.roomIdle={kind:'roll',elapsed:0,duration:8.2};if(m.idleAfter){data.roomIdle={kind:m.idleAfter,elapsed:0,duration:roomIdleDuration(m.idleAfter)};data.roomNextActivity=Date.now()+data.roomIdle.duration*1000;m.stayUntil=data.roomNextActivity;}if(id===activeCatId()){roomMovement=m;catIdle=data.roomIdle||null;nextRoomActivity=data.roomNextActivity;syncRoomMotionClasses();$('#moodText').textContent=m.name;}
 if(!m.automatic){questEvent('furniture');renderDailyMissions();}save();
}}
function renderSleepingRoomCat(){
 if(!state.sleeping)return;
 const spot=['cushion','furniture'].includes(state.sleepSpot)&&!(state.sleepSpot==='furniture'&&['scratcher','catwheel'].includes(decorItem(state.decor.furniture)?.kind))?state.sleepSpot:'bed',bed=furnitureTarget(spot)||furnitureTarget('bed');placeRoomCat(bed.x,bed.y,bed.width);
 $('#room').classList.add('sleeping','using-furniture','pose-hiding');
 $('#moodText').textContent=`${josa(state.name,'이','가')} ${spot==='cushion'?'쿠션':spot==='furniture'?'가구 위':'숨숨집'}에서 잠들었어요`;
}
function renderRoomLife(){
 if(!state.litter)return;renderToiletRoom();if(state.afterMealGroom){$('#moodText').textContent='앞발을 핥고 입가와 볼을 쓱쓱 닦아요';return;}if(state.litterVisit){$('#moodText').textContent=state.name+(state.litterVisit.phase==='cover'?'가 앞발로 모래를 덮고 있어요':state.litterVisit.phase==='approach'?'가 화장실로 가고 있어요':state.litterVisit.phase==='exit'?'가 모래를 덮고 화장실 밖으로 나와요':'가 화장실을 사용하고 있어요');return;}if(typeof familyPair!=='undefined'&&familyPair)return;if(state.drinking){$('#moodText').textContent=state.name+(state.drinking.phase==='approach'?'가 물그릇으로 걸어가고 있어요':'가 물을 찰박찰박 마시고 있어요');return;}if(typeof bathInProgress==='function'&&bathInProgress()){renderBathStatus();return;}if(typeof initRoomPlayState==='function'){initRoomPlayState();renderRoomPlayState();}if(typeof catAntic!=='undefined'&&catAntic&&(catAntic.ownerId||activeCatId())===activeCatId())return;if(typeof catIdle!=='undefined'&&catIdle){$('#moodText').textContent=ROOM_IDLE_LINES[catIdle.kind];return;}if(typeof wandPlay!=='undefined'&&wandPlay){$('#moodText').textContent=typeof familyCanJoinShared==='function'&&familyCanJoinShared()?'두 고양이가 낚싯대 하나를 함께 쫓고 있어요':'낚싯대를 따라 폴짝폴짝 놀고 있어요';return;}
 if(state.sleeping){if(roomMovement)stopRoomMovement(true);renderSleepingRoomCat();return;}
 if((typeof dentalActive!=='undefined'&&dentalActive)||(typeof nailsActive!=='undefined'&&nailsActive)||(typeof churuActive!=='undefined'&&churuActive)||state.meal||careMode){if(roomMovement&&!roomMovement.arrived)stopRoomMovement(true);return;}
 if(!roomMovement&&$('#room').classList.contains('room-roaming'))$('#room').classList.remove('room-roaming','using-furniture','pose-hiding');
 if(roomMovement){placeRoomCat(roomMovement.x,roomMovement.y,roomMovement.width);if(!$('#room').classList.contains('is-walking'))$('#moodText').textContent=roomMovement.name;}

}
function tickRoomLife(){if(playerPopupOpen())holdRoomStay(SEAT_STAY_MS+600);/* +one tick: still a full 10 s after closing */if(typeof tickFamilyPair==='function'&&tickFamilyPair())return;if(roomLifeBusy()||state.sleeping||$('#room').classList.contains('is-walking')||roomMovement?.kind==='toilet')return;if(Date.now()>=state.litter.nextVisit&&state.litter.waste.length<MAX_LITTER_WASTE){useRoomFurniture('toilet',true);return;}if(Date.now()<nextRoomActivity&&(roomMovement||state.familyRest||popupStayActive()))return;if(tryAutomaticDrinking())return;if(typeof dogVisitWaitsFor==='function'&&dogVisitWaitsFor(activeCatId()))return;if(typeof shouldWaitFamilyPair==='function'&&shouldWaitFamilyPair()){waitForFamilyPair(activeCatId());return;}const activity=chooseRoomActivity();if(activity.type==='antic'){if(!startRoomAntic(activity.kind,activity.key))startRoomIdle('loaf');}else if(activity.type==='idle')startRoomIdle(activity.kind);else if(activity.mode!=='solo'&&activity.mode&&joinFamilyFurniture(activity.kind,activeCatId(),activity.mode==='together')){}else if(useRoomFurniture(activity.kind,true,activity.mode!=='solo')&&roomMovement){if(activity.position)roomMovement.position=activity.position.slice();if(activity.idleAfter)roomMovement.idleAfter=activity.idleAfter;}}
function renderToiletRoom(){const waste=state.litter.waste;
 $('#toiletRoomArt').innerHTML='<ellipse cy="37" rx="77" ry="10" fill="#756c4b1a"/><path d="M-72-15h144l-7 46q-64 21-130 0Z" fill="#b8c5ba" stroke="#8da18e" stroke-width="2"/><ellipse cy="-12" rx="72" ry="24" fill="#d6cdb4" stroke="#cfdbc8" stroke-width="7"/>'+waste.map(w=>{const [x,y]=WASTE_SPOTS[w.spot];return `<g transform="translate(${(x-50)*1.18} ${-12+(y-50)*.34}) scale(.22)">${poopArt()}</g>`;}).join('')+(waste.length?'<path d="M-13-39q-7-10 0-20m21 20q-7-10 0-20" fill="none" stroke="#b1a279" stroke-width="2" opacity=".7"/>':'');
 $('#litterCount').textContent=String(waste.length);$('#litterRoomStatus').textContent=waste.length?`💩 ${waste.length}개 남음 · 화장실이 더러우면 청결도가 내려가요`:'✨ 깨끗한 모래! 화장실 청소 완료';$('#toiletRoom').setAttribute('aria-label',`화장실, 치울 똥 ${waste.length}개. 눌러서 감자캐기`);
}
function openLitterZoom(){// v99: scooping is the player's own chore, available whatever the cat is doing; the cat keeps doing it
 if($('#litterZoom').open)return;stopCareMode();litterReturnFocus=document.activeElement;carriedWasteId=null;litterPointer=null;$('#litterShovel').innerHTML=SHOVEL_SVG;$('#litterShovel').style.left='45%';$('#litterShovel').style.top='43%';$('#litterFeedback').textContent=state.litter.waste.length?'볼록한 모래를 3~4번 눌러 걷고, 드러난 똥을 집어 버려주세요.':'깨끗해요! 지금은 치울 똥이 없어요.';$('#litterZoom').showModal();document.body.classList.add('cleaning-litter');renderRoomLife();renderLitterZoom();}
function closeLitterZoom(){if(litterPointer!==null){try{$('#litterStage').releasePointerCapture(litterPointer);}catch(e){}}carriedWasteId=null;litterPointer=null;$('#scoopLoad').innerHTML='';$('#litterZoom').close();document.body.classList.remove('cleaning-litter');save();renderRoomLife();litterReturnFocus?.focus({preventScroll:true});litterReturnFocus=null;nextRoomActivity=Math.max(nextRoomActivity,Date.now()+1800);state.roomNextActivity=nextRoomActivity;}
function renderLitterZoom(){const waste=state.litter.waste,focused=document.activeElement?.closest?.('[data-waste]')?.dataset.waste;
 $('#litterWasteLayer').innerHTML=waste.map(w=>{const [x,y]=WASTE_SPOTS[w.spot],ready=litterExposed(w),left=litterDigGoal(w)-litterDug(w);return `<button type="button" class="litter-waste ${ready?'exposed':'covered'}" data-waste="${w.id}" aria-label="${ready?'드러난 똥을 삽에 담기':`모래 걷기, ${left}번 남음`}" style="left:${x}%;top:${y}%;visibility:${w.id===carriedWasteId?'hidden':'visible'}">${buriedWasteArt(w)}</button>`;}).join('');
 if(focused&&Number(focused)!==carriedWasteId)$(`[data-waste="${focused}"]`)?.focus({preventScroll:true});
 $('#litterRemaining').textContent=`${familyCount()>1?state.name+' 화장실 · ':''}남은 똥 ${waste.length}개`;$('#litterCarried').textContent=carriedWasteId!==null?`모래에 ${Math.max(0,waste.length-1)}개 · 삽에 1개`:'삽이 비어 있어요';$('#scoopLoad').innerHTML=carriedWasteId===null?'':poopArt();$('#litterBin').classList.toggle('has-load',carriedWasteId!==null);if(carriedWasteId===null)$('#litterBin').classList.remove('drop-ready');
}
function pickWaste(id){const w=state.litter.waste.find(w=>w.id===id);if(carriedWasteId!==null||!w||!litterExposed(w))return false;carriedWasteId=id;sound('scoop');renderLitterZoom();$('#litterFeedback').textContent='삽에 담았어요! 휴지통으로 옮겨 버려주세요.';return true;}
function discardCarriedWaste(){const id=carriedWasteId;if(id===null)return false;const index=state.litter.waste.findIndex(w=>w.id===id);carriedWasteId=null;if(index<0){renderLitterZoom();return false;}state.litter.waste.splice(index,1);let completed=false;
 if(state.litter.waste.length===0){const recovery=Math.max(12,state.litter.cleanDebt),beforeClean=state.clean;state.clean=clamp(state.clean+recovery);const actualRecovery=Math.round(state.clean-beforeClean);state.litter.nextVisit=Math.max(state.litter.nextVisit,Date.now()+LITTER_INTERVAL);state.litter.cleanDebt=0;state.joy=clamp(state.joy+5);state.coins+=8;earnXp(5);questEvent('clean');completed=true;$('#litterFeedback').textContent=`모두 치웠어요! 청결도 회복 +${actualRecovery} · 코인 +8 냥 ♡`;}
 else $('#litterFeedback').textContent=`쏙, 버렸어요! ${state.litter.waste.length}개만 더 치워주세요.`;
 sound('discard');if(completed)sound('coin');commit();renderLitterZoom();if(completed)$('#finishLitter').focus();save();return true;
}
function positionShovel(e){const r=$('#litterStage').getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;$('#litterShovel').style.left=`${x}px`;$('#litterShovel').style.top=`${y}px`;$('#scoopLoad').style.left=`${x}px`;$('#scoopLoad').style.top=`${y+23}px`;}
function shovelOverBin(x,y){const r=$('#litterBin').getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;}
function initRoomLife(){
 if(typeof ResizeObserver!=='undefined'){const speechObserver=new ResizeObserver(()=>{if(state.sleeping)renderSleepingRoomCat();positionRoomSpeech();});speechObserver.observe($('#speech'));speechObserver.observe($('#room'));}
 nextRoomActivity=Date.now()+4000;$('#scoopBtn').addEventListener('click',openLitterZoom);$('#closeLitter').addEventListener('click',closeLitterZoom);$('#finishLitter').addEventListener('click',closeLitterZoom);$('#litterZoom').addEventListener('cancel',e=>{e.preventDefault();closeLitterZoom();});$('#litterBin').addEventListener('click',discardCarriedWaste);
 document.addEventListener('click',e=>{const waste=e.target.closest('[data-waste]');if(waste){if(e.detail===0){const r=waste.getBoundingClientRect();positionShovel({clientX:r.left+r.width/2,clientY:r.top+r.height/2});}touchLitterWaste(Number(waste.dataset.waste));}});
 $('#room').addEventListener('click',e=>{if(e.target.closest('#toiletRoom'))openLitterZoom();else if(e.target.closest('#windowRoom,#furniture,#extraDecor,#catBed,#yarn'))toast('고양이를 길게 눌러 들어 올린 뒤 물건 위에 놓아주세요.');});
 for(const [id,label] of [['windowRoom','창가에서 바깥 구경하기'],['furniture','가구 사용하기'],['extraDecor','쿠션 사용하기'],['catBed','숨숨집 사용하기'],['yarn','실뭉치로 놀기']]){$('#'+id).setAttribute('role','button');$('#'+id).setAttribute('tabindex','0');$('#'+id).setAttribute('aria-label',label);}
 $('#room').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('#toiletRoom,#windowRoom,#furniture,#extraDecor,#catBed,#yarn')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
 const stage=$('#litterStage');stage.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;if(e.target.closest('#litterBin'))return;const node=e.target.closest('[data-waste]');positionShovel(e);if(node&&pickWaste(Number(node.dataset.waste))){e.preventDefault();litterPointer=e.pointerId;stage.setPointerCapture(e.pointerId);$('#litterShovel').classList.add('digging');}});
 stage.addEventListener('pointermove',e=>{positionShovel(e);$('#litterBin').classList.toggle('drop-ready',carriedWasteId!==null&&shovelOverBin(e.clientX,e.clientY));});stage.addEventListener('pointerup',e=>{if(litterPointer!==e.pointerId)return;try{stage.releasePointerCapture(e.pointerId);}catch(err){}litterPointer=null;$('#litterShovel').classList.remove('digging');if(shovelOverBin(e.clientX,e.clientY))discardCarriedWaste();});
 stage.addEventListener('pointercancel',()=>{carriedWasteId=null;litterPointer=null;$('#litterShovel').classList.remove('digging');renderLitterZoom();});
 window.addEventListener('resize',()=>{if(state.sleeping)renderRoomLife();else if(roomMovement)placeRoomCat(roomMovement.x,roomMovement.y,roomMovement.width);});setInterval(tickRoomLife,600);setInterval(updateLitterVisits,200);setInterval(updateRoomMotions,200);setInterval(refreshMoodText,400);renderRoomLife();
}
document.addEventListener('DOMContentLoaded',initRoomLife);

function tickOtherCatLife(){
 if(document.hidden||document.querySelector('dialog[open]'))return;
 for(const {id,data}of drinkingCats()){
  if(id===activeCatId()||data.sleeping||data.meal||data.drinking||data.litterVisit||data.afterMealGroom||data.roomIdle||data.bath?.active||(catAntic?.ownerId===id)||(wandPlay?.ownerId===id)||familyPair||(typeof dogVisitHoldsCat==='function'&&dogVisitHoldsCat(id)))continue;
  if(!Number.isFinite(data.roomNextActivity)){data.roomNextActivity=Date.now()+5000;continue;}if(Date.now()<data.roomNextActivity&&(data.roomMotion||data.familyRest)||data.roomMotion&&!data.roomMotion.arrived)continue;
  if(typeof dogVisitWaitsFor==='function'&&dogVisitWaitsFor(id))continue;
  if(typeof shouldWaitFamilyPair==='function'&&shouldWaitFamilyPair()){waitForFamilyPair(id);continue;}
  let activity=chooseCatRoomActivity(id);
  if(activity.type==='antic'){if(startRoomAntic(activity.kind,activity.key,id))continue;activity={type:'idle',kind:'loaf'};}
  if(activity.type==='idle'){data.roomIdle={kind:activity.kind,elapsed:0,duration:roomIdleDuration(activity.kind)};data.roomNextActivity=Date.now()+data.roomIdle.duration*1000;}
  else{const kind=activity.type==='simple'?activity.kind:'bed';if(activity.mode&&activity.mode!=='solo'&&joinFamilyFurniture(kind,id,activity.mode==='together'))continue;const target=furnitureTarget(kind);if(target){data.familyRest=null;data.roomMotion={...target,kind,ownerId:id,token:id+':'+Date.now(),arrivesAt:Date.now()+1600,arrived:false,automatic:true,...(activity.position?{position:activity.position.slice()}:{}),...(activity.idleAfter?{idleAfter:activity.idleAfter}:{})};data.roomNextActivity=Date.now()+roomStayDuration(kind);}}

 }
}
document.addEventListener('DOMContentLoaded',()=>setInterval(tickOtherCatLife,600));

// Finish an action into the next one in the same frame; care/sleep guards still apply.
function continueRoomActions(){tickRoomLife();tickOtherCatLife();}
// The status line under the room is derived from what the selected cat is really doing
// (including whether its 3D body is still walking), and refreshed continuously so a
// one-off message never lingers after the activity changes.
const ROOM_PLACE_NAMES={bed:'숨숨집',bed2:'추가 침대',furniture:'캣타워',tower2:'추가 캣타워',window:'창가',shelf:'책장',wallShelf:'벽선반',cushion:'쿠션',toy:'장난감',yarn:'털공',home:'러그',toilet:'화장실',floor:'바닥'};
const ROOM_PROP_NAMES={yarn:'털공',toy:'장난감',cushion:'쿠션'};
const FAMILY_PAIR_LINES={chase:'둘이서 집 안을 우다다 쫓아다니고 있어요',groom:'서로의 머리와 볼을 다정하게 그루밍해요',fight:'잠깐 티격태격! 앞발을 들고 장난을 쳐요',nuzzle:'꼭 붙어서 서로에게 볼을 부비고 있어요',toyplay:'같은 장난감을 번갈아 앞발로 톡톡 만져요',ballpass:'서로에게 공을 데굴데굴 굴려 주고 있어요',rollTogether:'둘이 나란히 배를 보이며 함께 뒹굴뒹굴해요',sideLie:'둘이 나란히 옆으로 누워 편안하게 쉬어요',paw:'번갈아 앞발로 냥냥펀치!'};
function josa(word,withFinal,withoutFinal){word=String(word||'');const c=word.charCodeAt(word.length-1),fin=c>=0xAC00&&c<=0xD7A3?(c-0xAC00)%28:0;if(withFinal==='으로')return word+(fin&&fin!==8?'으로':'로');return word+(fin?withFinal:withoutFinal);}
function roomPlaceName(kind){if(typeof roomWheelKind==='function'&&roomWheelKind(kind))return'캣휠';if(kind==='furniture'&&decorItem(state.decor.furniture)?.kind==='scratcher')return'스크래처';return ROOM_PLACE_NAMES[kind]||'좋아하는 자리';}
function catActivityLine(){
 const id=activeCatId(),d=state,n=d.name,who=josa(n,'이','가'),view=window.nyang3d?.catState?.(id)||{},moving=!!(view.walking||view.pending||view.climbing);
 if(typeof catCarry!=='undefined'&&catCarry?.id===id)return `${who} 집사 품에 안겨 있어요`;
 {const dogLine=typeof dogVisitLine==='function'?dogVisitLine():null;if(dogLine)return dogLine;}
 if(d.sleeping)return `${who} 꿈나라로 여행 중이에요`;
 if(typeof bathInProgress==='function'&&bathInProgress())return null;
 if(d.meal)return d.meal.phase==='eat'?`${who} 맛있게 식사 중이에요`:moving?`${who} 밥그릇으로 가고 있어요`:`${who} 밥그릇 앞에서 자리를 잡고 있어요`;
 if(d.afterMealGroom)return d.afterMealGroom.source==='water'?`${who} 물을 마시고 입가를 쓱쓱 닦아요`:`${who} 식사 후 앞발과 입가를 깨끗하게 닦아요`;
 if(d.drinking)return d.drinking.phase==='approach'?`${who} 물그릇으로 걸어가고 있어요`:`${who} 물을 찰박찰박 마시고 있어요`;
 if(d.litterVisit){const p=d.litterVisit.phase;return who+(p==='cover'?' 앞발로 모래를 덮고 있어요':p==='approach'?' 화장실로 가고 있어요':p==='exit'?' 모래를 덮고 화장실 밖으로 나와요':' 화장실을 사용하고 있어요');}
 if(d.roomMotion?.kind==='toilet-refusal')return `${who} 지금은 화장실에 가고 싶지 않아 폴짝 나와요`;
 if(typeof familyPair!=='undefined'&&familyPair){const p=familyPair,otherId=p.leadId===id?p.otherId:p.leadId,other=familyCat(otherId)?.name||'친구';
  if(p.kind==='ambush'&&p.hiderId){const h=josa(familyCat(p.hiderId).name,'이','가'),v=familyCat(p.visitorId).name;if(p.startledAt!==undefined)return `${h} 물건 뒤에서 폴짝! ${josa(v,'이','가')} 깜짝 놀랐어요`;return p.elapsed<(p.approachDuration||0)+1?`${h} 물건 뒤로 살금살금 숨으러 가요`:`${h} 숨어서 ${josa(v,'이','가')} 지나가기를 기다려요`;}
  if(p.approachWaiting)return `${who} ${josa(other,'과','와')} 함께 놀려고 다가가고 있어요`;
  return FAMILY_PAIR_LINES[p.kind]||'둘이 함께 놀고 있어요';}
 if(typeof wandPlay!=='undefined'&&wandPlay)return typeof familyCanJoinShared==='function'&&familyCanJoinShared()?'두 고양이가 낚싯대 하나를 함께 쫓고 있어요':'낚싯대를 따라 폴짝폴짝 놀고 있어요';
 if(typeof catAntic!=='undefined'&&catAntic&&(catAntic.ownerId||id)===id){const a=catAntic;
  if(a.kind==='carry'){const prop=josa(ROOM_PROP_NAMES[a.key]||'장난감','을','를'),ph=a.carryMotion?.phase||'approach';return ph==='approach'?`${who} ${prop} 물러 가고 있어요`:ph==='grab'?`${who} ${prop} 앙 물었어요`:ph==='walk'?`${who} ${prop} 물고 다른 곳으로 옮기고 있어요`:ph==='putdown'?`${who} ${prop} 살짝 내려놓아요`:`${who} ${prop} 새 자리에 옮겨 두었어요`;}
  return{push:'선반에 올라가 물건을 슬쩍 밀어보고 있어요',dash:'집 안을 우다다 달리고 있어요',zoomies:'러그 주위를 짧게 우다다 달리고 있어요!',bug:'작은 벌레를 발견했어요! 눈으로 쫓다가 앞발로 톡톡!'}[a.kind]||`${who} 신나게 장난치고 있어요`;}
 if(typeof careMode!=='undefined'&&careMode||typeof churuActive!=='undefined'&&churuActive||typeof dentalActive!=='undefined'&&dentalActive||typeof nailsActive!=='undefined'&&nailsActive)return null;
 const m=typeof roomMovement!=='undefined'?roomMovement:null;
 if(m&&m.kind!=='toilet'){if(moving||!m.arrived)return m.kind==='home'?`${who} 사뿐사뿐 걷고 있어요`:`${who} ${josa(roomPlaceName(m.kind),'으로')} 가고 있어요`;if(typeof catIdle!=='undefined'&&catIdle)return ROOM_IDLE_LINES[catIdle.kind];return m.name;}
 if(typeof catIdle!=='undefined'&&catIdle)return ROOM_IDLE_LINES[catIdle.kind];
 const restKey=d.familyRest?.key&&d.familyRest.key!=='floor'?d.familyRest.key:null;
 if(moving)return restKey?`${who} ${josa(roomPlaceName(restKey),'으로')} 가고 있어요`:`${who} 사뿐사뿐 걷고 있어요`;
 if(restKey)return `${who} ${roomPlaceName(restKey)}에서 쉬고 있어요`;
 return `${who} ${d.joy>70?'느긋하게 쉬고 있어요':'집사의 관심을 기다려요'}`;
}
function refreshMoodText(){const el=$('#moodText');if(!el||!state?.name)return;let line=null;try{line=catActivityLine();}catch(e){return;}if(line&&el.textContent!==line)el.textContent=line;}
