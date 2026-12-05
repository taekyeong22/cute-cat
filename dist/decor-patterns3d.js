import * as T from './vendor/three.module.js';
// v121: patterned Christmas wallpapers and floors. Wallpaper patterns are small baked tiles (no DOM canvas, so they
// also build in node tests) laid out in room units: neighbouring wall pieces share one continuous pattern.
const TILE=128,tiles=new Map();
const rgb=c=>{const k=new T.Color(c);return [k.r,k.g,k.b].map(v=>T.ColorManagement.fromWorkingColorSpace(new T.Color(v,v,v),T.SRGBColorSpace).r);};
function paint(pattern,base,accent){
 const px=new Float32Array(TILE*TILE*3),b=rgb(base),a=(accent||[]).map(rgb);
 for(let i=0;i<TILE*TILE;i++){const y=Math.floor(i/TILE),x=i%TILE,grain=Math.sin(x*2.3)*Math.sin(y*2.7)*.008;for(let c=0;c<3;c++)px[i*3+c]=b[c]*(1+grain);}
 const mix=(x,y,col,alpha)=>{x=(x%TILE+TILE)%TILE;y=(y%TILE+TILE)%TILE;const p=(y*TILE+x)*3;for(let c=0;c<3;c++)px[p+c]+=(col[c]-px[p+c])*alpha;};
 if(pattern==='candystripe'){
  // One tile = 0.6 room units: a wide soft red stripe edged by two hairlines, and a thin green stripe between.
  for(let y=0;y<TILE;y++){for(let x=14;x<34;x++)mix(x,y,a[0],.82);for(const x of [10,11,37,38])mix(x,y,a[0],.55);for(let x=84;x<90;x++)mix(x,y,a[1],.75);}
 }else if(pattern==='snowflake'){
  // Two six-armed flakes per tile on a staggered grid, with small snow dots between them.
  const flake=(cx,cy,r)=>{for(let k=0;k<6;k++){const ang=k*Math.PI/3,dx=Math.cos(ang),dy=Math.sin(ang);for(let t=0;t<=r;t+=.5){const x=Math.round(cx+dx*t),y=Math.round(cy+dy*t);mix(x,y,a[0],.88);mix(x+1,y,a[0],.45);mix(x,y+1,a[0],.45);
    if(Math.abs(t-r*.6)<.5)for(const side of [-1,1]){const bx=-dy*side+dx,by=dx*side+dy;for(let s=0;s<=r*.32;s+=.5)mix(Math.round(x+bx*s*.7),Math.round(y+by*s*.7),a[0],.8);}}}
   for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++)if(ox*ox+oy*oy<=1)mix(cx+ox,cy+oy,a[0],.9);};
  flake(32,34,13);flake(96,98,13);
  for(const [x,y] of [[96,30],[30,96],[64,66],[8,66],[64,4]])for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++)if(ox*ox+oy*oy<2)mix(x+ox,y+oy,a[0],.7);
 }
 const data=new Uint8Array(TILE*TILE*4);for(let i=0;i<TILE*TILE;i++){for(let c=0;c<3;c++)data[i*4+c]=Math.round(Math.max(0,Math.min(1,px[i*3+c]))*255);data[i*4+3]=255;}
 const texture=new T.DataTexture(data,TILE,TILE,T.RGBAFormat);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.anisotropy=4;texture.needsUpdate=true;return texture;
}
export const WALL_TILE={candystripe:.6,snowflake:.85};
export const isWallPattern=item=>!!WALL_TILE[item?.pattern];
// A wall piece is a scaled unit box: its inner face spans size[0] x size[1] room units starting at origin[0], origin[1].
export function wallPatternMaterial(item,base,size,origin=[0,0]){
 if(!isWallPattern(item))return null;const key=item.pattern+base+(item.accent||[]).join();if(!tiles.has(key))tiles.set(key,paint(item.pattern,base,item.accent));
 const tile=WALL_TILE[item.pattern],map=tiles.get(key).clone();map.needsUpdate=true;map.repeat.set(size[0]/tile,size[1]/tile);map.offset.set(origin[0]/tile,origin[1]/tile);
 return new T.MeshStandardMaterial({map,roughness:.95});
}
// Floors keep the plank grid: 'check' alternates two colours, 'icing' alternates two cinnamon tones (a sugar line only if a second accent is given).
export function floorPlankColor(item,row,col,fallback){
 if(item?.pattern==='check')return (row+col)%2?item.accent[0]:item.color;
 if(item?.pattern==='icing')return (row+Math.floor(col/1))%2?item.accent[0]:item.color;
 return fallback;
}
export const floorIcing=item=>item?.pattern==='icing'&&item.accent?.[1]||null;
