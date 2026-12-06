'use strict';
// v125: the window frame (창틀) and the raised wall shelf (벽선반) get their own room slots, so their look can be bought.
// The frame, the sill seat and the shelf seat keep their size and place: only colours and small trims change (nooks3d.js).
DECOR_CATEGORIES.push(['sill','창틀','▦'],['wallshelf','벽선반','▭']);
Object.assign(DEFAULT_DECOR,{sill:'sill-cream',wallshelf:'wallshelf-oak'});
DECOR_ITEMS.push(
 {id:'sill-cream',slot:'sill',kind:'plain',name:'크림 원목 창틀',desc:'처음부터 있던 크림빛 창살과 원목 창턱',price:0,color:'#f3ead5',bars:'#fff0d7',sill:'#c6ae85'},
 {id:'sill-white',slot:'sill',kind:'plain',name:'화이트 코티지 창틀',desc:'새하얀 창살과 밝은 자작나무 창턱',price:30,color:'#fbf9f4',bars:'#ffffff',sill:'#e6dccb'},
 {id:'sill-walnut',slot:'sill',kind:'plain',name:'월넛 창틀',desc:'짙은 호두나무 창살로 차분한 창가',price:30,color:'#8f735d',bars:'#a4876d',sill:'#80654f'},
 {id:'sill-sage',slot:'sill',kind:'plain',name:'세이지 창틀',desc:'풀빛 창살과 따뜻한 원목 창턱',price:30,color:'#a9b89f',bars:'#c3cfb8',sill:'#c2aa82'},
 {id:'sill-flower',slot:'sill',kind:'flowerbox',name:'꽃상자 창틀',desc:'창턱 앞에 작은 꽃상자를 매달았어요',price:40,color:'#f3ead5',bars:'#fff0d7',sill:'#c6ae85'},
 {id:'sill-xmas',slot:'sill',kind:'xmas',name:'크리스마스 창틀',desc:'창 위 솔잎 가랜드와 반짝이는 전구',price:45,color:'#f3ead5',bars:'#fff0d7',sill:'#c6ae85'},
 {id:'wallshelf-oak',slot:'wallshelf',kind:'plain',name:'원목 벽선반',desc:'처음부터 있던 따뜻한 원목 선반',price:0,color:'#bea381'},
 {id:'wallshelf-white',slot:'wallshelf',kind:'bracket',name:'화이트 벽선반',desc:'하얀 판과 받침 두 개',price:30,color:'#f1ece2',trim:'#d9d1c2'},
 {id:'wallshelf-walnut',slot:'wallshelf',kind:'bracket',name:'월넛 벽선반',desc:'짙은 나무판과 금빛 받침',price:30,color:'#8d6f58',trim:'#c9a65e'},
 {id:'wallshelf-cloud',slot:'wallshelf',kind:'cloud',name:'구름 벽선반',desc:'뭉게구름이 받쳐주는 폭신한 선반',price:40,color:'#f6f3ec',trim:'#ffffff'},
 {id:'wallshelf-xmas',slot:'wallshelf',kind:'garland',name:'호랑가시 벽선반',desc:'앞쪽에 솔잎과 빨간 열매를 늘어뜨렸어요',price:40,color:'#bea381',trim:'#5c8a5c'}
);
