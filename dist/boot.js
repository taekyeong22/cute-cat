/* Keep the fallback illustration hidden until a complete 3D frame is painted. */
(function(root){
 'use strict';
 let rendered=false,ready=false,entered=false,failed=false,audio=null,starting=false;
 const find=id=>document.getElementById(id),screen=find('bootScreen'),shell=find('gameShell');
 function enter(){if(entered||!ready)return;entered=true;clearTimeout(timeout);document.body.classList.remove('booting');shell.inert=false;shell.removeAttribute('inert');screen.hidden=true;const room=find('room');room.tabIndex=-1;room.focus({preventScroll:true});}
 function refresh(){
  if(entered||failed||!ready)return;
  if(audio?.engine.requiresGesture()){
   find('bootSpinner').hidden=true;find('bootTitle').textContent='오늘도 함께 놀아요';find('bootSubtitle').textContent='방 준비가 끝났어요. 음악과 함께 들어가요.';find('bootActions').hidden=false;
   find('bootStart').disabled=starting;
  }else enter();
 }
 function fail(message='방을 준비하지 못했어요. 다시 불러와 주세요.'){
  if(entered)return;failed=true;find('bootSpinner').hidden=true;find('bootTitle').textContent='작은 방을 불러오는 중 문제가 생겼어요';find('bootSubtitle').textContent=message;find('bootActions').hidden=true;find('bootRetry').hidden=false;
 }
 function sceneReady(){if(rendered)return;rendered=true;requestAnimationFrame(()=>requestAnimationFrame(()=>{ready=true;failed=false;find('bootRetry').hidden=true;refresh();}));}
 function connectAudio(controller){audio=controller;controller.engine.attemptAutoplay();refresh();}
 find('bootStart').addEventListener('click',()=>{
  if(!ready||starting)return;starting=true;refresh();
  const recovery=setTimeout(()=>{if(!entered){starting=false;refresh();}},1500);
  audio.engine.unlock().then(success=>{starting=false;clearTimeout(recovery);if(success)enter();else refresh();});
 });
 find('bootSilent').addEventListener('click',()=>{audio?.silent();enter();});
 find('bootRetry').addEventListener('click',()=>location.reload());
 const timeout=setTimeout(()=>{if(!ready)fail('불러오는 데 시간이 걸리고 있어요. 연결을 확인하고 다시 시도해 주세요.');},25000);
 root.addEventListener('error',event=>{if(!ready&&(event.target?.tagName==='SCRIPT'||event.filename?.includes('.js')))fail();},true);
 root.NyangBoot=Object.freeze({sceneReady,connectAudio,audioChanged:refresh,fail,getState:()=>({rendered,ready,entered,failed,blocked:!!audio?.engine.requiresGesture()})});
})(window);

(function(){
 const editable=target=>!!target?.closest?.('input,textarea,[contenteditable="true"]');
 const preventNative=e=>{if(!editable(e.target)&&e.cancelable)e.preventDefault();};
 for(const kind of ['selectstart','contextmenu','dragstart'])document.addEventListener(kind,preventNative,{passive:false});
 const clearSelection=e=>{if(editable(e.target))return;const s=document.getSelection?.();if(s?.rangeCount&&!s.isCollapsed)s.removeAllRanges();};
 document.addEventListener('touchstart',clearSelection,{passive:true});document.addEventListener('pointerdown',clearSelection);
})();
