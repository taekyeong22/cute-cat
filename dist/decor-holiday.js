'use strict';
// v108: face accessories (sunglasses, pin), holiday hats and full-body suits, a Christmas tree lamp and wall decoration.
// Items share the studio's preview, ownership and saved wardrobe; the new face slot defaults to bare for old saves.
CAT_DECOR_SLOTS.push('face');
DECOR_CATEGORIES.push(['face','얼굴 장식','🕶']);
DEFAULT_DECOR.face='face-none';
DECOR_ITEMS.push(
 {id:'face-none',slot:'face',kind:'none',name:'얼굴 장식 벗기',desc:'말간 얼굴 그대로',price:0,color:'#eee9dc'},
 {id:'face-sunglasses',slot:'face',kind:'sunglasses',name:'기본 선글라스',desc:'동그란 검정 렌즈로 멋지게',price:30,color:'#3f3b3d'},
 {id:'face-heartglasses',slot:'face',kind:'heartglasses',name:'하트 선글라스',desc:'분홍 하트 렌즈로 세상이 사랑스러워요',price:35,color:'#e48fa4'},
 {id:'face-pin',slot:'face',kind:'pin',name:'하트 똑딱핀',desc:'이마 옆에 콕 꽂은 작은 하트 핀',price:20,color:'#e7a3b0'},
 {id:'head-dino',slot:'head',kind:'dinohat',name:'공룡 모자',desc:'등줄기 가시가 쪼르륵 달린 초록 공룡',price:40,color:'#9fc08f'},
 {id:'head-strawberry',slot:'head',kind:'berryhat',name:'딸기 모자',desc:'초록 꼭지와 씨앗이 콕콕 박힌 딸기',price:35,color:'#e08a8c'},
 {id:'head-bunny',slot:'head',kind:'bunnyhat',name:'토끼 모자',desc:'쫑긋 선 귀와 보송한 방울이 달린 털모자',price:40,color:'#f3ede4'},
 {id:'head-tree',slot:'head',kind:'treehat',name:'트리 모자',desc:'반짝 별과 오너먼트가 달린 트리',price:45,color:'#7fa77c'},
 {id:'head-santa',slot:'head',kind:'santahat',name:'산타 모자',desc:'하얀 털 테두리와 폭신한 방울',price:40,color:'#d0605f'},
 {id:'head-elf',slot:'head',kind:'elfhat',name:'산타 요정 모자',desc:'끝에 금방울이 달린 길쭉한 요정 모자',price:40,color:'#7fae7d'},
 {id:'outfit-santa',slot:'outfit',kind:'santasuit',name:'산타 전신옷',desc:'하얀 털 장식과 검정 벨트의 빨간 전신옷',price:60,color:'#cf5e5c'},
 {id:'outfit-tree',slot:'outfit',kind:'treesuit',name:'트리 전신옷',desc:'가랜드와 오너먼트를 두른 초록 전신옷',price:60,color:'#6f9e6e'},
 {id:'outfit-elf',slot:'outfit',kind:'elfsuit',name:'산타 요정 옷',desc:'빨간 뾰족 깃과 금방울이 달린 요정 옷',price:55,color:'#7aa97a'},
 {id:'lamp-xmastree',slot:'lamp',kind:'xmastree',name:'크리스마스 트리',desc:'꼬마전구와 별이 반짝이는 트리 조명',price:70,color:'#6d9b6b'},
 {id:'ornament-xmas',slot:'ornament',kind:'xmasgarland',name:'크리스마스 장식',desc:'전나무 가랜드에 리스·방울·리본을 달았어요',price:50,color:'#6f9c6c'}
);
// 2D fallbacks for the shop card when 3D thumbnails are unavailable.
(function(){const base=newAccessoryArt;newAccessoryArt=function(item){const c=item.color,k=item.kind;
 if(k==='sunglasses')return `<g fill="${c}"><ellipse cx="108" cy="122" rx="25" ry="21"/><ellipse cx="174" cy="122" rx="25" ry="21"/></g><path d="M133 118q8-6 16 0" stroke="${c}" stroke-width="5" fill="none"/><path d="M98 112l10-6m56 6 10-6" stroke="#fff" stroke-width="4" opacity=".5"/>`;
 if(k==='heartglasses')return `<g fill="${c}" stroke="#b35f74" stroke-width="3"><path d="M108 143l-24-24q-10-13 4-21 12-5 20 7 8-12 20-7 14 8 4 21Z"/><path d="M174 143l-24-24q-10-13 4-21 12-5 20 7 8-12 20-7 14 8 4 21Z"/></g><path d="M132 118h18" stroke="#b35f74" stroke-width="5"/>`;
 if(k==='pin')return `<path d="M170 84h40" stroke="#d8c08a" stroke-width="6"/><path d="M196 96l-16-16q-7-9 3-14 8-3 13 5 5-8 13-5 10 5 3 14Z" fill="${c}"/>`;
 if(k==='santahat'||k==='elfhat'||k==='treehat')return `<path d="M96 62q30-76 92-40l-6 40Z" fill="${c}"/><ellipse cx="140" cy="62" rx="50" ry="11" fill="${k==='elfhat'?'#cf6d69':k==='treehat'?'#8b6b4f':'#f6efe6'}"/><circle cx="190" cy="24" r="12" fill="${k==='elfhat'?'#e4c46f':k==='treehat'?'#f0d27d':'#f6efe6'}"/>`;
 if(k==='dinohat'||k==='berryhat'||k==='bunnyhat')return `<path d="M90 70q2-56 50-56t50 56Z" fill="${c}"/>${k==='dinohat'?'<path d="m118 20 8-16 8 14m6 0 9-16 7 17" fill="#d9e6b8"/>':k==='berryhat'?'<path d="m122 18 18-14 18 14-18 6Z" fill="#8fb27a"/><g fill="#f4dc8e"><circle cx="118" cy="44" r="3"/><circle cx="150" cy="36" r="3"/><circle cx="166" cy="54" r="3"/></g>':'<ellipse cx="118" cy="4" rx="11" ry="30" fill="#f3ede4"/><ellipse cx="162" cy="4" rx="11" ry="30" fill="#f3ede4"/>'}`;
 return base(item);};})();
