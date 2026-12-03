// Interpolate anatomy as well as scale; the five ages have distinct silhouettes.
const STAGES=[
 {level:1,scale:.54,torsoX:.84,torsoY:.68,torsoZ:.86,headX:.97,headY:.88,headZ:.94,ear:.54,eye:1.14,tail:.43},
 {level:10,scale:.63,torsoX:.86,torsoY:.84,torsoZ:.88,headX:.90,headY:.86,headZ:.88,ear:.82,eye:1.08,tail:.68},
 {level:25,scale:.76,torsoX:.82,torsoY:1.06,torsoZ:.90,headX:.77,headY:.85,headZ:.78,ear:1.15,eye:.98,tail:.95},
 {level:40,scale:.86,torsoX:.92,torsoY:1.00,torsoZ:.96,headX:.83,headY:.83,headZ:.84,ear:1.00,eye:.95,tail:1.00},
 {level:50,scale:.94,torsoX:1.03,torsoY:.93,torsoZ:1.03,headX:.87,headY:.83,headZ:.85,ear:.90,eye:.93,tail:1.05}
];
export function catGrowthProfile(level){
 const n=Math.max(1,Math.min(50,Number(level)||1)),i=STAGES.findIndex(s=>s.level>=n),b=STAGES[i],a=STAGES[Math.max(0,i-1)],t=b.level===a.level?0:(n-a.level)/(b.level-a.level),out={};
 for(const key of Object.keys(a))out[key]=a[key]+(b[key]-a[key])*t;
 // Preserve each age's anatomy while setting the former level-30 scale as the adult ceiling.
 out.scale*=(.76+(.86-.76)/3)/.94;
 out.torsoY*=.76;
 out.torsoX*=1.08;out.torsoZ*=1.06;
 return out;
}
