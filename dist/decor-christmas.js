'use strict';
// v117: Christmas room items. They use the existing room slots, so ownership, saving and the shop work unchanged.
// The fireplace takes the cabinet slot (cats rest on its mantel, warm up at the hearth); the gingerbread man is a toy.
DECOR_ITEMS.push(
 {id:'furniture-gingertower',slot:'furniture',kind:'gingertower',name:'진저브레드 캣타워',desc:'과자집 숨숨집과 캔디케인 기둥, 쿠키 발판',price:100,color:'#c8935f'},
 {id:'bed-sleigh',slot:'bed',kind:'sleighbed',name:'썰매 침대',desc:'금빛 날 위에 체크 담요를 깐 빨간 썰매',price:55,color:'#cf5e5c'},
 {id:'shelf-fireplace',slot:'shelf',kind:'fireplace',name:'벽난로',desc:'타닥타닥 장작불과 양말을 건 선반, 밤엔 더 따뜻하게 빛나요',price:60,color:'#c98a76'},
 {id:'cushion-gift',slot:'cushion',kind:'giftcushion',name:'선물상자 쿠션',desc:'금빛 리본을 납작하게 묶은 폭신한 선물상자',price:30,color:'#cf5e5c'},
 {id:'rug-snowflake',slot:'rug',kind:'snowflake',name:'눈송이 러그',desc:'하얀 눈송이가 내려앉은 겨울빛 러그',price:40,color:'#a9c8d7',palette:['#94b9cb','#a9c8d7','#fffaf0']},
 {id:'lamp-candycane',slot:'lamp',kind:'candylamp',name:'캔디케인 스탠드',desc:'빨강·하양 줄무늬 지팡이에 매단 금빛 조명',price:50,color:'#cf5e5c'},
 {id:'plant-poinsettia',slot:'plant',kind:'poinsettia',name:'포인세티아',desc:'금빛 화분에 핀 빨간 크리스마스 꽃',price:35,color:'#cf5e5c'},
 {id:'toy-gingerman',slot:'toy',kind:'gingerman',name:'진저맨 인형',desc:'아이싱 단추가 달린 쿠키 모양 삑삑 인형',price:30,color:'#c8935f'},
 {id:'wallart-wreath',slot:'wallart',kind:'wreath',name:'호랑가시 리스',desc:'빨간 열매와 리본을 단 초록 리스',price:25,color:'#5c8a5c'},
 // v121: patterned Christmas wallpapers and floors (drawn by decor-patterns3d.js; plain colour stays the fallback).
 {id:'wall-candystripe',slot:'wall',name:'캔디케인 스트라이프',desc:'크림빛 바탕에 빨강·초록 줄무늬 벽지',price:40,color:'#f2e8d6',pattern:'candystripe',accent:['#cf7a72','#8fae88']},
 {id:'wall-snowfall',slot:'wall',name:'눈 오는 밤 벽지',desc:'차분한 겨울 하늘빛에 하얀 눈송이',price:40,color:'#c9d8de',pattern:'snowflake',accent:['#fbfaf4']},
 {id:'floor-peppermint',slot:'floor',name:'페퍼민트 체크',desc:'크림과 딸기빛 나무판이 번갈아 깔린 체크 바닥',price:40,color:'#ece1cf',pattern:'check',accent:['#d59f96']},
 {id:'floor-gingerbread',slot:'floor',name:'진저브레드 우드',desc:'하얀 아이싱 선을 두른 시나몬빛 쿠키 바닥',price:40,color:'#c99a6e',pattern:'icing',accent:['#b8875c','#fbf3e6']}
);
