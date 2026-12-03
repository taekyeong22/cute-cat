// v99: player actions during drinking / after-meal grooming, scooping during anything, pour sounds.
const R=(page,fn,arg)=>page.evaluate(fn,arg);
const clean=page=>R(page,()=>{const safe=f=>{try{f();}catch(e){}};safe(()=>careMode&&stopCareMode());safe(()=>churuActive&&closeChuru());safe(()=>dentalActive&&closeDental());safe(()=>nailsActive&&closeNails());safe(()=>wandPlay&&stopWandPlay());safe(()=>catAntic&&stopRoomAntic());safe(()=>stopRoomIdle());safe(()=>serving&&closeServing());safe(()=>catCarry&&endCatCarry(null,true));safe(()=>$('#litterZoom').open&&closeLitterZoom());for(const d of document.querySelectorAll('dialog[open]'))safe(()=>d.close());
 for(const {data}of drinkingCats()){data.meal=null;data.bowlMeal=null;data.drinking=null;data.afterMealGroom=null;data.sleeping=false;data.litterVisit=null;data.roomIdle=null;data.energy=90;data.full=40;}catIdle=null;state.lastDrink=0;state.waterBowl.amount=1;nextRoomActivity=Date.now()+600000;for(const {data}of drinkingCats())data.litter.nextVisit=Date.now()+600000;window.__toasts=[];});
const waitFor=async(page,fn,ms=15000)=>{for(let t=0;t<ms;t+=250){if(await R(page,fn))return true;await page.waitForTimeout(250);}return false;};
async function setup(page,kind){
 await clean(page);await page.waitForTimeout(400);
 if(kind==='drink-approach'){await R(page,()=>{state.lastDrink=0;startDrinking();});return waitFor(page,()=>state.drinking?.phase==='approach',3000);}
 if(kind==='drink'){await R(page,()=>{state.lastDrink=0;startDrinking();});return waitFor(page,()=>state.drinking?.phase==='drink');}
 if(kind==='groom-food'){await R(page,()=>beginAfterMealGroom(activeCatId(),'food'));return waitFor(page,()=>!!state.afterMealGroom,2000);}
 if(kind==='groom-water'){await R(page,()=>beginAfterMealGroom(activeCatId(),'water'));return waitFor(page,()=>!!state.afterMealGroom,2000);}
}
const actions={
 love:async p=>{await R(p,()=>document.querySelector('[data-action="love"]').click());return R(p,()=>!!careMode);},
 brush:async p=>{await R(p,()=>document.querySelector('[data-action="brush"]').click());return R(p,()=>careMode==='brush');},
 feed:async p=>{await R(p,()=>document.querySelector('[data-action="feed"]').click());await p.waitForTimeout(300);return R(p,()=>!!serving||!!document.querySelector('dialog[open]'));},
 churu:async p=>{await R(p,()=>document.querySelector('#churuBtn').click());return R(p,()=>!!churuActive);},
 teeth:async p=>{await R(p,()=>document.querySelector('#teethBtn').click());return R(p,()=>!!dentalActive);},
 nails:async p=>{await R(p,()=>document.querySelector('#nailsBtn').click());return R(p,()=>!!nailsActive);},
 wand:async p=>{await R(p,()=>document.querySelector('#wandBtn').click());return R(p,()=>!!wandPlay);},
 sleep:async p=>{await R(p,()=>document.querySelector('[data-action="sleep"]').click());return R(p,()=>!!state.sleeping);},
 furniture:async p=>{const ok=await R(p,()=>useRoomFurniture('bed'));return ok&&await R(p,()=>roomMovement?.kind==='bed');},
 carry:async p=>R(p,()=>beginCatCarry(activeCatId())),
 tapcat:async p=>{await R(p,()=>{touchRoomCat();touchRoomCat();});return R(p,()=>!!careMode);},
};
export default async function(page){
 await R(page,()=>{state.coins=99999;for(let i=0;i<60&&growthProgress(familyCat('first')).level<25;i++)earnXp(500);const t=window.toast;window.toast=(m,...a)=>{(window.__toasts??=[]).push(m);return t(m,...a);};});
 if(process.env.PART!=='rest'){
 // 1) actions during drinking / grooming
 for(const st of ['drink-approach','drink','groom-food','groom-water'])for(const [name,fn] of Object.entries(actions)){
  const ready=await setup(page,st);const b=await R(page,()=>window.__frames.length);
  const ok=await fn(page);await page.waitForTimeout(700);
  const r=await R(page,b=>{const fr=window.__frames.slice(b).map(f=>f.cats.first);let maxXZ=0,maxY=0;for(let i=1;i<fr.length;i++){maxXZ=Math.max(maxXZ,Math.hypot(fr[i].x-fr[i-1].x,fr[i].z-fr[i-1].z));maxY=Math.max(maxY,Math.abs(fr[i].y-fr[i-1].y));}return{drinking:!!state.drinking,groom:!!state.afterMealGroom,toasts:window.__toasts.slice(),errs:(window.__errors||[]).length,maxXZ:+maxXZ.toFixed(3),maxY:+maxY.toFixed(3)};},b);
  console.log(JSON.stringify({test:'act',st,ready,name,ok,...r}));
 }
 }
 // 2) scooping during anything
 const during={
  litter:async p=>{await R(p,()=>{state.litter.nextVisit=0;startLitterVisit(activeCatId(),false);});return waitFor(p,()=>state.litterVisit&&state.litterVisit.phase!=='approach');},
  eating:async p=>{await R(p,()=>{state.full=30;commitPreparedMeal(activeCatId(),'kibble');});return waitFor(p,()=>state.meal?.phase==='eat');},
  drinking:p=>setup(p,'drink'),
  groom:p=>setup(p,'groom-food'),
  sleeping:async p=>{await R(p,()=>document.querySelector('[data-action="sleep"]').click());return R(p,()=>state.sleeping);},
  antic:async p=>R(p,()=>startRoomAntic('zoomies','room')),
  walking:async p=>{await R(p,()=>useRoomFurniture('window'));return waitFor(p,()=>window.__actors.get('first').userData.walking,3000);},
 };
 for(const [name,fn] of Object.entries(during)){if(process.env.PART==='rest'&&name!=='walking')continue;
  await clean(page);await page.waitForTimeout(400);const ready=await fn(page);
  const before=await R(page,()=>({meal:state.meal?.phase,drink:state.drinking?.phase,litter:state.litterVisit?.phase,groom:!!state.afterMealGroom,sleep:state.sleeping,antic:!!catAntic,move:roomMovement?.kind}));
  await R(page,()=>document.querySelector('#scoopBtn').click());await page.waitForTimeout(300);
  const opened=await R(page,()=>$('#litterZoom').open);
  const mid=await R(page,()=>({meal:state.meal?.phase,drink:state.drinking?.phase,litter:state.litterVisit?.phase,groom:!!state.afterMealGroom,sleep:state.sleeping,antic:!!catAntic,move:roomMovement?.kind}));
  await page.waitForTimeout(1500);await R(page,()=>closeLitterZoom());
  console.log(JSON.stringify({test:'scoop',name,ready,opened,before,mid,toasts:await R(page,()=>window.__toasts.slice())}));
 }
 // 3) pour sounds
 await clean(page);const played=[];await page.exposeFunction('__snd',k=>played.push(k));
 await R(page,()=>{const orig=window.sound;window.sound=(k,...a)=>{window.__snd(k);return orig(k,...a);};});
 await R(page,()=>{state.waterBowl.amount=0;openWaterServing();});await page.waitForTimeout(400);await R(page,()=>{serving.held=true;});await page.waitForTimeout(1800);await R(page,()=>{if(serving)serving.held=false;});
 const water=played.splice(0);await page.waitForTimeout(1500);await clean(page);
 await R(page,()=>{state.full=30;openFoodServing(activeCatId());});await page.waitForTimeout(400);const kind=await R(page,()=>serving?.kind);
 if(kind){await R(page,()=>{if(serving.kind!=='kibble'){serving.kind='kibble';}serving.phase='pour';serving.opened=1;serving.held=true;servingPointer={id:1,part:'bag',start:{x:.5,y:.5},last:{x:.5,y:.5}};});
  for(let i=0;i<40;i++){await R(page,i=>servingMove({x:.5+(i%2?.04:-.04),y:.5+(i%3)*.01}),i);await page.waitForTimeout(40);}}
 const kib=played.splice(0);await clean(page);
 await R(page,()=>{state.full=30;openFoodServing(activeCatId());});await page.waitForTimeout(300);await R(page,()=>{if(!serving)return;serving.kind='wet';serving.phase='pour';serving.opened=1;serving.flip=.95;serving.poured=0;});await page.waitForTimeout(1600);const wet=played.splice(0);
 console.log(JSON.stringify({test:'sound',water:[...new Set(water)],pourCount:water.filter(k=>k==='pour').length,servingKind:kind,kibble:[...new Set(kib)],kibbleCount:kib.filter(k=>k==='kibble').length,crunch:kib.filter(k=>k==='crunch').length,wet:[...new Set(wet)],wetCount:wet.filter(k=>k==='wetfood').length}));
}
