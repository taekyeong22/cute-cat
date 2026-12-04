'use strict';
let churuActive=false,churuPlaceholder=null,churuFocus=null,churuPointer=null,churuLastY=0,churuTimer=null,churuLastTick=0;
function initChuruState(){
 const t=state.churu;
 if(!t||!Number.isFinite(t.dispensed)||!Number.isFinite(t.consumed))state.churu={dispensed:0,consumed:0,rewarded:false};
 else{t.dispensed=Math.max(0,Math.min(1,t.dispensed));t.consumed=Math.max(0,Math.min(t.dispensed,t.consumed));t.rewarded=t.rewarded===true;}
}
function positionChuru(){
 if(!churuActive)return;
 const stage=$('#churuStage'),r=stage.getBoundingClientRect(),matrix=$('#headTouch').getScreenCTM?.(),stickHeight=Math.min(160,r.height*.42);
 $('#churuStick').style.width=`${stickHeight*100/260}px`;$('#churuStick').style.height=`${stickHeight}px`;
 if(matrix){const x=matrix.a*141+matrix.c*172+matrix.e-r.left,y=matrix.b*141+matrix.d*172+matrix.f-r.top;$('#churuStick').style.left=`${x}px`;$('#churuStick').style.top=`${y-stickHeight*20/260}px`;}
 else{$('#churuStick').style.left='50%';$('#churuStick').style.top='57%';}
}
function openChuru(){
 if(churuActive){closeChuru();return;}if((typeof dentalActive!=='undefined'&&dentalActive)||(typeof nailsActive!=='undefined'&&nailsActive))return;
 if(state.meal){toast('밥을 다 먹으면 츄르를 줄 수 있어요.');return;}
 if(!awake())return;
 if($('#modal').open||$('#decorStudio').open||$('#litterZoom').open)return;
 stopCareMode();stopRoomMovementKeepSeat();progress();initChuruState();
 if(state.churu.rewarded)state.churu={dispensed:0,consumed:0,rewarded:false};
 churuFocus=document.activeElement;churuPlaceholder=document.createElement('span');churuPlaceholder.hidden=true;$('#catBtn').before(churuPlaceholder);$('#churuCatSlot').appendChild($('#catBtn'));
 churuActive=true;$('#catBtn').disabled=true;$('#catSvg').setAttribute('viewBox',zoomViewBox('pet'));document.body.classList.add('churu-care');$('#churuZoom').showModal();$('#churuBtn').setAttribute('aria-pressed','true');
 churuLastTick=Date.now();churuTimer=setInterval(tickChuru,50);renderChuru();positionChuru();$('#churuStick').focus({preventScroll:true});save();
}
function releaseChuruPointer(){
 if(churuPointer!==null){try{$('#churuStick').releasePointerCapture(churuPointer);}catch(e){}}
 churuPointer=null;$('#churuStick').classList.remove('squeezing');
}
function closeChuru(){
 if(!churuActive)return;
 churuActive=false;clearInterval(churuTimer);churuTimer=null;releaseChuruPointer();$('#churuZoom').classList.remove('is-licking');
 if(churuPlaceholder){churuPlaceholder.replaceWith($('#catBtn'));churuPlaceholder=null;}
 $('#catSvg').setAttribute('viewBox','0 0 270 270');document.body.classList.remove('churu-care');$('#churuZoom').close();$('#churuBtn').setAttribute('aria-pressed','false');commit();churuFocus?.focus({preventScroll:true});churuFocus=null;
}
function dispenseChuru(pixels){
 if(!churuActive||document.visibilityState==='hidden'||state.churu.rewarded||pixels<=0)return;
 const t=state.churu,scale=Math.max(200,$('#churuStage').getBoundingClientRect().height);
 // Only upward travel squeezes the packet. Limit the food waiting at its opening.
 const amount=Math.min(pixels/scale,Math.max(0,.25-(t.dispensed-t.consumed)),1-t.dispensed);
 if(amount>0)sound('squeeze');t.dispensed=Math.min(1,t.dispensed+Math.max(0,amount));if(t.dispensed>1-1e-8)t.dispensed=1;
 renderChuru();
}
function tickChuru(){
 const now=Date.now(),dt=Math.max(0,Math.min(100,now-churuLastTick))/1000;churuLastTick=now;
 if(!churuActive||document.visibilityState==='hidden'||state.churu.rewarded)return;
 const t=state.churu,pending=t.dispensed-t.consumed;
 if(pending>0){sound('lick');t.consumed=Math.min(t.dispensed,t.consumed+dt*.2);if(t.dispensed===1&&t.consumed>1-1e-8)t.consumed=1;}
 if(t.consumed>=1&&!t.rewarded){
  t.rewarded=true;questEvent('churu');sound('sparkle');if(typeof soilTeeth==='function')soilTeeth(1);progress();const gain=Math.min(8,100-state.full);state.full=clamp(state.full+8);state.joy=clamp(state.joy+4);commit();
  $('#churuFeedback').textContent=`한 개 뚝딱! 포만감 +${Math.round(gain)} · 행복도 +4 ♡`;say('츄르 맛있다냥! 입맛을 쩝쩝 ♡');save();
 }
 renderChuru();
}
function renderChuru(){
 if(!churuActive)return;const t=state.churu,pending=Math.max(0,t.dispensed-t.consumed),licking=pending>.0001&&!t.rewarded&&document.visibilityState!=='hidden';
 $('#churuZoom').classList.toggle('is-licking',licking);$('#churuPaste').style.transform=`scaleY(${Math.min(1.15,.15+pending/.25)})`;
 $('#churuPaste').style.opacity=pending>0?'1':'0';$('#churuFill').style.width=`${t.consumed*100}%`;
 const eaten=Math.floor(t.consumed*100),left=Math.ceil((1-t.dispensed)*100);
 $('#churuCount').textContent=`먹은 츄르 ${eaten}% · 스틱 안 ${left}%`;
 $('#churuMeter').setAttribute('aria-valuenow',String(eaten));$('#churuStick').setAttribute('aria-valuenow',String(Math.round(t.dispensed*100)));$('#churuStick').setAttribute('aria-valuetext',`스틱 안 ${left}% 남음`);
 $('#churuStick').setAttribute('aria-disabled',String(t.rewarded));$('#anotherChuru').hidden=!t.rewarded;
 if(!t.rewarded){const text=licking?'낼름낼름… 올라온 츄르를 먹고 있어요 ♡':t.dispensed>=1?'마지막 한 입까지 냠냠…':'스틱을 위로 쭉 밀어 츄르를 올려주세요.';if($('#churuFeedback').textContent!==text)$('#churuFeedback').textContent=text;}
 positionChuru();
}
function initChuruControls(){
 $('#churuBtn').addEventListener('click',openChuru);$('#closeChuru').addEventListener('click',closeChuru);$('#finishChuru').addEventListener('click',closeChuru);
 $('#churuZoom').addEventListener('cancel',e=>{e.preventDefault();closeChuru();});
 $('#anotherChuru').addEventListener('click',()=>{if(!churuActive||!state.churu.rewarded)return;state.churu={dispensed:0,consumed:0,rewarded:false};renderChuru();save();$('#churuStick').focus();});
 const stick=$('#churuStick');stick.addEventListener('pointerdown',e=>{if(!churuActive||state.churu.rewarded||(e.button!==undefined&&e.button!==0)||churuPointer!==null)return;e.preventDefault();churuPointer=e.pointerId;churuLastY=e.clientY;stick.setPointerCapture(e.pointerId);stick.classList.add('squeezing');});
 stick.addEventListener('pointermove',e=>{if(churuPointer!==e.pointerId)return;const delta=churuLastY-e.clientY;churuLastY=e.clientY;dispenseChuru(Math.min(80,Math.max(0,delta)));});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(name,e=>{if(churuPointer!==e.pointerId)return;releaseChuruPointer();save();});
 stick.addEventListener('keydown',e=>{if(e.key!=='ArrowUp')return;e.preventDefault();dispenseChuru(35);save();});
 window.addEventListener('resize',positionChuru);document.addEventListener('visibilitychange',()=>{churuLastTick=Date.now();if(churuActive){releaseChuruPointer();renderChuru();save();}});
}
document.addEventListener('DOMContentLoaded',initChuruControls);
