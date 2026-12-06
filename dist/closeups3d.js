import {createKissLips,applyKissExpression} from './affection3d.js?v=111';
import {T,group,box,ball,sphere,line,mat,poop,tool,objectModel,createCat,animateChuruStick,catSurfaceAnchor} from './models3d.js?v=117';
import {applyPatPose,placeTongue} from './poses3d.js?v=126';
import {createBuriedWaste,updateBuriedWaste} from './litter-sand3d.js?v=111';
import {createNailGraphics} from './nails3d.js?v=111';
import {updateBathCat,bathScreenZones} from './bath3d.js?v=111';

// One reusable canvas follows the existing care dialogs. Their saved progress,
// gesture handling and rewards continue to use the same game state.
export function initCloseups(api){
 const {makeRenderer,lightScene,projectPoint,projectBounds,clearGroup}=api;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const renderer=makeRenderer({shadows:true}),scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,1.5,-1.5,.1,30);
 lightScene(scene,true);renderer.domElement.className='closeup-canvas';renderer.domElement.setAttribute('aria-hidden','true');
 const nailGraphics=createNailGraphics({scene,camera,canvas:renderer.domElement,projectPoint,projectBounds,clearGroup});
 const bathMat=group(scene);bathMat.name='bath-mat';sphere(bathMat,'#bdcdb6',0,-.04,0,1.05,.025,.70);bathMat.visible=false;
 let mode=null,stage=null,cat=null,catSig='',heldTool=null,toolKind='',patToolPlaced=false,knots=new Map(),foam=null,foamUntil=0,foamId=0,litter=null,bin=null,wastes=new Map(),wasteSig='',last=0;
 const stages={photo:'#photoCatStage',pat:'#zoomStage',pet:'#zoomStage',kiss:'#zoomStage',brush:'#zoomStage',teeth:'#dentalStage',churu:'#churuStage',litter:'#litterStage',nails:'#nailStage',bath:'#bathStage'};
 const activeMode=()=>bathActive?'bath':nailsActive?'nails':document.querySelector('#photoFur').open&&photoFurDraft?'photo':dentalActive?'teeth':churuActive?'churu':document.querySelector('#litterZoom').open?'litter':careMode;
 const viewport=new T.Vector2(),ray=new T.Raycaster();
 const oldFoam=dentalFoam;dentalFoam=function(id){oldFoam(id);foamId=id;foamUntil=performance.now()+650;};
 const oldPositionChuru=positionChuru;positionChuru=function(){if(!churuActive||mode!=='churu')return oldPositionChuru();alignChuru();};
 function patchRect(node,find){if(!node)return;node.getBoundingClientRect=function(){const obj=find();return obj&&stage?projectBounds(obj,camera,renderer.domElement):new DOMRect();};}
 const headNode=document.querySelector('#catHead'),bodyNode=document.querySelector('#catGrowth');
 const originalPatHit=patHitBounds;patHitBounds=function(){return mode==='pat'&&cat?.userData.cat.rump?projectBounds(cat.userData.cat.rump,camera,renderer.domElement):originalPatHit();};
 const originalHead=headNode.getBoundingClientRect.bind(headNode),originalBody=bodyNode.getBoundingClientRect.bind(bodyNode);
 headNode.getBoundingClientRect=function(){return cat&&mode&&mode!=='litter'&&mode!=='nails'?projectBounds(cat.userData.cat.head,camera,renderer.domElement):originalHead();};
 bodyNode.getBoundingClientRect=function(){return cat&&mode&&mode!=='litter'&&mode!=='nails'?projectBounds(cat,camera,renderer.domElement):originalBody();};
 const oldInside=insideCat;insideCat=function(x,y){if(careMode==='pat')return insidePatTarget(x,y);if(!cat||!stage||!careMode)return oldInside(x,y);const obj=['pet','kiss'].includes(careMode)?cat.userData.cat.head.children[0]:cat,r=projectBounds(obj,camera,renderer.domElement);if(careMode==='brush')return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;const dx=(x-r.left-r.width/2)/(r.width*.54),dy=(y-r.top-r.height*.38)/(r.height*.52);return dx*dx+dy*dy<=1;};
 function setMode(next){
  mode=next;stage=mode?document.querySelector(stages[mode]):null;patToolPlaced=false;nailGraphics.activate(mode==='nails');bathMat.visible=mode==='bath';
  if(!stage){renderer.domElement.remove();return;}
  stage.prepend(renderer.domElement);renderer.domElement.dataset.mode=mode;
  catSig='';toolKind='';clearGroup(heldTool);heldTool=null;clearGroup(litter);litter=null;wasteSig='';
  for(const m of wastes.values())clearGroup(m);wastes.clear();clearGroup(bin);bin=null;
  if(mode==='litter')buildLitter();resize();
 }
 function resize(){if(!stage)return;const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);if(mode==='nails'){nailGraphics.resize();return;}const aspect=w/h;
  if(mode==='bath'){const height=Math.max(2.9,2.1/aspect);camera.left=-height*aspect/2;camera.right=height*aspect/2;camera.top=height/2;camera.bottom=-height/2;camera.position.set(0,1.25,6);camera.lookAt(0,1.1,0);camera.updateProjectionMatrix();return;}
  const height=mode==='pat'?2.65:mode==='photo'?2.6:['pet','kiss'].includes(mode)?1.9:mode==='brush'?2.6:mode==='teeth'?1.5:mode==='churu'?2.65:3.9;
  camera.left=-height*aspect/2;camera.right=height*aspect/2;camera.top=height/2;camera.bottom=-height/2;
  const center=mode==='pat'?.8:mode==='photo'?1.15:['pet','kiss'].includes(mode)?(cat?.userData.cat.head.position.y||1.25)+.15:mode==='brush'?1.15:mode==='teeth'?(cat?.userData.cat.head.position.y||1.25)-.12:mode==='churu'?1.12:0;
  camera.position.set(0,mode==='litter'?5:mode==='pat'?2.8:center,mode==='litter'?5:6);camera.lookAt(mode==='litter'?.2:0,center,0);camera.updateProjectionMatrix();
 }
 new ResizeObserver(()=>resize()).observe(document.documentElement);window.addEventListener('resize',resize);
 function rebuildCat(decor){clearGroup(cat);for(const m of knots.values())clearGroup(m);knots.clear();cat=createCat(levels(),decor,decorItem);cat.scale.setScalar(1);cat.rotation.y=mode==='teeth'?0:-.08;cat.visible=mode!=='litter';scene.add(cat);resize();
  foam=group(cat.userData.cat.dental);for(let i=0;i<9;i++)ball(foam,'#fffcf0',Math.cos(i*2.4)*(.03+i*.008),Math.sin(i*2.4)*(.03+i*.006),.13,.018+(i%3)*.007);foam.visible=false;
 }
 function makeKnot(k){
  const [area,x,y]=KNOT_POSITIONS[k.id],c=cat.userData.cat;
  const nx=area==='head'?(x-140)/123:(x-140)/125,ny=area==='head'?(124-y)/130:.55+(198-y)/130,anchor=catSurfaceAnchor(cat,area,nx,ny),g=group(area==='head'?c.head:c.torso);g.userData.furKnot=true;g.position.copy(anchor.position);g.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),anchor.normal);
  const colors=NyangFur.groomColors(c.coat,area,k.id);g.userData.furColors=colors;sphere(g,colors.base,0,0,0,.095,.075,.018);
  for(let i=0;i<3;i++){line(g,[[-.09,.025-i*.025,.025],[-.03,.065-i*.04,.045],[.07,-.05+i*.025,.045],[.09,.035-i*.025,.03]],i%2?colors.highlight:colors.shadow,.011);}
  knots.set(k.id,g);return g;
 }
 function updateKnots(){
  for(const k of careKnots){let g=knots.get(k.id);if(!g)g=makeKnot(k);g.visible=mode==='brush'&&k.progress<1;g.scale.setScalar(.7+.3*(1-k.progress));patchRect(document.querySelector(`#fur-knot-${k.id}`),()=>knots.get(k.id));}
  for(const [id,g] of knots)if(!careKnots.some(k=>k.id===id))g.visible=false;
 }
 function updateFace(t){if(!cat)return;const c=cat.userData.cat,relaxed=currentCareDialog().classList.contains('relaxed'),licking=mode==='churu'&&state.churu.dispensed-state.churu.consumed>.0001;
  const sad=catNeeds().length>0&&!relaxed&&!licking;
  c.eyes.visible=!sad&&!relaxed&&!licking;c.closed.visible=relaxed||licking;c.sad.visible=sad;c.smile.visible=mode!=='teeth'&&!sad;
  c.dental.visible=mode==='teeth';c.tongue.visible=licking;
  c.head.rotation.x=licking?Math.sin(t*12)*.028:relaxed?-.025:0;c.head.rotation.z=relaxed?Math.sin(t*2)*.015:0;
  placeTongue(cat,{length:licking?.095*(.65+Math.max(0,Math.sin(t*15))*.65):.095});
  c.body.position.y=Math.sin(t*2)*.006;c.tail.rotation.y=Math.sin(t)*.1;if(mode==='kiss')applyKissExpression(cat,performance.now()<kissTouchUntil,t,reduced);
  if(mode==='teeth'){
   for(let i=0;i<c.toothSpots.length;i++){const s=state.dental.spots.find(s=>s.id===i),m=c.toothSpots[i];m.visible=!!s&&s.progress<1;m.scale.set(.025*(1-(s?.progress||0)*.55),.018,.012);patchRect(document.querySelector(`#tooth-dirt-${i}`),()=>c.toothSpots[i]);}
   foam.visible=performance.now()<foamUntil;
   if(foam.visible){const spot=c.toothSpots[foamId];foam.position.set(spot.position.x,spot.position.y,0);foam.children.forEach((m,i)=>{const r=.018+(i%3)*.007;m.scale.setScalar(r*(1+Math.sin(t*9+i)*.12));});}
  }else if(foam)foam.visible=false;
 }
 function pointerToWorld(x,y,plane){const r=renderer.domElement.getBoundingClientRect();viewport.set(x/r.width*2-1,-y/r.height*2+1);ray.setFromCamera(viewport,camera);return ray.ray.intersectPlane(plane,new T.Vector3());}
 function localStylePoint(node,fallback){const w=stage.clientWidth,h=stage.clientHeight,parse=(v,n,f)=>v.endsWith('%')?parseFloat(v)/100*n:Number.isFinite(parseFloat(v))?parseFloat(v):f;return {x:parse(node.style.left,w,w*fallback[0]),y:parse(node.style.top,h,h*fallback[1])};}
 function updateTool(t,dt){
  if(mode==='bath'){
   const selected=state.bath.tool,kind=['bathsoap','bathwater','bathdryer'][selected];if(!kind){if(heldTool)heldTool.visible=false;return;}
   if(toolKind!==kind){clearGroup(heldTool);heldTool=tool(kind);scene.add(heldTool);toolKind=kind;}heldTool.visible=true;heldTool.scale.setScalar(.7);heldTool.rotation.set(0,0,-.12);
   const point=pointerToWorld(bathCursor.x*stage.clientWidth,bathCursor.y*stage.clientHeight,new T.Plane(new T.Vector3(0,0,1),-1.05));if(point)heldTool.position.copy(point);if(heldTool.userData.flow)heldTool.userData.flow.visible=bathPointer!==null||performance.now()<bathTouchUntil;return;
  }
  if(mode==='photo'){if(heldTool)heldTool.visible=false;return;}
  const kind=mode==='litter'?'shovel':mode;
  if(toolKind!==kind){clearGroup(heldTool);heldTool=kind==='kiss'?createKissLips():tool(kind);scene.add(heldTool);toolKind=kind;
   if(kind==='brush'){const colors=NyangFur.groomColors(cat.userData.cat.coat),fluff=group(heldTool,0,.07,.18);for(let i=0;i<4;i++)line(fluff,[[-.11,.09-i*.05,0],[-.03,.13-i*.05,.02],[.07,.06-i*.05,.02],[.12,.09-i*.05,0]],i%2?colors.base:colors.highlight,.009);heldTool.userData.furFluff=fluff;}
  }
  if(heldTool.userData.furFluff)heldTool.userData.furFluff.visible=careKnots.some(k=>k.progress>0);
  heldTool.visible=!!mode;
  if(kind==='churu'){
   heldTool.scale.setScalar(.85);heldTool.position.set(.07,(cat?.userData.cat.head.position.y||1.2)-.48,.73);heldTool.rotation.set(0,0,-.025);
   animateChuruStick(heldTool,Math.max(0,state.churu.dispensed-state.churu.consumed),churuPointer!==null,dt);alignChuru();return;
  }
  const el=document.querySelector(kind==='shovel'?'#litterShovel':kind==='teeth'?'#dentalBrush':'#zoomTool');
  const p=localStylePoint(el,kind==='teeth'?[.68,.62]:kind==='shovel'?[.48,.55]:[.63,.49]);
  const front=mode==='pat'?new T.Box3().setFromObject(cat.userData.cat.rump).max.z+.12:mode==='kiss'?new T.Box3().setFromObject(cat.userData.cat.head).max.z+.14:1.12,plane=mode==='litter'?new T.Plane(new T.Vector3(0,1,0),-.85):new T.Plane(new T.Vector3(0,0,1),-front),point=pointerToWorld(p.x,p.y,plane);
  if(point)heldTool.position.copy(point);
  const scale=kind==='teeth'?.55:kind==='shovel'?.7:.75;heldTool.scale.setScalar(scale);
  heldTool.rotation.set(mode==='litter'?-.7:0,0,kind==='pet'?-.25:kind==='brush'?-.2:kind==='shovel'?-.15:-.1);
  if(kind==='kiss'){heldTool.rotation.set(0,0,0);const remaining=Math.max(0,kissTouchUntil-performance.now()),pulse=!reduced&&remaining>0?Math.sin((1-Math.min(1,remaining/750))*Math.PI):0;heldTool.position.z-=pulse*.12;heldTool.scale.multiplyScalar(1-pulse*.10);}
  if(kind==='pat'){const age=Math.max(0,performance.now()-patPulseAt),pulse=age<350?Math.sin(Math.min(1,age/350)*Math.PI)*Math.exp(-age/400):0;heldTool.rotation.x=-.4;heldTool.position.z-=pulse*.12;heldTool.position.y-=pulse*.035;}
  if(kind==='teeth'){heldTool.position.x+=.03;heldTool.position.y-=.07;}
  if(kind==='shovel'){heldTool.position.y+=.12;const age=performance.now()-litterDigPulseAt,pulse=!reduced&&age>=0&&age<320?Math.sin(age/320*Math.PI):0;heldTool.position.y-=pulse*.22;heldTool.rotation.x-=pulse*.3;if(carriedWasteId===null)heldTool.position.x+=.32-pulse*.16;if(carriedWasteId!==null){if(!heldTool.getObjectByName('load')){const load=poop(heldTool,.22);load.name='load';load.position.set(0,-.18,.1);load.rotation.x=.7;}}else{const load=heldTool.getObjectByName('load');if(load)clearGroup(load);}}
 }
 function alignChuru(){if(!heldTool||mode!=='churu'||!stage)return;scene.updateMatrixWorld(true);const b=projectBounds(heldTool.userData.churu?.packet||heldTool,camera,renderer.domElement),r=stage.getBoundingClientRect(),el=document.querySelector('#churuStick');el.style.left=`${b.left-r.left-12}px`;el.style.top=`${b.top-r.top}px`;el.style.width=`${b.width+24}px`;el.style.height=`${b.height}px`;el.style.transform='none';}
 function buildLitter(){litter=group(scene,-.5,0,0);const tray=objectModel('toilet');tray.scale.set(2.6,1,2.55);litter.add(tray);
  // Tiny individual grains keep the sand visibly faceted in close-up.
  for(let i=0;i<95;i++){const x=((i*31)%97)/97*2.85-1.42,z=((i*53)%101)/101*2.1-1.05;ball(litter,i%3?'#c9c3a9':'#ded4bb',x,.31,z,.028,.016,.025);}
  bin=objectModel('bin');bin.position.set(1.87,0,-.25);bin.scale.setScalar(1.03);scene.add(bin);
 }
 function updateLitter(dt){const list=state.litter.waste,sig=list.map(w=>w.id).join(',');if(sig!==wasteSig){for(const m of wastes.values())clearGroup(m);wastes.clear();for(const w of list){const p=createBuriedWaste(litter,w,.29),[x,z]=WASTE_SPOTS[w.spot];p.position.set((x-50)/100*2.85,.32,(z-50)/100*2.1);wastes.set(w.id,p);}wasteSig=sig;}
  scene.updateMatrixWorld(true);const r=stage.getBoundingClientRect();
  for(const w of list){const p=wastes.get(w.id);p.visible=w.id!==carriedWasteId;updateBuriedWaste(p,w,dt,reduced);p.updateMatrixWorld(true);const target=litterExposed(w)?p.userData.wasteModel:p.userData.hit,b=projectBounds(target,camera,renderer.domElement),button=document.querySelector(`[data-waste="${w.id}"]`);if(button){button.style.left=`${b.left-r.left-6}px`;button.style.top=`${b.top-r.top-6}px`;button.style.width=`${b.width+12}px`;button.style.height=`${b.height+12}px`;button.style.transform='none';}}
  const b=projectBounds(bin,camera,renderer.domElement),button=document.querySelector('#litterBin');button.style.left=`${b.left-r.left-8}px`;button.style.top=`${b.top-r.top-8}px`;button.style.width=`${b.width+16}px`;button.style.height=`${b.height+16}px`;button.style.right='auto';button.style.bottom='auto';
 }
 function frame(ms){requestAnimationFrame(frame);if(ms-last<16||document.hidden)return;const dt=Math.min(.1,(ms-last)/1000||1/30);last=ms;const next=activeMode();if(next!==mode)setMode(next);if(!mode)return;
  if(mode==='nails'){if(cat)cat.visible=false;for(const g of knots.values())g.visible=false;nailGraphics.update(ms);scene.updateMatrixWorld(true);renderer.render(scene,camera);return;}
  const decor=mode==='photo'?photoPreviewDecor():mode==='bath'?bathDecor(state.decor):state.decor,sig=levels()+JSON.stringify(decor)+JSON.stringify(decorItem(decor.fur)?.furPalette)+mode;if(catSig!==sig){rebuildCat(decor);catSig=sig;}
  if(mode==='bath'){cat.visible=true;cat.userData.cat.head.rotation.x=Math.sin(ms/1000*.8)*.02;updateBathCat(cat,state.bath,ms/1000,true);updateTool(ms/1000,dt);scene.updateMatrixWorld(true);renderer.render(scene,camera);return;}
  cat.visible=mode!=='litter';if(mode==='brush')updateKnots();else for(const g of knots.values())g.visible=false;
  updateFace(ms/1000);if(mode==='pat'){const age=Math.max(0,ms-patPulseAt),pulse=age<350?Math.sin(age/350*Math.PI)*Math.exp(-age/400):0;applyPatPose(cat,pulse,ms/1000);if(!patToolPlaced){const b=projectBounds(cat.userData.cat.rump,camera,renderer.domElement),r=stage.getBoundingClientRect(),el=document.querySelector('#zoomTool');el.style.left=`${b.left+b.width/2-r.left}px`;el.style.top=`${b.top+b.height/2-r.top}px`;patToolPlaced=true;}}updateTool(ms/1000,dt);if(mode==='litter')updateLitter(dt);scene.updateMatrixWorld(true);renderer.render(scene,camera);
 }
 for(const selector of Object.values(stages))new ResizeObserver(resize).observe(document.querySelector(selector));
 requestAnimationFrame(frame);
 window.nyangBathView={zones:()=>mode==='bath'&&cat?bathScreenZones(cat,camera,renderer.domElement):[],get cat(){return mode==='bath'?cat:null;}};
 window.nyangCloseup={get view(){return {mode,litter:mode==='litter'?[...wastes].map(([id,g])=>({id,visible:g.visible,reveal:g.userData.reveal,covered:g.userData.cover.visible,poopVisible:g.userData.wasteModel.visible,bounds:projectBounds(g.userData.hit,camera,renderer.domElement).toJSON()})):[],rump:mode==='pat'&&cat?.userData.cat.rump?projectBounds(cat.userData.cat.rump,camera,renderer.domElement).toJSON():null,rearPose:mode==='pat'?cat?.rotation.y:null,tongueHeight:cat?cat.userData.cat.tongue.scale.y*2:0,pasteLength:heldTool?.userData.churu?.length||0,stickBounds:mode==='churu'&&heldTool?projectBounds(heldTool.userData.churu.packet,camera,renderer.domElement).toJSON():null,knots:[...knots].filter(([id,g])=>g.visible).map(([id,g])=>({id,colors:g.userData.furColors,bounds:projectBounds(g,camera,renderer.domElement).toJSON()})),head:cat&&mode&&mode!=='nails'?projectBounds(cat.userData.cat.head,camera,renderer.domElement).toJSON():null,teeth:mode==='teeth'?cat.userData.cat.toothSpots.map((g,id)=>({id,visible:g.visible,bounds:projectBounds(g,camera,renderer.domElement).toJSON()})):[]};}};
}
