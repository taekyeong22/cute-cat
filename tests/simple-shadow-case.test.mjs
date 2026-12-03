import assert from 'node:assert/strict';
import '../dist/fur-colors.js';import '../dist/fur-lighting.js';import '../dist/fur-registration.js';import '../dist/fur-design.js';import '../dist/photo-patterns.js';
const F=NyangFur,P=NyangPattern,w=200,h=240,rgba=new Uint8ClampedArray(w*h*4),mask=new Uint8Array(w*h),white='#e0e0e0',gray='#a8a898',brown='#60483a';
// Reproduce the reported result: white fur, a large hard gray jaw shadow, brown crown markings.
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x,head=x>=30&&x<170&&y>=18&&y<135,body=x>=55&&x<150&&y>=140&&y<225;mask[p]=head||body?1:0;let c='#7ba69f';if(head||body)c=white;if(head&&y>82)c=gray;if(head&&y<48&&((x>40&&x<90)||(x>135&&x<165)))c=brown;rgba.set([...F.rgb(c),255],p*4);}
const regions={head:{x:30/w,y:18/h,w:140/w,h:117/h},body:{x:55/w,y:140/h,w:95/w,h:85/h},estimatedBody:false},seg={mask,width:w,height:h};
const simple=P.build(rgba,w,h,seg,null,[],regions),detailed=P.build(rgba,w,h,seg,null,[],{...regions,extractionMode:'detailed'});
assert.equal(simple.version,7);assert.equal(simple.extractionMode,'simple','The default upload must use the conservative simple mode');assert(simple.colors.includes(white));assert(simple.colors.includes(brown),'The real crown marking remains');assert(!simple.colors.includes(gray),'The reported medium-gray jaw layer must not become a fur color');assert.equal(simple.colors.length,2);assert.equal(P.at(simple,'head',.50,.85),white,'The jaw shadow must use the original white fur color');
assert.equal(detailed.extractionMode,'detailed');assert(detailed.colors.includes(gray),'An explicit detailed mode can preserve a genuine gray marking');
assert(simple.design.head.patches.length<=4,'Do not keep tiny contour fragments in simple mode');assert.equal(P.sanitize(JSON.parse(JSON.stringify(simple))).head,simple.head);assert.equal(P.sanitize({...simple,extractionMode:'invalid'}),null);
// Do not remove actual black calico markings while removing medium-gray shading.
const black=rgba.slice();for(let y=60;y<92;y++)for(let x=142;x<164;x++)black.set([45,44,42,255],(y*w+x)*4);const calico=P.build(black,w,h,seg,null,[],regions);assert(calico.colors.some(c=>F.lab(F.rgb(c))[0]<30));assert(calico.colors.length<=3);
console.log('Passed: reported white/gray-jaw/brown-crown case, default simple mode, no gray shadow palette, retained crown and black markings, detailed-mode opt-in and persistence.');
