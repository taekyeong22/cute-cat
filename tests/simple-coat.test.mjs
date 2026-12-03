import assert from 'node:assert/strict';
import '../dist/fur-colors.js';import '../dist/fur-lighting.js';import '../dist/fur-registration.js';import '../dist/fur-design.js';import '../dist/photo-patterns.js';
const D=NyangFurDesign,P=NyangPattern,F=NyangFur,n=128;
const shades=['#f4ede2','#ebe3d4','#d2a167','#c5955e','#a87b4b','#303332','#464846'],head=new Uint8Array(n*n),body=new Uint8Array(n*n);
for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=y*n+x;head[p]=x<42?3+y%3:x>91?6+y%2:1+y%2;body[p]=head[p];}
const reduced=D.reduceColors(shades,head,body);assert.equal(reduced.colors.length,3,'Seven lighting/color variants must collapse to three representative fur colors');
for(let y=0;y<n;y++)assert.equal(reduced.head[y*n+20],reduced.head[20],'The warm shades form a single fur color');assert.notEqual(reduced.head[20],reduced.head[70]);assert.notEqual(reduced.head[70],reduced.head[110]);
// Fine photographic contours change, but the large marking stays in the same place.
const a=new Uint8Array(n*n).fill(1),b=a.slice();for(let y=0;y<32;y++)for(let x=0;x<41;x++)a[y*n+x]=2;for(let y=0;y<32;y++)for(let x=0;x<41+(y%4<2?2:-2);x++)b[y*n+x]=2;
const simpleA=D.positions(a,n),simpleB=D.positions(b,n);assert.deepEqual(simpleA,simpleB,'Small photo contours must not be copied to the model');assert(simpleA.patches.some(p=>p.color===2&&p.x<.45&&p.y<.4),'The broad upper-left marking position remains');
const graphic=D.fromPositions(simpleA);assert(graphic.patches.every(p=>p.points.length===32),'Head markings are standard rounded shapes made from location/size values');assert(D.sanitizePositions(simpleA,2));assert.equal(D.sanitizePositions({...simpleA,patches:[{color:2,x:NaN,y:.2,rx:.1,ry:.1,angle:0}]},2),null);
function source(background){const w=160,h=200,rgba=new Uint8ClampedArray(w*h*4),mask=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x,face=x>=30&&x<130&&y>=20&&y<100,torso=x>=40&&x<120&&y>=105&&y<185;mask[p]=face||torso?1:0;let c=background[(Math.floor(x/7)+Math.floor(y/9))%background.length];if(face||torso)c=x<70&&y<60?'#bd8b5c':x>100&&y>70&&y<98?'#343a3b':'#eee5d6';rgba.set([...F.rgb(c),255],p*4);}return{rgba,seg:{mask,width:w,height:h}};}
const regions={head:{x:30/160,y:20/200,w:100/160,h:80/200},body:{x:40/160,y:105/200,w:80/160,h:80/200},estimatedBody:false},s1=source(['#ff1957','#1ecd3c']),s2=source(['#000000','#ffffff','#1313ee']);
const m1=P.build(s1.rgba,160,200,s1.seg,null,[],regions),m2=P.build(s2.rgba,160,200,s2.seg,null,[],regions);assert.equal(m1.version,7);assert(m1.colors.length<=3);assert.deepEqual(m1.colors,m2.colors);assert.deepEqual(m1.design.head,m2.design.head,'Background colors and patterns must not affect head marking positions');
const saved=P.sanitize(JSON.parse(JSON.stringify(m1)));assert.deepEqual(saved.design.head,m1.design.head);assert.equal(saved.head,m1.head);assert.equal(P.sanitize({...m1,colors:[...m1.colors,'#ff0000']}),null,'New simplified coats reject a fourth color');
console.log('Passed: maximum three fur colors, shade merging, no copied fine contours, position-based head primitives, background invariance and stable saved simplified coats.');
