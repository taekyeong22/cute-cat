import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
let saved;
const state={coins:1000,owned:[],theme:'sage'},context=vm.createContext({document:{addEventListener(){}},state,storageOK:true,commit(){saved=JSON.stringify(state);},render(){},toast(){},sound(){},$(){return {focus(){},textContent:''};}});
for(const file of ['decor.js','extras.js','decor-more.js','customize.js'])new vm.Script(fs.readFileSync(new URL('../dist/'+file,import.meta.url),'utf8')).runInContext(context);
const run=code=>vm.runInContext(code,context);
run('renderDecorRoom=()=>{};renderDecorCatalog=()=>{};initDecorState();');
for(const id of ['cushion-moon','outfit-hoodie','neck-bow','furniture-sofa','furniture-scratcher']){
 const before={...state.decor},item=run(`decorItem('${id}')`);assert(run(`applyDecorSelection(decorItem('${id}'),!ownsDecor(decorItem('${id}')))`));
 for(const slot of Object.keys(before))if(slot!==item.slot)assert.equal(state.decor[slot],before[slot],'Selecting one slot preserves every other slot');
}
const equipped={...state.decor};run("selectDecor('wall-cream');");
for(const slot of ['cushion','outfit','neck','furniture'])assert.equal(state.decor[slot],equipped[slot]);
state.decor=JSON.parse(saved).decor;run('initDecorState();');
for(const slot of ['cushion','outfit','neck','furniture'])assert.equal(state.decor[slot],equipped[slot],'Saved equipment survives normalization on reload');
const money=state.coins,oldWall=state.decor.wall;run('storageOK=false;');assert(!run("applyDecorSelection(decorItem('wall-rose'),true)"));assert.equal(state.coins,money);assert.equal(state.decor.wall,oldWall,'Failed persistence retains the prior appearance');
run("storageOK=true;selectDecor('cushion-none');selectDecor('outfit-none');initDecorState();");assert.equal(state.decor.cushion,'cushion-none');assert.equal(state.decor.outfit,'outfit-none');assert(state.owned.includes('cushion-moon'));assert(state.owned.includes('outfit-hoodie'),'Removing an item retains ownership');
console.log('Passed: independent equipment slots, persistence/reload, purchase rollback, explicit removal and retained ownership.');
