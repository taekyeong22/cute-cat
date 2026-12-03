'use strict';
const KOREAN_DATE_FORMAT=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'});
const START_RECORD_KEY='nyang-day-first-start-v1';
function koreanDateKey(timestamp=Date.now()){const date=new Date(timestamp);if(!Number.isFinite(date.getTime()))return '';const parts=KOREAN_DATE_FORMAT.formatToParts(date),part=type=>parts.find(p=>p.type===type).value;return `${part('year')}-${part('month')}-${part('day')}`;}
function koreanDayOrdinal(timestamp){const day=koreanDateKey(timestamp);if(!day)return NaN;const [year,month,date]=day.split('-').map(Number);return Math.floor(Date.UTC(year,month-1,date)/86400000);}
function togetherDayCount(start,now=Date.now()){return Math.max(1,koreanDayOrdinal(now)-koreanDayOrdinal(start)+1);}
function initTogetherClock(){const now=Date.now();let backup=NaN;const isFirst=state.family?.activeId!=='second';try{if(isFirst)backup=Number(localStorage.getItem(START_RECORD_KEY));}catch(e){}const records=[state.created,state.startedAt,backup].filter(value=>Number.isFinite(value)&&value>0&&value<=now);const first=records.length?Math.min(...records):now;state.created=first;state.startedAt=first;try{if(isFirst)localStorage.setItem(START_RECORD_KEY,String(first));}catch(e){}}
function renderTogetherClock(){const first=state.startedAt||state.created,day=koreanDateKey(first),count=togetherDayCount(first);$('#dayLabel').textContent=`함께한 지 ${count}일째`;$('#dayLabel').setAttribute('title',`첫 만남 ${day} · 한국 날짜 기준, 첫날은 1일째`);$('#togetherSince').textContent=`첫 만남 ${day.replace(/-/g,'.')} · 한국 날짜 기준`;}
const WEATHER_PLACES=[{id:'daegu',name:'대구',lat:35.87,lon:128.60},{id:'seoul',name:'서울',lat:37.57,lon:126.98},{id:'busan',name:'부산',lat:35.18,lon:129.08},{id:'incheon',name:'인천',lat:37.46,lon:126.70},{id:'daejeon',name:'대전',lat:36.35,lon:127.38},{id:'gwangju',name:'광주',lat:35.16,lon:126.85},{id:'jeju',name:'제주',lat:33.50,lon:126.53}];
let weatherPlace=WEATHER_PLACES[0],weatherSnapshot=null,weatherStatus='loading',weatherRequestSerial=0,weatherAbort=null,weatherMessage='',lastWeatherAttempt=0,windowWeatherSignature='';
function weatherCodeInfo(code){
 if(code===0)return{key:'clear',label:'맑음',emoji:'☀️'};if(code===1)return{key:'clear',label:'대체로 맑음',emoji:'🌤️'};if(code===2)return{key:'partly',label:'구름 조금',emoji:'⛅'};if(code===3)return{key:'cloudy',label:'흐림',emoji:'☁️'};
 if([45,48].includes(code))return{key:'fog',label:'안개',emoji:'🌫️'};if([51,53,55,56,57].includes(code))return{key:'rain',label:'이슬비',emoji:'🌧️'};if([61,63,65,66,67].includes(code))return{key:'rain',label:code===65||code===67?'강한 비':'비',emoji:'🌧️'};if([80,81,82].includes(code))return{key:'rain',label:'소나기',emoji:'🌦️'};
 if([71,73,75,77,85,86].includes(code))return{key:'snow',label:'눈',emoji:'🌨️'};if([95,96,97,99].includes(code))return{key:'storm',label:'뇌우',emoji:'⛈️'};return{key:'unknown',label:'날씨 정보 확인 중',emoji:'◌'};
}
function parseWeatherResponse(data,place,now=Date.now()){
 const c=data?.current;if(!c||typeof c.temperature_2m!=='number'||!Number.isFinite(c.temperature_2m)||typeof c.weather_code!=='number'||!Number.isInteger(c.weather_code)||![0,1].includes(c.is_day)||typeof c.time!=='number'||!Number.isFinite(c.time))throw new Error('날씨 응답을 확인할 수 없어요');
 const measuredAt=c.time*1000;if(koreanDateKey(measuredAt)!==koreanDateKey(now)||Math.abs(now-measuredAt)>3*3600000)throw new Error('오늘의 최신 날씨가 아니에요');
 const daily=data.daily,todayIndex=Array.isArray(daily?.time)?daily.time.findIndex(t=>koreanDateKey(t*1000)===koreanDateKey(now)):-1;
 const min=todayIndex>=0?daily.temperature_2m_min?.[todayIndex]:null,max=todayIndex>=0?daily.temperature_2m_max?.[todayIndex]:null;
 return {placeId:place.id,placeName:place.name,temperature:c.temperature_2m,code:c.weather_code,isDay:c.is_day===1,measuredAt,fetchedAt:now,min:Number.isFinite(min)?min:null,max:Number.isFinite(max)?max:null};
}
function usableWeather(snapshot=weatherSnapshot,now=Date.now()){return !!snapshot&&Number.isFinite(snapshot.temperature)&&Number.isFinite(snapshot.measuredAt)&&Number.isFinite(snapshot.fetchedAt)&&typeof snapshot.isDay==='boolean'&&Number.isInteger(snapshot.code)&&snapshot.placeId===weatherPlace.id&&koreanDateKey(snapshot.measuredAt)===koreanDateKey(now)&&now-snapshot.fetchedAt<2*3600000&&now-snapshot.fetchedAt>=0&&Math.abs(now-snapshot.measuredAt)<3*3600000;}
function hhmm(timestamp){return new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(timestamp));}
function windowWeatherArt(info,isDay=true){
 const night=!isDay,unknown=info.key==='unknown',rain=['rain','storm'].includes(info.key),clouded=['cloudy','rain','storm','fog','snow'].includes(info.key),sky=unknown?'#d8ded9':night?'#424f6b':rain?'#aebfc8':info.key==='snow'?'#c9d7db':clouded?'#c6d0ce':'#c4e2e8';let art=`<rect x="92" y="20" width="190" height="230" fill="${sky}"/><path d="M92 178q50-28 96 0t91-12v82H92Z" fill="${night?'#6d827e':'#a6c3a2'}"/><path d="M92 212q48-37 94-5t93-14v55H92Z" fill="${night?'#587370':'#8fb299'}"/>`;
 if(!unknown&&!clouded){if(night)art+='<path d="M232 69a23 23 0 1 0 25 31 23 23 0 0 1-25-31Z" fill="#f2e6b6"/><g fill="#f9f1d6"><circle cx="130" cy="66" r="1.8"/><circle cx="163" cy="107" r="1.3"/><circle cx="204" cy="44" r="1.5"/></g>';else art+='<circle cx="232" cy="89" r="22" fill="#fff0ad"/>';}
 if(clouded||info.key==='partly')art+=`<g class="window-cloud" fill="${night?'#7c879b':rain?'#d7dfe1':'#eef1e9'}"><ellipse cx="150" cy="90" rx="40" ry="17"/><circle cx="140" cy="78" r="21"/><circle cx="167" cy="80" r="18"/>${clouded?'<ellipse cx="236" cy="122" rx="48" ry="18"/><circle cx="224" cy="109" r="23"/><circle cx="250" cy="111" r="20"/>':''}</g>`;
 if(rain)art+=Array.from({length:22},(_,i)=>{const x=98+(i*29)%173,y=104+(i*31)%133;return `<path class="window-rain" style="animation-delay:-${i*.13}s" d="m${x} ${y} -4 12" stroke="#7194a8" stroke-width="2" opacity=".7"/>`;}).join('');
 if(info.key==='snow')art+=Array.from({length:22},(_,i)=>`<circle class="window-snow" style="animation-delay:-${i*.2}s" cx="${100+(i*37)%170}" cy="${113+(i*19)%127}" r="${i%3+1.4}" fill="#fffdf2"/>`).join('');
 if(info.key==='fog')art+='<g fill="none" stroke="#f5f5eb" stroke-width="10" opacity=".55"><path d="M93 127h187M91 156h190M93 187h187M93 218h187"/></g>';
 if(info.key==='storm')art+='<path d="m211 125-12 27h14l-9 29 28-39h-16l10-17Z" fill="#f5dda0"/>';
 return art;
}
function setWeatherText(selector,value){if($(selector).textContent!==value)$(selector).textContent=value;}
function renderWeather(){
 const available=usableWeather(),snapshot=available?weatherSnapshot:null,info=snapshot?weatherCodeInfo(snapshot.code):weatherCodeInfo(-1),isDay=snapshot?snapshot.isDay:true;
 const summary=snapshot?`${weatherPlace.name} · ${info.label} ${Math.round(snapshot.temperature)}°C`:`${weatherPlace.name} · ${weatherStatus==='loading'?'날씨 확인 중':'날씨 확인 불가'}`;
 setWeatherText('#weatherGlyph',snapshot?(!isDay&&info.key==='clear'?'🌙':info.emoji):'◌');setWeatherText('#roomTime',summary);$('#roomTime').setAttribute('title',snapshot?`${hhmm(snapshot.measuredAt)} 기준 현재 날씨${weatherStatus==='cached'?' · 최근 확인한 정보':''}`:'선택한 지역의 현재 날씨');
 setWeatherText('#weatherDetail',snapshot?`${info.emoji} 현재 ${info.label} · ${snapshot.temperature.toFixed(1)}°C${Number.isFinite(snapshot.min)&&Number.isFinite(snapshot.max)?` / 오늘 최저 ${Math.round(snapshot.min)}° · 최고 ${Math.round(snapshot.max)}°`:''}`:weatherMessage||`${weatherPlace.name}의 현재 날씨를 확인하고 있어요.`);
 setWeatherText('#weatherUpdated',snapshot?`${weatherStatus==='cached'?'최근 확인한 날씨 (재연결 필요)':'현재 날씨'} · ${hhmm(snapshot.measuredAt)} 기준 · 15분마다 갱신`:'연결이 되면 창밖 풍경도 함께 바뀝니다.');
 $('#windowRoom').setAttribute('aria-label',`${summary}. 누르면 고양이가 창가로 이동해요`);$('.room-art').setAttribute('aria-label',`고양이의 방, 창밖 ${snapshot?info.label:'날씨 미확인'}`);
 const signature=`${info.key}|${isDay}`;if(signature!==windowWeatherSignature){$('#windowWeatherView').innerHTML=windowWeatherArt(info,isDay);windowWeatherSignature=signature;}
 $('#windowSunbeam').style.opacity=snapshot&&isDay&&['clear','partly'].includes(info.key)?'.8':'0';
}
async function refreshWeather(){
 if(typeof fetch!=='function'){weatherStatus='error';weatherMessage='이 환경에서는 날씨를 불러올 수 없어요.';renderWeather();return;}
 const serial=++weatherRequestSerial,place={...weatherPlace};weatherAbort?.abort();weatherAbort=new AbortController();const controller=weatherAbort;lastWeatherAttempt=Date.now();weatherStatus=usableWeather()?'cached':'loading';weatherMessage='';renderWeather();$('#weatherRefresh').disabled=true;
 const timeout=setTimeout(()=>controller.abort(),12000);
 try{const query=new URLSearchParams({latitude:String(place.lat),longitude:String(place.lon),current:'temperature_2m,weather_code,is_day',daily:'temperature_2m_max,temperature_2m_min',timezone:'Asia/Seoul',forecast_days:'1',timeformat:'unixtime'});const response=await fetch(`https://api.open-meteo.com/v1/forecast?${query}`,{signal:controller.signal,cache:'no-store'});if(!response.ok)throw new Error('날씨 서버에 연결하지 못했어요');const data=await response.json();if(serial!==weatherRequestSerial)return;weatherSnapshot=parseWeatherResponse(data,place);weatherStatus='ready';weatherMessage='';if(place.id!=='current'){state.weatherCache={...weatherSnapshot};save();}}
 catch(e){if(serial!==weatherRequestSerial)return;weatherStatus=usableWeather()?'cached':'error';weatherMessage='날씨를 가져오지 못했어요. 잠시 후 ↻ 버튼을 눌러주세요.';}
 finally{clearTimeout(timeout);if(serial===weatherRequestSerial){$('#weatherRefresh').disabled=false;renderWeather();}}
}
function selectWeatherCity(id){const city=WEATHER_PLACES.find(p=>p.id===id);if(!city)return;weatherPlace=city;state.weatherCityId=city.id;weatherSnapshot=null;save();refreshWeather();}
function requestWeatherLocation(){
 if(typeof navigator==='undefined'||!navigator.geolocation){weatherMessage='위치 확인을 지원하지 않아요. 지역을 직접 골라주세요.';renderWeather();toast(weatherMessage);return;}
 const geoRequestSerial=weatherRequestSerial;$('#weatherGeo').disabled=true;navigator.geolocation.getCurrentPosition(position=>{if(geoRequestSerial!==weatherRequestSerial){$('#weatherGeo').disabled=false;return;}const lat=Math.round(position.coords.latitude*100)/100,lon=Math.round(position.coords.longitude*100)/100;if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180){$('#weatherGeo').disabled=false;return;}
 weatherPlace={id:'current',name:'현재 위치',lat,lon};weatherSnapshot=null;if(!$('#weatherLocation').querySelector('option[value="current"]')){const option=document.createElement('option');option.value='current';option.textContent='현재 위치';$('#weatherLocation').appendChild(option);}$('#weatherLocation').value='current';$('#weatherGeo').disabled=false;refreshWeather();
 },()=>{$('#weatherGeo').disabled=false;$('#weatherLocation').value=weatherPlace.id;toast(`위치를 확인하지 못해 ${weatherPlace.name} 날씨를 유지해요. 지역을 직접 골라도 돼요.`);},{enableHighAccuracy:false,timeout:10000,maximumAge:10*60000});
}
function weatherChatReply(){if(!usableWeather())return `${weatherPlace.name}의 현재 날씨를 아직 확인하지 못했다냥. 날씨 메뉴에서 지역을 고르거나 ↻ 버튼을 눌러봐줘.`;const s=weatherSnapshot,info=weatherCodeInfo(s.code),prefix=weatherStatus==='cached'?`마지막으로 확인한 ${hhmm(s.measuredAt)} 기준으로, `:'';return `${prefix}${weatherPlace.name}는 지금 ${info.label}, ${Math.round(s.temperature)}도다냥. ${info.key==='rain'||info.key==='storm'?'창문으로 빗방울이 보이지? 밖에 나갈 땐 우산을 챙겨.':info.key==='snow'?'창밖에 눈이 내려냥! 나는 포근한 방에서 구경할래.':info.key==='fog'?'창밖에 안개가 옅게 깔려 있어냥.':!s.isDay?'창밖이 어두워졌냥. 달빛 보며 조용히 쉬자.':'창문에도 같은 하늘이 보여냥. 같이 구경해볼까?'}${Number.isFinite(s.min)&&Number.isFinite(s.max)?` 오늘 최저 ${Math.round(s.min)}도, 최고 ${Math.round(s.max)}도래.`:''}`;}
function initWeatherClock(){
 weatherPlace=WEATHER_PLACES.find(p=>p.id===state.weatherCityId)||WEATHER_PLACES[0];$('#weatherLocation').innerHTML=WEATHER_PLACES.map(p=>`<option value="${p.id}">${p.name}</option>`).join('');$('#weatherLocation').value=weatherPlace.id;
 const cached=state.weatherCache;if(cached&&typeof cached.code==='number'&&Number.isFinite(cached.temperature)&&Number.isFinite(cached.measuredAt)&&Number.isFinite(cached.fetchedAt)&&typeof cached.isDay==='boolean'&&usableWeather(cached)){weatherSnapshot={...cached};weatherStatus='cached';}
 $('#weatherLocation').addEventListener('change',e=>{if(e.target.value==='current')requestWeatherLocation();else selectWeatherCity(e.target.value);});$('#weatherGeo').addEventListener('click',requestWeatherLocation);$('#weatherRefresh').addEventListener('click',refreshWeather);
 renderTogetherClock();renderWeather();refreshWeather();setInterval(()=>{renderTogetherClock();resetDay();renderWeather();if(Date.now()-lastWeatherAttempt>=15*60000&&document.visibilityState!=='hidden')refreshWeather();},30000);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){renderTogetherClock();renderWeather();if(Date.now()-lastWeatherAttempt>=15*60000)refreshWeather();}});
}
document.addEventListener('DOMContentLoaded',initWeatherClock);
