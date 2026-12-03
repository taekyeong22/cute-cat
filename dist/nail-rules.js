(function(root){
 'use strict';
 const REGROW_MS=20*60*1000,MIN_CUT=.46,MAX_CUT=.91;
 const PAWS=Object.freeze([{id:'lf',name:'왼쪽 앞발',offset:0,count:5,thumb:1},{id:'rf',name:'오른쪽 앞발',offset:5,count:5,thumb:-1},{id:'lh',name:'왼쪽 뒷발',offset:10,count:4,thumb:0},{id:'rh',name:'오른쪽 뒷발',offset:14,count:4,thumb:0}]);
 const bounded=(v,a,b)=>Math.max(a,Math.min(b,v));
 function normalize(value,now=Date.now()){
  const list=Array.isArray(value?.claws)?value.claws:[];
  return{version:1,claws:Array.from({length:18},(_,id)=>{const old=list.find(c=>c?.id===id),at=Number.isFinite(old?.trimmedAt)?bounded(old.trimmedAt,0,now):0,cut=Number.isFinite(old?.cutLength)?bounded(old.cutLength,MIN_CUT,MAX_CUT):1;return{id,trimmedAt:cut===1?0:at,cutLength:at>0?cut:1};}),totalClipped:Number.isFinite(value?.totalClipped)?Math.max(0,Math.floor(value.totalClipped)):0};
 }
 const remaining=(claw,now=Date.now())=>claw?.trimmedAt?Math.max(0,claw.trimmedAt+REGROW_MS-now):0;
 const ready=(claw,now=Date.now())=>remaining(claw,now)===0;
 const length=(claw,now=Date.now())=>ready(claw,now)?1:claw.cutLength+(1-claw.cutLength)*bounded((now-claw.trimmedAt)/REGROW_MS,0,1);
 function clip(data,id,cut,now=Date.now()){
  const claw=data?.claws?.find(c=>c.id===id);if(!claw||!ready(claw,now)||!Number.isFinite(cut)||cut<MIN_CUT||cut>MAX_CUT)return false;
  claw.cutLength=cut;claw.trimmedAt=now;data.totalClipped++;return true;
 }
 // Use the actual projected curved nail, not an invisible rectangular hit box.
 function aim(geometry,data,now=Date.now()){
  if(!geometry?.jaw||!Array.isArray(geometry.nails))return null;let best=null;
  for(const nail of geometry.nails){const claw=data?.claws?.find(c=>c.id===nail.id);if(!claw)continue;const pts=nail.samples||[];
   for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b.x-a.x,dy=b.y-a.y,n=dx*dx+dy*dy;if(n<1e-8)continue;const u=bounded(((geometry.jaw.x-a.x)*dx+(geometry.jaw.y-a.y)*dy)/n,0,1),x=a.x+dx*u,y=a.y+dy*u,d=Math.hypot(geometry.jaw.x-x,geometry.jaw.y-y),cut=a.t+(b.t-a.t)*u;
    if(d>Math.max(4,geometry.radius*.62)||best&&d>=best.distance)continue;
    best={id:nail.id,cut,distance:d,ready:ready(claw,now),valid:ready(claw,now)&&cut>=MIN_CUT&&cut<=MAX_CUT};
   }
  }return best;
 }
 root.NyangNails=Object.freeze({PAWS,REGROW_MS,MIN_CUT,MAX_CUT,normalize,ready,length,remaining,clip,aim});
})(globalThis);
