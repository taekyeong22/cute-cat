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

// An existing rest (e.g. after waking on the bed) is kept as well.
run("roomMovement=null;state.roomMotion=null;state.familyRest={key:'bed',shared:false,side:0,facingYaw:0};stopRoomMovementKeepSeat(false);");
assert.equal(state.familyRest?.key,'bed');

// Still walking toward the cushion → stops on the floor as before.
run("state.familyRest=null;roomMovement={kind:'cushion',arrived:false,ownerId:'first'};state.roomMotion=roomMovement;stopRoomMovementKeepSeat();");
assert.equal(held(),null);assert.equal(state.familyRest,null);

// Floor-only destinations (yarn, toy) never become a seat.
run("roomMovement={kind:'yarn',arrived:true,ownerId:'first'};state.roomMotion=roomMovement;stopRoomMovementKeepSeat();");
assert.equal(held(),null);assert.equal(state.familyRest,null);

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
run("roomMovement=null;state.roomMotion=null;state.familyRest={key:'bed',shared:true,side:-1,facingYaw:0};nextRoomActivity=Date.now();stopRoomMovementKeepSeat();");
assert.equal(state.familyRest?.key,'bed');assert(run('nextRoomActivity')>=Date.now()+9000,'shared rest kept for 10 s');

// Already climbing onto a seat when the popup opens → it finishes the climb and stays.
run("state.familyRest=null;window.nyang3d={catState:()=>({climbing:true})};roomMovement={kind:'shelf',arrived:false,ownerId:'first'};state.roomMotion=roomMovement;stopRoomMovementKeepSeat();window.nyang3d=undefined;");
assert.equal(held()?.kind,'shelf','climbing seat is kept');assert.equal(held()?.arrived,true);

// Up on the bookshelf mid-push → the push is cancelled without the hop down and the cat sits on the shelf.
run("state.decor.shelf='shelf-books';var cancelled=null;roomSceneApi={cancelAntic:stay=>{cancelled=stay;}};roomMovement=null;state.roomMotion=null;state.familyRest=null;state.roomLocation={position:[-2,1.2,-1]};catAntic={kind:'push',key:'shelf-book-1',ownerId:'first',elapsed:1,impactAt:3,duration:7};stopRoomMovementKeepSeat();");
assert.equal(run('catAntic'),null);assert.equal(run('cancelled'),true,'no hop-down animation');assert.equal(held()?.kind,'shelf');assert.equal(held()?.arrived,true);
// On the floor (e.g. still walking to the shelf) a push stops normally with the hop-down cancel.
run("roomMovement=null;state.roomMotion=null;state.roomLocation={position:[-2,.05,-1]};catAntic={kind:'push',key:'shelf-book-1',ownerId:'first',elapsed:1,impactAt:3,duration:7};cancelled=null;stopRoomMovementKeepSeat();roomSceneApi=undefined;");
assert.equal(held(),null);assert.equal(run('cancelled'),false);

// Closing nails or scooping never cuts short the remaining stay (they used to reset it to 1.8 s).
const src=file=>fs.readFileSync(new URL('../dist/'+file,import.meta.url),'utf8');
for(const [file,fn]of [['nails.js','closeNails'],['room-life.js','closeLitterZoom']]){const body=src(file).match(new RegExp('function '+fn+'\\(\\)\\{.*'))[0];assert.doesNotMatch(body,/;nextRoomActivity=Date\.now\(\)\+1800/,fn);assert.match(body,/nextRoomActivity=Math\.max\(nextRoomActivity,/,fn);}

// Every care entry point uses the seat-keeping stop, food prep included.
for(const file of ['care.js','churu.js','dental.js','nails.js','serving.js'])assert.match(src(file),/stopRoomMovementKeepSeat\(/,file);
assert.match(src('serving.js').match(/function openFoodServing\([^]*?showServing\(\)/)[0],/stopRoomMovementKeepSeat\(false\);else stopRoomMovement\(false\);serving=\{kind:food\.id/,'food prep keeps the seat');
console.log('care-keeps-seat ok');
