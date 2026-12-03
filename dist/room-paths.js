// Floor routes use the cat's clearance, not the camera or animation pose.
const length=(a,b)=>Math.hypot(b[0]-a[0],b[2]-a[2]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Pick an actual contact position; a projected route endpoint may be far from
// the object and must never count as reaching it.
export function roomInteractionPoint(navigation,from,target,{distance=1,yaw=0,...options}={}){
 for(const turn of [0,-Math.PI/4,Math.PI/4,-Math.PI/2,Math.PI/2,-Math.PI*.75,Math.PI*.75,Math.PI]){const a=yaw+turn,point=[target[0]-Math.sin(a)*distance,0,target[2]-Math.cos(a)*distance],path=navigation?.route(from,point,options);if(path&&(!path.reachable||length(path.goal,point)>.06))continue;return point;}return null;
}
export function pointInRoomObstacle(p,r){return p[0]>r.minX&&p[0]<r.maxX&&p[2]>r.minZ&&p[2]<r.maxZ;}
export function roomSegmentBlocked(a,b,r){
 let lo=0,hi=1;
 for(const [axis,min,max]of [[0,r.minX,r.maxX],[2,r.minZ,r.maxZ]]){
  const d=b[axis]-a[axis];if(Math.abs(d)<1e-9){if(a[axis]<=min||a[axis]>=max)return false;continue;}
  let u=(min-a[axis])/d,v=(max-a[axis])/d;if(u>v)[u,v]=[v,u];lo=Math.max(lo,u);hi=Math.min(hi,v);if(hi-lo<1e-8)return false;
 }return hi>0&&lo<1;
}
export function createRoomPathfinder({getObstacles,getBounds}){
 const cache=new Map();
 function geometry(radius,ignore,extra,wallRadius=radius){const limits=getBounds(),bounds={minX:limits.minX+wallRadius,maxX:limits.maxX-wallRadius,minZ:limits.minZ+wallRadius,maxZ:limits.maxZ-wallRadius},rects=[...getObstacles(),...extra].filter(r=>!ignore.includes(r.key)).map(r=>({...r,minX:r.minX-radius,maxX:r.maxX+radius,minZ:r.minZ-radius,maxZ:r.maxZ+radius}));return{bounds,rects};}
 function free(p,g){return p[0]>=g.bounds.minX&&p[0]<=g.bounds.maxX&&p[2]>=g.bounds.minZ&&p[2]<=g.bounds.maxZ&&!g.rects.some(r=>pointInRoomObstacle(p,r));}
 function project(p,g){
  const start=[clamp(p[0],g.bounds.minX,g.bounds.maxX),0,clamp(p[2],g.bounds.minZ,g.bounds.maxZ)];if(free(start,g))return start;
  const candidates=[];for(const r of g.rects){for(const x of [r.minX-.015,r.maxX+.015])candidates.push([x,0,start[2]]);for(const z of [r.minZ-.015,r.maxZ+.015])candidates.push([start[0],0,z]);for(const x of [r.minX-.015,r.maxX+.015])for(const z of [r.minZ-.015,r.maxZ+.015])candidates.push([x,0,z]);}
  candidates.sort((a,b)=>length(a,start)-length(b,start));const next=candidates.find(p=>free(p,g));if(next)return next;
  for(let z=g.bounds.minZ;z<=g.bounds.maxZ;z+=.2)for(let x=g.bounds.minX;x<=g.bounds.maxX;x+=.2){const q=[x,0,z];if(free(q,g))return q;}return start;
 }
 function route(from,to,{radius=.45,ignore=[],extra=[],wallRadius=radius}={}){
  const g=geometry(radius,ignore,extra,wallRadius),key=JSON.stringify([from[0],from[2],to[0],to[2],g]);if(cache.has(key))return cache.get(key);
  const start=project(from,g),goal=project(to,g),nodes=[start,goal],clear=(a,b)=>!g.rects.some(r=>roomSegmentBlocked(a,b,r));
  if(!clear(start,goal))for(const r of g.rects)for(const x of [r.minX-.015,r.maxX+.015])for(const z of [r.minZ-.015,r.maxZ+.015]){const p=[x,0,z];if(free(p,g))nodes.push(p);}
  const costs=nodes.map(()=>Infinity),previous=nodes.map(()=>-1),visited=new Set();costs[0]=0;
  while(visited.size<nodes.length){let u=-1;for(let i=0;i<nodes.length;i++)if(!visited.has(i)&&(u<0||costs[i]<costs[u]))u=i;if(u<0||!Number.isFinite(costs[u])||u===1)break;visited.add(u);for(let v=0;v<nodes.length;v++)if(!visited.has(v)&&clear(nodes[u],nodes[v])){const cost=costs[u]+length(nodes[u],nodes[v]);if(cost<costs[v]){costs[v]=cost;previous[v]=u;}}}
  const points=[];if(Number.isFinite(costs[1])){let i=1;while(i>=0){points.unshift(nodes[i]);i=previous[i];}}else points.push(start);
  const distances=[0];for(let i=1;i<points.length;i++)distances.push(distances[i-1]+length(points[i-1],points[i]));const result={points,distances,length:distances.at(-1),goal:points.at(-1),reachable:Number.isFinite(costs[1])};if(cache.size>160)cache.clear();cache.set(key,result);return result;
 }
 function atDistance(path,distance){const d=clamp(distance,0,path.length);let i=1;while(i<path.points.length-1&&path.distances[i]<d)i++;const a=path.points[Math.max(0,i-1)],b=path.points[i]||a,span=length(a,b),p=span?(d-(path.distances[i-1]||0))/span:0;return{position:[a[0]+(b[0]-a[0])*p,0,a[2]+(b[2]-a[2])*p],yaw:Math.atan2(b[0]-a[0],b[2]-a[2]),remaining:path.length-d,moving:span>.001&&d<path.length-.001};}
 // Keep a chosen corner and projected destination until genuinely blocked.
 // Replanning from animated positions each frame creates wall/obstacle chatter.
 function follow(from,to,distance,options={},state={}){
  const radius=options.radius??.45,g=geometry(radius,options.ignore||[],options.extra||[],options.wallRadius??radius),solid=geometry(radius,options.ignore||[],[],options.wallRadius??radius),staticKey=JSON.stringify([getBounds(),getObstacles().filter(r=>!(options.ignore||[]).includes(r.key)).map(r=>[r.key,...['minX','maxX','minZ','maxZ'].map(k=>Math.round(r[k]*10)/10)]),radius,options.wallRadius,options.ignore]);
  const requestChanged=!state.request||length(state.request,to)>(options.targetTolerance??.12),changed=requestChanged||state.staticKey!==staticKey;
  if(changed){const resting=!requestChanged&&state.arrived&&free(from,solid),displaced=!requestChanged&&(state.arrived||state.evading);state.request=to.slice();state.staticKey=staticKey;if(requestChanged){state.points=null;state.evading=false;}if(!resting){state.goal=displaced?(state.goal&&free(state.goal,g)?state.goal:project(from,g)):project(to,g);if(displaced){state.points=null;state.evading=true;}}state.arrived=!!resting;}
  if(state.arrived&&!free(from,solid)){state.goal=project(from,solid);state.points=null;state.arrived=false;state.evading=true;}
  const ideal=project(to,solid);if(!changed&&!state.evading&&length(state.goal,ideal)>.04&&free(ideal,g)&&(!state.arrived||free(to,solid))){state.goal=ideal;state.points=null;state.arrived=false;}
  const clear=(a,b)=>!g.rects.some(r=>roomSegmentBlocked(a,b,r));
  const close=options.arrivalRadius??.035,budget=Math.max(0,distance);
  if(state.arrived&&state.reachable!==false&&free(from,solid)&&length(from,state.goal)<.12)return{position:from.slice(),yaw:state.yaw||0,remaining:0,moving:false,reachable:true,goal:state.goal.slice(),arrived:true};
  if(!state.points?.length||!free(state.points[0],g)||free(from,g)&&!clear(from,state.points[0])){
   const via=state.points?.find(p=>free(p,g)&&length(from,p)>.05),path=via?route(from,via,options):null;
   // Keep the old corner only while it is not a detour; a corner left behind
   // (e.g. planned before jumping off furniture) would make the cat U-turn.
   let next=route(from,state.goal,options);if(path?.reachable&&length(via,state.goal)>.1){const tail=route(via,state.goal,options);if(tail.reachable&&(!next.reachable||path.length+tail.length<=next.length+.3))next={...tail,length:path.length+tail.length,points:[...path.points,...tail.points.slice(1)]};}
   state.points=next.points.map(p=>p.slice());state.reachable=next.reachable;if(next.goal&&length(next.goal,state.goal)>.04)state.goal=next.goal.slice();
   if(length(from,state.points[0])<.02)state.points.shift();
  }
  // A target inside furniture/wall is projected to the nearest free spot; when that
  // spot is farther from the target than where the cat already stands (e.g. a swaying
  // toy dipping into the wall), stay instead of lurching away and back every few frames.
  if(!state.evading&&!free(to,g)&&free(from,g)&&length(state.goal,to)>length(from,to)+.05){state.goal=from.slice();state.points=[];state.reachable=true;}
  while(state.points.length>1&&length(from,state.points[0])<.025)state.points.shift();
  const next=state.points[0]||state.goal,gap=length(from,next);
  if(state.reachable!==false&&length(from,state.goal)<=close){state.arrived=true;state.evading=false;state.points=[];return{position:state.goal.slice(),yaw:state.yaw||0,remaining:0,moving:false,reachable:true,goal:state.goal.slice(),arrived:true};}
  if(!state.reachable&&gap<.025)return{position:from.slice(),yaw:state.yaw||0,remaining:0,moving:false,reachable:false,goal:from.slice(),arrived:false};
  const amount=gap?Math.min(1,budget/gap):0;state.yaw=Math.atan2(next[0]-from[0],next[2]-from[2]);
  return{position:[from[0]+(next[0]-from[0])*amount,0,from[2]+(next[2]-from[2])*amount],yaw:state.yaw,remaining:Math.max(gap,length(from,state.goal)),moving:budget>0&&gap>.001,reachable:state.reachable,goal:state.goal.slice(),arrived:false};
 }
 return{route,follow,sample(from,to,p,options){const path=route(from,to,options);return atDistance(path,path.length*clamp(p,0,1));},step(from,to,distance,options){
  const path=route(from,to,options),start=path.points[0],gap=length(from,start),budget=Math.max(0,distance);
  // A saved or newly obstructed position must walk out, rather than jumping to
  // the projected route start. Limit corner travel to one clear leg per frame.
  if(gap>.001){const p=Math.min(1,budget/gap);return{position:[from[0]+(start[0]-from[0])*p,0,from[2]+(start[2]-from[2])*p],yaw:Math.atan2(start[0]-from[0],start[2]-from[2]),remaining:gap+path.length,reachable:path.reachable,moving:budget>0};}
  const next=atDistance(path,Math.min(budget,path.points[1]?length(start,path.points[1]):0));return{...next,reachable:path.reachable};
 },clear(){cache.clear();}};
}
