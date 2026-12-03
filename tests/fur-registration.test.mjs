import assert from 'node:assert/strict';
import '../dist/fur-colors.js';import '../dist/fur-lighting.js';import '../dist/fur-registration.js';import '../dist/fur-design.js';import '../dist/photo-patterns.js';
import {createCat} from '../dist/models3d.js';
const F=NyangFur,P=NyangPattern,colors=['#eee5d6','#bd8b5c','#343a3b'],swatches=colors.map((color,i)=>({color,ratio:[.5,.3,.2][i]}));
const palette=F.paletteFromClusters(swatches.map(s=>({rgb:F.rgb(s.color),lab:F.lab(F.rgb(s.color)),ratio:s.ratio})));
function photo(angle=0,bodyWidth=43){
 const w=240,h=300,pixels=new Uint8ClampedArray(w*h*4),mask=new Uint8Array(w*h),cos=Math.cos(angle),sin=Math.sin(angle),cx=124,cy=105;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const xx=(x-cx)*cos+(y-cy)*sin,yy=-(x-cx)*sin+(y-cy)*cos,face=xx*xx/76**2+(yy+5)**2/62**2<1,by=(y-166)/123,center=117+Math.sin(by*3)*5,half=bodyWidth*(.78+.22*Math.sin(by*Math.PI)),body=by>=0&&by<=1&&Math.abs(x-center)<half;
  let color='#19c84b';if(body){const u=(x-center)/half*.5+.5;color=u>.16&&u<.31&&by>.18&&by<.72?colors[2]:u>.67&&by>.6?colors[1]:colors[0];}
  if(face){color=xx<-5&&yy<-6?colors[1]:xx>39&&yy>20?colors[2]:colors[0];if([-28,28].some(ex=>(xx-ex)**2/10**2+yy**2/9**2<1))color='#080818';if(xx*xx/7**2+(yy-30)**2/6**2<1)color='#d7658a';}
  mask[y*w+x]=face||body?1:0;pixels.set([...F.rgb(color),255],(y*w+x)*4);
 }
 const seg={mask,width:w,height:h};return{w,h,pixels,seg};
}
function fit(input){return P.build(input.pixels,input.w,input.h,input.seg,palette,[...swatches,{color:'#080818',ratio:.025},{color:'#d7658a',ratio:.01}]);}
const straight=photo(),tilted=photo(-.24),map=fit(straight),tilt=fit(tilted);
assert.equal(map.version,7);assert.equal(map.fit.head,'landmarks','Actual eye landmarks must be found rather than labelling a rectangular crop as fitted');assert.equal(tilt.fit.head,'landmarks');assert.equal(map.fit.body,'silhouette');
const found=P.suggest(tilted.pixels,tilted.w,tilted.h,tilted.seg).eyes;assert(found.every((e,i)=>Math.hypot(e.x*tilted.w-(124+[-28,28][i]*Math.cos(-.24)),e.y*tilted.h-(105+[-28,28][i]*Math.sin(-.24)))<5),'Tilted pupil landmarks stay on the actual eyes');
assert(!map.colors.includes('#d7658a'),'Photographic nose color must not be saved as fur');assert(!map.colors.includes('#080818'),'Photographic eye color must not be saved as fur');
assert.equal(P.at(map,'head',.23,.25),colors[1],'The left forehead marking fits the character forehead');assert.equal(P.at(map,'head',.85,.60),colors[2],'An asymmetric cheek marking survives registration');
const a=P.unpack(map.head,128),b=P.unpack(tilt.head,128);let same=0,count=0;for(let y=12;y<115;y++)for(let x=12;x<115;x++){if((x-64)**2+(y-64)**2>48**2)continue;count++;if(map.colors[a[y*128+x]-1]===tilt.colors[b[y*128+x]-1])same++;}assert(same/count>.88,'Rotating the source head must not rotate the fur around the character face');
const wide=fit(photo(0,59));for(const f of [map,wide])assert.equal(P.at(f,'body',.23,.45),colors[2],'Different source body widths keep the same anatomical stripe position');
const closeup=photo();for(let y=166;y<closeup.h;y++)closeup.seg.mask.fill(0,y*closeup.w,(y+1)*closeup.w);const faceOnly=fit(closeup);assert(faceOnly.estimatedBody);assert.equal(faceOnly.fit.body,'inferred','A face close-up must never be stretched onto the body');assert.equal(new Set(P.unpack(faceOnly.body,128)).size,1);
// A gradual lighting change on ginger fur is not a new coat patch.
const shaded=photo(),warmShades=['#b39268','#956737','#6c4622'];for(let y=0;y<shaded.h;y++)for(let x=0;x<shaded.w;x++){const i=(y*shaded.w+x)*4;if(!shaded.seg.mask[y*shaded.w+x])continue;const old=F.hex(Array.from(shaded.pixels.subarray(i,i+3)));if(colors.includes(old)){const c=F.rgb(old===colors[2]?warmShades[2]:warmShades[x<120?1:0]);shaded.pixels.set([...c,255],i);}}
const warmSwatches=warmShades.map((color,i)=>({color,ratio:[.45,.35,.16][i]})).concat([{color:'#080818',ratio:.03},{color:'#d7658a',ratio:.01}]),warmPalette=F.paletteFromClusters(warmSwatches.map(s=>({rgb:F.rgb(s.color),lab:F.lab(F.rgb(s.color)),ratio:s.ratio}))),warmMap=P.build(shaded.pixels,shaded.w,shaded.h,shaded.seg,warmPalette,warmSwatches);
assert(warmMap.colors.length<=3,'Warm lighting shades are consolidated before painting the model');assert(!warmMap.colors.includes('#080818'));assert(!warmMap.colors.includes('#d7658a'));
const coat=F.sanitizePalette({...palette,photoPattern:map}),cat=createCat(1,{fur:'custom'},()=>({furPalette:coat})),plain=createCat(1),face=cat.userData.cat.head.children[0],original=plain.userData.cat.head.children[0];
assert.deepEqual(Array.from(face.geometry.attributes.position.array),Array.from(original.geometry.attributes.position.array),'Photo fitting must preserve the character head geometry');assert.deepEqual(face.scale.toArray(),original.scale.toArray());assert.equal(cat.userData.cat.eyes.children.length,plain.userData.cat.eyes.children.length,'The original character eyes are preserved');
const restored=F.sanitizePalette(JSON.parse(JSON.stringify(coat)));assert.equal(restored.photoPattern.version,7);assert.deepEqual(restored.photoPattern.fit,map.fit);assert.equal(restored.photoPattern.head,map.head);assert.equal(P.sanitize({...map,fit:{head:'made-up',body:'silhouette'}}),null);
assert(P.sanitize({...map,version:1,fit:undefined}),'Earlier photo coats remain loadable');
console.log('Passed: automatic face/body recognition, tilted-head registration, fur-only facial masking, anatomical forehead/cheek/body placement, unchanged character geometry and graphic-coat persistence.');
