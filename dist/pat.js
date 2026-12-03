'use strict';
const PAT_GOAL=8;
let patCount=0,patLastTap=0,patPulseAt=-10000,patDownPoint=null;
function patHitBounds(){const node=$('#patFallback .pat-rump');return node?node.getBoundingClientRect():$('#zoomStage').getBoundingClientRect();}
function insidePatTarget(x,y){const r=patHitBounds(),dx=(x-r.left-r.width/2)/(r.width*.6),dy=(y-r.top-r.height/2)/(r.height*.65);return dx*dx+dy*dy<=1;}
function tapCatRump(point){
 if(careMode!=='pat'||state.sleeping||!$('#careZoom').open)return false;const now=Date.now();if(now-patLastTap<180)return false;
 patLastTap=now;patPulseAt=performance.now();sound('pat');positionCareTool({clientX:point.x,clientY:point.y});preparePurrAudio();pulsePurr();relaxCat(false);zoomSpark(point,'팡!');
 if(patCount<PAT_GOAL){progress();patCount++;state.joy=clamp(state.joy+1);if(patCount%2===0)earnXp(1);commit();}
 $('#zoomFeedback').textContent=patCount>=PAT_GOAL?'골골골… 오늘도 다정하게 놀아줬다냥 ♡':'살살, 톡톡! 기분 좋게 꼬리가 살랑살랑 ♡';updateCareMeter();return true;
}
function initPatControls(){
 $('#zoomPat').addEventListener('click',()=>careMode==='pat'?stopCareMode():startCareMode('pat'));
 const stage=$('#zoomStage');stage.addEventListener('keydown',e=>{if(careMode!=='pat'||![' ','Enter'].includes(e.key))return;e.preventDefault();if(e.repeat)return;const r=patHitBounds();tapCatRump({x:r.left+r.width*.5,y:r.top+r.height*.5});});
}
document.addEventListener('DOMContentLoaded',initPatControls);
