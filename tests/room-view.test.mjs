import assert from 'node:assert/strict';
import {DEFAULT_ROOM_VIEW,normalizeRoomView,panRoomView,roomCameraPose} from '../dist/view3d.js';
const initial=normalizeRoomView({zoom:1.4,yaw:.6,pitch:.5});
assert.equal(initial.panX,0);assert.equal(initial.panY,0,'Old saves start centered');
const moved=panRoomView(initial,90,45,800,480);
assert(moved.panX<0&&moved.panY>0);assert.equal(moved.yaw,initial.yaw);assert.equal(moved.pitch,initial.pitch);assert.equal(moved.zoom,initial.zoom);
const pose=roomCameraPose(moved),start=roomCameraPose(initial);
const subtract=(a,b)=>a.map((n,i)=>n-b[i]);
subtract(pose.position,pose.target).forEach((n,i)=>assert(Math.abs(n-subtract(start.position,start.target)[i])<1e-10,'Panning translates the camera and target together'));
const zoomed=panRoomView({...initial,zoom:initial.zoom*1.5},90,45,800,480);
assert(Math.abs(zoomed.panX/moved.panX-1/1.5)<1e-10,'Drag distance follows zoom');
const bounds=normalizeRoomView({panX:Infinity,panY:-99});assert.equal(bounds.panX,0);assert.equal(bounds.panY,-3.5);
const restored=normalizeRoomView(JSON.parse(JSON.stringify(moved)));assert.deepEqual(restored,moved);
for(const key of Object.keys(DEFAULT_ROOM_VIEW))assert(Math.abs(normalizeRoomView(DEFAULT_ROOM_VIEW)[key]-DEFAULT_ROOM_VIEW[key])<1e-12);
console.log('Passed: pan direction, unchanged orbit, zoom scaling, camera translation, limits and save compatibility.');

// Exercise the real pointer handlers with sequential finger events. A temporary
// distance clamp during a pan must not leave the room accidentally zoomed in.
const {createRoomViewControls}=await import('../dist/view3d.js');
class Element {
 constructor(){this.listeners={};this.classList={add(){},remove(){}};this.clientWidth=800;this.clientHeight=480;this.buttons=[{},{},{}];}
 addEventListener(type,fn){this.listeners[type]=fn;}append(){}setAttribute(){}setPointerCapture(){}releasePointerCapture(){}
 querySelector(){return {};}querySelectorAll(){return this.buttons;}
 pointer(type,id,x,y){this.listeners[type]({pointerId:id,button:0,clientX:x,clientY:y,preventDefault(){}});}
}
const oldDocument=globalThis.document;globalThis.document={createElement:()=>new Element(),addEventListener(){}};
try{
 const canvas=new Element();let taps=0,committed;
 const controls=createRoomViewControls({canvas,container:new Element(),onChange(){},onCommit:v=>committed=v,onTap:()=>taps++});
 canvas.pointer('pointerdown',1,280,280);canvas.pointer('pointerdown',2,440,280);
 canvas.pointer('pointermove',1,340,315);canvas.pointer('pointermove',2,500,315);
 assert.equal(controls.value.zoom,1,'Equal finger movement keeps the original zoom after an intermediate clamp');
 assert(Math.abs(controls.value.yaw-DEFAULT_ROOM_VIEW.yaw)<1e-12);assert.notEqual(controls.value.panX,0);
 canvas.pointer('pointerup',1,340,315);const beforeLift=controls.value;canvas.pointer('pointermove',2,540,350);canvas.pointer('pointerup',2,540,350);
 assert.deepEqual(controls.value,beforeLift,'Lifting one finger does not accidentally rotate the room');assert.equal(taps,0);assert.deepEqual(committed,controls.value);
 controls.reset();assert.equal(controls.value.panX,0);assert.equal(controls.value.panY,0);assert.equal(controls.value.zoom,1);
 canvas.pointer('pointerdown',1,300,300);canvas.pointer('pointerdown',2,420,300);canvas.pointer('pointermove',2,520,300);canvas.pointer('pointerup',1,300,300);canvas.pointer('pointerup',2,520,300);assert(controls.value.zoom>1,'Spreading two fingers still zooms');
}finally{if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;}
console.log('Passed: actual two-finger pan/pinch events, clamp recovery, finger lift, reset and saved view.');
