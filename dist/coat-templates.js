/* Character coat templates: photo colors, hand-designed pattern silhouettes. */
(function(root){
 'use strict';
 const HEX=/^#[0-9a-f]{6}$/i;
 const types=Object.freeze([
  {id:'calico',name:'삼색',pattern:'calico',description:'세 가지 큰 얼룩',roles:[['base','바탕 털'],['mark','첫 번째 얼룩'],['accent','두 번째 얼룩']]},
  {id:'cheese',name:'치즈',pattern:'tabby',description:'부드럽고 넓은 줄무늬',roles:[['base','기본 털'],['mark','줄무늬'],['light','밝은 배색']]},
  {id:'mackerel',name:'고등어',pattern:'tabby',description:'이마·몸통의 또렷한 줄무늬',roles:[['base','기본 털'],['mark','줄무늬'],['light','밝은 배색']]},
  {id:'tuxedo',name:'턱시도',pattern:'tuxedo',description:'밝은 가슴과 발끝',roles:[['base','기본 털'],['light','가슴·발 배색']]},
  {id:'bicolor',name:'젖소·얼룩',pattern:'bicolor',description:'바탕 위 큼직한 얼룩',roles:[['base','바탕 털'],['mark','얼룩 무늬']]},
  {id:'solid',name:'단색',pattern:'solid',description:'전체를 한 가지 털색으로',roles:[['base','전체 털']]}]);
 const get=id=>types.find(t=>t.id===id);
 function sourceColors(palette,swatches=[]){
  const values=palette?.coatTemplate?.sourceColors||palette?.photoPattern?.colors||swatches.map(s=>s.color),colors=[...new Set(values.filter(c=>typeof c==='string'&&HEX.test(c)).map(c=>c.toLowerCase()))].slice(0,3);
  return colors.length?colors:[palette.body];
 }
 function defaults(id,colors){
  const F=root.NyangFur,list=colors.filter(c=>HEX.test(c));if(!get(id)||!list.length)return null;
  const sorted=[...list].sort((a,b)=>F.lab(F.rgb(a))[0]-F.lab(F.rgb(b))[0]),dark=sorted[0],light=sorted.at(-1),warm=[...list].sort((a,b)=>F.lab(F.rgb(b))[2]-F.lab(F.rgb(a))[2])[0];
  let base=id==='calico'||id==='bicolor'?light:id==='tuxedo'?dark:id==='cheese'?warm:sorted.length>2?sorted[1]:list[0];
  if(id==='mackerel'&&F.lab(F.rgb(base))[0]>82&&F.lab(F.rgb(dark))[0]>30)base=dark;
  const shade=(color,factor)=>F.hex(F.rgb(color).map(v=>v*factor));
  let mark=dark,accent=dark;if(Math.abs(F.lab(F.rgb(base))[0]-F.lab(F.rgb(mark))[0])<14)mark=shade(base,.58);
  if(id==='calico'){mark=warm===base?([...(list.filter(c=>c!==base))].sort((a,b)=>F.lab(F.rgb(b))[2]-F.lab(F.rgb(a))[2])[0]||shade(base,.7)):warm;accent=dark;if(accent===base||accent===mark)accent=shade(mark,.44);}
  return Object.fromEntries(get(id).roles.map(([key])=>[key,({base,mark,accent,light})[key]]));
 }
 function sourceMap(palette){return palette?.coatTemplate?palette.coatTemplate.sourceMap||null:palette?.photoPattern||null;}
 function roleValues(id,value){if(id==='photo'){if(value?.colors===undefined)return {};if(!Array.isArray(value.colors)||!value.colors.length||value.colors.length>3||!value.colors.every(c=>typeof c==='string'&&HEX.test(c)))return null;return{colors:value.colors.map(c=>c.toLowerCase())};}const type=get(id);if(!type||!value)return null;const roles={};for(const [key] of type.roles){if(typeof value[key]!=='string'||!HEX.test(value[key]))return null;roles[key]=value[key].toLowerCase();}return roles;}
 function sanitize(value){
  if(!value||![1,2].includes(value.version)||!Array.isArray(value.sourceColors)||!value.sourceColors.length||value.sourceColors.length>3||!value.sourceColors.every(c=>typeof c==='string'&&HEX.test(c)))return null;
  if(value.version===2&&value.layout!==2)return null;
  const roles=roleValues(value.id,value.roles);if(!roles)return null;
  const legacy=value.version===1,body=legacy?{id:value.id,roles:{...roles},linked:true}:value.body;
  if(!body||typeof body.linked!=='boolean')return null;const bodyId=body.linked?value.id:body.id,bodyRoles=body.linked?{...roles}:roleValues(bodyId,body.roles);if(!bodyRoles)return null;
  let original=null;if(!legacy&&value.sourceMap!=null){if(value.sourceMap.version>7)return null;original=root.NyangPattern?.sanitize(value.sourceMap);if(!original)return null;}
  if((value.id==='photo'||bodyId==='photo')&&!original)return null;
  return{version:2,layout:2,id:value.id,roles,body:{id:bodyId,roles:bodyRoles,linked:body.linked},sourceColors:value.sourceColors.map(c=>c.toLowerCase()),sourceMap:original};
 }

 function graphic(id,roles){
  const type=get(id);if(!type)throw Error('INVALID_COAT_TEMPLATE');const colors=[...new Set(type.roles.map(([key])=>roles[key]))];if(!colors.every(c=>HEX.test(c)))throw Error('INVALID_COAT_COLORS');
  const color=key=>colors.indexOf(roles[key])+1,base=color('base'),head={base,patches:[]},body={base,patches:[]};
  function oval(part,key,x,y,rx,ry,angle=0,organic=false){const c=Math.cos(angle),s=Math.sin(angle);part.patches.push({color:color(key),points:Array.from({length:48},(_,i)=>{const t=i/48*Math.PI*2,r=organic?1+.045*Math.sin(t*3+.6):1,px=Math.cos(t)*rx*r,py=Math.sin(t)*ry*r;return[Math.max(0,Math.min(1,x+px*c-py*s)),Math.max(0,Math.min(1,y+px*s+py*c))].map(v=>Math.round(v*10000)/10000);})});}
  function band(part,key,x1,y1,x2,y2,width){oval(part,key,(x1+x2)/2,(y1+y2)/2,Math.hypot(x2-x1,y2-y1)/2,width,Math.atan2(y2-y1,x2-x1));}
  if(id==='calico'){
   oval(head,'mark',.17,.15,.29,.39,-.20,true);oval(head,'accent',.90,.20,.29,.34,.25,true);
   oval(body,'mark',.04,.33,.31,.37,-.35,true);oval(body,'accent',.98,.68,.35,.39,.24,true);
  }else if(id==='cheese'||id==='mackerel'){
   const thin=id==='mackerel';for(const [i,x] of [.36,.5,.64].entries())band(head,'mark',x+(i-1)*.035,.015,x,.24,thin?.013:.023);
   for(const side of [-1,1])for(let i=0;i<(thin?3:2);i++)band(head,'mark',.5+side*.32,.47+i*.105,.5+side*.55,.42+i*.105,thin?.011:.02);
   const count=thin?5:3;for(const side of [-1,1])for(let i=0;i<count;i++)band(body,'mark',.5+side*.2,.10+i*(.66/count),.5+side*.55,.18+i*(.66/count),thin?.017:.033);
   oval(head,'light',.5,root.NyangFurDesign.features.muzzleY,.25,.16);oval(body,'light',.5,.54,.245,.33);oval(body,'light',.5,1.03,.7,.16);
  }else if(id==='tuxedo'){
   oval(head,'light',.5,.70,.26,.22);head.patches.push({color:color('light'),points:[[.5,.39],[.34,.82],[.66,.82]]});oval(body,'light',.5,.40,.26,.40);oval(body,'light',.5,1.02,.7,.18);
  }else if(id==='bicolor'){
   oval(head,'mark',.17,.17,.32,.41,-.18,true);oval(body,'mark',.86,.35,.36,.33,.25,true);oval(body,'mark',.04,.78,.25,.30,-.25,true);
  }
  return{colors,design:{head,body}};
 }
 function composeRaw(source,selection){
  const metadata=sanitize(selection);if(!metadata)return null;const D=root.NyangFurDesign,P=root.NyangPattern,original=metadata.sourceMap,colors=[];
  const part=(id,roles,area)=>id==='photo'?{colors:original.colors.map((c,i)=>roles.colors?.[i]||c),design:original.design[area]}:(()=>{const g=graphic(id,roles);return{colors:g.colors,design:g.design[area]};})();
  const remap=g=>{const ids=g.colors.map(color=>{let i=colors.indexOf(color);if(i<0){i=colors.length;colors.push(color);}return i+1;});return{base:ids[g.design.base-1],patches:g.design.patches.map(p=>({color:ids[p.color-1],points:p.points.map(v=>v.slice())}))};};
  const head=remap(part(metadata.id,metadata.roles,'head')),body=remap(part(metadata.body.id,metadata.body.roles,'body')),size=128;
  const map={version:8,kind:'custom',size,colors,design:{head,body},head:P.pack(D.raster(head,size)),body:P.pack(D.raster(body,size)),shadowCorrected:true,extractionMode:'simple',fit:{head:'silhouette',body:'silhouette'},regions:original?.regions||{head:{x:0,y:0,w:1,h:.5},body:{x:0,y:.5,w:1,h:.5}},estimatedBody:metadata.body.id==='photo'&&!!original?.estimatedBody};map.stamp=P.stamp(map);
  const headBase=colors[head.base-1],bodyBase=colors[body.base-1],light=metadata.body.roles.light||bodyBase,mark=metadata.roles.mark||headBase;
  return{...source,pattern:get(metadata.id)?.pattern||source.pattern,body:bodyBase,face:headBase,ear:headBase,tail:bodyBase,paws:light,belly:light,muzzle:metadata.roles.light||headBase,stripe:mark,patchWhite:headBase,patchWarm:mark,patchDark:metadata.roles.accent||mark,eyes:'#473d32',whisker:'#a38561',photoPattern:map,coatTemplate:metadata};
 }
 function compose(source,selection){const raw=composeRaw(source,selection);return raw?root.NyangFur.sanitizePalette(raw):null;}
 function apply(source,id,roles,colors){return compose(source,{version:2,layout:2,id,roles,body:{id,roles,linked:true},sourceColors:colors,sourceMap:sourceMap(source)});}

 function icon(id,roles,part='head'){
  const G=graphic(id,roles),D=root.NyangFurDesign,clip='coat-icon-'+id+'-'+part,f=D.features;
  if(part==='body')return `<svg viewBox="0 0 100 88" aria-hidden="true"><defs><clipPath id="${clip}"><ellipse cx="50" cy="48" rx="25" ry="32"/></clipPath></defs><g clip-path="url(#${clip})"><g transform="translate(25 16)">${D.svg(G.design.body,G.colors,50,64)}</g></g><ellipse cx="38" cy="78" rx="12" ry="6" fill="${roles.light||roles.base}"/><ellipse cx="62" cy="78" rx="12" ry="6" fill="${roles.light||roles.base}"/><path d="M26 58q-17 1-12-22" fill="none" stroke="${roles.base}" stroke-width="7" stroke-linecap="round"/></svg>`;
  return `<svg viewBox="0 0 100 88" aria-hidden="true"><defs><clipPath id="${clip}"><ellipse cx="50" cy="39" rx="37" ry="29"/></clipPath></defs><path d="m16 29 2-24 22 16m20 0L83 5l1 25" fill="${roles.base}"/><g clip-path="url(#${clip})"><g transform="translate(13 10)">${D.svg(G.design.head,G.colors,74,58)}</g></g><circle cx="36" cy="${10+58*f.eyeY}" r="3.5" fill="#473d32"/><circle cx="64" cy="${10+58*f.eyeY}" r="3.5" fill="#473d32"/><path d="M46 ${10+58*f.noseY}l4 3 4-3m-4 3v${58*(f.mouthY-f.noseY)-3}" stroke="#bc8b80" stroke-width="2" fill="none"/><path d="m25 13 2 10 7-4m39-6-1 10-7-4" fill="#e4b9b0"/></svg>`;
 }
 root.NyangCoatTemplates=Object.freeze({types,get,sourceColors,sourceMap,defaults,sanitize,graphic,composeRaw,compose,apply,icon});
})(globalThis);
