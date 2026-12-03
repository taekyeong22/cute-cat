import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import '../dist/audio.js';

const A=NyangAudio,hashes=new Set();
for(const kind of A.effects){
 const samples=A.synthesize(kind,24000);let peak=0,energy=0;
 for(const value of samples){assert(Number.isFinite(value),kind+' has finite samples');peak=Math.max(peak,Math.abs(value));energy+=value*value;}
 assert(peak>.015&&peak<=.681,kind+' is audible and has headroom');
 assert(Math.sqrt(energy/samples.length)>.003,kind+' contains an audible action');
 assert(Math.abs(samples[0])<.001&&Math.abs(samples.at(-1))<.01,kind+' has click-free ends');
 hashes.add(createHash('sha256').update(new Uint8Array(samples.buffer)).digest('hex'));
}
assert.equal(hashes.size,A.effects.length,'Action effects have distinct waveforms');
assert.deepEqual(A.preferences(null,{sound:false,purrSound:false}),{version:1,music:false,effects:false,purr:false,musicVolume:.28,effectsVolume:.65,purrVolume:.70});
assert(A.preferences(null,{sound:false,purrSound:true}).effects,'The old default becomes enabled action sounds');
const restored=A.preferences({music:false,effects:true,purr:false,musicVolume:0,effectsVolume:2});
assert.equal(restored.musicVolume,0);assert.equal(restored.effectsVolume,1);assert(!restored.music);
assert.equal(A.preferences({musicVolume:NaN}).musicVolume,.28);

class Param{constructor(value=0){this.value=value;}setTargetAtTime(value){this.value=value;}}
class Node{constructor(){this.gain=new Param();}connect(destination){this.destination=destination;}disconnect(){this.disconnected=true;}}
class Source extends Node{start(when=0,offset=0){this.started=true;this.offset=offset;}stop(){this.stopped=true;this.onended?.();}}
let constructions=0;
class Context{
 constructor(){constructions++;this.currentTime=10;this.sampleRate=24000;this.state='suspended';this.destination={};this.sources=[];this.suspends=0;}
 createGain(){return new Node();}
 createDynamicsCompressor(){const node=new Node();for(const name of ['threshold','knee','ratio','attack','release'])node[name]=new Param();return node;}
 createBuffer(channels,length,rate){const data=new Float32Array(length);return{duration:length/rate,getChannelData:()=>data};}
 createBufferSource(){const source=new Source();this.sources.push(source);return source;}
 decodeAudioData(){return Promise.resolve({duration:50.526});}
 addEventListener(){}
 resume(){this.state='running';return Promise.resolve();}
 suspend(){this.state='suspended';this.suspends++;return Promise.resolve();}
}
let requests=0;
const engine=A.create({AudioContext:Context,fetch:async url=>{assert(url.endsWith('cozy-room.mp3?v=50'));requests++;return{ok:true,arrayBuffer:async()=>new ArrayBuffer(16)};}}),prefs=A.preferences(null);
engine.configure(prefs);
assert.equal(constructions,0,'Opening the game never creates or starts an audio context');
assert(!engine.play('pet'),'Effects wait for the first user interaction');
await engine.unlock();await engine.whenReady();
const ctx=engine.context(),music=ctx.sources.find(s=>s.loop);
assert.equal(constructions,1);assert.equal(requests,1);assert(music.started&&music.loop,'The original score loops after user activation');
assert(engine.play('brush'));assert(!engine.play('brush'),'Repeated pointer movement cannot flood the sound output');
ctx.currentTime+=.23;assert(engine.play('brush'));
for(const effect of A.effects)engine.play(effect);
assert(ctx.sources.filter(s=>s.started&&!s.loop&&!s.stopped).length<=10,'Concurrent effects have a fixed upper bound');
engine.configure({...prefs,effects:false});
assert(!engine.play('ball'));assert(music.started&&!music.stopped,'Effects and music switches are independent');
assert(ctx.sources.filter(s=>!s.loop).every(s=>s.stopped),'Muting effects stops their current voices too');
assert(engine.output('purr').gain.value>0,'Purring can remain on when action effects are off');
const awakeVolume=engine.output('music').gain.value;
engine.configure(prefs,true);assert(engine.output('music').gain.value<awakeVolume,'Sleeping makes the background music quieter');
ctx.currentTime+=3;engine.setVisible(false);
assert(music.stopped);assert.equal(ctx.suspends,1);assert(!engine.play('pet'),'Hidden tabs are silent');
engine.setVisible(true);await Promise.resolve();await engine.whenReady();
const resumed=ctx.sources.filter(s=>s.loop).at(-1);
assert(resumed.started&&!resumed.stopped);assert(resumed.offset>=3,'Returning to the game continues the music rather than stacking copies');
assert.equal(requests,1,'Showing the game reuses the decoded song');
engine.configure({...prefs,music:false,effects:false,purr:false});
assert(resumed.stopped);assert.equal(engine.output('purr').gain.value,0);
engine.configure(prefs);await engine.whenReady();
assert.equal(ctx.sources.filter(s=>s.loop&&!s.stopped).length,1,'Toggling and renders never start duplicate background loops');

let retry=0;
const failing=A.create({AudioContext:Context,fetch:async()=>{if(++retry===1)throw Error('offline');return{ok:true,arrayBuffer:async()=>new ArrayBuffer(4)};}});
await failing.unlock();await failing.whenReady();assert.equal(failing.getStatus(),'error');assert(failing.play('pat'),'A music download failure does not disable effects');
failing.configure({...prefs,music:false});failing.configure(prefs);await failing.whenReady();assert.equal(failing.getStatus(),'ready');
let release;
const pending=A.create({AudioContext:Context,fetch:()=>new Promise(resolve=>{release=resolve;})});
await pending.unlock();pending.configure({...prefs,music:false});pending.setVisible(false);
release({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)});await pending.whenReady();assert(!pending.context().sources.some(s=>s.loop&&s.started),'A late download cannot restart muted or hidden music');
// Startup preloads even under autoplay blocking; the start screen can unlock it.
const startup=A.create({AudioContext:Context,fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)})});
assert.equal(startup.attemptAutoplay(),false);await startup.whenReady();assert(startup.requiresGesture());assert(!startup.isPlaying());assert(!startup.context().sources.some(s=>s.started),'Blocked autoplay does not play a muted fake song');await startup.unlock();assert(startup.isPlaying(),'The explicit start click plays the already-preloaded music');
class AllowedContext extends Context{constructor(){super();this.state='running';}}
const automatic=A.create({AudioContext:AllowedContext,fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)})});assert(automatic.attemptAutoplay());await automatic.whenReady();assert(automatic.isPlaying(),'Allowed autoplay starts on opening, without any gameplay action');assert(!automatic.requiresGesture());
const userMuted=A.create({AudioContext:Context});userMuted.configure({...prefs,music:false});assert(!userMuted.attemptAutoplay());assert.equal(userMuted.context(),null,'An explicitly muted music preference is retained');
const unsupported=A.create();assert.equal(await unsupported.unlock(),false);assert.equal(unsupported.getStatus(),'unsupported');assert(!unsupported.play('pet'));
console.log('Passed: 30 distinct audible effects; autoplay gate; independent persistent preferences; action throttling; voice limit; original music loop/resume; quiet sleep; complete hidden-tab mute; recovery from load errors and unsupported audio.');
