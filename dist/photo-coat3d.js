import * as T from './vendor/three.module.js';
import './fur-lighting.js?v=92';
import './fur-registration.js?v=92';
import './fur-design.js?v=92';
import './photo-patterns.js?v=92';
const textures=new Map(),geometryCache=new WeakMap();
export function photoCoatMaterial(coat,area='head'){
 const map=coat.photoPattern;if(!map)return null;const key=map.stamp+area;if(textures.has(key))return textures.get(key);
 // Supersample only the edge of solid vector markings. This keeps the colors
 // distinct while avoiding enlarged square texels in the close-up views.
 const part=area==='head'?'head':'body',n=map.version>=3?512:map.size,samples=map.version>=3?2:1,size=n*samples,labels=map.version>=3?NyangFurDesign.raster(map.design[part],size):NyangPattern.unpack(map[part],size),data=new Uint8Array(n*n*4),colors=map.colors.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=(y*n+x)*4,total=[0,0,0];for(let sy=0;sy<samples;sy++)for(let sx=0;sx<samples;sx++){const c=colors[Math.max(0,labels[((n-1-y)*samples+sy)*size+x*samples+sx]-1)]||colors[0];for(let k=0;k<3;k++)total[k]+=c[k];}for(let k=0;k<3;k++)data[p+k]=Math.round(total[k]/(samples*samples));data[p+3]=255;}
 const texture=new T.DataTexture(data,n,n,T.RGBAFormat);texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;texture.flipY=false;
 const m=new T.MeshStandardMaterial({color:'#ffffff',map:texture,roughness:.84,flatShading:true});m.userData.photoPattern=map.stamp;m.userData.area=area;textures.set(key,m);return m;
}
export function paintPhotoMesh(mesh,coat,area='head',projection={}){
 if(!coat.photoPattern)return mesh;const source=mesh.geometry,rect=projection.rect||[0,0,1,1],basis=projection.basis,parent=projection.parentMatrix,warp=projection.warpY;mesh.updateMatrix();const key=JSON.stringify([area,rect,basis,projection.top,Array.from(mesh.matrix.elements),parent?Array.from(parent.elements):null,projection.warpKey||null]);let variants=geometryCache.get(source);if(!variants){variants=new Map();geometryCache.set(source,variants);}
 if(!variants.has(key)){const geo=source.clone(),a=geo.attributes.position,uv=[],point=new T.Vector3();for(let i=0;i<a.count;i++){point.fromBufferAttribute(a,i);let u,v;if(basis){point.applyMatrix4(mesh.matrix);if(parent)point.applyMatrix4(parent);if(warp)point.y=warp(point.y);u=(point.x-basis[0])/basis[2]*.5+.5;v=(point.y-basis[1])/basis[3]*.5+.5;}else{u=point.x*.5+.5;v=(projection.top?point.z:point.y)*.5+.5;}uv.push(rect[0]+u*rect[2],rect[1]+v*rect[3]);}geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.userData.shared=true;variants.set(key,geo);}
 mesh.geometry=variants.get(key);mesh.material=photoCoatMaterial(coat,area);mesh.userData.coatPattern='photo';return mesh;
}
export function photoFurColor(coat,area,u,v){return coat.photoPattern?NyangPattern.at(coat.photoPattern,area,u,v):coat.body;}
