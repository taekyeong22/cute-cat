import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T,objectModel,snowflakeRugPattern} from '../dist/models3d.js';
import {restAnchor,restBounds,restSurface} from '../dist/rest-surfaces.js';
import {animateRoomToy} from '../dist/poses3d.js';

// v117: nine Christmas room items, a fireplace with a mantel seat and a hearth spot, and a gingerbread toy.
const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{hidden:true,textContent:'',setAttribute(){},classList:{toggle(){},add(){},remove(){},contains(){return false;}},scrollIntoView(){}});return nodes.get(id);};
const state={owned:[],energy:60,joy:60,sleeping:false,meal:null,quests:{play:0}},document={visibilityState:'visible',addEventListener(){}};
const context=vm.createContext({state,document,window:{addEventListener(){}},$:node,save(){},sound(){},toast(){},say(){},progress(){},stopCareMode(){},stopRoomMovement(){},renderStats(){},setTimeout:()=>0,clearTimeout(){},questEvent(){},clamp:n=>Math.max(0,Math.min(100,n))});const run=s=>vm.runInContext(s,context);
for(const file of ['decor.js','extras.js','decor-more.js','customize.js','decor-collection.js','cozy-decor.js','decor-christmas.js','room-life.js','water.js','family.js','room-play.js'])run(fs.readFileSync(new URL('../dist/'+file,import.meta.url),'utf8'));
const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
assert(html.indexOf('decor-christmas.js')>html.indexOf('decor-holiday.js'),'The Christmas items load with the other decor scripts');

const items=JSON.parse(JSON.stringify(run('DECOR_ITEMS'))),xmas=items.filter(i=>['furniture-gingertower','bed-sleigh','shelf-fireplace','cushion-gift','rug-snowflake','lamp-candycane','plant-poinsettia','toy-gingerman','wallart-wreath'].includes(i.id));
assert.equal(xmas.length,9);assert.equal(new Set(items.map(i=>i.id)).size,items.length,'Item ids stay unique');
assert.deepEqual(xmas.map(i=>i.slot).sort(),['bed','cushion','furniture','lamp','plant','rug','shelf','toy','wallart']);
for(const item of xmas)assert(item.price>0&&item.name&&item.desc&&/^#[0-9a-f]{6}$/.test(item.color),item.id+' is a buyable shop item');
assert.equal(run("decorItem('rug-snowflake').palette.length"),3,'The rug keeps the palette the room rug uses');

// Every model builds; seats expose a rest pad at a sensible height.
const size=o=>new T.Box3().setFromObject(o).getSize(new T.Vector3());
for(const item of xmas.filter(i=>i.slot!=='rug')){const model=objectModel(item.kind,item.color),s=size(model);assert(s.toArray().every(n=>Number.isFinite(n)&&n>.05&&n<2.6),`${item.kind} has a room-sized model (${s.toArray()})`);}
for(const [kind,low,high] of [['sleighbed',.4,.6],['fireplace',1.0,1.12],['gingertower',1.4,1.65],['giftcushion',.45,.6]]){
 const model=objectModel(kind),anchor=restAnchor(model);assert(anchor&&anchor.y>low&&anchor.y<high,`${kind} rest pad height ${anchor?.y}`);
}
{const fire=objectModel('fireplace'),pad=restSurface(fire),top=restBounds(fire).max.y,candles=[];fire.traverse(n=>{if(n.isMesh&&!(function inside(p){for(;p;p=p.parent)if(p===pad)return true;return false;})(n)){const b=new T.Box3().setFromObject(n);if(b.max.y>top+.09)candles.push(b);}});
 assert(candles.length>=3,'Mantel candles stand above the pad, so resting cats are fitted around them');
 let light=null;fire.traverse(n=>{if(n.isPointLight)light=n;});assert(light,'The fire lights the room');
 assert(fire.userData.hearth,'The fireplace marks the spot in front of the fire');}
{const rug=new T.Group();snowflakeRugPattern(rug);assert(rug.children.length>=40,'Snowflakes are drawn on the rug');assert(rug.children.every(m=>!m.castShadow),'Flat flakes cast no shadows');}
{const toy=objectModel('gingerman'),before=toy.position.clone();animateRoomToy(toy,'gingerman',.3,true);assert(!toy.position.equals(before)||toy.rotation.y!==0,'The gingerbread toy wobbles when played with');}

// The fireplace takes the cabinet slot: its mantel is a perch and the hearth is a new resting place.
run("state.decor={...DEFAULT_DECOR};");
assert.equal(run("furnitureTarget('hearth')"),null,'No hearth without a fireplace');
const places=()=>{const seen=new Set();for(let i=0;i<60;i++){const a=run(`chooseCatRoomActivity('first',.9,${(i+.5)/60})`);if(a.type==='simple')seen.add(a.kind);}return seen;};
run("nextRoomActivity=0;roomMovement=null;initRoomPlayState();nextGroomAt=Date.now()+60000;nextBugVisit=Date.now()+60000;roomSceneApi={describe:key=>({itemId:roomPropItem(key)})};");
assert(!places().has('hearth'),'Cats only choose the hearth when a fireplace is in the room');
run("state.decor.shelf='shelf-fireplace';state.decor.toy='toy-gingerman';");
const hearth=run("furnitureTarget('hearth')");assert.equal(hearth.name,'벽난로 앞에서 불을 쬐며 꾸벅꾸벅 졸아요');
assert.equal(run("furnitureTarget('shelf').name"),'벽난로 선반 위에 사뿐 올라가 쉬고 있어요');
assert.equal(run("furnitureTarget('toy').name"),'진저맨 인형을 앞발로 톡톡 굴리며 놀고 있어요');
assert(places().has('hearth'),'With a fireplace the hearth joins the places a cat visits');
assert(run("SEAT_KINDS.includes('hearth')"),'A cat warming up by the fire keeps its seat through care popups');
assert(run("roomStayDuration('hearth')")>=36000,'Dozing by the fire lasts as long as the high perches');
assert(run("roomAnticChoices().some(c=>c.key==='toy')"),'The gingerbread toy can be carried around like the other plush toys');
run("state.decor.shelf='shelf-rattan';");assert.equal(run("furnitureTarget('shelf').name"),'책장 위에 사뿐 올라가 쉬고 있어요','Other cabinets keep their words');
// v121: patterned Christmas wallpapers and floors.
{const {wallPatternMaterial,floorPlankColor,floorIcing,isWallPattern}=await import('../dist/decor-patterns3d.js');
 const pick=id=>items.find(i=>i.id===id);for(const id of ['wall-candystripe','wall-snowfall','floor-peppermint','floor-gingerbread'])assert(pick(id)&&pick(id).price>0&&/^#[0-9a-f]{6}$/.test(pick(id).color),id+' is a buyable shop item');
 for(const id of ['wall-candystripe','wall-snowfall']){const item=pick(id),m=wallPatternMaterial(item,item.color,[3,3.7],[-1.5,-.05]);assert(isWallPattern(item)&&m.map.image.data.length===128*128*4,id+' paints a wallpaper tile');assert(Math.abs(m.map.repeat.x*({candystripe:.6,snowflake:.85})[item.pattern]-3)<1e-9,'Wallpaper tiles keep their size in room units');
  const px=m.map.image.data,colours=new Set();for(let i=0;i<px.length;i+=4*97)colours.add(px[i]+','+px[i+1]+','+px[i+2]);assert(colours.size>3,id+' has a visible pattern');}
 assert.equal(wallPatternMaterial(pick('wall-sage'),'#e7ebdb',[1,1]),null,'Plain wallpapers stay plain');
 const check=pick('floor-peppermint');assert.notEqual(floorPlankColor(check,0,0,'x'),floorPlankColor(check,0,1,'x'),'Peppermint planks alternate');assert.equal(floorIcing(check),null);
 assert.equal(floorIcing(pick('floor-gingerbread')),null,'Gingerbread planks have no white lines');assert.notEqual(floorPlankColor(pick('floor-gingerbread'),0,0,'x'),floorPlankColor(pick('floor-gingerbread'),0,1,'x'),'Gingerbread planks alternate two cinnamon tones');assert.equal(floorPlankColor(pick('floor-oak'),1,2,'#ded2bb'),'#ded2bb','Plain floors keep their colour');}
console.log('Passed: nine Christmas items with seats and lights, fireplace mantel perch and hearth spot, snowflake rug and gingerbread toy, patterned wallpapers and floors.');
