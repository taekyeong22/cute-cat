'use strict';
// v123: visiting dogs. 머루·쭈쭈·콩 take turns dropping by two or three times a (Korean) day,
// stay 3–7 minutes, play with the cats and the room, then say goodbye and go home.
// The schedule and the cat each dog activity holds live here; dogs3d.js draws and moves the dog.
const DOG_VISITORS=Object.freeze({
 meru:{name:'머루',call:'머루',breed:'요크셔테리어'},
 jjujju:{name:'쭈쭈',call:'쭈쭈',breed:'흰 토이푸들'},
 kong:{name:'콩',call:'콩이',breed:'갈색 토이푸들'},
});
const DOG_IDS=Object.freeze(Object.keys(DOG_VISITORS));
const DOG_STAY_MIN=180000,DOG_STAY_MAX=420000;          // 3–7 minutes
const DOG_FIRST_DELAY=[120000,300000];                   // first visit 2–5 minutes after opening the game
const DOG_GAP=[900000,2400000];                          // 15–40 minutes between visits
const DOG_LEAVE_TIMEOUT=25000;
const DOG_WATER_SIP=.08;
// Together activities hold one free cat; the others are the dog's own.
const DOG_TOGETHER=Object.freeze(['greet','chase','roll','groom','punch','nap','bounce','boop','lick','tailSwat','knead','toyTogether']);
const DOG_ACTIVITY_SECONDS=Object.freeze({greet:6,chase:14,roll:10,groom:12,punch:8,nap:16,bounce:10,boop:5,lick:8,tailSwat:9,knead:10,toyTogether:10,napJoin:20,water:5,rugRoll:8,sniffHouse:5,sniffTower:5,toy:7,wander:4});
const DOG_ACTIVITY_WEIGHTS=Object.freeze({chase:3,bounce:2.5,roll:2,groom:2,punch:2,nap:1.5,greet:.5,boop:1.5,lick:1.5,tailSwat:2,knead:1.5,toyTogether:2,napJoin:3,water:.8,rugRoll:.45,sniffHouse:.35,sniffTower:.35,toy:.5,wander:.35});
let dogVisitRuntime=null,dogVisitCardTimer=null;

function dogVisitDayKey(now=Date.now()){
 try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));}
 catch(e){const d=new Date(now+9*3600000);return d.toISOString().slice(0,10);}
}
const dogRange=([a,b],roll=Math.random())=>a+(b-a)*roll;
function dogStayMs(roll=Math.random()){return Math.round(DOG_STAY_MIN+(DOG_STAY_MAX-DOG_STAY_MIN)*roll);}
function pickVisitingDog(last,roll=Math.random()){const pool=DOG_IDS.filter(id=>id!==last);return pool[Math.min(pool.length-1,Math.floor(roll*pool.length))];}
function planDogVisitDay(day,roll=Math.random()){return{day,planned:roll<.5?2:3,count:0};}

// Saved shape: {day, planned, count, last, nextAt, active:{dog,start,until}|null}. Optional, shared by both cats.
function initDogVisitState(now=Date.now()){
 const saved=state.dogVisit&&typeof state.dogVisit==='object'?state.dogVisit:{},day=dogVisitDayKey(now);
 const v=saved.day===day&&Number.isFinite(saved.planned)?{day,planned:Math.max(2,Math.min(3,Math.round(saved.planned))),count:Math.max(0,Math.round(saved.count)||0)}:planDogVisitDay(day);
 v.last=DOG_IDS.includes(saved.last)?saved.last:null;
 const a=saved.active;v.active=a&&DOG_IDS.includes(a.dog)&&Number.isFinite(a.until)&&a.until>now?{dog:a.dog,start:Number.isFinite(a.start)?a.start:now,until:Math.min(a.until,now+DOG_STAY_MAX)}:null;
 v.nextAt=Math.max(Number.isFinite(saved.nextAt)?saved.nextAt:0,now+dogRange(DOG_FIRST_DELAY));
 state.dogVisit=v;
 if(v.active)dogVisitRuntime=newDogRuntime(v.active.dog);
 return v;
}
function newDogRuntime(dog){return{dog,phase:'enter',activity:null,hold:null,drinking:false,lastKind:null,greeted:false,sips:0,leaveAt:0};}

function dogVisitStartAllowed(){
 if(typeof document!=='undefined'&&(document.hidden||document.querySelector?.('dialog[open]')))return false;
 return !!(typeof window!=='undefined'&&window.nyang3d);
}
function startDogVisit(now=Date.now(),roll=Math.random()){
 const v=state.dogVisit;if(!v||v.active||v.count>=v.planned)return false;
 const dog=pickVisitingDog(v.last,roll);
 v.active={dog,start:now,until:now+dogStayMs()};v.count++;v.last=dog;dogVisitRuntime=newDogRuntime(dog);
 showDogVisitCard(`${DOG_VISITORS[dog].call}가 놀러왔어요`,'잠깐 같이 놀다 갈 거예요');
 if(typeof save==='function')save();return true;
}
function beginDogLeave(now=Date.now()){
 const r=dogVisitRuntime;if(!r||r.phase==='leave')return false;
 dogVisitReleaseHold();r.activity=null;r.drinking=false;r.phase='leave';r.leaveAt=now;
 showDogVisitCard('담에 또 놀러올게요',`${DOG_VISITORS[r.dog].call}가 집으로 돌아가요`);return true;
}
function finishDogVisit(now=Date.now()){
 const v=state.dogVisit;if(!v)return;dogVisitReleaseHold();dogVisitRuntime=null;v.active=null;v.nextAt=now+dogRange(DOG_GAP);
 if(typeof save==='function')save();
}
function tickDogVisit(now=Date.now()){
 if(typeof state==='undefined'||!state)return;
 if(!state.dogVisit||state.dogVisit.day===undefined||dogVisitTick.inited!==true){initDogVisitState(now);dogVisitTick.inited=true;}
 const v=state.dogVisit,day=dogVisitDayKey(now);
 if(v.day!==day){Object.assign(v,planDogVisitDay(day));}
 if(v.active){
  if(!dogVisitRuntime)dogVisitRuntime=newDogRuntime(v.active.dog);
  const r=dogVisitRuntime;
  if(r.phase!=='leave'&&now>=v.active.until)beginDogLeave(now);
  else if(r.phase==='leave'&&now-r.leaveAt>DOG_LEAVE_TIMEOUT)finishDogVisit(now);
  else if(r.hold&&dogCatBusy(r.hold))dogVisitActivityDone();
  return;
 }
 if(v.count<v.planned&&now>=v.nextAt&&dogVisitStartAllowed())startDogVisit(now);
}
const dogVisitTick={inited:false};

// ---- cats ---------------------------------------------------------------------------------
function dogCatIds(){return typeof familyCount==='function'&&familyCount()>1?state.family.cats.map(c=>c.id):[typeof activeCatId==='function'?activeCatId():'first'];}
function dogCatData(id){return typeof familyCat==='function'?familyCat(id):state;}
function dogCatName(id){return dogCatData(id)?.name||'고양이';}
// Needs, care and popups always win: a held cat is let go the moment one of these starts.
function dogCatBusy(id){
 const d=dogCatData(id);if(!d)return true;
 return !!(d.sleeping||d.meal||d.drinking||d.litterVisit||d.afterMealGroom||d.bath?.active||d.roomMotion?.kind==='toilet-refusal'
  ||(typeof catCarry!=='undefined'&&catCarry?.id===id)
  ||(typeof roomInteractionBlockedFor==='function'&&roomInteractionBlockedFor(id))
  ||(typeof familyPopupHeld==='function'&&familyPopupHeld(id)));
}
// A cat can join the dog when it is awake, on the floor and not in another game.
function dogCatFree(id){
 if(dogCatBusy(id))return false;const d=dogCatData(id),active=typeof activeCatId==='function'?activeCatId():'first';
 if(typeof familyPair!=='undefined'&&familyPair)return false;
 if(typeof catAntic!=='undefined'&&catAntic&&(catAntic.ownerId||active)===id)return false;
 if(typeof wandPlay!=='undefined'&&wandPlay&&(wandPlay.ownerId||active)===id)return false;
 if(d.familyRest&&d.familyRest.key!=='floor')return false;// resting on the floor is fine: the dog may ask
 // A cat strolling across the floor can be invited (its stroll stops); one climbing or up on furniture stays put.
 const view=typeof window!=='undefined'?window.nyang3d?.catState?.(id):null;
 if(view&&(view.climbing||view.supported))return false;
 return true;
}
// v133: while every awake cat is up on furniture the dog calls one down to the rug, so they really meet.
function dogCatUp(id){const view=typeof window!=='undefined'?window.nyang3d?.catState?.(id):null;return !!(view&&(view.climbing||view.supported));}
// A cat the player has just put on a seat stays there for its normal time.
function dogCatSent(id,now){const d=dogCatData(id);return d.roomMotion?.automatic===false&&now<(d.roomNextActivity||0);}
function dogVisitCallCat(now=Date.now()){
 const r=dogVisitRuntime;if(!r||now<(r.ownUntil||0)||typeof sendCatToRug!=='function'||typeof familyPair!=='undefined'&&familyPair||typeof catAntic!=='undefined'&&catAntic||typeof wandPlay!=='undefined'&&wandPlay)return null;
 const ids=dogCatIds();if(ids.some(dogCatFree))return null;
 const id=ids.find(id=>!dogCatBusy(id)&&dogCatUp(id)&&!window.nyang3d?.catState?.(id)?.climbing&&!dogCatSent(id,now));if(!id)return null;
 sendCatToRug(id,'dog');
 return id;
}
function dogVisitHoldsCat(id){return !!dogVisitRuntime&&dogVisitRuntime.hold===id;}
// v133: while a dog is here most cat-and-cat play waits, so there is a cat for the dog to play with.
function dogVisitTakesTurn(now=Date.now(),roll=Math.random()){const r=dogVisitRuntime;if(!r||r.phase==='leave')return false;if(roll>=.8)return false;nextFamilyPair=now+15000;return true;}
function dogVisitHoldsAny(){return !!dogVisitRuntime?.hold;}
// While a dog is here, the cat it plays with does not start a new activity of its own once its current one
// ends, so the dog can invite it; after each play together it gets 4–8 s of its own time first.
// Needs (toilet, water, meals, sleep) are never held back by this.
function dogVisitPartner(){const ids=dogCatIds(),active=typeof activeCatId==='function'?activeCatId():'first';const awake=[active,...ids.filter(id=>id!==active)].filter(id=>!dogCatData(id)?.sleeping);return awake.find(id=>!dogCatUp(id))||awake[0]||null;}
function dogVisitWaitsFor(id,now=Date.now()){const r=dogVisitRuntime;if(!r||r.phase==='leave'||r.hold||dogVisitPartner()!==id||now<(r.ownUntil||0))return false;
 // Only a cat on the floor waits; one up on furniture keeps its routine so it comes back down instead of staying there.
 const view=typeof window!=='undefined'?window.nyang3d?.catState?.(id):null;return !(view&&(view.climbing||view.supported));}
function dogVisitHoldCat(id){
 if(!dogVisitRuntime||!dogCatFree(id))return false;
 const active=typeof activeCatId==='function'?activeCatId():'first';
 if(id===active){if(typeof stopRoomMovement==='function')stopRoomMovement(false);state.familyRest=null;}
 else{const d=dogCatData(id);d.roomMotion=null;d.roomIdle=null;d.familyRest=null;}
 dogVisitRuntime.hold=id;return true;
}
function dogVisitReleaseHold(){
 const r=dogVisitRuntime;if(!r?.hold)return;const id=r.hold,now=Date.now(),active=typeof activeCatId==='function'?activeCatId():'first';r.hold=null;
 r.ownUntil=now+4000+Math.random()*4000;
 if(id===active){if(typeof nextRoomActivity!=='undefined')nextRoomActivity=now+2500;state.roomNextActivity=now+2500;}
 else{const d=dogCatData(id);if(d)d.roomNextActivity=now+2500;}
}

// ---- activities ---------------------------------------------------------------------------
// room: which room things the dog can reach right now ({water, rug, house, tower, toy}).
function chooseDogActivity(room={},roll=Math.random(),free=null,sleeping=null){
 const r=dogVisitRuntime;if(!r)return null;
 const active=typeof activeCatId==='function'?activeCatId():'first',ids=dogCatIds();
 free=free??ids.filter(dogCatFree).sort((a,b)=>(a===active?-1:0)-(b===active?-1:0));
 sleeping=sleeping??ids.filter(id=>dogCatData(id)?.sleeping);
 const water=room.water!==false&&(typeof waterFillRatio!=='function'||waterFillRatio()>DOG_WATER_SIP)&&!(typeof drinkingCats==='function'&&drinkingCats().some(c=>c.data.drinking))&&r.sips<2;
 const options=[];
 if(!r.greeted){
  if(free.length)return dogActivity('greet',free[0]);
  if(sleeping.length)return dogActivity('napJoin',sleeping[0]);
 }
 if(free.length)for(const kind of DOG_TOGETHER)if(kind!=='toyTogether'||room.toy)options.push([kind,free[0]]);
 if(sleeping.length)options.push(['napJoin',sleeping[0]]);
 if(water)options.push(['water',null]);
 if(room.rug!==false)options.push(['rugRoll',null]);
 if(room.house)options.push(['sniffHouse',null]);
 if(room.tower)options.push(['sniffTower',null]);
 if(room.toy)options.push(['toy',null]);
 options.push(['wander',null]);
 const pool=options.filter(([kind])=>kind!==r.lastKind),list=pool.length?pool:options,total=list.reduce((s,[k])=>s+DOG_ACTIVITY_WEIGHTS[k],0);
 let x=roll*total;for(const [kind,catId]of list){x-=DOG_ACTIVITY_WEIGHTS[kind];if(x<=0)return dogActivity(kind,catId);}
 const [kind,catId]=list.at(-1);return dogActivity(kind,catId);
}
function dogActivity(kind,catId){return{kind,catId,duration:DOG_ACTIVITY_SECONDS[kind],together:DOG_TOGETHER.includes(kind)};}
// Called by the 3D dog when it is free for something new. Returns the started activity.
function dogVisitNextActivity(room={},roll=Math.random()){
 const r=dogVisitRuntime;if(!r||r.phase==='leave')return null;
 dogVisitCallCat();let a=chooseDogActivity(room,roll);
 if(a?.together&&!dogVisitHoldCat(a.catId))a=chooseDogActivity(room,roll,[],undefined);
 if(!a)return null;
 if(a.kind==='greet')r.greeted=true;
 if(a.kind==='water')r.drinking=true;
 r.phase='play';r.activity=a;return a;
}
function dogVisitActivityDone(){
 const r=dogVisitRuntime;if(!r)return;
 if(r.activity){r.lastKind=r.activity.kind;if(r.activity.kind==='water')r.sips++;}
 r.activity=null;r.drinking=false;dogVisitReleaseHold();
}
function dogVisitScene(){const r=dogVisitRuntime;return r?{dog:r.dog,phase:r.phase,activity:r.activity,hold:r.hold}:null;}
function dogVisitDrinking(){return !!dogVisitRuntime?.drinking;}

// ---- words --------------------------------------------------------------------------------
function dogCatWord(name,withFinal,withoutFinal){return typeof josa==='function'?josa(name,withFinal,withoutFinal):name+withoutFinal;}
function dogVisitLine(){
 const r=dogVisitRuntime;if(!r)return null;const dog=DOG_VISITORS[r.dog].call,a=r.activity;
 if(r.phase==='leave')return `${dog}가 꼬리를 흔들며 집으로 돌아가요`;
 if(!a)return `${dog}가 놀러 와서 신나게 꼬리를 흔들어요`;
 const cat=a.catId?dogCatName(a.catId):'',catIs=dogCatWord(cat,'이','가'),catAnd=dogCatWord(cat,'과','와');
 return{
  greet:`${dog}가 ${cat}에게 꼬리를 흔들며 반갑게 인사해요`,
  chase:`${catAnd} ${dog}가 서로 쫓고 쫓기며 잡기놀이해요`,
  roll:`${catAnd} ${dog}가 나란히 데굴데굴 뒹굴어요`,
  groom:`${catIs} ${dog}를 다정하게 그루밍해 줘요`,
  punch:`${catIs} ${dog}에게 냥냥펀치! ${dog}는 신나서 폴짝폴짝`,
  nap:`${catAnd} ${dog}가 꼭 붙어서 같이 낮잠을 자요`,
  bounce:`${dog}가 식빵 굽는 ${cat} 주변을 방방 뛰며 꼬리를 흔들어요`,
  boop:`${catAnd} ${dog}가 코를 톡 맞대고 인사해요`,
  lick:`${dog}가 ${cat} 얼굴을 할짝할짝 핥아 줘요`,
  tailSwat:`${catIs} 살랑살랑 흔들리는 ${dog} 꼬리를 앞발로 톡톡 잡으려 해요`,
  knead:`${catIs} 엎드린 ${dog} 옆구리에 꾹꾹이를 해 줘요`,
  toyTogether:`${catAnd} ${dog}가 장난감을 같이 톡톡 갖고 놀아요`,
  napJoin:`${dog}가 자고 있는 ${cat} 옆에 살며시 누워 같이 자요`,
  water:`${dog}가 고양이 물그릇에서 물을 할짝할짝 마셔요`,
  rugRoll:`${dog}가 러그 위에서 데굴데굴 뒹굴어요`,
  sniffHouse:`${dog}가 고양이 침대 냄새를 킁킁 맡아요`,
  sniffTower:`${dog}가 고양이 가구 주변을 킁킁 구경해요`,
  toy:`${dog}가 장난감을 앞발로 톡톡 건드려요`,
  wander:`${dog}가 방 안을 킁킁 탐험해요`,
 }[a.kind]||null;
}
function showDogVisitCard(title,sub){
 try{
  const room=document.querySelector('#room');if(!room||!document.createElement)return;
  let card=document.querySelector('#dogVisitCard');
  if(!card){card=document.createElement('div');card.id='dogVisitCard';card.className='dog-visit-card';card.setAttribute('role','status');card.setAttribute('aria-live','polite');card.innerHTML='<b></b><small></small>';room.append(card);}
  card.querySelector('b').textContent=title;card.querySelector('small').textContent=sub;
  card.classList.remove('show');void card.offsetWidth;card.classList.add('show');
  clearTimeout(dogVisitCardTimer);dogVisitCardTimer=setTimeout(()=>card.classList.remove('show'),3400);
 }catch(e){}
}
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('DOMContentLoaded',()=>setInterval(()=>tickDogVisit(),1000));
