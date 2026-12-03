'use strict';
DECOR_CATEGORIES.push(['lamp','조명','💡']);DEFAULT_DECOR.lamp='lamp-none';
DECOR_ITEMS.push(
 {id:'furniture-scratcher',slot:'furniture',kind:'scratcher',name:'골판지 스크래쳐',desc:'방에 놓고 누르면 앞발로 쓱쓱 긁어요',price:30,color:'#bcaa8a'},
 {id:'lamp-none',slot:'lamp',kind:'none',name:'조명 치우기',desc:'햇살만으로도 아늑한 방',price:0,color:'#ebe5d4'},
 {id:'lamp-mushroom',slot:'lamp',kind:'mushroom',name:'버섯 무드등',desc:'동그란 갓 아래 살구빛 불이 켜져요',price:45,color:'#dba49a'},
 {id:'lamp-moon',slot:'lamp',kind:'moonlamp',name:'달빛 스탠드',desc:'방 한쪽에 떠오른 작은 초승달',price:50,color:'#e7cf86'},
 {id:'lamp-floor',slot:'lamp',kind:'floorlamp',name:'빈티지 장스탠드',desc:'초록 갓 아래 은은한 조명',price:60,color:'#a4b79a'},
 {id:'head-rabbit',slot:'head',kind:'rabbit',name:'토끼 보닛',desc:'길쭉한 귀가 달린 보송한 분홍 모자',price:40,color:'#dfb9bd'},
 {id:'head-wizard',slot:'head',kind:'wizard',name:'별빛 마법사 모자',desc:'금빛 별이 반짝이는 보랏빛 고깔',price:45,color:'#b3a0c5'},
 {id:'head-sunflower',slot:'head',kind:'sunflower',name:'해바라기 머리핀',desc:'귀 옆에서 활짝 웃는 노란 꽃',price:25,color:'#e3c76d'},
 {id:'neck-sailor',slot:'neck',kind:'sailor',name:'세일러 스카프',desc:'파란 바다를 닮은 세일러 옷깃',price:35,color:'#9cb8ce'},
 {id:'neck-bow-blue',slot:'neck',kind:'bow',name:'블루베리 리본',desc:'시원한 푸른빛의 커다란 리본',price:20,color:'#a1b7d0'},
 {id:'back-angel',slot:'back',kind:'angel',name:'솜사탕 천사 날개',desc:'몽글몽글한 크림색 천사 날개',price:45,color:'#f3e6c9'},
 {id:'back-heart',slot:'back',kind:'heartbag',name:'하트 크로스백',desc:'사랑을 담은 작은 분홍 가방',price:30,color:'#d7a2a9'},
 {id:'wall-apricot',slot:'wall',name:'살구빛 벽지',desc:'따뜻한 오후의 살구빛',price:25,color:'#f0d6b8'},
 {id:'wall-mint',slot:'wall',name:'민트 아이스크림',desc:'초록과 파랑 사이의 산뜻한 벽지',price:25,color:'#cce4d9'},
 {id:'rug-peach',slot:'rug',name:'복숭아 러그',desc:'말랑한 복숭아빛 쉼터',price:30,color:'#e2b6a3',palette:['#c79683','#e2b6a3','#f4d6c5']},
 {id:'rug-night',slot:'rug',name:'달밤 러그',desc:'차분한 남보라색 러그',price:35,color:'#a5a9c2',palette:['#858ba9','#a5a9c2','#c7cce0']},
 {id:'floor-grey',slot:'floor',name:'애쉬 그레이 우드',desc:'담백하고 차분한 회색 원목',price:35,color:'#c2c1b8'},
 {id:'curtain-lilac',slot:'curtain',name:'라벤더 커튼',desc:'바람에 실린 연보랏빛',price:25,color:'#c6b5d5'},
 {id:'cushion-moon',slot:'cushion',kind:'moon',name:'초승달 쿠션',desc:'폭신한 노란 달을 바닥에 놓아요',price:30,color:'#e5cd82'},
 {id:'furniture-sofa-rose',slot:'furniture',kind:'sofa',name:'로즈 벨벳 소파',desc:'분홍 팔걸이가 포근한 작은 소파',price:80,color:'#c9a0a3'},
 {id:'plant-golden',slot:'plant',kind:'flower',name:'금빛 꽃다발',desc:'노란 꽃 세 송이가 방을 밝혀요',price:25,color:'#e0c66e'}
);
function newAccessoryArt(item){const c=item.color;
 if(item.kind==='rabbit')return `<path d="M92 70q-9-52 48-52t48 52l-16 1q4-35-32-35t-32 35Z" fill="${c}" stroke="#bc959c" stroke-width="2"/><ellipse cx="116" cy="13" rx="13" ry="37" transform="rotate(-17 116 13)" fill="${c}"/><ellipse cx="167" cy="13" rx="13" ry="37" transform="rotate(17 167 13)" fill="${c}"/><ellipse cx="116" cy="11" rx="6" ry="27" transform="rotate(-17 116 13)" fill="#f5d7d4"/><ellipse cx="167" cy="11" rx="6" ry="27" transform="rotate(17 167 13)" fill="#f5d7d4"/>`;
 if(item.kind==='wizard')return `<ellipse cx="140" cy="57" rx="58" ry="12" fill="#8f7caa"/><path d="m96 52 43-72 43 72Z" fill="${c}" stroke="#8f7caa" stroke-width="2"/><path d="M106 36h68" stroke="#d8c78e" stroke-width="8"/><polygon points="${starShape}" transform="translate(139 15) scale(.32)" fill="#f2dc8e"/>`;
 if(item.kind==='sunflower')return `<g transform="translate(194 68)">${Array.from({length:10},(_,i)=>`<ellipse cy="-14" rx="5" ry="10" transform="rotate(${i*36})" fill="${c}"/>`).join('')}<circle r="10" fill="#aa8156"/><circle r="6" fill="#c89f67"/></g>`;
 if(item.kind==='sailor')return `<path d="m94 179 45 9 45-9-13 35-32-11-32 11Z" fill="${c}" stroke="#789cb6" stroke-width="2"/><path d="m101 186 12 20 26-10 26 10 12-20" fill="none" stroke="#edf2ed" stroke-width="3"/><path d="m139 196-10 26 10-5 10 5-10-26" fill="#e3c894"/>`;
 if(item.kind==='angel')return `<path d="M189 196q3-44 24-42 12 2 8 17 19-11 25 3 5 13-11 21 18 4 9 19-17 20-55-18Z" fill="${c}" stroke="#d5c8ac" stroke-width="2"/><path d="m196 193 20-24m-17 29 32-17m-29 22 32-1" stroke="#e0d3b7" stroke-width="2" fill="none"/>`;
 if(item.kind==='heartbag')return `<path d="m101 180 80 48" stroke="#bc8993" stroke-width="5"/><path d="M187 207c-18-17-35 8 0 30 35-22 18-47 0-30Z" fill="${c}" stroke="#b98390" stroke-width="2"/><path d="m177 220 19 2" stroke="#f2ced1" stroke-width="2"/>`;
 return null;
}
function lampArt(item){const c=item.color;if(item.kind==='none')return '';
 if(item.kind==='mushroom')return `<ellipse cy="94" rx="47" ry="8" fill="#a79a751c"/><ellipse cy="37" rx="55" ry="56" fill="#ffedb5" opacity=".15"/><path d="M-10 26h23l10 63h-44Z" fill="#ede2c7"/><ellipse cy="88" rx="33" ry="9" fill="#d5c3a4"/><path d="M-53 29q4-70 55-70 49 0 53 70Z" fill="${c}"/><ellipse cy="28" rx="53" ry="9" fill="#f4dbb8"/><circle cx="-20" cy="-13" r="10" fill="#f4ddd0"/><circle cx="19" cy="-6" r="12" fill="#f4ddd0"/>`;
 if(item.kind==='moonlamp')return `<ellipse cy="91" rx="33" ry="8" fill="#c5b18c"/><path d="M0 86V4" stroke="#b49d74" stroke-width="6"/><circle cy="-18" r="56" fill="#ffedbb" opacity=".17"/><path d="M11-69a48 48 0 1 0 36 77A48 48 0 0 1 11-69Z" fill="${c}" stroke="#d6bc75" stroke-width="2"/>`;
 return `<ellipse cy="94" rx="39" ry="9" fill="#c8b89a"/><path d="M0 88V-63" stroke="#ac9777" stroke-width="6"/><ellipse cy="-8" rx="52" ry="39" fill="#ffe9af" opacity=".15"/><path d="m-34-86-21 65H55L34-86Z" fill="${c}" stroke="#8f9f7e" stroke-width="2"/><ellipse cy="-21" rx="55" ry="8" fill="#eee3be"/>`;
}
function moonCushionArt(color){return `<ellipse cx="5" cy="31" rx="49" ry="9" fill="#9a94701c"/><path d="M12-36a41 35 0 1 0 32 57A41 35 0 0 1 12-36Z" fill="${color}" stroke="#c6ac6c" stroke-width="2"/><path d="M-11-27q-36 20-13 45" fill="none" stroke="#f5e3a8" stroke-width="2"/>`;}
function bonusDecorThumb(item){return `<svg class="decor-thumb" viewBox="0 0 100 76" aria-hidden="true"><g transform="translate(50 36) scale(${item.slot==='lamp'?'.38':'.7'})">${item.slot==='lamp'?(item.kind==='none'?'<circle r="35" fill="none" stroke="#c3c8b4" stroke-width="3"/><path d="m-24 24 48-48" stroke="#c3c8b4" stroke-width="3"/>':lampArt(item)):moonCushionArt(item.color)}</g></svg>`;}
function renderBonusDecor(d){
 const lamp=decorItem(d.lamp),node=$('#roomLamp');
 node.setAttribute('transform','translate(565 326)');
 const glowY=lamp.kind==='mushroom'?24:-20;
 const glow=state.sleeping&&lamp.kind!=='none'?`<defs><radialGradient id="sleepLampGlow"><stop stop-color="#fff1bc" stop-opacity=".6"/><stop offset=".45" stop-color="#ffe6a7" stop-opacity=".28"/><stop offset="1" stop-color="#ffe6a7" stop-opacity="0"/></radialGradient></defs><g aria-hidden="true" pointer-events="none"><circle cy="${glowY}" r="145" fill="url(#sleepLampGlow)"/><ellipse cy="95" rx="117" ry="27" fill="url(#sleepLampGlow)"/><ellipse cy="${glowY}" rx="45" ry="24" fill="#fff2c2" opacity=".25"/></g>`:'';
 node.innerHTML=glow+lampArt(lamp);node.setAttribute('role','img');node.setAttribute('aria-hidden',String(lamp.kind==='none'));node.setAttribute('aria-label',state.sleeping?'자는 동안 켜진 '+lamp.name:lamp.name);node.setAttribute('data-sleep-light',String(state.sleeping&&lamp.kind!=='none'));
 const cushion=decorItem(d.cushion);if(cushion.kind==='moon')$('#extraDecor').innerHTML=moonCushionArt(cushion.color);
}
