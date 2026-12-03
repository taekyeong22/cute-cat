import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

let now=1_800_000_000_000,seed=1028;
const noop=()=>{},nodes=new Map(),node=key=>{
 if(!nodes.has(key)){const classes=new Set();nodes.set(key,{open:false,hidden:false,textContent:'',classList:{contains:k=>classes.has(k),add:(...keys)=>keys.forEach(k=>classes.add(k)),remove:(...keys)=>keys.forEach(k=>classes.delete(k)),toggle:noop},style:{setProperty:noop},setAttribute:noop,getBoundingClientRect:()=>({width:900,height:545,left:0,top:0}),getScreenCTM:()=>({a:1,b:0,c:0,d:1,e:0,f:0})});}
 return nodes.get(key);
};
const first={name:'모찌',full:80,joy:80,clean:80,energy:80,sleeping:false,litter:{nextVisit:now+3_600_000,waste:[]},roomNextActivity:now},second={...structuredClone(first),name:'두부'};
const state={...first,decor:{},family:{activeId:'first',extra:{bed:'bed-house',tower:'tree'},cats:[{id:'first',data:structuredClone(first)},{id:'second',data:second}]}};
const math=Object.create(Math);math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
const context=vm.createContext({state,Math:math,Date:class extends Date{static now(){return now;}},document:{hidden:false,visibilityState:'visible',addEventListener:noop,querySelector:()=>null},window:{addEventListener:noop,nyang3d:{isCatMoving:()=>false}},$:node,clearTimeout:noop,careMode:null,churuActive:false,dentalActive:false,nailsActive:false,bathActive:false,bathInProgress:()=>false,save:noop,sound:noop,toast:noop,questEvent:noop,renderDailyMissions:noop,renderStats:noop,clamp:n=>Math.min(100,Math.max(0,n)),tryAutomaticDrinking:()=>false,
 drinkingCats(){return state.family.cats.map(r=>({id:r.id,data:r.id===state.family.activeId?state:r.data}));}});
const run=source=>vm.runInContext(source,context);
for(const file of ['decor.js','extras.js','decor-more.js','customize.js','decor-collection.js','room-life.js','room-play.js','family.js'])run(fs.readFileSync(new URL('../dist/'+file,import.meta.url),'utf8'));
run("state.decor={...DEFAULT_DECOR,cushion:'cushion-star'};roomSceneApi={motionLag:()=>0,describe:()=>null,prepareAntic:()=>({duration:7.2,impactAt:3}),cancelAntic(){},prepareFamilyPlay:()=>({duration:15})};nextRoomActivity=Date.now();nextFamilyPair=Date.now()+5000;");
assert(run("startRoomIdle('groom')"));const oldIdle=run('catIdle'),duration=run('catIdle.duration');
for(let i=0;i<Math.ceil(duration*10)+1;i++){now+=100;run('advanceRoomPlay(.1)');}
assert.notEqual(run('catIdle'),oldIdle,'Completing a pose immediately hands off to a new activity');assert(run('!!(catIdle||catAntic||familyPair||state.roomMotion||state.familyRest)'));assert(duration>=12,'Quiet actions remain visible for a meaningful duration');
assert(run('!!(catIdle||catAntic||familyPair||state.roomMotion||state.familyRest)'),'There is no scheduled empty pause after grooming');
run("familyCat('second').roomIdle={kind:'groom',elapsed:7.99,duration:8};");const deadline=run('nextRoomActivity');run('advanceRoomPlay(.1)');
assert.equal(run('nextRoomActivity'),deadline,'Finishing the other cat’s motion cannot reset this cat’s timer');assert(run("!!(familyCat('second').roomIdle||familyCat('second').roomMotion||familyCat('second').familyRest||familyPair)"),'The companion also continues without an empty gap');
run("familyCat('second').roomIdle=null;familyCat('second').roomMotion={kind:'window',arrived:false,arrivesAt:Date.now()+10000};familyCat('second').roomNextActivity=Date.now()-1;");
const approaching=run("familyCat('second').roomMotion");run('tickOtherCatLife()');assert.equal(run("familyCat('second').roomMotion"),approaching,'An approach finishes before another solo action replaces its route');assert.equal(run("familyCat('second').roomIdle"),null);
run("familyCat('second').roomMotion=null;nextRoomActivity=Date.now();familyCat('second').roomNextActivity=Date.now();");
let quiet=0,longest=0;const actions=new Set(),otherActions=new Set(),pairs=new Set();
for(let frame=0;frame<6000;frame++){
 now+=100;run('advanceRoomPlay(.1);advanceFamilyPair(.1);updateRoomMotions();');if(frame%6===0)run('tickRoomLife();tickOtherCatLife();');
 const sample=run("({active:state.roomIdle?.kind||state.roomMotion?.kind||state.familyRest?.key,other:familyCat('second').roomIdle?.kind||familyCat('second').roomMotion?.kind||familyCat('second').familyRest?.key,pair:familyPair?.kind,antic:catAntic?.kind})");
 if(sample.active)actions.add(sample.active);if(sample.other)otherActions.add(sample.other);if(sample.pair)pairs.add(sample.pair);
 quiet=sample.active||sample.other||sample.pair||sample.antic?0:quiet+100;longest=Math.max(longest,quiet);
}
assert(longest<=100,`Longest simultaneous inactivity: ${longest} ms`);assert(actions.size>=4&&otherActions.size>=4,'Both cats keep choosing varied actions');assert(pairs.size>=3,'Shared interactions remain varied');
assert.deepEqual([state.full,state.joy,state.clean,state.energy],[80,80,80,80],'Autonomous animations do not farm or drain care stats');
// v96: chase and ambush are about 15% each (tried first on 12.5% of turns); every other kind about 8.75%.
const scheduledCounts={};run('roomChoiceDecks.delete("both:pair");roomChoiceDecks.delete("both:pair-playful")');for(let i=0;i<400;i++){run("stopRoomMovement(false);stopFamilyPair();for(const {data}of drinkingCats()){data.roomIdle=null;data.roomMotion=null;data.familyRest=null;data.roomNextActivity=Date.now();}catIdle=null;nextRoomActivity=Date.now();nextFamilyPair=Date.now();");assert(run('tickFamilyPair()'));const k=run('familyPair.kind');scheduledCounts[k]=(scheduledCounts[k]||0)+1;}assert.equal(Object.keys(scheduledCounts).length,10,'Every eligible pair behavior still appears');for(const k of ['chase','ambush'])assert(scheduledCounts[k]>=42&&scheduledCounts[k]<=80,`${k} is about 15% (${scheduledCounts[k]}/400)`);for(const [k,n]of Object.entries(scheduledCounts))if(!['chase','ambush'].includes(k))assert(n>=20&&n<=52,`${k} is about 8.75% (${n}/400)`);
run("stopFamilyPair();stopRoomMovement(false);state.sleeping=true;");assert(!run("startRoomIdle('groom')"));
run("familyCat('second').sleeping=true;familyCat('second').roomIdle=null;familyCat('second').roomMotion=null;familyCat('second').roomNextActivity=Date.now()-1;tickOtherCatLife();");assert.equal(run("familyCat('second').roomIdle"),null,'Sleeping companions stay asleep');
run("state.sleeping=false;familyCat('second').sleeping=false;for(const {data}of drinkingCats()){data.roomMotion=null;data.familyRest=null;data.roomIdle=null;}state.decor={...DEFAULT_DECOR,shelf:DECOR_ITEMS.find(i=>i.slot==='shelf'&&i.kind!=='none').id,cushion:'cushion-star',toy:DECOR_ITEMS.find(i=>i.slot==='toy'&&i.kind!=='none').id};roomChoiceDecks.clear();");
for(const id of ['first','second']){const places=new Set(),quiet=new Set();for(let i=0;i<10;i++){places.add(run(`chooseCatRoomActivity('${id}',.95,.5).kind`));}for(const k of ['bed','bed2','furniture','tower2','window','wallShelf','shelf','cushion','toy','yarn'])assert(places.has(k),id+' can autonomously use '+k);for(let i=0;i<7;i++)quiet.add(run(`chooseCatRoomActivity('${id}',.4,.5).kind`));assert.equal(quiet.size,7,id+' sees every quiet action without forced repeated grooming');}
assert(run("roomStayDuration('bed')>=28000"));assert(run("roomStayDuration('window')>=36000"));
console.log('Passed: full action duration, immediate independent handoffs, uninterrupted approaches, ten-minute continuity, varied shared actions including ambush/ballpass, unchanged care stats and sleeping guards.');

export {context,run,state,first,second};
