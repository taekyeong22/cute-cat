// Hiding uses the current room objects, including moved props, rather than fixed furniture names.
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const add=(p,n,d)=>[p[0]+n[0]*d,0,p[2]+n[2]*d];
const usable=(from,to,radius,navigation,bounds,pathOptions={})=>{
 if(bounds&&(to[0]<bounds.minX+radius||to[0]>bounds.maxX-radius||to[2]<bounds.minZ+radius||to[2]>bounds.maxZ-radius))return false;
 const path=navigation?.route(from,to,{radius,...pathOptions});return !path||path.reachable&&distance(path.goal,to)<.06;
};
export function roomHidingSpots(objects,{from=[0,0,0],viewer=[0,0,10],radius=.45,navigation,bounds,pathOptions={}}={}){
 const spots=[];
 for(const o of objects){
  if(![o.minX,o.maxX,o.minZ,o.maxZ].every(Number.isFinite)||o.maxX<=o.minX||o.maxZ<=o.minZ)continue;
  const center=[(o.minX+o.maxX)/2,0,(o.minZ+o.maxZ)/2],dx=center[0]-viewer[0],dz=center[2]-viewer[2];
  const normals=Math.abs(dx)>Math.abs(dz)?[[Math.sign(dx)||-1,0,0],[0,0,Math.sign(dz)||-1]]:[[0,0,Math.sign(dz)||-1],[Math.sign(dx)||-1,0,0]];
  for(const normal of normals){
   const tangent=[normal[2],0,-normal[0]],depth=normal[0]?(o.maxX-o.minX)/2:(o.maxZ-o.minZ)/2,width=normal[0]?(o.maxZ-o.minZ)/2:(o.maxX-o.minX)/2;
   for(const side of [-1,1]){
    const position=add(add(center,normal,depth+radius+.12),tangent,side*width*.72);
    if(usable(from,position,radius,navigation,bounds,pathOptions))spots.push({key:o.key,label:o.label||'물건',position,normal,tangent,yaw:Math.atan2(-normal[0],-normal[2])});
   }
  }
 }
 return spots;
}
export function chooseRoomHidingSpot(spots,previousKey=null,random=Math.random){
 if(!spots.length)return null;const keys=[...new Set(spots.map(s=>s.key))],alternatives=keys.filter(k=>k!==previousKey),pool=alternatives.length?alternatives:keys;
 const key=pool[Math.min(pool.length-1,Math.floor(Math.max(0,random())*pool.length))],choices=spots.filter(s=>s.key===key);
 return choices[Math.min(choices.length-1,Math.floor(Math.max(0,random())*choices.length))];
}
export function prepareRoomAmbush(spots,{from,otherFrom,radius=.45,otherRadius=.45,navigation,bounds,random=Math.random,previousKey=null}={}){
 const remaining=[...spots];
 while(remaining.length){
  const spot=chooseRoomHidingSpot(remaining,previousKey,random);remaining.splice(remaining.indexOf(spot),1);
  const trigger=add(spot.position,spot.normal,radius+otherRadius+.65),pop=add(spot.position,spot.normal,.38),retreat=add(trigger,spot.normal,.52);
  for(const direction of [-1,1]){
   const passStart=add(trigger,spot.tangent,-direction*1.35),passEnd=add(trigger,spot.tangent,direction*1.35);
   if(!usable(from,pop,radius,navigation,bounds)||!usable(otherFrom,passStart,otherRadius,navigation,bounds)||!usable(passStart,passEnd,otherRadius,navigation,bounds)||!usable(trigger,retreat,otherRadius,navigation,bounds))continue;
   const pass=navigation?.route(passStart,passEnd,{radius:otherRadius});if(pass&&pass.length>2.85)continue;
   const hiderPath=navigation?.route(from,spot.position,{radius}),otherPath=navigation?.route(otherFrom,passStart,{radius:otherRadius});
   const approachDuration=Math.max(2,(Math.max(hiderPath?.length??distance(from,spot.position),otherPath?.length??distance(otherFrom,passStart)))/1.7+.7),passDuration=3.4;
   return{hideSpot:spot,hidePosition:spot.position.slice(),popPosition:pop,passStart,passEnd,triggerPosition:trigger,retreatPosition:retreat,approachDuration,passDuration,duration:approachDuration+1+passDuration+3.2};
  }
 }
 return null;
}
