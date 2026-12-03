import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T} from '../dist/models3d.js';
import {initServingGraphics} from '../dist/serving3d.js';

class Surface extends EventTarget{
 constructor(){super();this.style={};this.hidden=false;this.open=false;this.textContent='';this.clientWidth=400;this.clientHeight=430;this.classList={add(){},remove(){}};}
 setAttribute(){}focus(){}setPointerCapture(){}releasePointerCapture(){}prepend(){}showModal(){this.open=true;}close(){this.open=false;}
 getBoundingClientRect(){return{left:0,top:0,width:this.clientWidth,height:this.clientHeight,right:this.clientWidth,bottom:this.clientHeight};}
}
const nodes=new Map(),node=selector=>{if(!nodes.has(selector))nodes.set(selector,new Surface());return nodes.get(selector);},listeners=new Map(),noop=()=>{};
let now=1_800_000_000_000,frame,rendered,ms=1000;
const document={querySelector:node,getElementById:id=>node('#'+id),activeElement:node('active'),body:node('body'),hidden:false,addEventListener:(type,fn)=>{const all=listeners.get(type)||[];all.push(fn);listeners.set(type,all);}};
const state={name:'모찌',coins:1000,full:50,waterBowl:{amount:0},roomLocation:{position:[1.45,0,1.9],yaw:0}};
const ctx=vm.createContext({document,state,$:node,Date:class extends Date{static now(){return now;}},setInterval:noop,setTimeout:noop,clearTimeout:noop,save:noop,toast:noop,say:noop,sound:noop,commit:noop,stopCareMode:noop,stopRoomMovement:noop,familyCat:()=>state,activeCatId:()=> 'first',familySelectionBlocked:()=>false,familyBowlPoint:()=>[1.65,0,2.70],familyMealPoint:()=>[1.65,0,2.70],familyMealYaw:()=>0,familyWaterPoint:()=>[.25,0,2.72],familyWaterYaw:()=>0,waterBowlOccupied:()=>false,waterFillRatio:()=>state.waterBowl.amount,drinkingCats:()=>[{id:'first',data:state}],nextRoomActivity:0});
const run=s=>vm.runInContext(s,ctx),extras=fs.readFileSync(new URL('../dist/extras.js',import.meta.url),'utf8');
run(extras.slice(extras.indexOf('const MEAL_DURATION='),extras.indexOf('function mealInBowl(')));run(fs.readFileSync(new URL('../dist/serving.js',import.meta.url),'utf8'));
for(const fn of listeners.get('DOMContentLoaded'))fn();
const keys=['document','ResizeObserver','requestAnimationFrame','serving','advanceServing','servingWorldAt'],saved=new Map(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
try{
 Object.assign(globalThis,{document,ResizeObserver:class{observe(){}},requestAnimationFrame:fn=>{frame=fn;},advanceServing:dt=>ctx.advanceServing(dt)});
 Object.defineProperty(globalThis,'serving',{configurable:true,get:()=>run('serving')});Object.defineProperty(globalThis,'servingWorldAt',{configurable:true,set:fn=>{ctx.bridgeWorldAt=fn;run('servingWorldAt=bridgeWorldAt;');}});
 const canvas=new Surface(),renderer={domElement:canvas,setSize:noop,render:scene=>{rendered=scene;}};
 initServingGraphics({makeRenderer:()=>renderer,lightScene:noop,projectBounds:()=>({left:100,top:100,width:200,height:200}),clearGroup:g=>{g?.parent?.remove(g);}});
 const tick=(dt=.016)=>{ms+=dt*1000;now+=dt*1000;frame(ms);},object=name=>rendered.getObjectByName(name),drops=()=>object('falling-food-or-water');
 assert(ctx.openFoodServing());tick();assert(!drops().visible);assert.equal(run('serving.poured'),0);
 run("servingPointer={id:1,part:'seal',start:{x:.2,y:.3},last:{x:.2,y:.3}};");ctx.servingMove({x:.4,y:.3});tick();assert(run('serving.opened<1'));assert(!drops().visible);
 ctx.servingMove({x:.65,y:.3});tick();assert.equal(run('serving.opened'),1);assert.equal(run('serving.phase'),'pour');assert(!drops().visible,'Tearing a bag open never creates a food stream');
 for(let i=0;i<60;i++)tick();assert.equal(run('serving.poured'),0);assert(!drops().visible);
 run("serving.held=true;servingPointer={id:2,part:'grip',start:{x:.5,y:.5},last:{x:.5,y:.5}};");tick();assert(!drops().visible,'Holding still is not shaking');
 ctx.servingMove({x:.55,y:.46});tick();assert(drops().visible);const amount=run('serving.poured');assert(amount>0);
 ctx.releaseServing({pointerId:2,clientX:200,clientY:200});tick();assert(!drops().visible,'Releasing stops the stream immediately');
 for(let i=0;i<30;i++)tick();assert.equal(run('serving.poured'),amount,'Waiting never pours more dry food');
 run("serving.held=true;servingPointer={id:3,part:'grip',start:{x:.5,y:.5},last:{x:.5,y:.5}};");ctx.servingMove({x:.46,y:.54});tick();assert(drops().visible);for(let i=0;i<15;i++)tick();assert(!drops().visible,'A stationary held bag stops flowing after the shake pulse');
 ctx.closeServing();state.foodChoice='fish';assert(ctx.openFoodServing());tick();
 const pack=object('preparation-package'),fish=object('selected-fish'),packBounds=new T.Box3().setFromObject(pack,true),fishBounds=new T.Box3().setFromObject(fish,true);
 assert(packBounds.containsBox(fishBounds),'The fish starts completely inside its real package, including depth');assert(!drops().visible);
 run("serving.held=true;servingPointer={id:4,part:'grip',start:{x:.5,y:.6},last:{x:.5,y:.6}};");
 const firstY=fish.position.y;ctx.servingMove({x:.5,y:.51});tick();assert(fish.position.y>firstY&&run('serving.phase')==='pick','Upward dragging extracts the fish from inside');
 ctx.servingMove({x:.5,y:.41});tick();assert.equal(run('serving.phase'),'place');assert(fish.position.y>packBounds.max.y,'Only an extracted fish becomes freely movable');
 ctx.releaseServing({pointerId:4,clientX:450,clientY:500},false);tick();assert.equal(run('serving.phase'),'pick');assert(new T.Box3().setFromObject(pack,true).containsBox(new T.Box3().setFromObject(fish,true)),'A missed drop puts the fish back inside its package');
 ctx.closeServing();assert(ctx.openWaterServing());run('serving.held=true;');tick();assert(drops().visible&&run('serving.poured')>0,'Water still pours while its jug is held');ctx.closeServing();
 state.foodChoice='wet';assert(ctx.openFoodServing());run("serving.opened=1;serving.phase='pour';serving.flip=1;");tick();assert(drops().visible&&run('serving.poured')>0,'An opened, overturned wet-food can still pours');ctx.closeServing();
 state.roomLocation={logicalPosition:[1.41,0,1.85],position:[1.41,.0555,1.85],yaw:.28};
 for(const source of ['food','water']){ctx.beginAfterMealGroom('first',source);const groom=state.afterMealGroom;assert(groom.inPlace&&!groom.retreating,'Grooming starts immediately without a retreat phase');assert.deepEqual([...groom.position],state.roomLocation.logicalPosition,'The actual eating/drinking spot is retained');assert.equal(groom.yaw,.28);assert.equal(groom.source,source);now+=6799;ctx.finishAfterMealGroom();assert(state.afterMealGroom);now+=2;ctx.finishAfterMealGroom();assert.equal(state.afterMealGroom,null,'The full grooming duration runs in place');}
 console.log('Passed: actual preparation logic/3D objects; dry food needs an opened bag and shaking, release/stationary behavior, fish containment/extraction/reset, unchanged water/wet pouring, immediate full-length grooming at the eating/drinking spot.');
}finally{for(const [key,descriptor]of saved)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}
