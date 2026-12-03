import * as T from './vendor/three.module.js';
const materials=new Map();
// Color boundaries live in a crisp surface texture, never interpolated vertex colors.
export function paintCalicoMesh(mesh,coat,area='head'){
 const key=area+JSON.stringify([coat.face,coat.body,coat.patchWhite,coat.patchWarm,coat.patchDark]);
 if(!materials.has(key)){
  const w=512,h=256,data=new Uint8Array(w*h*4),rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),colors=[rgb(coat.patchWhite||(area==='head'?coat.face:coat.body)),rgb(coat.patchWarm||'#c99769'),rgb(coat.patchDark||'#69706c')];
  for(let row=0;row<h;row++)for(let col=0;col<w;col++){
   const u=(col+.5)/w,v=(row+.5)/h,theta=(1-v)*Math.PI,phi=u*Math.PI*2,x=-Math.cos(phi)*Math.sin(theta),y=Math.cos(theta),z=Math.sin(phi)*Math.sin(theta);
   const inside=(cx,cy,cz,rx,ry,rz)=>((x-cx)/rx)**2+((y-cy)/ry)**2+((z-cz)/rz)**2+.045*Math.sin(x*7+y*5)*Math.sin(y*6-z*3)<.94;
   let color=0;if(area==='head'){const marking=y>-.08&&Math.abs(x)>.17+Math.max(0,.3-y)*.06;if(marking&&inside(-.57,.39,.58,.62,.73,.86))color=1;if(marking&&inside(.64,.45,.56,.54,.69,.83))color=2;}else{if(inside(-.62,.20,-.35,.9,.90,.94))color=1;if(inside(.67,-.06,-.18,.75,.76,.90))color=2;}
   const p=(row*w+col)*4,c=colors[color];data[p]=c[0];data[p+1]=c[1];data[p+2]=c[2];data[p+3]=255;
  }
  const texture=new T.DataTexture(data,w,h,T.RGBAFormat);texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.NearestFilter;texture.minFilter=T.LinearFilter;texture.wrapS=T.RepeatWrapping;texture.needsUpdate=true;const material=new T.MeshStandardMaterial({color:'#ffffff',map:texture,flatShading:true,roughness:.84});material.userData.coatPattern='calico-sharp';materials.set(key,material);
 }
 mesh.material=materials.get(key);mesh.userData.coatPattern='calico';return mesh;
}
