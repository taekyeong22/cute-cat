// v125: the window frame and the raised wall shelf, drawn from the bought 창틀/벽선반 items (decor-nooks.js).
// The room (scene3d.js) and the shop thumbnails (graphics3d.js) share these builders.
// Sizes and places match the old fixed window and shelf, and trims hang below or in front of the seats,
// so the sill and shelf pads where cats rest are unchanged.
import {EXTRA,group,box,ball,mat} from './models3d.js?v=137';

export const SILL_FALLBACK={id:'sill-cream',kind:'plain',color:'#f3ead5',bars:'#fff0d7',sill:'#c6ae85'};
export const WALL_SHELF_FALLBACK={id:'wallshelf-oak',kind:'plain',color:'#bea381'};
const BOOKS=['#b4bba2','#d1aaa2','#d6bf8f','#b5b6c8'];

// Window parts in the window group's space (the group sits at the back wall). Returns {frame,sky,sill}.
export function buildWindow(parent,item=SILL_FALLBACK){
 const frame=group(parent);
 box(frame,item.color,0,0,0,2.36,2.16,.17);box(frame,'#bbcfce',0,0,.11,2.13,1.93,.05);
 const sky=group(frame,0,0,.16);
 for(const x of [-1.1,0,1.1])box(frame,item.bars,x,0,.28,.075,2.13,.14);
 for(const y of [-1.03,.05,1.04])box(frame,item.bars,0,y,.28,2.3,.075,.14);
 const sill=box(parent,item.sill,0,-1.13,.425,2.6,.16,1.05);sill.name='window-sill';sill.userData.isCatRestSurface=true;
 if(item.kind==='flowerbox')for(const sd of [-1,1]){const x=sd*.88;box(parent,'#b48e6c',x,-1.17,1.06,.62,.2,.2);box(parent,'#7f9b6c',x,-1.06,1.06,.56,.04,.15);
  for(let i=0;i<4;i++){const f=ball(parent,['#e49aa0','#f2d27c','#c9a0d6','#f3f0ea'][(i+(sd>0?2:0))%4],x-.21+i*.14,-1+(i%2)*.04,1.06+(i%2?.03:-.03),.065);f.castShadow=false;f.name='window-flower';}}
 if(item.kind==='xmas')for(let i=0;i<=22;i++){const u=i/22*2-1,x=u*1.22,y=1.1-.2*(1-u*u);const leaf=ball(frame,i%2?'#5c8a5c':'#4f7d52',x,y,.36,.085);leaf.castShadow=false;leaf.name='window-garland';
  if(i%3===1){const lit=['#f0c64f','#d65a55','#7fb4d8'][(i/3|0)%3],bulb=ball(frame,lit,x,y-.11,.4,.045);bulb.material=mat(lit,{emissive:lit,emissiveIntensity:.55});bulb.castShadow=false;bulb.name='window-bulb';}}
 EXTRA.sill[item.kind]?.(parent,frame,item);
 return{frame,sky,sill};
}

// The wall shelf board (the cat-rest pad) and its trim, in room space. Returns the board.
export function buildWallShelf(shelf,item=WALL_SHELF_FALLBACK){
 const board=box(shelf,item.color,.65,1.96,-2.84,2.6,.16,1.08);board.name='cat-rest-surface';
 if(item.kind==='bracket')for(const x of [-.3,1.6]){box(shelf,item.trim,x,1.6,-3.34,.07,.56,.06).name='shelf-bracket';const brace=box(shelf,item.trim,x,1.66,-3.05,.06,.07,.62);brace.rotation.x=-.72;brace.name='shelf-bracket';}
 if(item.kind==='cloud')for(const [x,y,r] of [[-.55,1.8,.22],[-.2,1.74,.3],[.25,1.7,.36],[.72,1.73,.32],[1.18,1.69,.36],[1.6,1.74,.3],[1.92,1.8,.2]]){const c=ball(shelf,item.trim,x,y,-2.42,r);c.scale.y=r*.62;c.scale.z=r*.8;c.name='shelf-cloud';}
 if(item.kind==='garland')for(let i=0;i<=26;i++){const u=i/26,x=-.6+u*2.5,y=1.86-Math.abs(Math.sin(u*Math.PI*3))*.14,leaf=ball(shelf,i%2?item.trim:'#4f7d52',x,y,-2.27,.07);leaf.castShadow=false;leaf.name='shelf-garland';if(i%4===2)ball(shelf,'#cf4f4c',x,y-.07,-2.22,.04).name='shelf-garland';}
 EXTRA.wallshelf[item.kind]?.(shelf,board,item);
 return board;
}

// Shop thumbnails: a small window with its sill, or the shelf on a strip of wall with its books.
export function windowSwatch(item){const g=group(),w=group(g,0,1.1,0);buildWindow(w,item);g.scale.setScalar(.5);return g;}
export function wallShelfSwatch(item){const g=group(),w=group(g,-.65,-1.6,2.84);box(g,'#d8d3c4',0,.25,-.53,2.8,1.4,.08);buildWallShelf(w,item);
 for(let i=0;i<4;i++){const h=.46+(i%2)*.06;box(w,BOOKS[i],.60+i*.17,2.04+h/2,-2.48,.12,h,.27);}g.scale.setScalar(.5);return g;}
