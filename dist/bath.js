'use strict';
let bathActive=false,bathPointer=null,bathPrevious=null,bathCursor={x:.72,y:.52},bathTouchUntil=0,bathReturnFocus=null;
function bathInProgress(){return state.bath?.active===true;}
function initBathState(){state.bath=NyangBath.normalize(state.bath,true);}
function bathDecor(d){return state.bath?.undressed&&(bathInProgress()||bathActive)?{...d,outfit:'outfit-none',head:'head-none',neck:'neck-none',back:'back-none',face:'face-none'}:d;}
function releaseBathPointer(){if(bathPointer!==null){try{$('#bathStage').releasePointerCapture(bathPointer);}catch(e){}}bathPointer=null;bathPrevious=null;bathTouchUntil=0;}
function startBath(){
 if(bathInProgress()){if(state.bath.mode==='hidden')return catchBathCat();toast('도망친 '+state.name+'를 눌러 목욕을 이어가 주세요.');$('#room').scrollIntoView?.({behavior:'smooth',block:'center'});return;}
 if(bathActive||careMode||churuActive||dentalActive||nailsActive||state.meal||['modal','decorStudio','litterZoom','photoFur'].some(id=>$('#'+id).open)){toast('지금 하던 돌보기를 마친 뒤 목욕해 주세요.');return;}if(!awake())return;
 stopRoomMovement(false);progress();state.bath=NyangBath.fresh();bathReturnFocus=document.activeElement;save();say('목욕 싫어! 나 안 잡힐 거다냥!');renderBathStatus();$('#room').scrollIntoView?.({behavior:'smooth',block:'center'});
}
function catchBathCat(){
 if(!bathInProgress()||bathActive)return false;if(!NyangBath.catchCat(state.bath))return false;
 bathActive=true;bathCursor={x:.72,y:.52};releaseBathPointer();$('#bathZoom').showModal();$('#bathFeedback').textContent=state.bath.escapeUsed?'잡았다! 도망치기 전 진행도 그대로 이어가요.':'옷을 잠깐 벗고, 비누부터 살살 문질러주세요.';if(state.bath.stage===3)rewardBath();renderBath();save();$('#bathStage').focus({preventScroll:true});return true;
}
function rewardBath(){const b=state.bath;if(!b||b.stage!==3||b.rewarded)return;b.rewarded=true;questEvent('bath');progress();const beforeClean=state.clean,beforeJoy=state.joy;state.clean=clamp(state.clean+25);state.joy=clamp(state.joy-10);state.energy=clamp(state.energy-2);enforceLitterCleanliness();earnXp(15);$('#bathFeedback').textContent=`목욕 끝! 청결도 +${Math.round(state.clean-beforeClean)} · 행복도 −${Math.round(beforeJoy-state.joy)}. 방으로 돌아가면 원래 옷을 다시 입어요.`;sound('sparkle');save();}
function closeBath(){
 if(!bathActive)return;releaseBathPointer();bathActive=false;$('#bathZoom').close();
 if(bathInProgress()){NyangBath.pause(state.bath);say('목욕은 잠깐만! 나 좀 쉬고 올게냥!');}else{say('휴… 목욕 끝! 이제 뽀송하다냥.');bathReturnFocus?.focus({preventScroll:true});bathReturnFocus=null;}
 commit();renderBathStatus();
}
function escapeBath(){releaseBathPointer();bathActive=false;$('#bathZoom').close();say(['목욕 싫어! 거품 묻은 채로 도망갈 거다냥!','물 싫어! 축축해도 일단 숨을래냥!','바람 싫어! 여기까지 말리고 도망갈래냥!'][state.bath.stage]);save();renderBathStatus();}
function selectBathTool(tool){const b=state.bath;if(!bathActive||!b?.active||tool!==b.stage)return;b.tool=tool;releaseBathPointer();$('#bathFeedback').textContent=['비누를 들었어요. 고양이 털을 누른 채 쓱쓱 문질러주세요.','물을 골랐어요. 남은 거품 위를 쓱쓱 헹궈주세요.','드라이기를 들었어요. 물방울이 남은 부위를 살살 말려주세요.'][tool];renderBath();save();}
function applyBathStroke(a,b){
 if(!bathActive||!bathInProgress()||document.visibilityState==='hidden'||Math.hypot(b.x-a.x,b.y-a.y)<2)return false;
 const data=state.bath;if(data.tool!==data.stage){$('#bathFeedback').textContent=`옆의 ${NyangBath.TOOLS[data.stage]} 버튼을 눌러 다음 과정을 시작해 주세요.`;return false;}
 const zones=window.nyangBathView?.zones?.()||[],amounts=NyangBath.ZONES.map(()=>0);for(const z of zones)amounts[z.id]=segmentCircleTravel(a,b,z.x,z.y,z.radius)/(z.radius*3.8);
 const tool=data.tool,result=NyangBath.stroke(data,tool,amounts);if(!result.changed)return false;bathTouchUntil=performance.now()+180;sound(['bathsoap','bathwater','bathdry'][tool]);save();
 if(result.escaped){escapeBath();return true;}
 if(result.finished)rewardBath();
 else if(result.advanced)$('#bathFeedback').textContent=`이 과정은 끝났어요! 옆의 ${NyangBath.TOOLS[data.stage]} 버튼을 눌러주세요.`;
 else $('#bathFeedback').textContent=['몽글몽글 거품이 올라와요. 아직 비누칠하지 않은 곳도 문질러주세요.','거품이 씻겨 내려가고 털이 축축해지고 있어요.','남은 물방울을 말리면 털이 다시 보송해져요.'][data.stage];
 renderBath();return true;
}
function renderBathStatus(){
 const b=state.bath,pending=bathInProgress();$('#bathBtn').setAttribute('aria-pressed',String(pending||bathActive));$('#bathBtnText').textContent=pending?'목욕 이어가기':'목욕하기';$('#bathBtnNote').textContent=pending&&!bathActive?'도망친 '+state.name+'를 눌러요':'비누 · 물 · 드라이기';
 if(pending&&!bathActive)$('#moodText').textContent=b.mode==='flee'?'목욕 싫어! 도망치는 '+state.name+'를 눌러 잡아주세요.':state.name+'가 '+(b.hideSpot?.label||'물건')+' 뒤에 숨었어요. 고양이나 목욕 이어가기를 눌러 잡아주세요.';
}
function renderBath(){
 renderBathStatus();const b=state.bath;if(!bathActive||!b)return;
 document.querySelectorAll('[data-bath-tool]').forEach(button=>{const i=Number(button.dataset.bathTool);button.disabled=!b.active||i!==b.stage;button.setAttribute('aria-pressed',String(b.tool===i));button.classList.toggle('finished',i<b.stage);button.querySelector('small').textContent=i<b.stage?'완료':i>b.stage?'이전 과정 먼저':b.tool===i?'누른 채 문지르기':'눌러서 시작';});
 const pct=b.stage>=3?100:Math.round(NyangBath.progress(b)*100);$('#bathFill').style.width=`${pct}%`;$('#bathMeter').setAttribute('aria-valuenow',pct);$('#bathStep').textContent=b.stage>=3?'모두 뽀송해졌어요':`${b.stage+1} / 3 · ${NyangBath.TOOLS[b.stage]} ${pct}%`;
 const key=['soap','water','dry'][b.stage],left=b.stage>=3?[]:b.zones.map((z,i)=>z[key]<1?NyangBath.ZONES[i].name:null).filter(Boolean);$('#bathRemaining').textContent=left.length?`남은 곳: ${left.join(' · ')}`:'모든 부위를 마쳤어요';$('#finishBath').textContent=b.active?'잠깐 쉬기 · 진행 저장':'목욕 끝! 방으로 돌아가기';
}
function initBathControls(){
 $('#bathBtn').addEventListener('click',startBath);$('#closeBath').addEventListener('click',closeBath);$('#finishBath').addEventListener('click',closeBath);$('#bathZoom').addEventListener('cancel',e=>{e.preventDefault();closeBath();});document.querySelectorAll('[data-bath-tool]').forEach(b=>b.addEventListener('click',()=>selectBathTool(Number(b.dataset.bathTool))));
 const stage=$('#bathStage'),position=e=>{const r=stage.getBoundingClientRect();bathCursor={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};};
 stage.addEventListener('pointerdown',e=>{if(!bathActive||bathPointer!==null||e.button!==undefined&&e.button!==0)return;e.preventDefault();bathPointer=e.pointerId;bathPrevious={x:e.clientX,y:e.clientY};position(e);stage.setPointerCapture(e.pointerId);});
 stage.addEventListener('pointermove',e=>{if(!bathActive)return;position(e);if(bathPointer!==e.pointerId||!bathPrevious)return;e.preventDefault();const next={x:e.clientX,y:e.clientY};applyBathStroke(bathPrevious,next);if(bathActive)bathPrevious=next;});for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,e=>{if(bathPointer===e.pointerId)releaseBathPointer();});
 stage.addEventListener('keydown',e=>{if(!bathActive||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const b=state.bath;if(b.stage>=3)return;const key=['soap','water','dry'][b.stage],z=window.nyangBathView?.zones?.().find(z=>b.zones[z.id][key]<1);if(!z)return;const r=stage.getBoundingClientRect();bathCursor={x:(z.x-r.left)/r.width,y:(z.y-r.top)/r.height};applyBathStroke({x:z.x-z.radius,y:z.y},{x:z.x+z.radius,y:z.y});});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){releaseBathPointer();save();}});renderBathStatus();
}
document.addEventListener('DOMContentLoaded',initBathControls);
