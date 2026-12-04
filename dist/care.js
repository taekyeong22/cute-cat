'use strict';
const CARE_TOOL_ART={
 pet:`<svg viewBox="0 0 100 110" xmlns="http://www.w3.org/2000/svg"><path d="M35 94 17 70q-5-9 2-13 6-3 15 10L25 33q-2-10 5-12 7-2 10 9l6 25-6-40q-1-9 6-10 8-1 9 8l6 38-2-35q0-9 7-9 7 0 8 9l2 36 3-23q1-9 8-8 7 2 5 11l-5 49q-2 18-14 24l-3 9-32-1Z" fill="#f2ceb0" stroke="#b98e70" stroke-width="2.5" stroke-linejoin="round"/><path d="m37 64 11 13m15-19q-13 7-11 25m23-4-5 10" fill="none" stroke="#d2a588" stroke-width="2.5" stroke-linecap="round"/><path d="m35 100 36 1-1 9H36Z" fill="#9fac89" stroke="#7d906c" stroke-width="2"/><path d="M11 28 5 20m8 20H3m11 12-8 4" stroke="#c6b37e" stroke-width="3" stroke-linecap="round"/></svg>`,
 kiss:`<svg viewBox="0 0 100 65" xmlns="http://www.w3.org/2000/svg"><path d="M5 32Q21 7 36 13L50 21 64 13Q79 7 95 32 69 62 50 57 31 62 5 32Z" fill="#d98f91" stroke="#b6757b" stroke-width="2"/><path d="M5 32Q30 39 50 30 70 39 95 32" fill="none" stroke="#a66b74" stroke-width="3"/><path d="M24 24Q31 18 39 22M33 45Q49 51 65 44" fill="none" stroke="#f0b7b4" stroke-width="3" stroke-linecap="round"/></svg>`,
 brush:`<svg viewBox="0 0 100 115" xmlns="http://www.w3.org/2000/svg"><g transform="rotate(-24 50 55)"><rect x="42" y="61" width="17" height="45" rx="8" fill="#c29473" stroke="#9d7557" stroke-width="2.5"/><path d="M50 80v18" stroke="#e5bea0" stroke-width="3" stroke-linecap="round"/><rect x="21" y="7" width="59" height="64" rx="23" fill="#9faf98" stroke="#72866e" stroke-width="2.5"/><rect x="28" y="14" width="45" height="49" rx="17" fill="#d9c3a5"/><g stroke="#99866e" stroke-width="2.5" stroke-linecap="round"><path d="M37 23v6m13-6v6m13-6v6M35 37v6m15-6v6m15-6v6M38 51v6m12-6v6m12-6v6"/></g><path d="m35 20 1-2m26 43 3-2" stroke="#f4e4cc" stroke-width="2"/></g><path d="m84 25 7-6m-5 18h10m-13 8 7 5" stroke="#c5b27b" stroke-width="3" stroke-linecap="round"/></svg>`
};
let careMode=null,carePointer=null,careDistance=0,lastCarePoint=null,careGuideTimer,careReturn=null,carePlaceholder=null,careKnots=[],careStrokeCount=0,careStartKnots=0,relaxTimer;
const PET_SESSION_GOAL=8;
let kissCount=0,kissLastAt=-10000,kissTouchUntil=0,kissContact=false,kissTimer;
function currentCareDialog(){return $(careMode==='brush'?'#brushZoom':'#careZoom');}
function openLoveCare(){return startCareMode('pet');}
function petStrokeDistance(){return Math.max(24,$('#catHead').getBoundingClientRect().width*.45);}
const KNOT_POSITIONS=[['head',82,103],['head',196,105],['torso',101,193],['torso',178,202],['head',141,85],['torso',136,215],['head',76,139],['head',204,140],['torso',113,219],['torso',172,181],['head',110,84],['head',174,84],['torso',148,191]];
function zoomViewBox(mode){const g=growthGeometry(levels()),s=g.scale;if(mode==='pet'||mode==='kiss'){const hs=g.headScale,drop=g.headDrop,x=140+((55-140)*hs-20)*s,y=244+((30-150)*hs+150+drop-244-22)*s;return `${x} ${y} ${(171*hs+40)*s} ${(158*hs+44)*s}`;}return `${140+(24-140)*s} ${244+(12-244)*s} ${252*s} ${250*s}`;}
function ensureFurKnots(){
 const desired=Math.max(0,Math.min(KNOT_POSITIONS.length,Math.ceil((99-state.clean)/8)));
 if(!Array.isArray(state.furKnots))state.furKnots=[];
 state.furKnots=state.furKnots.filter(k=>k&&Number.isInteger(k.id)&&KNOT_POSITIONS[k.id]&&Number.isFinite(k.progress)&&k.progress<1&&k.progress>=0).filter((k,i,a)=>a.findIndex(other=>other.id===k.id)===i);
 if(state.furKnots.length>desired)state.furKnots=state.furKnots.slice(0,desired);
 for(let i=0;state.furKnots.length<desired&&i<KNOT_POSITIONS.length;i++)if(!state.furKnots.some(k=>k.id===i))state.furKnots.push({id:i,progress:0});
 careKnots=state.furKnots.map(k=>({...k}));careStartKnots=careKnots.length;
}
function drawFurKnots(){
 document.querySelectorAll('.care-fur').forEach(n=>n.remove());
 for(const knot of careKnots){const [area,x,y]=KNOT_POSITIONS[knot.id],colors=NyangFur.groomColors(decorItem(state.decor.fur)?.furPalette,area,knot.id),g=document.createElementNS('http://www.w3.org/2000/svg','g');g.id=`fur-knot-${knot.id}`;g.setAttribute('class','care-fur');g.setAttribute('transform',`translate(${x} ${y})`);g.setAttribute('aria-hidden','true');g.innerHTML='<ellipse rx="15" ry="12" fill="#c39a60" opacity=".18"/><path class="fur-strands" d="M-13 3q19-24 19-4T-8 5t17-13M-12-7q25 24 17 16T-4-7t14 10M-14 7q5-20 18-3t8-10M-7-13q-12 20 9 22" fill="none" stroke="#956c3d" stroke-width="2.3" stroke-linecap="round"/><path class="fur-smooth" d="m-10-6 6 9m0-13 5 12m0-10 5 11m0-6 4 7" fill="none" stroke="#e3ad6d" stroke-width="1.5" stroke-linecap="round"/>';
 g.querySelector('ellipse').setAttribute('fill',colors.base);g.querySelector('.fur-strands').setAttribute('stroke',colors.shadow);g.querySelector('.fur-smooth').setAttribute('stroke',colors.highlight);$('#careFurOverlay').appendChild(g);renderKnot(knot);
 }
}
function renderKnot(k){const node=$(`#fur-knot-${k.id}`);if(!node)return;const [area,x,y]=KNOT_POSITIONS[k.id],geometry=growthGeometry(levels());node.setAttribute('transform',`${area==='head'?geometry.head:geometry.torso} translate(${x} ${y})`);node.style.setProperty('--untangle',k.progress);node.classList.toggle('untangled',k.progress>=1);const strands=node.querySelector('.fur-strands');if(strands){strands.style.opacity=String(1-k.progress);strands.style.strokeWidth=String(2.3-k.progress);}}
function startCareMode(mode){
 if(!['pet','pat','kiss','brush'].includes(mode))return false;
 if((typeof churuActive!=='undefined'&&churuActive)||(typeof dentalActive!=='undefined'&&dentalActive)||(typeof nailsActive!=='undefined'&&nailsActive))return false;
 if(state.meal){toast('지금은 식사 중이에요. 다 먹으면 돌봐주세요.');return false;}if(!awake())return false;
 stopRoomMovementKeepSeat();
 const brush=mode==='brush',pat=mode==='pat',kiss=mode==='kiss',dialog=$(brush?'#brushZoom':'#careZoom');
 if(!carePlaceholder){careReturn=document.activeElement;carePlaceholder=document.createElement('span');carePlaceholder.hidden=true;$('#catBtn').before(carePlaceholder);$('#zoomCatSlot').appendChild($('#catBtn'));careStrokeCount=0;kissCount=0;}
 if(carePointer!==null){try{$('#zoomStage').releasePointerCapture(carePointer);}catch(e){}}
 const previous=currentCareDialog();if(previous!==dialog&&previous.open)previous.close();
 dialog.appendChild($('#careSession'));document.body.classList.add('close-care');
 if(mode==='pat'&&careMode!=='pat'){patCount=0;patLastTap=0;patPulseAt=-10000;}patDownPoint=null;
 clearTimeout(kissTimer);kissTouchUntil=0;kissContact=false;
 careMode=mode;carePointer=null;careDistance=0;lastCarePoint=null;
 for(const id of ['#careZoom','#brushZoom'])$(id).classList.remove('brush-mode','pet-mode','pat-mode','kiss-mode','kissing','relaxed');
 dialog.classList.add(mode+'-mode');if(!dialog.open)dialog.showModal();
 initPurrPreference();renderPurrToggle();$('#room').classList.remove('care-active','brushing');$('#careTool').style.display='none';$('#careTool').innerHTML='';
 $('#catSvg').setAttribute('viewBox',zoomViewBox(mode));$('#zoomTool').innerHTML=CARE_TOOL_ART[pat?'pet':mode];$('#zoomTool').style.display='block';$('#zoomTool').style.left=kiss?'76%':brush?'65%':'52%';$('#zoomTool').style.top=kiss?'70%':pat?'61%':brush?'62%':'34%';$('#zoomTool').style.transform='';$('#zoomTool').classList.remove('moving');
 $('#careZoomTitle').textContent='가까이, 사랑주기';$('#zoomInstructions').textContent=kiss?'입술을 누른 채 고양이 얼굴로 옮겨 뽀뽀해 주세요. 얼굴 밖으로 옮겼다가 다시 다가가면 또 뽀뽀할 수 있어요.':pat?'고양이가 엉덩이를 내밀었어요! 엉덩이를 살살 8번 톡톡 눌러주세요. 키보드는 Space 또는 Enter.':brush?'엉킨 털뭉치 위를 빗으로 3번 정도 쓸어주세요. 풀어낸 털뭉치 수만큼 게이지가 차요.':'이마와 정수리를 약 8번 쓸어주면 게이지가 가득 차요. 손을 떼거나 머리 밖으로 벗어나도 이어집니다.';
 $('#zoomFeedback').textContent=kiss?'쪽! 얼굴에 다정하게 뽀뽀해 주세요 ♡':pat?'엉덩이 위를 살살 톡톡 눌러주세요 ♡':brush?'엉킨 털을 빗으면 부드러운 털결로 바뀌어요':'머리 위에서 손길을 이어가 주세요 ♡';
 for(const [id,value]of [['#zoomPet',mode==='pet'],['#zoomPat',pat],['#zoomKiss',kiss]])$(id).setAttribute('aria-pressed',String(value));
 document.querySelectorAll('[data-action="love"],[data-action="brush"]').forEach(b=>{const selected=b.dataset.action===(brush?'brush':'love');b.classList.toggle('care-selected',selected);b.setAttribute('aria-pressed',String(selected));});
 ensureFurKnots();drawFurKnots();updateCareMeter();$('#zoomGestureHint').innerHTML=kiss?'입술을 누른 채 얼굴로 옮기기<br>키보드: 방향키로 이동 · Space 또는 Enter로 뽀뽀':pat?'엉덩이를 살살 톡톡 눌러요<br>키보드: Space 또는 Enter':'터치·마우스로 누른 채 움직이기<br>키보드: 고양이에 초점을 맞추고 방향키';$('#zoomStage').setAttribute('aria-label',kiss?'입술을 움직여 고양이에게 뽀뽀하는 화면':brush?'고양이 빗질하기 터치 화면':'고양이 사랑주기 터치 화면');$(pat||kiss?'#zoomStage':'#catBtn').focus({preventScroll:true});return true;
}
function stopCareMode(){stopPurr();
 if(carePointer!==null){try{$('#zoomStage').releasePointerCapture(carePointer);}catch(e){}}
 clearTimeout(careGuideTimer);clearTimeout(relaxTimer);clearTimeout(kissTimer);careMode=null;carePointer=null;lastCarePoint=null;careDistance=0;patDownPoint=null;kissTouchUntil=0;kissContact=false;
 $('#zoomTool').innerHTML='';$('#zoomTool').style.display='none';$('#zoomTool').style.transform='';$('#zoomTool').classList.remove('moving');$('#careTool').innerHTML='';$('#careTool').style.display='none';$('#room').classList.remove('care-active','brushing');$('#zoomTouchGlow').style.opacity='0';document.querySelectorAll('.care-fur').forEach(n=>n.remove());
 if(carePlaceholder){carePlaceholder.replaceWith($('#catBtn'));carePlaceholder=null;$('#catSvg').setAttribute('viewBox','0 0 270 270');}
 document.body.classList.remove('close-care');for(const id of ['#careZoom','#brushZoom']){const d=$(id);d.classList.remove('pet-mode','brush-mode','pat-mode','kiss-mode','kissing','relaxed');if(d.open)d.close();}$('#careZoom').appendChild($('#careSession'));
 document.querySelectorAll('[data-action="love"],[data-action="brush"]').forEach(b=>{b.classList.remove('care-selected');b.setAttribute('aria-pressed','false');});save();careReturn?.focus({preventScroll:true});careReturn=null;
}
function tryCatKiss(point){
 if(careMode!=='kiss'||state.sleeping||!$('#careZoom').open)return false;
 if(!insideCat(point.x,point.y)){kissContact=false;return false;}if(kissContact)return false;kissContact=true;
 const now=Date.now();if(now-kissLastAt<650)return false;kissLastAt=now;kissTouchUntil=performance.now()+750;kissCount++;
 completeCareStroke('kiss');sound('pet');zoomSpark(point,'♡');$('#careZoom').classList.add('kissing');clearTimeout(kissTimer);kissTimer=setTimeout(()=>$('#careZoom').classList.remove('kissing'),750);$('#zoomFeedback').textContent='쪽! 눈은 찡긋, 마음은 행복해요 ♡ · 행복도 +2 · 친밀도 +1';return true;
}
function insideCat(x,y){if(careMode==='pat')return insidePatTarget(x,y);const r=$(['pet','kiss'].includes(careMode)?'#catHead':'#catGrowth').getBoundingClientRect();if(['pet','kiss'].includes(careMode)){const dx=(x-(r.left+r.width*.5))/(r.width*.39),dy=(y-(r.top+r.height*.39))/(r.height*.3);return dx*dx+dy*dy<=1;}return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;}
function positionCareTool(e){const r=$('#zoomStage').getBoundingClientRect();for(const id of ['#zoomTool','#zoomTouchGlow']){$(id).style.left=`${e.clientX-r.left}px`;$(id).style.top=`${e.clientY-r.top}px`;}}
function beginCarePointer(e){
 if((e.button!==undefined&&e.button!==0)||(carePointer!==null&&carePointer!==e.pointerId))return;if(!careMode)return;e.preventDefault();if(careMode==='kiss'){carePointer=e.pointerId;$('#zoomStage').setPointerCapture(e.pointerId);positionCareTool(e);$('#zoomTool').classList.add('moving');tryCatKiss({x:e.clientX,y:e.clientY});return;}if(careMode==='pat'){carePointer=e.pointerId;patDownPoint={x:e.clientX,y:e.clientY,inside:insidePatTarget(e.clientX,e.clientY),distance:0};$('#zoomStage').setPointerCapture(e.pointerId);positionCareTool(e);$('#zoomTool').classList.add('moving');return;}preparePurrAudio();carePointer=e.pointerId;lastCarePoint={x:e.clientX,y:e.clientY,inside:insideCat(e.clientX,e.clientY)};$('#zoomStage').setPointerCapture(e.pointerId);positionCareTool(e);$('#zoomTool').classList.add('moving');
}
function pointSegmentDistance(x,y,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);}
// Measure only the portion of a brush sweep that actually crosses the tangle.
function segmentCircleTravel(a,b,x,y,radius){
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(!length)return 0;
 const ux=dx/length,uy=dy/length,projection=(x-a.x)*ux+(y-a.y)*uy;
 const perpendicular2=Math.max(0,(x-a.x)**2+(y-a.y)**2-projection**2);
 if(perpendicular2>=radius*radius)return 0;
 const half=Math.sqrt(radius*radius-perpendicular2);
 return Math.max(0,Math.min(length,projection+half)-Math.max(0,projection-half));
}
function brushAtPoint(previous,current,delta){
 let nearest=null,best=Infinity,target=null;
 for(const knot of careKnots){
  if(knot.progress>=1)continue;const node=$(`#fur-knot-${knot.id}`);if(!node)continue;
  const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  const radius=Math.max(15,Math.min(40,r.width*.75));
  const distance=pointSegmentDistance(x,y,previous,current);
  if(distance<radius&&distance<best){best=distance;nearest=knot;target={x,y,radius};}
 }
 if(!nearest)return false;
 const travel=segmentCircleTravel(previous,current,target.x,target.y,target.radius);if(travel<=1)return false;sound('brush');
 nearest.progress=Math.min(1,nearest.progress+travel/(target.radius*6));
 if(nearest.progress>1-1e-8)nearest.progress=1;
 const saved=state.furKnots.find(k=>k.id===nearest.id);if(saved)saved.progress=nearest.progress;renderKnot(nearest);
 if(nearest.progress>=1){state.furKnots=state.furKnots.filter(k=>k.id!==nearest.id);completeCareStroke('brush');zoomSpark(current,'✧');}
 updateCareMeter();return true;
}
function moveCarePointer(e){
 if(!careMode)return;if(careMode==='kiss'){if(carePointer!==e.pointerId)return;positionCareTool(e);tryCatKiss({x:e.clientX,y:e.clientY});return;}positionCareTool(e);if(careMode==='pat'){if(patDownPoint&&carePointer===e.pointerId)patDownPoint.distance=Math.max(patDownPoint.distance,Math.hypot(e.clientX-patDownPoint.x,e.clientY-patDownPoint.y));return;}if(carePointer!==e.pointerId||!lastCarePoint)return;const current={x:e.clientX,y:e.clientY,inside:insideCat(e.clientX,e.clientY)},delta=Math.hypot(current.x-lastCarePoint.x,current.y-lastCarePoint.y),dx=current.x-lastCarePoint.x;
 $('#zoomTool').style.transform=`translate(-38%,-24%) rotate(${Math.max(-22,Math.min(22,dx*1.2))}deg)`;
 if(delta>1&&delta<180){if(careMode==='brush'){if(brushAtPoint(lastCarePoint,current,delta))relaxCat(false);}
 else if(current.inside&&lastCarePoint.inside){sound('pet');careDistance+=delta;relaxCat(true);$('#zoomTouchGlow').style.opacity='.65';const threshold=petStrokeDistance();if(careDistance>=threshold){careDistance-=threshold;completeCareStroke('pet');zoomSpark(current,'♡');}updateCareMeter();}
 else{$('#zoomTouchGlow').style.opacity='0';}}
 lastCarePoint=current;
}
function endCarePointer(e){if(carePointer!==e.pointerId)return;kissContact=false;const patTap=careMode==='pat'&&e.type!=='pointercancel'&&patDownPoint?.inside&&Math.max(patDownPoint.distance,Math.hypot(e.clientX-patDownPoint.x,e.clientY-patDownPoint.y))<24&&insidePatTarget(e.clientX,e.clientY);patDownPoint=null;if(patTap)tapCatRump({x:e.clientX,y:e.clientY});try{$('#zoomStage').releasePointerCapture(e.pointerId);}catch(err){}carePointer=null;lastCarePoint=null;patDownPoint=null;$('#zoomTool').classList.remove('moving');$('#zoomTouchGlow').style.opacity='0';save();}
function relaxCat(purr){pulsePurr();currentCareDialog().classList.add('relaxed');clearTimeout(relaxTimer);relaxTimer=setTimeout(()=>currentCareDialog().classList.remove('relaxed'),1400);if(purr)$('#zoomFeedback').textContent='골골골… 머리 쓰다듬어 주니까 좋다냥 ♡';}
function zoomSpark(point,symbol){const r=$('#zoomStage').getBoundingClientRect();for(let i=0;i<3;i++){const node=document.createElement('span');node.className='zoom-spark';node.textContent=symbol;node.style.left=`${point.x-r.left+(i-1)*14}px`;node.style.top=`${point.y-r.top}px`;node.style.animationDelay=`${i*.12}s`;$('#zoomParticles').appendChild(node);setTimeout(()=>node.remove(),1300);}}
function updateCareMeter(){
 let percent,label;
 if(careMode==='brush'){
  const done=careKnots.filter(k=>k.progress>=1).length,all=careKnots.length;
  percent=all?done/all*100:100;
  label=all?`남은 엉킨 털 ${all-done}곳 · 정리 ${done} / ${all}곳`:'이미 보송보송해요. 털이 엉키면 다시 빗어주세요.';
  if(all&&done===all)$('#zoomFeedback').textContent='모두 풀었어요! 매끈매끈 보송보송하다냥 ✨';
 }else if(careMode==='kiss'){percent=Math.min(100,kissCount/PET_SESSION_GOAL*100);label=kissCount<PET_SESSION_GOAL?`뽀뽀하기 ${kissCount} / ${PET_SESSION_GOAL}번 · ${Math.floor(percent)}%`:`뽀뽀하기 ${kissCount}번 완료 · 다정한 마음을 전했어요 ♡`;
 }else if(careMode==='pat'){percent=Math.min(100,patCount/PAT_GOAL*100);label=patCount>=PAT_GOAL?'궁디팡팡 완료! 계속 살살 놀아줘도 좋아요 ♡':`궁디팡팡 ${patCount} / ${PAT_GOAL}번 · ${Math.floor(percent)}%`;
 }else{
  const partial=Math.min(1,careDistance/petStrokeDistance());
  percent=Math.min(100,(careStrokeCount+partial)/PET_SESSION_GOAL*100);
  label=careStrokeCount<PET_SESSION_GOAL?`쓰다듬기 ${careStrokeCount} / ${PET_SESSION_GOAL}번 · ${Math.floor(percent)}% 누적`:`쓰다듬기 ${careStrokeCount}번 완료 · 계속 쓰다듬어도 좋아요 ♡`;
 }
 $('#zoomProgress').style.width=`${percent}%`;
 $('#zoomProgressLabel').textContent=label;
 $('#zoomProgressTrack').setAttribute('aria-label',careMode==='kiss'?'뽀뽀하기 진행도':careMode==='pat'?'궁디팡팡 진행도':careMode==='brush'?'엉킨 털 정리 진행도':'쓰다듬기 누적 진행도');
 $('#zoomProgressTrack').setAttribute('aria-valuenow',String(Math.floor(percent)));
 $('#zoomProgressTrack').setAttribute('aria-valuetext',label);
}
function completeCareStroke(mode){
 if(state.sleeping){stopCareMode();return;}progress();
 if(mode==='brush'){questEvent('brush');sound('sparkle');if(state.clean>=99){$('#zoomFeedback').textContent='이미 보송보송해요 ♡';return;}state.clean=clamp(state.clean+8);state.joy=clamp(state.joy+1);earnXp(1);$('#zoomFeedback').textContent='사르르 풀렸다냥! 청결도 +8 · 친밀도 +1';say('엉킨 털이 풀려서 시원하다냥 ♡');}
 else{if(mode!=='kiss')careStrokeCount++;state.joy=clamp(state.joy+2);state.quests.pet++;questEvent('pet');earnXp(1);$('#zoomFeedback').textContent='골골골… 행복도 +2 · 친밀도 +1';say(mode==='kiss'?'쪽! 집사 마음은 잘 받았다냥 ♡':'머리 쓰다듬어 주니까 정말 좋다냥 ♡');}
 relaxCat(mode==='pet');commit();$('#catSvg').setAttribute('viewBox',zoomViewBox(careMode));updateCareMeter();
}
function initCareControls(){
 const expression=document.createElementNS('http://www.w3.org/2000/svg','g');expression.setAttribute('class','kiss-expression');expression.setAttribute('aria-hidden','true');expression.innerHTML='<path d="m93 110 13 7-13 7m88-14-13 7 13 7m-53 29 7-3 6 3 6-3" fill="none" stroke="#70523e" stroke-width="3" stroke-linecap="round"/>';$('#catHead').appendChild(expression);
 const stage=$('#zoomStage');stage.addEventListener('pointerdown',beginCarePointer);stage.addEventListener('pointermove',moveCarePointer);stage.addEventListener('pointerup',endCarePointer);stage.addEventListener('pointercancel',endCarePointer);stage.addEventListener('lostpointercapture',()=>{carePointer=null;lastCarePoint=null;patDownPoint=null;kissContact=false;$('#zoomTool').classList.remove('moving');});
 $('#purrSoundBtn').addEventListener('click',()=>{setPurrEnabled(!purrEnabled());commit();});$('#closeCareZoom').addEventListener('click',stopCareMode);$('#closeBrushZoom').addEventListener('click',stopCareMode);$('#brushZoom').addEventListener('cancel',e=>{e.preventDefault();stopCareMode();});$('#finishCareZoom').addEventListener('click',stopCareMode);$('#endCare').addEventListener('click',stopCareMode);$('#careZoom').addEventListener('cancel',e=>{e.preventDefault();stopCareMode();});
 $('#zoomPet').addEventListener('click',()=>careMode==='pet'?stopCareMode():startCareMode('pet'));$('#zoomKiss').addEventListener('click',()=>startCareMode('kiss'));
 stage.addEventListener('keydown',e=>{if(careMode!=='kiss'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key))return;e.preventDefault();if(e.repeat&&[' ','Enter'].includes(e.key))return;const r=stage.getBoundingClientRect(),tool=$('#zoomTool'),parse=(v,n)=>v.endsWith('%')?parseFloat(v)/100*n:parseFloat(v),x=parse(tool.style.left,r.width),y=parse(tool.style.top,r.height);let point;if([' ','Enter'].includes(e.key)){const face=$('#catHead').getBoundingClientRect();point={x:face.left+face.width*.5,y:face.top+face.height*.45};kissContact=false;}else point={x:r.left+Math.max(0,Math.min(r.width,x+(e.key==='ArrowRight'?18:e.key==='ArrowLeft'?-18:0))),y:r.top+Math.max(0,Math.min(r.height,y+(e.key==='ArrowDown'?18:e.key==='ArrowUp'?-18:0)))};positionCareTool({clientX:point.x,clientY:point.y});tryCatKiss(point);});
 $('#catBtn').addEventListener('keydown',e=>{if(!['pet','brush'].includes(careMode)||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();let r;if(careMode==='brush'){const next=careKnots.find(k=>k.progress<1);if(!next)return;r=$(`#fur-knot-${next.id}`).getBoundingClientRect();}else r=$('#catHead').getBoundingClientRect();
 if(carePointer!==-1||!lastCarePoint||careMode==='brush'){carePointer=-1;lastCarePoint={x:r.left+r.width*.4,y:r.top+r.height*.4,inside:true};}const right=e.key==='ArrowRight'||e.key==='ArrowDown',x=careMode==='pet'?Math.max(r.left+r.width*.25,Math.min(r.left+r.width*.75,lastCarePoint.x+(right?18:-18))):lastCarePoint.x+(right?18:-18),y=lastCarePoint.y;$('#zoomTool').classList.add('moving');moveCarePointer({pointerId:-1,clientX:x,clientY:y});});
}
document.addEventListener('DOMContentLoaded',initCareControls);
