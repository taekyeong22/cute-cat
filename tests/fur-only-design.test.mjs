import assert from 'node:assert/strict';
import '../dist/fur-colors.js';import '../dist/fur-lighting.js';import '../dist/fur-registration.js';import '../dist/fur-design.js';import '../dist/photo-patterns.js';
import {createCat} from '../dist/models3d.js';
const F=NyangFur,P=NyangPattern,D=NyangFurDesign,w=200,h=250,fur=['#eee5d6','#bd8b5c','#343a3b'];
const regions={head:{x:.15,y:.08,w:.7,h:.40},body:{x:.25,y:.50,w:.5,h:.45},estimatedBody:false};
function source(style){const pixels=new Uint8ClampedArray(w*h*4),mask=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=(x-30)/140,v=(y-20)/100,head=u>=0&&u<1&&v>=0&&v<1,body=x>=50&&x<150&&y>=125&&y<238,p=y*w+x;mask[p]=head||body?1:0;let c='#1ecc39';if(head)c=u<.48&&v<.40?fur[1]:u>.84&&v>.6?fur[2]:fur[0];if(body)c=x<79&&y>165&&y<215?fur[2]:x>115&&y>195?fur[1]:fur[0];
 if(head&&style){for(const cx of [.3,.7]){const r=((u-cx)/.125)**2+((v-.44)/.13)**2;if(r<1)c=r>.65?'#08080a':style===1?'#30b7dd':'#a1c42b';if(r<.13)c='#08080a';}if(((u-.5)/.095)**2+((v-.67)/.08)**2<1)c=style===1?'#e678a7':'#282021';if(Math.abs(u-.5)<.025&&v>.66&&v<.84)c='#181415';if(v>.77&&v<.83&&Math.abs(u-.5)<.10)c='#181415';}
 pixels.set([...F.rgb(c),255],p*4);}return{pixels,seg:{mask,width:w,height:h}};}
function make(style){const {pixels,seg}=source(style);return P.build(pixels,w,h,seg,null,[],regions);}
const plain=make(0),blueEyes=make(1),greenEyes=make(2);
assert.equal(blueEyes.version,7);assert.deepEqual(blueEyes.colors,plain.colors,'Changing only eyes/nose/mouth must not change the extracted fur palette');assert.deepEqual(greenEyes.colors,plain.colors);
assert.equal(blueEyes.head,plain.head,'Large irises, eyelids, nose and mouth must not survive as new head markings');assert.equal(greenEyes.head,plain.head);assert.equal(blueEyes.body,plain.body);
assert.equal(P.at(blueEyes,'head',.2,.2),fur[1]);assert.equal(P.at(blueEyes,'head',.95,.78),fur[2],'The real asymmetric fur patch remains');assert.equal(P.at(blueEyes,'body',.23,.5),fur[2]);
for(const area of ['head','body']){const d=blueEyes.design[area];assert(d.patches.length<=40);assert.deepEqual(Array.from(D.raster(d,128)),Array.from(P.unpack(blueEyes[area],128)),'Only graphic patch shapes are rasterized for the model');assert(!D.svg(d,blueEyes.colors,128,128).includes('<image'),'The fallback uses vector coat shapes');}
const legacy={...blueEyes,version:2,design:undefined},legacyLabels=P.unpack(legacy.head,128);for(let y=45;y<67;y++)for(let x=26;x<48;x++)legacyLabels[y*128+x]=3;legacy.head=P.pack(legacyLabels);const migrated=P.sanitize(legacy);assert.equal(migrated.version,4);assert.notEqual(migrated.head,legacy.head,'Already-saved eye-shaped remnants are removed without another purchase');
assert.equal(P.sanitize({...blueEyes,design:{head:{base:1,patches:[{color:1,points:[[Infinity,0],[0,0],[1,1]]}]},body:blueEyes.design.body}}),null);
const coating=P.coating(blueEyes),custom=createCat(1,{fur:'photo'},()=>({furPalette:coating.palette})),original=createCat(1);assert.deepEqual(custom.userData.cat.eyes.children.map(n=>n.material.color.getHexString()),original.userData.cat.eyes.children.map(n=>n.material.color.getHexString()),'Photo colors must not recolor the character eyes');assert.deepEqual(custom.userData.cat.head.children[0].scale.toArray(),original.userData.cat.head.children[0].scale.toArray());
console.log('Passed: changing photo eyes/eyelids/nose/mouth leaves fur identical; real patches remain; vector-only coat shapes; saved-coat migration; unchanged character eyes and geometry.');
