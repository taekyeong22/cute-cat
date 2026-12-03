'use strict';
let purrVoice=null,purrStopTimer,purrBuffer=null,purrBufferContext=null,purrRequest=0;
function initPurrPreference(){if(typeof state.purrSound!=='boolean')state.purrSound=true;}
function purrEnabled(){return !!state.purrSound&&(state.audio?.purrVolume??.70)>0;}
function renderPurrToggle(){const button=$('#purrSoundBtn');if(button){button.textContent=purrEnabled()?'♫ 골골 소리 켜짐':'♫ 골골 소리 꺼짐';button.setAttribute('aria-pressed',String(purrEnabled()));}}
function preparePurrAudio(){
 if(!purrEnabled()||document.visibilityState==='hidden')return null;
 try{if(gameAudio){gameAudio.unlock();audioCtx=gameAudio.context();}else{const Constructor=window.AudioContext||window.webkitAudioContext;if(!Constructor)return null;audioCtx??=new Constructor();audioCtx.resume()?.catch?.(()=>{});}return audioCtx;}catch(e){return null;}
}
function stopPurr(){
 ++purrRequest;clearTimeout(purrStopTimer);gameAudio?.setPurring(false);const voice=purrVoice;purrVoice=null;if(!voice)return;
 try{const now=voice.ctx.currentTime;voice.gain.gain.cancelScheduledValues(now);voice.gain.gain.setTargetAtTime(0,now,.045);voice.source.stop(now+.2);setTimeout(()=>{voice.source.disconnect();voice.gain.disconnect();},260);}catch(e){}
}
function pulsePurr(){
 if(!purrEnabled()||document.visibilityState==='hidden')return false;
 const ctx=preparePurrAudio();if(!ctx)return false;
 if(ctx.state!=='running'){
  const request=++purrRequest,started=Date.now();
  Promise.resolve(gameAudio?gameAudio.unlock():ctx.resume()).then(()=>{if(request===purrRequest&&ctx.state==='running'&&Date.now()-started<1200)pulsePurr();}).catch(()=>{});return false;
 }
 if(purrVoice?.ctx!==ctx)stopPurr();
 if(!purrVoice){try{
  if(!purrBuffer||purrBufferContext!==ctx){const samples=NyangAudio.synthesizePurr(ctx.sampleRate);purrBuffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);purrBuffer.getChannelData(0).set(samples);purrBufferContext=ctx;}
  const gain=ctx.createGain(),source=ctx.createBufferSource(),now=ctx.currentTime;source.buffer=purrBuffer;source.loop=true;source.connect(gain);gain.connect(gameAudio?.output('purr')||ctx.destination);
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.55,now+.10);source.start(now);purrVoice={ctx,gain,source};
 }catch(e){stopPurr();return false;}}
 gameAudio?.setPurring(true);clearTimeout(purrStopTimer);purrStopTimer=setTimeout(stopPurr,1200);return true;
}
function setPurrEnabled(value){
 state.purrSound=!!value;if(state.audio){state.audio.purr=state.purrSound;if(value&&state.audio.purrVolume===0)state.audio.purrVolume=.70;}
 if(!value)stopPurr();syncGameAudio();renderPurrToggle();if(value)pulsePurr();
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')stopPurr();});
