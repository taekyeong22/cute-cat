import {T,group,mesh,mat,box,ball,sphere,cyl,cone,line,star,flower,fish,objectModel,createCat} from './models3d.js?v=117';
import {contactShadow,surfaceMaterial} from './render-quality.js?v=92';
const bevelCache=new Map();
function softBox(p,c,x,y,z,w,h,d,r=.04){
 const key=[w,h,d,r].join();if(!bevelCache.has(key)){const s=new T.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-h/2);s.lineTo(a,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-b);s.lineTo(w/2,b);s.quadraticCurveTo(w/2,h/2,a,h/2);s.lineTo(-a,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,b);s.lineTo(-w/2,-b);s.quadraticCurveTo(-w/2,-h/2,-a,-h/2);const g=new T.ExtrudeGeometry(s,{depth:d-2*r,steps:1,bevelEnabled:true,bevelSegments:2,bevelSize:r,bevelThickness:r,curveSegments:3});g.translate(0,0,-d/2+r);g.userData.shared=true;bevelCache.set(key,g);}
 return mesh(p,bevelCache.get(key),c,x,y,z,1,1,1,{flatShading:false,roughness:.75});
}
function basket(){const g=group();const body=cyl(g,'#c49a68',0,0,0,.3,.22,.32,16);body.scale.z=.73;
 for(let i=0;i<3;i++){const hoop=mesh(g,new T.TorusGeometry(.26+i*.014,.014,5,24),'#e4bd86',0,-.09+i*.1,0);hoop.rotation.x=Math.PI/2;hoop.scale.z=.74;}
 for(let i=0;i<12;i++){const a=i*Math.PI/6;line(g,[[Math.cos(a)*.21,-.16,Math.sin(a)*.155],[Math.cos(a)*.30,.16,Math.sin(a)*.22]],'#dcb580',.012);}
 line(g,[[-.29,.13,0],[-.25,.46,0],[0,.59,0],[.25,.46,0],[.29,.13,0]],'#a77a50',.025);const rim=mesh(g,new T.TorusGeometry(.30,.035,6,24),'#e9c590',0,.16,0);rim.rotation.x=Math.PI/2;rim.scale.z=.73;return g;}
export const BLOCK_COLORS=['#e8eddf','#a9d3dc','#ead088','#c5afd8','#aed2b0','#dda7ae','#a7bada','#dfb291'];
export function createTetrisBlock(color,ghost=false){const g=group(),tile=softBox(g,BLOCK_COLORS[color]||BLOCK_COLORS[1],0,0,0,.94,.94,.26,.065);if(ghost){tile.material=mat(BLOCK_COLORS[color],{transparent:true,opacity:.20,depthWrite:false,flatShading:false,roughness:.8});tile.castShadow=false;}return g;}
export function createPlayProp(kind){
 if(kind==='cat')return createCat(1);
 if(kind==='block-cluster'){const root=group();for(const [x,y,c] of [[0,0,1],[1,0,3],[1,1,3],[2,1,3]]){const b=createTetrisBlock(c);b.scale.setScalar(.28);b.position.set((x-1)*.28,(y-.5)*.28,0);root.add(b);}return root;}
 if(kind==='basket')return basket();
 const g=group();
 if(kind==='fish'){const f=fish(g,'#82bbc4',.34);f.children[0].material=mat('#82bbc4',{roughness:.3,metalness:.08,flatShading:false});const fin=cone(g,'#c4e0d5',.02,.14,0,.09,.19,3);fin.rotation.z=.3;line(g,[[-.03,-.07,.10],[.06,-.09,.105],[.17,-.065,.10]],'#5b9ca9',.009);return g;}
 if(kind==='bone'){box(g,'#f2e6c7',0,0,0,.48,.065,.075);for(const x of [-.23,.23])for(const y of [-.075,.075])sphere(g,'#fff2d3',x,y,0,.075,.075,.045);return g;}
 if(kind==='crate'){softBox(g,'#cca67b',0,0,0,.55,.52,.45);for(const side of [-1,1]){box(g,'#e9cda1',side*.235,0,.241,.055,.52,.025);box(g,'#e9cda1',0,side*.21,.241,.49,.05,.025);}const brace=box(g,'#b88e62',0,0,.26,.055,.59,.035);brace.rotation.z=-.72;return g;}
 if(kind==='yarn'){const obj=objectModel('yarn','#dca5a0');g.add(obj);obj.position.y=-.24;return g;}
 return objectModel(kind);
}
export function createPlaySet(kind,level=1,decor={},lookup=()=>null,options={}){
 const root=group(),props=group(root),effects=group(root),detail={root,props,effects,kind,cat:null,water:null,ripples:[],swimmers:[],scenery:[]};root.name='play-set-'+kind;
 if(kind==='tetris'){
  softBox(root,'#b8c4a9',0,0,-.45,10.65,20.65,.50,.15);box(root,'#e6eadf',0,0,-.14,10.15,20.15,.08);
  for(let i=0;i<=10;i++)box(root,'#d3dcc9',i-5,0,-.075,.014,20,.008);for(let j=0;j<=20;j++)box(root,'#d3dcc9',0,j-10,-.075,10,.014,.008);return detail;
 }
 if(kind==='maze'){
  const n=options.size||7,step=5.6/n,mid=(n-1)/2;detail.size=n;detail.step=step;softBox(root,'#dccbb0',0,-.13,0,6.0,.20,6.0,.06);detail.floor=group(root);detail.entities=group(root);for(let i=0;i<n*n;i++)softBox(root,i%2?'#f4e9d2':'#efe3c9',(i%n-mid)*step,.015,(Math.floor(i/n)-mid)*step,step*.96,.06,step*.96,.015);return detail;
 }
 if(kind==='sequence'){
  const platform=cyl(root,'#dfd3ba',0,-.06,0,1.18,1.22,.12,32);platform.scale.z=.7;contactShadow(root,.65,.45,.28);const cat=createCat(level,decor,lookup);cat.scale.setScalar(.95);cat.rotation.y=.12;root.add(cat);detail.cat=cat;return detail;
 }
 const ground=box(root,'#e6d9bf',0,-1.46,.4,9,.16,6);ground.material=surfaceMaterial('wood','#e6d9bf');
 for(let i=0;i<11;i++)box(root,'#d2c3a7',0,-1.371,-2.0+i*.55,9,.006,.012);
 const wall=box(root,'#e1eadd',0,.45,-1.78,9,4,.13);wall.material=surfaceMaterial('linen','#e1eadd');
 box(root,'#c5d5c0',0,-1.25,-1.65,9,.22,.14);
 // A framed view, bunting and leafy corners form a small handcrafted set.
 softBox(root,'#f9efdc',-2.35,.73,-1.64,1.50,1.6,.13,.08);softBox(root,'#adcdd0',-2.35,.75,-1.55,1.29,1.34,.04,.03);
 sphere(root,'#f2d898',-2.05,1.10,-1.50,.17,.17,.035);box(root,'#f8efdb',-2.35,.75,-1.48,.045,1.35,.035);box(root,'#f8efdb',-2.35,.75,-1.47,1.30,.045,.035);
 line(root,[[-.9,1.65,-1.45],[.6,1.35,-1.45],[2.5,1.65,-1.45]],'#b59f80',.012);
 for(let i=0;i<7;i++){const x=-.8+i*.5,s=star(root,['#e7bf81','#d9a59e','#acc6ac'][i%3],.09);s.position.set(x,1.41+Math.abs(i-3)*.045,-1.43);}
 for(const [x,z] of [[-3.45,-1.0],[3.45,-1.1]]){const p=objectModel('green','#99b397');p.scale.setScalar(.73);p.position.set(x,-1.35,z);root.add(p);}
 if(kind==='jump'){
  // Real foreground shrubs and clouds scroll independently from the obstacles.
  for(let i=0;i<6;i++){const bush=group(root,-4+i*1.7,-1.35,-1.0);for(let n=0;n<3;n++)sphere(bush,n%2?'#b0c69c':'#9eb78f',(n-1)*.16,.17+(n%2)*.13,0,.25,.30,.22);detail.scenery.push(bush);}
  for(let i=0;i<3;i++){const cloud=group(root,-3+i*2.7,1.15+(i%2)*.25,-1.4);for(let n=0;n<3;n++)sphere(cloud,'#f6f4e8',(n-1)*.20,n%2*.06,0,.24,.17,.08);detail.scenery.push(cloud);}
 }
 if(kind==='fishing'){
  softBox(root,'#f5ead2',1.55,.40,-1.61,1.35,.94,.13,.06);softBox(root,'#d3e1d0',1.55,.40,-1.52,1.17,.75,.04,.02);const picture=fish(root,'#83b7be',.32);picture.position.set(1.55,.40,-1.45);
  const pond=cyl(root,'#9fc7c6',.80,-1.26,.1,1.7,1.8,.2,48);pond.scale.z=.67;
  const water=mesh(root,new T.CircleGeometry(1.62,48),'#88c0c6',.8,-1.145,.1,1,.66,1,{roughness:.23,metalness:.12,transparent:true,opacity:.91,flatShading:false});water.rotation.x=-Math.PI/2;detail.water=water;
  for(let i=0;i<16;i++){const a=i*Math.PI/8;sphere(root,i%2?'#c4c7b6':'#b5bead',.8+Math.cos(a)*1.76,-1.24, .1+Math.sin(a)*1.13,.17,.13,.14);}
  const dock=group(root,-1.45,-1.22,.12);for(let i=0;i<5;i++){const plank=softBox(dock,'#caa476',0,0,(i-2)*.19,1.4,.12,.18,.025);plank.material=surfaceMaterial('wood','#caa476');}
  const cat=createCat(level,decor,lookup);cat.scale.setScalar(.64);cat.position.set(-1.65,-1.15,.05);cat.rotation.y=.45;root.add(cat);detail.cat=cat;
  const rod=group(root,-1.3,-.6,.32);line(rod,[[0,0,0],[.55,.78,0],[1.2,1.02,0]],'#a47d54',.024);line(rod,[[1.2,1.02,0],[1.4,.3,.1],[1.60,-.51,.15]],'#e1dbc5',.005);detail.rod=rod;
  const bobber=group(root,.30,-1.10,.45);sphere(bobber,'#f3ecda',0,0,0,.065,.08,.065);sphere(bobber,'#db9e88',0,.05,0,.061,.035,.061);detail.bobber=bobber;
  for(let i=0;i<4;i++){const ring=mesh(root,new T.RingGeometry(.15,.166,40),'#d3ece6',.3,-1.12,.45,1,.7,1,{transparent:true,opacity:.5,side:T.DoubleSide,depthWrite:false});ring.rotation.x=-Math.PI/2;detail.ripples.push(ring);}
  for(let i=0;i<3;i++){const f=createPlayProp('fish');f.position.set(.8+(i-1)*.6,-1.11,.12+(i%2)*.45);f.rotation.x=-Math.PI/2;f.scale.setScalar(.55);root.add(f);detail.swimmers.push(f);}
  for(const x of [1.8,2.2]){const lily=mesh(root,new T.CircleGeometry(.16,16),'#9fbc8e',x,-1.11,-.05,.9,.7,1);lily.rotation.x=-Math.PI/2;const bloom=flower(root,'#e3b3af',.08);bloom.rotation.x=-Math.PI/2;bloom.position.set(x,-1.07,-.05);}
 }
 return detail;
}
