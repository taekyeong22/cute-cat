import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// v123: visiting dogs — schedule (2–3 a day, never the same dog twice in a row, 3–7 minute stays),
// save compatibility, holding/releasing a cat, and the water a dog drinks.
const src=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
function makeContext({now,seed=7,state,extra={}}){
 const clock={now},math=Object.create(Math);math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
 const cards=[],saves={count:0};
 const context=vm.createContext({state,Math:math,Intl,clock,cards,saves,Date:class extends Date{constructor(...a){super(...(a.length?a:[clock.now]));}static now(){return clock.now;}},
  document:{hidden:false,querySelector:()=>null,addEventListener:()=>{}},window:{nyang3d:{catState:()=>({walking:false,pending:false,climbing:false,supported:false})}},
  setTimeout:()=>0,clearTimeout:()=>{},save:()=>{saves.count++;},toast:()=>{},
  familyCount:()=>state.family?.cats.length||1,familyCat:id=>id===state.family?.activeId||!state.family?state:state.family.cats.find(c=>c.id===id).data,activeCatId:()=>state.family?.activeId||'first',
  stopRoomMovement:()=>{state.roomMotion=null;},josa:(w,a,b)=>w+((w.charCodeAt(w.length-1)-0xac00)%28?a:b),...extra});
 vm.runInContext(src('water.js'),context);vm.runInContext(src('dog-visit.js'),context);
 vm.runInContext('showDogVisitCard=(t,s)=>cards.push(t);',context);
 return context;
}
const run=(c,s)=>vm.runInContext(s,c);
const cat=name=>({name,full:80,joy:80,clean:80,energy:80,sleeping:false});

// --- a full simulated week: 2–3 visits per day, alternating dogs, stays of 3–7 minutes --------------
{
 const start=Date.UTC(2026,11,6,15,0,0); // 00:00 in Seoul
 const state={...cat('모찌')},c=makeContext({now:start,state});
 const visits=[];let current=null;
 for(let s=0;s<7*86400;s++){
  c.clock.now=start+s*1000;run(c,'tickDogVisit()');
  const a=state.dogVisit.active;
  if(a&&!current){current={dog:a.dog,start:a.start,until:a.until,day:state.dogVisit.day};visits.push(current);}
  if(!a&&current){current.ended=c.clock.now;current=null;}
 }
 const perDay=new Map();for(const v of visits)perDay.set(v.day,(perDay.get(v.day)||0)+1);
 assert.equal(perDay.size,7,'Dogs visit every day');
 for(const [day,n]of perDay)assert(n>=2&&n<=3,`${day}: ${n} visits, expected 2–3`);
 for(let i=1;i<visits.length;i++)assert.notEqual(visits[i].dog,visits[i-1].dog,'The same dog never visits twice in a row');
 assert.deepEqual(new Set(visits.map(v=>v.dog)),new Set(['meru','jjujju','kong']),'All three dogs take turns');
 for(const v of visits){const stay=v.until-v.start;assert(stay>=180000&&stay<=420000,`Stay ${stay}ms is within 3–7 minutes`);if(v.ended)assert(v.ended-v.until<=28000,'The dog goes home soon after its time is up');}
 assert(c.cards.includes('머루가 놀러왔어요')&&c.cards.includes('쭈쭈가 놀러왔어요')&&c.cards.includes('콩이가 놀러왔어요'),'Arrival cards name each dog');
 assert(c.cards.includes('담에 또 놀러올게요'),'The goodbye card appears');
}

// --- save compatibility: old saves have no dogVisit; broken/expired values are repaired ---------------
{
 const now=Date.UTC(2026,11,6,3,0,0),state={...cat('모찌')},c=makeContext({now,state});
 run(c,'tickDogVisit()');
 const v=state.dogVisit;assert.equal(typeof v,'object');assert(v.planned===2||v.planned===3);assert.equal(v.count,0);assert.equal(v.active,null);
 assert(v.nextAt>=now+120000&&v.nextAt<=now+300000,'The first visit comes a few minutes after opening the game');
 assert.equal(JSON.parse(JSON.stringify(state)).dogVisit.day,v.day,'The visit state serialises with the save');

 const s2={...cat('모찌'),dogVisit:{day:'2026-12-06',planned:9,count:'x',last:'cat',active:{dog:'wolf',until:now+1000}}},c2=makeContext({now,state:s2});
 run(c2,'tickDogVisit()');assert.equal(s2.dogVisit.planned,3);assert.equal(s2.dogVisit.count,0);assert.equal(s2.dogVisit.last,null);assert.equal(s2.dogVisit.active,null);

 const s3={...cat('모찌'),dogVisit:{day:'2026-12-06',planned:2,count:1,last:'kong',nextAt:now+999999,active:{dog:'kong',start:now-60000,until:now+120000}}},c3=makeContext({now,state:s3});
 run(c3,'tickDogVisit()');assert.equal(s3.dogVisit.active.dog,'kong','A visit in progress continues after reloading');assert.equal(run(c3,'dogVisitScene().dog'),'kong');
 const s4={...cat('모찌'),dogVisit:{day:'2026-12-06',planned:2,count:1,last:'kong',active:{dog:'kong',start:now-600000,until:now-1}}},c4=makeContext({now,state:s4});
 run(c4,'tickDogVisit()');assert.equal(s4.dogVisit.active,null,'An expired visit is dropped on load');
}

// --- cats: hold, release, needs always win -------------------------------------------------------------
{
 const now=Date.UTC(2026,11,6,3,0,0),state={...cat('모찌'),family:{activeId:'first',cats:[{id:'first'},{id:'second',data:cat('두부')}]}},c=makeContext({now,state});
 run(c,"tickDogVisit();state.dogVisit.nextAt=0;tickDogVisit();");
 assert(state.dogVisit.active,'A due visit starts');
 const greet=run(c,'dogVisitNextActivity({water:true,rug:true},0)');
 assert.equal(greet.kind,'greet','The dog greets a cat first');assert.equal(greet.catId,'first','The selected cat is preferred');
 assert(run(c,"dogVisitHoldsCat('first')&&dogVisitHoldsAny()"));assert.match(run(c,'dogVisitLine()'),/머루|쭈쭈|콩이/);
 state.meal={type:'dry'};c.clock.now+=1000;run(c,'tickDogVisit()');
 assert(!run(c,"dogVisitHoldsCat('first')"),'Mealtime releases the cat at once');assert(state.roomNextActivity>c.clock.now,'The released cat resumes its own life shortly');
 delete state.meal;
 // Waiting for the dog: only a cat on the floor waits; one up on furniture keeps its routine (and so comes back down).
 run(c,'dogVisitRuntime.ownUntil=0');assert(run(c,"dogVisitWaitsFor('first')"),'A free floor cat waits for the dog');
 c.window.nyang3d.catState=()=>({walking:false,pending:false,climbing:false,supported:true});assert(!run(c,"dogVisitWaitsFor('first')"),'A cat on furniture is not frozen there');
 c.window.nyang3d.catState=()=>({walking:false,pending:false,climbing:false,supported:false});assert(!run(c,"dogVisitWaitsFor('second')"),'Only one partner waits');
 // v133: with a free cat about nine choices in ten are together; a cat resting on the floor can be asked; and
 // when every cat is up on furniture the dog calls one down, but not one the player has just sent there.
 {let together=0;for(let i=0;i<1000;i++)if(run(c,`chooseDogActivity({water:true,rug:true,house:true,tower:true,toy:true},${(i+.5)/1000},['first'],[])`).together)together++;assert(together>=850,`The dog mostly plays with a cat (${together}/1000)`);}
 {const hold=c.dogVisitRuntime,keep=state.familyRest;run(c,'dogVisitRuntime.hold=null');state.familyRest={key:'floor',position:[0,0,1]};assert(run(c,"dogCatFree('first')"),'A cat resting on the floor may be asked');state.familyRest={key:'bed'};assert(!run(c,"dogCatFree('first')"));
  c.sent=[];run(c,"sendCatToRug=(id,tag)=>sent.push(id+':'+tag)");const second=state.family.cats[1].data;second.familyRest={key:'bed2'};c.window.nyang3d.catState=()=>({climbing:false,supported:true});
  assert.equal(run(c,'dogVisitCallCat()'),'first');assert.deepEqual([...c.sent],['first:dog']);
  state.roomMotion={kind:'bed',automatic:false};state.roomNextActivity=c.clock.now+20000;assert.equal(run(c,'dogVisitCallCat()'),'second','A cat the player just seated is left alone');
  run(c,'dogVisitRuntime.ownUntil=clock.now+5000');assert.equal(run(c,'dogVisitCallCat()'),null,'Cats get a short break first');
  run(c,'dogVisitRuntime.ownUntil=0;nextFamilyPair=0');assert(run(c,'dogVisitTakesTurn(clock.now,.1)')&&run(c,'nextFamilyPair')>c.clock.now);assert(!run(c,'dogVisitTakesTurn(clock.now,.9)'),'Cats still play with each other now and then');
  state.roomMotion=null;state.familyRest=keep;delete second.familyRest;delete state.roomNextActivity;c.window.nyang3d.catState=()=>({walking:false,pending:false,climbing:false,supported:false});}
 const kinds=new Set();for(let i=0;i<200;i++){const a=run(c,`dogVisitNextActivity({water:true,rug:true,house:true,tower:true,toy:true},${(i*.618)%1})`);kinds.add(a.kind);
  if(a.together)assert(run(c,`dogVisitHoldsCat('${a.catId}')`),'Together activities hold their cat');run(c,'dogVisitActivityDone()');assert(!run(c,'dogVisitHoldsAny()'));}
 for(const k of ['chase','roll','groom','punch','nap','bounce','boop','lick','tailSwat','knead','toyTogether','water','rugRoll','sniffHouse','sniffTower','toy','wander'])assert(kinds.has(k),`${k} happens`);
 for(let i=0;i<120;i++){const a=run(c,`dogVisitNextActivity({water:false,rug:true},${(i*.618)%1})`);assert.notEqual(a.kind,'toyTogether','Without a toy there is no toy play together');run(c,'dogVisitActivityDone()');}
 state.sleeping=true;state.family.cats[1].data.sleeping=true;
 const join=run(c,'dogVisitNextActivity({rug:true},0)');assert(['napJoin','water','rugRoll','wander'].includes(join.kind)&&!join.together,'Sleeping cats are never pulled into play');run(c,'dogVisitActivityDone()');
 run(c,"dogVisitRuntime.greeted=false");const nap=run(c,'dogVisitNextActivity({},0)');assert.equal(nap.kind,'napJoin','With every cat asleep the dog curls up beside one');
}

// --- water: the dog's sip lowers the bowl and keeps the cats from drinking at the same time ------------
{
 const now=Date.UTC(2026,11,6,3,0,0),state={...cat('모찌'),waterBowl:{amount:.5}},c=makeContext({now,state});
 run(c,"tickDogVisit();state.dogVisit.nextAt=0;tickDogVisit();dogVisitRuntime.greeted=true;dogVisitRuntime.lastKind='x';");
 let a;for(let r=0;r<1&&(!a||a.kind!=='water');r+=.01){if(a)run(c,'dogVisitActivityDone();dogVisitRuntime.lastKind="x";dogVisitRuntime.sips=0;');a=run(c,`dogVisitNextActivity({water:true},${r})`);}
 assert.equal(a.kind,'water');assert(run(c,'dogVisitDrinking()&&waterBowlOccupied()'),'The bowl is busy while the dog drinks');
 assert(!run(c,'canDrinkAutomatically(state)'),'A cat does not walk into the dog at the bowl');
 run(c,'dogDrinkWater(DOG_WATER_SIP);dogVisitActivityDone()');
 assert(Math.abs(state.waterBowl.amount-.42)<1e-9,'One sip lowers the water');assert(!run(c,'dogVisitDrinking()'));
 state.waterBowl.amount=.05;run(c,'dogDrinkWater(DOG_WATER_SIP)');assert.equal(state.waterBowl.amount,0,'Water never goes below empty');
 run(c,"dogVisitRuntime.lastKind='x';dogVisitRuntime.sips=0;");for(let r=0;r<1;r+=.05){const b=run(c,`dogVisitNextActivity({water:true},${r})`);assert.notEqual(b?.kind,'water','An empty bowl is not offered');run(c,'dogVisitActivityDone();dogVisitRuntime.lastKind="x";');}
}

// --- the room life and family play stand aside while a dog holds a cat --------------------------------
{
 const html=src('index.html'),order=['water.js','family.js','dog-visit.js','game.js'].map(f=>html.indexOf('"'+f+'?v='));
 assert(order.every(i=>i>0)&&order[2]<order[3],'dog-visit.js loads before game.js');{const build=html.match(/name="nyang-build" content="(\d+)"/)[1];assert.equal(html.match(/scene3d\.js\?v=(\d+)/)[1],build,'scene3d.js is refreshed with the build');assert.equal(html.match(/dog-visit\.js\?v=(\d+)/)[1],build,'dog-visit.js is refreshed with the build');}
 assert.match(src('room-life.js'),/dogVisitHoldsCat\(activeCatId\(\)\)/,'roomLifeBusy respects the dog');assert.match(src('family.js'),/dogVisitHoldsAny\(\)/,'Family play waits for the dog');
 assert.match(src('scene3d.js'),/dogGraphics\?\.catFrame\(id\)/,'The held cat follows the dog play frame');
 assert.match(src('dogs3d.js'),/familyGroomGap\(\[cat\]\)/,'Dog play spacing uses the cat\'s real face length');
}
console.log('dog visit tests passed');
// v133: this check once hid behind a comment, and the room froze when no spot beside the toy was free.
assert.match(src('dogs3d.js'),/\n\s*if\(!cg\)return null;/,'A dog without a spot for the cat picks something else');
