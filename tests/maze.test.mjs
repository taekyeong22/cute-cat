import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {T} from '../dist/models3d.js';
import {createPlaySet} from '../dist/play-scenes3d.js';

// v127: an 11×11 maze with loops; the house is the farthest dead end and the fish sit at dead ends off the way home.
const context=vm.createContext({Math,MINI_GAMES:[]});vm.runInContext(fs.readFileSync(new URL('../dist/extra-games.js',import.meta.url),'utf8'),context);
const run=c=>vm.runInContext(c,context);
assert.equal(run('MAZE_SIZE'),11);assert.equal(run('MAZE_SECONDS'),75);
assert.equal(run("MINI_GAMES.find(g=>g.id==='maze').time"),'75초','The game card shows the new time limit');
let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;context.rand=rand;
const bfs=(m,a)=>{const d=new Map([[a,0]]),q=[a];while(q.length){const c=q.shift();for(const s of [1,-1,m.size,-m.size]){const n=c+s;if(!m.cells[n]&&!d.has(n)){d.set(n,d.get(c)+1);q.push(n);}}}return d;};
let deadEndFish=0,fishTotal=0;
for(let k=0;k<200;k++){
 const m=JSON.parse(JSON.stringify(run('makeCatMaze(MAZE_SIZE,rand)'))),n=m.size,open=m.cells.map((v,i)=>v?-1:i).filter(i=>i>=0);
 assert.equal(n,11);assert.equal(m.cells.length,121);
 for(let i=0;i<n;i++)for(const c of [i,i*n,i*n+n-1,(n-1)*n+i])assert.equal(m.cells[c],1,'The border is closed');
 const d=bfs(m,m.start);assert.equal(d.size,open.length,'Every open cell is reachable');
 // Two extra openings over a spanning tree: edges = cells - 1 + loops.
 const edges=open.reduce((a,i)=>a+(m.cells[i+1]?0:1)+(m.cells[i+n]?0:1),0);assert.equal(edges,open.length-1+2,'Two loops');
 const rooms=[...d.keys()].filter(i=>i%n%2===1&&Math.floor(i/n)%2===1);
 assert.equal(rooms.length,25);const deg=i=>[1,-1,n,-n].filter(s=>!m.cells[i+s]).length,ends=rooms.filter(r=>r!==m.start&&deg(r)===1);assert.equal(deg(m.exit),1,'The house is at a dead end, so no route passes through it');assert.equal(d.get(m.exit),Math.max(...ends.map(r=>d.get(r))),'The house is the farthest dead end');assert.equal(m.shortest,d.get(m.exit));
 assert.equal(new Set(m.fish).size,3);assert(m.fish.every(f=>rooms.includes(f)&&f!==m.start&&f!==m.exit),'Fish wait in rooms');
 const back=bfs(m,m.exit);assert(m.fish.every(f=>d.get(f)+back.get(f)>m.shortest),'Fish are off every shortest way home');
 for(const f of m.fish){fishTotal++;if([1,-1,n,-n].filter(s=>!m.cells[f+s]).length===1)deadEndFish++;}
 assert(m.shortest>=16,'The way home is long enough to need some thought');
}
assert(deadEndFish/fishTotal>.8,'Fish usually hide at dead ends');

// The page and the 3D board follow the maze size.
const src=fs.readFileSync(new URL('../dist/extra-games.js',import.meta.url),'utf8');
assert.match(src,/style\.gridTemplateColumns=`repeat\(\$\{m\.size\},minmax\(0,1fr\)\)`/);assert.match(src,/deadline=Date\.now\(\)\+MAZE_SECONDS\*1000/);
const set=createPlaySet('maze',1,{},()=>null,{size:11});assert.equal(set.size,11);assert(Math.abs(set.step*11-5.6)<1e-9,'The board keeps its size');
const tiles=set.root.children.filter(c=>c.isMesh).length;assert(tiles>=121,'One tile per maze cell');
assert.equal(createPlaySet('maze').size,7,'The default board is unchanged');
const play=fs.readFileSync(new URL('../dist/play3d.js',import.meta.url),'utf8');assert.match(play,/kind==='maze'\?\{size:Math\.round\(Math\.sqrt\(/);assert(!/i%7-3/.test(play),'No 7×7 positions are hard-coded');
// Phones: double-tapping the arrows must not zoom the page.
const css=fs.readFileSync(new URL('../dist/style.css',import.meta.url),'utf8');assert.match(css,/\.maze-controls button\{[^}]*touch-action:manipulation/);assert.match(css,/\.cat-maze,\.maze-controls\{touch-action:manipulation\}/);
// v129: a step updates the cells in place. Rebuilding them (innerHTML) removed the 3D canvas for a frame and let the
// emoji rows grow, so on phones the board — and the 3D camera fitted to it — flickered bigger and back on every step.
{
 const els=new Map(),el=id=>{if(!els.has(id))els.set(id,{id,style:{},dataset:{},textContent:'',children:[],listeners:{},rebuilds:0,
  addEventListener(t,f){this.listeners[t]=f;},focus(){},click(){this.listeners.click?.();},
  insertAdjacentHTML(where,html){for(const m of html.matchAll(/<span class="([^"]*)"><\/span>/g)){const cls=new Set(m[1].split(' '));this.children.push({dataset:{},textContent:'',classList:{toggle:(c,on)=>on?cls.add(c):cls.delete(c),contains:c=>cls.has(c)}});}},
  querySelectorAll(){return this.children;}});return els.get(id);};
 const maze=el('#catMaze');Object.defineProperty(maze,'innerHTML',{set(v){this.rebuilds++;this.children=[];},get(){return '';}});
 el('#catMaze').children.unshift({canvas:true,dataset:{},classList:{toggle(){},contains:()=>false}});
 const body=el('#modalBody');let bodyHtml='';Object.defineProperty(body,'innerHTML',{set(v){bodyHtml=v;},get(){return bodyHtml;}});
 const session={timers:[]},ctx=vm.createContext({Math,MINI_GAMES:[],Date,miniSession:session,$:id=>el(id),sound(){},finishMiniGame(){},setInterval:()=>0,document:{addEventListener(){}}});
 vm.runInContext(src,ctx);vm.runInContext('startMazeGame()',ctx);
 const cells=()=>maze.children.filter(c=>!c.canvas),first=cells();
 assert.equal(first.length,121,'One cell per maze square');assert.equal(maze.children[0].canvas,true,'The 3D canvas is kept');
 for(const id of ['#mazeRight','#mazeDown','#mazeLeft','#mazeUp','#mazeRight','#mazeDown'])el(id).click();
 assert.equal(maze.rebuilds,0,'Moving never rebuilds the board');assert.equal(maze.children[0].canvas,true,'The 3D canvas stays on the board');
 assert(cells().every((c,i)=>c===first[i]),'The same cell nodes are reused');
 assert.equal(cells().filter(c=>c.classList.contains('maze-player')).length,1,'Exactly one player cell');
 assert.equal(cells().filter(c=>c.dataset.mazeKind==='cat').length,1);assert.equal(cells().filter(c=>c.dataset.mazeKind==='home').length,1);
 assert.match(css,/\.maze-cell\{[^}]*line-height:1;min-width:0;min-height:0;overflow:hidden/,'An emoji cannot make its row taller than the cell');
}
console.log('Passed: 11×11 maze with two loops, house at the farthest dead end, dead-end fish off the way home, 75 s, sized 3D board, no double-tap zoom, no board flicker on a step.');
