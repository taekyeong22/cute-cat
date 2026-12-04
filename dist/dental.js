'use strict';
const DENTAL_SPOTS=[[131,164],[141,165],[151,164],[132,178],[141,180],[150,178]];
const TOOTHBRUSH_SVG='<svg viewBox="0 0 150 75" xmlns="http://www.w3.org/2000/svg"><path d="M37 29q20-5 36 8l63 12q9 2 7 10-2 8-11 5L68 48q-16-10-31-3Z" fill="#96b8b6" stroke="#6f9798" stroke-width="2"/><rect x="8" y="14" width="43" height="24" rx="9" fill="#d7e6dd" stroke="#93b5ae" stroke-width="2"/><path d="M14 16V5m7 11V3m7 13V3m7 13V3m7 13V5" stroke="#fffdf0" stroke-width="5"/><path d="M80 45 128 57" stroke="#d3e8dc" stroke-width="4" stroke-linecap="round"/></svg>';
let dentalActive=false,dentalPointer=null,dentalPrevious=null,dentalPlaceholder=null,dentalFocus=null,dentalFoamTimer=null;
function initDentalState(){
 const d=state.dental;
 if(!d||!Array.isArray(d.spots))state.dental={spots:DENTAL_SPOTS.map((_,id)=>({id,progress:0})),completedAt:0};
 else{
  d.spots=d.spots.filter((s,i,a)=>s&&Number.isInteger(s.id)&&DENTAL_SPOTS[s.id]&&Number.isFinite(s.progress)&&a.findIndex(x=>x&&x.id===s.id)===i).map(s=>({id:s.id,progress:Math.max(0,Math.min(1,s.progress))}));
  if(!Number.isFinite(d.completedAt))d.completedAt=0;
 }
}
function soilTeeth(count){
 initDentalState();const d=state.dental;d.spots=d.spots.filter(s=>s.progress<1);
 for(let id=0;id<DENTAL_SPOTS.length&&count>0;id++)if(!d.spots.some(s=>s.id===id)){d.spots.push({id,progress:0});count--;}
 d.completedAt=0;
}
function openDental(){
 if(dentalActive){closeDental();return;}
 if((typeof nailsActive!=='undefined'&&nailsActive)||churuActive||$('#modal').open||$('#decorStudio').open||$('#litterZoom').open)return;
 if(state.meal){toast('식사를 마치면 이를 닦아주세요.');return;}if(!awake())return;
 stopCareMode();stopRoomMovementKeepSeat();progress();initDentalState();
 if(state.dental.completedAt&&Date.now()-state.dental.completedAt>=8*60000)soilTeeth(6);
 dentalFocus=document.activeElement;dentalPlaceholder=document.createElement('span');dentalPlaceholder.hidden=true;$('#catBtn').before(dentalPlaceholder);$('#dentalCatSlot').appendChild($('#catBtn'));
 dentalActive=true;$('#catBtn').disabled=true;$('#catSvg').setAttribute('viewBox',zoomViewBox('pet'));document.body.classList.add('dental-care');$('#dentalZoom').showModal();$('#teethBtn').setAttribute('aria-pressed','true');
 $('#dentalBrush').innerHTML=TOOTHBRUSH_SVG;$('#dentalBrush').style.display='block';$('#dentalBrush').style.left='65%';$('#dentalBrush').style.top='75%';drawDentalDirt();renderDentalMeter();$('#dentalFeedback').textContent=state.dental.spots.some(s=>s.progress<1)?'갈색 이물질 위를 칫솔로 살살 문질러주세요.':'이미 반짝반짝 깨끗해요! 밥이나 간식을 먹으면 다시 돌봐주세요.';$('#dentalStage').focus({preventScroll:true});save();
}
function releaseDental(){
 if(dentalPointer!==null){try{$('#dentalStage').releasePointerCapture(dentalPointer);}catch(e){}}
 dentalPointer=null;dentalPrevious=null;$('#dentalBrush').classList.remove('brushing');
}
function closeDental(){
 if(!dentalActive)return;dentalActive=false;releaseDental();clearTimeout(dentalFoamTimer);$('#dentalFoam').innerHTML='';$('#dentalDirt').innerHTML='';$('#dentalBrush').innerHTML='';$('#dentalBrush').style.display='none';
 if(dentalPlaceholder){dentalPlaceholder.replaceWith($('#catBtn'));dentalPlaceholder=null;}
 $('#catSvg').setAttribute('viewBox','0 0 270 270');document.body.classList.remove('dental-care');$('#dentalZoom').close();$('#teethBtn').setAttribute('aria-pressed','false');commit();dentalFocus?.focus({preventScroll:true});dentalFocus=null;
}
function drawDentalDirt(){
 $('#dentalDirt').innerHTML='';
 for(const s of state.dental.spots){const [x,y]=DENTAL_SPOTS[s.id],node=document.createElementNS('http://www.w3.org/2000/svg','g');node.id=`tooth-dirt-${s.id}`;node.setAttribute('transform',`translate(${x} ${y})`);node.innerHTML='<path d="M-1.8-1.1q1.2-1.8 3-.6t.6 3q-1.8 1.2-3.6-.6Z" fill="#bca576"/><circle cx="-.5" cy="-.5" r=".45" fill="#d8ba76"/>';$('#dentalDirt').appendChild(node);paintDentalSpot(s);}
}
function paintDentalSpot(s){const node=$(`#tooth-dirt-${s.id}`);node.style.opacity=String(1-s.progress);node.style.display=s.progress>=1?'none':'';node.setAttribute('aria-hidden','true');}
function renderDentalMeter(){
 const all=state.dental.spots.length,done=state.dental.spots.filter(s=>s.progress>=1).length,pct=all?done/all*100:100;
 $('#dentalFill').style.width=`${pct}%`;$('#dentalMeter').setAttribute('aria-valuenow',String(Math.round(pct)));$('#dentalCount').textContent=`남은 이물질 ${all-done}곳 · 닦은 곳 ${done} / ${all}곳`;
}
function dentalFoam(id){
 const [x,y]=DENTAL_SPOTS[id];$('#dentalFoam').innerHTML=Array.from({length:7},(_,i)=>`<circle class="tooth-bubble" cx="${x+Math.cos(i*2.4)*(3+i*.65)}" cy="${y+Math.sin(i*2.4)*(3+i*.65)}" r="${1.5+i%3*.45}" fill="#fffef4" stroke="#bedbd8" stroke-width=".5"/>`).join('');
 clearTimeout(dentalFoamTimer);dentalFoamTimer=setTimeout(()=>{$('#dentalFoam').innerHTML='';},650);
}
function scrubDental(a,b){
 if(!dentalActive||document.visibilityState==='hidden'||Math.hypot(b.x-a.x,b.y-a.y)<1)return false;
 let target=null,best=Infinity,geometry=null;
 for(const s of state.dental.spots){if(s.progress>=1)continue;const r=$(`#tooth-dirt-${s.id}`).getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,radius=Math.max(10,Math.min(22,r.width*.8));const distance=pointSegmentDistance(x,y,a,b);if(distance<radius&&distance<best){target=s;best=distance;geometry={x,y,radius};}}
 if(!target)return false;const travel=segmentCircleTravel(a,b,geometry.x,geometry.y,geometry.radius);if(travel<1)return false;
 sound('teeth');target.progress=Math.min(1,target.progress+travel/(geometry.radius*6));if(target.progress>1-1e-8)target.progress=1;paintDentalSpot(target);dentalFoam(target.id);
 $('#dentalFeedback').textContent='치카치카… 거품이 보글보글!';
 if(target.progress>=1){sound('sparkle');progress();const before=state.clean;state.clean=clamp(state.clean+3);enforceLitterCleanliness();const gain=Math.max(0,state.clean-before);$('#dentalFeedback').textContent=`이물질이 쏙! 청결도 +${Math.round(gain)}`;
  if(state.dental.spots.every(s=>s.progress>=1)){state.dental.completedAt=Date.now();$('#dentalFeedback').textContent='모두 닦았어요! 작은 이까지 반짝반짝 ✨';say('아~! 이가 보송보송하다냥 ♡');}
  commit();
 }
 renderDentalMeter();return true;
}
function positionDentalBrush(e){const r=$('#dentalStage').getBoundingClientRect();$('#dentalBrush').style.left=`${e.clientX-r.left}px`;$('#dentalBrush').style.top=`${e.clientY-r.top}px`;}
function initDentalControls(){
 $('#teethBtn').addEventListener('click',openDental);$('#closeDental').addEventListener('click',closeDental);$('#finishDental').addEventListener('click',closeDental);$('#dentalZoom').addEventListener('cancel',e=>{e.preventDefault();closeDental();});
 const stage=$('#dentalStage');stage.addEventListener('pointerdown',e=>{if(!dentalActive||(e.button!==undefined&&e.button!==0)||dentalPointer!==null)return;e.preventDefault();dentalPointer=e.pointerId;dentalPrevious={x:e.clientX,y:e.clientY};stage.setPointerCapture(e.pointerId);positionDentalBrush(e);$('#dentalBrush').classList.add('brushing');});
 stage.addEventListener('pointermove',e=>{if(!dentalActive)return;positionDentalBrush(e);if(dentalPointer!==e.pointerId||!dentalPrevious)return;const current={x:e.clientX,y:e.clientY};scrubDental(dentalPrevious,current);dentalPrevious=current;});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,e=>{if(dentalPointer!==e.pointerId)return;releaseDental();save();});
 stage.addEventListener('keydown',e=>{if(!dentalActive||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const next=state.dental.spots.find(s=>s.progress<1);if(!next)return;const r=$(`#tooth-dirt-${next.id}`).getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,dx=Math.max(10,r.width*.8);positionDentalBrush({clientX:x,clientY:y});scrubDental({x:x-dx,y},{x:x+dx,y});});
 document.addEventListener('visibilitychange',()=>{if(dentalActive){releaseDental();clearTimeout(dentalFoamTimer);$('#dentalFoam').innerHTML='';save();}});
}
document.addEventListener('DOMContentLoaded',initDentalControls);
