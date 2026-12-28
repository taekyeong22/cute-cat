import {wallPatternMaterial,floorPlankColor,floorIcing} from './decor-patterns3d.js?v=122';
import {createPlayProp} from './play-scenes3d.js?v=133';
import {windowSwatch,wallShelfSwatch} from './nooks3d.js?v=133';
import {EXTRA,T,group,box,ball,cyl,cone,line,star,heart,fish,flower,poop,tool,objectModel,curtainModel,createCat} from './models3d.js?v=133';

// UI illustrations are rendered from the same low-poly meshes as the room.
// A single offscreen renderer produces cached images, rather than one WebGL
// context per button or catalogue item.
export function initGraphics({makeRenderer,lightScene,clearGroup}){
 const renderer=makeRenderer();renderer.setPixelRatio(1);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.5,1.5,1.5,-1.5,.1,30),cache=new Map();lightScene(scene);
 function swatch(item){const g=group(),c=item.color;
  if(item.slot==='wall'){box(g,'#bea786',0,-.05,.2,1.5,.12,1.2);const back=box(g,c,0,.65,-.32,1.5,1.35,.12),side=box(g,c,-.7,.65,.2,.12,1.35,1.15);const bm=wallPatternMaterial(item,c,[1.5,1.35]),sm=wallPatternMaterial(item,c,[1.15,1.35]);if(bm){back.material=bm;side.material=sm;}const f=flower(g,'#d4ae98',.15);f.position.set(.12,.76,-.23);}
  else if(item.slot==='floor'){const icing=floorIcing(item);for(let i=0;i<5;i++)for(let j=0;j<2;j++){box(g,new T.Color(floorPlankColor(item,i,j,c)).multiplyScalar(.96+(i%3)*.025).getStyle(),j*.72-.36,0,i*.25-.5,.71,.12,.24);if(icing)for(const e of [-1,1])box(g,icing,j*.72-.36+e*.3,.065,i*.25-.5,.03,.01,.17);}}
  else if(item.slot==='rug'&&EXTRA.rug[item.kind]){EXTRA.buildRug(g,item);g.scale.setScalar(.5);}
  else if(item.slot==='rug'){const m=cyl(g,item.palette[0],0,.05,0,.8,.8,.09,20);m.scale.z=.7;const top=cyl(g,c,0,.11,0,.72,.72,.03,20);top.scale.z=.7;}
  else if(item.slot==='curtain'){box(g,'#bcd3d5',0,.55,0,1.1,1.3,.06);box(g,'#e9dcc5',0,.55,.055,.045,1.3,.04);for(const side of [-1,1]){const fabric=curtainModel(item);fabric.position.set(side*.44,.55,.12);fabric.scale.setScalar(.65);g.add(fabric);}box(g,'#b69a76',0,1.3,0,1.4,.06,.1);}
  else if(item.slot==='ornament'){
   if(['cloudmobile','lanterns','heartmobile','leafgarland','macrame','xmasgarland'].includes(item.kind)){const mobile=objectModel(item.kind,c);mobile.scale.setScalar(.42);g.add(mobile);return g;}
   if(item.kind==='none')return objectModel('none');line(g,[[-.8,.8,0],[0,.58,0],[.8,.8,0]],'#a89275',.016);
   for(let i=0;i<5;i++){const x=(i-2)*.34,y=.61+Math.abs(i-2)*.06;if(item.kind==='garland'){const f=cone(g,['#d2a49b','#d8c18c','#a8bb9d','#b7abc9'][i%4],x,y-.16,0,.14,.3,3);f.rotation.z=Math.PI;}
    else if(item.kind==='stars'){line(g,[[x,y,0],[x,y-.3,0]],'#b4a484',.009);const s=star(g,c,.13);s.position.set(x,y-.35,0);}
    else{line(g,[[x,y,0],[x,y-.16,0]],'#9b8d72',.012);ball(g,c,x,y-.22,0,.075,.1,.075);}}
  }return g;
 }
 function model(key,item){
  if(item){if(['head','neck','back','outfit','fur','face'].includes(item.slot)){const d={head:'head-none',neck:'neck-none',back:'back-none',outfit:'outfit-none',face:'face-none',fur:state.decor.fur,[item.slot]:item.id};const cat=createCat(25,d,decorItem);if(cat.userData.cat.gearBack.userData.flat)cat.rotation.y=2.5;return cat;}if(item.kind==='none')return objectModel('none');if(item.slot==='sill')return windowSwatch(item);if(item.slot==='wallshelf')return wallShelfSwatch(item);if(['wall','floor','rug','curtain','ornament'].includes(item.slot))return swatch(item);return objectModel(item.kind,item.color);}
  if(['pet','pat','brush','teeth','shovel','churu','clippers','bathsoap','bathwater','bathdryer'].includes(key))return tool(key);
  if(key==='poop')return poop(null,.5);
  if(key==='blocks')return createPlayProp('block-cluster');
  if(key==='cat')return createCat(levels(),state.decor,decorItem);
  const g=group();
  if(key==='merge'){for(let i=0;i<4;i++)box(g,['#e8d5ae','#c1cea6','#d9b29e','#ddb986'][i],(i%2-.5)*.50,.16,Math.floor(i/2)*.5-.25,.43,.32,.43);return g;}
  if(key==='heart')return heart(g,'#d7a39a',.48),g;
  if(key==='star')return star(g,'#e4c575',.48),g;
  if(key==='flower')return flower(g,'#d6a0a8',.34),g;
  if(key==='paw'){ball(g,'#cfaa83',0,-.04,0,.27,.22,.1);for(let i=0;i<4;i++)ball(g,'#e0be97',-.3+i*.2,.23+((i===1||i===2)?.1:0),0,.09,.13,.08);return g;}
  if(key==='bow'){for(const side of [-1,1]){const m=cone(g,'#d49b9e',side*.27,0,0,.25,.45,3);m.rotation.z=side*Math.PI/2;}ball(g,'#e2b2ae',0,0,.05,.13);return g;}
  if(key==='sun'){ball(g,'#e4c37d',0,0,0,.32);for(let i=0;i<8;i++){const a=i*Math.PI/4,m=box(g,'#ead198',Math.cos(a)*.48,Math.sin(a)*.48,0,.14,.04,.07);m.rotation.z=a;}return g;}
  if(key==='cloud'){for(let i=0;i<3;i++)ball(g,'#d7ded6',(i-1)*.27,i===1?.1:0,0,.32,.23,.18);return g;}
  if(key==='bone'){box(g,'#e9dfc7',0,0,0,.58,.13,.12);for(const x of [-.32,.32])for(const y of [-.08,.08])ball(g,'#f0e6d0',x,y,0,.12);return g;}
  if(key==='basket'){box(g,'#bfa078',0,.2,0,.85,.4,.55);for(let i=0;i<6;i++)box(g,'#d8bf94',-.35+i*.14,.2,.29,.04,.36,.03);line(g,[[-.4,.38,0],[-.35,.8,0],[.35,.8,0],[.4,.38,0]],'#a38963',.035);return g;}
  if(key==='rod'){line(g,[[-.35,-.45,0],[.2,.5,0],[.5,.7,0]],'#a98b65',.04);line(g,[[.5,.7,0],[.62,-.25,0],[.48,-.43,0],[.4,-.3,0]],'#9bafa8',.012);return g;}
  if(key==='kibble'||key==='wet'||key==='fishfood'){
   const bowl=objectModel('bowl');g.add(bowl);if(key==='kibble')for(let i=0;i<13;i++)ball(g,i%2?'#ab7f4b':'#c2975f',Math.cos(i*2.4)*i*.015,.34,Math.sin(i*2.4)*i*.015,.04,.03,.04);
   else if(key==='wet'){cyl(g,'#be9581',0,.32,0,.24,.24,.03,12);for(let i=0;i<6;i++)ball(g,'#d4ac96',Math.cos(i*2.2)*.14,.35,Math.sin(i*2.2)*.14,.04,.02,.04);}
   else{const f=fish(g,'#c4ad8a',.21);f.rotation.x=-Math.PI/2;f.position.y=.34;}return g;
  }
  if(key==='fish')return fish(g,'#98b7ba',.52),g;
  return objectModel(key,key==='yarn'?'#d6a18e':'#a6b59a');
 }
 function thumbnail(key,item){const cacheKey=item?'item:'+item.id+(item.slot==='fur'?JSON.stringify(item.furPalette):'')+(['head','neck','back','outfit','face'].includes(item.slot)?':'+JSON.stringify(decorItem(state.decor.fur)?.furPalette):''):key==='cat'?'cat:'+levels()+[state.decor.fur,state.decor.outfit,state.decor.head,state.decor.neck,state.decor.back,state.decor.face].join('|')+JSON.stringify(decorItem(state.decor.fur)?.furPalette):key.startsWith('age-')?key+JSON.stringify(decorItem(state.decor.fur)?.furPalette):key;if(cache.has(cacheKey))return cache.get(cacheKey);
  const obj=model(key,item);scene.add(obj);scene.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(obj),center=key.startsWith('age-')?new T.Vector3(0,.9,0):b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3());
  const front=['pet','pat','brush','teeth','churu','bow','paw','heart','star','flower','rod','sun','cloud','bone'].includes(key)||['head','neck','back','outfit','fur','wallart','face'].includes(item?.slot);
  camera.position.copy(center).add(new T.Vector3(front?1:3,front?.65:2.7,front?6:4));camera.lookAt(center);
  const extent=key.startsWith('age-')?1.12:Math.max(size.x,size.y,size.z)*.82+.06,aspect=1.23;camera.left=-extent*aspect;camera.right=extent*aspect;camera.top=extent;camera.bottom=-extent;camera.updateProjectionMatrix();
  renderer.setSize(296,240,false);renderer.setClearColor('#000000',0);renderer.render(scene,camera);const url=renderer.domElement.toDataURL('image/png');cache.set(cacheKey,url);if(cache.size>240)cache.delete(cache.keys().next().value);clearGroup(obj);return url;
 }
 function illustration(kind){const key='scene:'+kind;if(cache.has(key))return cache.get(key);const g=group(scene),pond=kind==='fishing';
  box(g,pond?'#b0c8c6':'#e3d6bb',0,-.14,0,7,.28,4.5);if(pond){for(let i=0;i<9;i++)box(g,'#c9ded5',-.5+(i%3)*.6,.012,-.6+Math.floor(i/3)*.7,.38,.015,.025);box(g,'#c8d0a4',-2.8,.06,0,1.5,.3,4.4);}
  else for(let i=0;i<9;i++)box(g,'#d8c6a8',0,.012,-2+i*.5,7,.01,.015);
  for(const [x,z] of [[-2.5,-1.4],[2.7,-1.5]]){const p=objectModel('green','#9daa85');p.position.set(x,0,z);p.scale.setScalar(.8);g.add(p);}
  if(kind==='jump'){for(let i=0;i<4;i++)ball(g,['#b3bd9b','#c6cba9'][i%2],-2+i*1.5,-.05,-1.7,.9,.7,.5);}
  camera.position.set(1.5,4,7);camera.lookAt(0,0,0);camera.left=-3.9;camera.right=3.9;camera.top=2.45;camera.bottom=-2.45;camera.updateProjectionMatrix();renderer.setSize(960,600,false);renderer.setClearColor('#eeecdf',1);renderer.render(scene,camera);const url=renderer.domElement.toDataURL('image/png');cache.set(key,url);clearGroup(g);return url;
 }
 const img=(src,cls='lp-icon',alt='')=>{const n=document.createElement('img');n.src=src;n.className=cls;n.alt=alt;n.draggable=false;return n;};
 const actionKeys={pet:'pet',pat:'pat',feed:'kibble',play:'yarn',brush:'brush',sleep:'moonlamp',churuBtn:'churu',teethBtn:'teeth',scoopBtn:'shovel',wandBtn:'rod',nailsBtn:'clippers',bathBtn:'bathsoap'};document.querySelectorAll('.action-icon').forEach(n=>{const button=n.closest('.action'),key=actionKeys[button.dataset.action||button.id];if(key)n.replaceChildren(img(thumbnail(key),'action-img'));});
 document.querySelectorAll('.bath-tool-icon').forEach(n=>n.replaceChildren(img(thumbnail(n.dataset.toolModel),'bath-tool-img')));
 let avatarSignature='';function refreshAvatar(){const signature=levels()+JSON.stringify([state.decor.fur,state.decor.outfit,state.decor.head,state.decor.neck,state.decor.back,state.decor.face])+JSON.stringify(decorItem(state.decor.fur)?.furPalette);if(signature!==avatarSignature){avatarSignature=signature;document.querySelector('.avatar').replaceChildren(img(thumbnail('cat'),'avatar-img'));}}
 const originalLook=renderCatLook;renderCatLook=function(d){originalLook(d);refreshAvatar();};refreshAvatar();document.querySelector('.brand-icon').replaceChildren(img(thumbnail('paw'),'brand-img'));
 document.querySelector('.coin').replaceChildren(img(thumbnail('coin'),'coin-img'));
 decorThumb=function(item){return `<img class="decor-thumb lp-decor-thumb" src="${thumbnail('',item)}" alt="" draggable="false">`;};
 const emojiMap={'🔢':'merge','🧩':'blocks','🐈':'cat','🐱':'cat','🐾':'paw','🧶':'yarn','🐟':'fish','🐠':'fish','🦴':'bone','🧺':'basket','🃏':'card','🎣':'rod','📦':'box','🏠':'bed','🧭':'star','💗':'heart','❤️':'heart','🌸':'flower','⭐':'star','🌟':'star','🎀':'bow','👑':'star','🦋':'flower','🥣':'kibble','🥫':'wet','🍚':'kibble','🤚':'pet','🪮':'brush','🪥':'teeth','🪏':'shovel','🗑️':'bin','☁️':'cloud','☁':'cloud','☀️':'sun','🌤️':'sun','⛅':'cloud','🌧️':'cloud','🌦️':'cloud','⛈️':'cloud','🌨️':'cloud','🌫️':'cloud','🌙':'moonlamp','🌿':'green','🛋':'sofa','🪵':'box','🪟':'curtain','🎨':'flower','💡':'floorlamp','💩':'poop','💤':'moonlamp','🎮':'yarn'};
 const emojiPattern=new RegExp(Object.keys(emojiMap).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'gu');
 const svgMap={'i-paw':'paw','i-heart':'heart','i-sun':'sun','i-moon':'moonlamp','i-bowl':'kibble','i-ball':'yarn','i-brush':'brush','i-shop':'sofa'};
 const excluded='script,style,svg,.tetris-board,.merge-board,option,select,textarea,#catBtn,#zoomTool,#dentalBrush,#litterShovel,#churuStick,.room-art,.icon-defs';
 function decorate(root){if(!root.isConnected)return;const el=root.nodeType===1?root:root.parentElement;if(!el||el.closest(excluded))return;
  const uses=el.matches('svg')?[el]:[...el.querySelectorAll('svg')];for(const svg of uses){if(svg.closest('.room-art,#catBtn,#zoomTool,#dentalBrush,#litterShovel,#churuStick,.icon-defs'))continue;const use=svg.querySelector('use'),key=use&&svgMap[use.getAttribute('href')?.slice(1)];if(key)svg.replaceWith(img(thumbnail(key),'lp-icon '+(svg.getAttribute('class')||'')));}
  const texts=[];if(root.nodeType===3)texts.push(root);else{const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);while(walker.nextNode())texts.push(walker.currentNode);}
  for(const text of texts){if(!text.parentElement||text.parentElement.closest(excluded))continue;emojiPattern.lastIndex=0;const value=text.nodeValue;if(!emojiPattern.test(value))continue;emojiPattern.lastIndex=0;const frag=document.createDocumentFragment();let end=0;for(const m of value.matchAll(emojiPattern)){if(m.index>end)frag.append(value.slice(end,m.index));const key=emojiMap[m[0]],source=key==='poop'?thumbnail('poop'):key==='curtain'?thumbnail('',decorItem('curtain-ivory')):thumbnail(key);frag.append(img(source,'lp-icon',m[0]));end=m.index+m[0].length;}if(end<value.length)frag.append(value.slice(end));text.replaceWith(frag);}
  const areas=el.matches('.catch-arena,.playfield,.jump-arena,.fishing-scene')?[el]:el.querySelectorAll('.catch-arena,.playfield,.jump-arena,.fishing-scene');for(const area of areas){if(area.dataset.lowpoly)continue;area.dataset.lowpoly='true';area.style.backgroundImage=`url("${illustration(area.classList.contains('fishing-scene')?'fishing':area.classList.contains('jump-arena')?'jump':'play')}")`;area.classList.add('lp-game-scene');}
 }
 decorate(document.body);const roots=new Set();let pending=false;const observer=new MutationObserver(records=>{for(const r of records){if(r.type==='characterData')roots.add(r.target);else r.addedNodes.forEach(n=>{if(n.nodeType===1||n.nodeType===3)roots.add(n);});}if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;const next=[...roots];roots.clear();for(const root of next)decorate(root);});}});observer.observe(document.body,{childList:true,subtree:true,characterData:true});
 window.nyangGraphics={get cached(){return cache.size;}};
}
