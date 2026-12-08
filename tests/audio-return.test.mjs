import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../dist/audio.js';

// v127: coming back to the game (iOS) — a context that cannot resume by itself is rebuilt on the next real tap.
class Param{constructor(value=0){this.value=value;}setTargetAtTime(value){this.value=value;}}
class Node{constructor(){this.gain=new Param();}connect(d){this.destination=d;}disconnect(){}}
class Source extends Node{start(when=0,offset=0){this.started=true;this.offset=offset;}stop(){this.stopped=true;this.onended?.();}}
let gesture=false;const made=[];
// Like iOS Safari: resume() only works inside a tap, and once the page was hidden this context stays stuck.
class PhoneContext{
 constructor(){made.push(this);this.currentTime=10;this.sampleRate=48000;this.state='suspended';this.destination={};this.sources=[];this.stuck=false;}
 createGain(){return new Node();}
 createDynamicsCompressor(){const n=new Node();for(const k of ['threshold','knee','ratio','attack','release'])n[k]=new Param();return n;}
 createBuffer(c,length,rate){const data=new Float32Array(length);return{duration:length/rate,getChannelData:()=>data};}
 createBufferSource(){const s=new Source();this.sources.push(s);return s;}
 decodeAudioData(){return Promise.resolve({duration:40});}
 addEventListener(){}
 resume(){if(gesture&&!this.stuck)this.state='running';return Promise.resolve();}
 suspend(){this.state='suspended';this.stuck=true;return Promise.resolve();}
 close(){this.state='closed';this.closed=true;return Promise.resolve();}
}
const A=NyangAudio,fetches=[];
const engine=A.create({AudioContext:PhoneContext,fetch:async url=>{fetches.push(url);return{ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};}});
engine.configure(A.preferences(null));
gesture=true;assert(await engine.unlock());gesture=false;await engine.whenReady();
const first=engine.context();assert(engine.isPlaying(),'Music plays after the first tap');
assert(first.sources.some(s=>!s.loop&&s.started&&s.buffer?.duration===1/48000),'The first tap also plays a silent one-sample buffer for iOS');

// Leave the game, come back: the automatic resume (no tap) cannot bring the sound back.
engine.setVisible(false);assert(!engine.isPlaying());
engine.setVisible(true);await new Promise(r=>setTimeout(r,0));
assert(!engine.isPlaying(),'Without a tap iOS keeps it silent');assert.equal(engine.context(),first);
// The next tap anywhere rebuilds the context and the music continues, reusing the decoded song.
gesture=true;assert(await engine.unlock());gesture=false;await engine.whenReady();
const second=engine.context();assert.notEqual(second,first);assert(first.closed,'The stuck context is closed');
assert(engine.isPlaying(),'Music is back after one tap');assert(engine.play('pet'),'Effects are back too');
assert.equal(fetches.length,1,'The song is not downloaded again');

// A context that resumes normally is kept (no needless rebuild).
class GoodContext extends PhoneContext{suspend(){this.state='suspended';return Promise.resolve();}}
made.length=0;const good=A.create({AudioContext:GoodContext,fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})});good.configure(A.preferences(null));
gesture=true;await good.unlock();gesture=false;await good.whenReady();const kept=good.context();
good.setVisible(false);gesture=true;good.setVisible(true);gesture=false;await new Promise(r=>setTimeout(r,0));await good.whenReady();
assert.equal(good.context(),kept);assert(good.isPlaying(),'A context that can resume keeps playing on return');
gesture=true;await good.unlock();gesture=false;assert.equal(good.context(),kept,'Later taps do not rebuild a healthy context');
assert.equal(made.length,1);

// The game listens for the end of a tap (touchend/pointerup): iOS only counts those as a gesture.
const src=fs.readFileSync(new URL('../dist/audio.js',import.meta.url),'utf8');
assert.match(src,/for\(const type of \['touchend','pointerup'\]\)document\.addEventListener\(type,unlock/);
console.log('Passed: return from background on iOS — silent unlock buffer, rebuild of a stuck context on the next tap, song reused; healthy contexts kept; touchend/pointerup unlock.');
