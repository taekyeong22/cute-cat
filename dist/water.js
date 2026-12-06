'use strict';
const WATER_DURATION=6000,WATER_COOLDOWN=45000,WATER_APPROACH_LIMIT=12000;
const automaticDrinkDue=new Map();
const WATER_PER_DRINK=.22;
function initWaterBowlState(){const b=state.waterBowl;state.waterBowl={amount:b&&Number.isFinite(b.amount)?Math.max(0,Math.min(1,b.amount)):1};}
function waterFillRatio(){if(!state.waterBowl)initWaterBowlState();return Math.max(0,Math.min(1,state.waterBowl.amount));}
function waterSurfaceHeight(){return .03+.10+.105*waterFillRatio();}
function consumeDrinkingWater(drink,now){if(!drink||drink.phase!=='drink')return;const target=Math.min(drink.portion??WATER_PER_DRINK,WATER_PER_DRINK*Math.max(0,Math.min(1,(now-drink.started)/WATER_DURATION))),used=Math.max(0,target-(drink.consumed||0));const remaining=Math.max(0,waterFillRatio()-used);state.waterBowl.amount=remaining<.001?0:remaining;drink.consumed=target;}

function drinkingCats(){return typeof familyCount==='function'&&familyCount()>1?state.family.cats.map(r=>({id:r.id,data:familyCat(r.id)})):[{id:typeof activeCatId==='function'?activeCatId():'first',data:state}];}
function scheduleAutomaticDrink(id,data,now=Date.now(),initial=false){
 const delay=initial?120000+Math.random()*60000:240000+Math.random()*120000;
 automaticDrinkDue.set(id,Math.max(now+delay,Number.isFinite(data.lastDrink)?data.lastDrink+WATER_COOLDOWN:0));
}
function initDrinkingState(){
 for(const {id,data}of drinkingCats()){
  const d=data.drinking;if(d&&(!Number.isFinite(d.started)||d.duration!==WATER_DURATION))data.drinking=null;
  if(!automaticDrinkDue.has(id))scheduleAutomaticDrink(id,data,Date.now(),true);
 }
}
function waterBowlOccupied(){return drinkingCats().some(({data})=>!!data.drinking)||(typeof dogVisitDrinking==='function'&&dogVisitDrinking());}
// v123: a visiting dog's sip from the cats' bowl lowers the water like a small drink.
function dogDrinkWater(amount){if(!state.waterBowl)initWaterBowlState();const left=Math.max(0,waterFillRatio()-Math.max(0,amount||0));state.waterBowl.amount=left<.001?0:left;return state.waterBowl.amount;}
function canDrinkAutomatically(data,now=Date.now()){
 return !(typeof dogVisitDrinking==='function'&&dogVisitDrinking())&&!data.sleeping&&!data.afterMealGroom&&!data.litterVisit&&!data.meal&&!data.drinking&&!data.bath?.active&&!(data!==state&&['groom','roll'].includes(data.roomLocation?.kind))&&(!Number.isFinite(data.lastDrink)||now-data.lastDrink>=WATER_COOLDOWN);
}
function beginDrinking(data,id,manual){
 const now=Date.now();data.familyRest=null;data.lastDrink=now;data.drinking={started:now,duration:WATER_DURATION,manual,phase:'approach'};scheduleAutomaticDrink(id,data,now);
}
function startDrinking(automatic=false){
 if(waterFillRatio()<=.001){if(!automatic)toast('물그릇이 비었어요. 물그릇을 눌러 물을 채워주세요.');return false;}
 if(automatic){if(!canDrinkAutomatically(state)||roomLifeBusy()||$('#room').classList.contains('is-walking'))return false;}
 else if(state.drinking||!awake()||roomInteractionBlocked())return false;

 if(Number.isFinite(state.lastDrink)&&Date.now()-state.lastDrink<WATER_COOLDOWN){if(!automatic)toast('방금 물을 마셨어요. 잠깐 쉬었다 마셔요.');return false;}
 progress();stopRoomMovement(false);beginDrinking(state,activeCatId(),!automatic);say('물 한 모금 마시러 간다냥.');commit();return true;
}
function tryAutomaticDrinking(now=Date.now()){
 if((typeof serving!=='undefined'&&serving)||(typeof catCarry!=='undefined'&&catCarry)||waterFillRatio()<=.001||document.visibilityState==='hidden'||document.body.classList.contains('booting')||document.querySelector('dialog[open]')||roomLifeBusy()||$('#room').classList.contains('is-walking')||roomMovement?.kind==='toilet'||now<nextRoomActivity)return false;
 for(const {id,data}of drinkingCats()){
  if(!automaticDrinkDue.has(id))scheduleAutomaticDrink(id,data,now,true);
  if(now<automaticDrinkDue.get(id)||!canDrinkAutomatically(data,now))continue;
  if(data===state)return startDrinking(true);
  beginDrinking(data,id,false);save();return true;
 }
 return false;
}
function markDrinkingArrival(id=activeCatId()){
 const data=familyCat(id),drink=data?.drinking;if(!drink||drink.phase!=='approach')return;
 drink.phase='drink';drink.started=Date.now();drink.consumed=0;drink.portion=Math.min(WATER_PER_DRINK,waterFillRatio());if(data===state){$('#moodText').textContent=state.name+'가 물을 찰박찰박 마시고 있어요';say('찰박찰박… 시원하다냥.');}save();
}
function updateDrinking(now=Date.now()){
 let changed=false,rewarded=false;
 for(const {id,data}of drinkingCats()){
  const d=data.drinking;if(!d)continue;
  if(!Number.isFinite(d.started)||d.duration!==WATER_DURATION){data.drinking=null;changed=true;continue;}
  if(d.phase==='approach'){if(now-d.started>WATER_APPROACH_LIMIT){data.drinking=null;automaticDrinkDue.set(id,now+15000);changed=true;}continue;}
  consumeDrinkingWater(d,now);if(now-d.started<d.duration&&waterFillRatio()>.001)continue;
  data.drinking=null;beginAfterMealGroom(id,'water');data.energy=clamp(data.energy+3);data.joy=clamp(data.joy+2);if(d.manual&&typeof questEvent==='function')questEvent('water');changed=true;rewarded=true;
 }
 if(changed){commit();if(rewarded)sound('splash');}
}
document.addEventListener('DOMContentLoaded',()=>{initWaterBowlState();initDrinkingState();setInterval(()=>{updateDrinking();tryAutomaticDrinking();},200);});
