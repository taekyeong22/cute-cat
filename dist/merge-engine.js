(function(root){
 'use strict';
 const SIZE=4;
 function valid(saved){return saved&&Array.isArray(saved.board)&&saved.board.length===4&&saved.board.every(row=>Array.isArray(row)&&row.length===4&&row.every(v=>Number.isInteger(v)&&v>=0&&v<=131072&&(v===0||(v&(v-1))===0)))&&saved.board.some(row=>row.some(n=>n>0))&&Number.isFinite(saved.score)&&saved.score>=0&&Number.isInteger(saved.moves)&&saved.moves>=0;}
 function collapse(row){const input=row.filter(Boolean),out=[];let score=0;for(let i=0;i<input.length;i++){if(input[i]===input[i+1]){const n=input[i]*2;out.push(n);score+=n;i++;}else out.push(input[i]);}while(out.length<4)out.push(0);return{row:out,score};}
 function create(saved=null,random=Math.random){
  const state=valid(saved)?{board:saved.board.map(r=>[...r]),score:Math.floor(saved.score),moves:saved.moves,won:!!saved.won||saved.board.some(row=>row.some(n=>n>=2048)),continued:!!saved.continued,finished:!!saved.finished}:{board:Array.from({length:4},()=>Array(4).fill(0)),score:0,moves:0,won:false,continued:false,finished:false};
  const roll=()=>Math.max(0,Math.min(.999999,Number(random())||0));
  function spawn(){const empty=[];for(let r=0;r<4;r++)for(let c=0;c<4;c++)if(!state.board[r][c])empty.push([r,c]);if(!empty.length)return false;const [r,c]=empty[Math.floor(roll()*empty.length)];state.board[r][c]=roll()<.9?2:4;return true;}
  function canMove(){return state.board.some((row,r)=>row.some((n,c)=>n===0||c<3&&n===row[c+1]||r<3&&n===state.board[r+1][c]));}
  function move(direction){if(state.finished||!['left','right','up','down'].includes(direction))return false;const before=JSON.stringify(state.board);let score=0;
   for(let i=0;i<4;i++){const points=Array.from({length:4},(_,j)=>direction==='left'?[i,j]:direction==='right'?[i,3-j]:direction==='up'?[j,i]:[3-j,i]),result=collapse(points.map(([r,c])=>state.board[r][c]));score+=result.score;points.forEach(([r,c],j)=>state.board[r][c]=result.row[j]);}
   if(JSON.stringify(state.board)===before)return false;state.score+=score;state.moves++;state.won ||=state.board.some(row=>row.some(n=>n>=2048));spawn();return true;
  }
  if(!valid(saved)){spawn();spawn();}return{state,move,spawn,canMove,max:()=>Math.max(...state.board.flat()),snapshot:()=>JSON.parse(JSON.stringify(state))};
 }
 root.NyangMerge=Object.freeze({SIZE,create,collapse,valid});
})(globalThis);
