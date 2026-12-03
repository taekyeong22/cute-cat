// Preserve continuous movement when an animation or a replanned route changes its target.
export function continuousCatStep(from,to,dt,{speed=2.1,rise=2.8,fall=3.2}={}){
 const step=Math.max(0,Math.min(.06,dt)),dx=to[0]-from[0],dz=to[2]-from[2],distance=Math.hypot(dx,dz),p=distance?Math.min(1,speed*step/distance):1,dy=to[1]-from[1],limit=(dy>0?rise:fall)*step;
 return[from[0]+dx*p,from[1]+Math.max(-limit,Math.min(limit,dy)),from[2]+dz*p];
}
export function continuousCatYaw(from,to,dt){const delta=Math.atan2(Math.sin(to-from),Math.cos(to-from)),limit=4*Math.max(0,Math.min(.06,dt));return from+Math.max(-limit,Math.min(limit,delta));}

const planarDistance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const ease=p=>{const v=Math.max(0,Math.min(1,p));return v*v*(3-2*v);};
export function createCatDescent(from,target,{navigation,sourceKey,radius=.5,wallRadius=radius,extra=[],narrow=false}={}){
 if(!navigation||!sourceKey)return null;const options={radius,wallRadius,extra},path=navigation.route(from,target,{...options,ignore:[sourceKey]});
 if(!path.reachable){if(extra.some(r=>r.fixed===false)){const plan=createCatDescent(from,target,{navigation,sourceKey,radius,wallRadius,extra:extra.filter(r=>r.fixed!==false),narrow});if(plan)return plan;}return narrow?null:createCatDescent(from,target,{navigation,sourceKey,radius:radius*.62,wallRadius:radius,extra,narrow:true});}
 for(let i=1;i<path.points.length;i++){const a=path.points[i-1],b=path.points[i],distance=planarDistance(a,b);for(let d=.06;d<distance+.06;d+=.06){const p=Math.min(1,d/distance),point=[a[0]+(b[0]-a[0])*p,0,a[2]+(b[2]-a[2])*p],check=navigation.route(point,point,options);if(check.reachable&&planarDistance(point,check.goal)<.012){return{phase:'jump',elapsed:0,launch:from.slice(),target:point,arc:.24,duration:Math.max(.75,planarDistance(from,point)*1.85/1.9,from[1]*Math.PI/5),options};}}}return null;
}
export function createCatAscent(from,target,{navigation,bounds,radius=.5,extra=[],wallRadius=radius,narrow=false}={}){
 const b=bounds||{minX:target[0]-.6,maxX:target[0]+.6,minZ:target[2]-.6,maxZ:target[2]+.6},options={radius,wallRadius,extra};
 const candidates=[[target[0],0,b.maxZ+radius+.10],[b.maxX+radius+.10,0,target[2]],[b.minX-radius-.10,0,target[2]],[target[0],0,b.minZ-radius-.10]];
 const routes=candidates.map(candidate=>{const path=navigation?.route(from,candidate,options);return{launch:path?.goal||candidate,path};}).filter(({launch,path})=>(!path||path.reachable)&&![launch[0],launch[2]].some(v=>!Number.isFinite(v))&&!(launch[0]>b.minX&&launch[0]<b.maxX&&launch[2]>b.minZ&&launch[2]<b.maxZ));
 const cost=r=>(r.path?.length??planarDistance(from,r.launch))+planarDistance(r.launch,target)*2;routes.sort((a,b)=>cost(a)-cost(b));
 if(!routes.length){if(extra.some(r=>r.fixed===false)){const plan=createCatAscent(from,target,{navigation,bounds:b,radius,wallRadius,extra:extra.filter(r=>r.fixed!==false),narrow});if(plan)plan.yielding=true;if(plan)return plan;}if(!narrow){const plan=createCatAscent(from,target,{navigation,bounds:b,radius:radius*.62,wallRadius:radius,extra,narrow:true});if(plan)plan.narrow=true;return plan;}return null;}const launch=routes[0].launch,arc=.22+Math.max(0,target[1])*.10,duration=Math.max(.65,(Math.PI/2*Math.abs(target[1])+Math.PI*arc)/2.5,planarDistance(launch,target)*1.85/1.9);
 return{phase:'approach',elapsed:0,launch:launch.slice(),target:target.slice(),arc,duration,options};
}
export function advanceCatAscent(m,actual,dt,navigation){
 const delta=Math.max(0,Math.min(.06,dt));
 if(m.phase==='approach'){
  const route=navigation?.route(actual,m.launch,m.options),goal=route?.goal||m.launch;
  if(route&&!route.reachable)return{position:actual.slice(),phase:'blocked',progress:0};
  if(planarDistance(actual,goal)<.065&&actual[1]<.15){m.launch=goal.slice();m.phase='crouch';m.elapsed=0;}
  else{return{position:navigation?.step(actual,m.launch,1.85*delta,m.options).position||continuousCatStep(actual,m.launch,delta,{speed:1.85}),phase:'approach',progress:0};}
 }
 m.elapsed+=delta;
 if(m.phase==='crouch'){if(m.elapsed<.28)return{position:m.launch.slice(),phase:'crouch',progress:m.elapsed/.28};m.phase='jump';m.elapsed=0;}
 if(m.phase==='jump'){
  const p=Math.min(1,m.elapsed/m.duration),u=ease((p-.18)/.82),position=m.launch.map((v,i)=>v+(m.target[i]-v)*u);position[1]=m.launch[1]*Math.cos(p*Math.PI/2)+m.target[1]*Math.sin(p*Math.PI/2)+Math.sin(p*Math.PI)*m.arc;
  if(p<1||planarDistance(actual,m.target)>.06||Math.abs(actual[1]-m.target[1])>.06)return{position,phase:'jump',progress:p};
  m.phase='land';m.elapsed=0;
 }
 if(m.phase==='land'){if(m.elapsed<.28)return{position:m.target.slice(),phase:'land',progress:m.elapsed/.28};m.phase='done';}
 return{position:m.target.slice(),phase:'done',progress:1};
}
export function advanceLitterRefusal(m,actual,dt,{navigation,point,radius=.5,id='first',extra=[],wallRadius=radius}={}){
 if(!m.from||m.exitVersion!==2){m.from=actual.slice();m.elapsed=0;m.exitVersion=2;const candidates=[[point[0],0,point[2]+1.85],[point[0]-1.75,0,point[2]],[point[0]+1.75,0,point[2]],[point[0],0,point[2]-1.75]],options={radius,wallRadius,extra,ignore:['toilet:'+id]},routes=candidates.map((goal,i)=>{const path=navigation?.route(actual,goal,options);return{goal:path?.goal||goal,path,cost:(path?.length||planarDistance(actual,goal))+i*.20,valid:!path||path.reachable&&planarDistance(path.goal,goal)<.10};}).filter(r=>r.valid);routes.sort((a,b)=>a.cost-b.cost);m.exit=routes[0]?.goal||navigation?.route(actual,candidates[1],{...options,extra:[]}).goal||candidates[1];}

 m.elapsed=(m.elapsed||0)+Math.max(0,Math.min(.06,dt));const p=Math.max(0,Math.min(1,(m.elapsed-.22)/.90)),u=ease(p),position=m.from.map((v,i)=>v+(m.exit[i]-v)*u);position[1]+=Math.sin(p*Math.PI)*.50;
 m.done=p===1&&planarDistance(actual,m.exit)<.07&&Math.abs(actual[1])<.07;
 return{position,pose:p===0?'toilet-sniff':'run',yaw:Math.atan2(m.exit[0]-m.from[0],m.exit[2]-m.from[2]),fast:true};
}
