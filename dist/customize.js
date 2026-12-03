'use strict';
const CAT_DECOR_SLOTS=['fur','outfit','head','neck','back'];
DECOR_CATEGORIES.push(['bed','잠자리','🛏'],['shelf','수납 가구','📚'],['toy','장난감','🧸'],['wallart','벽 장식','🖼'],['outfit','옷','👕'],['fur','털색','🐈']);
Object.assign(DEFAULT_DECOR,{bed:'bed-house',shelf:'shelf-none',toy:'toy-none',wallart:'art-flower',outfit:'outfit-none',fur:'fur-cheese'});
const FUR_OPTIONS=[
 {id:'cheese',name:'치즈냥',body:'#dca970',face:'#e7b77d',ear:'#dca66c',paws:'#e8bd84',belly:'#f4deaf',muzzle:'#f8e5be',stripe:'#bd894f',tail:'#ce995f',eyes:'#473d32',whisker:'#a38561',pattern:'tabby'},
 {id:'snow',name:'눈송이 화이트',body:'#e9e7df',face:'#f3f0e7',ear:'#e7e0d6',paws:'#f8f3e8',belly:'#fff8e9',muzzle:'#fff8ef',stripe:'#d6cfc0',tail:'#e1ded4',eyes:'#6f927f',whisker:'#b8ab98',pattern:'solid'},
 {id:'black',name:'밤하늘 블랙',body:'#41464b',face:'#505258',ear:'#42474d',paws:'#50535a',belly:'#66686c',muzzle:'#74716f',stripe:'#34383f',tail:'#41454c',eyes:'#c6cf8c',whisker:'#c6bda7',pattern:'solid'},
 {id:'silver',name:'실버 줄무늬',body:'#a8aeb0',face:'#bec2c0',ear:'#989fa3',paws:'#d4d4cb',belly:'#e2e1d5',muzzle:'#eae5d9',stripe:'#7b878c',tail:'#949fa4',eyes:'#59726d',whisker:'#7a8580',pattern:'tabby'},
 {id:'cocoa',name:'코코아 브라운',body:'#94715e',face:'#ab8670',ear:'#88654f',paws:'#c2a084',belly:'#dfc9a7',muzzle:'#eddbc1',stripe:'#795641',tail:'#8d6853',eyes:'#514432',whisker:'#c0a286',pattern:'tabby'},
 {id:'cream',name:'바닐라 크림',body:'#d9c5a3',face:'#ebd9b7',ear:'#d3b997',paws:'#f3e7cc',belly:'#f8efd8',muzzle:'#fff4de',stripe:'#c5aa7f',tail:'#d1b991',eyes:'#746651',whisker:'#b8a17b',pattern:'solid'},
 {id:'calico',name:'알록달록 삼색',body:'#efe7d5',face:'#f5eddb',ear:'#dfb386',paws:'#faf0dd',belly:'#fff3df',muzzle:'#fff5e3',stripe:'#bc946d',tail:'#bb8e65',eyes:'#71604a',whisker:'#a59a81',pattern:'calico'},
 {id:'tuxedo',name:'턱시도 냥',body:'#485052',face:'#535b5c',ear:'#414b4d',paws:'#f2ead9',belly:'#f3ecd9',muzzle:'#f9eedb',stripe:'#384247',tail:'#414b4d',eyes:'#b6c28c',whisker:'#d8cbb1',pattern:'tuxedo'}
];
for(const coat of FUR_OPTIONS)DECOR_ITEMS.push({id:'fur-'+coat.id,slot:'fur',kind:'coat',name:coat.name,desc:'무료 털색 · 얼굴, 몸, 발과 꼬리까지 함께 바뀌어요',price:0,color:coat.face,furPalette:coat});
DECOR_ITEMS.push(
 {id:'outfit-none',slot:'outfit',kind:'none',name:'옷 벗기',desc:'보송한 털 그대로 편안하게',price:0,color:'#ece6d5'},
 {id:'outfit-stripe',slot:'outfit',kind:'tee',name:'마린 줄무늬 티',desc:'무료 선물! 크림색 줄무늬가 있는 파란 티셔츠',price:0,color:'#95b8c8'},
 {id:'outfit-hoodie',slot:'outfit',kind:'hoodie',name:'민트 후드티',desc:'동그란 후드와 작은 끈이 달린 포근한 옷',price:35,color:'#a1bfaa'},
 {id:'outfit-dress',slot:'outfit',kind:'dress',name:'딸기 꽃 원피스',desc:'꽃 장식과 살랑거리는 분홍 치마',price:45,color:'#d9a4ae'},
 {id:'outfit-overalls',slot:'outfit',kind:'overalls',name:'구름 멜빵바지',desc:'두 개의 단추가 달린 하늘색 멜빵',price:40,color:'#91adca'},
 {id:'outfit-bee',slot:'outfit',kind:'bee',name:'꿀벌 니트',desc:'노랑과 코코아 줄무늬로 귀여운 꿀벌처럼',price:40,color:'#e4ca7d'},
 {id:'outfit-pajama',slot:'outfit',kind:'pajama',name:'복숭아 별 잠옷',desc:'작은 별과 단추가 있는 달콤한 잠옷',price:35,color:'#dcb8ad'},
 {id:'outfit-cape',slot:'outfit',kind:'cape',name:'별빛 마법사 망토',desc:'등을 감싸는 보라색 망토와 금빛 별 브로치',price:45,color:'#b0a0c7'},
 {id:'bed-house',slot:'bed',kind:'bed',name:'원목 숨숨집',desc:'처음부터 함께한 포근한 나무 집',price:0,color:'#c9b18b'},
 {id:'bed-basket',slot:'bed',kind:'basketbed',name:'라탄 바구니 침대',desc:'보송한 안감이 있는 낮은 라탄 잠자리',price:35,color:'#bda181'},
 {id:'bed-cloud',slot:'bed',kind:'cloudbed',name:'구름 방석 침대',desc:'폭신한 하늘빛 구름 안에서 낮잠',price:40,color:'#b7ced1'},
 {id:'bed-berry',slot:'bed',kind:'berrybed',name:'딸기 숨숨집',desc:'초록 잎이 달린 작은 딸기 아지트',price:65,color:'#cc9693'},
 {id:'shelf-none',slot:'shelf',kind:'none',name:'수납 가구 치우기',desc:'왼쪽 벽 앞을 넓게 비워두어요',price:0,color:'#eee9dd'},
 {id:'shelf-books',slot:'shelf',kind:'bookcase',name:'작은 원목 책장',desc:'알록달록한 책과 소품이 놓인 2단 책장',price:40,color:'#c4a685'},
 {id:'shelf-cream',slot:'shelf',kind:'bookcase',name:'바닐라 책장',desc:'크림색 선반에 다정한 책 한 권',price:40,color:'#e0d2b7'},
 {id:'shelf-rose',slot:'shelf',kind:'chest',name:'로즈 서랍장',desc:'동그란 손잡이가 달린 분홍 서랍장',price:45,color:'#cda6a7'},
 {id:'shelf-wood',slot:'shelf',kind:'chest',name:'월넛 서랍장',desc:'따뜻한 나뭇결의 작은 수납 가구',price:45,color:'#ad927d'},
 {id:'toy-none',slot:'toy',kind:'none',name:'장난감 치우기',desc:'고양이가 돌아다닐 자리를 비워두어요',price:0,color:'#eee9dd'},
 {id:'toy-tunnel',slot:'toy',kind:'tunnel',name:'민트 바스락 터널',desc:'동그란 입구가 있는 바스락 놀이 터널',price:35,color:'#a5b9ac'},
 {id:'toy-tunnel-rose',slot:'toy',kind:'tunnel',name:'피치 놀이 터널',desc:'분홍 터널 곁에서 신나게 장난쳐요',price:35,color:'#d3afa6'},
 {id:'toy-mouse',slot:'toy',kind:'mouse',name:'꼬마 생쥐 인형',desc:'작은 귀와 긴 꼬리가 달린 장난감',price:20,color:'#adb5b9'},
 {id:'toy-scratcher',slot:'toy',kind:'scratcher',name:'물결 스크래처',desc:'골판지 결이 살아 있는 작은 발톱 놀이터',price:30,color:'#bcaa8a'},
 {id:'art-flower',slot:'wallart',kind:'frame-flower',name:'봄꽃 액자',desc:'햇살을 머금은 꽃 한 송이',price:0,color:'#d2a69a'},
 {id:'art-paw',slot:'wallart',kind:'frame-paw',name:'발바닥 액자',desc:'동글동글한 앞발을 기념해요',price:20,color:'#b1bba0'},
 {id:'art-rainbow',slot:'wallart',kind:'frame-rainbow',name:'파스텔 무지개',desc:'부드러운 세 가지 색이 담긴 액자',price:25,color:'#d3b299'},
 {id:'art-night',slot:'wallart',kind:'frame-night',name:'작은 별밤 액자',desc:'푸른 밤하늘에 별이 반짝반짝',price:25,color:'#9caac2'},
 {id:'art-clock',slot:'wallart',kind:'clock',name:'고요한 벽시계',desc:'나무 테두리와 귀여운 시곗바늘',price:30,color:'#d1bb93'},
 {id:'furniture-beanbag',slot:'furniture',kind:'beanbag',name:'버터 빈백',desc:'둥글고 낮은 폭신한 휴식 자리',price:50,color:'#d9c691'},
 {id:'furniture-ottoman',slot:'furniture',kind:'ottoman',name:'구름 발받침',desc:'짧은 나무 다리가 달린 하늘색 스툴',price:45,color:'#acc4ca'},
 {id:'furniture-bench',slot:'furniture',kind:'bench',name:'창가 원목 벤치',desc:'나무 벤치 위에 푹신한 작은 방석',price:55,color:'#bca084'},
 {id:'wall-pearl',slot:'wall',name:'진주빛 벽지',desc:'부드럽고 차분한 회백색 방',price:25,color:'#e1e2dd'},
 {id:'wall-butter',slot:'wall',name:'허니 버터 벽지',desc:'햇살처럼 따뜻한 연노랑',price:25,color:'#eee2b7'},
 {id:'floor-honey',slot:'floor',name:'허니 오크',desc:'꿀빛으로 따뜻해지는 원목 바닥',price:25,color:'#d2b38a'},
 {id:'floor-white',slot:'floor',name:'화이트 워시',desc:'우유빛으로 밝게 물든 나무 바닥',price:25,color:'#e7e5db'},
 {id:'rug-mint',slot:'rug',name:'민트 라테 러그',desc:'산뜻한 민트색 바닥 쉼터',price:25,color:'#b1cbbd',palette:['#94af9e','#b1cbbd','#dbe5d3']},
 {id:'rug-cocoa',slot:'rug',name:'코코아 러그',desc:'따뜻한 초콜릿빛의 포근한 러그',price:25,color:'#c0a18e',palette:['#a38371','#c0a18e','#e2cab4']},
 {id:'curtain-honey',slot:'curtain',name:'버터 린넨 커튼',desc:'노란빛으로 감싸는 작은 창가',price:20,color:'#dfcc91'},
 {id:'curtain-pearl',slot:'curtain',name:'진주 린넨 커튼',desc:'은은한 회백색 주름 커튼',price:20,color:'#d5d8d2'}
);
function legacyOutfit(item){if(!item||item.kind==='none')return '';const c=item.color;return `<path d="M91 185q49-22 98 0l-5 45q-45 17-88 0Z" fill="${c}"/><path d="M98 203h83m-84 12h86" stroke="#fff2d8" stroke-width="6" opacity=".8"/><circle cx="140" cy="191" r="4" fill="#ead29d"/>`;}
const renderOriginalCatLook=renderCatLook;
renderCatLook=function(d){renderOriginalCatLook(d);const fur=decorItem(d.fur)?.furPalette||FUR_OPTIONS[0],map={'#e8bd81':fur.body,'#efc993':fur.face,'#f5e0b8':fur.belly,'#efcb96':fur.paws,'#f8e5c1':fur.muzzle,'#dcac6e':fur.tail};
 $('#catSvg').querySelectorAll('[fill]').forEach(n=>{if(n.closest('#catAccessories,#careFurOverlay'))return;if(!n.dataset.baseFur)n.dataset.baseFur=n.getAttribute('fill');if(map[n.dataset.baseFur])n.setAttribute('fill',map[n.dataset.baseFur]);});
 const outfit=decorItem(d.outfit),g=growthGeometry(levels());if(outfit&&outfit.kind!=='none')$('#catAccessories').insertAdjacentHTML('afterbegin',`<g transform="${g.torso}">${legacyOutfit(outfit)}</g>`);
 $('.breed').textContent=`${fur.name} · ${growthStage(levels())}`;
};
