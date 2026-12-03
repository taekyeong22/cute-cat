import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../dist/fur-colors.js';
const {largestCatMask,extractFurPalette,sanitizePalette}=globalThis.NyangFur;
const width=120,height=100,labels=new Uint8Array(width*height),pixels=new Uint8ClampedArray(width*height*4);
for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=y*width+x,cat=x>25&&x<95&&y>15&&y<85;labels[p]=cat?8:0;pixels.set(cat?[190,132,78,255]:[25,190,60,255],p*4);}
const segmentation=largestCatMask(labels,width,height),orange=extractFurPalette(pixels,width,height,segmentation);
assert.equal(orange.palette.body,'#be844e','Green background is excluded');assert.equal(orange.palette.pattern,'solid');assert(orange.swatches[0].ratio>.95);
// Largest connected cat is chosen when a photo contains several animals.
for(let y=2;y<9;y++)for(let x=2;x<9;x++)labels[y*width+x]=8;
assert.equal(largestCatMask(labels,width,height).count,segmentation.count);
assert.throws(()=>largestCatMask(new Uint8Array(width*height),width,height),/NO_CAT/);
// Distinct white, orange and dark fur is retained rather than averaged to brown.
for(let y=16;y<85;y++)for(let x=26;x<95;x++){const p=y*width+x,c=x<50?[236,230,218]:x<73?[180,110,58]:[44,48,47];pixels.set([...c,255],p*4);}
const calico=extractFurPalette(pixels,width,height,segmentation);assert.equal(calico.palette.pattern,'calico');assert.equal(calico.swatches.length,3);assert(sanitizePalette(calico.palette));
// Real-photo warm shadows must not turn a ginger cat into a calico cat.
const warmClusters=[['#927858',.28],['#8f6334',.27],['#664220',.25],['#cdb08f',.2]].map(([color,ratio])=>({rgb:NyangFur.rgb(color),lab:NyangFur.lab(NyangFur.rgb(color)),ratio}));
const ginger=NyangFur.paletteFromClusters(warmClusters);assert.notEqual(ginger.pattern,'calico');assert.equal(ginger.body,'#8f6334','Use the substantial warm fur color rather than a neutral shadow');
assert.equal(sanitizePalette({...calico.palette,body:'url(invalid)'}),null);assert.equal(sanitizePalette({...calico.palette,pattern:'invalid'}),null);
for(const color of ['#ffffff','#252b30','#94715e','#a1b2c3']){
 const palette={body:color,face:color,pattern:'solid'},colors=NyangFur.groomColors(palette,'head');assert.equal(colors.base,color);assert.notEqual(colors.shadow,colors.highlight);assert(Object.values(colors).every(c=>/^#[0-9a-f]{6}$/.test(c)));
}
assert.equal(NyangFur.groomColors(calico.palette,'torso',0).base,calico.palette.patchWhite);assert.equal(NyangFur.groomColors(calico.palette,'torso',1).base,calico.palette.patchWarm);assert.equal(NyangFur.groomColors(calico.palette,'torso',2).base,calico.palette.patchDark);
// Every local model shard must match the manifest's exact weight byte count.
const model=JSON.parse(fs.readFileSync(new URL('../dist/vendor/fur-model/model.json',import.meta.url))),sizes={float32:4,int32:4,uint8:1,uint16:2,bool:1};
for(const group of model.weightsManifest){const expected=group.weights.reduce((sum,w)=>sum+w.shape.reduce((n,d)=>n*d,1)*sizes[w.quantization?.dtype||w.dtype],0),actual=group.paths.reduce((sum,p)=>sum+fs.statSync(new URL('../dist/vendor/fur-model/'+p,import.meta.url)).size,0);assert.equal(actual,expected);}
console.log('Passed: cat mask, background exclusion, multicolor coat, invalid/no-cat inputs, model shard integrity.');
