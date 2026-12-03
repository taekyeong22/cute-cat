/* Compact fur-only maps. Original photos, eyes and facial geometry are not stored. */
(function(root){
 'use strict';
 const HEX=/^#[0-9a-f]{6}$/i,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
 const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),dist=(a,b)=>a.reduce((n,v,i)=>n+(v-b[i])**2,0);
 function pack(labels){const bytes=new Uint8Array(Math.ceil(labels.length/2));for(let i=0;i<labels.length;i++)bytes[i>>1]|=labels[i]<<(i%2?0:4);let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s);}
 function unpack(data,size){const s=atob(data),out=new Uint8Array(size*size);for(let i=0;i<out.length;i++)out[i]=(s.charCodeAt(i>>1)>>(i%2?0:4))&15;return out;}
 function stamp(map){let h=2166136261;for(const ch of map.colors.join('')+map.head+map.body+(map.version>=3?JSON.stringify(map.design):'')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(36);}
 function region(r){if(!r||!['x','y','w','h'].every(k=>Number.isFinite(r[k])))return null;const x=clamp(r.x,0,.98),y=clamp(r.y,0,.98);return{x,y,w:clamp(r.w,.02,1-x),h:clamp(r.h,.02,1-y)};}
 function illustrate(map){
  const D=root.NyangFurDesign,reduced=D.reduceColors(map.colors,unpack(map.head,map.size),unpack(map.body,map.size),!!map.shadowCorrected);
  if(map.shadowCorrected){const extractionMode=map.extractionMode==='detailed'?'detailed':'simple',options={simple:extractionMode==='simple',furOnly:true},design={head:D.design(reduced.head,map.size,'head',options),body:D.design(reduced.body,map.size,'body',options)};return finish({...map,colors:reduced.colors,version:7,extractionMode,shadowCorrected:true,design,fit:map.fit||{head:'silhouette',body:map.estimatedBody?'inferred':'silhouette'}});}
  const placements=D.positions(reduced.head,map.size),design={head:D.fromPositions(placements),body:D.design(reduced.body,map.size,'body')};
  return finish({...map,colors:reduced.colors,version:4,placements,design,fit:map.fit||{head:'silhouette',body:map.estimatedBody?'inferred':'silhouette'}});
 }
 function finish(map){
  map.head=pack(root.NyangFurDesign.raster(map.design.head,map.size));map.body=pack(root.NyangFurDesign.raster(map.design.body,map.size));
  const used=new Set();for(const area of ['head','body']){used.add(map.design[area].base);for(const p of map.design[area].patches)used.add(p.color);}
  const ids=[...used].sort((a,b)=>a-b),remap=new Map(ids.map((v,i)=>[v,i+1]));map.colors=ids.map(i=>map.colors[i-1]);for(const area of ['head','body']){const d=map.design[area];d.base=remap.get(d.base);d.patches.forEach(p=>p.color=remap.get(p.color));map[area]=pack(root.NyangFurDesign.raster(d,map.size));}if(map.placements){map.placements.base=remap.get(map.placements.base);map.placements.patches.forEach(p=>p.color=remap.get(p.color));}map.stamp=stamp(map);return map;
 }
 function sanitize(value){
  if(!value||![1,2,3,4,5,6,7,8].includes(value.version)||![32,64,128].includes(value.size)||!Array.isArray(value.colors)||!value.colors.length||value.colors.length>(value.version===8?6:value.version>=4?3:8)||!value.colors.every(c=>typeof c==='string'&&HEX.test(c)))return null;
  if(value.version===8&&value.kind!=='custom')return null;
  const count=Math.ceil(value.size*value.size/2),len=4*Math.ceil(count/3);
  for(const key of ['head','body']){if(typeof value[key]!=='string'||value[key].length!==len||!/^[A-Za-z0-9+/]+={0,2}$/.test(value[key]))return null;try{if(atob(value[key]).length!==count||unpack(value[key],value.size).some(v=>v>value.colors.length))return null;}catch{return null;}}
  const out={version:value.version,size:value.size,colors:value.colors.map(c=>c.toLowerCase()),head:value.head,body:value.body,regions:{head:region(value.regions?.head)||{x:0,y:0,w:1,h:1},body:region(value.regions?.body)||{x:0,y:0,w:1,h:1}},estimatedBody:!!value.estimatedBody};
  if(value.version===8)out.kind='custom';
  if(value.version>=2){if(!['landmarks','silhouette'].includes(value.fit?.head)||!['silhouette','inferred'].includes(value.fit?.body))return null;out.fit={head:value.fit.head,body:value.fit.body};}
  if(value.version>=3){const head=root.NyangFurDesign.sanitize(value.design?.head,out.colors.length),body=root.NyangFurDesign.sanitize(value.design?.body,out.colors.length);if(!head||!body)return null;if(value.version>=5){if(value.shadowCorrected!==true)return null;if(value.version>=6){if(!['simple','detailed'].includes(value.extractionMode))return null;out.extractionMode=value.extractionMode;}else out.extractionMode='detailed';out.shadowCorrected=true;const options={simple:out.extractionMode==='simple'};out.design=value.version<7?{head:root.NyangFurDesign.rounded(head,options),body:root.NyangFurDesign.rounded(body,options)}:{head,body};out.version=value.version===8?8:7;return finish(out);}if(value.version===4){const placements=root.NyangFurDesign.sanitizePositions(value.placements,out.colors.length);if(!placements)return null;out.placements=placements;out.design={head:root.NyangFurDesign.fromPositions(placements),body};return finish(out);}out.head=pack(root.NyangFurDesign.raster(head,out.size));out.body=pack(root.NyangFurDesign.raster(body,out.size));}
  // Remove facial remnants from already-saved coats without another purchase or the original photo.
  try{return illustrate(out);}catch{return null;}
 }
 function at(map,area,u,v){const labels=unpack(map[area==='head'?'head':'body'],map.size),x=Math.round(clamp(u)*(map.size-1)),y=Math.round(clamp(v)*(map.size-1)),i=labels[y*map.size+x];return map.colors[Math.max(0,i-1)]||map.colors[0];}
 function suggest(...args){return root.NyangRegistration.suggest(...args);}
 function build(pixels,w,h,seg,palette,swatches=[],chosen=null){
  if(pixels.length!==w*h*4)throw new Error('INVALID_IMAGE');
  const out=root.NyangRegistration.transfer(pixels,w,h,seg,palette,swatches,chosen);
  out.head=pack(out.head);out.body=pack(out.body);return illustrate(out);
 }
 function coating(map){const counts=new Uint32Array(map.colors.length);for(const area of ['head','body'])for(const v of unpack(map[area],map.size))counts[v-1]++;const total=map.size*map.size*2,swatches=map.colors.map((color,i)=>({color,ratio:counts[i]/total})),palette=root.NyangFur.paletteFromClusters(swatches.map(s=>({rgb:rgb(s.color),lab:root.NyangFur.lab(rgb(s.color)),ratio:s.ratio})));return{palette:{...palette,eyes:'#473d32',whisker:'#a38561',lightEyes:false,photoPattern:map},swatches};}
 function recolor(palette,colors){const old=palette.photoPattern;if(!old||colors.length!==old.colors.length||!colors.every(c=>HEX.test(c)))return palette;const p={...palette},oldRgb=old.colors.map(rgb);for(const key of ['body','face','ear','paws','belly','muzzle','stripe','tail','patchWarm','patchDark','patchWhite'])if(HEX.test(p[key]||'')){const c=rgb(p[key]);let j=0,d=Infinity;oldRgb.forEach((v,i)=>{const n=dist(c,v);if(n<d){d=n;j=i;}});p[key]=colors[j];}p.photoPattern={...old,colors:colors.slice()};p.photoPattern.stamp=stamp(p.photoPattern);return p;}
 function shadowTarget(colors,index){if(!Number.isInteger(index)||!colors[index])return-1;const values=colors.map(rgb),labs=values.map(c=>root.NyangFur.lab(c)),normalized=values.map(c=>{const sum=c.reduce((a,b)=>a+b,0)||1;return c.map(v=>v/sum);});let best=-1,score=Infinity;colors.forEach((_,i)=>{if(i===index||labs[i][0]<labs[index][0]+5)return;const value=dist(normalized[index],normalized[i])*1000+(labs[i][0]-labs[index][0])*.05;if(value<score){score=value;best=i;}});return best;}
 function mergeShadow(palette,index){const map=palette?.photoPattern;if(!map)return null;const target=shadowTarget(map.colors,index);if(target<0)return null;const colors=map.colors.slice();colors[index]=colors[target];return recolor(palette,colors);}
 root.NyangPattern=Object.freeze({sanitize,build,suggest,pack,unpack,stamp,at,recolor,coating,shadowTarget,mergeShadow});
})(globalThis);
