/* Separate gradual illumination from fur colors; preserve sharply bounded real markings. */
(function(root){
 'use strict';
 const luminance=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722;
 function family(c){const hi=Math.max(...c),lo=Math.min(...c),s=(hi-lo)/Math.max(1,hi);if(s<.27)return'neutral';let hue=hi===c[0]?(c[1]-c[2])/(hi-lo):hi===c[1]?2+(c[2]-c[0])/(hi-lo):4+(c[0]-c[1])/(hi-lo);hue=(hue*60+360)%360;return hue>=8&&hue<=68?'warm':'hue-'+Math.round(hue/35);}
 function quantile(values,q){const a=values.slice().sort((a,b)=>a-b);return a[Math.min(a.length-1,Math.floor(a.length*q))]||0;}
 function medianColor(pixels,indices,target){const candidates=indices.filter(p=>{const c=pixels.subarray(p*4,p*4+3),l=luminance(c);return l>=target*.94&&l<=target*1.08;});const ids=candidates.length?candidates:indices;return[0,1,2].map(c=>quantile(ids.map(p=>pixels[p*4+c]),.5));}
 function analyze(pixels,w,h,fur,options={}){
  const simple=options.mode!=='detailed';
  const total=w*h,ids=new Uint8Array(total),light=new Float32Array(total),groups=[],keys=new Map();
  for(let p=0;p<total;p++){
   if(!fur.mask[p]||pixels[p*4+3]<220)continue;const c=Array.from(pixels.subarray(p*4,p*4+3));
   if(Math.max(...c)>80&&Math.max(...c)-Math.min(...c)>45&&((c[1]>c[0]*1.18&&c[1]>c[2]*1.08)||(c[2]>c[0]*1.22&&c[2]>c[1]*1.12)))continue;
   const key=family(c);if(!keys.has(key)){keys.set(key,groups.length);groups.push({pixels:[],key});}const i=keys.get(key);ids[p]=i+1;light[p]=luminance(c);groups[i].pixels.push(p);
  }
  if(groups.reduce((s,g)=>s+g.pixels.length,0)<64)throw new Error('NO_FUR');
  if(groups.length>3){const major=groups.slice().sort((a,b)=>b.pixels.length-a.pixels.length).slice(0,3),chroma=g=>{const p=g.pixels[Math.floor(g.pixels.length/2)],c=Array.from(pixels.subarray(p*4,p*4+3)),sum=c.reduce((a,b)=>a+b,0)||1;return c.map(v=>v/sum);},centers=major.map(chroma);for(const g of groups)if(!major.includes(g)){const c=chroma(g);let best=0,d=Infinity;centers.forEach((a,i)=>{const value=a.reduce((s,v,k)=>s+(v-c[k])**2,0);if(value<d){d=value;best=i;}});major[best].pixels.push(...g.pixels);}groups.splice(0,groups.length,...major);groups.forEach((g,i)=>g.pixels.forEach(p=>ids[p]=i+1));}
  // Fur strands and compression noise are not material boundaries. Smooth within each color family first.
  const radius=Math.max(1,Math.round(Math.min(w,h)*.006)),stride=w+1;
  for(let gi=0;gi<groups.length;gi++){const integral=new Float64Array(stride*(h+1)),count=new Uint32Array(stride*(h+1)),values=new Float32Array(total);for(let y=0;y<h;y++){let sum=0,n=0;for(let x=0;x<w;x++){const p=y*w+x;if(ids[p]===gi+1){sum+=light[p];n++;}const q=(y+1)*stride+x+1;integral[q]=integral[q-stride]+sum;count[q]=count[q-stride]+n;}}for(const p of groups[gi].pixels){const x=p%w,y=Math.floor(p/w),l=Math.max(0,x-radius),r=Math.min(w,x+radius+1),t=Math.max(0,y-radius),b=Math.min(h,y+radius+1),sum=a=>a[b*stride+r]-a[t*stride+r]-a[b*stride+l]+a[t*stride+l];values[p]=sum(integral)/Math.max(1,sum(count));}for(const p of groups[gi].pixels)light[p]=values[p];}
  const colors=[],labels=new Uint8Array(total),representatives=[],stats={discardedShadowPixels:0,markingPixels:0};
  const neighbor=(x,y)=>x>=0&&y>=0&&x<w&&y<h?y*w+x:-1,step=Math.max(2,Math.min(4,Math.round(Math.min(w,h)/90)));
  for(let gi=0;gi<groups.length;gi++){
   const g=groups[gi];if(g.pixels.length<16)continue;
   const reference=quantile(g.pixels.map(p=>light[p]),.95),base=medianColor(pixels,g.pixels,reference),baseId=colors.push(root.NyangFur.hex(base)),candidate=new Uint8Array(total),seen=new Uint8Array(total),queue=new Int32Array(total),darkPixels=[];
   for(const p of g.pixels){labels[p]=baseId;if(light[p]<reference*.80)candidate[p]=1;}
   for(const seed of g.pixels){if(!candidate[seed]||seen[seed])continue;let read=0,end=1,edges=0,sharp=0,sum=0;seen[seed]=1;queue[0]=seed;
    while(read<end){const p=queue[read++],x=p%w,y=Math.floor(p/w);sum+=light[p];for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]]){const q=neighbor(x+dx,y+dy);if(q<0||ids[q]!==gi+1)continue;
      const a=neighbor(x-dx*step,y-dy*step),b=neighbor(x+dx*step,y+dy*step),measurable=a>=0&&b>=0&&ids[a]===gi+1&&ids[b]===gi+1,slope=measurable?(light[b]-light[a])/Math.max(1,reference):0,difference=light[q]-light[p],barrier=Math.abs(difference)>reference*.12||(Math.abs(slope)>.18&&Math.abs(difference)>reference*.025);
      if(candidate[q]&&!barrier){if(!seen[q]){seen[q]=1;queue[end++]=q;}continue;}if(!measurable)continue;edges++;if(slope>.15&&difference>reference*.025)sharp++;
     }}
    // A smooth shadow crosses a brightness threshold without a real material boundary.
    const broadMidtone=end>Math.max(500,total*.012)&&sum/end>reference*.32,requiredEdge=broadMidtone?.70:.40;
    const marking=end>=Math.max(12,total*.00012)&&((edges>=3&&sharp/edges>=requiredEdge)||(sum/end<reference*.25&&end>total*.008));
    if(marking)for(let i=0;i<end;i++)darkPixels.push(queue[i]);else stats.discardedShadowPixels+=end;
   }
   // Recover narrow fur stripes inside a shaded region: a stripe has brighter fur on both sides.
   const ridge=new Uint8Array(total),ridgeSeen=new Uint8Array(total),known=new Uint8Array(total),span=Math.max(3,Math.round(Math.min(w,h)*.018));for(const p of darkPixels)known[p]=1;
   for(const p of g.pixels){if(known[p])continue;const x=p%w,y=Math.floor(p/w),value=light[p];for(const [dx,dy]of [[1,0],[0,1],[1,1],[1,-1]]){const a=neighbor(x-dx*span,y-dy*span),b=neighbor(x+dx*span,y+dy*span);if(a<0||b<0||ids[a]!==gi+1||ids[b]!==gi+1)continue;if(Math.min(light[a],light[b])>value*1.22&&Math.min(light[a],light[b])-value>reference*.055){ridge[p]=1;break;}}}
   for(const seed of g.pixels){if(!ridge[seed]||ridgeSeen[seed])continue;let read=0,end=1;queue[0]=seed;ridgeSeen[seed]=1;while(read<end){const p=queue[read++],x=p%w,y=Math.floor(p/w);for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]]){const q=neighbor(x+dx,y+dy);if(q>=0&&ridge[q]&&!ridgeSeen[q]){ridgeSeen[q]=1;queue[end++]=q;}}}if(end<Math.max(12,total*.00008)||end>total*.06)continue;for(let i=0;i<end;i++){const p=queue[i],x=p%w,y=Math.floor(p/w);for(const [dx,dy]of [[0,0],[-1,0],[1,0],[0,-1],[0,1]]){const q=neighbor(x+dx,y+dy);if(q>=0&&ids[q]===gi+1&&!known[q]&&light[q]<reference*.85){known[q]=1;darkPixels.push(q);}}}}
   // In simple mode, medium gray/brown brightness layers never become a separate fur color.
   // Keep only genuinely deep, high-contrast markings; all other shading uses the lit base color.
   if(simple){let end=0;for(const p of darkPixels)if(light[p]<reference*.40)darkPixels[end++]=p;stats.discardedShadowPixels+=darkPixels.length-end;darkPixels.length=end;}
   if(darkPixels.length){const dark=medianColor(pixels,darkPixels,quantile(darkPixels.map(p=>light[p]),.85)),darkId=colors.push(root.NyangFur.hex(dark));for(const p of darkPixels)labels[p]=darkId;stats.markingPixels+=darkPixels.length;}
   representatives.push({color:root.NyangFur.hex(base),count:g.pixels.length});
  }
  // Rare color contamination has no vote in the final coat.
  if(!colors.length)throw new Error('NO_FUR');
  return{colors,labels,dominant:representatives.sort((a,b)=>b.count-a.count)[0]?.color||colors[0],stats};
 }
 root.NyangFurLighting=Object.freeze({analyze});
})(globalThis);
