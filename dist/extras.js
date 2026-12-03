'use strict';
// Accessories share the room studio's preview, ownership and persistence.
DECOR_CATEGORIES.push(['head','머리','👑'],['neck','목 장식','🎀'],['back','등 장식','🦋']);
DECOR_ITEMS.push(
 {id:'head-none',slot:'head',name:'머리 장식 벗기',desc:'동그란 얼굴 그대로',price:0,color:'#eee9dc',kind:'none'},
 {id:'head-flower',slot:'head',name:'봄꽃 머리핀',desc:'귀 옆에 작은 봄꽃 한 송이',price:25,color:'#d6a0ac',kind:'flower'},
 {id:'head-crown',slot:'head',name:'작은 왕관',desc:'우리 집의 소중한 왕자님, 공주님',price:45,color:'#e2c16c',kind:'crown'},
 {id:'head-beret',slot:'head',name:'초록 베레모',desc:'느긋한 고양이 화가의 모자',price:35,color:'#9db096',kind:'beret'},
 {id:'neck-none',slot:'neck',name:'목 장식 벗기',desc:'보송한 털 그대로',price:0,color:'#eee9dc',kind:'none'},
 {id:'neck-bow',slot:'neck',name:'딸기 리본',desc:'무료 선물! 목에 사랑스러운 리본을 달아요',price:0,color:'#d49b9e',kind:'bow'},
 {id:'neck-bandana',slot:'neck',name:'민트 스카프',desc:'삼각 스카프로 산뜻하게',price:25,color:'#9cbdaf',kind:'bandana'},
 {id:'neck-collar',slot:'neck',name:'방울 목걸이',desc:'파란 목걸이와 작은 금빛 방울',price:20,color:'#a5bdcf',kind:'collar'},
 {id:'back-none',slot:'back',name:'등 장식 벗기',desc:'가벼운 몸으로 우다다',price:0,color:'#eee9dc',kind:'none'},
 {id:'back-star',slot:'back',name:'별사탕 가방',desc:'옆구리에 달린 작고 귀여운 별 가방',price:30,color:'#e2c77f',kind:'starbag'},
 {id:'back-wings',slot:'back',name:'나비 날개',desc:'살랑살랑 연보라색 나비 날개',price:40,color:'#c7b4d7',kind:'wings'}
);
Object.assign(DEFAULT_DECOR,{head:'head-none',neck:'neck-none',back:'back-none'});
function accessoryArt(item){
 const c=item.color;if(item.kind==='none')return '';const extra=newAccessoryArt(item);if(extra!==null)return extra;
 if(item.kind==='flower')return `<g transform="translate(196 69)"><circle cx="-11" r="12" fill="${c}"/><circle cx="11" r="12" fill="${c}"/><circle cy="-11" r="12" fill="${c}"/><circle cy="11" r="12" fill="${c}"/><circle r="8" fill="#f6db94"/></g>`;
 if(item.kind==='crown')return `<path d="m108 60-7-35 23 13 16-25 16 25 23-13-7 35Z" fill="${c}" stroke="#ba9b50" stroke-width="2"/><path d="M109 52h62" stroke="#f7e6a5" stroke-width="4"/><circle cx="140" cy="43" r="5" fill="#cf9b94"/>`;
 if(item.kind==='beret')return `<ellipse cx="142" cy="53" rx="47" ry="14" fill="#7d9575"/><path d="M98 50q-1-36 46-35 47 0 43 35Z" fill="${c}"/><path d="M142 17v-9" stroke="#7d9575" stroke-width="6"/>`;
 if(item.kind==='bow')return `<path d="M98 185q43 18 85 0" fill="none" stroke="${c}" stroke-width="9"/><path d="M138 192q-31-30-34-3t34 12q32 16 36-10t-36 1Z" fill="${c}" stroke="#b97e87" stroke-width="2"/><circle cx="139" cy="195" r="8" fill="#e5b7b7"/>`;
 if(item.kind==='bandana')return `<path d="M94 181q45 15 90 0l-38 51Z" fill="${c}" stroke="#7fa18f" stroke-width="2"/><path d="m119 194 23 24 22-24" stroke="#dbe8d6" fill="none" stroke-width="3"/><circle cx="143" cy="202" r="3" fill="#eff2df"/>`;
 if(item.kind==='collar')return `<path d="M98 183q43 20 85 0" fill="none" stroke="${c}" stroke-width="12"/><circle cx="141" cy="199" r="11" fill="#e6c973" stroke="#b8a055" stroke-width="2"/><path d="M141 199v9m-6-9h12" stroke="#b8a055" stroke-width="2"/>`;
 if(item.kind==='starbag')return `<path d="m104 179 77 57" stroke="#bd9c68" stroke-width="6"/><polygon points="${starShape}" transform="translate(187 219) scale(.85)" fill="${c}" stroke="#bda165" stroke-width="2"/><circle cx="181" cy="219" r="2" fill="#8e7850"/><circle cx="192" cy="219" r="2" fill="#8e7850"/>`;
 return `<path d="M190 192q3-54 35-38 29 20-15 43 38-1 26 25-22 25-46-30Z" fill="${c}" stroke="#a48cba" stroke-width="2"/><path d="M193 190q13-21 28-24m-26 31 27 15" stroke="#e7d8ed" fill="none" stroke-width="3"/>`;
}
function renderCatLook(d){const g=growthGeometry(levels());$('#catAccessories').innerHTML=['back','neck','head'].filter(slot=>decorItem(d[slot]).kind!=='none').map(slot=>`<g transform="${slot==='head'?g.head:slot==='back'?g.torso:g.neck}">${accessoryArt(decorItem(d[slot]))}</g>`).join('');}
function catItemThumb(item){return `<svg class="decor-thumb" viewBox="0 0 270 270" aria-hidden="true"><ellipse cx="141" cy="210" rx="57" ry="39" fill="#ebc894"/><path d="m68 114-5-70 59 30m44 0 53-32-2 77" fill="#ebc894"/><ellipse cx="141" cy="125" rx="83" ry="65" fill="#efc993"/><ellipse cx="141" cy="150" rx="39" ry="27" fill="#f7e1bc"/><path d="M105 121h2m66 0h2" stroke="#6e5940" stroke-width="10" stroke-linecap="round"/><path d="m135 143 6 5 6-5" stroke="#aa8266" fill="none" stroke-width="3"/>${accessoryArt(item)}${item.kind==='none'?'<path d="M216 33 241 58m0-25-25 25" stroke="#c1baa8" stroke-width="5"/>':''}</svg>`;}
const MEAL_DURATION=8000;
const FOODS=[{id:'kibble',name:'바삭 사료',price:10,gain:28,emoji:'🥣'},{id:'wet',name:'촉촉 캔',price:18,gain:35,emoji:'🥫'},{id:'fish',name:'생선 한 접시',price:25,gain:42,emoji:'🐟'}];
function mealInBowl(id=activeCatId()){const d=familyCat(id);return d?.meal||d?.bowlMeal||null;}
function mealsInProgress(){return drinkingCats().filter(({data})=>!!data.meal).length;}
function mealFraction(meal){if(!meal)return 0;const elapsed=Number.isFinite(meal.elapsed)?meal.elapsed:meal.gain>0?meal.duration*Math.min(1,Math.max(0,meal.credited/meal.gain)):0;return Math.max(0,Math.min(1,elapsed/meal.duration));}
function initCatMeal(data){
 for(const key of ['meal','bowlMeal']){const m=data[key];if(!m)continue;
 if(!FOODS.some(f=>f.id===m.type)||!Number.isFinite(m.started)||!Number.isFinite(m.credited)||!Number.isFinite(m.gain)){data[key]=null;continue;}
 // Old saves retain food already credited, without counting the walk to the bowl.
 const oldDuration=Number.isFinite(m.duration)&&m.duration>0?m.duration:MEAL_DURATION,fraction=Math.max(Number.isFinite(m.elapsed)?Math.min(1,Math.max(0,m.elapsed/oldDuration)):0,m.gain>0?Math.min(1,Math.max(0,m.credited/m.gain)):0);
 m.duration=MEAL_DURATION;m.elapsed=fraction*MEAL_DURATION;if(!['approach','eat'].includes(m.phase))m.phase='approach';
 }
}
function initMealState(){if(!FOODS.some(f=>f.id===state.foodChoice))state.foodChoice='kibble';initCatMeal(state);}
function markMealArrival(id=activeCatId()){
 const data=familyCat(id),m=data?.meal;if(!m||m.phase==='eat')return;m.phase='eat';m.started=Date.now();if(data===state)renderMeal();save();
}
function applyMealProgress(id){
 const data=familyCat(id);if(!data?.meal)return;if(!Number.isFinite(data.meal.elapsed)||!data.meal.phase||data.meal.duration!==MEAL_DURATION)initCatMeal(data);const m=data.meal;if(!m)return;
 const fraction=mealFraction(m),target=m.gain*fraction;data.full=clamp(data.full+Math.max(0,target-m.credited));m.credited=Math.max(m.credited,target);
 if(fraction<1)return;data.meal=null;beginAfterMealGroom(id);
 if(data===state){if(typeof soilTeeth==='function')soilTeeth(2);queueLitterVisit();say('한 그릇 뚝딱! 잘 먹었다냥 ♡');sound('sparkle');}
 else if(data.litter)data.litter.nextVisit=Math.min(data.litter.nextVisit,Date.now()+35000);
 commit();
}
function advanceMealEating(id,dt,atBowl){
 const data=familyCat(id);if(!data?.meal)return;if(!Number.isFinite(data.meal.elapsed)||!data.meal.phase)initCatMeal(data);const m=data.meal;if(!m)return;
 if(!atBowl||document.hidden||data.sleeping){m.phase='approach';return;}
 markMealArrival(id);m.elapsed=Math.min(m.duration,m.elapsed+Math.max(0,Math.min(.1,dt))*1000);applyMealProgress(id);
}
// A blocked approach must not keep every care/carry action locked forever.
function pauseMealApproach(id){
 const d=familyCat(id);if(!d?.meal||d.meal.phase==='eat')return false;d.bowlMeal=d.meal;d.meal=null;if(d===state){renderMeal();say('밥은 그릇에 남겨뒀어요. 밥그릇을 누르면 다시 먹으러 가요.');}save();return true;
}
function resumeBowlMeal(id){
 const d=familyCat(id);if(!d?.bowlMeal||d.meal||d.sleeping||d.drinking||d.litterVisit||d.afterMealGroom||d.bath?.active)return false;d.meal={...d.bowlMeal,phase:'approach'};d.bowlMeal=null;if(d===state)renderMeal();save();return true;
}
function serveMeal(){return openFoodServing();}
function commitPreparedMeal(id,type){
 const d=familyCat(id),food=FOODS.find(f=>f.id===type);if(!d||!food||d.meal||d.bowlMeal||state.coins<food.price)return false;
 if(d===state){stopCareMode();stopRoomMovement(false);}d.familyRest=null;state.coins-=food.price;d.meal={type:food.id,phase:'approach',elapsed:0,started:Date.now(),duration:MEAL_DURATION,gain:Math.min(food.gain,100-d.full),credited:0};state.quests.feed++;questEvent('feed');d.joy=clamp(d.joy+4);if(d===state)earnXp(6);say(food.name+'! 냠냠, 잘 먹겠다냥 ♡');sound('serve');commit();return true;
}
function updateMeal(){applyMealProgress(activeCatId());}
function foodArt(type,fraction){
 const remaining=Math.max(0,1-fraction);if(remaining<=0)return '';
 if(type==='kibble')return Array.from({length:Math.ceil(22*remaining)},(_,i)=>{const a=i*2.4,r=3+Math.sqrt(i)*3.5,x=Math.cos(a)*r,y=-15+Math.sin(a)*r*.32;return `<ellipse cx="${x}" cy="${y}" rx="3.1" ry="2.4" fill="${i%2?'#a97949':'#bf925c'}" stroke="#85613c" stroke-width=".4"/>`;}).join('');
 if(type==='wet')return `<ellipse cy="-14" rx="${21*Math.sqrt(remaining)}" ry="${6*Math.sqrt(remaining)}" fill="#b88776"/>`+Array.from({length:Math.ceil(10*remaining)},(_,i)=>`<circle cx="${Math.cos(i*2.5)*i*1.8}" cy="${-14+Math.sin(i*2.5)*i*.5}" r="2" fill="#d3a496"/>`).join('');
 return `<g transform="translate(0 -15) scale(${Math.sqrt(remaining)} .65)"><path d="M-16 0q16-17 31 0-15 17-31 0Zm29 0 12-12v24Z" fill="#d4ad85" stroke="#a17b56" stroke-width="1.5"/><circle cx="-9" cy="-2" r="2" fill="#725f49"/><path d="M0-7v14m7-11v8" stroke="#f3d7b4" stroke-width="2"/></g>`;
}
function renderMeal(){
 const m=mealInBowl(),waiting=!!state.bowlMeal&&!state.meal,fraction=m?mealFraction(m):1;if(m?.phase==='eat'&&m.elapsed>350)sound(m.type==='kibble'?'crunch':'lick');$('#bowlFood').innerHTML=m?foodArt(m.type,fraction):'';$('#room').classList.toggle('eating',state.meal?.phase==='eat');$('#catBtn').disabled=!!state.meal||(typeof churuActive!=='undefined'&&churuActive)||(typeof dentalActive!=='undefined'&&dentalActive);
 $('#mealStatus').textContent=m?`${FOODS.find(f=>f.id===m.type).name} ${waiting?'밥그릇을 눌러 식사 다시 시작':m.phase==='eat'?'냠냠':'밥그릇으로 이동 중'} · ${Math.ceil((1-fraction)*100)}% 남았어요`:'그릇이 비어 있어요';$('#feedCost').textContent=`✦ ${FOODS.find(f=>f.id===state.foodChoice).price}`;
 if(m){if(state.meal)$('#moodText').textContent=`${josa(state.name,'이','가')} ${m.phase==='eat'?'맛있게 식사 중이에요':'밥그릇으로 가고 있어요'}`;$('#foodBowl').setAttribute('aria-label',`${Math.ceil((1-fraction)*100)}% 남은 밥`);}else $('#foodBowl').setAttribute('aria-label','빈 밥그릇');
}
function initExtras(){
 $('#catDressBtn').addEventListener('click',()=>openDecorStudio('fur'));
 const drawFoods=()=>{$('#foodChoices').innerHTML=FOODS.map(f=>`<button type="button" data-food="${f.id}" aria-pressed="${state.foodChoice===f.id}" class="food-choice ${state.foodChoice===f.id?'active':''}">${f.emoji} ${f.name} <small>✦ ${f.price}</small></button>`).join('');$('#foodChoices').querySelectorAll('[data-food]').forEach(b=>b.addEventListener('click',()=>{if(mealInBowl()){toast('그릇에 남은 밥을 다 먹으면 메뉴를 바꿀 수 있어요.');return;}state.foodChoice=b.dataset.food;save();renderMeal();drawFoods();}));};drawFoods();document.addEventListener('family-selected',drawFoods);
 setInterval(()=>{const before=mealsInProgress();if(!before)return;updateMeal(Date.now());if(typeof progressFamilyCats==='function')progressFamilyCats();renderMeal();if(mealsInProgress()!==before)commit();},200);
}
document.addEventListener('DOMContentLoaded',initExtras);
