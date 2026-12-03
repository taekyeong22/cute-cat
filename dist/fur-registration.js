/* Register coat markings to the character's anatomy. No photographic texture is emitted. */
(function(root){
 'use strict';
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),lerp=(a,b,t)=>a+(b-a)*t;
 const HEX=/^#[0-9a-f]{6}$/i,lum=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722;
 const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
 function rect(r){const x=clamp(r.x,0,.98),y=clamp(r.y,0,.98);return{x,y,w:clamp(r.w,.02,1-x),h:clamp(r.h,.02,1-y)};}
 function inside(seg,x,y,w,h){if(x<0||y<0||x>=w||y>=h)return false;return seg.mask[Math.floor(y/h*seg.height)*seg.width+Math.floor(x/w*seg.width)]===1;}
 function bounds(seg){if(seg.bounds)return seg.bounds;let left=seg.width,right=0,top=seg.height,bottom=0;seg.mask.forEach((v,i)=>{if(v){left=Math.min(left,i%seg.width);right=Math.max(right,i%seg.width);top=Math.min(top,Math.floor(i/seg.width));bottom=Math.max(bottom,Math.floor(i/seg.width));}});return{left,right,top,bottom};}
 function detectEyes(pixels,w,h,seg,box){
  // Local contrast detects pupils/eyelids even when the head is tilted. A large dark fur patch is not an eye.
  const stride=w+1,integral=new Float64Array(stride*(h+1)),values=new Float32Array(w*h);
  for(let y=0;y<h;y++){let sum=0;for(let x=0;x<w;x++){const p=y*w+x;values[p]=lum(pixels.subarray(p*4,p*4+3));sum+=values[p];integral[(y+1)*stride+x+1]=integral[y*stride+x+1]+sum;}}
  const mean=(x,y,r)=>{const l=Math.max(0,x-r),t=Math.max(0,y-r),rr=Math.min(w,x+r+1),b=Math.min(h,y+r+1);return(integral[b*stride+rr]-integral[t*stride+rr]-integral[b*stride+l]+integral[t*stride+l])/((rr-l)*(b-t));};
  const l=Math.floor(box.x*w),r=Math.min(w-1,Math.ceil((box.x+box.w)*w)),t=Math.floor(box.y*h),b=Math.min(h-1,Math.ceil((box.y+box.h*.85)*h)),radius=Math.max(3,Math.round(box.w*w*.035));
  const marked=new Uint8Array(w*h),seen=new Uint8Array(w*h),queue=new Int32Array(w*h),parts=[];
  for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){const p=y*w+x;if(inside(seg,x,y,w,h)&&values[p]<105&&values[p]<mean(x,y,radius)-15)marked[p]=1;}
  for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){const seed=y*w+x;if(!marked[seed]||seen[seed])continue;let read=0,end=1,L=x,R=x,T=y,B=y,sx=0,sy=0;queue[0]=seed;seen[seed]=1;
   while(read<end){const p=queue[read++],xx=p%w,yy=Math.floor(p/w);sx+=xx;sy+=yy;L=Math.min(L,xx);R=Math.max(R,xx);T=Math.min(T,yy);B=Math.max(B,yy);for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]]){const nx=xx+dx,ny=yy+dy,q=ny*w+nx;if(nx<l||nx>r||ny<t||ny>b||seen[q]||!marked[q])continue;seen[q]=1;queue[end++]=q;}}
   const cw=R-L+1,ch=B-T+1;if(end>=3&&end<w*h*box.w*box.h*.018&&cw>=2&&ch>=2&&cw<box.w*w*.34&&ch<box.h*h*.22&&cw/ch>.17&&cw/ch<4.5)parts.push({x:sx/end/w,y:sy/end/h,area:end,width:cw/w,height:ch/h});
  }
  let best=null,score=0;const candidates=parts.sort((a,b)=>b.area-a.area).slice(0,70);
  for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++){
   const pair=[candidates[i],candidates[j]].sort((a,b)=>a.x-b.x),[a,c]=pair,dx=(c.x-a.x)*w,dy=(c.y-a.y)*h,d=Math.hypot(dx,dy),balance=Math.min(a.area,c.area)/Math.max(a.area,c.area);
   if(dx<box.w*w*.13||d>box.w*w*.67||Math.abs(dy)>dx*.72||balance<.16)continue;
   const middleY=((a.y+c.y)/2-box.y)/box.h,scale=(a.area+c.area)/(d*d),quality=balance*1.5+Math.min(.9,scale*12)-Math.abs(dy)/dx*.3-middleY*.45-Math.abs(d/(box.w*w)-.32)*4;
   if(quality>score&&middleY<.76){score=quality;best=pair;}
  }
  return score>1.05?best:null;
 }
 function suggest(pixels,w,h,seg){
  const b=bounds(seg),box={x:b.left/seg.width,y:b.top/seg.height,w:(b.right-b.left+1)/seg.width,h:(b.bottom-b.top+1)/seg.height},eyes=detectEyes(pixels,w,h,seg,box),portrait=box.h*h>box.w*w*1.12;let head;
  if(eyes){const dx=(eyes[1].x-eyes[0].x)*w,dy=(eyes[1].y-eyes[0].y)*h,d=Math.hypot(dx,dy),cx=(eyes[0].x+eyes[1].x)/2,cy=(eyes[0].y+eyes[1].y)/2;head=rect({x:cx-d*1.25/w,y:cy-d*.86/h,w:d*2.5/w,h:d*2.06/h});}
  else{const hh=portrait?Math.min(box.h*.43,box.w*w/h*.85):box.h*.78;head=rect({x:box.x+box.w*.04,y:box.y+box.h*.10,w:box.w*.92,h:hh});}
  const bottom=box.y+box.h,top=Math.min(bottom-.04,head.y+head.h*.97),body=rect({x:box.x+box.w*.08,y:top,w:box.w*.84,h:Math.max(.04,bottom-top)});
  // A close-up is not a full body: keep unknown areas inferred instead of stretching the chin onto them.
  const bodyVisible=bottom-top>Math.max(head.h*.30,.10)&&head.w<box.w*1.03;
  return{head,body,eyes,estimatedBody:!bodyVisible,portrait,box};
 }
 function interpolate(v,knots){for(let i=1;i<knots.length;i++)if(v<=knots[i][0])return lerp(knots[i-1][1],knots[i][1],clamp((v-knots[i-1][0])/(knots[i][0]-knots[i-1][0])));return knots.at(-1)[1];}
 function frameFor(r,eyes,w,h){
  const contained=eyes?.every(e=>e.x>=r.x&&e.x<=r.x+r.w&&e.y>=r.y&&e.y<=r.y+r.h);
  if(contained){const a=eyes[0],b=eyes[1],dx=(b.x-a.x)*w,dy=(b.y-a.y)*h,d=Math.hypot(dx,dy);return{cx:(a.x+b.x)*w/2,cy:(a.y+b.y)*h/2,ux:dx/d,uy:dy/d,vx:-dy/d,vy:dx/d,d,landmarks:true};}
  return{cx:(r.x+r.w*.5)*w,cy:(r.y+r.h*.44)*h,ux:1,uy:0,vx:0,vy:1,d:r.w*w/2.5,landmarks:false};
 }
 function prepare(pixels,w,h,seg,chosen){
  const detected=suggest(pixels,w,h,seg),regions={head:rect(chosen?.head||detected.head),body:rect(chosen?.body||detected.body)},estimatedBody=typeof chosen?.estimatedBody==='boolean'?chosen.estimatedBody:detected.estimatedBody,extractionMode=chosen?.extractionMode==='detailed'?'detailed':'simple';
  // A selected rectangle stays under the user's control; landmarks are only exclusion guides there.
  const frame=frameFor(regions.head,chosen?.head?null:detected.eyes,w,h),mask=new Uint8Array(w*h),inRect=(r,x,y)=>x>=r.x*w&&x<=(r.x+r.w)*w&&y>=r.y*h&&y<=(r.y+r.h)*h;
  const excluded=(x,y)=>{
   if(!inRect(regions.head,x,y))return false;
   if(!frame.landmarks){const u=(x/w-regions.head.x)/regions.head.w,v=(y/h-regions.head.y)/regions.head.h;return [.3,.7].some(cx=>((u-cx)/.14)**2+((v-.44)/.15)**2<1)||((u-.5)/.11)**2+((v-.67)/.10)**2<1||((u-.5)/.12)**2+((v-.79)/.09)**2<1;}
   const dx=x-frame.cx,dy=y-frame.cy,xx=(dx*frame.ux+dy*frame.uy)/frame.d,yy=(dx*frame.vx+dy*frame.vy)/frame.d;
   const eyes=[-.5,.5].some(cx=>((xx-cx)/.43)**2+(yy/.43)**2<1),nose=(xx/.22)**2+((yy-.57)/.18)**2<1,mouth=(xx/.27)**2+((yy-.90)/.24)**2<1;
   if(eyes||nose||mouth)return true;
   if(detected.eyes){const a=detected.eyes[0],b=detected.eyes[1],d=Math.hypot((b.x-a.x)*w,(b.y-a.y)*h);if(detected.eyes.some(e=>((x-e.x*w)/Math.max(d*.40,e.width*w*.8))**2+((y-e.y*h)/Math.max(d*.32,e.height*h*.8))**2<1))return true;}
   return false;
  };
  const margin=Math.max(1,Math.round(Math.min(regions.head.w*w,regions.head.h*h)*.025));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!inside(seg,x,y,w,h)||(!inRect(regions.head,x,y)&&(estimatedBody||!inRect(regions.body,x,y)))||excluded(x,y)||[[-margin,0],[margin,0],[0,-margin],[0,margin],[-margin,-margin],[margin,margin]].some(([dx,dy])=>!inside(seg,x+dx,y+dy,w,h)))continue;const p=(y*w+x)*4,r=pixels[p],g=pixels[p+1],b=pixels[p+2];if(r>g*1.25&&b>g*1.04)continue;mask[y*w+x]=1;}
  const fur={mask,width:w,height:h},result=root.NyangFurLighting.analyze(pixels,w,h,fur,{mode:extractionMode});
  return{detected,regions,estimatedBody,frame,fur,result,extractionMode};
 }
 function headPoint(u,v,frame,r,w,h,seg){
  // Piecewise registration: forehead, eye line, nose, muzzle and chin have separate anchors.
  const d=frame.d,yy=frame.landmarks?interpolate(v,[[0,-.86*d],[.44,0],[.584,.57*d],[.80,.98*d],[1,1.2*d]]):interpolate(v,[[0,-.44*r.h*h],[.44,0],[.584,.23*r.h*h],[.68,.36*r.h*h],[1,.56*r.h*h]]);
  // Source face silhouettes never stretch or reshape the character or its pattern layout.
  const cx=frame.cx+frame.vx*yy,cy=frame.cy+frame.vy*yy,half=frame.landmarks?d*1.26:r.w*w*.5,xx=(u-.5)*2*half;
  return{x:cx+frame.ux*xx,y:cy+frame.uy*xx,valid:(2*u-1)**2+(2*v-1)**2<.995};
 }
 function bodyRows(r,w,h,seg){
  const rows=[];let center=(r.x+r.w*.5)*w;
  for(let i=0;i<128;i++){
   const y=(r.y+(i+.5)/128*r.h)*h,runs=[];let start=-1;
   for(let x=Math.floor(r.x*w);x<=Math.ceil((r.x+r.w)*w);x++){const hit=inside(seg,x,y,w,h);if(hit&&start<0)start=x;if(!hit&&start>=0){runs.push([start,x-1]);start=-1;}}
   if(start>=0)runs.push([start,Math.min(w-1,Math.ceil((r.x+r.w)*w))]);
   // Follow the main torso through the silhouette; a tail or a background gap cannot widen it.
   const run=runs.sort((a,b)=>((b[1]-b[0])-Math.abs((b[0]+b[1])/2-center)*.6)-((a[1]-a[0])-Math.abs((a[0]+a[1])/2-center)*.6))[0];
   let left=run?.[0]??r.x*w,right=run?.[1]??(r.x+r.w)*w;
   if(i>82&&runs.length>1){left=Math.min(...runs.map(a=>a[0]));right=Math.max(...runs.map(a=>a[1]));}
   center=lerp(center,(left+right)/2,.35);rows.push({y,left,right});
  }
  return rows;
 }
 function fill(labels,n){const queue=new Int32Array(labels.length);let read=0,end=0;for(let i=0;i<labels.length;i++)if(labels[i])queue[end++]=i;if(!end)throw new Error('NO_PATTERN');while(read<end){const p=queue[read++],x=p%n;for(const q of [x>0?p-1:-1,x<n-1?p+1:-1,p-n,p+n])if(q>=0&&q<labels.length&&!labels[q]){labels[q]=labels[p];queue[end++]=q;}}return labels;}
 function clean(labels,n){
  // Label voting simplifies hair strands and compression noise without blending patch colors.
  let result=labels;for(let pass=0;pass<2;pass++){const next=result.slice();for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){const counts=new Uint8Array(9),p=y*n+x;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)counts[result[p+dy*n+dx]]++;let best=result[p];for(let k=1;k<counts.length;k++)if(counts[k]>counts[best])best=k;if(counts[best]>=5||counts[result[p]]<=2)next[p]=best;}result=next;}
  const seen=new Uint8Array(result.length),queue=new Int32Array(result.length);
  for(let seed=0;seed<result.length;seed++){if(seen[seed])continue;const color=result[seed],edge=new Uint32Array(9);let read=0,end=1;queue[0]=seed;seen[seed]=1;while(read<end){const p=queue[read++],x=p%n;for(const q of [x>0?p-1:-1,x<n-1?p+1:-1,p-n,p+n]){if(q<0||q>=result.length)continue;if(result[q]!==color){edge[result[q]]++;continue;}if(!seen[q]){seen[q]=1;queue[end++]=q;}}}if(end<10){let best=color;for(let k=1;k<edge.length;k++)if(edge[k]>edge[best])best=k;for(let i=0;i<end;i++)result[queue[i]]=best;}}
  return result;
 }
 function transfer(pixels,w,h,seg,palette,swatches,chosen){
  const prepared=prepare(pixels,w,h,seg,chosen),{detected,regions,estimatedBody,frame,fur}=prepared,n=128;
  const normalized=prepared.result,colors=normalized.colors;
  const sample=(x,y)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=w||y>=h||!fur.mask[y*w+x])return 0;const counts=new Uint8Array(colors.length+1);for(const [dx,dy]of [[0,0],[-1,0],[1,0],[0,-1],[0,1]]){const xx=clamp(x+dx,0,w-1),yy=clamp(y+dy,0,h-1),value=normalized.labels[yy*w+xx];if(value)counts[value]++;}let best=0;for(let k=1;k<counts.length;k++)if(counts[k]>counts[best])best=k;return best;};
  const head=new Uint8Array(n*n),body=new Uint8Array(n*n),rows=bodyRows(regions.body,w,h,seg);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=(x+.5)/n,v=(y+.5)/n,p=y*n+x,point=headPoint(u,v,frame,regions.head,w,h,seg);
   const eyeHole=[.307,.693].some(cx=>((u-cx)/.128)**2+((v-.44)/.108)**2<1),mouthHole=((u-.5)/.085)**2+((v-.648)/.115)**2<1;
   const sourceEye=frame.landmarks&&detected.eyes.some(e=>((point.x-e.x*w)/Math.max(frame.d*.24,e.width*w*.64))**2+((point.y-e.y*h)/Math.max(frame.d*.21,e.height*h*.64))**2<1);
   if(point.valid&&!eyeHole&&!mouthHole&&!sourceEye)head[p]=sample(point.x,point.y,Math.max(5,Math.round(frame.d*.23)));
   if(estimatedBody)body[p]=Math.max(1,colors.indexOf(normalized.dominant)+1);else{const row=rows[y],extent=interpolate(v,[[0,.62],[.17,.9],[.45,1],[.76,.94],[1,.96]]),t=clamp((u-.5)/(.5*extent),-1,1);body[p]=sample(lerp(row.left,row.right,(t+1)/2),row.y,Math.max(5,Math.round(regions.body.w*w*.10)));}
  }
  const maps={head:clean(root.NyangFurDesign.fillFur(head,n),n),body:clean(fill(body,n),n)},counts=new Uint32Array(colors.length+1);for(const map of Object.values(maps))for(const v of map)counts[v]++;
  const retained=colors.map((c,i)=>({c,old:i+1})).filter(a=>counts[a.old]>0),remap=new Uint8Array(9);retained.forEach((a,i)=>remap[a.old]=i+1);for(const map of Object.values(maps))for(let i=0;i<map.length;i++)map[i]=remap[map[i]];
  return{version:2,shadowCorrected:true,extractionMode:prepared.extractionMode,size:n,colors:retained.map(a=>a.c),regions,estimatedBody,fit:{head:frame.landmarks?'landmarks':'silhouette',body:estimatedBody?'inferred':'silhouette'},...maps};
 }
 root.NyangRegistration=Object.freeze({suggest,transfer});
})(globalThis);
