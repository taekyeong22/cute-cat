(function(root){
 'use strict';
 const ZONES=Object.freeze([
  {name:'왼쪽 볼',area:'head',x:-.48,y:-.08},{name:'오른쪽 볼',area:'head',x:.48,y:-.08},{name:'이마',area:'head',x:0,y:.37},
  {name:'왼쪽 가슴',area:'torso',x:-.18,y:.75},{name:'오른쪽 가슴',area:'torso',x:.18,y:.75},{name:'배',area:'torso',x:0,y:.46},{name:'왼쪽 앞발',area:'torso',x:-.22,y:.15},{name:'오른쪽 앞발',area:'torso',x:.22,y:.15}
 ]),TOOLS=Object.freeze(['비누','물','드라이기']),clamp=n=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
 function fresh(random=Math.random){const escapeStage=Math.min(2,Math.max(0,Math.floor(random()*3)));return{version:1,active:true,mode:'flee',stage:0,tool:0,undressed:false,escapeStage,escapeAt:escapeStage===2?.72+random()*.12:.35+random()*.25,escapeUsed:false,serial:1,rewarded:false,zones:ZONES.map(()=>({soap:0,water:0,dry:0}))};}
 function normalize(input,reload=false){
  if(!input||!Array.isArray(input.zones)||input.zones.length!==ZONES.length)return null;
  const b={...input,version:1,active:input.active===true,stage:Math.max(0,Math.min(3,Math.floor(Number(input.stage)||0))),tool:[-1,0,1,2].includes(input.tool)?input.tool:0,undressed:input.undressed===true,escapeStage:[0,1,2].includes(input.escapeStage)?input.escapeStage:1,escapeAt:Math.max(.30,Math.min(.88,Number(input.escapeAt)||.5)),escapeUsed:input.escapeUsed===true,serial:Math.max(1,Math.floor(Number(input.serial)||1)),rewarded:input.rewarded===true,zones:input.zones.map(z=>{const soap=clamp(z?.soap),water=Math.min(soap,clamp(z?.water)),dry=Math.min(water,clamp(z?.dry));return{soap,water,dry};})};
  b.mode=b.active?(reload?'hidden':['flee','hidden','care'].includes(input.mode)?input.mode:'hidden'):'done';return b;
 }
 const key=stage=>['soap','water','dry'][stage],progress=(b,stage=b?.stage)=>stage>=3?1:b?.zones?.reduce((s,z)=>s+z[key(stage)],0)/ZONES.length||0;
 function advance(b){if(b.stage<3&&b.zones.every(z=>z[key(b.stage)]>=1)){b.stage++;b.tool=-1;if(b.stage===3){b.active=false;b.mode='done';}return true;}return false;}
 function stroke(b,tool,amounts){
  if(!b?.active||b.mode!=='care'||b.stage!==tool||b.tool!==tool||tool<0||tool>2)return{changed:false};let changed=false;
  b.zones.forEach((z,i)=>{const before=z[key(tool)],amount=Math.max(0,Math.min(.65,Number(amounts[i])||0));z[key(tool)]=clamp(before+amount);if(z[key(tool)]>1-1e-7)z[key(tool)]=1;changed ||=z[key(tool)]!==before;});
  if(!changed)return{changed:false};
  if(!b.escapeUsed&&b.escapeStage===b.stage&&progress(b)>=b.escapeAt){b.escapeUsed=true;b.mode='flee';b.serial++;return{changed:true,escaped:true};}
  return{changed:true,advanced:advance(b),finished:b.stage===3};
 }
 function catchCat(b){if(!b?.active||!['flee','hidden'].includes(b.mode))return false;b.mode='care';b.undressed=true;advance(b);return true;}
 function pause(b){if(!b?.active)return false;b.mode='flee';b.serial++;return true;}
 const foam=(b,i)=>clamp(b.zones[i].soap-b.zones[i].water),wet=(b,i)=>clamp(b.zones[i].water-b.zones[i].dry);
 root.NyangBath=Object.freeze({ZONES,TOOLS,fresh,normalize,progress,advance,stroke,catchCat,pause,foam,wet});
})(globalThis);
