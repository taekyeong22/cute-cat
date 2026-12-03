import assert from 'node:assert/strict';
import '../dist/fur-colors.js';import '../dist/fur-lighting.js';import '../dist/fur-registration.js';import '../dist/fur-design.js';import '../dist/photo-patterns.js';import '../dist/coat-templates.js';
import {createCat} from '../dist/models3d.js';
const C=NyangCoatTemplates,F=NyangFur,P=NyangPattern,D=NyangFurDesign,sourceColors=['#f0e9dc','#b5885c','#34383a'];
const source=F.paletteFromClusters(sourceColors.map(c=>({rgb:F.rgb(c),lab:F.lab(F.rgb(c)),ratio:1/3}))),head={base:sourceColors[0],mark:sourceColors[1],accent:sourceColors[2]},body={base:'#89aec5',mark:'#425d79',light:'#e7f2f5'};
const selection={version:2,layout:2,id:'calico',roles:head,body:{id:'mackerel',roles:body,linked:false},sourceColors,sourceMap:null},coat=C.compose(source,selection);
assert(coat);assert.equal(coat.photoPattern.version,8);assert.equal(coat.photoPattern.colors.length,6,'Face and body may use six independent chosen colors');
assert.equal(P.at(coat.photoPattern,'head',.12,.15),head.mark);assert.equal(P.at(coat.photoPattern,'body',.87,.272),body.mark);
assert.equal(F.groomColors(coat,'torso',0).base,body.base,'Body grooming uses the body color');
assert.deepEqual(F.sanitizePalette(JSON.parse(JSON.stringify(coat))),coat,'Independent patterns/colors persist');
const changed=C.compose(source,{...selection,body:{id:'solid',roles:{base:'#b6a3ce'},linked:false}});assert.equal(changed.photoPattern.head,coat.photoPattern.head,'Changing body patterns retains the head mask');assert.equal(P.at(changed.photoPattern,'body',.5,.5),'#b6a3ce');assert.equal(P.at(changed.photoPattern,'head',.12,.15),head.mark);

for(const level of [1,25,50]){
 const roles={base:'#a2a69d',mark:'#4c514a',light:'#e9e6d8'},tabby=C.apply(source,'mackerel',roles,sourceColors),cat=createCat(level,{fur:'qa'},id=>id==='qa'?{furPalette:tabby}:null),c=cat.userData.cat;
 const basis=.56+c.baby*.035,muzzleMeshes=[];c.head.traverse(n=>{if(n.name==='cat-muzzle')muzzleMeshes.push(n);});assert.equal(muzzleMeshes.length,2);
 {const pv=muzzleMeshes[0].parent;pv.updateMatrix();const y=muzzleMeshes[0].position.clone().applyMatrix4(pv.matrix).y,v=.5-c.faceWarp(y)/(2*basis);assert(Math.abs(v-D.features.muzzleY)<.012,'Canonical muzzle location follows the actual character model');}
 for(const part of muzzleMeshes){const uv=part.geometry.attributes.uv,pos=part.geometry.attributes.position,image=part.material.map.image;let covered=0,front=0;for(let i=0;i<uv.count;i++){if(pos.getZ(i)<0)continue;const x=Math.max(0,Math.min(image.width-1,Math.floor(uv.getX(i)*image.width))),y=Math.max(0,Math.min(image.height-1,Math.floor(uv.getY(i)*image.height))),p=(y*image.width+x)*4;if(F.rgb(roles.light).every((v,k)=>image.data[p+k]===v))covered++;front++;}assert(covered/front>.85,'The light muzzle patch covers the actual muzzle instead of a separate circle below it');}
}
const old=C.apply(source,'cheese',{base:'#d6a265',mark:'#996835',light:'#f1dfba'},sourceColors);const legacy={...old,coatTemplate:{version:1,id:'cheese',roles:old.coatTemplate.roles,sourceColors},photoPattern:{...old.photoPattern,version:7,kind:undefined}};
const migrated=F.sanitizePalette(legacy);assert.equal(migrated.coatTemplate.version,2);assert.equal(migrated.coatTemplate.body.linked,true);assert.equal(migrated.photoPattern.version,8,'Old templates receive the mouth-position correction without another photo');
const photoMap=P.sanitize({...old.photoPattern,version:7,kind:undefined});const mixed=C.compose({...source,photoPattern:photoMap},{version:2,layout:2,id:'photo',roles:{},body:{id:'photo',roles:{colors:['#90b4d2','#6f8faa','#dae8ef']},linked:false},sourceColors,sourceMap:photoMap});
assert(mixed);assert.equal(P.at(mixed.photoPattern,'head',.5,.665),P.at(photoMap,'head',.5,.665));assert.notEqual(P.at(mixed.photoPattern,'body',.5,.5),P.at(photoMap,'body',.5,.5),'A photo body can be recolored without recoloring the photo head');
assert.deepEqual(F.sanitizePalette(JSON.parse(JSON.stringify(mixed))),mixed);assert.equal(P.sanitize({...photoMap,colors:[...sourceColors,'#123456']}),null,'Photo extraction still has at most three colors');assert.equal(C.sanitize({...selection,body:{id:'unknown',roles:{},linked:false}}),null);
console.log('Passed: independent face/body types and six colors; actual-model muzzle alignment at three ages; saved-template migration; per-part photo recoloring; source map retention and body-colored grooming.');
