'use strict';
const $=s=>document.querySelector(s);
const SAVE_KEY='nyang-day-v1',SPEECH_DURATION=3500;
const localDay=()=>koreanDateKey(Date.now());
const initial=()=>({name:'모찌',coins:120,xp:0,full:72,joy:86,clean:65,energy:78,sleeping:false,created:Date.now(),updated:Date.now(),day:localDay(),quests:{feed:0,pet:0,play:0},claimed:false,owned:[],theme:'sage',sound:false});
let state=initial(),storageOK=true;
try{const saved=JSON.parse(localStorage.getItem(SAVE_KEY));if(saved&&saved.version===1){state={...state,...saved,quests:{...state.quests,...saved.quests}};for(const key of ['coins','xp','full','joy','clean','energy'])if(!Number.isFinite(state[key]))state[key]=initial()[key];}}
catch(e){storageOK=false;}
const clamp=n=>Math.max(0,Math.min(100,n));
let toastTimer,speechTimer,happyTimer,lastPet=0,lastCare=0,gameTimer=null,audioCtx=null;
const levels=()=>growthProgress().level;
function resetDay(){if(state.day!==localDay()){state.day=localDay();state.quests={feed:0,pet:0,play:0};state.claimed=false;state.dailyMissions=null;}if(typeof initDailyMissions==='function')initDailyMissions();}
function progress(){if(typeof progressFamilyCats==='function')progressFamilyCats();resetDay();const now=Date.now(),minutes=Math.max(0,Math.min(120,(now-state.updated)/60000));state.full=clamp(state.full-minutes*.45);state.clean=clamp(state.clean-minutes*.25);state.joy=clamp(state.joy-minutes*.25);state.energy=clamp(state.energy+minutes*(state.sleeping?8:-.2));state.updated=now;updateMeal(now);enforceLitterCleanliness();}
function save(manual=false){if(typeof stashFamilyCat==='function')stashFamilyCat();try{localStorage.setItem(SAVE_KEY,JSON.stringify({...state,version:1}));storageOK=true;$('#saveStatus').textContent='✓ 자동 저장됨';if(manual)toast('지금까지의 추억을 저장했어요 ♡');}catch(e){storageOK=false;$('#saveStatus').textContent='저장 공간을 확인해 주세요';if(manual)toast('이 브라우저에서는 저장할 수 없어요. 저장 공간을 확인해 주세요.');}}
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3200);}
function hideSpeech(){clearTimeout(speechTimer);speechTimer=null;speechUntil=0;$('#speech').hidden=true;}
function say(t){const speech=$('#speech');speech.hidden=false;speech.textContent=t;moodSpeechKey=currentMoodSpeech().key;speechUntil=Date.now()+SPEECH_DURATION;clearTimeout(speechTimer);speechTimer=setTimeout(hideSpeech,SPEECH_DURATION);if(typeof positionRoomSpeech==='function')positionRoomSpeech();}
function sound(kind='pet'){return gameAudio?.play(kind)||false;}
function hearts(symbol='♡'){for(let i=0;i<4;i++){const e=document.createElement('span');e.className='particle';e.textContent=symbol;e.style.left=`${43+Math.random()*16}%`;e.style.top=`${47+Math.random()*10}%`;e.style.setProperty('--drift',`${(Math.random()-.5)*100}px`);e.style.animationDelay=`${i*.12}s`;$('#effects').appendChild(e);setTimeout(()=>e.remove(),2100);}}
function happy(){const cat=$('#catBtn');cat.classList.remove('bounce');void cat.offsetWidth;cat.classList.add('happy','bounce');clearTimeout(happyTimer);happyTimer=setTimeout(()=>cat.classList.remove('happy','bounce'),2000);}
function earnXp(n){
 if(!Number.isFinite(n)||n<=0||state.xp>=MAX_XP)return;
 const before=levels();state.xp=Math.min(MAX_XP,state.xp+n);const gained=levels()-before;
 if(gained>0){const bonus=gained*30,unlocked=familyCount()===1&&before<SECOND_CAT_LEVEL&&levels()>=SECOND_CAT_LEVEL;state.coins+=bonus;toast(unlocked?`Lv. ${levels()}! 이제 둘째를 입양할 수 있어요 ♡ 축하 코인 +${bonus} 냥`:levels()===MAX_LEVEL?`Lv. 50! 어른 고양이로 다 자랐어요 ♡ 축하 코인 +${bonus} 냥`:`Lv. ${levels()}! 조금 더 자랐어요. 축하 코인 +${bonus} 냥`);hearts('✦');sound('coin');}
}

function render(){
 enforceLitterCleanliness();resetDay();$('#coins').textContent=state.coins.toLocaleString('ko-KR');$('#catName').textContent=state.name;$('#catBtn').setAttribute('aria-label',familyCount()<=1?`${state.name}. 누르면 사랑주기`:`${state.name} 선택. 다시 누르면 사랑주기`);$('#level').textContent=`Lv. ${levels()} / ${MAX_LEVEL}`;
 renderStats();
 const avg=(state.full+state.joy+state.clean+state.energy)/4;
 $('#condition').textContent=avg>65?'아주 좋아요':avg>40?'편안해요':'관심이 필요해요';
 $('#room').classList.toggle('sleeping',state.sleeping);$('#sleepText').textContent=state.sleeping?'깨우기':'재우기';if(typeof refreshMoodText==='function')refreshMoodText();else $('#moodText').textContent=state.sleeping?`${state.name}가 꿈나라로 여행 중이에요`:`${state.name}${state.joy>70?'가 느긋하게 쉬고 있어요':'가 집사의 관심을 기다려요'}`;
 $('#catNote').textContent=state.sleeping?'“집사 곁이라 좋은 꿈을 꾼다냥…”':state.full<25?'“밥그릇을 한 번 봐주겠냥…?”':state.clean<25?'“털이 조금 엉켰다냥. 빗질해줘!”':'“이 햇살, 이 자리… 완벽해냥.”';
 renderTogetherClock();
 renderDailyMissions();
 syncGameAudio();
 renderGrowth();renderDecorRoom();renderMeal();refreshChatIdentity();renderRoomLife();renderEmotion();renderWeather();renderNails();renderBathStatus();renderFamily();
}
function commit(){render();save();}
function awake(){if(serving||catCarry){toast('지금 하던 일을 마치면 돌봐주세요.');return false;}if(typeof interruptCalmRoutine==='function')interruptCalmRoutine();if(state.litterVisit){toast('화장실에서 모래를 다 덮으면 돌봐주세요.');return false;}if(typeof bathInProgress==='function'&&bathInProgress()){toast(`목욕을 마저 끝내주세요. 도망친 ${state.name}를 눌러 잡아주세요.`);return false;}if(state.sleeping){toast(`${state.name}가 자고 있어요. 먼저 깨워주세요 💤`);return false;}return true;}
$('#catBtn').addEventListener('click',()=>{if(bathInProgress())catchBathCat();else if(!careMode)touchRoomCat();});
document.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',()=>{
 const action=button.dataset.action;if(serving||catCarry){toast('지금 하던 일을 마치면 돌봐주세요.');return;}if(state.litterVisit){toast('화장실에서 모래를 다 덮으면 돌봐주세요.');return;}if(typeof interruptCalmRoutine==='function')interruptCalmRoutine();if(bathInProgress()){toast(`도망친 ${state.name}를 눌러 목욕을 이어가 주세요.`);return;}progress();if(['love','brush'].includes(action)){if(action==='love'){openLoveCare();return;}if(careMode==='brush'){stopCareMode();return;}startCareMode('brush');return;}if(state.meal){toast(`${state.name}가 식사 중이에요. 다 먹을 때까지 기다려주세요.`);return;}if(action==='sleep'){stopRoomIdle();if(wandPlay?.ownerId===activeCatId())stopWandPlay();if(catAntic?.ownerId===activeCatId())stopRoomAntic();stopCareMode();if(!state.sleeping)state.sleepSpot=['cushion','furniture'].includes(roomMovement?.kind)&&!(roomMovement.kind==='furniture'&&decorItem(state.decor.furniture)?.kind==='scratcher')?roomMovement.kind:'bed';state.sleeping=!state.sleeping;familySleepChanged();say(state.sleeping?'쿨쿨… 꿈에서도 같이 놀자냥…':'잘 잤다냥! 집사, 뭐 하고 놀까?');if(state.sleeping)toast('낮잠을 자는 동안 에너지가 천천히 회복돼요.');sound(state.sleeping?'sleep':'wake');commit();return;}
 if(!awake())return;if(action==='play'){stopCareMode();if(state.energy<12){toast('공놀이를 하려면 에너지가 12 이상 필요해요. 잠깐 낮잠을 재워주세요.');return;}openGameHub();return;}
 if(Date.now()-lastCare<1400)return;lastCare=Date.now();
 if(action==='feed'){serveMeal();return;}

 happy();sound();commit();
}));
$('#rewardBtn').addEventListener('click',()=>{resetDay();if(state.claimed||!dailyMissionsComplete())return;state.claimed=true;state.coins+=50;toast('오늘도 다정한 집사! 50 냥을 받았어요 ✦');sound('coin');commit();});
const modal=$('#modal');function openModal(title,body){$('#modalTitle').textContent=title;$('#modalBody').innerHTML=body;if(!modal.open)modal.showModal();}
function closeModal(){stopMiniGame();if(gameTimer){toast('공놀이를 쉬었어요. 끝까지 놀면 보상을 받아요.');clearInterval(gameTimer);gameTimer=null;}modal.close();}
$('#closeModal').addEventListener('click',closeModal);modal.addEventListener('cancel',e=>{e.preventDefault();closeModal();});modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});
function shop(){openDecorStudio();}
$('#decorBtn').addEventListener('click',shop);
$('#renameBtn').addEventListener('click',()=>{openModal('어떤 이름으로 불러줄까요?',`<form id="nameForm"><label for="newName" class="modal-copy">소중한 고양이의 이름 (최대 8글자)</label><input class="name-input" id="newName" maxlength="8" autocomplete="off" required><button class="primary" type="submit" style="width:100%">이 이름으로 할게요 ♡</button></form>`);$('#newName').value=state.name;$('#nameForm').addEventListener('submit',e=>{e.preventDefault();const name=$('#newName').value.trim();if(!name){$('#newName').setCustomValidity('이름을 입력해 주세요.');$('#newName').reportValidity();return;}state.name=name.slice(0,8);commit();modal.close();toast(`이제 ${state.name}(이)라고 불러주세요 ♡`);});$('#newName').addEventListener('input',()=>$('#newName').setCustomValidity(''));});
function openPlay(){
 const goal=10,duration=15;let hits=0,finished=false;
 openModal('통통 공놀이 · 10개 도전',`<div class="game-info"><span>남은 시간 <b id="seconds">${duration}초</b></span><span>잡은 공 <b id="hits">0 / ${goal}개</b></span></div><div class="ball-goal" id="ballGoal" role="progressbar" aria-label="목표 공 10개" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="0"><i id="ballGoalFill"></i></div><div class="playfield" id="playfield"><div class="play-start"><span style="font-size:40px">🧶</span><p><b>${duration}초 안에 공 ${goal}개를 잡아주세요!</b><br>끝나면 기본 10냥에 점수 보상을 더해 받아요.<br>목표를 채우면 바로 성공 · 40냥, 시간이 끝나면 잡은 공마다 3냥</p><button class="primary" id="startPlay" style="position:static;width:auto;height:auto;padding:11px 24px">공놀이 시작</button></div></div><p class="modal-copy" style="font-size:10px;margin-bottom:0">완료 시 에너지 −12 · 행복도 +20 · 친밀도 +10<br>키보드: 공에 초점을 맞춘 뒤 Enter / Space</p>`);
 $('#startPlay').addEventListener('click',()=>{
  if(gameTimer||!canPlayGame())return;const field=$('#playfield');field.innerHTML='<button id="targetBall" aria-label="공 잡기"><svg><use href="#i-ball"/></svg></button>';const ball=$('#targetBall');let lastHit=0;const deadline=Date.now()+duration*1000;
  function move(){ball.style.left=`${8+Math.random()*Math.max(0,field.clientWidth-80)}px`;ball.style.top=`${8+Math.random()*Math.max(0,field.clientHeight-80)}px`;}
  function finish(success){
   if(finished)return;finished=true;clearInterval(gameTimer);gameTimer=null;progress();const scoreReward=success?40:hits*3,reward=MINI_GAME_BASE_REWARD+scoreReward;
   state.energy=clamp(state.energy-12);state.full=clamp(state.full-5);state.joy=clamp(state.joy+20);state.coins+=reward;state.quests.play++;questEvent('play');questEvent('game:ball');earnXp(10);commit();sound(success?'coin':undefined);
   field.innerHTML=`<div class="play-start ball-result ${success?'success':'timeout'}"><strong>${success?'10개 성공!':'시간이 끝났어요'}</strong><span class="play-result">✦ +${reward} 냥</span><small>기본 ${MINI_GAME_BASE_REWARD} 냥 + 점수 ${scoreReward} 냥</small><p id="ballSummary"></p><button id="finishPlay" class="primary" style="position:static;width:auto;height:auto;padding:11px 24px">방으로 돌아가기</button></div>`;
   $('#ballSummary').textContent=success?`${hits}개를 모두 잡았어요! 다음에도 함께 놀자냥 ♡`:`${goal}개 중 ${hits}개를 잡았어요. 다음에는 목표를 채워봐요!`;
   $('#finishPlay').addEventListener('click',()=>{closeModal();happy();hearts();say(success?'10개 전부 잡았다냥! 집사 최고 ♡':'다음에는 10개에 도전하자냥!');});$('#finishPlay').focus();
  }
  move();ball.focus();ball.addEventListener('click',()=>{
   if(finished||!ball.isConnected||!modal.open||Date.now()-lastHit<160)return;if(Date.now()>=deadline){finish(false);return;}
   lastHit=Date.now();hits++;$('#hits').textContent=`${hits} / ${goal}개`;$('#ballGoal').setAttribute('aria-valuenow',hits);$('#ballGoalFill').style.width=`${hits/goal*100}%`;sound('ball');if(hits>=goal)finish(true);else move();
  });
  gameTimer=setInterval(()=>{if(!modal.open){clearInterval(gameTimer);gameTimer=null;finished=true;return;}const remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));$('#seconds').textContent=`${remaining}초`;if(remaining<=0)finish(false);},100);
 });
}

$('#helpBtn').addEventListener('click',()=>openModal('우리, 천천히 친해져요',`<div class="modal-copy"><p>♡ <b>사랑주기</b> — 사랑주기 버튼을 누르거나, 고양이를 누르면(두 마리일 때는 한 번 눌러 선택한 뒤 다시 누르면) 쓰다듬기·궁디팡팡·뽀뽀하기를 골라요. 쓰다듬기는 머리를 쓸고, 궁디팡팡은 엉덩이를 톡톡 눌러주세요. 뽀뽀하기는 입술을 얼굴로 옮겨요. 눈을 찡긋해도 행복도와 친밀도는 올라가요. 키보드는 화면의 안내를 따라 조작할 수 있어요.</p><p>🪮 <b>빗질하기</b> — 별도의 빗질 창에서 엉킨 털 위를 누른 채 천천히 움직여주세요. 털이 보송해지고 청결도가 올라가요.</p><p>🍚 <b>밥 주기</b> — 10 냥으로 배를 든든하게 채워요.</p><p>🎮 <b>놀아주기</b> — 버튼을 누르면 여러 미니게임 중 골라서 코인을 모을 수 있어요. 에너지가 12 이상 필요해요.</p><p>🌙 <b>낮잠</b> — 자는 동안 에너지가 분당 8씩 회복돼요. 다시 누르면 일어나요.</p><p>♡ 레벨이 높아질수록 다음 레벨에 필요한 경험치가 늘어나고, 레벨이 오를 때 30 냥을 받아요. 레벨 1은 아기 고양이이며, 매 레벨 조금씩 자라서 최대 레벨 50에 어른 고양이가 돼요. 첫째가 20레벨에 도달하면 둘째를 입양할 수 있어요. 상태창의 이름을 누르면 고양이를 바꿔 돌볼 수 있어요. 오늘의 약속을 모두 지키면 50 냥을 더 받아요.</p><p>진행 상황은 이 브라우저에 자동 저장돼요. 쉬는 동안의 변화는 최대 2시간까지만 반영해요. 약속은 기기의 날짜에 맞춰 매일 새로 시작돼요.</p></div>`));
$('#soundBtn').addEventListener('click',openAudioSettings);$('#saveBtn').addEventListener('click',()=>{progress();save(true);});window.addEventListener('pagehide',()=>{progress();save();});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){progress();render();}});setInterval(()=>{progress();commit();},10000);initTogetherClock();initPurrPreference();initGameAudio();initLitterState();initGrowthState();initPhotoFurState();initDecorState();initRoomPlayState();initMealState();initNailState();initBathState();initChatState();initFamilyState();roomMovement=state.roomMotion||null;catIdle=state.roomIdle||null;if(Number.isFinite(state.roomNextActivity))nextRoomActivity=state.roomNextActivity;progress();render();save();if(state.sleeping)say('쿨쿨… 행복한 꿈을 꾸는 중…');
