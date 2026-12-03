import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import '../dist/bath-rules.js';
import {T,createCat} from '../dist/models3d.js';
import {applyRoomRunPose,applyLoafPose} from '../dist/poses3d.js';
import {updateBathCat,bathScreenZones} from '../dist/bath3d.js';
const B=globalThis.NyangBath;
for(const escapeStage of [0,1,2]){
 const rolls=[(escapeStage+.2)/3,.4],bath=B.fresh(()=>rolls.shift());assert.equal(bath.escapeStage,escapeStage);assert.equal(bath.mode,'flee');assert(!bath.undressed);assert(B.catchCat(bath));assert(bath.undressed);let escapes=0;
 for(let stage=0;stage<3;stage++){
  assert.equal(bath.stage,stage);bath.tool=stage;assert(!B.stroke(bath,(stage+1)%3,Array(8).fill(.5)).changed,'Future tools never skip a process');
  for(let pass=0;pass<15&&bath.stage===stage;pass++){
   const result=B.stroke(bath,stage,Array(8).fill(.17));
   if(result.escaped){escapes++;assert.equal(stage,escapeStage);assert.equal(bath.mode,'flee');const before=JSON.stringify(bath.zones),foam=bath.zones.map((_,i)=>B.foam(bath,i)),wet=bath.zones.map((_,i)=>B.wet(bath,i));const loaded=B.normalize(JSON.parse(JSON.stringify(bath)),true);assert.equal(loaded.mode,'hidden');assert.equal(JSON.stringify(loaded.zones),before,'Reload preserves exactly the lather, wetness and drying progress');assert.deepEqual(loaded.zones.map((_,i)=>B.foam(loaded,i)),foam);assert.deepEqual(loaded.zones.map((_,i)=>B.wet(loaded,i)),wet);Object.assign(bath,loaded);assert(B.catchCat(bath));assert.equal(JSON.stringify(bath.zones),before,'Catching never resets the wash');}
  }
 }
 assert.equal(escapes,1,'Only one randomly chosen process contains an extra escape');assert(!bath.active);assert.equal(bath.stage,3);assert(bath.zones.every((_,i)=>B.foam(bath,i)===0&&B.wet(bath,i)===0),'Completion leaves no suds or moisture');
}
const paused=B.fresh(()=>.1);B.catchCat(paused);B.stroke(paused,0,[.1,0,.4,0,0,0,0,0]);const held=JSON.stringify(paused.zones);B.pause(paused);B.catchCat(paused);assert.equal(JSON.stringify(paused.zones),held,'Manual breaks retain partially washed regions');assert(!B.normalize({zones:[]},true));
const context=vm.createContext({document:{addEventListener(){}}});for(const f of ['decor.js','extras.js','decor-more.js','customize.js','decor-collection.js'])vm.runInContext(fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8'),context);const lookup=vm.runInContext('decorItem',context);
for(const level of [1,10,25,40,50])for(const fur of ['fur-cheese','fur-calico','fur-black']){
 const cat=createCat(level,{fur,outfit:'outfit-none'},lookup),c=cat.userData.cat,original=c.head.children[0].material,color=original.color.clone(),bath=B.fresh(()=>.9);cat.scale.setScalar(1);B.catchCat(bath);bath.zones.forEach(z=>{z.soap=1;z.water=.7;z.dry=.2;});updateBathCat(cat,bath,1,true);assert(c.bathVisual.face.visible&&!c.eyes.visible&&!c.sad.visible&&!c.smile.visible,'Bath has its own annoyed expression');assert.notEqual(c.head.children[0].material,original);assert(original.color.equals(color),'Wet shading never mutates shared skin materials');assert(c.head.children[0].material.color.getHex()!==color.getHex(),'Wet fur is visibly darker');assert(c.bathVisual.zones.every(z=>z.foam.visible&&z.drops.visible));
 const camera=new T.OrthographicCamera(-1.16,1.16,1.45,-1.45,.1,30);camera.position.set(0,1.25,6);camera.lookAt(0,1.1,0);camera.updateMatrixWorld(true);const zones=bathScreenZones(cat,camera,{getBoundingClientRect:()=>({left:0,top:0,width:320,height:400})});assert.equal(zones.length,8);assert(zones.every(z=>z.x>0&&z.x<320&&z.y>0&&z.y<400&&z.radius>=16),'All wash regions remain reachable in a narrow portrait view');
 applyRoomRunPose(cat,1,true);updateBathCat(cat,bath,2,true);assert(c.bathVisual.zones.slice(3).every(z=>z.root.parent!==c.torso),'Body effects follow the running skeleton instead of disappearing with the seated torso');applyLoafPose(cat);updateBathCat(cat,bath,3,true);assert(c.bathVisual.zones.some(z=>z.foam.visible),'Hiding retains visible suds');bath.zones.forEach(z=>z.dry=z.water);updateBathCat(cat,bath,4,true);assert(c.head.children[0].material.color.equals(color),'Drying restores the original color');updateBathCat(cat,bath,5,false);assert.equal(c.head.children[0].material,original);assert(!c.bathVisual.face.visible&&c.bathVisual.zones.every(z=>!z.root.visible),'Afterwards no bath overlays leak into other actions');
}
console.log('Passed: random escape in each of the three processes; strict tool order, partial region progress, pause/reload/catch continuation; complete rinse and dry; annoyed face; independent wet materials; portrait hit targets; visible bath effects on running/hiding cats; original material restoration at five ages and three coats.');
