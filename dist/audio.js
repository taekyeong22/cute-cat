/* Original score and small, locally synthesized action sounds. */
(function(root){
 'use strict';
 const limits={bathsoap:.22,bathwater:.28,bathdry:.35,clip:.18,pet:.30,brush:.21,pat:.16,serve:.7,crunch:.72,lick:.60,squeeze:.32,teeth:.20,scoop:.3,discard:.25,coin:.3,sparkle:.25,play:.4,sleep:.8,wake:.6,ball:.13,card:.1,splash:.35,jump:.3,miss:.25,step:.09,block:.1,chat:.35,place:.2,toy:.25,furniture:.3};
 const durations={pour:.48,kibble:.30,wetfood:.40,bathsoap:.30,bathwater:.38,bathdry:.42,clip:.20,pet:.32,brush:.26,pat:.16,serve:.55,crunch:.22,lick:.21,squeeze:.30,teeth:.28,scoop:.38,discard:.22,coin:.68,sparkle:.48,play:.52,sleep:1.1,wake:.75,ball:.22,card:.15,splash:.42,jump:.30,miss:.30,step:.12,block:.17,chat:.45,place:.21,toy:.28,furniture:.34,note0:.32,note1:.32,note2:.32,note3:.32};
 const bounded=(n,fallback)=>Number.isFinite(n)?Math.max(0,Math.min(1,n)):fallback;
 function preferences(saved,legacy={}){
  const muted=legacy.sound===false&&legacy.purrSound===false;
  return{version:1,music:typeof saved?.music==='boolean'?saved.music:!muted,effects:typeof saved?.effects==='boolean'?saved.effects:!muted,purr:typeof saved?.purr==='boolean'?saved.purr:legacy.purrSound!==false,musicVolume:bounded(saved?.musicVolume,.28),effectsVolume:bounded(saved?.effectsVolume,.65),purrVolume:bounded(saved?.purrVolume,.70)};
 }
 // Warm, breathing purr with audible harmonics for small phone speakers.
 function synthesizePurr(rate=24000){
  const data=new Float32Array(Math.round(rate*4));let seed=1977,low=0,slow=0;
  for(let i=0;i<data.length;i++){
   const t=i/rate,phase=Math.PI*2*t,jitter=.22*Math.sin(phase*.5)+.08*Math.sin(phase*1.75),flutter=.35+.65*((1+Math.sin(phase*26+jitter))*.5)**1.6,breath=.78+.22*Math.sin(phase*.5);
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;const white=seed/4294967296*2-1;
   low+=(1-Math.exp(-Math.PI*2*700/rate))*(white-low);slow+=(1-Math.exp(-Math.PI*2*100/rate))*(low-slow);
   const carrier=.18*Math.sin(phase*52)+.23*Math.sin(phase*104)+.17*Math.sin(phase*156)+.13*Math.sin(phase*208)+.08*Math.sin(phase*260)+.05*Math.sin(phase*312);
   data[i]=(carrier+(low-slow)*.24*Math.sin(Math.PI*i/(data.length-1))**2)*flutter*breath*.5;
  }
  return data;
 }
 function synthesize(kind,rate=24000){
  if(!durations[kind])kind='pet';const duration=durations[kind],out=new Float32Array(Math.ceil(duration*rate));let seed=kind.split('').reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0),71)>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*2-1;
  function tone(at,length,frequency,end=frequency,level=.2,soft=false){
   let phase=0;for(let j=0;j<length*rate;j++){const index=Math.round(at*rate)+j;if(index>=out.length)break;const t=j/rate,q=t/length,f=frequency+(end-frequency)*(1-(1-q)**2);phase+=Math.PI*2*f/rate;const envelope=Math.min(1,t/.008)*Math.min(1,(length-t)/.03)*Math.exp(-t/(soft?length*.65:length*.34));out[index]+=(Math.sin(phase)+(soft?.08:.18)*Math.sin(phase*2.003))*envelope*level;}
  }
  function rustle(at,length,level=.2,brightness=.25,grain=0){
   let low=0,previous=0;for(let j=0;j<length*rate;j++){const index=Math.round(at*rate)+j;if(index>=out.length)break;const t=j/rate,q=t/length,white=random();low+=brightness*(white-low);const value=brightness>.7?white-previous:low;previous=white;const envelope=Math.sin(Math.PI*q)**2*(grain?.30+.70*Math.sin(t*grain*Math.PI)**2:1);out[index]+=value*envelope*level;}
  }
  const notes=(values,step=.10,level=.16)=>values.forEach((m,i)=>tone(i*step,Math.min(.38,duration-i*step),440*2**((m-69)/12),undefined,level,true));
  switch(kind){
   case 'pet':rustle(0,.30,.26,.08);tone(.02,.26,160,135,.08,true);break;
   case 'brush':rustle(0,.24,.32,.58,38);break;
   case 'pat':tone(0,.15,140,75,.40);rustle(0,.07,.12,.4);break;
   case 'serve':for(let i=0;i<4;i++)rustle(i*.075,.12,.20,.66,60);tone(.30,.21,960,940,.16);tone(.30,.20,1430,1400,.07);break;
   case 'pour':rustle(0,.48,.15,.30,0);rustle(.02,.44,.06,.95,0);tone(0,.48,210,240,.04,true);for(let i=0;i<10;i++){const at=.015+i*.045+(random()+1)*.008,f=760+(random()+1)*520;tone(at,.06,f,f*1.45,.06,true);}break;
   case 'kibble':for(let i=0;i<8;i++){const at=i*.032+(random()+1)*.006,f=2300+(random()+1)*800;tone(at,.03,f,f*.9,.13);tone(at,.03,f*1.52,f*1.4,.05);rustle(at,.02,.08,.95);}tone(.24,.05,1250,1180,.04,true);break;
   case 'wetfood':rustle(0,.34,.20,.07,0);tone(.03,.24,175,105,.12,true);tone(.17,.14,300,190,.06,true);rustle(.18,.12,.08,.12,22);break;
   case 'crunch':for(let i=0;i<3;i++)rustle(i*.045,.07,.28,.9);break;
   case 'lick':tone(0,.14,320,520,.16,true);rustle(.07,.12,.17,.15);break;
   case 'squeeze':rustle(0,.27,.20,.48,20);tone(.05,.20,190,270,.07,true);break;
   case 'bathsoap':rustle(0,.26,.16,.40,25);break;
   case 'bathwater':rustle(0,.35,.17,.20,14);tone(.08,.18,650,380,.04,true);break;
   case 'bathdry':rustle(0,.39,.13,.28,50);tone(0,.38,190,185,.06,true);break;
   case 'clip':rustle(0,.06,.24,.8);tone(.01,.12,940,530,.12);break;
   case 'teeth':rustle(0,.23,.20,.78,32);tone(.13,.12,760,1100,.07,true);break;
   case 'scoop':rustle(0,.35,.28,.7,45);tone(.22,.13,230,160,.10);break;
   case 'discard':rustle(0,.19,.24,.45);tone(.06,.15,150,95,.15);break;
   case 'coin':notes([72,76,79,84],.10,.19);break;
   case 'sparkle':notes([79,84,88],.085,.13);break;
   case 'play':notes([60,64,67,72],.08,.17);break;
   case 'sleep':notes([76,72,67,64],.19,.14);break;
   case 'wake':notes([60,64,67,72],.13,.14);break;
   case 'ball':case 'toy':tone(0,duration-.01,230,550,.27,true);tone(.01,.15,110,75,.18);break;
   case 'card':rustle(0,.13,.21,.5);tone(.01,.11,440,390,.10);break;
   case 'splash':rustle(0,.38,.23,.23,16);for(let i=0;i<3;i++)tone(.06+i*.07,.15,380+i*190,250+i*150,.13,true);break;
   case 'jump':tone(0,.28,240,720,.22,true);break;
   case 'miss':tone(0,.28,240,140,.18,true);break;
   case 'step':case 'block':case 'place':tone(0,duration-.01,kind==='block'?210:300,110,.23);rustle(.01,.08,.09,.35);break;
   case 'chat':notes([72,76],.10,.11);break;
   case 'note0':case 'note1':case 'note2':case 'note3':notes([[72,74,76,79][Number(kind.slice(-1))]],.1,.18);break;
   case 'furniture':rustle(0,.30,.25,.10);tone(.04,.22,185,155,.07,true);break;
  }
  let peak=0;for(const value of out)peak=Math.max(peak,Math.abs(value));if(peak>.68)for(let i=0;i<out.length;i++)out[i]*=.68/peak;
  return out;
 }
 function create(options={}){
  let ctx=null,buses=null,prefs=preferences(null),unlocked=false,visible=true,sleeping=false,purring=false,music=null,musicBuffer=null,loading=null,musicOffset=0,musicStarted=0,status='idle',autoplayAttempted=false,stale=false;
  const voices=new Set(),buffers=new Map(),last=new Map(),fetcher=options.fetch||((...args)=>root.fetch(...args)),changed=()=>options.onchange?.(status);
  const active=()=>unlocked&&visible&&ctx?.state==='running';
  function gains(){if(!ctx||!buses)return;const t=ctx.currentTime,duck=purring&&prefs.purr&&prefs.purrVolume>0;for(const [name,value] of Object.entries({music:prefs.music?prefs.musicVolume*(sleeping?.48:1)*(duck?.38:1):0,effects:prefs.effects?prefs.effectsVolume*.68:0,purr:prefs.purr?prefs.purrVolume:0}))buses[name].gain.setTargetAtTime(value,t,name==='music'?.14:.045);}
  function stopMusic(){if(!music)return;const source=music;music=null;musicOffset=(musicOffset+Math.max(0,ctx.currentTime-musicStarted))%musicBuffer.duration;try{source.stop();}catch{}}
  function clearEffects(){for(const voice of voices){try{voice.stop();}catch{}voice.disconnect();}voices.clear();last.clear();}
  function startMusic(){if(!active()||!prefs.music||!musicBuffer||music)return;try{const source=ctx.createBufferSource();source.buffer=musicBuffer;source.loop=true;source.connect(buses.music);musicStarted=ctx.currentTime;source.start(0,musicOffset%musicBuffer.duration);music=source;source.onended=()=>source.disconnect();status='ready';changed();}catch{status='error';changed();}}
  function loadMusic(){
   if(!ctx||!prefs.music)return Promise.resolve();if(musicBuffer){startMusic();return Promise.resolve();}if(loading)return loading;
   status='loading';changed();loading=Promise.resolve().then(()=>fetcher('audio/cozy-room.mp3?v=50')).then(r=>{if(!r.ok)throw Error('AUDIO_LOAD');return r.arrayBuffer();}).then(data=>ctx.decodeAudioData(data)).then(buffer=>{musicBuffer=buffer;status='ready';startMusic();changed();}).catch(()=>{status='error';changed();}).finally(()=>{loading=null;});return loading;
  }
  function ensureContext(){
   if(ctx)return true;
   const Constructor=options.AudioContext||root.AudioContext||root.webkitAudioContext;if(!Constructor){status='unsupported';changed();return false;}
   ctx=new Constructor();const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=18;limiter.ratio.value=4;limiter.attack.value=.012;limiter.release.value=.18;limiter.connect(ctx.destination);buses={};
   for(const name of ['music','effects','purr']){const gain=ctx.createGain();gain.gain.value=0;gain.connect(limiter);buses[name]=gain;}
   const own=ctx;ctx.addEventListener?.('statechange',()=>{if(own!==ctx)return;if(ctx.state==='running'&&autoplayAttempted)unlocked=true;if(active()){gains();loadMusic();}else stopMusic();changed();});return true;
  }
  function attemptAutoplay(){
   if(!prefs.music||prefs.musicVolume===0)return false;autoplayAttempted=true;
   try{if(!ensureContext())return false;unlocked=ctx.state==='running';gains();loadMusic();changed();return unlocked;}catch{status='unsupported';changed();return false;}
  }
  // v127: back from the background, iOS often leaves the context suspended (or silently dead) until a real tap.
  // A tap then rebuilds a context that could not resume by itself, and plays a one-sample silent buffer,
  // which is what iOS needs to let sound out again. The decoded music is kept.
  function rebuild(){stopMusic();clearEffects();const old=ctx;ctx=null;buses=null;buffers.clear();stale=false;try{old?.close?.()?.catch?.(()=>{});}catch{}return ensureContext();}
  function kick(){if(ctx.state==='running')return;try{const source=ctx.createBufferSource();source.buffer=ctx.createBuffer(1,1,ctx.sampleRate);source.connect(ctx.destination);voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect();};source.start(0);}catch{}}
  function unlock(gesture=true){
   unlocked=true;if(!visible)return Promise.resolve(false);
   try{if(gesture&&ctx&&(stale||ctx.state==='closed'))rebuild();if(!ensureContext())return Promise.resolve(false);if(gesture)kick();gains();const resumed=ctx.state==='running'?Promise.resolve():Promise.resolve(ctx.resume());return resumed.then(()=>{if(active()){loadMusic();changed();return true;}return false;}).catch(()=>false);}catch{status='unsupported';changed();return Promise.resolve(false);}
  }

  function configure(value,asleep=false){prefs=preferences(value);sleeping=!!asleep;gains();if(!prefs.effects)clearEffects();if(!prefs.music)stopMusic();else if(active())loadMusic();}
  function play(kind='pet'){
   if(!prefs.effects||!active())return false;if(!durations[kind])kind='pet';const now=ctx.currentTime;
   if(now-(last.get(kind)??-Infinity)<(limits[kind]||.2)||voices.size>=10)return false;last.set(kind,now);
   try{if(!buffers.has(kind)){const samples=synthesize(kind,ctx.sampleRate),buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.getChannelData(0).set(samples);buffers.set(kind,buffer);}const source=ctx.createBufferSource();source.buffer=buffers.get(kind);source.connect(buses.effects);voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect();};source.start();return true;}catch{return false;}
  }
  function setVisible(value){visible=!!value;if(!visible){stopMusic();clearEffects();try{const pending=ctx?.suspend();pending?.catch?.(()=>{});}catch{}}else if(unlocked)unlock(false).then(ok=>{if(!ok&&visible&&ctx&&ctx.state!=='running')stale=true;});}
  return Object.freeze({unlock,attemptAutoplay,requiresGesture:()=>prefs.music&&prefs.musicVolume>0&&status!=='unsupported'&&!!ctx&&ctx.state!=='running',isPlaying:()=>!!music&&active(),configure,play,setVisible,setPurring:value=>{purring=!!value;gains();},context:()=>ctx,output:name=>buses?.[name]||null,whenReady:()=>loading||Promise.resolve(),getStatus:()=>status});
 }
 root.NyangAudio=Object.freeze({create,preferences,synthesize,synthesizePurr,effects:Object.freeze(Object.keys(durations))});
})(globalThis);

let gameAudio=null,audioSettingsFocus=null;
function renderAudioSettings(){
 if(!gameAudio)return;const a=state.audio,on=a.music||a.effects||a.purr,button=$('#soundBtn');
 $('#soundDot').textContent=on?'on':'off';button.setAttribute('aria-label',on?'음악과 효과음 설정, 소리 켜짐':'음악과 효과음 설정, 모두 꺼짐');button.title='음악과 효과음 설정';
 for(const [id,key] of [['musicToggle','music'],['effectsToggle','effects'],['purrToggle','purr']]){const node=$('#'+id);const enabled=a[key]&&(key!=='purr'||a.purrVolume>0);node.setAttribute('aria-pressed',String(enabled));node.textContent=enabled?'켜짐':'꺼짐';}
 for(const [id,key] of [['musicVolume','musicVolume'],['effectsVolume','effectsVolume'],['purrVolume','purrVolume']]){const value=Math.round(a[key]*100),node=$('#'+id);if(document.activeElement!==node)node.value=String(value);$('#'+id+'Value').textContent=`${value}%`;}
 const status=gameAudio.getStatus();$('#audioHint').textContent=status==='unsupported'?'이 브라우저에서는 소리를 지원하지 않아요.':status==='error'?'음악을 불러오지 못했어요. 음악을 껐다 켜면 다시 시도해요.':status==='loading'?'포근한 배경음악을 불러오고 있어요…':'음악은 자동으로 시작해요. 자동 재생이 막히면 시작 화면에서 음악과 함께 시작을 눌러주세요.';
}
function syncGameAudio(){if(!gameAudio)return;state.audio.effects=!!state.sound;state.audio.purr=!!state.purrSound;gameAudio.configure(state.audio,state.sleeping);renderAudioSettings();renderPurrToggle();}
let levelResetArmed=false,levelResetTimer=null;
function renderLevelReset(){const b=$('#resetCatLevel');if(!b)return;if(levelResetArmed)return;const lv=levels();b.textContent=`${state.name} 레벨 초기화`;b.classList.remove('armed');b.disabled=lv<=1&&state.xp<=0;b.title=b.disabled?'이미 Lv. 1이에요':`지금 Lv. ${lv} · 코인과 꾸미기는 그대로예요`;}
function openAudioSettings(){audioSettingsFocus=$('#soundBtn');$('#audioSettings').showModal();renderAudioSettings();clearTimeout(levelResetTimer);levelResetArmed=false;renderLevelReset();$('#musicToggle').focus();}
function closeAudioSettings(){if(!$('#audioSettings').open)return;$('#audioSettings').close();audioSettingsFocus?.focus({preventScroll:true});audioSettingsFocus=null;}
function initGameAudio(){
 state.audio=NyangAudio.preferences(state.audio,state);state.sound=state.audio.effects;state.purrSound=state.audio.purr;
 gameAudio=NyangAudio.create({onchange:()=>{renderAudioSettings();window.NyangBoot?.audioChanged();}});gameAudio.configure(state.audio,state.sleeping);gameAudio.setVisible(document.visibilityState!=='hidden');
 const unlock=()=>{if(window.NyangBoot&&!window.NyangBoot.getState().entered)return;return gameAudio.unlock();};document.addEventListener('pointerdown',unlock,{capture:true,passive:true});document.addEventListener('keydown',e=>{if(!e.repeat&&!e.metaKey&&!e.ctrlKey)unlock();},{capture:true});document.addEventListener('click',unlock,{capture:true,passive:true});for(const type of ['touchend','pointerup'])document.addEventListener(type,unlock,{capture:true,passive:true});
 for(const [id,key] of [['musicToggle','music'],['effectsToggle','effects'],['purrToggle','purr']])$('#'+id).addEventListener('click',()=>{if(key==='purr'){setPurrEnabled(!purrEnabled());save();return;}state.audio[key]=!state.audio[key];state.sound=state.audio.effects;state.purrSound=state.audio.purr;if(!state.purrSound)stopPurr();syncGameAudio();save();gameAudio.unlock();if(key==='effects'&&state.sound)sound('sparkle');});
 for(const [id,key] of [['musicVolume','musicVolume'],['effectsVolume','effectsVolume'],['purrVolume','purrVolume']])$('#'+id).addEventListener('input',e=>{state.audio[key]=Number(e.target.value)/100;if(key==='purrVolume'&&state.audio.purrVolume===0)stopPurr();syncGameAudio();save();});
 // v103: reset the selected cat's level (asks for a second tap within 4 s).
 $('#resetCatLevel').addEventListener('click',()=>{const b=$('#resetCatLevel');if(levels()<=1&&state.xp<=0)return;
  if(!levelResetArmed){levelResetArmed=true;b.textContent='한 번 더 누르면 Lv. 1로';b.classList.add('armed');clearTimeout(levelResetTimer);levelResetTimer=setTimeout(()=>{levelResetArmed=false;renderLevelReset();},4000);return;}
  clearTimeout(levelResetTimer);levelResetArmed=false;const from=levels();state.xp=0;commit();renderLevelReset();
  const note=$('#audioHint');if(note){note.textContent=`${state.name}가 Lv. ${from}에서 Lv. 1 아기 고양이로 돌아갔어요.`;}toast(`${state.name}가 Lv. 1로 돌아갔어요.`);});
 $('#muteAll').addEventListener('click',()=>{Object.assign(state.audio,{music:false,effects:false,purr:false});state.sound=false;state.purrSound=false;stopPurr();syncGameAudio();save();});
 $('#closeAudioSettings').addEventListener('click',closeAudioSettings);$('#audioSettings').addEventListener('cancel',e=>{e.preventDefault();closeAudioSettings();});
 document.addEventListener('visibilitychange',()=>gameAudio.setVisible(document.visibilityState!=='hidden'));window.addEventListener('pagehide',()=>{gameAudio.setVisible(false);stopPurr();});window.addEventListener('pageshow',()=>gameAudio.setVisible(document.visibilityState!=='hidden'));
 renderAudioSettings();
 window.NyangBoot?.connectAudio({engine:gameAudio,silent:()=>{Object.assign(state.audio,{music:false,effects:false,purr:false});state.sound=false;state.purrSound=false;stopPurr();syncGameAudio();save();}});
}
