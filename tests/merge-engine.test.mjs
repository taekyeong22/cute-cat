import assert from 'node:assert/strict';
import '../dist/merge-engine.js';
const M=globalThis.NyangMerge;
for(const [input,output,score]of [[[2,2,2,2],[4,4,0,0],8],[[2,2,4,0],[4,4,0,0],4],[[4,0,4,4],[8,4,0,0],8],[[0,2,0,2],[4,0,0,0],4]]){assert.deepEqual(M.collapse(input),{row:output,score});}
const empty=()=>Array.from({length:4},()=>Array(4).fill(0));
for(const direction of ['left','right','up','down']){const board=empty();board[0][0]=2;board[0][1]=2;board[1][0]=2;const game=M.create({board,score:0,moves:0},()=>.99);assert(game.move(direction));assert.equal(game.state.moves,1);assert.equal(game.state.score,4);assert.equal(game.state.board.flat().reduce((a,b)=>a+b,0),10,'A valid move conserves tiles, then adds exactly one new 4');assert(M.valid(game.snapshot()));}
const board=[[2,4,8,16],[4,8,16,32],[8,16,32,64],[16,32,64,128]],stuck=M.create({board,score:12,moves:8},()=>0),before=stuck.snapshot();assert(!stuck.canMove());assert(!stuck.move('left'));assert.deepEqual(stuck.snapshot(),before,'An invalid move never spawns or spends a move');
const win=empty();win[0]=[1024,1024,0,0];const game=M.create({board:win,score:0,moves:9},()=>0);game.move('left');assert(game.state.won);assert.equal(game.max(),2048);assert.equal(game.state.score,2048);const resumed=M.create(game.snapshot(),()=>.5);assert.deepEqual(resumed.snapshot(),game.snapshot());assert(!M.valid({board:[[3]],score:0,moves:0}));
console.log('Passed: all four directions, once-per-turn merges, score and tile conservation, one spawn per valid move, no-op/game-over rules, 2048 win, saved-board continuation and invalid-state rejection.');
