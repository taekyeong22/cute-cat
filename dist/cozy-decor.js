'use strict';
DECOR_ITEMS.push(
 {id:'lamp-paper',slot:'lamp',kind:'paperlamp',name:'한지 달빛 조명',desc:'종이 갓 사이로 따뜻한 빛이 번져요',price:45,color:'#ead9b6'},
 {id:'lamp-star',slot:'lamp',kind:'starlamp',name:'별사탕 스탠드',desc:'작은 별이 포근한 밤을 밝혀요',price:45,color:'#e6cc88'},
 {id:'lamp-tulip',slot:'lamp',kind:'tuliplamp',name:'튤립 무드등',desc:'분홍 꽃잎이 활짝 열린 꽃 조명',price:50,color:'#dcb1b6'},
 {id:'lamp-cube',slot:'lamp',kind:'cubelamp',name:'우유빛 큐브 조명',desc:'나무 받침 위의 작은 네모 등',price:40,color:'#e8ddbd'},
 {id:'bed-igloo',slot:'bed',kind:'igloobed',name:'몽글 이글루 숨숨집',desc:'동그란 입구 앞의 폭신한 쿠션',price:50,color:'#b9cbd0'},
 {id:'bed-suitcase',slot:'bed',kind:'suitcasebed',name:'여행 가방 침대',desc:'열어 둔 가방에 푹신한 침구를 넣었어요',price:45,color:'#bcaa96'},
 {id:'bed-moon',slot:'bed',kind:'moonbed',name:'초승달 낮잠 침대',desc:'달 모양 등받이가 감싸는 포근한 자리',price:50,color:'#d9ca93'},
 {id:'bed-hammock',slot:'bed',kind:'hammockbed',name:'살랑살랑 해먹 침대',desc:'원목 틀 사이에 걸린 낮은 해먹',price:55,color:'#b8c7a5'}
);

const ROOM_COLLECTION_ITEMS=[
 {id:'bed-cardboard',slot:'bed',kind:'cardboardbed',name:'포근한 택배 박스',desc:'펼친 박스 안에 폭신한 담요를 깔았어요',price:0,color:'#c6a17b'},
 {id:'bed-catbox',slot:'bed',kind:'catboxbed',name:'발바닥 박스 침대',desc:'발바닥 도장이 찍힌 크림색 종이 아지트',price:25,color:'#dfcdae'},
 {id:'cushion-round-peach',slot:'cushion',kind:'roundpillow',name:'복숭아 단추 쿠션',desc:'동그란 테두리와 가운데 작은 단추',price:20,color:'#dbb0a7'},
 {id:'cushion-round-mint',slot:'cushion',kind:'roundpillow',name:'민트 단추 쿠션',desc:'보송한 민트색 원형 방석',price:20,color:'#aac3b4'},
 {id:'cushion-daisy',slot:'cushion',kind:'daisypillow',name:'데이지 꽃 쿠션',desc:'크림 꽃잎 사이 노란 꽃심이 폭신해요',price:30,color:'#eee3cb'},
 {id:'cushion-heart',slot:'cushion',kind:'heartpillow',name:'딸기 하트 쿠션',desc:'볼록하고 둥근 하트 모양 방석',price:30,color:'#d8a4ad'},
 {id:'cushion-bolster',slot:'cushion',kind:'bolsterpillow',name:'라벤더 캔디 쿠션',desc:'양옆에 작은 매듭이 달린 긴 쿠션',price:25,color:'#bdb1cf'},
 {id:'plant-monstera',slot:'plant',kind:'monstera',name:'작은 몬스테라',desc:'갈라진 넓은 잎이 시원하게 펼쳐져요',price:35,color:'#8fa784'},
 {id:'plant-palm',slot:'plant',kind:'palm',name:'야자나무 화분',desc:'가느다란 줄기 위로 잎이 부채처럼 퍼져요',price:40,color:'#9db58b'},
 {id:'plant-bonsai',slot:'plant',kind:'bonsai',name:'동글동글 분재',desc:'낮은 도자기 화분 속 작은 나무',price:45,color:'#92a581'},
 {id:'plant-succulent',slot:'plant',kind:'succulent',name:'로제트 다육이',desc:'통통한 잎과 작은 자갈이 있는 화분',price:25,color:'#a7bdab'},
 {id:'curtain-stripe-peach',slot:'curtain',kind:'stripedcurtain',name:'복숭아 줄무늬 커튼',desc:'크림색 세로 줄이 들어간 산뜻한 커튼',price:25,color:'#d9b2a2'},
 {id:'curtain-stripe-sage',slot:'curtain',kind:'stripedcurtain',name:'세이지 줄무늬 커튼',desc:'연초록과 크림색 줄무늬가 번갈아 보여요',price:25,color:'#b1bfa5'},
 {id:'curtain-gingham-sky',slot:'curtain',kind:'ginghamcurtain',name:'하늘 깅엄체크 커튼',desc:'작은 네모 체크가 있는 하늘색 커튼',price:30,color:'#adc5ce'},
 {id:'curtain-gingham-rose',slot:'curtain',kind:'ginghamcurtain',name:'로즈 깅엄체크 커튼',desc:'따뜻한 장밋빛의 네모 체크 커튼',price:30,color:'#d2afb5'},
 {id:'curtain-sheer',slot:'curtain',kind:'sheercurtain',name:'햇살 쉬폰 커튼',desc:'창가 빛이 살짝 비치는 얇은 아이보리 원단',price:30,color:'#f0e8d6'},
 {id:'curtain-scallop',slot:'curtain',kind:'scallopcurtain',name:'라일락 레이스 커튼',desc:'둥근 레이스와 작은 술 장식이 달렸어요',price:35,color:'#c4b6d0'},
 {id:'toy-feather',slot:'toy',kind:'featherball',name:'살랑 깃털 공',desc:'공 위의 깃털이 앞발을 따라 살랑거려요',price:25,color:'#b6c6b4'},
 {id:'toy-rattle',slot:'toy',kind:'rattleball',name:'딸랑 방울 공',desc:'동그란 테두리와 작은 방울이 있는 공',price:25,color:'#d3bb8d'},
 {id:'toy-bunny',slot:'toy',kind:'kickerbunny',name:'토끼 킥 인형',desc:'길쭉한 몸과 보송한 귀를 가진 인형',price:30,color:'#c9b4c8'},
 {id:'toy-feather-peach',slot:'toy',kind:'featherball',name:'복숭아 깃털 공',desc:'살구색 공에 크림색 깃털이 달렸어요',price:25,color:'#ddb29e'},
 {id:'shelf-rattan',slot:'shelf',kind:'rattancabinet',name:'라탄 문 수납장',desc:'짜임이 있는 두 개의 문과 작은 손잡이',price:50,color:'#c6b08b'},
 {id:'shelf-cubby',slot:'shelf',kind:'cubbycabinet',name:'네 칸 소품 책장',desc:'바구니와 작은 책을 네 칸에 정리해요',price:50,color:'#bac2ae'},
 {id:'shelf-glass',slot:'shelf',kind:'glasscabinet',name:'유리문 찻장',desc:'유리문 너머 컵과 접시가 보이는 수납장',price:55,color:'#c9b7a0'},
 {id:'shelf-rattan-cream',slot:'shelf',kind:'rattancabinet',name:'크림 라탄 수납장',desc:'밝은 나무 테두리와 따뜻한 라탄 문',price:50,color:'#dfd1b8'},
 {id:'ornament-hearts',slot:'ornament',kind:'heartmobile',name:'하트 리본 가랜드',desc:'분홍 하트와 작은 리본이 나란히 매달려요',price:30,color:'#d2a3ae'},
 {id:'ornament-hearts-peach',slot:'ornament',kind:'heartmobile',name:'살구 하트 가랜드',desc:'살구와 크림색 하트가 어우러진 장식',price:30,color:'#d9b29d'},
 {id:'ornament-leaves',slot:'ornament',kind:'leafgarland',name:'초록 잎사귀 가랜드',desc:'가는 줄기마다 작은 잎이 달린 초록 장식',price:35,color:'#a8b795'},
 {id:'ornament-macrame',slot:'ornament',kind:'macrame',name:'크림 매듭 모빌',desc:'나무 봉에 엮은 마름모 매듭과 부드러운 술',price:40,color:'#e4d7b9'}
];
DECOR_ITEMS.push(...ROOM_COLLECTION_ITEMS);
