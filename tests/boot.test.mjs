import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const source=fs.readFileSync(new URL('../dist/boot.js',import.meta.url),'utf8');
function page(blocked=false){
 const nodes=new Map(),frames=[],timers=new Map(),classes=new Set(['booting']);let serial=0,reloads=0,unlockCalls=0,silentCalls=0;
 const node=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,disabled:false,inert:true,handlers:{},addEventListener(name,fn){this.handlers[name]=fn;},removeAttribute(name){this[name]=false;},focus(){this.focused=true;}});return nodes.get(id);};
 const document={getElementById:node,addEventListener(){},getSelection:()=>({removeAllRanges(){}}),body:{classList:{remove:name=>classes.delete(name)}}},window={addEventListener(){}};
 vm.runInNewContext(source,{window,document,requestAnimationFrame:fn=>frames.push(fn),setTimeout:fn=>{timers.set(++serial,fn);return serial;},clearTimeout:id=>timers.delete(id),location:{reload:()=>reloads++}});
 const audio={engine:{attemptAutoplay(){},requiresGesture:()=>blocked,unlock:async()=>{unlockCalls++;blocked=false;return true;}},silent(){silentCalls++;blocked=false;}};
 window.NyangBoot.connectAudio(audio);
 return{boot:window.NyangBoot,node,classes,frames,timers,audio,flush(){const f=frames.splice(0);f.forEach(fn=>fn());},get unlocks(){return unlockCalls;},get silents(){return silentCalls;},get reloads(){return reloads;}};
}
const auto=page();assert(auto.classes.has('booting'));auto.boot.sceneReady();assert(auto.classes.has('booting'));auto.flush();assert(auto.classes.has('booting'),'The first frame is not exposed before it can be composited');auto.flush();assert(!auto.classes.has('booting'));assert(auto.node('bootScreen').hidden);assert(!auto.node('gameShell').inert);assert.equal(auto.unlocks,0,'Autoplay-capable browsers enter without a cat action or start click');
const blocked=page(true);blocked.boot.sceneReady();blocked.flush();blocked.flush();assert(blocked.classes.has('booting'));assert(!blocked.node('bootActions').hidden);assert(!blocked.node('bootStart').disabled);blocked.node('bootStart').handlers.click();await Promise.resolve();await Promise.resolve();assert.equal(blocked.unlocks,1);assert(blocked.boot.getState().entered,'One start click unlocks sound and opens the completed room');
const quiet=page(true);quiet.boot.sceneReady();quiet.flush();quiet.flush();quiet.node('bootSilent').handlers.click();assert.equal(quiet.silents,1);assert(quiet.boot.getState().entered);
const failed=page();failed.boot.fail('3D failed');assert(failed.classes.has('booting'));assert(!failed.node('bootRetry').hidden);assert(!failed.boot.getState().entered,'An error never exposes the old 2D room');failed.node('bootRetry').handlers.click();assert.equal(failed.reloads,1);
const timedOut=page();for(const fn of [...timedOut.timers.values()])fn();assert(timedOut.boot.getState().failed);
console.log('Passed: no fallback flash before a composited 3D frame; automatic entry; one-click sound start when blocked; silent entry; error/retry and startup timeout.');
