import {T,group,createCat,catGrowthProfile} from './models3d.js?v=117';
import {applyPlayPose,resetCatPose} from './poses3d.js?v=126';
import {createPlaySet,createPlayProp,createTetrisBlock} from './play-scenes3d.js?v=127';
import {contactShadow} from './render-quality.js?v=92';

// All minigames share one live canvas. Existing DOM controls still own hit
// testing, keyboard focus, scores, timers and rewards.
export function initPlayGraphics({makeRenderer,lightScene,clearGroup}){
 let renderer;try{renderer=makeRenderer({shadows:true});}catch(error){console.warn('Live play rendering unavailable',error);return;}renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.domElement.className='play-canvas';renderer.domElement.setAttribute('aria-hidden','true');
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.2,3.2,2,-2,.1,40);lightScene(scene,true);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,0,1),0),pool=new Map(),listeners=new WeakSet();
 let stage=null,set=null,kind='',signature='',width=0,height=0,last=0,pulseAt=-10000,pulsePoint=new T.Vector3(),lastPlayer=-1,mazePlayer=null,mazeGoal=null;
 function activeStage(){if(!document.querySelector('#modal').open)return null;return document.querySelector('#modalBody .catch-arena,#modalBody .jump-arena,#modalBody .fishing-scene,#modalBody .playfield,#modalBody .cat-maze,#modalBody .sequence-cat,#modalBody .tetris-board');}
 function point(x,y){ray.setFromCamera(new T.Vector2(x/width*2-1,1-y/height*2),camera);return ray.ray.intersectPlane(plane,new T.Vector3())||new T.Vector3();}
 function rectPoint(node,bottom=false){const a=node.getBoundingClientRect(),r=stage.getBoundingClientRect();return point(a.left-r.left+a.width/2,a.top-r.top+(bottom?a.height:a.height/2));}
 function resize(){if(!stage)return;width=stage.clientWidth;height=stage.clientHeight;if(!width||!height)return;renderer.setSize(width,height,false);const aspect=width/height,h=kind==='tetris'?22.4:kind==='maze'?((set?.size||7)>7?6.3:7.8):kind==='sequence'?2.25:kind==='fishing'?3.45:3.8;camera.left=-h*aspect/2;camera.right=h*aspect/2;camera.top=h/2;camera.bottom=-h/2;
  if(kind==='tetris'){camera.position.set(0,0,25);camera.lookAt(0,0,0);}else if(kind==='maze'){camera.position.set(0,7,6.8);camera.lookAt(0,0,0);}else if(kind==='sequence'){camera.position.set(0,1.2,7);camera.lookAt(0,.9,0);}else{camera.position.set(0,1,8);camera.lookAt(0,kind==='fishing'?-.35:0,0);}camera.updateProjectionMatrix();camera.updateMatrixWorld();}
 function connect(next){
  if(stage)stage.classList.remove('live-play');for(const p of pool.values())clearGroup(p.obj);pool.clear();clearGroup(set?.root);stage=next;lastPlayer=-1;mazePlayer=null;mazeGoal=null;
  if(!stage){renderer.domElement.remove();set=null;return;}
  kind=stage.classList.contains('tetris-board')?'tetris':stage.classList.contains('catch-arena')?'catch':stage.classList.contains('jump-arena')?'jump':stage.classList.contains('fishing-scene')?'fishing':stage.classList.contains('cat-maze')?'maze':stage.classList.contains('sequence-cat')?'sequence':'ball';
  set=createPlaySet(kind,levels(),state.decor,decorItem,kind==='maze'?{size:Math.round(Math.sqrt(stage.querySelectorAll('.maze-cell').length))||7}:{});scene.add(set.root);stage.prepend(renderer.domElement);stage.classList.add('live-play');signature=levels()+JSON.stringify(state.decor);width=height=0;resize();
  if(!listeners.has(stage)){stage.addEventListener('pointerdown',e=>{if(e.target.closest('#targetBall')){const r=stage.getBoundingClientRect();pulsePoint.copy(point(e.clientX-r.left,e.clientY-r.top));pulseAt=performance.now();}});listeners.add(stage);}
  const ring=new T.Mesh(new T.RingGeometry(.13,.15,32),new T.MeshBasicMaterial({color:'#e9c376',transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));set.effects.add(ring);set.burst=ring;
 }
 function entity(key,prop,node,options={}){
  let entry=pool.get(key);if(!entry){const obj=prop==='cat'?createCat(levels(),state.decor,decorItem):createPlayProp(prop);obj.scale.setScalar(1);obj.updateMatrixWorld(true);const b=new T.Box3().setFromObject(obj);obj.name='play-entity-'+key;entry={obj,center:b.getCenter(new T.Vector3()),size:b.getSize(new T.Vector3()),minY:b.min.y,seen:true};pool.set(key,entry);set.props.add(obj);}
  entry.seen=true;const r=node.getBoundingClientRect(),p=rectPoint(node,!!options.feet),scale=Math.min(1.8,(options.size||r.width/width*(camera.right-camera.left))/Math.max(entry.size.x,.01));
  entry.obj.scale.setScalar(options.scale||scale);entry.obj.position.copy(p);if(!options.feet)entry.obj.position.addScaledVector(entry.center,-(options.scale||scale));
  if(options.groundY!==undefined)entry.obj.position.y=Math.max(entry.obj.position.y,options.groundY-entry.minY*(options.scale||scale)+.02);
  return entry.obj;
 }
 function updateMaze(t){
  const cells=[...stage.querySelectorAll('.maze-cell')];if(!cells.length)return;
  // v127: any maze size; the board keeps its size and the tiles, cat and fish scale with the step.
  const n=set.size||7,step=set.step||.8,k=step/.8,mid=(n-1)/2,cellAt=(i,y)=>new T.Vector3((i%n-mid)*step,y,(Math.floor(i/n)-mid)*step);
  if(!set.grid){set.grid=[];for(let i=0;i<cells.length;i++){const wall=cells[i].classList.contains('maze-wall'),o=createPlayProp(wall?'crate':'none');if(wall){o.position.copy(cellAt(i,.28*k));o.scale.set(1.18*k,.95*k,1.18*k);set.floor.add(o);}else{clearGroup(o);}
    set.grid.push(wall);}
   // A continuous cream board lies under the raised wooden hedge walls.
   const cat=createCat(levels(),state.decor,decorItem);cat.scale.setScalar(.32*Math.min(1,k*1.25));set.entities.add(cat);mazePlayer=cat;
   const home=Math.max(0,cells.findIndex(c=>c.dataset.mazeKind==='home'));mazeGoal=createPlayProp('bed');mazeGoal.scale.setScalar(.44*Math.min(1,k*1.25));mazeGoal.position.copy(cellAt(home,.04));set.entities.add(mazeGoal);
  }
  const idx=cells.findIndex(n=>n.classList.contains('maze-player'));if(idx<0)return;const target=cellAt(idx,.06),moving=mazePlayer.position.distanceTo(target)>.035*k;if(lastPlayer<0||reduce)mazePlayer.position.copy(target);else{if(moving)mazePlayer.rotation.y=Math.atan2(target.x-mazePlayer.position.x,target.z-mazePlayer.position.z);mazePlayer.position.lerp(target,.3);}if(moving&&!reduce)applyPlayPose(mazePlayer,'yarn',t*2);else resetCatPose(mazePlayer);lastPlayer=idx;
  for(let i=0;i<cells.length;i++){if(cells[i].dataset.mazeKind!=='fish')continue;const key='maze-fish-'+i;let e=pool.get(key);if(!e){const obj=createPlayProp('fish');obj.scale.setScalar(.68*Math.min(1,k*1.25));obj.position.copy(cellAt(i,.30*k));set.entities.add(obj);e={obj};pool.set(key,e);}e.seen=true;e.obj.rotation.y=reduce?0:t*.6;e.obj.position.y=.3*k+(reduce?0:Math.sin(t*2+i)*.035*k);}
 }
 function update(t,dt){
  for(const e of pool.values())e.seen=false;
  if(kind==='tetris'){
   for(const node of stage.querySelectorAll('[data-cell]')){const color=Number(node.dataset.block);if(!color)continue;const i=Number(node.dataset.cell),ghost=node.dataset.ghost==='1',key='block-'+i+'-'+color+'-'+ghost;let e=pool.get(key);if(!e){const obj=createTetrisBlock(color,ghost);obj.name=key;obj.position.set(i%10-4.5,9.5-Math.floor(i/10),.08);set.props.add(obj);e={obj};pool.set(key,e);}e.seen=true;}
  }else if(kind==='maze')updateMaze(t);
  else if(kind==='sequence'){
   const lit=document.querySelector('.sequence-pad.lit'),i=lit?Number(lit.id.slice(-1)):-1,c=set.cat.userData.cat;c.head.rotation.z=reduce?0:i>=0?(i%2?-.10:.10):Math.sin(t*1.6)*.025;c.frontLegs.forEach((p,j)=>p.rotation.x=i>=0&&j===i%2?-.8:0);
  }else if(kind==='fishing'){
   const pull=document.querySelector('#pullRod')?.disabled;set.rod.rotation.z=pull?.17:0;
   for(let i=0;i<set.ripples.length;i++){const r=set.ripples[i],phase=reduce?.3:((t*.35+i*.25)%1);r.scale.setScalar(.3+phase*2);r.material.opacity=(1-phase)*.45;}
   set.swimmers.forEach((f,i)=>{f.position.x=.8+(i-1)*.5+(reduce?0:Math.sin(t*.7+i)*.25);f.position.z=.1+(i%2)*.4+(reduce?0:Math.cos(t*.8+i)*.1);f.rotation.z=reduce?0:Math.sin(t*.7+i)*.12;});
   set.bobber.position.copy(new T.Vector3(1.6,-.51,.15).applyEuler(set.rod.rotation).add(set.rod.position));set.bobber.position.y+=reduce?0:Math.sin(t*2)*.012;set.cat.userData.cat.head.rotation.z=pull?-.06:0;
  }else{
   if(kind==='ball'){const node=stage.querySelector('#targetBall');if(node){const o=entity('ball','yarn',node);o.rotation.y=reduce?0:t*.6;o.rotation.z=reduce?0:Math.sin(t*2)*.06;}}
   if(kind==='catch'){
    const b=stage.querySelector('#basket');if(b)entity('basket','basket',b,{size:.88,groundY:-1.37});
    for(const node of stage.querySelectorAll('.falling-fish')){const bad=node.dataset.dropKind==='bone',o=entity(node.id,bad?'bone':'fish',node,{size:.58});o.rotation.z=reduce?0:Math.sin(t*3+Number(node.id.split('-')[1]))*.18;}
   }
   if(kind==='jump'){
    const runner=stage.querySelector('#runnerCat');if(runner){const cat=entity('runner','cat',runner,{feet:true,scale:.51,groundY:-1.37});applyPlayPose(cat,'yarn',reduce?0:t*2.7);cat.rotation.y=Math.PI*.4;}
    for(const node of stage.querySelectorAll('.jump-box'))entity(node.id,node.dataset.propKind==='basket'?'basket':'crate',node,{size:.65,groundY:-1.37});
    if(!reduce)set.scenery.forEach((o,i)=>{o.position.x=4.8-((t*(i<6?.35:.12)+i*1.7)%9.6);});
   }
  }
  for(const [key,e] of pool)if(!e.seen){clearGroup(e.obj);pool.delete(key);}
  const age=(performance.now()-pulseAt)/500;if(set.burst){set.burst.visible=age>=0&&age<1;if(set.burst.visible){set.burst.position.copy(pulsePoint);set.burst.position.z=.9;set.burst.scale.setScalar(1+age*4);set.burst.material.opacity=(1-age)*.75;}}
 }
 function frame(ms){requestAnimationFrame(frame);if(document.hidden||ms-last<(reduce?100:16))return;const dt=Math.min(.08,(ms-last)/1000||.02);last=ms;const next=activeStage();if(next!==stage)connect(next);if(!stage)return;if(renderer.domElement.parentElement!==stage)stage.prepend(renderer.domElement);
  if(signature!==levels()+JSON.stringify(state.decor)){const same=stage;connect(same);}if(stage.clientWidth!==width||stage.clientHeight!==height)resize();update(ms/1000,dt);renderer.render(scene,camera);
 }
 window.nyangPlayGraphics={get view(){return {kind:stage?kind:null,live:!!stage,entities:pool.size,canvas:renderer.domElement.width,age:catGrowthProfile(levels()).level};}};
 requestAnimationFrame(frame);
}
