import * as T from './vendor/three.module.js';
const materials=new Map();let shadowTexture;
// A soft baked contact shadow grounds small objects without another shadow pass.
export function contactShadow(parent,rx=.7,rz=.5,opacity=.2){
 if(!shadowTexture){const size=64,data=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const d=Math.hypot((x+ .5-size/2)/(size/2),(y+.5-size/2)/(size/2)),p=(y*size+x)*4;data[p]=data[p+1]=data[p+2]=51;data[p+3]=Math.round(Math.max(0,1-d)**2*255);}shadowTexture=new T.DataTexture(data,size,size,T.RGBAFormat);shadowTexture.needsUpdate=true;shadowTexture.magFilter=T.LinearFilter;shadowTexture.minFilter=T.LinearFilter;}
 const material=new T.MeshBasicMaterial({map:shadowTexture,transparent:true,opacity,depthWrite:false,toneMapped:false}),m=new T.Mesh(new T.PlaneGeometry(rx*2,rz*2),material);m.rotation.x=-Math.PI/2;m.position.y=.012;m.raycast=()=>{};m.name='soft-contact-shadow';parent.add(m);return m;
}
export function surfaceMaterial(kind,color){
 const key=kind+color;if(materials.has(key))return materials.get(key);
 const n=96,pixels=new Uint8Array(n*n*4),base=new T.Color(color),channels=[base.r,base.g,base.b].map(v=>T.ColorManagement.fromWorkingColorSpace(new T.Color(v,v,v),T.SRGBColorSpace).r);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const grain=kind==='wood'?Math.sin(y*.7+Math.sin(x*.07)*.9)*.025+Math.sin(y*2.3+x*.025)*.012:Math.sin(x*2.3)*Math.sin(y*2.7)*.008,p=(y*n+x)*4;for(let c=0;c<3;c++)pixels[p+c]=Math.round(Math.max(0,Math.min(1,channels[c]*(1+grain)))*255);pixels[p+3]=255;}
 const texture=new T.DataTexture(pixels,n,n,T.RGBAFormat);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.needsUpdate=true;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.anisotropy=4;
 const m=new T.MeshStandardMaterial({map:texture,roughness:kind==='wood'?.74:.95});materials.set(key,m);return m;
}
