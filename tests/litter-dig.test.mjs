import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T} from '../dist/models3d.js';
import {createBuriedWaste,updateBuriedWaste,litterDigState} from '../dist/litter-sand3d.js';

const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',focus(){},classList:{toggle(){},remove(){}}});return nodes.get(id);};
const state={clean:58,joy:30,coins:100,litter:{waste:[{id:7,spot:0},{id:8,spot:1}],serial:8,cleanDebt:20,nextVisit:Date.now()+60000}};
let saves=0,xp=0;const context=vm.createContext({state,document:{addEventListener(){},visibilityState:'visible'},performance:{now:()=>500},$:node,clamp:n=>Math.max(0,Math.min(100,n)),sound(){},save(){saves++;},commit(){saves++;},earnXp(n){xp+=n;},questEvent(){}});
const run=s=>vm.runInContext(s,context);run(fs.readFileSync(new URL('../dist/room-life.js',import.meta.url),'utf8'));run('renderLitterZoom=()=>{};renderToiletRoom=()=>{};initLitterState();');
assert.equal(state.litter.waste[0].digSteps,3);assert.equal(state.litter.waste[1].digSteps,4);assert(state.litter.waste.every(w=>w.dug===0),'Old waste starts safely buried');
const clean=state.clean;
for(let i=0;i<3;i++){
 assert(!run('pickWaste(7)'),'Covered waste cannot be picked up');assert(run('touchLitterWaste(7)'));assert.equal(state.litter.waste[0].dug,i+1);assert.equal(run('carriedWasteId'),null,'Every dig, including the final dig, needs a separate pickup');assert.equal(state.litter.waste.length,2);assert.equal(state.clean,clean,'Digging alone does not award cleanliness');
}
assert(run('pickWaste(7)'));assert(!run('digLitterWaste(8)'),'A loaded shovel cannot excavate another mound');assert.equal(state.litter.waste[1].dug,0);assert(run('discardCarriedWaste()'));assert.equal(state.litter.waste.length,1);assert.equal(state.clean,clean);assert.equal(state.coins,100,'Partial cleaning has no completion reward');
assert(run('digLitterWaste(8)'));assert(run('digLitterWaste(8)'));const saved=JSON.stringify(state.litter);state.litter=JSON.parse(saved);run('initLitterState();');assert.equal(state.litter.waste[0].dug,2,'Half-dug progress survives reload');assert(!run('pickWaste(8)'));
assert(run('digLitterWaste(8)'));assert(!run('pickWaste(8)'),'The four-tap mound is still covered after three taps');assert(run('digLitterWaste(8)'));assert(!run('digLitterWaste(8)'));assert(run('pickWaste(8)'));assert.equal(state.clean,clean);assert(run('discardCarriedWaste()'));assert.equal(state.litter.waste.length,0);assert.equal(state.clean,clean+20);assert.equal(state.coins,108);assert.equal(xp,5);assert(!run('discardCarriedWaste()'));assert.equal(state.coins,108,'Completion reward is granted once');assert(saves>=8,'Individual digs are saved');
run('addLitterWaste();');assert.equal(state.litter.waste[0].dug,0);assert([3,4].includes(state.litter.waste[0].digSteps));

for(const steps of [3,4]){
 const waste={id:steps===3?1:2,spot:0,digSteps:steps,dug:0},root=createBuriedWaste(null,waste),data=root.userData;
 assert.equal(litterDigState(waste).steps,steps);assert(data.cover.visible&&!data.wasteModel.visible,'A new mound completely hides its waste');
 root.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(data.hit).clone();let previousHeight=1;
 for(let tap=1;tap<=steps;tap++){
  waste.dug=tap;const before=data.reveal;updateBuriedWaste(root,waste,1/60);assert(data.reveal>before&&data.reveal<tap/steps,'Each tap animates the reveal instead of popping');assert(data.grains.visible,'Every dig scatters grains');
  const first=data.grains.children[0].position.clone();updateBuriedWaste(root,waste,1/60);assert(data.grains.children[0].position.distanceTo(first)>.001,'Sand grains visibly move away');
  for(let frame=0;frame<60;frame++)updateBuriedWaste(root,waste,1/60);
  assert(Math.abs(data.reveal-tap/steps)<.001);assert(data.cover.scale.y<previousHeight,'The mound shrinks at every dig');previousHeight=data.cover.scale.y;assert(data.wasteModel.visible);root.updateMatrixWorld(true);assert(new T.Box3().setFromObject(data.hit).equals(bounds),'Moving grains do not move the clickable mound target');
 }
 assert(!data.cover.visible&&data.wasteModel.visible,'The final dig fully exposes the waste');assert(!data.grains.visible,'Finished particles stop rendering');
 const restored=createBuriedWaste(null,{...waste,dug:1});assert.equal(restored.userData.reveal,1/steps,'Opening again shows the saved reveal amount');
 updateBuriedWaste(restored,waste,0,true);assert.equal(restored.userData.reveal,1);assert(!restored.userData.grains.visible,'Reduced motion shows progress without scattering');
}
console.log('Passed: 3/4-tap excavation, separate pickup and disposal, blocked covered pickup, saved partial progress, exact waste count, completion-only cleanliness/reward; animated mound shrink, emerging waste, scattered grains and stable hit bounds.');
