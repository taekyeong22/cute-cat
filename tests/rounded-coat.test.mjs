import assert from 'node:assert/strict';
import '../dist/fur-colors.js';
import '../dist/fur-lighting.js';
import '../dist/fur-registration.js';
import '../dist/fur-design.js';
import '../dist/photo-patterns.js';
import {photoCoatMaterial} from '../dist/photo-coat3d.js';
import * as T from '../dist/vendor/three.module.js';

const D=NyangFurDesign,P=NyangPattern,n=128;
// A saved stair-step marking like the previous photo skins, plus a separate
// small marking on the other side. Neither should become a rectangular tile.
const points=[[.08,.08],[.38,.08],[.38,.14],[.43,.14],[.43,.20],[.48,.20],[.48,.26],[.53,.26],[.53,.32],[.58,.32],[.58,.38],[.63,.38],[.63,.50],[.08,.50]];
const legacy={base:1,patches:[{color:2,points},{color:3,points:[[.77,.68],[.94,.68],[.94,.90],[.77,.90]]}]};
const old={version:6,size:n,colors:['#f0e9dc','#b57f53','#343a3b'],head:P.pack(D.raster(legacy,n)),body:P.pack(D.raster(legacy,n)),design:{head:legacy,body:legacy},regions:{head:{x:0,y:0,w:.5,h:.5},body:{x:0,y:.5,w:.5,h:.5}},fit:{head:'silhouette',body:'silhouette'},estimatedBody:false,shadowCorrected:true,extractionMode:'simple'};
const saved=JSON.parse(JSON.stringify(old)),rounded=P.sanitize(saved);
assert.equal(rounded.version,7,'Saved photo skins acquire the rounded style without the source photo');
assert.deepEqual(saved,old,'Restyling must not mutate the old saved skin');
assert.equal(rounded.design.head.patches.length,2,'Distinct major markings stay separate');
assert.deepEqual(rounded.colors,old.colors,'Restyling does not invent fur colors or shadows');
assert.equal(P.at(rounded,'head',.2,.2),old.colors[1]);
assert.equal(P.at(rounded,'head',.85,.8),old.colors[2]);
assert.equal(P.at(rounded,'head',.69,.6),old.colors[0]);
const angularCorners=design=>design.patches.reduce((count,patch)=>count+patch.points.filter((b,i,p)=>{const a=p[(i+p.length-1)%p.length],c=p[(i+1)%p.length],angle=Math.abs(Math.atan2((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]),(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])));return angle>.7;}).length,0);
assert(angularCorners(rounded.design.head)<angularCorners(legacy)/3,'The stair-step right angles are replaced by broad rounded boundaries');
const before=D.raster(legacy,512),after=D.raster(rounded.design.head,512);let intersection=0,union=0;
for(let i=0;i<before.length;i++){if(before[i]===2&&after[i]===2)intersection++;if(before[i]===2||after[i]===2)union++;}
assert(intersection/union>.85,'Rounding preserves the large marking position and coverage');
assert.deepEqual(P.sanitize(JSON.parse(JSON.stringify(rounded))),rounded,'Reloading must not repeatedly shrink or smooth saved markings');
for(const version of [5,6])assert.equal(P.sanitize({...old,version}).version,7);
assert.equal(P.sanitize({...rounded,extractionMode:'invalid'}),null);
const texture=photoCoatMaterial({photoPattern:rounded},'head').map;
assert.equal(texture.magFilter,T.LinearFilter);
assert(texture.image.width>=512,'Close-up views have enough surface detail');
assert(texture.generateMipmaps,'Distant room views retain clean edges too');
const data=texture.image.data,colors=rounded.colors.map(NyangFur.rgb);let solid=0,edge=0;
for(let i=0;i<data.length;i+=4){if(colors.some(c=>c.every((v,k)=>v===data[i+k])))solid++;else edge++;}
assert(edge>0&&edge/(solid+edge)<.02,'Antialias only the narrow boundary; the marking interiors remain flat solid colors');
console.log('Passed: rounded nonpixel markings, major color positions and coverage, separate blobs, saved v5/v6 migration, stable reload, and sharp antialiased close-up textures.');
