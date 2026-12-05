'use strict';
const DECOR_CATEGORIES=[['wall','벽지','🎨'],['floor','바닥','🪵'],['rug','러그','◉'],['cushion','쿠션','☁'],['furniture','가구','🛋'],['plant','식물','🌿'],['curtain','커튼','🪟'],['ornament','장식','✨']];
const DECOR_ITEMS=[
 {id:'wall-sage',slot:'wall',name:'세이지 그린',desc:'마음이 편안해지는 연한 초록빛',price:0,color:'#e7ebdb'},
 {id:'wall-cream',slot:'wall',name:'바닐라 크림',desc:'햇살이 가득한 따뜻한 크림빛',price:0,color:'#f3e6c8'},
 {id:'wall-rose',slot:'wall',name:'딸기 우유',desc:'방 전체에 스미는 포근한 분홍빛',price:30,color:'#efd5d3'},
 {id:'wall-blue',slot:'wall',name:'소다 블루',desc:'구름처럼 맑고 차분한 하늘빛',price:30,color:'#d4e5ed'},
 {id:'wall-lavender',slot:'wall',name:'라벤더 향기',desc:'나른한 오후와 어울리는 보랏빛',price:40,color:'#e1d9ed'},
 {id:'floor-oak',slot:'floor',name:'내추럴 오크',desc:'처음 만난 우리 방의 원목 바닥',price:0,color:'#ded2bb'},
 {id:'floor-light',slot:'floor',name:'밀크 우드',desc:'방이 환해지는 밝은 나무 바닥',price:0,color:'#eee6d6'},
 {id:'floor-walnut',slot:'floor',name:'월넛 우드',desc:'깊고 아늑한 짙은 나무 바닥',price:35,color:'#b4947c'},
 {id:'floor-pink',slot:'floor',name:'로즈 우드',desc:'은은한 분홍빛으로 맞추는 분위기',price:35,color:'#dcc0b6'},
 {id:'sage',slot:'rug',name:'세이지 러그',desc:'풀밭에 누운 듯 포근한 초록 러그',price:0,color:'#b5c0a2',palette:['#9eaa8b','#b5c0a2','#c9d0b8']},
 {id:'rug-butter',slot:'rug',name:'버터 러그',desc:'말랑한 버터처럼 따뜻한 노란 러그',price:0,color:'#e4cf8d',palette:['#c8b277','#e4cf8d','#f3e5bc']},
 {id:'rose',slot:'rug',name:'장밋빛 러그',desc:'모찌의 낮잠을 더 달콤하게',price:90,color:'#d0aaa0',palette:['#b78e86','#d0aaa0','#e1c4b7']},
 {id:'rug-ocean',slot:'rug',name:'구름빛 러그',desc:'발끝에 놓인 작은 파란 구름',price:35,color:'#acc9d6',palette:['#8daab9','#acc9d6','#d0e2e8']},
 {id:'rug-lilac',slot:'rug',name:'라일락 러그',desc:'방 한가운데 피어난 보랏빛 쉼터',price:40,color:'#c2aed1',palette:['#a08baf','#c2aed1','#dfcfe9']},
 {id:'cushion-none',slot:'cushion',name:'쿠션 치우기',desc:'바닥을 넓게 비워두어요',price:0,color:'#f1eee5',kind:'none'},
 {id:'cushion',slot:'cushion',name:'분홍 구름 쿠션',desc:'고양이 옆, 잘 보이는 자리에 놓아요',price:60,color:'#d3a2a1',kind:'square'},
 {id:'cushion-star',slot:'cushion',name:'별사탕 쿠션',desc:'낮에도 반짝이는 커다란 별 모양',price:25,color:'#e5c878',kind:'star'},
 {id:'cushion-fish',slot:'cushion',name:'물고기 쿠션',desc:'모찌의 마음을 사로잡는 물고기',price:30,color:'#9fbfc4',kind:'fish'},
 {id:'tree',slot:'furniture',name:'기본 캣타워',desc:'발톱도 갈고 올라가 쉴 수 있어요',price:0,color:'#b9c3a3',kind:'tree'},
 {id:'furniture-tent',slot:'furniture',name:'포근한 티피 텐트',desc:'오른편에 생기는 모찌만의 아지트',price:65,color:'#d6ab8e',kind:'tent'},
 {id:'furniture-sofa',slot:'furniture',name:'말랑 세이지 소파',desc:'등받이와 팔걸이가 있는 작은 소파',price:80,color:'#9cafa0',kind:'sofa'},
 {id:'furniture-tower',slot:'furniture',name:'2층 복숭아 캣타워',desc:'더 높이 올라가 쉬는 고양이 놀이터',price:100,color:'#d4a5a0',kind:'tower'},
 {id:'furniture-catwheel',slot:'furniture',name:'우다다 원목 캣휠',desc:'동그란 바퀴 안에서 신나게 달려요',price:90,color:'#b9b99b',kind:'catwheel'},
 {id:'plant-green',slot:'plant',name:'초록 잎 화분',desc:'창가를 지켜주는 싱그러운 친구',price:0,color:'#94a77b',kind:'green'},
 {id:'plant-flower',slot:'plant',name:'봄날의 꽃다발',desc:'큼지막한 분홍 꽃이 활짝 피어요',price:25,color:'#d49ba7',kind:'flower'},
 {id:'plant-cactus',slot:'plant',name:'동글 선인장',desc:'동그란 선인장과 살구색 화분',price:25,color:'#91b59a',kind:'cactus'},
 {id:'plant-none',slot:'plant',name:'화분 치우기',desc:'여백이 주는 산뜻한 느낌',price:0,color:'#f1eee5',kind:'none'},
 {id:'curtain-ivory',slot:'curtain',name:'햇살 아이보리',desc:'햇빛을 부드럽게 감싸는 기본 커튼',price:0,color:'#f8f3dc'},
 {id:'curtain-rose',slot:'curtain',name:'피치 린넨',desc:'창 양쪽을 물들이는 복숭아빛',price:20,color:'#dba89c'},
 {id:'curtain-blue',slot:'curtain',name:'안개 블루',desc:'청량한 파란빛으로 창가를 꾸며요',price:20,color:'#a9c4d3'},
 {id:'curtain-sage',slot:'curtain',name:'숲속 린넨',desc:'짙은 초록빛으로 더 아늑한 창가',price:20,color:'#9fb293'},
 {id:'ornament-none',slot:'ornament',name:'장식 치우기',desc:'담백한 벽이 좋아요',price:0,color:'#f1eee5',kind:'none'},
 {id:'ornament-garland',slot:'ornament',name:'파스텔 가랜드',desc:'방 위쪽을 가로지르는 알록달록 깃발',price:25,color:'#cca49a',kind:'garland'},
 {id:'ornament-stars',slot:'ornament',name:'별빛 모빌',desc:'천장에 걸린 달과 세 개의 별',price:35,color:'#d2bc78',kind:'stars'},
 {id:'ornament-lights',slot:'ornament',name:'반짝 전구 줄',desc:'노란 전구가 벽 위에서 반짝여요',price:45,color:'#e4c765',kind:'lights'}
];
const DEFAULT_DECOR={wall:'wall-sage',floor:'floor-oak',rug:'sage',cushion:'cushion-none',furniture:'tree',plant:'plant-green',curtain:'curtain-ivory',ornament:'ornament-none'};
let decorStudioMode='room',decorCategory='wall',previewDecor=null,selectedDecorId=null,decorPlaceholder=null,decorOrigin=null,decorFocus=null,decorRenderedCategory=null,studioPreviewCollapsed=null,decorInstanceIndex=0,previewExtraDecor=null;
const decorItem=id=>DECOR_ITEMS.find(i=>i.id===id);
function ownsDecor(item){return item.price===0||state.owned.includes(item.id);}
function initDecorState(){
 if(!Array.isArray(state.owned))state.owned=[];
 const legacy={...DEFAULT_DECOR,rug:state.theme==='rose'?'rose':'sage',cushion:state.owned.includes('cushion')?'cushion':'cushion-none'};
 state.decor={...legacy,...state.decor};
 for(const [slot,defaultId] of Object.entries(DEFAULT_DECOR)){
  const item=decorItem(state.decor[slot]);
  if(!item||item.slot!==slot)state.decor[slot]=defaultId;
  else if(item.price>0&&!state.owned.includes(item.id))state.owned.push(item.id);
 }
}
function decorHasSecond(slot){return ['bed','furniture'].includes(slot)&&typeof familyCount==='function'&&familyCount()>1;}
function decorEquippedId(slot=decorCategory,index=decorInstanceIndex){return index===1&&decorHasSecond(slot)?state.family.extra[slot==='bed'?'bed':'tower']:state.decor[slot];}
function decorExtraAppearance(){return previewExtraDecor||state.family?.extra||{};}
function selectDecorInstance(slot,index=0){
 if(!DECOR_CATEGORIES.some(c=>c[0]===slot)||CAT_DECOR_SLOTS.includes(slot))return false;
 decorStudioMode='room';decorCategory=slot;decorInstanceIndex=decorHasSecond(slot)&&index===1?1:0;previewDecor=null;previewExtraDecor=null;selectedDecorId=decorEquippedId();renderDecorRoom();renderDecorCatalog();$('#previewStatus').textContent=(decorHasSecond(slot)?(decorInstanceIndex===0?'첫 번째':'두 번째')+' 가구를 지정했어요. ':'')+'노란색으로 표시된 가구에 적용해요.';return true;
}
const starShape='0,-24 8,-8 26,-7 12,6 16,25 0,15 -16,25 -12,6 -26,-7 -8,-8';
function decorThumb(item){
 const c=item.color;let art='';if(item.slot==='lamp'||item.kind==='moon')return bonusDecorThumb(item);if(['head','neck','back','face'].includes(item.slot))return catItemThumb(item);
 if(item.kind==='none')art='<circle cx="50" cy="37" r="20" fill="none" stroke="#c6cabb" stroke-width="2"/><path d="m36 51 28-28" stroke="#c6cabb" stroke-width="2"/>';
 else if(item.slot==='wall'&&item.pattern==='candystripe')art=`<rect x="11" y="8" width="78" height="59" rx="7" fill="${c}"/>${[17,37,57,77].map(x=>`<rect x="${x}" y="8" width="7" height="59" fill="${item.accent[0]}" opacity=".85"/><rect x="${x+13}" y="8" width="2" height="59" fill="${item.accent[1]}"/>`).join('')}`;
 else if(item.slot==='wall'&&item.pattern==='snowflake')art=`<rect x="11" y="8" width="78" height="59" rx="7" fill="${c}"/>${[[28,24],[62,20],[44,44],[76,48],[24,56]].map(([x,y])=>`<path d="M${x} ${y-6}v12m-5.2-9 10.4 6m0-6-10.4 6" stroke="${item.accent[0]}" stroke-width="2" stroke-linecap="round"/>`).join('')}`;
 else if(item.slot==='wall')art=`<rect x="11" y="8" width="78" height="59" rx="7" fill="${c}"/><path d="M28 23v8m-4-4h8m36 15v8m-4-4h8M55 16v8m-4-4h8M32 50v8m-4-4h8" stroke="#ffffff" stroke-width="2" opacity=".6"/>`;
 else if(item.slot==='floor'&&item.pattern)art=`<path d="m10 30 43-19 39 20-43 30Z" fill="${c}"/><path d="m10 30 39 20 43-19v11L49 62 10 42Z" fill="${item.accent[0]}"/>${item.pattern==='check'?'<path d="m10 30 13.5-6 13 6.6-13.6 6.3Zm26.5 0.6 13-6.7 13 6.7-13 6.5Zm-0.1 13.1 13.1-6.5 13.1 6.7-13.2 6.4ZM36.4 17.2l13.4-6.1 13.1 6.6-13 6.6Zm26.4 13.3 13-6.6 13.2 6.5-13 6.6Z" fill="'+item.accent[0]+'"/>':'<path d="m24 24 39 20M40 17l39 20M25 39l42-19" stroke="#8f7965" stroke-width="1.5" opacity=".4"/><path d="m10 30 14.5-6.4 13.5 6.9-14.4 6.6Zm28 0.5 14-6.6 13.4 6.9-13.8 6.6Zm-0.2 14 14.2-6.6 13.6 7-14 6.6ZM38 17.3l14-6.3 13.3 6.7-13.8 6.4Zm27.6 13.9 13.6-6.6L92 31 79 37.9Z" fill="'+item.accent[0]+'" opacity=".75"/>'}`;
 else if(item.slot==='floor')art=`<path d="m10 30 43-19 39 20-43 30Z" fill="${c}"/><path d="m10 30 39 20 43-19v11L49 62 10 42Z" fill="${c}"/><path d="m24 24 39 20M40 17l39 20M25 39l42-19M10 30l39 20 43-19" stroke="#8f7965" stroke-width="1.5" opacity=".4"/>`;
 else if(item.slot==='rug')art=`<ellipse cx="50" cy="39" rx="39" ry="23" fill="${item.palette[0]}"/><ellipse cx="50" cy="37" rx="36" ry="20" fill="${c}"/><ellipse cx="50" cy="37" rx="29" ry="14" fill="none" stroke="${item.palette[2]}" stroke-dasharray="3 3"/>`;
 else if(item.kind==='star')art=`<polygon points="${starShape}" transform="translate(50 37)" fill="${c}" stroke="#c7ad65" stroke-width="2"/>`;
 else if(item.kind==='fish')art=`<ellipse cx="47" cy="38" rx="26" ry="18" fill="${c}"/><path d="m66 37 20-17v35Z" fill="${c}"/><circle cx="34" cy="35" r="3" fill="#698b91"/><path d="M51 26q-11 10 0 22" fill="none" stroke="#d5e4e1" stroke-width="2"/>`;
 else if(item.slot==='cushion')art=`<rect x="20" y="16" width="61" height="44" rx="15" fill="${c}"/><rect x="25" y="21" width="51" height="34" rx="12" fill="none" stroke="#f4d8cb" stroke-width="2"/><circle cx="50" cy="38" r="3" fill="#b48283"/>`;
 else if(item.kind==='catwheel')art=`<rect x="13" y="62" width="74" height="7" rx="3" fill="#c5ac89"/><circle cx="50" cy="34" r="28" fill="none" stroke="${c}" stroke-width="7"/><circle cx="50" cy="34" r="23" fill="none" stroke="#d9dfc4" stroke-width="3"/>`;
 else if(item.kind==='sofa')art=`<rect x="18" y="21" width="64" height="32" rx="10" fill="${c}"/><rect x="20" y="40" width="60" height="18" rx="6" fill="#b9cbbb"/><rect x="13" y="30" width="13" height="29" rx="6" fill="${c}"/><rect x="74" y="30" width="13" height="29" rx="6" fill="${c}"/><path d="M25 58v7m50-7v7" stroke="#b49979" stroke-width="4"/>`;
 else if(item.kind==='tent')art=`<path d="m50 9 35 53H15Z" fill="${c}"/><path d="m50 24 18 38H32Z" fill="#9b7e68"/><path d="m43 4 40 60M57 4 18 60" stroke="#a48a6c" stroke-width="3"/><path d="M24 45h51" stroke="#f3dbbd" stroke-width="3"/>`;
 else if(item.kind==='scratcher')art=`<path d="m12 35 59-12 18 20-59 13Z" fill="#dfc8a4"/><path d="M12 35v11l18 20 59-12V43L30 56Z" fill="${c}"/>${Array.from({length:14},(_,i)=>`<path d="m${17+i*4} ${34-i*.8} 18 20" stroke="#a48c68" stroke-width="1.5"/>`).join('')}`;
 else if(item.slot==='furniture')art=`<rect x="45" y="22" width="10" height="37" fill="#c0ab87"/><rect x="23" y="57" width="54" height="10" rx="3" fill="#ddccb1"/><rect x="24" y="15" width="52" height="12" rx="4" fill="${c}"/>${item.kind==='tower'?`<path d="M27 38h47" stroke="${c}" stroke-width="10"/><path d="M35 15V6h38v9" fill="${c}"/>`:''}`;
 else if(item.kind==='flower')art=`<path d="M49 48V20m0 27L30 29m19 15 20-19" stroke="#8eac7c" stroke-width="3"/><path d="M35 47h30l-5 20H40Z" fill="#cba58b"/>${[[29,25],[50,18],[70,24]].map(([x,y])=>`<g transform="translate(${x} ${y})"><circle cx="-6" r="7" fill="${c}"/><circle cx="6" r="7" fill="${c}"/><circle cy="-6" r="7" fill="${c}"/><circle cy="6" r="7" fill="${c}"/><circle r="5" fill="#f4d68c"/></g>`).join('')}`;
 else if(item.kind==='cactus')art=`<path d="M44 49V20q6-13 13 0v29M43 40H31V26m26 10h13V20" stroke="${c}" stroke-width="11" fill="none"/><path d="M34 48h32l-5 18H39Z" fill="#cea286"/><path d="M50 19v25" stroke="#d6dfbd" stroke-width="2"/>`;
 else if(item.slot==='plant')art=`<path d="M50 51V12" stroke="#7e976b" stroke-width="3"/><path d="M49 31q-30-2-23-22 25 0 23 22Zm2 12q29-5 24-25-23 0-24 25Z" fill="${c}"/><path d="M35 47h31l-6 20H40Z" fill="#c9a386"/>`;
 else if(item.slot==='curtain')art=`<rect x="21" y="10" width="58" height="54" rx="4" fill="#d5e5e0"/><path d="M21 12q12 17 5 49l15 2q8-31-5-51m43 0q-12 17-5 49l-15 2q-8-31 5-51" fill="${c}"/><path d="M17 10h66" stroke="#b7a087" stroke-width="3"/><path d="M50 12v49" stroke="#fffbed" stroke-width="3"/>`;
 else if(item.kind==='garland')art=`<path d="M8 15q42 28 84 0" fill="none" stroke="#a48e73" stroke-width="1.5"/>${[[14,19,'#d0a29a'],[32,26,'#d9c389'],[51,28,'#a6bdac'],[70,24,'#b6b0cb']].map(([x,y,c])=>`<path d="m${x} ${y} 12 3-9 18Z" fill="${c}"/>`).join('')}`;
 else if(item.kind==='stars')art=`<path d="M27 10v28m23-31v17m23-14v28" stroke="#c9bca1"/><path d="M51 20a12 12 0 1 0 12 16 12 12 0 0 1-12-16Z" fill="${c}"/><polygon points="${starShape}" transform="translate(27 45) scale(.36)" fill="${c}"/><polygon points="${starShape}" transform="translate(74 45) scale(.36)" fill="${c}"/>`;
 else art=`<path d="M7 20q42 30 86 0" stroke="#a79a7f" fill="none"/>${[18,39,60,81].map((x,i)=>`<path d="M${x} ${i===0||i===3?25:33}v10" stroke="#a79a7f"/><circle cx="${x}" cy="${i===0||i===3?40:48}" r="7" fill="${c}"/><circle cx="${x}" cy="${i===0||i===3?40:48}" r="11" fill="${c}" opacity=".15"/>`).join('')}`;
 return `<svg viewBox="0 0 100 76" aria-hidden="true" class="decor-thumb">${art}</svg>`;
}
function renderDecorRoom(){
 const d=previewDecor||state.decor;if(!d)return;
 $('#wallColor').setAttribute('fill',decorItem(d.wall).color);$('#floorColor').setAttribute('fill',decorItem(d.floor).color);$('#curtainColor').setAttribute('fill',decorItem(d.curtain).color);
 const palette=decorItem(d.rug).palette;$('.room-art').querySelectorAll('ellipse[cx="439"]').forEach((e,i)=>e.setAttribute(i===2?'stroke':'fill',palette[i]));
 const cushion=decorItem(d.cushion),c=cushion.color;$('#extraDecor').setAttribute('visibility',cushion.kind==='none'?'hidden':'visible');
 $('#extraDecor').innerHTML=cushion.kind==='star'?`<ellipse cx="6" cy="31" rx="47" ry="10" fill="#9a9470" opacity=".15"/><polygon points="${starShape}" transform="scale(1.8 1.3)" fill="${c}" stroke="#c2a35e" stroke-width="2"/><polygon points="${starShape}" transform="scale(1.4 1)" fill="none" stroke="#f6e6ae" stroke-width="1.5"/>`:cushion.kind==='fish'?`<ellipse cx="0" cy="30" rx="56" ry="10" fill="#9a9470" opacity=".15"/><ellipse rx="43" ry="28" fill="${c}"/><path d="m30 0 38-29v58Z" fill="${c}"/><circle cx="-25" cy="-4" r="4" fill="#5d858b"/><path d="M4-23q-20 23 0 46" stroke="#d4e6e2" stroke-width="3" fill="none"/>`:`<ellipse cx="5" cy="31" rx="56" ry="10" fill="#9a9470" opacity=".15"/><rect x="-52" y="-28" width="110" height="62" rx="23" fill="${c}"/><rect x="-44" y="-21" width="94" height="47" rx="18" fill="none" stroke="#eccac0" stroke-width="3"/><circle cx="3" cy="3" r="4" fill="#bb8584"/>`;
 const f=decorItem(d.furniture),fc=f.color;$('#furniture').setAttribute('transform','translate(650 333)');
 $('#furniture').innerHTML=f.kind==='tent'?`<ellipse cx="45" cy="82" rx="76" ry="13" fill="#8b8068" opacity=".12"/><path d="m45-90 76 167H-30Z" fill="${fc}"/><path d="m45-53 37 130H7Z" fill="#957c66"/><path d="m31-103 91 184M59-103-32 81" fill="none" stroke="#aa906e" stroke-width="6"/><path d="M-9 23h108" stroke="#f4dec1" stroke-width="7"/><ellipse cx="45" cy="71" rx="32" ry="8" fill="#dbc6ac"/>`:f.kind==='sofa'?`<ellipse cx="42" cy="82" rx="80" ry="13" fill="#8b8068" opacity=".12"/><path d="M-10 70v20m105-20v20" stroke="#b49b7d" stroke-width="8"/><rect x="-20" y="-18" width="136" height="78" rx="25" fill="${fc}"/><rect x="-15" y="34" width="126" height="43" rx="12" fill="#b6c8b5"/><path d="M49 39v30" stroke="#8fa490" stroke-width="3"/><rect x="-31" y="15" width="27" height="65" rx="13" fill="${fc}"/><rect x="100" y="15" width="27" height="65" rx="13" fill="${fc}"/><rect x="-5" y="-4" width="45" height="35" rx="10" fill="#e9d8ad"/>`:f.kind==='tower'?`<ellipse cx="42" cy="87" rx="64" ry="10" fill="#8b8068" opacity=".12"/><rect x="-15" y="65" width="116" height="20" rx="7" fill="${fc}"/><rect x="5" y="-52" width="16" height="119" fill="#d1bb98"/><rect x="67" y="-100" width="16" height="166" fill="#d1bb98"/><path d="M7-40h12M7-28h12M7-16h12M7-4h12M7 8h12M7 20h12M7 32h12M7 44h12" stroke="#efe0c2" stroke-width="4"/><rect x="-21" y="-60" width="96" height="18" rx="8" fill="${fc}"/><rect x="42" y="-112" width="72" height="18" rx="8" fill="${fc}"/><path d="M45-110q32-45 65 0" fill="#e5c3b8"/><rect x="38" y="8" width="53" height="56" rx="14" fill="#e2bdb0"/><path d="M53 64V40a13 13 0 0 1 26 0v24Z" fill="#ae837d"/>`:`<path d="M0 20h89v70H0Z" fill="#dacbb0"/><path d="M-5 15h99v13H-5Z" fill="#eee4cf"/><rect x="33" y="-63" width="22" height="82" fill="#b6a482"/><path d="M35-56h18M35-47h18M35-38h18M35-29h18M35-20h18M35-11h18M35-2h18" stroke="#d7c5a5" stroke-width="3"/><path d="M5-81h82v22H5Z" fill="${fc}"/><path d="M10-81q35-24 72 0" fill="#cbd3b7"/>`;
 if(f.kind==='scratcher')$('#furniture').innerHTML=`<ellipse cx="42" cy="82" rx="72" ry="12" fill="#8b80681f"/><path d="m-25 51 112-15 30 32-112 16Z" fill="#dec8a5"/><path d="M-25 51v15l30 32 112-15V68L5 84Z" fill="${fc}"/>${Array.from({length:18},(_,i)=>`<path d="m${-20+i*6} ${51-i*.8} 29 31" stroke="#a68d6a" stroke-width="3"/>`).join('')}`;
 const plant=decorItem(d.plant);$('#plant').style.display=plant.kind==='none'?'none':'';
 const pot='<path d="M-25 12h54l-8 52h-38Z" fill="#c39c79"/><path d="M-29 10h62v11h-62Z" fill="#d7b390"/>';
 $('#plant').innerHTML=pot+(plant.kind==='flower'?`<path d="M2 13v-82m0 60-30-41m29 29 29-51" stroke="#8ba775" stroke-width="4"/>${[[-29,-51],[1,-81],[31,-69]].map(([x,y])=>`<g transform="translate(${x} ${y})"><circle cx="-12" r="14" fill="${plant.color}"/><circle cx="12" r="14" fill="${plant.color}"/><circle cy="-12" r="14" fill="${plant.color}"/><circle cy="12" r="14" fill="${plant.color}"/><circle r="9" fill="#f4d797"/></g>`).join('')}`:plant.kind==='cactus'?`<path d="M-10 12v-75q10-27 24 0v75" fill="${plant.color}"/><path d="M-10-18h-19v-32m43 19h18v-36" stroke="${plant.color}" fill="none" stroke-width="14"/><path d="M2-60V7m-8-55V5m15-53V5" stroke="#c8d9b5" stroke-width="2"/><circle cx="1" cy="-76" r="9" fill="#dca2b0"/>`:`<path d="M2 10v-94" stroke="#6e8760" stroke-width="5"/><path d="M0-40q-48 1-41-37 39-1 41 37ZM3-16q43-8 42-44-41 2-42 44ZM2-65q-24-19-9-44 31 10 9 44Z" fill="${plant.color}"/>`);
 const ornament=decorItem(d.ornament);let ornamentArt='';
 if(ornament.kind==='garland')ornamentArt='<path d="M316 14q254 93 554 0" stroke="#aa9478" stroke-width="2" fill="none"/>'+[340,410,480,550,620,690,760,830].map((x,i)=>`<path d="m${x} ${30+Math.sin(i/7*Math.PI)*30} 42 7-28 44Z" fill="${['#cf9f96','#d6c18b','#a5b9a1','#bbb0c9'][i%4]}"/>`).join('');
 if(ornament.kind==='stars')ornamentArt='<path d="M340 0v58m54-58v32m63-32v51m62-51v77" stroke="#c5b494" stroke-width="2"/><path d="M392 24a27 27 0 1 0 27 36 27 27 0 0 1-27-36Z" fill="#dfca86"/>'+[[340,83,.8],[457,74,.7],[519,100,.9]].map(([x,y,z])=>`<polygon points="${starShape}" transform="translate(${x} ${y}) scale(${z})" fill="#e3cd89"/>`).join('');
 if(ornament.kind==='lights')ornamentArt='<path d="M308 13q270 93 575 0" fill="none" stroke="#a89d7d" stroke-width="2"/>'+[330,400,470,540,610,680,750,820,872].map((x,i)=>{let y=29+Math.sin(i/8*Math.PI)*34;return `<g class="fairy-light" style="animation-delay:${i*.2}s"><path d="M${x} ${y-7}v13" stroke="#a89d7d" stroke-width="2"/><circle cx="${x}" cy="${y+10}" r="21" fill="#ffeab0" opacity=".35"/><ellipse cx="${x}" cy="${y+10}" rx="8" ry="11" fill="#ffe2a0"/><circle cx="${x-2}" cy="${y+7}" r="3" fill="#fff9db"/></g>`;}).join('');
 $('#roomOrnament').innerHTML=ornamentArt;
 renderCatLook(d);renderBonusDecor(d);if(state.sleeping)renderSleepingRoomCat();if($('#decorStudio').open)$('#studioCoins').textContent=state.coins.toLocaleString('ko-KR');
}
function openDecorStudio(initialCategory='wall'){
 if(typeof bathInProgress==='function'&&bathInProgress()){toast('목욕을 마친 뒤 꾸며주세요. 도망친 모찌를 눌러 이어가요.');return;}
 const studio=$('#decorStudio');if(studio.open)return;decorStudioMode=CAT_DECOR_SLOTS.includes(initialCategory)?'cat':'room';stopCareMode();
 decorOrigin=$('.room-card');decorFocus=document.activeElement;decorPlaceholder=document.createElement('div');decorPlaceholder.style.height=`${decorOrigin.getBoundingClientRect().height}px`;decorOrigin.before(decorPlaceholder);$('#studioRoom').appendChild(decorOrigin);previewDecor=null;previewExtraDecor=null;decorInstanceIndex=0;decorCategory=initialCategory;selectedDecorId=decorEquippedId();
 studioPreviewCollapsed=false;renderStudioPreviewToggle();
 document.body.classList.add('decorating');studio.showModal();renderDecorRoom();renderDecorCatalog();$('#previewStatus').textContent=decorStudioMode==='room'?'방 안의 가구를 눌러 지정해요. 노란색 가구에 선택한 디자인을 적용해요.':'방 안의 고양이를 눌러 꾸밀 고양이를 선택해요.';$('#closeStudio').focus();
}
function renderStudioPreviewToggle(){const button=$('#toggleStudioPreview');$('#decorStudio').dataset.previewCollapsed=String(studioPreviewCollapsed);button.setAttribute('aria-expanded',String(!studioPreviewCollapsed));button.textContent=studioPreviewCollapsed?'미리보기 펼치기 ▾':'미리보기 접기 ▴';}
function closeDecorStudio(){
 previewDecor=null;previewExtraDecor=null;if(decorPlaceholder){decorPlaceholder.replaceWith(decorOrigin);decorPlaceholder=null;}document.body.classList.remove('decorating');$('#decorStudio').close();renderDecorRoom();decorFocus?.focus();
}
function selectDecor(id){
 const item=decorItem(id);if(!item)return;selectedDecorId=id;
 if(ownsDecor(item)){if(!applyDecorSelection(item))return;$('#previewStatus').textContent=`${item.name} · ${CAT_DECOR_SLOTS.includes(item.slot)?'적용':'배치'} 완료, 자동 저장됨`;sound('place');}
 else{if(decorHasSecond(item.slot)&&decorInstanceIndex===1){previewExtraDecor={...state.family.extra,[item.slot==='bed'?'bed':'tower']:id};previewDecor=null;}else{previewDecor={...state.decor,[item.slot]:id};previewExtraDecor=null;}renderDecorRoom();$('#previewStatus').textContent=`${item.name} · 무료 미리보기 중 (아직 구매하지 않았어요)`;}
 renderDecorCatalog();const active=$(`#decorItems [data-decor="${id}"]`);active?.focus({preventScroll:true});
}
function applyDecorSelection(item,purchase=false){
 if(!purchase&&!ownsDecor(item))return false;const before={decor:{...state.decor},owned:[...state.owned],coins:state.coins,theme:state.theme,extra:state.family?{...state.family.extra}:null};
 if(purchase){state.coins-=item.price;if(!state.owned.includes(item.id))state.owned.push(item.id);}
 if(decorHasSecond(item.slot)&&decorInstanceIndex===1)state.family.extra[item.slot==='bed'?'bed':'tower']=item.id;else state.decor={...state.decor,[item.slot]:item.id};if(item.slot==='rug')state.theme=item.id;previewDecor=null;previewExtraDecor=null;commit();
 if(!storageOK){state.decor=before.decor;state.owned=before.owned;state.coins=before.coins;state.theme=before.theme;if(before.extra)state.family.extra=before.extra;render();renderDecorCatalog();$('#previewStatus').textContent='저장하지 못했어요. 기존 배치를 유지하고 포인트를 돌려드렸어요.';toast('브라우저 저장 공간을 확인해 주세요.');return false;}
 return true;
}
function purchaseSelectedDecor(){
 const item=decorItem(selectedDecorId);if(!item||ownsDecor(item))return;
 if(state.coins<item.price){toast(`${item.price-state.coins} 냥이 더 필요해요. 공놀이로 모아봐요!`);return;}
 if(!applyDecorSelection(item,true))return;renderDecorCatalog();$('#previewStatus').textContent=`${item.name} · 구매하고 ${CAT_DECOR_SLOTS.includes(item.slot)?'적용':'배치'}했어요!`;sound('coin');toast(`${item.name} 배치 완료 ✦`);$('#purchaseDecor').focus({preventScroll:true});
}
function renderDecorCatalog(){
 const scrollTop=decorRenderedCategory===decorCategory?$('#decorItems').scrollTop:0,tabsScroll=$('#decorTabs').scrollLeft;
 $('#decorStudio').dataset.mode=decorStudioMode;$('#studioTitle').textContent=decorStudioMode==='cat'?'우리 고양이, 오늘의 스타일':'우리 집, 취향을 담아';$('#studioRoomMode').setAttribute('aria-pressed',String(decorStudioMode==='room'));$('#studioCatMode').setAttribute('aria-pressed',String(decorStudioMode==='cat'));
 const categories=DECOR_CATEGORIES.filter(([slot])=>CAT_DECOR_SLOTS.includes(slot)===(decorStudioMode==='cat'));
 $('#decorTabs').innerHTML=categories.map(([slot,label,emoji])=>`<button type="button" id="tab-${slot}" role="tab" aria-selected="${slot===decorCategory}" aria-controls="decorItems" data-category="${slot}" class="decor-tab ${slot===decorCategory?'active':''}"><span>${emoji}</span>${label}</button>`).join('');
 const items=DECOR_ITEMS.filter(i=>i.slot===decorCategory&&!i.hidden);$('#categoryTitle').textContent=DECOR_CATEGORIES.find(c=>c[0]===decorCategory)[1]+' 고르기'+(decorHasSecond(decorCategory)?' · '+(decorInstanceIndex===0?'첫 번째':'두 번째')+' 가구':'');$('#itemCount').textContent=`${items.length}가지`;$('#decorItems').setAttribute('aria-labelledby',`tab-${decorCategory}`);
 $('#decorItems').innerHTML=items.map(item=>{const owned=ownsDecor(item),equipped=decorEquippedId(item.slot)===item.id,selected=selectedDecorId===item.id;return `<button type="button" class="decor-card ${selected?'selected':''}" data-decor="${item.id}" aria-pressed="${selected}" aria-label="${item.name}, ${equipped?(item.slot==='fur'?'선택 중':CAT_DECOR_SLOTS.includes(item.slot)?'착용 중':'배치 중'):owned?'보유 중':`${item.price} 냥, 미리보기`}"><span class="decor-visual" style="--item-color:${item.color}">${decorThumb(item)}${equipped?`<span class="equipped-badge">✓ ${item.slot==='fur'?'선택 중':CAT_DECOR_SLOTS.includes(item.slot)?'착용 중':'배치 중'}</span>`:selected&&!owned?'<span class="preview-badge">미리보기</span>':''}</span><b>${item.name}</b><span class="decor-price">${equipped?'사용 중':item.price===0?'무료':owned?'보유 중':`✦ ${item.price} 냥`}</span></button>`;}).join('');
 const selected=decorItem(selectedDecorId);$('#selectedInfo').innerHTML=`<b>${selected.name}</b><p>${selected.desc}</p>`;
 const button=$('#purchaseDecor'),owned=ownsDecor(selected),missing=selected.price-state.coins;button.disabled=owned;button.textContent=owned?(CAT_DECOR_SLOTS.includes(selected.slot)?'✓ 적용 완료':'✓ 배치 완료'):missing>0?`${missing} 냥 부족`:`✦ ${selected.price} · 구매하고 ${CAT_DECOR_SLOTS.includes(selected.slot)?'적용':'배치'}`;button.classList.toggle('insufficient',!owned&&missing>0);
 $('#decorTabs').querySelectorAll('[data-category]').forEach(b=>b.addEventListener('click',()=>{decorCategory=b.dataset.category;decorInstanceIndex=0;previewDecor=null;previewExtraDecor=null;selectedDecorId=decorEquippedId();renderDecorRoom();$('#previewStatus').textContent='선택하면 방에 바로 보여요';renderDecorCatalog();$(`#tab-${decorCategory}`).focus({preventScroll:true});}));
 $('#decorItems').querySelectorAll('[data-decor]').forEach(b=>b.addEventListener('click',()=>selectDecor(b.dataset.decor)));
 $('#decorItems').scrollTop=scrollTop;$('#decorTabs').scrollLeft=tabsScroll;decorRenderedCategory=decorCategory;
}
function switchDecorMode(mode){decorStudioMode=mode;decorCategory=mode==='cat'?'fur':'wall';decorInstanceIndex=0;previewDecor=null;previewExtraDecor=null;selectedDecorId=decorEquippedId();renderDecorRoom();renderDecorCatalog();$('#previewStatus').textContent=mode==='cat'?'털색과 옷을 선택하면 바로 보여요':'선택하면 방에 바로 보여요';}
function initDecorStudio(){
 $('#toggleStudioPreview').addEventListener('click',()=>{studioPreviewCollapsed=!studioPreviewCollapsed;renderStudioPreviewToggle();});
 $('#studioRoomMode').addEventListener('click',()=>switchDecorMode('room'));$('#studioCatMode').addEventListener('click',()=>switchDecorMode('cat'));
 $('#closeStudio').addEventListener('click',closeDecorStudio);$('#finishDecor').addEventListener('click',closeDecorStudio);$('#decorStudio').addEventListener('cancel',e=>{e.preventDefault();closeDecorStudio();});$('#purchaseDecor').addEventListener('click',purchaseSelectedDecor);
}
document.addEventListener('DOMContentLoaded',initDecorStudio);
