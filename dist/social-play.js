'use strict';
const MINI_GAMES=[
 {id:'ball',icon:'🧶',name:'통통 공놀이',desc:'15초 안에 공 10개를 잡아요!',time:'15초 · 목표 10개',reward:'기본 10 냥 + 목표 달성 40 냥'},
 {id:'catch',icon:'🐟',name:'우당탕 생선 잡기',desc:'바구니로 생선 받고 가시는 피하기',time:'20초',reward:'기본 10 냥 + 잡은 생선 × 4 냥'},
 {id:'memory',icon:'🃏',name:'냥냥 기억력 카드',desc:'같은 그림의 짝을 찾아요',time:'45초',reward:'기본 10 냥 + 찾은 짝 × 6 냥'},
 {id:'fishing',icon:'🎣',name:'두근두근 타이밍 낚시',desc:'초록 구간에서 낚싯대를 당겨요',time:'25초 · 5회',reward:'기본 10 냥 + 성공 횟수 × 8 냥'}
];
const MINI_GAME_BASE_REWARD=10;
let miniSession=null,miniSerial=0;
// Safari sends its own pinch events; ignore them while a mini game is on screen.
for(const type of ['gesturestart','gesturechange'])document.addEventListener(type,e=>{if(document.querySelector('#modal[open] .game-info'))e.preventDefault();},{passive:false});
function gameCardHTML(){return MINI_GAMES.map(g=>`<button class="game-card" type="button" data-game="${g.id}"><span class="game-card-icon">${g.icon}</span><b>${g.name}</b><span>${g.desc}</span><small>${g.time} <i>· ${g.reward}</i></small></button>`).join('');}
function canPlayGame(){progress();if(state.meal){toast('밥을 다 먹은 뒤에 놀아주세요.');return false;}if(!awake())return false;if(state.energy<12){toast('에너지가 12 이상 필요해요. 포근한 낮잠을 재워주세요.');return false;}return true;}
function openGameHub(){stopMiniGame();stopCareMode();if(!canPlayGame())return;sound('play');openModal('오늘은 뭐 하고 놀까?',`<p class="modal-copy">${MINI_GAMES.length}가지 놀이 중 하나를 골라요. 완료하면 코인과 친밀도가 쌓여요!</p><div class="game-cards hub-cards">${gameCardHTML()}</div><p class="playground-note">시작 전에는 에너지가 줄지 않아요. 중간에 닫으면 보상을 받지 못해요.</p>`);}
function launchMiniGame(id){if(!MINI_GAMES.some(g=>g.id===id)||!canPlayGame())return;stopCareMode();stopMiniGame();if(gameTimer){clearInterval(gameTimer);gameTimer=null;}if(id==='ball'){openPlay();return;}const game=MINI_GAMES.find(g=>g.id===id);openModal(game.name,`<div class="mini-intro"><span>${game.icon}</span><p>${game.desc}</p><small>${game.time} · ${game.reward}</small><p class="modal-copy">${game.instructions||(id==='catch'?'바구니를 좌우로 옮겨 생선을 받아요. 가시에 3번 닿으면 종료! 화면을 누르거나 아래 화살표, 키보드 방향키로 이동해요.':id==='memory'?'카드 두 장을 뒤집어 같은 그림을 찾아요. 6쌍을 모두 찾거나 시간이 끝나면 놀이가 완료돼요.':'바늘이 초록 구간에 들어올 때 버튼을 눌러요. 5번의 기회 안에 생선을 낚아봐요!')}</p><button id="startMini" class="primary" type="button">함께 놀기 시작</button></div>`);$('#startMini').addEventListener('click',()=>{if(miniSession||!canPlayGame())return;sound('play');miniSession={id,token:++miniSerial,finished:false,timers:[],timeouts:[],keyHandler:null};if(id==='catch')startCatchGame();if(id==='memory')startMemoryGame();if(id==='fishing')startFishingGame();if(typeof startExtraMiniGame==='function')startExtraMiniGame(id);});}
function stopMiniGame(){const s=miniSession;if(!s)return;s.timers.forEach(clearInterval);s.timeouts.forEach(clearTimeout);if(s.keyHandler)document.removeEventListener('keydown',s.keyHandler);s.finished=true;miniSession=null;}
function miniLater(s,fn,ms){s.timeouts.push(setTimeout(()=>{if(miniSession===s&&!s.finished)fn();},ms));}
function finishMiniGame(s,coins,summary){if(miniSession!==s||s.finished)return;stopMiniGame();progress();const scoreCoins=Math.max(0,Math.floor(coins)),totalCoins=MINI_GAME_BASE_REWARD+scoreCoins;state.coins+=totalCoins;state.energy=clamp(state.energy-12);state.full=clamp(state.full-5);state.joy=clamp(state.joy+20);state.quests.play++;questEvent('play');questEvent('game:'+s.id);earnXp(10);commit();sound('coin');$('#modalBody').innerHTML=`<div class="mini-result"><span>🐾</span><h3>같이 놀아서 즐거웠다냥!</h3><p id="miniSummary"></p><b>✦ +${totalCoins} 냥</b><small>기본 ${MINI_GAME_BASE_REWARD} 냥 + 점수 ${scoreCoins} 냥</small><small>행복도 +20 · 친밀도 +10 · 에너지 −12</small><div><button id="backToHub" class="primary" type="button">다른 놀이 고르기</button><button id="returnRoom" class="secondary" type="button">방으로 돌아가기</button></div></div>`;$('#miniSummary').textContent=summary;$('#backToHub').addEventListener('click',openGameHub);$('#returnRoom').addEventListener('click',()=>{closeModal();happy();hearts();say('집사랑 노는 시간이 제일 좋다냥 ♡');});$('#returnRoom').focus();}
function startCatchGame(){
 const s=miniSession;let lane=1,hits=0,lives=3,objects=[],serial=0,lastSpawn=0;const start=Date.now(),deadline=start+20000;
 $('#modalBody').innerHTML='<div class="game-info"><span id="catchTime">20초</span><span id="catchScore">생선 0 · ♡♡♡</span></div><div id="catchArena" class="catch-arena" role="group" aria-label="생선 잡기, 화면을 눌러 바구니 이동"><div class="catch-lanes"><i></i><i></i><i></i></div><div id="basket" class="catch-basket" aria-label="바구니">🧺</div></div><div class="catch-controls"><button id="catchLeft" class="secondary" aria-label="왼쪽 이동">← 왼쪽</button><span>가시 🦴 는 피하세요!</span><button id="catchRight" class="secondary" aria-label="오른쪽 이동">오른쪽 →</button></div>';
 const move=n=>{lane=Math.max(0,Math.min(2,n));$('#basket').style.left=`${(lane+.5)/3*100}%`;};move(1);$('#catchLeft').addEventListener('click',()=>move(lane-1));$('#catchRight').addEventListener('click',()=>move(lane+1));$('#catchArena').addEventListener('pointerdown',e=>{const r=$('#catchArena').getBoundingClientRect();move(Math.floor((e.clientX-r.left)/r.width*3));});
 s.keyHandler=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(lane+(e.key==='ArrowRight'?1:-1));}};document.addEventListener('keydown',s.keyHandler);
 s.timers.push(setInterval(()=>{if(miniSession!==s)return;const now=Date.now(),time=Math.max(0,deadline-now);$('#catchTime').textContent=`${Math.ceil(time/1000)}초`;if(time<=0){finishMiniGame(s,hits*4,`생선 ${hits}마리를 잡았어요!`);return;}
 if(now-lastSpawn>650){lastSpawn=now;const object={id:++serial,lane:Math.floor(Math.random()*3),bad:Math.random()<.23,born:now};objects.push(object);const node=document.createElement('span');node.id=`drop-${object.id}`;node.className='falling-fish';node.dataset.dropKind=object.bad?'bone':'fish';node.textContent=object.bad?'🦴':'🐟';node.setAttribute('aria-hidden','true');node.style.left=`${(object.lane+.5)/3*100}%`;$('#catchArena').appendChild(node);}
 objects=objects.filter(o=>{const y=(now-o.born)/2400*72;const node=$(`#drop-${o.id}`);if(!node)return false;if(y>=69){node.remove();if(o.lane===lane){if(o.bad){lives--;sound('miss');}else{hits++;sound('ball');}$('#catchScore').textContent=`생선 ${hits} · ${'♡'.repeat(Math.max(0,lives))}`;}return false;}node.style.top=`${y}%`;return true;});if(lives<=0)finishMiniGame(s,hits*4,`가시에 놀라 잠깐 쉬어요. 생선 ${hits}마리를 잡았어요!`);
 },50));$('#catchLeft').focus();
}
function shuffledCards(){const cards=['🐟','🐈','🧶','🎀','🌸','🥣'];const deck=[...cards,...cards];for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}return deck;}
function startMemoryGame(){
 const s=miniSession,deck=shuffledCards(),matched=new Set();let open=[],locked=false,pairs=0,turns=0;const deadline=Date.now()+45000;
 $('#modalBody').innerHTML=`<div class="game-info"><span id="memoryTime">45초</span><span id="memoryScore">0 / 6쌍 · 0번 시도</span></div><div class="memory-grid">${deck.map((_,i)=>`<button class="memory-card" type="button" data-memory="${i}" aria-label="${i+1}번 카드 뒤집기">🐾</button>`).join('')}</div><p class="playground-note">같은 그림 두 장을 찾아주세요. 찾은 짝마다 6 냥!</p>`;
 const buttons=[...$('#modalBody').querySelectorAll('[data-memory]')];buttons.forEach((b,i)=>b.addEventListener('click',()=>{
 if(miniSession!==s||locked||matched.has(i)||open.includes(i))return;
 sound('card');b.textContent=deck[i];b.classList.add('flipped');b.setAttribute('aria-label',`${i+1}번 카드 ${deck[i]}`);open.push(i);if(open.length!==2)return;turns++;const [a,c]=open;if(deck[a]===deck[c]){matched.add(a);matched.add(c);pairs++;buttons[a].classList.add('matched');buttons[c].classList.add('matched');buttons[a].disabled=true;buttons[c].disabled=true;open=[];sound('coin');if(pairs===6){finishMiniGame(s,pairs*6,`${turns}번 만에 6쌍을 모두 찾았어요!`);return;}}
 else{locked=true;miniLater(s,()=>{for(const idx of open){buttons[idx].textContent='🐾';buttons[idx].classList.remove('flipped');buttons[idx].setAttribute('aria-label',`${idx+1}번 카드 뒤집기`);}open=[];locked=false;},750);}
 $('#memoryScore').textContent=`${pairs} / 6쌍 · ${turns}번 시도`;
 }));s.timers.push(setInterval(()=>{const time=Math.max(0,deadline-Date.now());$('#memoryTime').textContent=`${Math.ceil(time/1000)}초`;if(time<=0)finishMiniGame(s,pairs*6,`시간 끝! ${pairs}쌍을 찾았어요.`);},150));buttons[0]?.focus();
}
function fishingPosition(elapsed){return (Math.sin(elapsed/1000*3.2-Math.PI/2)+1)/2;}
function startFishingGame(){
 const s=miniSession,start=Date.now(),deadline=start+25000;let attempts=0,wins=0,zone=.32,locked=false,lastPosition=0;
 $('#modalBody').innerHTML='<div class="game-info"><span id="fishingTime">25초</span><span id="fishingScore">0 / 5회 · 성공 0</span></div><div class="fishing-scene"><span>🐈</span><span class="fishing-rod">🎣</span><div class="pond-fish">🐟 🐠 🐟</div></div><p id="fishingHint" class="fishing-hint" role="status">바늘이 초록 구간에 들어오면 당겨요!</p><div class="fishing-track"><span id="fishingZone"></span><i id="fishingNeedle"></i></div><button id="pullRod" class="primary pull-rod" type="button">🎣 지금 당기기!</button><p class="playground-note">Enter 또는 Space로도 낚싯대를 당길 수 있어요.</p>';
 const setZone=()=>{zone=.12+Math.random()*.6;$('#fishingZone').style.left=`${zone*100}%`;};setZone();
 const pull=()=>{if(miniSession!==s||locked)return;locked=true;attempts++;const position=fishingPosition(Date.now()-start),success=position>=zone&&position<=zone+.22;if(success){wins++;sound('splash');}else sound('miss');$('#fishingHint').textContent=success?'잡았다냥! 싱싱한 생선 한 마리 🐟':'아깝다냥! 다음 기회를 노려봐요.';$('#fishingScore').textContent=`${attempts} / 5회 · 성공 ${wins}`;$('#pullRod').disabled=true;if(attempts>=5){miniLater(s,()=>finishMiniGame(s,wins*8,`5번 중 ${wins}번 낚시에 성공했어요!`),650);return;}miniLater(s,()=>{setZone();locked=false;$('#pullRod').disabled=false;$('#fishingHint').textContent='초록 구간을 잘 보고… 지금이다냥!';$('#pullRod').focus();},650);};
 $('#pullRod').addEventListener('click',pull);$('#pullRod').focus();s.timers.push(setInterval(()=>{const time=Math.max(0,deadline-Date.now());$('#fishingTime').textContent=`${Math.ceil(time/1000)}초`;lastPosition=fishingPosition(Date.now()-start);$('#fishingNeedle').style.left=`${lastPosition*100}%`;if(time<=0)finishMiniGame(s,wins*8,`시간 끝! 생선 ${wins}마리를 낚았어요.`);},30));
}
// Local character dialogue: replies use the cat's condition and recent topics.
const CHAT_LIMIT=60;
function initChatState(){if(!Array.isArray(state.chat))state.chat=[];state.chat=state.chat.filter(m=>m&&['user','cat'].includes(m.role)&&typeof m.text==='string').slice(-CHAT_LIMIT);state.chatMemory=state.chatMemory&&typeof state.chatMemory==='object'?state.chatMemory:{};if(!state.chatBonus||state.chatBonus.day!==localDay())state.chatBonus={day:localDay(),count:0,last:0};}
function legacyCatReply(message){
 const text=message.replace(/\s/g,''),memory=state.chatMemory;const pick=arr=>arr[Math.floor(Math.random()*arr.length)];let match;
 if((match=message.match(/(?:내\s*이름은|나의\s*이름은)\s*([^\s,.!?]{1,12})/))){memory.ownerName=match[1].replace(/(?:이야|야|입니다)$/,'');return `${memory.ownerName} 집사! 이름까지 알려주다니, 조금 더 가까워진 기분이다냥 ♡`;}
 if(/내이름|이름기억/.test(text))return memory.ownerName?`${memory.ownerName} 집사잖아! 나 ${state.name}도 기억하고 있다냥 ♡`:'아직 집사 이름을 못 들었다냥. “내 이름은 태경”처럼 알려줄래냥?';
 if(/네이름|너이름|누구야/.test(text))return `나는 ${state.name}! 햇살이랑 집사 손길을 좋아하는 치즈냥이다냥.`;
 if(/사랑|좋아해|귀여|예쁘|이쁘/.test(text))return pick(['나도 집사가 좋아냥! 꼬리가 저절로 살랑살랑 움직여 ♡','그 말 들으니 골골송이 나온다냥… 집사 곁이 제일 좋아.','내 볼이 분홍색이 됐냥… 한 번 더 말해줘도 좋다냥 ♡']);
 if(/힘들|슬퍼|우울|속상|지쳤|피곤|스트레스/.test(text))return '오늘 많이 지쳤구냥. 내 옆에 잠깐 앉아 있어. 따뜻한 햇살 자리 반쪽을 내어줄게. 무슨 일이 있었는지 들려줄래냥?';
 if(/고마|감사/.test(text))return '나도 고맙다냥. 오늘도 내 곁에 와줘서 ♡';
 if(/안녕|반가|좋은아침/.test(text))return `반갑다냥${memory.ownerName?`, ${memory.ownerName} 집사`:''}! ${state.sleeping?'나는 지금 졸려서 눈을 반쯤 감고 있다냥…':state.full<30?'집사 발소리 기다렸어. 그런데 배가 꼬르륵한다냥…':'오늘도 같이 느긋하게 지내자냥 ♡'}`;
 if(/기분|행복|어때|잘지내/.test(text))return state.joy>70?'지금 기분은 햇살에 말린 이불처럼 포근하다냥! 집사는 오늘 어땠어?':'조금 심심했는데 집사가 말 걸어주니 좋아졌다냥. 같이 놀아줄래?';
 if(/밥|배고|간식|먹|생선|사료|캔/.test(text))return state.meal?'지금 냠냠 먹는 중이다냥! 밥그릇이 조금씩 비는 거 보여? 잘 먹을게 ♡':state.full<40?'꼬르륵… 배가 고프다냥. 오늘의 밥에서 메뉴를 고르고 밥 주기를 눌러줄래?':state.full>85?'배가 빵빵하다냥! 조금 쉬었다가 먹자. 집사는 맛있는 거 먹었어?':'바삭 사료도 좋고 촉촉 캔도 좋고… 생선은 특히 좋아한다냥!';
 if(/자자|잠|졸|잘자/.test(text))return state.sleeping?'쿨쿨… 꿈에서도 집사랑 놀고 있다냥… zZ':state.energy<35?'눈꺼풀이 무거워냥… 재우기를 눌러주면 포근하게 잘 수 있어.':'지금은 아직 눈이 말똥말똥하다냥. 집사가 졸리면 내 옆에서 쉬어!';
 if(/놀|게임|낚시|공놀이|카드/.test(text))return state.energy<12?'놀고 싶지만 발에 힘이 없냥… 먼저 낮잠으로 에너지를 채우자.':pick(['생선 잡기 어때? 가시는 집사가 잘 피해줘냥!','짝 맞추기 카드로 기억력 대결하자냥. 내 눈을 잘 봐!','타이밍 낚시에서 초록 구간을 노려봐냥!','실뭉치가 통통! 공놀이도 언제나 좋다냥.']);
 if(/씻|빗|털|더러/.test(text))return state.clean<50?'털이 조금 엉켰다냥. 빗질을 고르고 내 등을 살살 쓸어주면 좋겠어.':'털이 보송보송하다냥! 집사가 잘 돌봐준 덕분이야 ♡';
 if(/모자|리본|옷|꾸미|왕관/.test(text))return '고양이 꾸미기에서 리본이랑 모자를 골라봐냥! 집사가 골라주는 건 다 잘 어울릴 것 같아 ♡';
 if(/뭐좋아|취미|좋아하는/.test(text))return '햇살 좋은 창가, 보송한 쿠션, 집사의 손길! 그리고 생선… 생선은 두 번 말하고 싶다냥.';
 if(/왜|어떻게|뭐야|무엇/.test(text))return '나는 어려운 건 잘 모르지만 집사 이야기는 더 듣고 싶다냥. 조금 더 알려줄래?';
 const previous=memory.topic;memory.topic=message.slice(0,40);return pick([`${previous?'아까 해준 이야기도 기억난다냥. ':''}집사가 말해주니까 귀가 쫑긋! 그때 어떤 기분이었어?`,'그랬구냥. 나는 집사 목소리 듣는 게 좋아. 조금 더 이야기해줘 ♡',state.energy<35?'응, 듣고 있다냥… 조금 졸리지만 집사 이야기는 궁금해.':'내 꼬리가 살랑살랑! 오늘 있었던 일도 들려줄래냥?']);
}
function appendChat(role,text){state.chat.push({role,text:text.slice(0,600)});state.chat=state.chat.slice(-CHAT_LIMIT);}
function submitCatChat(text){text=text.trim().slice(0,200);if(!text)return;initChatState();progress();appendChat('user',text);const reply=catReply(text);appendChat('cat',reply);sound('chat');if(state.chatBonus.count<5&&Date.now()-state.chatBonus.last>=15000){state.chatBonus.count++;state.chatBonus.last=Date.now();state.joy=clamp(state.joy+2);earnXp(2);}commit();renderChat();if(!state.meal)say(reply.length>40?reply.slice(0,39)+'…':reply);}
function refreshChatIdentity(){
 $('.chat-card .section-title h2').textContent=`${state.name}와 수다 타임`;$('#chatInput').placeholder=`${state.name}에게 말을 걸어봐요`;
}
function renderChat(){refreshChatIdentity();
 const log=$('#chatLog');log.replaceChildren();const messages=state.chat.length?state.chat:[{role:'cat',text:`집사, 안녕! 나는 ${state.name}. 오늘은 어떤 하루였어? ♡`}];for(const m of messages){const row=document.createElement('div');row.className=`chat-message ${m.role}`;const label=document.createElement('small');label.textContent=m.role==='cat'?state.name:'나';const bubble=document.createElement('p');bubble.textContent=m.text;row.append(label,bubble);log.appendChild(row);}log.scrollTop=log.scrollHeight;$('#chatReward').textContent=`다정한 대화 보너스 ${state.chatBonus.count} / 5 · 하루 최대`;$('#chatInput').placeholder=`${state.name}에게 말을 걸어봐요`;
}
function initSocialPlay(){
 renderChat();document.addEventListener('click',e=>{const card=e.target.closest('[data-game]');if(card)launchMiniGame(card.dataset.game);const prompt=e.target.closest('[data-chat]');if(prompt)submitCatChat(prompt.dataset.chat);});$('#chatForm').addEventListener('submit',e=>{e.preventDefault();submitCatChat($('#chatInput').value);$('#chatInput').value='';});$('#clearChat').addEventListener('click',()=>{state.chat=[];save();renderChat();});
}
document.addEventListener('DOMContentLoaded',initSocialPlay);
