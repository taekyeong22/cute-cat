export const DEFAULT_ROOM_VIEW={yaw:Math.atan2(8,11),pitch:Math.atan2(6.25,Math.hypot(8,11)),zoom:1,panX:0,panY:0};
export const ROOM_ZOOM_MIN=.7,ROOM_ZOOM_MAX=2.4;
const limit=(n,a,b)=>Math.max(a,Math.min(b,n));
// WebKit can start a native selection/callout even after pointerdown is
// cancelled. Block it only on custom gesture surfaces, not page controls.
export function protectTouchSurface(surface,selectionRoot=surface){
 const prevent=e=>{if(e.cancelable!==false)e.preventDefault();};
 const clearLocalSelection=()=>{const selection=surface.ownerDocument?.getSelection?.();if(selection?.rangeCount&&(selectionRoot.contains?.(selection.anchorNode)||selectionRoot.contains?.(selection.focusNode)))selection.removeAllRanges();};
 for(const name of ['contextmenu','selectstart','dragstart'])selectionRoot.addEventListener(name,prevent,{passive:false});
 surface.addEventListener('touchstart',e=>{clearLocalSelection();prevent(e);},{passive:false});
 surface.addEventListener('touchmove',prevent,{passive:false});
 surface.addEventListener('pointerdown',clearLocalSelection);
 surface.setAttribute('draggable','false');
}
export function normalizeRoomView(value={}){return {yaw:Number.isFinite(value?.yaw)?((value.yaw+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI:DEFAULT_ROOM_VIEW.yaw,pitch:limit(Number.isFinite(value?.pitch)?value.pitch:DEFAULT_ROOM_VIEW.pitch,.28,1.2),zoom:limit(Number.isFinite(value?.zoom)?value.zoom:1,ROOM_ZOOM_MIN,ROOM_ZOOM_MAX),panX:limit(Number.isFinite(value?.panX)?value.panX:0,-5,5),panY:limit(Number.isFinite(value?.panY)?value.panY:0,-3.5,3.5)};}
export function roomCameraPose(value){const v=normalizeRoomView(value),sy=Math.sin(v.yaw),cy=Math.cos(v.yaw),sp=Math.sin(v.pitch),cp=Math.cos(v.pitch),target=[cy*v.panX-sy*sp*v.panY,1.25+cp*v.panY,-sy*v.panX-cy*sp*v.panY];return {target,position:[target[0]+sy*cp*15,target[1]+sp*15,target[2]+cy*cp*15]};}
export function panRoomView(value,dx,dy,width,height){const v=normalizeRoomView(value),h=Math.max(1,height),span=Math.max(8.3,13.3/(Math.max(1,width)/h))*(typeof familyRoomLayout==='function'?familyRoomLayout().viewScale:1),units=span/v.zoom/h;return normalizeRoomView({...v,panX:v.panX-dx*units,panY:v.panY+dy*units});}

// Pointer capture keeps taps separate from drags and tracks both fingers of a
// pinch. Room gestures never touch the cat-care gesture handlers in dialogs.
export function createRoomViewControls({canvas,container=canvas,initial,onChange,onCommit,onTap,canHold,onHoldStart,onHoldMove,onHoldEnd}){
 protectTouchSurface(canvas,container);
 let view=normalizeRoomView(initial),gesture=null,saveTimer=null,holdTimer=null;const points=new Map();
 function notify(){onChange({...view});}
 function commit(){clearTimeout(saveTimer);onCommit?.({...view});}
 function setView(next,persist=false){view=normalizeRoomView({...view,...next});notify();if(persist)commit();}
 function pinch(){const [a,b]=[...points.values()];return {distance:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),center:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};}
 canvas.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;e.preventDefault();points.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);
  if(points.size===1){const candidate=canHold?.(e);gesture={start:{x:e.clientX,y:e.clientY},last:{x:e.clientX,y:e.clientY},dragged:false,pinched:false,holding:false,holdCandidate:candidate,holdSlop:e.pointerType==='mouse'?6:16};if(candidate)holdTimer=setTimeout(()=>{if(gesture&&!gesture.dragged&&points.size===1&&onHoldStart?.(e,candidate)){gesture.holding=true;gesture.dragged=true;canvas.classList.remove('is-orbiting');}},300);}
  if(points.size===2){clearTimeout(holdTimer);if(gesture.holding){onHoldEnd?.(e,true);gesture.holding=false;}gesture.pinched=true;gesture.dragged=true;gesture.pinch=pinch();gesture.pinchView={...view};}canvas.classList.add('is-orbiting');
 });
 canvas.addEventListener('pointermove',e=>{if(!points.has(e.pointerId)||!gesture)return;e.preventDefault();const previous=points.get(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(gesture.holding){onHoldMove?.(e);return;}
  if(points.size>=2){const next=pinch(),start=gesture.pinch||next,initial=gesture.pinchView||view,panned=panRoomView(initial,next.center.x-start.center.x,next.center.y-start.center.y,canvas.clientWidth,canvas.clientHeight);setView({...panned,zoom:initial.zoom*next.distance/start.distance});return;}
  if(gesture.pinched)return;
  if(Math.hypot(e.clientX-gesture.start.x,e.clientY-gesture.start.y)>(gesture.holdCandidate?gesture.holdSlop:6)){clearTimeout(holdTimer);gesture.holdCandidate=null;gesture.dragged=true;}
  if(gesture.dragged)setView({yaw:view.yaw-(e.clientX-previous.x)*.006,pitch:view.pitch+(e.clientY-previous.y)*.004});
 });
 function end(e,cancelled=false){if(!points.has(e.pointerId))return;clearTimeout(holdTimer);const done=gesture;if(done&&Math.hypot(e.clientX-done.start.x,e.clientY-done.start.y)>6)done.dragged=true;points.delete(e.pointerId);try{canvas.releasePointerCapture(e.pointerId);}catch{}
  if(points.size){const p=[...points.values()][0];gesture={...done,start:{...p},last:{...p},dragged:true,pinched:true,pinch:points.size>=2?pinch():null,pinchView:{...view}};return;}
  gesture=null;canvas.classList.remove('is-orbiting');if(done?.holding){onHoldEnd?.(e,cancelled);return;}if(done?.dragged||done?.pinched)commit();else if(!cancelled&&done)onTap?.(e);
 }
 canvas.addEventListener('pointerup',e=>end(e));canvas.addEventListener('pointercancel',e=>end(e,true));canvas.addEventListener('lostpointercapture',e=>end(e,true));
 canvas.addEventListener('wheel',e=>{e.preventDefault();const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1);setView({zoom:view.zoom*Math.exp(-limit(delta,-180,180)*.0017)});clearTimeout(saveTimer);saveTimer=setTimeout(commit,180);},{passive:false});
 canvas.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='='){e.preventDefault();setView({zoom:view.zoom*1.18},true);}else if(e.key==='-'){e.preventDefault();setView({zoom:view.zoom/1.18},true);}else if(e.key==='Home'){e.preventDefault();setView(DEFAULT_ROOM_VIEW,true);}else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(e.shiftKey)setView({...view,panX:view.panX+(e.key==='ArrowRight'?.25:e.key==='ArrowLeft'?-.25:0),panY:view.panY+(e.key==='ArrowUp'?.25:e.key==='ArrowDown'?-.25:0)},true);else setView({yaw:view.yaw+(e.key==='ArrowLeft'?.12:e.key==='ArrowRight'?-.12:0),pitch:view.pitch+(e.key==='ArrowDown'?.07:e.key==='ArrowUp'?-.07:0)},true);}});
 canvas.tabIndex=0;canvas.setAttribute('role','group');canvas.setAttribute('aria-label','입체 방. 고양이를 길게 눌러 들어 물건 위에 내려놓기. 한 손가락이나 방향키로 회전, 두 손가락을 함께 움직여 화면 이동, 손가락을 벌리거나 휠로 확대. Shift와 방향키로 이동, Home으로 초기화');
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(holdTimer);if(gesture?.holding)onHoldEnd?.(null,true);points.clear();gesture=null;canvas.classList.remove('is-orbiting');commit();}});
 notify();return {get value(){return {...view};},get dragging(){return !!gesture;},reset:()=>setView(DEFAULT_ROOM_VIEW,true),setView};
}
