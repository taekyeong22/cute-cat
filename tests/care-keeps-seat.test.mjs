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

// Arrived on the cushion → care keeps it seated there.
run("roomMovement={kind:'cushion',arrived:true,facingYaw:0.5,ownerId:'first'};state.roomMotion=roomMovement;state.familyRest=null;stopRoomMovementKeepSeat();");
assert.equal(run('roomMovement'),null);assert.equal(state.roomMotion,null);
assert.equal(state.familyRest?.key,'cushion');assert.equal(state.familyRest.facingYaw,0.5);assert.equal(state.familyRest.shared,false);

// An existing rest (e.g. after waking on the bed) is kept as well.
run("roomMovement=null;state.familyRest={key:'bed',shared:false,side:0,facingYaw:0};stopRoomMovementKeepSeat(false);");
assert.equal(state.familyRest?.key,'bed');

// Still walking toward the cushion → stays on the floor as before.
run("roomMovement={kind:'cushion',arrived:false,ownerId:'first'};state.roomMotion=roomMovement;state.familyRest=null;stopRoomMovementKeepSeat();");
assert.equal(state.familyRest,null);

// Floor-only destinations (yarn, toy) never become a seat.
run("roomMovement={kind:'yarn',arrived:true,ownerId:'first'};state.roomMotion=roomMovement;stopRoomMovementKeepSeat();");
assert.equal(state.familyRest,null);

// Every care entry point uses the seat-keeping stop.
for(const file of ['care.js','churu.js','dental.js','nails.js'])assert.match(fs.readFileSync(new URL('../dist/'+file,import.meta.url),'utf8'),/stopRoomMovementKeepSeat\(/,file);
console.log('care-keeps-seat ok');
