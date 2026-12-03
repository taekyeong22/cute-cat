import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRoomViewControls} from '../dist/view3d.js';

class Surface extends EventTarget {
 constructor(){super();this.clientWidth=390;this.clientHeight=420;this.attributes=new Map();this.options=new Map();this.nodes=new Set([this]);const classes=new Set();this.classList={add:n=>classes.add(n),remove:n=>classes.delete(n)};}
 addEventListener(type,fn,options){this.options.set(type,options);super.addEventListener(type,fn,options);}
 contains(node){return this.nodes.has(node);}
 setAttribute(name,value){this.attributes.set(name,value);}
 setPointerCapture(){}releasePointerCapture(){}
}
function dispatch(surface,type,{id=1,x=100,y=100,pointerType='touch'}={}){
 const e=new Event(type,{cancelable:true});Object.assign(e,{pointerId:id,clientX:x,clientY:y,button:0,pointerType});surface.dispatchEvent(e);return e;
}
const originals={document:globalThis.document,setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout};
let now=0,serial=0;const timers=new Map();globalThis.setTimeout=(fn,delay)=>{timers.set(++serial,{fn,at:now+delay});return serial;};globalThis.clearTimeout=id=>timers.delete(id);
const advance=ms=>{now+=ms;for(const[id,timer]of [...timers])if(timer.at<=now){timers.delete(id);timer.fn();}};
const doc=new EventTarget();doc.hidden=false;globalThis.document=doc;
try{
 const root=new Surface(),canvas=new Surface(),outside=new Surface();root.nodes.add(canvas);let selection=null,clears=0;
 canvas.ownerDocument={getSelection:()=>selection};let held=0,moved=0,ended=[],taps=0,picked;
 const controls=createRoomViewControls({canvas,container:root,onChange(){},canHold:()=> 'first',onHoldStart:(event,candidate)=>{held++;picked=candidate;return true;},onHoldMove:()=>moved++,onHoldEnd:(event,cancel)=>ended.push(cancel),onTap:()=>taps++});
 assert.equal(canvas.attributes.get('draggable'),'false');
 for(const type of ['selectstart','contextmenu','dragstart'])assert(dispatch(root,type).defaultPrevented,type+' blocked within the room');
 for(const type of ['touchstart','touchmove']){assert.equal(canvas.options.get(type).passive,false,'WebKit touch listeners must be cancellable');assert(dispatch(canvas,type).defaultPrevented,type+' blocks native browser behavior');}
 assert(!dispatch(root,'touchstart').defaultPrevented,'Room buttons keep normal touch/click behavior');
 assert(!dispatch(outside,'selectstart').defaultPrevented,'Text outside the game remains selectable');
 selection={rangeCount:1,anchorNode:canvas,focusNode:canvas,removeAllRanges(){clears++;}};dispatch(canvas,'touchstart');assert.equal(clears,1,'Existing blue selection inside the room is cleared');selection.anchorNode=outside;selection.focusNode=outside;dispatch(canvas,'touchstart');assert.equal(clears,1,'Selection elsewhere is preserved');selection=null;
 const initial=controls.value;dispatch(canvas,'pointerdown');advance(150);dispatch(canvas,'pointermove',{x:111,y:105});advance(150);
 assert.equal(held,1,'A small finger wobble does not cancel long press');assert.equal(picked,'first','The originally pressed cat is retained');assert.deepEqual(controls.value,initial,'Pending hold does not rotate the room');dispatch(canvas,'pointermove',{x:170,y:220});assert.equal(moved,1);dispatch(canvas,'pointerup',{x:170,y:220});assert.deepEqual(ended,[false]);assert.equal(taps,0);assert.deepEqual(controls.value,initial,'Carrying never changes the camera');
 dispatch(canvas,'pointerdown');dispatch(canvas,'pointermove',{x:126});advance(400);assert.equal(held,1,'A real swipe cancels the hold');assert.notEqual(controls.value.yaw,initial.yaw);dispatch(canvas,'pointerup',{x:126});
 controls.reset();dispatch(canvas,'pointerdown',{pointerType:'mouse'});dispatch(canvas,'pointermove',{x:108,pointerType:'mouse'});advance(400);assert.equal(held,1,'Mouse drag stays responsive');dispatch(canvas,'pointerup',{x:108,pointerType:'mouse'});
 controls.reset();dispatch(canvas,'pointerdown');advance(300);assert.equal(held,2);dispatch(canvas,'pointercancel');dispatch(canvas,'lostpointercapture');assert.deepEqual(ended,[false,true],'Cancel releases the cat exactly once');assert(!controls.dragging);
 dispatch(canvas,'pointerdown');dispatch(canvas,'pointerdown',{id:2,x:200});advance(350);assert.equal(held,2,'A second finger cancels a pending long press');dispatch(canvas,'pointermove',{id:2,x:250});assert(controls.value.zoom>1,'Two-finger room zoom still works');dispatch(canvas,'pointerup');dispatch(canvas,'pointerup',{id:2,x:250});
 dispatch(canvas,'pointerdown');advance(300);dispatch(canvas,'pointerdown',{id:2,x:200});assert.deepEqual(ended,[false,true,true],'Switching a lifted cat to two-finger navigation safely returns it');dispatch(canvas,'pointerup');dispatch(canvas,'pointerup',{id:2,x:200});assert.equal(taps,0);
 const css=fs.readFileSync(new URL('../dist/lowpoly.css',import.meta.url),'utf8');assert.match(css,/#room,#room \*,#servingStage,#servingStage \*\{[^}]*-webkit-user-select:none;user-select:none;[^}]*-webkit-touch-callout:none;[^}]*-webkit-user-drag:none;[^}]*-webkit-tap-highlight-color:transparent/,'Room and preparation surfaces disable WebKit selection, callout, drag, and blue highlights');
 console.log('Passed: native selection/callout suppression, non-passive touch guards, scoped selection cleanup, finger jitter, stable cat identity, responsive swipes, cancel, pinch and two-finger handoff.');
}finally{for(const[key,value]of Object.entries(originals)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}}
