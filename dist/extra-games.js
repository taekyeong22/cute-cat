'use strict';
MINI_GAMES.push(
 {id:'jump',icon:'🐈',name:'우다다 점프',desc:'달리는 고양이와 상자를 폴짝 넘어요',time:'25초 · 하트 3개',reward:'기본 10 냥 + 넘은 장애물 × 4 냥',instructions:'상자가 다가오면 점프! 점프 버튼이나 Space / ↑로 뛰어요. 하트 3개를 잃으면 종료돼요.'},
 {id:'maze',icon:'🧭',name:'간식 찾는 냥냥 미로',desc:'새로운 미로에서 생선을 모아 집으로!',time:'75초',reward:'기본 10 냥 + 생선 × 8 냥 + 도착 12 냥',instructions:'방향 버튼이나 키보드 방향키로 이동해요. 생선 3개를 찾아 집에 도착하세요! 생선을 다 모으기 전에도 도착할 수 있어요.'},
 {id:'sequence',icon:'🐾',name:'냥냥 앞발 따라하기',desc:'고양이가 보여준 순서를 기억해 톡톡',time:'50초 · 4라운드',reward:'기본 10 냥 + 성공 라운드 × 8 냥',instructions:'반짝이는 그림의 순서를 보고 똑같이 눌러요. 키보드 1~4로도 선택할 수 있어요. 4라운드, 실수 기회는 3번이에요.'}
);
function startExtraMiniGame(id){if(id==='jump')startJumpGame();if(id==='maze')startMazeGame();if(id==='sequence')startSequenceGame();}
function startJumpGame(){
 const s=miniSession,start=Date.now(),deadline=start+25000;let jumpAt=-10000,lastSpawn=start-700,serial=0,hits=0,lives=3,obstacles=[];
 $('#modalBody').innerHTML='<div class="game-info"><span id="jumpTime">25초</span><span id="jumpScore">넘은 상자 0 · ♡♡♡</span></div><div class="jump-arena"><span class="jump-cloud">☁️</span><span id="runnerCat" class="runner-cat" aria-hidden="true">🐈</span><div id="jumpObjects"></div><div class="jump-ground"></div></div><p id="jumpHint" class="extra-hint" role="status">상자가 다가오면 폴짝!</p><button id="jumpNow" class="primary extra-main-button" type="button">🐾 폴짝 점프!</button><p class="playground-note">Space / ↑로도 점프할 수 있어요.</p>';
 const jump=()=>{if(miniSession!==s||Date.now()-jumpAt<850)return;jumpAt=Date.now();sound('jump');};$('#jumpNow').addEventListener('click',jump);s.keyHandler=e=>{if([' ','ArrowUp'].includes(e.key)){e.preventDefault();jump();}};document.addEventListener('keydown',s.keyHandler);$('#jumpNow').focus();
 s.timers.push(setInterval(()=>{
  if(miniSession!==s)return;const now=Date.now(),left=Math.max(0,deadline-now),phase=(now-jumpAt)/850,height=phase>=0&&phase<=1?Math.sin(phase*Math.PI)*88:0;$('#runnerCat').style.bottom=`${30+height}px`;$('#jumpTime').textContent=`${Math.ceil(left/1000)}초`;
  if(left<=0){finishMiniGame(s,hits*4,`폴짝폴짝! 장애물 ${hits}개를 넘었어요.`);return;}
  if(now-lastSpawn>=1600){lastSpawn=now;const o={id:++serial,born:now,judged:false};obstacles.push(o);const node=document.createElement('span');node.id=`jump-box-${o.id}`;node.className='jump-box';node.dataset.propKind=serial%3===0?'basket':'crate';node.textContent=serial%3===0?'🧺':'📦';node.setAttribute('aria-hidden','true');$('#jumpObjects').appendChild(node);}
  obstacles=obstacles.filter(o=>{const x=100-(now-o.born)/2400*110,node=$(`#jump-box-${o.id}`);node.style.left=`${x}%`;if(x<=22&&!o.judged){o.judged=true;if(height>34){hits++;$('#jumpHint').textContent='사뿐! 잘 넘었다냥 ♡';sound('coin');}else{lives--;sound('miss');$('#jumpHint').textContent='앗, 상자에 콩! 다음엔 조금 일찍 점프해요.';}$('#jumpScore').textContent=`넘은 상자 ${hits} · ${'♡'.repeat(Math.max(0,lives))}`;}if(x< -10){node.remove();return false;}return true;});
  if(lives<=0)finishMiniGame(s,hits*4,`잠깐 쉬어갈게요. 장애물 ${hits}개를 넘었어요!`);
 },30));
}
// v127: a bigger maze (11×11, 5×5 rooms) with two short loops. The house is the dead end farthest from the start,
// and the fish wait at other dead ends off the way home, so finding them means detours.
const MAZE_SIZE=11,MAZE_LOOPS=2,MAZE_SECONDS=75;
function makeCatMaze(size=MAZE_SIZE,rand=Math.random,tries=30){
 const cells=Array(size*size).fill(1),at=(x,y)=>y*size+x,start=at(1,1),stack=[[1,1]];cells[start]=0;
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 while(stack.length){const [x,y]=stack.at(-1),next=shuffle([[2,0],[-2,0],[0,2],[0,-2]]).map(([dx,dy])=>[x+dx,y+dy,dx,dy]).find(([nx,ny])=>nx>0&&ny>0&&nx<size-1&&ny<size-1&&cells[at(nx,ny)]);
  if(!next){stack.pop();continue;}const [nx,ny,dx,dy]=next;cells[at(x+dx/2,y+dy/2)]=0;cells[at(nx,ny)]=0;stack.push([nx,ny]);}
 // A couple of extra openings between rooms make loops, so there is more than one way round.
 const walls=shuffle(cells.map((v,i)=>i).filter(i=>{const x=i%size,y=Math.floor(i/size);if(!cells[i]||x<1||y<1||x>size-2||y>size-2)return false;return (x%2===0&&y%2===1&&!cells[at(x-1,y)]&&!cells[at(x+1,y)])||(x%2===1&&y%2===0&&!cells[at(x,y-1)]&&!cells[at(x,y+1)]);}));
 const ways=i=>[1,-1,size,-size].filter(d=>!cells[i+d]).length,keepsEnds=w=>{const x=w%size;return(x%2===0?[w-1,w+1]:[w-size,w+size]).every(r=>ways(r)>1);};
 for(const w of [...walls.filter(keepsEnds),...walls.filter(w=>!keepsEnds(w))].slice(0,MAZE_LOOPS))cells[w]=0;// loops join busy rooms and keep the dead ends
 const steps=a=>{const d=new Map([[a,0]]),queue=[a];while(queue.length){const c=queue.shift();for(const s of [1,-1,size,-size]){const n=c+s;if(!cells[n]&&!d.has(n)){d.set(n,d.get(c)+1);queue.push(n);}}}return d;};
 const degree=i=>[1,-1,size,-size].filter(d=>!cells[i+d]).length,dist=steps(start),rooms=[...dist.keys()].filter(i=>i%size%2===1&&Math.floor(i/size)%2===1);
 // The house is the farthest dead end from the start, so the cat never walks through it on the way to a fish.
 const ends=rooms.filter(i=>i!==start&&degree(i)===1),exit=(ends.length?ends:rooms).reduce((a,b)=>dist.get(b)>dist.get(a)?b:a,(ends.length?ends:rooms)[0]);
 const back=steps(exit),path=new Set([...dist.keys()].filter(i=>dist.get(i)+back.get(i)===dist.get(exit)));// every cell on a shortest way home
 const pick=shuffle(rooms.filter(i=>i!==start&&i!==exit&&!path.has(i)));
 // A maze is drawn again when the way home is short, the house is not at a dead end (a cat could walk through it and
 // end the game early) or there are not three dead ends off the way home for the fish.
 if((dist.get(exit)<16||pick.filter(i=>degree(i)===1).length<3||degree(exit)!==1)&&tries>0)return makeCatMaze(size,rand,tries-1);
 const spare=shuffle(rooms.filter(i=>i!==start&&i!==exit&&path.has(i))),fish=[...pick.filter(i=>degree(i)===1),...pick.filter(i=>degree(i)!==1),...spare].slice(0,3);
 return {size,cells,start,exit,fish,shortest:dist.get(exit)};
}
function startMazeGame(){
 const s=miniSession,m=makeCatMaze(),fish=new Set(m.fish),deadline=Date.now()+MAZE_SECONDS*1000;let player=m.start,found=0,moves=0;
 $('#modalBody').innerHTML=`<div class="game-info"><span id="mazeTime">${MAZE_SECONDS}초</span><span id="mazeScore">생선 0 / 3 · 0걸음</span></div><div id="catMaze" class="cat-maze" role="img" aria-label="생선을 모으며 방향 버튼으로 고양이 집까지 이동하세요"></div><p id="mazeHint" class="extra-hint" role="status">생선을 찾아서 집 🏠으로 가요!</p><div class="maze-controls"><button id="mazeUp" class="secondary" aria-label="위로 이동">↑</button><button id="mazeLeft" class="secondary" aria-label="왼쪽 이동">←</button><button id="mazeDown" class="secondary" aria-label="아래로 이동">↓</button><button id="mazeRight" class="secondary" aria-label="오른쪽 이동">→</button></div>`;$('#catMaze').style.gridTemplateColumns=`repeat(${m.size},minmax(0,1fr))`;
 // v129: the cells are made once and updated in place. Rebuilding them on every step removed the 3D canvas for a
 // frame and let the emoji rows grow, so the board (and the 3D camera fitted to it) flickered bigger and back.
 const board=$('#catMaze');board.insertAdjacentHTML('beforeend',m.cells.map(wall=>`<span class="maze-cell${wall?' maze-wall':''}"></span>`).join(''));const cellNodes=[...board.querySelectorAll('.maze-cell')];
 const draw=()=>{m.cells.forEach((wall,i)=>{const c=cellNodes[i],kind=wall?'wall':i===player?'cat':i===m.exit?'home':fish.has(i)?'fish':'floor',text=wall?'':{cat:'🐈',home:'🏠',fish:'🐟'}[kind]||'';if(c.dataset.mazeKind!==kind)c.dataset.mazeKind=kind;c.classList.toggle('maze-player',i===player);if(c.textContent!==text)c.textContent=text;});$('#mazeScore').textContent=`생선 ${found} / 3 · ${moves}걸음`;};
 const move=(dx,dy)=>{if(miniSession!==s)return;const x=player%m.size+dx,y=Math.floor(player/m.size)+dy;if(x<0||y<0||x>=m.size||y>=m.size||m.cells[y*m.size+x]){$('#mazeHint').textContent='여기는 벽이에요. 다른 길로 가볼까요?';return;}player=y*m.size+x;moves++;sound('step');if(fish.delete(player)){found++;sound('coin');$('#mazeHint').textContent='생선 발견! 집까지 가져가자냥 ♡';}else $('#mazeHint').textContent='사뿐사뿐… 집으로 가는 길을 찾아요.';draw();if(player===m.exit)finishMiniGame(s,found*8+12,`생선 ${found}개를 모아 ${moves}걸음 만에 집에 도착했어요!`);};
 for(const [id,dx,dy]of [['mazeUp',0,-1],['mazeLeft',-1,0],['mazeDown',0,1],['mazeRight',1,0]])$('#'+id).addEventListener('click',()=>move(dx,dy));
 s.keyHandler=e=>{const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(d){e.preventDefault();move(...d);}};document.addEventListener('keydown',s.keyHandler);draw();$('#mazeUp').focus();
 s.timers.push(setInterval(()=>{if(miniSession!==s)return;const time=Math.max(0,deadline-Date.now());$('#mazeTime').textContent=`${Math.ceil(time/1000)}초`;if(time<=0)finishMiniGame(s,found*8,`시간 끝! 생선 ${found}개를 찾았어요. 다음에는 집까지 가봐요!`);},100));
}
function startSequenceGame(){
 const s=miniSession,icons=['🐾','🐟','💗','⭐'],deadline=Date.now()+50000;let sequence=[],input=0,round=1,wins=0,lives=3,watching=true;
 $('#modalBody').innerHTML='<div class="game-info"><span id="sequenceTime">50초</span><span id="sequenceScore">1 / 4라운드 · ♡♡♡</span></div><div class="sequence-cat" aria-hidden="true">🐱</div><p id="sequenceHint" class="extra-hint" role="status">고양이가 보여주는 순서를 기억해요!</p><div class="sequence-pads">'+icons.map((icon,i)=>`<button id="sequencePad${i}" class="sequence-pad pad-${i}" type="button" aria-label="${i+1}번 ${icon}"><b>${icon}</b><small>${i+1}</small></button>`).join('')+'</div><p class="playground-note">반짝이는 순서를 본 뒤 똑같이 눌러주세요. 키보드 1~4도 가능해요.</p>';
 const pads=icons.map((_,i)=>$('#sequencePad'+i));
 const score=()=>{$('#sequenceScore').textContent=`${round} / 4라운드 · ${'♡'.repeat(Math.max(0,lives))}`;};
 const flash=(i,ms=330)=>{sound('note'+i);pads[i].classList.add('lit');miniLater(s,()=>pads[i].classList.remove('lit'),ms);};
 const show=()=>{watching=true;input=0;pads.forEach(p=>{p.disabled=true;p.classList.remove('lit');});$('#sequenceHint').textContent='잘 봐요! 고양이 차례예요.';
  sequence.forEach((n,i)=>miniLater(s,()=>flash(n),500+i*600));miniLater(s,()=>{watching=false;pads.forEach(p=>p.disabled=false);$('#sequenceHint').textContent=`집사 차례! ${sequence.length}개를 순서대로 눌러주세요.`;pads[0].focus();},500+sequence.length*600);
 };
 const pick=i=>{if(miniSession!==s||watching)return;flash(i,180);if(sequence[input]!==i){lives--;watching=true;score();$('#sequenceHint').textContent='괜찮아냥! 같은 순서를 다시 보여줄게요.';if(lives<=0){finishMiniGame(s,wins*8,`${wins}라운드를 성공했어요. 다음에는 더 기억해봐요!`);return;}miniLater(s,show,700);return;}
  input++;if(input===sequence.length){watching=true;wins++;$('#sequenceHint').textContent='정답이다냥! 앞발 하이파이브 ♡';sound('coin');if(wins===4){miniLater(s,()=>finishMiniGame(s,wins*8,'4라운드 모두 성공! 고양이와 환상의 짝꿍이에요.'),600);return;}round++;score();sequence=Array.from({length:round+1},()=>Math.floor(Math.random()*4));miniLater(s,show,750);}
 };
 pads.forEach((p,i)=>p.addEventListener('click',()=>pick(i)));s.keyHandler=e=>{if(/^[1-4]$/.test(e.key)){e.preventDefault();pick(Number(e.key)-1);}};document.addEventListener('keydown',s.keyHandler);sequence=Array.from({length:2},()=>Math.floor(Math.random()*4));show();
 s.timers.push(setInterval(()=>{if(miniSession!==s)return;const left=Math.max(0,deadline-Date.now());$('#sequenceTime').textContent=`${Math.ceil(left/1000)}초`;if(left<=0)finishMiniGame(s,wins*8,`시간 끝! ${wins}라운드를 따라했어요.`);},100));
}
