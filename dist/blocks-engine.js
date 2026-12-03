'use strict';
// A small deterministic core shared by keyboard/touch play and rule tests.
const NyangBlocks=(()=>{
 const WIDTH=10,HEIGHT=20,SHAPES=[[[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],[[2,2],[2,2]],[[0,3,0],[3,3,3],[0,0,0]],[[0,4,4],[4,4,0],[0,0,0]],[[5,5,0],[0,5,5],[0,0,0]],[[6,0,0],[6,6,6],[0,0,0]],[[0,0,7],[7,7,7],[0,0,0]]];
 function create(random=Math.random){
  const game={board:Array.from({length:HEIGHT},()=>Array(WIDTH).fill(0)),piece:null,next:null,bag:[],lines:0,score:0,over:false};
  function take(){if(!game.bag.length){game.bag=[0,1,2,3,4,5,6];for(let i=6;i>0;i--){const j=Math.floor(random()*(i+1));[game.bag[i],game.bag[j]]=[game.bag[j],game.bag[i]];}}return SHAPES[game.bag.pop()].map(r=>r.slice());}
  function fits(cells,x,y){for(let r=0;r<cells.length;r++)for(let c=0;c<cells[r].length;c++){if(!cells[r][c])continue;const xx=x+c,yy=y+r;if(xx<0||xx>=WIDTH||yy>=HEIGHT||yy>=0&&game.board[yy][xx])return false;}return true;}
  function spawn(){const cells=game.next||take();game.next=take();game.piece={cells,x:Math.floor((WIDTH-cells.length)/2),y:-1};if(!fits(cells,game.piece.x,game.piece.y))game.over=true;}
  function move(dx,dy){if(game.over)return false;const p=game.piece;if(!fits(p.cells,p.x+dx,p.y+dy))return false;p.x+=dx;p.y+=dy;return true;}
  function lock(){
   if(game.over)return 0;const p=game.piece;for(let r=0;r<p.cells.length;r++)for(let c=0;c<p.cells[r].length;c++)if(p.cells[r][c]&&p.y+r<0){game.over=true;return 0;}
   for(let r=0;r<p.cells.length;r++)for(let c=0;c<p.cells[r].length;c++)if(p.cells[r][c])game.board[p.y+r][p.x+c]=p.cells[r][c];
   const remaining=game.board.filter(row=>row.some(v=>!v)),cleared=HEIGHT-remaining.length;while(remaining.length<HEIGHT)remaining.unshift(Array(WIDTH).fill(0));game.board=remaining;game.lines+=cleared;game.score+=[0,100,300,500,800][cleared]||0;spawn();return cleared;
  }
  function step(){if(game.over)return 0;return move(0,1)?0:lock();}
  function drop(){if(game.over)return 0;let distance=0;while(move(0,1))distance++;game.score+=distance*2;return lock();}
  function rotate(direction=1){if(game.over)return false;const p=game.piece,n=p.cells.length,cells=Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>direction>0?p.cells[n-1-x][y]:p.cells[x][n-1-y]));
   for(const dy of [0,-1,-2])for(const dx of [0,-1,1,-2,2])if(fits(cells,p.x+dx,p.y+dy)){p.cells=cells;p.x+=dx;p.y+=dy;return true;}return false;
  }
  function ghostY(){if(game.over)return game.piece.y;const p=game.piece;let y=p.y;while(fits(p.cells,p.x,y+1))y++;return y;}
  Object.assign(game,{fits,move,step,drop,rotate,ghostY,lock});spawn();return game;
 }
 return {WIDTH,HEIGHT,create};
})();
