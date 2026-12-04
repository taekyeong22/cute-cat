'use strict';
let nailsActive=false,nailPaw=0,nailTool={x:.77,y:.63},nailPointer=null,nailReturnFocus=null,nailLastClip=null;
function initNailState(){state.nails=NyangNails.normalize(state.nails);}
function nailClock(ms){const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;}
function openNails(){
 if(nailsActive){closeNails();return;}if(careMode||churuActive||dentalActive||['modal','decorStudio','litterZoom','photoFur'].some(id=>$('#'+id).open)||state.meal){toast('지금 하던 돌보기를 마친 뒤 손톱을 깎아주세요.');return;}if(!awake())return;
 stopRoomMovementKeepSeat(false);progress();initNailState();nailReturnFocus=document.activeElement;nailsActive=true;nailPointer=null;nailLastClip=null;nailTool={x:.77,y:.63};
 const first=NyangNails.PAWS.findIndex(p=>state.nails.claws.slice(p.offset,p.offset+p.count).some(c=>NyangNails.ready(c)));if(first>=0)nailPaw=first;
 $('#nailZoom').showModal();$('#nailsBtn').setAttribute('aria-pressed','true');$('#nailFeedback').textContent='손톱깎기를 끌어 날 사이에 손톱 끝을 넣고, 손톱깎기를 한 번 더 눌러주세요.';renderNails();$('#nailClipperHandle').focus({preventScroll:true});save();
}
function releaseNailPointer(){if(nailPointer){try{$('#nailClipperHandle').releasePointerCapture(nailPointer.id);}catch(e){}}nailPointer=null;$('#nailClipperHandle').classList.remove('dragging');}
function closeNails(){if(!nailsActive)return;releaseNailPointer();nailsActive=false;$('#nailZoom').close();$('#nailsBtn').setAttribute('aria-pressed','false');window.nyangNailView?.hide?.();nextRoomActivity=Math.max(nextRoomActivity,Date.now()+1800);state.roomNextActivity=nextRoomActivity;commit();nailReturnFocus?.focus({preventScroll:true});nailReturnFocus=null;}
function selectNailPaw(index){if(index<0||index>=NyangNails.PAWS.length)return;releaseNailPointer();nailPaw=index;nailTool={x:.77,y:.63};renderNails();$('#nailFeedback').textContent=`${NyangNails.PAWS[index].name}을 펼쳤어요. 손톱깎기 날 사이에 손톱 끝을 맞춰주세요.`;}
function renderNailAlignment(target){
 const valid=!!target?.valid,cut=$('#nailCutBtn');cut.disabled=!valid;$('#nailClipperHandle').classList.toggle('aligned',valid);
 const text=valid?'날 사이에 맞았어요! 손톱깎기를 눌러 딱 ✂':target&&!target.ready?'이 손톱은 자라는 중이에요':target&&target.cut<NyangNails.MIN_CUT?'분홍 부분은 남기고 끝 쪽으로 옮겨주세요':'손톱 끝을 날 사이에 맞춰주세요';
 if($('#nailAim').textContent!==text)$('#nailAim').textContent=text;
}
function updateNailAlignment(){const geometry=window.nyangNailView?.geometry?.();const target=NyangNails.aim(geometry,state.nails);renderNailAlignment(target);return target;}
function attemptNailClip(){
 if(!nailsActive||document.visibilityState==='hidden'||nailPointer?.dragged)return false;
 const target=updateNailAlignment();if(!target?.valid){$('#nailFeedback').textContent=target&&!target.ready?'이 손톱은 아직 자라고 있어요. 완전히 자라면 다시 깎을 수 있어요.':'손톱의 끝부분이 손톱깎기 날 사이에 오도록 조금 더 움직여주세요.';return false;}
 const now=Date.now();if(!NyangNails.clip(state.nails,target.id,target.cut,now))return false;
 nailLastClip={id:target.id,cut:target.cut,at:performance.now()};sound('clip');progress();state.clean=clamp(state.clean+1);state.joy=clamp(state.joy+.25);enforceLitterCleanliness();earnXp(1);save();renderNails();
 const ready=state.nails.claws.filter(c=>NyangNails.ready(c,now)).length;$('#nailFeedback').textContent=ready?`딱! 맞춘 위치만큼 잘랐어요. 남은 손톱 ${ready}개 · 이 손톱은 20분 동안 자라요.`:'18개 모두 정리했어요! 손톱이 완전히 자라면 다시 깎을 수 있어요.';if(!ready)sound('sparkle');return true;
}
function renderNails(){
 if(!state.nails)return;const now=Date.now(),ready=state.nails.claws.filter(c=>NyangNails.ready(c,now)).length,waits=state.nails.claws.map(c=>NyangNails.remaining(c,now)).filter(n=>n>0),next=waits.length?Math.min(...waits):0;
 $('#nailReadyLabel').textContent=ready?`${ready}개 손질 가능`:`다시 자라는 중 · ${nailClock(next)}`;if(!nailsActive)return;
 $('#nailReadyCount').textContent=`지금 깎을 수 있는 손톱 ${ready} / 18개`;$('#nailRegrow').textContent=next?`다음 손톱까지 ${nailClock(next)}`:'모든 손톱이 다 자랐어요';
 for(const [i,p]of NyangNails.PAWS.entries()){const button=$(`[data-nail-paw="${i}"]`),count=state.nails.claws.slice(p.offset,p.offset+p.count).filter(c=>NyangNails.ready(c,now)).length;button.setAttribute('aria-selected',String(i===nailPaw));button.tabIndex=i===nailPaw?0:-1;button.querySelector('small').textContent=`${count} / ${p.count}`;}
 const paw=NyangNails.PAWS[nailPaw];$('#nailGrowthList').style.setProperty('--nail-digits',paw.count);$('#nailStage').setAttribute('aria-label',`${paw.name}, 손톱 ${paw.count}개. 손톱깎기를 끌어서 날 사이에 손톱 끝을 맞추기`);
 $('#nailGrowthList').innerHTML=state.nails.claws.slice(paw.offset,paw.offset+paw.count).map((c,i)=>{const ms=NyangNails.remaining(c,now),pct=ms?Math.round((1-ms/NyangNails.REGROW_MS)*100):100;return `<span class="nail-growth ${ms?'growing':'grown'}"><b>${i===4?'옆 손톱':`${i+1}번째`}</b><i><em style="width:${pct}%"></em></i><small>${ms?nailClock(ms):'다 자람'}</small></span>`;}).join('');updateNailAlignment();
}
function initNailsControls(){
 initNailState();$('#nailsBtn').addEventListener('click',openNails);$('#closeNails').addEventListener('click',closeNails);$('#finishNails').addEventListener('click',closeNails);$('#nailZoom').addEventListener('cancel',e=>{e.preventDefault();closeNails();});$('#nailCutBtn').addEventListener('click',attemptNailClip);
 document.querySelectorAll('[data-nail-paw]').forEach(button=>button.addEventListener('click',()=>selectNailPaw(Number(button.dataset.nailPaw))));
 $('#nailPaws').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();selectNailPaw(e.key==='Home'?0:e.key==='End'?3:(nailPaw+(e.key==='ArrowLeft'?3:1))%4);$(`[data-nail-paw="${nailPaw}"]`).focus();});
 const handle=$('#nailClipperHandle');handle.addEventListener('pointerdown',e=>{if(!nailsActive||nailPointer||(e.button!==undefined&&e.button!==0))return;e.preventDefault();e.stopPropagation();const r=$('#nailStage').getBoundingClientRect();nailPointer={id:e.pointerId,x:e.clientX,y:e.clientY,toolX:nailTool.x,toolY:nailTool.y,width:r.width,height:r.height,dragged:false};handle.setPointerCapture(e.pointerId);handle.classList.add('dragging');});
 handle.addEventListener('pointermove',e=>{const p=nailPointer;if(!p||p.id!==e.pointerId)return;e.preventDefault();const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.hypot(dx,dy)>5)p.dragged=true;nailTool.x=Math.max(.07,Math.min(.93,p.toolX+dx/p.width));nailTool.y=Math.max(.08,Math.min(.79,p.toolY+dy/p.height));updateNailAlignment();});
 handle.addEventListener('pointerup',e=>{if(nailPointer?.id!==e.pointerId)return;const dragged=nailPointer.dragged;releaseNailPointer();if(!dragged)attemptNailClip();});for(const event of ['pointercancel','lostpointercapture'])handle.addEventListener(event,releaseNailPointer);
 handle.addEventListener('click',e=>{if(e.detail===0&&!nailPointer)attemptNailClip();});
 handle.addEventListener('keydown',e=>{if(!nailsActive)return;if(['Enter',' '].includes(e.key)){e.preventDefault();attemptNailClip();return;}if(!e.key.startsWith('Arrow'))return;e.preventDefault();const r=$('#nailStage').getBoundingClientRect(),px=e.shiftKey?1:6;nailTool.x=Math.max(.07,Math.min(.93,nailTool.x+(e.key==='ArrowLeft'?-px:e.key==='ArrowRight'?px:0)/r.width));nailTool.y=Math.max(.08,Math.min(.79,nailTool.y+(e.key==='ArrowUp'?-px:e.key==='ArrowDown'?px:0)/r.height));updateNailAlignment();});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){releaseNailPointer();save();}else renderNails();});setInterval(renderNails,1000);renderNails();
}
document.addEventListener('DOMContentLoaded',initNailsControls);
