'use strict';
const MAX_LEVEL=50,XP_PER_LEVEL=50,XP_CURVE_VERSION=3;
function xpRequired(level){const n=Math.max(0,Math.min(49,Math.floor(level)-1));return 70+n*2;}
function xpThreshold(level){let xp=0;for(let i=1;i<Math.min(MAX_LEVEL,level);i++)xp+=xpRequired(i);return xp;}
const MAX_XP=xpThreshold(MAX_LEVEL)+xpRequired(MAX_LEVEL);
function growthProgress(cat=state){const total=Math.min(MAX_XP,Math.max(0,Number.isFinite(cat.xp)?cat.xp:0));let level=1;while(level<MAX_LEVEL&&total>=xpThreshold(level+1))level++;const required=xpRequired(level),current=Math.min(required,total-xpThreshold(level));return {level,current,required,total,complete:total>=MAX_XP};}
function migrateGrowth(cat){
 const old=Math.max(0,Number.isFinite(cat.xp)?cat.xp:0);if(cat.xpCurve!==XP_CURVE_VERSION){let level=1,current=old,required=50;
  if(cat.xpCurve===2){const oldNeed=l=>{const n=l-1;return 80+n*12+Math.round(n*n*.35);};while(level<50&&current>=oldNeed(level)){current-=oldNeed(level);level++;}required=oldNeed(level);}
  else{level=Math.min(50,Math.floor(old/50)+1);current=level===50?0:old%50;}
  const fraction=Math.max(0,Math.min(1,current/required));cat.xp=xpThreshold(level)+Math.floor(xpRequired(level)*fraction);
 }cat.xp=Math.min(MAX_XP,Math.max(0,cat.xp));cat.xpCurve=XP_CURVE_VERSION;
}
function initGrowthState(){migrateGrowth(state);}
const GROWTH_SHAPES=[
 {level:1,scale:.56,headScale:1.15,bodyX:.62,bodyY:.55,headDrop:20,ear:.55,eyes:1.65,cheeks:1.25,tail:.55},
 {level:10,scale:.68,headScale:1.1,bodyX:.72,bodyY:.72,headDrop:18,ear:.76,eyes:1.4,cheeks:1.12,tail:.72},
 {level:25,scale:.84,headScale:.94,bodyX:.77,bodyY:1.04,headDrop:0,ear:1.12,eyes:1.12,cheeks:.78,tail:1.06},
 {level:40,scale:.95,headScale:.98,bodyX:.9,bodyY:1.02,headDrop:0,ear:1.02,eyes:1.03,cheeks:.94,tail:1.02},
 {level:50,scale:1,headScale:1,bodyX:1,bodyY:1,headDrop:0,ear:1,eyes:1,cheeks:1,tail:1}
];
function growthGeometry(level){
 level=Math.max(1,Math.min(MAX_LEVEL,level));
 const upper=GROWTH_SHAPES.findIndex(p=>p.level>=level),b=GROWTH_SHAPES[upper],a=GROWTH_SHAPES[Math.max(0,upper-1)];
 const blend=b.level===a.level?0:(level-a.level)/(b.level-a.level),g={};
 for(const key of Object.keys(a))g[key]=a[key]+(b[key]-a[key])*blend;
 g.scale*=.84+(.95-.84)/3;g.bodyY*=.76;g.bodyX*=1.08;
 const {scale,headScale,bodyX,bodyY,headDrop}=g;
 return {...g,t:(level-1)/(MAX_LEVEL-1),
 root:`translate(140 244) scale(${scale.toFixed(5)}) translate(-140 -244)`,
 torso:`translate(140 244) scale(${bodyX.toFixed(5)} ${bodyY.toFixed(5)}) translate(-140 -244)`,
 head:`translate(0 ${headDrop.toFixed(4)}) translate(140 150) scale(${headScale.toFixed(5)}) translate(-140 -150)`,
 neck:`translate(0 ${(headDrop*.6).toFixed(4)}) translate(140 244) scale(${bodyX.toFixed(5)} ${bodyY.toFixed(5)}) translate(-140 -244)`};
}
function growthStage(level){return level>=50?'어른 고양이':level>=40?'청년 고양이':level>=25?'청소년 고양이':level>=10?'어린 고양이':'아기 고양이';}
function renderGrowthFeatures(g){
 // Shape changes live inside the existing head/body groups, so care and accessories follow them.
 const earTop=94-57*g.ear,earInner=94-45*g.ear;
 $('#catOuterEars').setAttribute('d',`M63 112 57 ${earTop}q2-11 12-5l53 ${73-earTop}m49-2 46 ${earTop-66}q10-6 10 6l-1 ${111-earTop}`);
 $('#catInnerEars').setAttribute('d',`M69 ${earInner} 73 94 105 76m82-1 28 ${earInner-75}-1 ${95-earInner}`);
 const teen=Math.max(0,1-Math.abs(g.level-25)/20),baby=Math.max(0,1-(g.level-1)/24);
 const side=55+teen*5,bottom=188+baby*6-teen*8;
 $('#catFaceShape').setAttribute('d',`M${side} 120q-1-65 ${140-side}-65t${140-side} 65q${5-teen*2} ${bottom-120} ${-(140-side)} ${bottom-120}T${side} 120`);
 for(const [eye,shine,x]of [['#catEyeLeft','#catEyeShineLeft',106],['#catEyeRight','#catEyeShineRight',175]]){
  $(eye).setAttribute('rx',6*g.eyes);$(eye).setAttribute('ry',9*Math.sqrt(g.eyes));
  $(shine).setAttribute('cx',x+2);$(shine).setAttribute('cy',119);$(shine).setAttribute('r',2*Math.sqrt(g.eyes));
 }
 for(const id of ['#catCheekLeft','#catCheekRight']){$(id).setAttribute('rx',13*g.cheeks);$(id).setAttribute('ry',7*g.cheeks);$(id).setAttribute('opacity',.5+baby*.3);}
 $('#catMuzzle').setAttribute('rx',40+baby*4-teen*7);$('#catMuzzle').setAttribute('ry',31+baby*3-teen*5);
 $('#catTailShape').setAttribute('transform',`translate(${56*(g.bodyX-1)} ${30*(1-g.bodyY)}) translate(196 214) scale(${g.tail}) translate(-196 -214)`);
 $('#catSvg').setAttribute('data-growth-stage',g.level<10?'baby':g.level<25?'child':g.level<40?'teen':g.level<50?'young':'adult');
}
function renderGrowth(){
 const info=growthProgress(),level=info.level,g=growthGeometry(level),stage=growthStage(level),xp=info.current;
 $('#catGrowth').setAttribute('transform',g.root);$('#catTorso').setAttribute('transform',g.torso);$('#catHead').setAttribute('transform',g.head);renderGrowthFeatures(g);
 $('#catSvg').setAttribute('aria-label',`${state.name}, 레벨 ${level} ${stage}`);
 $('#xpLabel').textContent=info.complete?'성장 완료':`${Math.floor(xp)} / ${info.required}`;$('#xpFill').style.width=`${xp/info.required*100}%`;
 $('#xpTrack').setAttribute('aria-valuemax',info.required);$('#xpTrack').setAttribute('aria-valuenow',Math.floor(xp));$('#xpTrack').setAttribute('aria-valuetext',info.complete?'레벨 50 성장 완료, 둘째 입양 가능':`레벨 ${level}, 경험치 ${Math.floor(xp)} / ${info.required}`);
 if(careMode==='brush')careKnots.forEach(renderKnot);$('.breed').textContent=`치즈냥 · ${stage}`;
}
