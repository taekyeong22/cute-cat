'use strict';
const MISSION_POOL=[
 {id:'feed',event:'feed',label:'맛있는 밥 한 그릇 주기',target:1,group:'life'},
 {id:'water',event:'water',label:'물그릇에서 물 마시기',target:1,group:'life'},
 {id:'visit',event:'furniture',label:'가구나 창가에서 시간 보내기',target:1,group:'life'},
 {id:'pet',event:'pet',label:'다정하게 네 번 쓰다듬기',target:4,group:'care'},
 {id:'churu',event:'churu',label:'츄르 한 개 끝까지 먹이기',target:1,group:'care'},
 {id:'bath',event:'bath',label:'비누부터 드라이까지 목욕하기',target:1,group:'care'},
 {id:'brush',event:'brush',label:'엉킨 털 두 뭉치 풀어주기',target:2,group:'care',ready:()=>state.clean<84},
 {id:'clean',event:'clean',label:'화장실 한 번 깨끗이 치우기',target:1,group:'care',ready:()=>state.litter?.waste?.length>0},
 {id:'play',event:'play',label:'좋아하는 미니게임 한 판',target:1,group:'play'},
 {id:'wand',event:'wand',label:'낚싯대를 8초 이상 움직여 놀기',target:1,group:'play'},
 ...[['memory','기억력 카드'],['fishing','타이밍 낚시'],['catch','생선 잡기'],['maze','간식 미로'],['sequence','앞발 따라하기'],['jump','우다다 점프'],['tetris','테트리스'],['merge2048','2048']].map(([id,label])=>({id:'game-'+id,event:'game:'+id,label:label+' 한 판 마치기',target:1,group:'play'}))
];
function missionHash(text){let h=0;for(const c of text)h=(h*31+c.charCodeAt(0))>>>0;return h;}
function initDailyMissions(){
 const today=localDay(),old=state.dailyMissions;if(old?.day===today&&Array.isArray(old.ids)&&old.ids.length===3&&old.ids.every(id=>MISSION_POOL.some(m=>m.id===id))&&new Set(old.ids).size===3){old.counts=old.counts&&typeof old.counts==='object'?old.counts:{};return;}
 const seed=missionHash(today),ids=['life','care','play'].map((group,i)=>{const pool=MISSION_POOL.filter(m=>m.group===group&&(!m.ready||m.ready()));return pool[(seed+i*7)%pool.length].id;});
 const counts={};if(!old)for(const key of ['feed','pet','play'])counts[key]=Math.max(0,Number(state.quests?.[key])||0);state.dailyMissions={version:1,day:today,ids,counts};
}
function questEvent(event,amount=1){if(!Number.isFinite(amount)||amount<=0)return;resetDay();initDailyMissions();const m=state.dailyMissions;m.counts[event]=Math.max(0,Number(m.counts[event])||0)+amount;}
function dailyMissionRows(){initDailyMissions();return state.dailyMissions.ids.map(id=>{const m=MISSION_POOL.find(m=>m.id===id),count=Math.min(m.target,Math.max(0,Number(state.dailyMissions.counts[m.event])||0));return{...m,count,done:count>=m.target};});}
function renderDailyMissions(){const rows=dailyMissionRows(),done=rows.filter(m=>m.done).length;$('#quests').innerHTML=rows.map(m=>`<div class="quest ${m.done?'done':''}"><span class="quest-check">${m.done?'✓':''}</span><p>${m.label}</p><small>${m.count} / ${m.target}</small></div>`).join('');$('#questCount').textContent=`${done} / 3`;$('#rewardBtn').disabled=done<3||state.claimed;$('#rewardBtn').textContent=state.claimed?'수령 완료':'보상 받기';}
function dailyMissionsComplete(){return dailyMissionRows().every(m=>m.done);}
