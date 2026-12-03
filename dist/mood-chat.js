'use strict';
const STATUS_META=[['full','포만감','bowl','#c8b083'],['joy','행복도','heart','#c7a29b'],['clean','청결도','brush','#a9bbbd'],['energy','에너지','moon','#b7bf8e']];
let statDisplay=null,lastStatPaint=0;
function renderStats(){
 if(!statDisplay){statDisplay={};for(const [key]of STATUS_META)statDisplay[key]=clamp(state[key]);$('#stats').innerHTML=STATUS_META.map(([key,label,icon,color])=>`<div class="stat"><div class="stat-label"><span><svg><use href="#i-${icon}"/></svg>${label}</span><b><span id="stat-${key}-number"></span><span class="stat-total"> / 100</span></b></div><div id="stat-${key}-range" class="stat-track" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100"><div id="stat-${key}-fill" style="background:${color}"></div></div></div>`).join('');lastStatPaint=Date.now();paintStats(lastStatPaint);}
}
function paintStats(now=Date.now()){
 if(!statDisplay)return;const elapsed=Math.max(0,Math.min(300,now-lastStatPaint)),factor=1-Math.exp(-elapsed/1000);lastStatPaint=now;
 for(const [key] of STATUS_META){const target=clamp(state[key]),difference=target-statDisplay[key];statDisplay[key]=Math.abs(difference)<.08?target:statDisplay[key]+difference*factor;const value=Math.round(statDisplay[key]);$(`#stat-${key}-number`).textContent=String(value);$(`#stat-${key}-fill`).style.width=`${statDisplay[key].toFixed(2)}%`;$(`#stat-${key}-range`).setAttribute('aria-valuenow',value);}
 renderEmotion();
}
function catNeeds(){return STATUS_META.map(([key,label])=>({key,label,value:state[key]})).filter(n=>n.value<=30).sort((a,b)=>a.value-b.value);}
function needSentence(key){return {full:'배가 고파서 밥이 먹고 싶다냥. 오늘의 밥을 골라 밥 주기를 눌러줄래?',joy:'조금 심심하고 쓸쓸하다냥. 머리를 살살 쓰다듬거나 같이 놀아줄래?',clean:state.litter?.waste.length?`화장실에 치울 똥이 ${state.litter.waste.length}개 남았다냥. 감자캐기로 깨끗하게 해줄래?`:'털이 엉켜서 조금 불편하다냥. 빗으로 천천히 풀어줄래?',energy:'많이 졸리고 기운이 없다냥. 먼저 포근하게 낮잠을 자고 싶어.'}[key];}
let moodSpeechKey='',speechUntil=0;
function currentMoodSpeech(){
 const need=catNeeds()[0],key=need?.key,critical=!!need&&need.value<=15;
 const dirt=state.litter?.waste.length||0,teeth=state.dental?.spots?.some(s=>s.progress<1);
 const cause=key==='clean'?(dirt?'litter-'+dirt:teeth?'teeth':'fur'):'';
 let text;
 if(state.sleeping){
  text=!need||key==='energy'?'쿨쿨… 포근하게 쉬면서 기운을 채우는 중…':key==='full'?'쿨쿨… 일어나면 맛있는 밥을 먹고 싶다냥…':key==='joy'?'쿨쿨… 일어나면 집사랑 놀고 싶다냥…':dirt?'쿨쿨… 화장실을 치워주면 좋겠다냥…':'쿨쿨… 일어나면 보송하게 돌봐줘냥…';
 }else if(key==='full'&&state.meal){text='냠냠… 배가 고팠는데 집사가 밥을 줬다냥 ♡';}
 else if(!need){text=state.meal?'냠냠… 맛있게 먹고 있다냥 ♡':'너랑 있으니까 좋다, 냥 ♡';}
 else if(key==='full'){text=critical?'꼬르륵… 많이 배고프다냥. 밥 좀 줄래…?':'배가 고프다냥… 맛있는 밥을 줄래?';}
 else if(key==='joy'){text=critical?'집사… 많이 외롭다냥. 나랑 같이 있어줄래?':'조금 심심하고 쓸쓸하다냥… 쓰다듬거나 같이 놀아줘 ♡';}
 else if(key==='clean'){text=dirt?`화장실에 똥이 ${dirt}개 남았다냥… 감자캐기로 치워줄래?`:teeth?'이에 이물질이 남아 불편하다냥… 치카치카 해줄래?':'털이 엉켜 불편하다냥… 빗으로 살살 풀어줄래?';}
 else{text=critical?'기운이 없고 많이 졸리다냥… 숨숨집에서 재워줄래?':'하암… 조금 피곤하다냥. 포근하게 낮잠 자고 싶어…';}
 return {key:`${state.sleeping?'sleep':state.meal?'meal':'awake'}:${key||'ok'}:${critical}:${cause}`,text};
}
function syncMoodSpeech(force=false){
 const mood=currentMoodSpeech(),changed=mood.key!==moodSpeechKey;
 moodSpeechKey=mood.key;
 if(!force&&(!changed||Date.now()<speechUntil))return;
 say(mood.text);
}
function renderEmotion(){
 syncMoodSpeech();
 const needs=catNeeds(),sad=needs.length>0,critical=sad&&needs[0].value<=15;$('#catSvg').classList.toggle('is-sad',sad);$('#catSvg').classList.toggle('is-critical',critical);$('#catSvg').setAttribute('data-emotion',sad?'sad':'content');$('#catSvg').setAttribute('aria-label',`${state.name}, 레벨 ${levels()} ${growthStage(levels())}${sad?`, ${needs.map(n=>n.label).join('·')}이 낮아 슬픈 표정`:''}`);
 if(sad){$('#condition').textContent=critical?'많이 신경 써주세요':'관심이 필요해요';$('#catNote').textContent=`“${needSentence(needs[0].key)}”`;}else{const average=STATUS_META.reduce((sum,[key])=>sum+state[key],0)/4;$('#condition').textContent=average>65?'아주 좋아요':'편안해요';$('#catNote').textContent=state.sleeping?'“포근하게 쉬고 있다냥…”':'“집사 곁이라 마음이 편안하다냥 ♡”';}
}
function chatPick(intent,options){let pool=options.filter(s=>s!==state.chatMemory.lastReply);const text=(pool.length?pool:options)[Math.floor(Math.random()*(pool.length||options.length))];state.chatMemory.lastIntent=intent;state.chatMemory.lastReply=text;return text;}
function catReply(message){
 const text=message.trim().replace(/\s/g,''),m=state.chatMemory,needs=catNeeds(),worst=needs[0],waste=state.litter?.waste.length||0;const choose=(intent,...options)=>chatPick(intent,options);let match;
 if(/내이름|나의이름|이름기억|네이름|너이름|누구야/.test(text))return legacyCatReply(message);

 if(/내가뭘좋아|내가좋아하는|좋아하는거기억/.test(text))return m.ownerLikes?choose('likes',`집사는 ${m.ownerLikes}을(를) 좋아한다고 했지! 기억한다냥 ♡`):choose('likes','아직 집사 취향을 못 들었다냥. “나는 산책을 좋아해”처럼 알려줄래?');
 if((match=message.match(/(?:내가|나는)\s*(.{1,15}?)\s*(?:을|를)?\s*좋아해/))){m.ownerLikes=match[1].replace(/[을를]$/,'');return choose('likes',`${m.ownerLikes}을(를) 좋아하는구냥! 다음에도 기억해둘게. 나는 햇살이랑 집사 손길을 좋아해 ♡`);}
 if(/^(응|웅|그래|좋아|알겠어|해줄게|그럴게|오케이)[.!?~♡]*$/.test(text)){
  if(m.lastIntent==='food')return choose('food','고맙다냥! 메뉴를 고르고 밥 주기를 누르면 기다리고 있을게.','밥그릇 앞에 얌전히 앉아서 기다릴게냥 ♡');
  if(m.lastIntent==='litter')return choose('litter',waste?`감자캐기에서 ${waste}개를 집어 휴지통에 버려주면 돼냥. 내가 옆에서 기다릴게!`:'화장실은 지금 깨끗해. 고마운 마음만 받을게냥 ♡');
  if(m.lastIntent==='sleep')return choose('sleep','재우기를 눌러주면 숨숨집에서 포근하게 잘게냥. 집사도 잠깐 쉬어.');
  if(m.lastIntent==='comfort')return choose('comfort','응, 천천히 이야기해도 돼. 내가 발을 가지런히 모으고 듣고 있을게냥.','말하고 싶을 때 들려줘. 지금은 같이 조용히 있어도 좋아냥.');
  return choose('agree','좋다냥! 집사랑 함께라면 작은 일도 즐거워 ♡','응응, 꼬리 살랑살랑! 그다음 이야기도 들려줘냥.');
 }
 if(/^(아니|아냐|싫어|안할래)[.!?~]*$/.test(text))return choose('no','알겠다냥. 지금은 쉬어도 괜찮아. 다른 이야기를 해볼까?','그럼 다른 걸 해보자냥. 집사는 뭘 하고 싶어?');
 if(/왜.*(슬|울|기운|표정)|슬퍼보|표정.*(왜|안좋)|무슨일|어디불편|너.*슬퍼|고양이.*슬퍼|^(슬퍼|우울해|피곤해)[?？]+$/.test(text))return choose('condition',worst?needSentence(worst.key):'지금은 특별히 불편한 곳 없어냥. 집사가 말을 걸어줘서 마음이 포근해 ♡');
 if(/뭐필요|원하는|뭘해줄|뭐해줄|상태|건강|괜찮아/.test(text))return choose(worst?worst.key==='full'?'food':worst.key==='clean'?'litter':worst.key==='energy'?'sleep':'condition':'condition',worst?needSentence(worst.key):'배도 적당히 부르고 기운도 괜찮아냥. 오늘은 창가에 앉거나 같이 놀고 싶어!');
 if(/화장실|감자|똥|모래|치웠|청소/.test(text))return waste?choose('litter',`화장실에 ${waste}개가 남아 있어냥. 감자캐기에서 삽으로 집어 휴지통에 버려줘.`,`모래가 조금 불편하다냥. 남은 ${waste}개를 모두 치우면 청결도가 회복돼!`):choose('litter','화장실이 보송보송하다냥! 덕분에 발바닥이 기분 좋아 ♡','지금은 치울 똥이 없냥. 깨끗하게 돌봐줘서 고마워!');
 if(/^(나|저|집사).*(밥먹었|배불러|맛있었)/.test(text))return choose('owner-food','집사도 든든하게 먹었구냥! 이제 편한 자리에 앉아 잠깐 쉬어.','잘 챙겨 먹었다니 좋다냥. 식사 후에는 느긋하게 같이 쉬자 ♡');
 if(/생선잡기|기억력|짝맞추기|타이밍낚시/.test(text))return state.energy<12?choose('play','기운이 부족해서 먼저 낮잠을 자고 싶다냥.'):choose('play','좋다냥! 놀아주기에서 그 게임을 골라봐. 집사랑 같이 하면 더 즐거워 ♡','게임을 끝까지 하면 코인도 받을 수 있다냥. 준비되면 같이 놀자!');
 if(/밥|배고|간식|먹|생선|사료|캔/.test(text)){
  if(state.meal)return choose('food',`${FOODS.find(f=>f.id===state.meal.type)?.name||'밥'}을 냠냠 먹고 있어냥. 한 입씩 천천히 먹을게!`,'식사 중이라 볼이 빵빵해냥. 밥그릇도 조금씩 비고 있지? ♡');
  if(state.full<=30)return choose('food',needSentence('full'),'꼬르륵… 밥그릇을 바라보고 있었다냥. 집사가 주는 한 끼가 기다려져.');
  return state.full>=85?choose('food','지금은 배가 빵빵해냥. 조금 쉬었다 먹자. 집사도 밥 챙겨 먹었어?','맛있게 먹어서 든든하다냥. 이제 소파에서 잠깐 쉬고 싶어.'):choose('food','오늘은 바삭 사료도 좋고 촉촉 캔도 좋다냥. 집사가 메뉴를 골라줄래?','생선은 언제 들어도 귀가 쫑긋해져냥! 배고파지면 꼭 알려줄게.');
 }
 if(/자자|잠|졸|잘자|피곤해보|기운없/.test(text))return state.sleeping?choose('sleep','쿨쿨… 지금 숨숨집에서 꿈나라 여행 중이다냥… zZ','눈은 감고 있지만 집사 목소리는 포근하게 들려냥. 잘 자…'):state.energy<=30?choose('sleep',needSentence('energy'),'신나게 놀았더니 발에 힘이 빠졌냥. 잠깐 낮잠을 재워주면 다시 기운이 날 거야.'):choose('sleep','아직은 눈이 말똥말똥해냥. 집사가 졸리면 옆에서 같이 쉬어도 좋아!','잠들기 전에 머리 한 번만 살살 쓰다듬어줄래냥?');
 if(/빗|엉킨|털|더러|씻/.test(text))return choose('groom',state.clean<=30?needSentence('clean'):'털결이 제법 보송하다냥. 빗질할 땐 갈색 털뭉치를 천천히 쓸어줘.',careMode==='brush'?'지금 빗질해주고 있구냥. 엉킨 곳을 조금씩 풀어주니 시원해 ♡':'빗질 버튼을 누르면 가까이서 돌볼 수 있어냥. 한 뭉치씩 느긋하게 해줘.');
 if(/쓰담|쓰다듬|머리|골골|안아/.test(text))return choose('pet',careMode==='pet'?'지금 손길이 참 따뜻해냥. 이마를 살살 쓸어주면 골골송이 나와 ♡':'쓰다듬기를 누르고 내 이마를 천천히 쓸어줘냥. 나는 다정한 손길을 좋아해.',state.joy<=30?'조금 외로웠는데 손길을 건네준다니 기쁘다냥. 천천히 함께 있어줘.':'머리 위가 제일 좋다냥. 귀 사이를 살살… 골골골 ♡');
 if(/소파|캣타워|쿠션|텐트|가구|창가|창문|뭐하고있|뭐해/.test(text)){if(state.sleeping)return choose('sleep','지금은 숨숨집에서 포근하게 자고 있다냥… 쿨쿨.');if(state.meal)return choose('food','지금은 밥그릇 앞에서 한 입씩 천천히 먹는 중이다냥!');if(roomMovement)return choose('room',`지금은 ${roomMovement.name}. 집사도 내 옆에 와볼래?`,`사뿐사뿐 이동해서 ${roomMovement.name}. 창밖 구경도 좋다냥!`);return choose('room','지금은 방에서 느긋하게 쉬고 있다냥. 가구를 직접 누르면 그쪽으로 갈게!',`우리 방의 ${decorItem(state.decor.furniture).name}이 좋아냥. 창문을 누르면 바깥 구경도 할 수 있어.`);}
 if(/레벨|성장|어른|아기|몇살/.test(text))return choose('growth',levels()===50?'레벨 50! 이제 어른 고양이로 다 자랐다냥. 그래도 집사 손길은 계속 좋아 ♡':`지금은 레벨 ${levels()} ${growthStage(levels())}야. 다음 레벨까지 친밀도 ${growthProgress().required-Math.floor(growthProgress().current)}만큼 남았어냥!`,levels()<10?'아직은 작은 아기지만, 매일 조금씩 자라고 있어냥. 오늘도 같이 있어줘 ♡':`몸집이 조금씩 커지고 있어냥. 레벨 50이 되면 어른 고양이가 돼!`);
 if(/코인|돈|몇냥|상점/.test(text))return choose('coins',`지금 ${state.coins.toLocaleString('ko-KR')} 냥을 모았어! 미니게임을 끝내거나 오늘의 약속을 지키면 더 모을 수 있어냥.`,'꾸미기에서 사기 전에 방에 미리 놓아볼 수 있어냥. 집사 취향으로 골라줘!');
 if(/모자|리본|옷|꾸미|왕관|보닛|날개|선글라스|안경|핀/.test(text)){const outfit=['head','neck','back','face'].map(slot=>decorItem(state.decor[slot])).filter(i=>i.kind!=='none');return choose('outfit',outfit.length?`지금 ${outfit.map(i=>i.name).join(', ')}을(를) 하고 있어냥. 집사가 골라줘서 더 좋아 ♡`:'지금은 보송한 털 그대로야. 고양이 꾸미기에서 리본이나 모자를 골라줄래?',`방에는 ${decorItem(state.decor.rug).name}이 깔려 있어냥. 색을 바꿔보는 것도 재밌겠어!`);}
 if(/놀|게임|낚시|공놀이|카드/.test(text))return state.energy<12?choose('play','놀고 싶지만 기운이 부족하다냥. 먼저 낮잠으로 에너지를 채우자.'):state.energy<=30?choose('play','조금 피곤해냥. 잠깐 쉬고 나서 같이 놀면 더 즐거울 거야.'):choose('play','생선 잡기는 바구니를 움직여야 해냥. 가시는 꼭 피해줘!','기억력 카드는 같은 그림 두 장을 찾으면 된다냥. 집사 기억력 보여줘!','타이밍 낚시는 초록 구간에서 당겨봐냥. 서두르지 않아도 돼!','통통 공놀이도 좋다냥. 잡은 공만큼 코인이 쌓여!');
 if(/힘들|슬퍼|우울|속상|지쳤|피곤|스트레스|외로|걱정/.test(text))return choose('comfort','오늘 많이 지쳤구냥. 내 옆에 잠깐 앉아도 좋아. 어떤 일이 있었어?','지금 당장 답을 찾지 않아도 돼냥. 따뜻한 햇살 자리를 반쪽 내어줄게.','속상한 날에는 숨을 한 번 고르고 천천히 말해줘. 내가 귀를 쫑긋하고 들을게냥.');
 if(/출근|일하러|회사|일해야/.test(text)&&!/퇴근|다녀왔|집에왔/.test(text))return choose('work','집사 오늘도 일하러 가는구냥. 물 한 모금 챙겨 마시고, 쉬는 시간도 잊지 마!','할 일이 많아도 하나씩 해보자냥. 나는 창가에서 느긋하게 기다릴게.');
 if(/퇴근|집에왔|다녀왔|돌아왔/.test(text))return choose('welcome','어서 와, 집사! 오늘도 수고했어. 꼬리를 살랑살랑 흔들며 반겨줄게냥 ♡','집사 발소리다! 가방 내려놓고 잠깐 편하게 쉬어냥. 오늘 어땠어?');
 if(/공부|시험|자격증|합격/.test(text))return choose('study','공부하는구냥! 어려운 부분은 작게 나눠서 하나씩 해보자. 쉬는 시간에는 내 머리도 쓰다듬어줘 ♡','집중한 만큼 눈도 쉬어줘냥. 나는 조용히 옆자리를 지킬게.');
 if(/사랑|좋아해|귀여|예쁘|이쁘|보고싶/.test(text))return choose('love',`나도 ${m.ownerName?m.ownerName+' 집사':'집사'}가 좋아냥. 오늘도 이렇게 시간을 보내줘서 고마워 ♡`,'그 말을 들으니 꼬리가 저절로 살랑살랑해냥. 골골송 한 곡 들려줄까?','내 볼이 복숭아색이 됐냥… 집사 덕분에 따뜻한 하루야 ♡');
 if(/고마|감사|미안|사과/.test(text))return choose('thanks','마음을 전해줘서 고맙다냥. 오늘도 조금씩 같이 지내면 돼 ♡','괜찮아냥. 다정하게 말 걸어주는 지금이 좋아.');
 if(/기분|행복|잘지내|화났|^(오늘은|지금은|오늘|지금)?어때[?？!]*$/.test(text))return worst?choose('condition',needSentence(worst.key),`조금 ${worst.key==='energy'?'졸리고':worst.key==='full'?'배가 고프고':worst.key==='clean'?'불편하고':'심심하고'} 시무룩해냥. 그래도 집사가 물어봐줘서 고마워.`):choose('condition','지금은 햇살에 말린 이불처럼 포근한 기분이다냥! 집사는 어땠어?','배도 마음도 편안해냥. 오늘은 창가 구경을 하고 싶어.');
 if(/안녕|반가|좋은아침|잘잤/.test(text)){if(state.sleeping)return choose('greeting','쿨쿨… 집사 왔구냥. 아직 포근하게 자고 있어…','눈은 감고 있지만 집사 목소리는 들린다냥. 조금만 더 잘게…');return choose('greeting',state.sleeping?'쿨쿨… 집사 왔구냥. 나는 지금 눈을 반쯤 감고 있어…':worst?`반갑다냥! 그런데 ${needSentence(worst.key)}`:`반갑다냥${m.ownerName?', '+m.ownerName+' 집사':''}! 오늘도 포근한 하루 보내자 ♡`,'집사 왔다! 나는 방을 살펴보고 있었어. 오늘은 무슨 이야기를 들려줄래냥?');}
 if(/약속|미션|보상|할일/.test(text))return choose('quest',`오늘의 약속은 ${dailyMissionRows().map(m=>m.label+' '+m.count+'/'+m.target).join(', ')}이다냥!`);
 if(/취미|뭐좋아|좋아하는/.test(text))return choose('likes','햇살 좋은 창가, 폭신한 쿠션, 집사의 다정한 손길! 그리고 생선도 좋아냥.','창밖 구경하다 졸고, 실뭉치랑 놀다가 쉬는 게 내 취미다냥. 집사는 뭘 좋아해?');
 if(/날씨|비와|눈와|추워|더워/.test(text))return choose('weather',weatherChatReply());
 if(/배불러|맛있었|밥먹었/.test(text))return choose('food','집사도 든든하게 먹었구냥! 이제 편한 자리에 앉아 잠깐 쉬어.');
 if(/왜|어떻게|뭐야|무엇/.test(text)&&m.lastIntent==='condition'&&worst)return choose('condition',needSentence(worst.key));
 if(m.lastIntent==='comfort')return choose('comfort','그런 일이 있었구냥. 그때 집사 마음은 어땠어? 천천히 말해줘.','응, 듣고 있어냥. 더 이야기하고 싶으면 옆에서 같이 있어줄게.');
 const previous=m.topic;m.topic=message.slice(0,60);return choose('smalltalk',previous?`아까 “${previous.slice(0,24)}”라고 이야기해줬지. 지금 해준 말도 궁금하다냥. 조금 더 들려줄래?`:'귀가 쫑긋! 집사 이야기를 더 듣고 싶다냥. 오늘 있었던 일을 들려줄래?','그랬구냥. 말해줘서 고마워. 그중에 집사 마음에 가장 남은 건 뭐야?','나는 복잡한 이야기는 잘 모르지만, 집사 말을 들으며 옆에서 쉬는 건 좋아해냥 ♡');
}
document.addEventListener('DOMContentLoaded',()=>{renderStats();setInterval(()=>{if(document.visibilityState!=='hidden')paintStats(Date.now());},80);});
