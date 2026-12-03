import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import '../dist/audio.js';

for(const rate of [24000,44100,48000]){
 const samples=NyangAudio.synthesizePurr(rate);assert.equal(samples.length,rate*4);let energy=0,peak=0,filteredEnergy=0,low=0;
 const alpha=1-Math.exp(-2*Math.PI*150/rate);
 for(const sample of samples){assert(Number.isFinite(sample));peak=Math.max(peak,Math.abs(sample));energy+=sample*sample;low+=alpha*(sample-low);filteredEnergy+=(sample-low)**2;}
 assert(Math.sqrt(energy/samples.length)>.05,'Purr has audible energy');assert(peak<.4,'Purr retains comfortable headroom');
 assert(Math.sqrt(filteredEnergy/energy)>.40,'Audible harmonics remain above phone-speaker bass rolloff');assert(Math.abs(samples[0]-samples.at(-1))<.01,'Loop seam stays smooth');
}
class Param{constructor(value=0){this.value=value;}setTargetAtTime(v){this.value=v;}setValueAtTime(v){this.value=v;}linearRampToValueAtTime(v){this.value=v;}cancelScheduledValues(){}}
class AudioNode{constructor(){this.gain=new Param();}connect(destination){this.destination=destination;return destination;}disconnect(){this.disconnected=true;}}
class Source extends AudioNode{start(){this.started=true;}stop(){this.stopped=true;this.onended?.();}}
class Context{
 constructor(){this.currentTime=1;this.sampleRate=24000;this.state='suspended';this.destination={};this.sources=[];this.resumes=[];}
 createGain(){return new AudioNode();}createDynamicsCompressor(){const n=new AudioNode();for(const key of ['threshold','knee','ratio','attack','release'])n[key]=new Param();return n;}
 createBuffer(c,n,rate){const data=new Float32Array(n);return{duration:n/rate,getChannelData:()=>data};}
 createBufferSource(){const source=new Source();this.sources.push(source);return source;}decodeAudioData(){return Promise.resolve({duration:50});}addEventListener(){}
 resume(){this.state='running';return Promise.resolve();}suspend(){this.state='suspended';return Promise.resolve();}
}
function harness(AudioContext=Context){
 const nodes=new Map(),timers=new Map(),listeners={};let serial=0;
 const node=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',setAttribute(k,v){this[k]=v;}});return nodes.get(id);};
 const document={visibilityState:'visible',activeElement:null,addEventListener(k,fn){listeners[k]=fn;}};
 const context=vm.createContext({document,window:{AudioContext},setTimeout(fn,ms){timers.set(++serial,{fn,ms});return serial;},clearTimeout(id){timers.delete(id);},$:node});
 const run=s=>vm.runInContext(s,context);
 for(const file of ['audio.js','purr.js'])run(fs.readFileSync(new URL('../dist/'+file,import.meta.url),'utf8'));
 context.Context=AudioContext;
 run("let audioCtx=null;const state={audio:NyangAudio.preferences({effects:false,effectsVolume:0}),purrSound:true,sound:false,sleeping:false};gameAudio=NyangAudio.create({AudioContext:Context,fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)})});gameAudio.configure(state.audio);");
 return{run,document,node,timers,listeners,flush:async()=>{for(let i=0;i<8;i++)await Promise.resolve();}};
}
const h=harness(),run=h.run;await run('gameAudio.unlock()');await run('gameAudio.whenReady()');
assert.equal(run('gameAudio.output("effects").gain.value'),0);assert.equal(run('gameAudio.output("purr").gain.value'),.7,'Zero effect volume no longer silences enabled purring');
const music=run('gameAudio.output("music").gain.value');assert(run('pulsePurr()'));assert(run('purrVoice.source.started&&purrVoice.source.loop'));assert.equal(run('purrVoice.gain.destination'),run('gameAudio.output("purr")'));
assert(run('gameAudio.output("music").gain.value')<music*.5,'Purring ducks background music');const first=run('purrVoice.source'),buffer=first.buffer;
for(let i=0;i<50;i++)run('pulsePurr()');assert.equal(run('purrVoice.source'),first,'Repeated strokes sustain a single voice');assert.equal([...h.timers.values()].filter(t=>t.ms===1200).length,1);
h.timers.get([...h.timers.entries()].find(([,t])=>t.ms===1200)[0]).fn();assert(first.stopped);assert.equal(run('purrVoice'),null);assert.equal(run('gameAudio.output("music").gain.value'),music,'Music returns after purr ends');
assert(run('pulsePurr()'));assert.equal(run('purrVoice.source.buffer'),buffer,'New strokes reuse the cached audio');run('setPurrEnabled(false);');assert(!run('pulsePurr()'));assert.equal(h.node('#purrSoundBtn')['aria-pressed'],'false');
run('state.audio.purrVolume=0;setPurrEnabled(true);');assert.equal(run('state.audio.purrVolume'),.70,'Explicitly enabling purr recovers a zero-volume setting');assert.equal(run('state.audio.effectsVolume'),0,'Restoring purr keeps effects quiet');assert.equal(run('state.audio.effects'),false);assert.equal(h.node('#purrSoundBtn')['aria-pressed'],'true');
h.document.visibilityState='hidden';h.listeners.visibilitychange();assert.equal(run('purrVoice'),null);assert(!run('pulsePurr()'),'Hidden pages never start purring');assert.equal(run('gameAudio.output("music").gain.value'),music);
class DelayedContext extends Context{resume(){return new Promise(resolve=>this.resumes.push(resolve));}}
const d=harness(DelayedContext);d.run('gameAudio.attemptAutoplay();pulsePurr();stopPurr();');const delayed=d.run('gameAudio.context()');delayed.state='running';delayed.resumes.forEach(fn=>fn());await d.flush();assert.equal(d.run('purrVoice'),null,'Late audio unlock cannot restart a closed care session');
console.log('Passed: audible mobile-range purr at three sample rates; zero-effects-volume independence; one sustained voice; smooth loop; background duck/recovery; cached replay; mute/restore; hidden-page and delayed-unlock cancellation.');
