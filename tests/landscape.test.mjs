// v136: the sideways-phone layout only applies there, moves a few elements and puts them back.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
const html=src('index.html'),css=src('landscape.css'),js=src('landscape.js');

const build=html.match(/name="nyang-build" content="(\d+)"/)[1];
assert(Number(build)>=136);
for(const f of ['landscape.css','landscape.js'])assert(new RegExp(f.replace('.','\\.')+'\\?v=\\d+').test(html),f+' is linked');
assert(html.indexOf('landscape.js')>html.indexOf('game.js'),'the layout script runs after the game');

// Every rule is limited to html.land, apart from hiding the two added controls elsewhere.
const rules=css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/@media[^{]+\{/g,'').match(/[^{}]+(?=\{)/g).map(s=>s.trim()).filter(Boolean);
for(const selector of rules)for(const part of selector.split(/,(?![^()]*\))/))
 assert(part.trim().startsWith('html.land')||['.land-tabs','.land-pager','.land-photo-tabs'].includes(part.trim()),'rule outside landscape: '+part.trim());

// Run the script against a tiny page.
const element=(name,parent)=>{const el={name,children:[],parentNode:null,dataset:{},style:{},hidden:false,
 get nextSibling(){const s=this.parentNode?.children;return s?s[s.indexOf(this)+1]||null:null;},
 get firstChild(){return this.children[0]||null;},
 detach(){if(this.parentNode)this.parentNode.children.splice(this.parentNode.children.indexOf(this),1);this.parentNode=null;},
 appendChild(c){c.detach();this.children.push(c);c.parentNode=this;return c;},
 prepend(c){c.detach();this.children.unshift(c);c.parentNode=this;},
 insertBefore(c,next){c.detach();const i=next?this.children.indexOf(next):this.children.length;this.children.splice(i,0,c);c.parentNode=this;},
 after(c){const p=this.parentNode;p.insertBefore(c,this.nextSibling);},
 set innerHTML(v){for(const m of v.matchAll(/data-tab="(\w+)"/g)){const b=element('button');b.dataset.tab=m[1];this.appendChild(b);}},
 setAttribute(k,v){this[k]=v;},addEventListener(){},querySelector(){return null;}};parent?.appendChild(el);return el;};
const body=element('body'),header=element('header',body),intro=element('intro',body),wallet=element('wallet',intro),footer=element('footer',body),save=element('save',footer),sidebar=element('sidebar',body),family=element('family',sidebar),layout=element('layout',body);
const found={'.game-layout':layout,'.header-right':header,'.intro .wallet':wallet,'#saveBtn':save,'#familyTabs':family};
let change,query;const media={matches:false,addEventListener:(_,f)=>change=f},classes=new Set();
const context={matchMedia:q=>{query=q;return media;},addEventListener(){},requestAnimationFrame:f=>f(),scrollTo(){},
 document:{documentElement:{dataset:{},classList:{toggle:(c,on)=>on?classes.add(c):classes.delete(c)}},querySelector:q=>found[q]||null,createElement:n=>element(n)}};
vm.runInNewContext(js,context);
assert.match(query,/orientation:landscape/);assert.match(query,/max-height:500px/);assert.match(query,/pointer:coarse/);assert.match(query,/min-width:540px/,'a keyboard shrinking an upright phone is not landscape');
const home=()=>[wallet.parentNode,save.parentNode,family.parentNode];
assert.deepEqual(home(),[intro,footer,sidebar],'upright nothing moves');assert(!classes.has('land'));
assert.equal(context.document.documentElement.dataset.tab,'care');
for(let turn=0;turn<2;turn++){
 media.matches=true;change();assert(classes.has('land'));assert.deepEqual(home(),[header,header,layout]);
 media.matches=false;change();assert(!classes.has('land'));assert.deepEqual(home(),[intro,footer,sidebar],'turning upright restores everything');
}
console.log('Landscape layout checks passed');
