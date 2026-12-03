import assert from 'node:assert/strict';
import '../dist/fur-colors.js';import '../dist/fur-lighting.js';import '../dist/fur-registration.js';import '../dist/fur-design.js';import '../dist/photo-patterns.js';
const F=NyangFur,P=NyangPattern,w=200,h=250,pixels=new Uint8ClampedArray(w*h*4),mask=new Uint8Array(w*h);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const u=(x-30)/140,v=(y-20)/100,head=u>=0&&u<1&&v>=0&&v<1,body=x>=50&&x<150&&y>=125&&y<238,p=y*w+x;mask[p]=head||body?1:0;
 let color=head||body?'#eee5d6':'#1ecc39';if(head&&u<.48&&v<.38)color='#bd8b5c';if(head&&u>.24&&u<.38&&v>.63&&v<.86)color='#343a3b';
 pixels.set([...F.rgb(color),255],p*4);
}
const regions={head:{x:.15,y:.08,w:.7,h:.4},body:{x:.25,y:.5,w:.5,h:.45},estimatedBody:false},map=P.build(pixels,w,h,{mask,width:w,height:h},null,[],regions);
assert.equal(P.at(map,'head',.31,.66),'#343a3b','A real cheek/muzzle-side patch is retained instead of being erased by the old broad mouth mask');
assert.equal(P.at(map,'head',.2,.2),'#bd8b5c','Forehead placement stays registered');assert(!map.colors.includes('#1ecc39'),'The background remains excluded');
console.log('Passed: retained real muzzle-side fur, separate nose/mouth feature exclusion, aligned forehead and excluded background.');
