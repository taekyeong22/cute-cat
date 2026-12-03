/* Turn fur color regions into simple, solid graphic shapes for the character. */
(function(root){
 'use strict';
 function fill(labels,n){const queue=new Int32Array(labels.length);let read=0,end=0;for(let i=0;i<labels.length;i++)if(labels[i])queue[end++]=i;if(!end)throw new Error('NO_FUR');while(read<end){const p=queue[read++],x=p%n;for(const q of [x>0?p-1:-1,x<n-1?p+1:-1,p-n,p+n])if(q>=0&&q<labels.length&&!labels[q]){labels[q]=labels[p];queue[end++]=q;}}return labels;}
 function fillFur(labels,n){
  // Fill removed features with the surrounding main fur, never extend a thin eyelid/whisker into a hole.
  const seeds=labels.slice(),radius=Math.max(2,Math.round(n*.055));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=y*n+x;if(!labels[p])continue;const border=[x>0?p-1:-1,x<n-1?p+1:-1,p-n,p+n].some(q=>q>=0&&q<labels.length&&!labels[q]);if(!border)continue;const counts=new Uint16Array(9);for(let yy=Math.max(0,y-radius);yy<=Math.min(n-1,y+radius);yy++)for(let xx=Math.max(0,x-radius);xx<=Math.min(n-1,x+radius);xx++)if(labels[yy*n+xx])counts[labels[yy*n+xx]]++;let best=labels[p];for(let k=1;k<9;k++)if(counts[k]>counts[best])best=k;seeds[p]=best;}
  fill(seeds,n);const out=labels.slice();for(let i=0;i<out.length;i++)if(!out[i])out[i]=seeds[i];return out;
 }
 function facialZone(u,v){return [.307,.693].some(x=>((u-x)/.19)**2+((v-.44)/.18)**2<1)||((u-.5)/.18)**2+((v-.71)/.25)**2<1;}
 function protectFace(labels,n){const out=labels.slice(),muzzle=new Uint32Array(9);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x+.5)/n,v=(y+.5)/n;if(u>.27&&u<.73&&v>.56&&v<.91&&labels[y*n+x])muzzle[labels[y*n+x]]++;if(facialZone(u,v))out[y*n+x]=0;}const filled=fillFur(out,n);let color=1;for(let k=2;k<9;k++)if(muzzle[k]>muzzle[color])color=k;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x+.5)/n,v=(y+.5)/n;if(((u-.5)/.18)**2+((v-.72)/.23)**2<1)filled[y*n+x]=color;}return filled;}
 const area=points=>points.reduce((s,p,i)=>{const q=points[(i+1)%points.length];return s+p[0]*q[1]-q[0]*p[1];},0)/2;
 function rounded(design,options={}){
  // Keep the photographed color locations, but give each marking the broad,
  // rounded silhouette of the preset skins instead of tracing every grid step.
  const simple=options.simple!==false;
  function reduce(points,tolerance){
   if(points.length<=2)return points;
   const a=points[0],b=points[points.length-1],dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;let far=0,index=0;
   for(let i=1;i<points.length-1;i++){const p=points[i],t=length?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/length)):0,d=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);if(d>far){far=d;index=i;}}
   return far>tolerance?[...reduce(points.slice(0,index+1),tolerance).slice(0,-1),...reduce(points.slice(index),tolerance)]:[a,b];
  }
  const patches=design.patches.map(patch=>{
   const source=patch.points;let opposite=1,distance=0;
   for(let i=1;i<source.length;i++){const d=Math.hypot(source[i][0]-source[0][0],source[i][1]-source[0][1]);if(d>distance){distance=d;opposite=i;}}
   const xs=source.map(p=>p[0]),ys=source.map(p=>p[1]),span=Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
   let tolerance=Math.min(simple?.027:.013,span*.14),points;
   do{points=[...reduce(source.slice(0,opposite+1),tolerance).slice(0,-1),...reduce([...source.slice(opposite),source[0]],tolerance).slice(0,-1)];tolerance*=1.3;}while(points.length>32);
   if(points.length<3)points=source.filter((_,i)=>i%Math.ceil(source.length/16)===0);
   const passes=points.length<=16?3:2;
   for(let pass=0;pass<passes;pass++){
    const next=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],t=Math.min(.25,(simple?.04:.02)/Math.max(.001,Math.hypot(b[0]-a[0],b[1]-a[1])));next.push([a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t],[a[0]*t+b[0]*(1-t),a[1]*t+b[1]*(1-t)]);}points=next;
   }
   return{color:patch.color,points:points.map(p=>p.map(v=>Math.round(v*10000)/10000))};
  });
  return{base:design.base,patches};
 }
 function simplify(points,detail=.018){
  let p=points.filter((v,i)=>{const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];return(a[0]-v[0])*(b[1]-v[1])!==(a[1]-v[1])*(b[0]-v[0]);});
  for(let pass=0;pass<5&&p.length>4;pass++){const next=[];for(let i=0;i<p.length;i++){const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length],length=Math.hypot(c[0]-a[0],c[1]-a[1]),distance=Math.abs((c[0]-a[0])*(a[1]-b[1])-(a[0]-b[0])*(c[1]-a[1]))/Math.max(.001,length);if(distance>detail||i%2===pass%2)next.push(b);}p=next;}
  const limit=detail<.01?64:32;if(p.length>limit)p=p.filter((_,i)=>i%Math.ceil(p.length/limit)===0);
  for(let pass=0;pass<(detail<.01?1:2);pass++){const rounded=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],t=detail<.01?Math.min(.20,.008/Math.max(.001,Math.hypot(b[0]-a[0],b[1]-a[1]))):.25;rounded.push([a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t],[a[0]*t+b[0]*(1-t),a[1]*t+b[1]*(1-t)]);}p=rounded;}
  return p.map(p=>p.map(v=>Math.round(v*10000)/10000));
 }
 function outline(cells,n){
  const occupied=new Set(cells),edges=[];for(const p of cells){const x=p%n,y=Math.floor(p/n);if(y===0||!occupied.has(p-n))edges.push([[x,y],[x+1,y]]);if(x===n-1||!occupied.has(p+1))edges.push([[x+1,y],[x+1,y+1]]);if(y===n-1||!occupied.has(p+n))edges.push([[x+1,y+1],[x,y+1]]);if(x===0||!occupied.has(p-1))edges.push([[x,y+1],[x,y]]);}
  const starts=new Map();edges.forEach((e,i)=>{const key=e[0].join(',');if(!starts.has(key))starts.set(key,[]);starts.get(key).push(i);});const seen=new Set(),loops=[];
  for(let i=0;i<edges.length;i++){if(seen.has(i))continue;const points=[],first=edges[i][0].join(',');let cursor=i;while(!seen.has(cursor)){seen.add(cursor);const edge=edges[cursor];points.push(edge[0].map(v=>v/n));const end=edge[1].join(',');if(end===first)break;const next=starts.get(end)?.find(k=>!seen.has(k));if(next===undefined)break;cursor=next;}if(points.length>=3)loops.push(points);}
  return loops.sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)))[0]||[];
 }
 function design(source,size,part,options={}){
  const simple=!!options.simple,labels=part==='head'&&!options.furOnly?protectFace(source,size):source,n=64,grid=new Uint8Array(n*n),frequency=new Uint32Array(9);for(const v of labels)frequency[v]++;let base=1;for(let k=2;k<9;k++)if(frequency[k]>frequency[base])base=k;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const counts=new Uint16Array(9);for(let yy=Math.floor(y/n*size);yy<Math.ceil((y+1)/n*size);yy++)for(let xx=Math.floor(x/n*size);xx<Math.ceil((x+1)/n*size);xx++)counts[labels[yy*size+xx]]++;let best=base;for(let k=1;k<9;k++)if(counts[k]>counts[best]||(counts[k]===counts[best]&&k!==base))best=k;grid[y*n+x]=best;}
  const seen=new Uint8Array(grid.length),queue=new Int32Array(grid.length),patches=[];
  for(let seed=0;seed<grid.length;seed++){if(seen[seed]||grid[seed]===base)continue;const color=grid[seed];let read=0,end=1;queue[0]=seed;seen[seed]=1;while(read<end){const p=queue[read++],x=p%n;for(const q of [x>0?p-1:-1,x<n-1?p+1:-1,p-n,p+n])if(q>=0&&q<grid.length&&!seen[q]&&grid[q]===color){seen[q]=1;queue[end++]=q;}}
   if(end<(simple?Math.ceil(n*n*.008):part==='head'?6:4))continue;const cells=Array.from(queue.subarray(0,end)),points=simplify(outline(cells,n),simple?.009:.007);if(points.length>=3)patches.push({color,points,area:end});
  }
  return rounded({base,patches:patches.sort((a,b)=>b.area-a.area).slice(0,simple?12:40).map(({color,points})=>({color,points}))},{simple});
 }
 function raster(design,n){const out=new Uint8Array(n*n);out.fill(design.base);for(const patch of design.patches){const points=patch.points;let minY=1,maxY=0;for(const p of points){minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1]);}for(let row=Math.max(0,Math.floor(minY*n));row<Math.min(n,Math.ceil(maxY*n));row++){const y=(row+.5)/n,hits=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if((a[1]>y)===(b[1]>y))continue;hits.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]));}hits.sort((a,b)=>a-b);for(let i=0;i+1<hits.length;i+=2)for(let col=Math.max(0,Math.ceil(hits[i]*n-.5));col<Math.min(n,Math.ceil(hits[i+1]*n-.5));col++)out[row*n+col]=patch.color;}}return out;}
 function sanitize(value,colors){if(!value||!Number.isInteger(value.base)||value.base<1||value.base>colors||!Array.isArray(value.patches)||value.patches.length>40)return null;const patches=[];for(const p of value.patches){if(!Number.isInteger(p.color)||p.color<1||p.color>colors||!Array.isArray(p.points)||p.points.length<3||p.points.length>128||!p.points.every(v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=1)))return null;patches.push({color:p.color,points:p.points.map(p=>p.slice())});}return{base:value.base,patches};}
 function svg(design,colors,width,height){return `<rect width="${width}" height="${height}" fill="${colors[design.base-1]}"/>`+design.patches.map(p=>`<path d="M${p.points.map(([x,y])=>(x*width).toFixed(2)+','+(y*height).toFixed(2)).join('L')}Z" fill="${colors[p.color-1]}"/>`).join('');}
 function reduceColors(colors,head,body,preserve=false){
  const F=root.NyangFur,counts=new Uint32Array(colors.length);for(const map of [head,body])for(const v of map)if(v)counts[v-1]++;
  const labs=colors.map(c=>F.lab(F.rgb(c))),family=l=>l[0]>78&&Math.hypot(l[1],l[2])<25?'light':l[0]<35&&Math.hypot(l[1],l[2])<20?'dark':l[2]>13&&l[1]>-3?'warm':'neutral';
  let groups=colors.map((_,i)=>({members:[i],weight:Math.max(1,counts[i]),lab:labs[i]}));
  while(groups.length>1){if(preserve&&groups.length<=3)break;let pair=null,best=Infinity;for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){const a=groups[i],b=groups[j],d=Math.hypot(...a.lab.map((v,k)=>v-b.lab[k])),same=family(a.lab)===family(b.lab),shades=same&&Math.abs(a.lab[0]-b.lab[0])<25&&Math.hypot(a.lab[1]-b.lab[1],a.lab[2]-b.lab[2])<15;if(groups.length<=3&&!shades&&d>=15)continue;const cost=d*(same?.65:1.5);if(cost<best){best=cost;pair=[i,j];}}
   if(!pair)break;const [i,j]=pair,a=groups[i],b=groups[j],weight=a.weight+b.weight;groups[i]={members:[...a.members,...b.members],weight,lab:a.lab.map((v,k)=>(v*a.weight+b.lab[k]*b.weight)/weight)};groups.splice(j,1);
  }
  const remap=new Uint8Array(colors.length+1),palette=groups.map((g,i)=>{g.members.forEach(j=>remap[j+1]=i+1);const representative=g.members.reduce((a,b)=>Math.hypot(...labs[a].map((v,k)=>v-g.lab[k]))<=Math.hypot(...labs[b].map((v,k)=>v-g.lab[k]))?a:b);return colors[representative];});
  return{colors:palette,head:Uint8Array.from(head,v=>remap[v]||1),body:Uint8Array.from(body,v=>remap[v]||1)};
 }
 function fromPositions(value){
  return{base:value.base,patches:value.patches.map(p=>({color:p.color,points:Array.from({length:32},(_,i)=>{const t=i/32*Math.PI*2,x=Math.cos(t)*p.rx,y=Math.sin(t)*p.ry,c=Math.cos(p.angle),s=Math.sin(p.angle);return[Math.max(0,Math.min(1,p.x+x*c-y*s)),Math.max(0,Math.min(1,p.y+x*s+y*c))].map(v=>Math.round(v*10000)/10000);})}))};
 }
 function positions(source,size){
  // Retain coarse color locations only. No photographic outline, iris ring, hair strand or facial contour is traced.
  const labels=protectFace(source,size),w=9,h=7,grid=new Uint8Array(w*h),frequency=new Uint32Array(9),strength=new Float32Array(w*h),histograms=[],totals=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const counts=new Uint16Array(9);let total=0;for(let yy=Math.floor(y/h*size);yy<Math.ceil((y+1)/h*size);yy++)for(let xx=Math.floor(x/w*size);xx<Math.ceil((x+1)/w*size);xx++){const u=(xx+.5)/size,v=(yy+.5)/size;if((2*u-1)**2+(2*v-1)**2>1)continue;counts[labels[yy*size+xx]]++;total++;}histograms.push(counts);totals.push(total);for(let k=1;k<9;k++)frequency[k]+=counts[k];}
  let base=1;for(let k=2;k<9;k++)if(frequency[k]>frequency[base])base=k;const total=frequency.reduce((a,b)=>a+b,0);
  for(let i=0;i<grid.length;i++){const counts=histograms[i];let best=0;for(let k=1;k<9;k++)if(k!==base&&counts[k]>counts[best])best=k;const ratio=totals[i]?counts[best]/totals[i]:0;grid[i]=best&&ratio>=.18&&frequency[best]>=total*.004?best:base;strength[i]=ratio;}
  const seen=new Uint8Array(grid.length),queue=new Int32Array(grid.length),patches=[];
  for(let seed=0;seed<grid.length;seed++){if(seen[seed]||grid[seed]===base)continue;const color=grid[seed];let read=0,end=1,l=seed%w,r=l,t=Math.floor(seed/w),b=t,sx=0,sy=0;seen[seed]=1;queue[0]=seed;while(read<end){const p=queue[read++],x=p%w,y=Math.floor(p/w);sx+=x+.5;sy+=y+.5;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);for(const q of [x>0?p-1:-1,x<w-1?p+1:-1,p-w,p+w])if(q>=0&&q<grid.length&&!seen[q]&&grid[q]===color){seen[q]=1;queue[end++]=q;}}
   const x=sx/end/w,y=sy/end/h;if((end===1&&strength[seed]<.20)||(end<5&&facialZone(x,y)))continue;
   patches.push({color,x:Math.round(x*1000)/1000,y:Math.round(y*1000)/1000,rx:Math.min(.55,(r-l+1)/w*.66),ry:Math.min(.55,(b-t+1)/h*.66),angle:0,area:end});
  }
  return{base,patches:patches.sort((a,b)=>b.area-a.area).slice(0,10).map(({area,...p})=>p)};
 }
 function sanitizePositions(value,colors){if(!value||!Number.isInteger(value.base)||value.base<1||value.base>colors||!Array.isArray(value.patches)||value.patches.length>10)return null;const patches=[];for(const p of value.patches){if(!Number.isInteger(p.color)||p.color<1||p.color>colors||!['x','y','rx','ry','angle'].every(k=>Number.isFinite(p[k]))||p.x<0||p.x>1||p.y<0||p.y>1||p.rx<=0||p.rx>.55||p.ry<=0||p.ry>.55||Math.abs(p.angle)>Math.PI)return null;patches.push({color:p.color,x:p.x,y:p.y,rx:p.rx,ry:p.ry,angle:p.angle});}return{base:value.base,patches};}
 root.NyangFurDesign=Object.freeze({features:Object.freeze({eyeY:.44,noseY:.584,mouthY:.68,muzzleY:.665}),design,rounded,raster,sanitize,svg,protectFace,facialZone,fillFur,reduceColors,positions,fromPositions,sanitizePositions});
})(globalThis);
