/* Pure color analysis shared by the page, its worker and regression tests. */
(function(root){
 'use strict';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const HEX=/^#[0-9a-f]{6}$/i,patterns=['solid','tabby','bicolor','calico','tuxedo'];
 const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const hex=c=>'#'+c.map(n=>Math.round(clamp(n,0,255)).toString(16).padStart(2,'0')).join('');
 const blend=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
 const luminance=c=>(c[0]*.2126+c[1]*.7152+c[2]*.0722)/255;
 const linear=Array.from({length:256},(_,n)=>{const v=n/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
 function lab(c){const [r,g,b]=c.map(v=>linear[Math.round(clamp(v,0,255))]),f=v=>v>.008856?Math.cbrt(v):7.787*v+16/116;
  const x=f((r*.4124564+g*.3575761+b*.1804375)/.95047),y=f(r*.2126729+g*.7151522+b*.072175),z=f((r*.0193339+g*.119192+b*.9503041)/1.08883);return [116*y-16,500*(x-y),200*(y-z)];}
 const distance=(a,b)=>a.reduce((sum,v,i)=>sum+(v-b[i])**2,0);
 function sanitizePalette(value){
  if(value?.coatTemplate&&value.coatTemplate.version===1){const metadata=root.NyangCoatTemplates?.sanitize(value.coatTemplate);if(!metadata)return null;value=root.NyangCoatTemplates.composeRaw(value,metadata);}
  if(!value||!patterns.includes(value.pattern))return null;const result={id:'custom',name:'내 고양이 털색',pattern:value.pattern};
  for(const key of ['body','face','ear','paws','belly','muzzle','stripe','tail','eyes','whisker']){if(typeof value[key]!=='string'||!HEX.test(value[key]))return null;result[key]=value[key].toLowerCase();}
  for(const key of ['patchWarm','patchDark','patchWhite'])if(HEX.test(value[key]||''))result[key]=value[key].toLowerCase();if(value.photoPattern!==undefined){const map=root.NyangPattern?.sanitize(value.photoPattern);if(!map)return null;result.photoPattern=map;}if(value.coatTemplate!==undefined){const template=root.NyangCoatTemplates?.sanitize(value.coatTemplate);if(!template||!result.photoPattern||(template.id!=='photo'&&root.NyangCoatTemplates.get(template.id).pattern!==result.pattern))return null;result.coatTemplate=template;result.name=`${root.NyangCoatTemplates.get(template.id)?.name||'사진 무늬'} · 맞춤 털색`;}if(result.photoPattern?.version===8&&!result.coatTemplate)return null;result.lightEyes=luminance(rgb(result.body))<.34;if(result.photoPattern?.version>=3){result.eyes='#473d32';result.whisker='#a38561';result.lightEyes=false;}return result;
 }
 function largestCatMask(labels,width,height,catLabel=8){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2||labels.length!==width*height)throw new Error('INVALID_MASK');
  const seen=new Uint8Array(labels.length),queue=new Int32Array(labels.length);let largest=[];
  for(let seed=0;seed<labels.length;seed++){if(seen[seed]||labels[seed]!==catLabel)continue;let read=0,end=1;queue[0]=seed;seen[seed]=1;
   while(read<end){const p=queue[read++],x=p%width;for(const q of [x>0?p-1:-1,x<width-1?p+1:-1,p-width,p+width])if(q>=0&&q<labels.length&&!seen[q]&&labels[q]===catLabel){seen[q]=1;queue[end++]=q;}}
   if(end>largest.length)largest=Array.from(queue.subarray(0,end));
  }
  if(largest.length<Math.max(90,width*height*.004))throw new Error('NO_CAT');
  const mask=new Uint8Array(labels.length);let left=width,top=height,right=0,bottom=0;
  for(const p of largest){mask[p]=1;const x=p%width,y=Math.floor(p/width);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  if(right-left<12||bottom-top<12)throw new Error('NO_CAT');return {mask,width,height,count:largest.length,bounds:{left,top,right,bottom}};
 }
 function clustersFor(samples,k=4,minRatio=.045){
  const ordered=[...samples].sort((a,b)=>a.lab[0]-b.lab[0]);let centers=[ordered[Math.floor(ordered.length*.5)].lab.slice()];
  while(centers.length<Math.min(k,samples.length)){let farthest=null,best=-1;for(const s of samples){const d=Math.min(...centers.map(c=>distance(s.lab,c)));if(d>best){best=d;farthest=s.lab;}}if(best<3)break;centers.push(farthest.slice());}
  let buckets=[];
  for(let iteration=0;iteration<12;iteration++){buckets=centers.map(()=>({count:0,sum:[0,0,0],labSum:[0,0,0]}));
   for(const s of samples){let chosen=0,best=Infinity;centers.forEach((c,i)=>{const d=distance(s.lab,c);if(d<best){best=d;chosen=i;}});const b=buckets[chosen];b.count++;for(let j=0;j<3;j++){b.sum[j]+=s.rgb[j];b.labSum[j]+=s.lab[j];}}
   let shift=0;centers=centers.map((c,i)=>{const b=buckets[i];if(!b.count)return c;const n=b.labSum.map(v=>v/b.count);shift+=distance(c,n);return n;});if(shift<.2)break;
  }
  return buckets.filter(b=>b.count>=samples.length*minRatio).map(b=>({rgb:b.sum.map(v=>v/b.count),lab:b.labSum.map(v=>v/b.count),ratio:b.count/samples.length})).sort((a,b)=>b.ratio-a.ratio);
 }
 function paletteFromClusters(clusters){
  if(!clusters.length)throw new Error('NO_FUR');const ranked=[...clusters].sort((a,b)=>b.ratio-a.ratio),main=ranked[0];
  // Brown shadows and cream highlights are one warm coat, not black/white patches.
  const whites=ranked.filter(c=>c.lab[0]>76&&Math.hypot(c.lab[1],c.lab[2])<18),darks=ranked.filter(c=>c.lab[0]<36&&Math.hypot(c.lab[1],c.lab[2])<20),warms=ranked.filter(c=>c.lab[2]>15&&c.lab[1]>2&&c.lab[0]>36&&c.lab[0]<85);
  const whiteRatio=whites.reduce((n,c)=>n+c.ratio,0),darkRatio=darks.reduce((n,c)=>n+c.ratio,0),warmRatio=warms.reduce((n,c)=>n+c.ratio,0);
  let pattern='solid';if(whiteRatio>.14&&darkRatio>.1&&warmRatio>.13)pattern='calico';else if(whiteRatio>.2&&ranked.some(c=>c.lab[0]<60&&c.ratio>.2))pattern='bicolor';else if(ranked.some(c=>c!==main&&c.ratio>.13&&main.lab[0]-c.lab[0]>16)&&main.lab[0]>36)pattern='tabby';
  const warmBase=warms.filter(c=>c.ratio>=Math.max(.18,main.ratio*.6)).sort((a,b)=>Math.hypot(b.lab[1],b.lab[2])*b.ratio-Math.hypot(a.lab[1],a.lab[2])*a.ratio)[0];
  const base=pattern==='bicolor'?(ranked.find(c=>c.lab[0]<60)||main):pattern==='calico'?main:warmBase||main;
  const light=(whites[0]||[...ranked].sort((a,b)=>b.lab[0]-a.lab[0])[0]).rgb;
  const dark=(darks[0]||[...ranked].sort((a,b)=>a.lab[0]-b.lab[0])[0]).rgb;
  const primary=base.rgb,lightEyes=luminance(primary)<.34,bicolor=pattern==='bicolor'||pattern==='calico';
  return {id:'custom',name:'내 고양이 털색',pattern,body:hex(primary),face:hex(blend(primary,[255,249,235],.055)),ear:hex(blend(primary,[40,38,35],.09)),paws:hex(bicolor?light:blend(primary,[255,249,235],.12)),belly:hex(bicolor?light:blend(primary,[255,249,235],.2)),muzzle:hex(bicolor?light:blend(primary,[255,249,235],lightEyes?.2:.38)),stripe:hex(distance(lab(primary),lab(dark))>80?dark:blend(primary,[35,32,28],.28)),tail:hex(blend(primary,[45,41,35],.07)),eyes:lightEyes?'#c6cf8c':'#473d32',whisker:lightEyes?'#d6cbb5':'#927f68',patchWarm:hex((warms[0]||main).rgb),patchDark:hex(dark),patchWhite:hex(light),lightEyes};
 }
 function extractFurPalette(pixels,width,height,segmentation){
  if(pixels.length!==width*height*4)throw new Error('INVALID_IMAGE');const {mask,width:mw,height:mh}=segmentation,samples=[],step=Math.max(1,Math.floor(width*height/16000));
  for(let p=0;p<width*height;p+=step){const x=p%width,y=Math.floor(p/width),mx=Math.min(mw-1,Math.floor(x/width*mw)),my=Math.min(mh-1,Math.floor(y/height*mh)),m=my*mw+mx;
   if(!mask[m]||mx<1||my<1||mx>=mw-1||my>=mh-1||!mask[m-1]||!mask[m+1]||!mask[m-mw]||!mask[m+mw]||pixels[p*4+3]<220)continue;
   const c=[pixels[p*4],pixels[p*4+1],pixels[p*4+2]],max=Math.max(...c),min=Math.min(...c);if(max>80&&max-min>45&&((c[1]>c[0]*1.18&&c[1]>c[2]*1.08)||(c[2]>c[0]*1.22&&c[2]>c[1]*1.12)))continue;
   samples.push({rgb:c,lab:lab(c)});
  }
  if(samples.length<64)throw new Error('NO_FUR');const clusters=clustersFor(samples,6,.008),sum=clusters.reduce((n,c)=>n+c.ratio,0);return {palette:paletteFromClusters(clusters),swatches:clusters.map(c=>({color:hex(c.rgb),ratio:c.ratio/sum})),sampleCount:samples.length};
 }
 function groomColors(coat,area='torso',index=0){
  let base=coat?.[area==='head'?'face':'body'];const custom=area==='head'?coat?.coatTemplate:coat?.coatTemplate?.body;if(custom){if(custom.id==='calico')base=[custom.roles.base,custom.roles.mark,custom.roles.accent][index%3];else if(custom.roles.base)base=custom.roles.base;else if(coat.photoPattern)base=root.NyangPattern.at(coat.photoPattern,area==='head'?'head':'body',[.2,.5,.8][index%3],.5);}else if(coat?.pattern==='calico')base=[coat.patchWhite||coat.body,coat.patchWarm||coat.stripe,coat.patchDark||coat.stripe][index%3];
  if(!HEX.test(base||''))base='#dca970';const c=rgb(base);return {base:base.toLowerCase(),shadow:hex(blend(c,[35,39,38],.24)),highlight:hex(blend(c,[255,250,236],.24))};
 }
 root.NyangFur=Object.freeze({sanitizePalette,largestCatMask,extractFurPalette,paletteFromClusters,groomColors,lab,hex,rgb});
})(globalThis);
