import {protectTouchSurface} from './view3d.js?v=118';
import {T,group,box,ball,sphere,cyl,cone,line,mesh,fish,objectModel,flower} from './models3d.js?v=117';

export function initServingGraphics({makeRenderer,lightScene,projectBounds,clearGroup}){
 const stage=document.querySelector('#servingStage'),renderer=makeRenderer({shadows:true}),scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2.2,-2.2,.1,30);lightScene(scene,true);renderer.domElement.className='serving-canvas';renderer.domElement.setAttribute('aria-hidden','true');stage.prepend(renderer.domElement);protectTouchSurface(stage);
 let root=null,bowl=null,pack=null,seal=null,lid=null,heldFish=null,food=null,water=null,drops=null,sig='',last=0;
 function bag(parent,color){const g=group(parent);const shape=new T.Shape();shape.moveTo(-.47,-.65);shape.lineTo(.47,-.65);shape.lineTo(.52,.5);shape.lineTo(.42,.68);shape.lineTo(-.42,.68);shape.lineTo(-.52,.5);shape.closePath();const body=mesh(g,new T.ExtrudeGeometry(shape,{depth:.27,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:1,steps:1}),color,0,0,-.15);body.name='food-package-body';const opening=box(g,'#746c51',0,.682,0,.80,.012,.24);opening.name='bag-opening';box(g,'#fff4df',0,-.03,.18,.65,.75,.025);const mark=fish(g,'#beaa7d',.23);mark.position.set(0,-.03,.22);for(const y of [-.49,.51])box(g,'#d8c6a0',0,y,.20,.83,.025,.02);return g;}
 function build(kind){clearGroup(root);root=group(scene);box(root,'#e5dfc9',0,-.12,0,9,.20,7);const mat=cyl(root,'#c7d1b5',0,.012,.12,1.06,1.06,.018,32);mat.scale.z=.8;
  bowl=objectModel(kind==='water'?'waterbowl':'bowl');bowl.scale.setScalar(2.15);root.add(bowl);bowl.name='preparation-bowl';
  food=group(root);food.name='preparation-food';water=null;lid=null;seal=null;heldFish=null;
  if(kind==='kibble'||kind==='fish'){
   pack=bag(root,kind==='kibble'?'#c1cbaa':'#d7b6a7');pack.name='preparation-package';
   if(kind==='kibble'){seal=box(pack,'#b0bb95',0,.63,.01,.98,.12,.34);seal.name='package-tear-strip';}
   else{heldFish=fish(root,'#a8bdbb',.30);heldFish.name='selected-fish';seal=null;}
  }else if(kind==='wet'){
   pack=group(root);pack.name='preparation-can';mesh(pack,new T.CylinderGeometry(.44,.44,.74,20,1,true),'#b9c2b8');mesh(pack,new T.CylinderGeometry(.45,.45,.49,20,1,true),'#d0ab9b');cyl(pack,'#d5dccc',0,-.37,0,.44,.44,.025,20);sphere(pack,'#b88a74',0,.32,0,.40,.035,.40).name='food-inside-can';const mark=fish(pack,'#fff0d1',.20);mark.position.set(0,0,.45);for(const y of [-.37,.37]){const rim=mesh(pack,new T.TorusGeometry(.445,.025,6,24),'#e2e5d8',0,y,0);rim.rotation.x=Math.PI/2;}
   lid=group(pack,0,.39,-.42);cyl(lid,'#d9ded2',0,0,.42,.43,.43,.025,20);seal=mesh(lid,new T.TorusGeometry(.105,.025,6,18),'#9ba898',0,.035,.64);seal.rotation.x=Math.PI/2;seal.name='can-pull-tab';
  }else{
   pack=group(root);pack.name='water-jug';cyl(pack,'#b1c8cc',0,0,0,.27,.39,.82,16);cyl(pack,'#e6eddf',0,.43,0,.30,.30,.07,16);const handle=mesh(pack,new T.TorusGeometry(.29,.055,6,16),'#d5e1db',.38,.06,0);handle.scale.x=.73;const spout=cyl(pack,'#b1c8cc',-.34,.27,0,.09,.15,.47,10);spout.rotation.z=.95;const flowerMark=flower(pack,'#eee0b7',.12);flowerMark.position.set(0,-.04,.34);
   water=bowl.getObjectByName('drinking-water-group');if(!water){water=cyl(bowl,'#8fc9d2',0,.22,0,.25,.25,.015,32);water.name='water-surface';}
  }
  drops=group(root);drops.name='falling-food-or-water';for(let i=0;i<22;i++)ball(drops,kind==='water'?'#9dced5':kind==='wet'?'#bb8c79':'#b38a54',0,0,0,kind==='water'?.028:.045,kind==='water'?.075:.035,.034);
 }
 function positionButton(id,obj,pad=0){if(!obj)return;const b=projectBounds(obj,camera,renderer.domElement),r=stage.getBoundingClientRect(),node=document.getElementById(id);node.style.left=b.left-r.left-pad+'px';node.style.top=b.top-r.top-pad+'px';node.style.width=Math.max(44,b.width+pad*2)+'px';node.style.height=Math.max(44,b.height+pad*2)+'px';}
 function pile(type,amount){while(food.children.length)clearGroup(food.children[0]);if(amount<=0)return;
  if(type==='kibble')for(let i=0;i<Math.ceil(amount*60);i++){const a=i*2.4,r=.06+Math.sqrt(i)*.054;ball(food,i%2?'#ad7e4b':'#c49a62',Math.cos(a)*r,.69+(i%4)*.022,Math.sin(a)*r,.064,.042,.053);}
  else if(type==='wet'){sphere(food,'#b78472',0,.71,0,.51*Math.sqrt(amount),.11*amount,.51*Math.sqrt(amount));for(let i=0;i<Math.ceil(12*amount);i++)ball(food,'#cea18a',Math.cos(i*2.4)*i*.03,.77,Math.sin(i*2.4)*i*.03,.09,.04,.08);}
  else if(type==='fish'){const f=fish(food,'#a8bebd',.48);f.rotation.x=-Math.PI/2;f.position.set(0,.72,0);}
 }
 let pileSig='';function update(s,t,dt){
  pack.position.set(s.pose.x,s.pose.y,0);pack.rotation.set(0,0,0);
  if(s.kind==='kibble'){pack.rotation.z=s.phase==='open'?0:s.motion>0?Math.PI*s.flip:0;seal.position.x=s.opened*.72;seal.position.y=.63+s.opened*.12;seal.rotation.z=s.opened*.2;seal.visible=s.opened<1;pack.getObjectByName('bag-opening').visible=s.opened>.25;}
  else if(s.kind==='wet'){lid.rotation.x=-s.opened*2.55;pack.rotation.z=s.flip*Math.PI;pack.getObjectByName('food-inside-can').visible=s.poured<.90;}
  else if(s.kind==='fish'){pack.position.set(s.phase==='pick'?0:.92,2.08,-.35);pack.scale.setScalar(.80);heldFish.visible=!s.finished;heldFish.position.set(s.phase==='pick'?0:s.pose.x,s.phase==='pick'?2.20+s.fishLift*.90:s.pose.y,s.phase==='pick'?-.35:.35);heldFish.rotation.z=.12;}
  else{pack.rotation.z=s.held?.95:0;if(water){water.visible=s.poured>.002;water.position.y=-.10*(1-s.poured);water.scale.set(1,1,1);}}
  const pouring=(s.kind==='water'&&s.held)||(s.kind==='wet'&&s.flip>=.88&&s.poured<1)||(s.kind==='kibble'&&s.phase==='pour'&&s.motion>0&&s.opened===1&&!s.finished);drops.visible=pouring;
  if(pouring){pack.updateMatrixWorld(true);const source=pack.localToWorld(new T.Vector3(s.kind==='water'?-.54:0,s.kind==='water'?.43:s.kind==='wet'?.39:.68,0));for(const [i,grain]of drops.children.entries()){const p=(t*1.7+i/22)%1,spread=s.kind==='water'?.02:.13;grain.position.set(source.x*(1-p)+Math.sin(i*3)*spread*p,.69+(source.y-.69)*(1-p),source.z*(1-p)+Math.cos(i*3)*spread*p);}}
  const ps=s.kind+Math.floor(s.poured*40);if(ps!==pileSig){pileSig=ps;if(s.kind!=='water')pile(s.kind,s.poured);}
  scene.updateMatrixWorld(true);positionButton('servingSeal',seal,12);positionButton('servingGrip',s.kind==='fish'&&s.phase==='place'?heldFish:pack,4);positionButton('servingTarget',bowl,0);
 }
 function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);const aspect=w/h,height=Math.max(4.45,3.0/aspect);camera.left=-height*aspect/2;camera.right=height*aspect/2;camera.top=height/2;camera.bottom=-height/2;camera.position.set(0,3.3,7);camera.lookAt(0,1.35,0);camera.updateProjectionMatrix();}
 const dragRay=new T.Raycaster();servingWorldAt=point=>{dragRay.setFromCamera(new T.Vector2(point.x*2-1,1-point.y*2),camera);return dragRay.ray.intersectPlane(new T.Plane(new T.Vector3(0,0,1),-.35),new T.Vector3());};
 new ResizeObserver(resize).observe(stage);
 function animate(ms){requestAnimationFrame(animate);if(!serving||!document.getElementById('servingZoom').open){last=ms;sig='';return;}const dt=Math.min(.06,(ms-last)/1000||.03);last=ms;advanceServing(dt);if(!serving)return;const next=serving.kind;if(next!==sig){build(next);sig=next;pileSig='';resize();}update(serving,ms/1000,dt);renderer.render(scene,camera);}
 requestAnimationFrame(animate);
}
