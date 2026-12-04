import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
// Opening a care dialog (love, churu, teeth, nails) stops roaming. A cat that had already
// arrived on a cushion/bed/tower must keep that seat, otherwise the 3D scene drops it to
// floor height inside the furniture once the dialog closes.
const noop=()=>{},nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{open:false,textContent:'',hidden:false,classList:{add:noop,remove:noop,contains:()=>false,toggle:noop},setAttribute:noop,style:{setProperty:noop}});return nodes.get(id);};
const state={name:'모찌',full:70,joy:80,clean:80,energy:80,sleeping:false,coins:0,owned:[],quests:{},family:{activeId:'first',extra:{bed:'none',tower:'none'},cats:[{id:'first',data:{}}]}};
const context=vm.createContext({state,document:{hidden:false,addEventListener:noop,querySelector:()=>null},window:{addEventListener:noop},$:node,clearTimeout:noop,careMode:null,churuActive:false,dentalActive:false,nailsActive:false,save:noop,commit:noop,sound:noop,toast:noop,say:noop,clamp:n=>Math.min(100,Math.max(0,n))});
const run=s=>vm.runInContext(s,context);
for(const file of ['decor.js','extras.js','decor-more.js','customize.js','decor-collection.js','room-life.js','room-play.js','family.js'])run(fs.readFileSync(new URL('../dist/'+file,import.meta.url),'utf8'));
run("state.decor={...DEFAULT_DECOR,cushion:'cushion-fish'};initRoomPlayState();");
assert(run('familyRestKeys()').includes('cushion'),'A single cat can rest on the cushion');

const held=()=>run('roomMovement');
// Arrived on a seat (cushion, tower, window, shelves...) → the arrival is kept during care.
for(const kind of ['cushion','furniture','bed','window','wallShelf']){
 run(`roomMovement={kind:'${kind}',arrived:true,facingYaw:0.5,ownerId:'first'};state.roomMotion=roomMovement;state.familyRest=null;stopRoomMovementKeepSeat();`);
 assert.equal(held()?.kind,kind,kind+' seat is kept');assert.equal(state.roomMotion?.kind,kind);assert(run('heldSeat()'));
}

// An existing rest (e.g. after waking on the bed) is kept as well, while the cat is on it.
run("roomMovement=null;state.roomMotion=null;state.roomLocation={position:[0,.4,0]};state.familyRest={key:'bed',shared:false,side:0,facingYaw:0};stopRoomMovementKeepSeat(false);");
assert.equal(state.familyRest?.key,'bed');
// v116: a stale rest left over while the cat is already down on the floor no longer teleports it back up.
run("roomMovement=null;state.roomMotion=null;state.roomLocation={position:[0,.05,0]};state.familyRest={key:'furniture',shared:true,side:1,facingYaw:0};stopRoomMovementKeepSeat(false);");
assert.equal(state.familyRest?.key,'floor','stale rest dropped: it stays on the floor where it is');

// Still walking toward the cushion → stops on the floor as before.
run("state.familyRest=null;state.roomLocation={position:[1.5,.05,.4],logicalPosition:[1.5,0,.4],yaw:.3};roomMovement={kind:'cushion',arrived:false,ownerId:'first'};state.roomMotion=roomMovement;stopRoomMovementKeepSeat();");
assert.equal(held(),null);assert.equal(state.familyRest?.key,'floor','stops on the floor right where it is');assert.deepEqual([...state.familyRest.position],[1.5,0,.4]);

// v116: a floor spot the cat has reached (yarn, toy, rug) is kept too: the cat stays where it was.
run("roomMovement={kind:'yarn',arrived:true,ownerId:'first'};state.roomMotion=roomMovement;nextRoomActivity=Date.now();stopRoomMovementKeepSeat();");
assert.equal(held()?.kind,'yarn');assert.equal(state.familyRest,null);assert(run('nextRoomActivity')>=Date.now()+9000,'floor spot kept for 10 s');
// ...and so is the cat wheel.
run("state.decor.furniture='catwheel';roomMovement={kind:'furniture',arrived:true,ownerId:'first'};state.roomMotion=roomMovement;stopRoomMovementKeepSeat();state.decor.furniture=DEFAULT_DECOR.furniture;");
assert.equal(held()?.kind,'furniture','wheel kept');
// Stopped mid-walk on the floor: no seat, but the 10 s stay still applies so it does not wander off.
run("roomMovement={kind:'toy',arrived:false,ownerId:'first'};state.roomMotion=roomMovement;state.familyRest=null;nextRoomActivity=Date.now();stopRoomMovementKeepSeat();");
assert.equal(held(),null);assert.equal(state.familyRest?.key,'floor');assert(run('popupStayActive()'));
run("state.litter={nextVisit:Infinity,waste:[]};nextRoomActivity=Date.now()+5000;roomMovement=null;state.familyRest=null;var started=false;chooseRoomActivity=()=>{started=true;return{type:'idle',kind:'loaf'}};tickRoomLife();");
assert.equal(run('started'),false,'no new activity during the stay');

// While a care dialog is open the next room activity keeps being postponed, so the cat
// does not hop off the moment the dialog closes.
run("roomMovement={kind:'window',arrived:true,ownerId:'first'};state.roomMotion=roomMovement;nextRoomActivity=Date.now()-60000;careMode='pet';tickRoomLife();");
assert(run('nextRoomActivity')>=Date.now()+9000,'activity postponed during care');assert.equal(held()?.kind,'window');
run('careMode=null;');

// v115: food prep, scooping and the game picker hold the cat as well, not just the four care dialogs.
for(const [label,setup,reset]of [['food prep',"serving={kind:'kibble'};","serving=null;"],['scooping',"$('#litterZoom').open=true;","$('#litterZoom').open=false;"],['game picker',"$('#modal').open=true;","$('#modal').open=false;"]]){
 run(`var serving=null;${setup}roomMovement={kind:'cushion',arrived:true,ownerId:'first'};state.roomMotion=roomMovement;nextRoomActivity=Date.now()-60000;tickRoomLife();`);
 assert(run('nextRoomActivity')>=Date.now()+9000,label+' postpones the next activity');assert.equal(held()?.kind,'cushion',label+' keeps the seat');run(reset);
}

// A kept seat lasts at least 10 s even if the popup closes before the room tick runs.
run("roomMovement={kind:'bed',arrived:true,ownerId:'first'};state.roomMotion=roomMovement;state.familyRest=null;nextRoomActivity=Date.now();stopRoomMovementKeepSeat();");
assert(run('nextRoomActivity')>=Date.now()+9000,'seat kept for 10 s');assert(run('roomMovement.stayUntil')>=Date.now()+9000);
// ...also for a shared rest kept after waking together.
run("roomMovement=null;state.roomMotion=null;state.roomLocation={position:[0,.4,0]};state.familyRest={key:'bed',shared:true,side:-1,facingYaw:0};nextRoomActivity=Date.now();stopRoomMovementKeepSeat();");
assert.equal(state.familyRest?.key,'bed');assert(run('nextRoomActivity')>=Date.now()+9000,'shared rest kept for 10 s');

// Already climbing onto a seat when the popup opens → it finishes the climb and stays.
run("state.familyRest=null;window.nyang3d={catState:()=>({climbing:true,ascending:true})};roomMovement={kind:'shelf',arrived:false,ownerId:'first'};state.roomMotion=roomMovement;stopRoomMovementKeepSeat();window.nyang3d=undefined;");
assert.equal(held()?.kind,'shelf','climbing seat is kept');assert.equal(held()?.arrived,true);
// ...but still walking over to it (approach) → stops where it is.
run("state.familyRest=null;state.roomLocation={position:[1,.05,1]};window.nyang3d={catState:()=>({walking:true,climbing:true,ascending:true,ascentPhase:'approach'})};roomMovement={kind:'furniture',arrived:false,ownerId:'first'};state.roomMotion=roomMovement;stopRoomMovementKeepSeat();window.nyang3d=undefined;");
assert.equal(held(),null,'approach is not a climb');assert.equal(state.familyRest?.key,'floor');
// v116: just landed (the 200 ms arrival timer has not run yet) → the seat is kept, not dropped to the floor.
for(const [kind,y]of [['tower2',1.75],['bed',.39],['furniture',1.2]]){
 run(`state.familyRest=null;state.roomLocation={position:[0,${y},0]};window.nyang3d={catState:()=>({walking:false,climbing:false,supported:true})};roomMovement={kind:'${kind}',arrived:false,ownerId:'first'};state.roomMotion=roomMovement;stopRoomMovementKeepSeat();window.nyang3d=undefined;`);
 assert.equal(held()?.kind,kind,kind+' landing kept');assert.equal(held()?.arrived,true);
}
// ...but a cat hopping down from it is not pulled back up.
run("state.roomLocation={position:[0,.9,0]};window.nyang3d={catState:()=>({walking:true,climbing:true,descending:true})};roomMovement={kind:'bed',arrived:false,ownerId:'first'};state.roomMotion=roomMovement;stopRoomMovementKeepSeat();window.nyang3d=undefined;");
assert.notEqual(held()?.kind,'bed');
// v116: it had just left its seat for something else but is still up there → it stays on the seat.
run("state.roomLocation={position:[0,1.7,0]};roomMovement={kind:'tower2',arrived:true,ownerId:'first'};state.roomMotion=roomMovement;stopRoomMovement(false);roomMovement={kind:'toy',arrived:false,ownerId:'first'};state.roomMotion=roomMovement;stopRoomMovementKeepSeat();");
assert.equal(held()?.kind,'tower2','just-left seat restored');

// v116: up on the wall shelf mid-push → the push pauses up there (no cancel, no hop down), even with no floor bookcase.
run("state.decor.shelf='none';var cancelled=null;roomSceneApi={cancelAntic:stay=>{cancelled=stay;}};roomMovement=null;state.roomMotion=null;state.familyRest=null;state.roomLocation={position:[-2,.9,-1]};catAntic={kind:'push',key:'shelf-book-1',ownerId:'first',elapsed:2.5,impactAt:3.35,duration:7.4};stopRoomMovementKeepSeat();");
assert.equal(run('catAntic?.kind'),'push','push kept');assert.equal(run('cancelled'),null,'no cancel');assert(run('catAntic.heldUntil')>=Date.now()+9000);
// While the popup is open the paused push does not advance past the pre-swipe pose and is not stopped.
run("var drinkingCats=()=>[{id:'first',data:state}],bathInProgress=()=>false,bathActive=false;careMode='pet';for(let i=0;i<40;i++)advanceRoomPlay(.1);");
assert.equal(run('catAntic?.kind'),'push');assert(run('catAntic.elapsed')<=2.6,'frozen before the swipe');
// Once the popup is closed and the stay is over the push carries on.
// A long popup outlasts the first 10 s: the stay counts from closing, not opening.
run("catAntic.heldUntil=Date.now()-1;holdRoomStay();careMode=null;advanceRoomPlay(.1);");assert(run('catAntic.elapsed')<=2.6,'still waiting after a long popup');
run("catAntic.heldUntil=Date.now()-1;popupStayUntil.first=0;advanceRoomPlay(.1);advanceRoomPlay(.1);");
assert(run('catAntic.elapsed')>2.6,'push resumes');run("catAntic=null;");
// On the floor (e.g. still walking to the shelf) a push stops normally with the hop-down cancel.
run("roomMovement=null;state.roomMotion=null;state.roomLocation={position:[-2,.05,-1]};catAntic={kind:'push',key:'shelf-book-1',ownerId:'first',elapsed:1,impactAt:3,duration:7};cancelled=null;stopRoomMovementKeepSeat();roomSceneApi=undefined;");
assert.equal(held(),null);assert.equal(run('cancelled'),false);

// v116, two cats: a popup for one cat does not restart the other cat's timer (that sent it off on a bug
// hunt that dragged the held cat along), and the held cat cannot be recruited into a shared activity.
run("state.family.cats.push({id:'second',data:{name:'두부',energy:80,joy:80,full:80,clean:80,roomNextActivity:Date.now()+20000}});roomMovement={kind:'tower2',arrived:true,ownerId:'first'};state.roomMotion=roomMovement;state.familyRest=null;popupStayUntil.first=0;");
const partnerNext=run("familyCat('second').roomNextActivity");
run("stopRoomMovementKeepSeat();");
assert.equal(run("familyCat('second').roomNextActivity"),partnerNext,'partner timer untouched');
assert.equal(run("familyCanJoinShared('first')"),false,'held cat is not recruited');
assert.equal(run("familyPopupHeld('second')"),false);
assert.equal(run("familyPairReady()"),false,'no pair play with a held cat');
run("popupStayUntil.first=0;");assert.equal(run("familyCanJoinShared('first')"),true,'free again after the stay');
run("state.family.cats.pop();");

// Closing nails or scooping never cuts short the remaining stay (they used to reset it to 1.8 s).
const src=file=>fs.readFileSync(new URL('../dist/'+file,import.meta.url),'utf8');
for(const [file,fn]of [['nails.js','closeNails'],['room-life.js','closeLitterZoom']]){const body=src(file).match(new RegExp('function '+fn+'\\(\\)\\{.*'))[0];assert.doesNotMatch(body,/;nextRoomActivity=Date\.now\(\)\+1800/,fn);assert.match(body,/nextRoomActivity=Math\.max\(nextRoomActivity,/,fn);}

// Every care entry point uses the seat-keeping stop, food prep included.
for(const file of ['care.js','churu.js','dental.js','nails.js','serving.js'])assert.match(src(file),/stopRoomMovementKeepSeat\(/,file);
assert.match(src('serving.js').match(/function openFoodServing\([^]*?showServing\(\)/)[0],/stopRoomMovementKeepSeat\(false\);else stopRoomMovement\(false\);serving=\{kind:food\.id/,'food prep keeps the seat');
console.log('care-keeps-seat ok');
