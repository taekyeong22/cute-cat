import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,ball,sphere,fish} from '../dist/models3d.js';

let now=1_800_000_000_000,preparations=0;
const noop=()=>{},nodes=new Map(),node=s=>{if(!nodes.has(s))nodes.set(s,{open:false,textContent:'',classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,focus:noop});return nodes.get(s);};
const decor={fur:'fur-cheese',head:'head-none',neck:'neck-none',back:'back-none',outfit:'outfit-none'},cat=name=>({name,xp:0,full:40,joy:50,clean:80,energy:80,updated:now,sleeping:false,look:{...decor},litter:{nextVisit:Number.MAX_SAFE_INTEGER,waste:[]}});
const second=cat('두부'),state={...cat('모찌'),coins:1000,decor,quests:{feed:0,pet:0,play:0},family:{activeId:'first',cats:[{id:'first',data:{}},{id:'second',data:second}]}};
const document={hidden:false,addEventListener:noop,dispatchEvent:noop,querySelector:()=>null};
const ctx=vm.createContext({state,document,Date:class extends Date{static now(){return now;}},Event:class{},$:node,window:{},clearTimeout:noop,clamp:n=>Math.max(0,Math.min(100,n)),careMode:null,churuActive:false,dentalActive:false,nailsActive:false,bathActive:false,bathInProgress:()=>false,serving:null,catCarry:null,roomMovement:null,catIdle:null,nextRoomActivity:0,roomMoveTimer:null,stopCareMode:noop,stopRoomMovement:()=>preparations++,save:noop,commit:noop,questEvent:noop,earnXp:n=>{state.xp+=n;},say:noop,sound:noop,toast:noop,renderMeal:noop,queueLitterVisit:noop,initGrowthState:noop,initPhotoFurState:noop,initDecorState:noop,initLitterState:noop,initNailState:noop,initBathState:noop,initChatState:noop,syncRoomMotionClasses:noop,renderChat:noop,syncMoodSpeech:noop,statDisplay:null,moodSpeechKey:'',speechUntil:0,careStrokeCount:0,decorItem:id=>({id}),beginAfterMealGroom:id=>{ctx.familyCat(id).afterMealGroom={started:now};}});
const run=s=>vm.runInContext(s,ctx),extras=fs.readFileSync(new URL('../dist/extras.js',import.meta.url),'utf8');
run(extras.slice(extras.indexOf('const MEAL_DURATION='),extras.indexOf('function foodArt(')));run(fs.readFileSync(new URL('../dist/family.js',import.meta.url),'utf8'));
ctx.drinkingCats=()=>state.family.cats.map(r=>({id:r.id,data:ctx.familyCat(r.id)}));ctx.progress=()=>{ctx.progressFamilyCats(now);ctx.updateMeal();};ctx.commit=()=>ctx.stashFamilyCat();
const skip=ms=>{now+=ms;for(const r of ctx.drinkingCats())r.data.updated=now;ctx.progress();};

const sceneSource=fs.readFileSync(new URL('../dist/scene3d.js',import.meta.url),'utf8');Object.assign(ctx,{ball,sphere,fish,clearGroup:g=>g?.parent?.remove(g)});run(sceneSource.slice(sceneSource.indexOf('function drawBowlFood('),sceneSource.indexOf('function updateDecorHighlight(')));const bowl=new T.Group();
assert(ctx.commitPreparedMeal('first','kibble'));assert.equal(state.coins,990);assert.equal(state.meal.phase,'approach');ctx.drawBowlFood(bowl,state.meal);const fullBowl=bowl.children.length;
skip(600_000);ctx.drawBowlFood(bowl,state.meal);assert.equal(bowl.children.length,fullBowl,'The actual 3D bowl retains every grain before arrival');assert.equal(state.meal.elapsed,0);assert.equal(state.meal.credited,0);assert.equal(ctx.mealFraction(state.meal),0,'Preparing food and a long approach cannot empty the bowl');assert.equal(state.full,40);
ctx.advanceMealEating('first',.1,false);assert.equal(state.meal.elapsed,0,'A cat near the bowl but still walking does not eat');
for(let i=0;i<20;i++)ctx.advanceMealEating('first',.1,true);assert.equal(state.meal.elapsed,2000);assert.equal(ctx.mealFraction(state.meal),.25);assert(Math.abs(state.full-47)<1e-8);ctx.drawBowlFood(bowl,state.meal);assert(bowl.children.length<fullBowl,'The 3D food decreases with observed eating');
const clock=state.meal.started;skip(60_000);assert.equal(ctx.mealFraction(state.meal),.25,'Wall time never substitutes for visible eating');
ctx.advanceMealEating('first',.1,false);skip(60_000);assert.equal(state.meal.elapsed,2000);assert.equal(state.meal.phase,'approach','Losing contact pauses consumption without discarding eaten food');
document.hidden=true;ctx.advanceMealEating('first',.1,true);skip(86_400_000);assert.equal(state.meal.elapsed,2000,'Hidden/offline cats cannot silently consume a pending meal');document.hidden=false;
assert(ctx.selectFamilyCat('second'));assert.equal(ctx.familyCat('first').meal.elapsed,2000);assert(ctx.commitPreparedMeal('second','fish'));assert.equal(state.coins,965);
skip(30_000);assert.equal(ctx.familyCat('first').meal.elapsed,2000);assert.equal(state.meal.elapsed,0,'Each cat needs its own physical arrival');
ctx.advanceMealEating('first',.1,true);assert.equal(ctx.familyCat('first').meal.elapsed,2100);assert.equal(state.meal.elapsed,0,'A non-selected cat continues only its own actual eating');
assert(ctx.selectFamilyCat('first'));assert.equal(state.meal.elapsed,2100);assert.equal(state.meal.duration,8000);assert(state.meal.started>=clock);
for(let i=0;i<59;i++)ctx.advanceMealEating('first',.1,true);assert.equal(state.meal,null);assert(state.afterMealGroom);assert(Math.abs(state.full-68)<1e-8,'One full meal credits exactly its original gain');
for(let i=0;i<100;i++)ctx.advanceMealEating('first',.1,true);assert.equal(state.coins,965);assert.equal(state.quests.feed,2,'Completion or repeated updates never charge/reward another preparation');assert.equal(preparations,2);

// The v1 save's already credited portion survives migration. The age of the
// saved timestamp must not count as unobserved eating or reset the whole bowl.
state.afterMealGroom=null;state.meal={type:'wet',started:now-999999,duration:4000,gain:20,credited:5};ctx.initMealState();assert.equal(state.meal.phase,'approach');assert.equal(state.meal.elapsed,2000);assert.equal(ctx.mealFraction(state.meal),.25);const full=state.full;ctx.updateMeal();assert.equal(state.full,full);assert.equal(state.meal.elapsed,2000);
state.meal=JSON.parse(JSON.stringify({...state.meal,phase:'eat',elapsed:3000,credited:7.5}));ctx.initMealState();assert.equal(state.meal.elapsed,3000,'New partial saves resume without increasing or erasing progress');
// Blocked food remains paid for and follows its owner through selection/save.
ctx.advanceMealEating(ctx.activeCatId(),.1,false);const id=ctx.activeCatId(),other=id==='first'?'second':'first',coins=state.coins,xp=state.xp,quests=JSON.stringify(state.quests),pending=JSON.parse(JSON.stringify(state.meal));
assert(ctx.pauseMealApproach(id));assert.equal(state.meal,null);assert.equal(ctx.mealFraction(ctx.mealInBowl(id)),pending.elapsed/pending.duration);assert.equal(ctx.commitPreparedMeal(id,'kibble'),false,'Pending food cannot be overwritten or charged again');ctx.stashFamilyCat();assert.equal(ctx.familyRecord(id).data.bowlMeal.elapsed,pending.elapsed);
assert(ctx.selectFamilyCat(other));assert.equal(ctx.familyCat(id).bowlMeal.elapsed,pending.elapsed);assert(ctx.selectFamilyCat(id));ctx.initMealState();assert.equal(state.bowlMeal.credited,pending.credited);assert(ctx.resumeBowlMeal(id));assert.equal(state.meal.elapsed,pending.elapsed);assert.equal(state.meal.credited,pending.credited);assert.equal(state.coins,coins);assert.equal(state.xp,xp);assert.equal(JSON.stringify(state.quests),quests,'Retry gives no duplicate feeding quest/XP');
console.log('Passed: arrival-gated food/credits, walking and loss-of-contact pauses, hidden/offline behavior, independent cats and selection, single cost/reward, exact completion, legacy and new partial-save compatibility.');
