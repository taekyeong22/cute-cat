// v136: a phone held sideways shows every screen at once, without scrolling (landscape.css does the layout).
(()=>{const mq=matchMedia('(orientation:landscape) and (max-height:500px) and (min-width:540px) and (pointer:coarse)'),root=document.documentElement;
const TABS=[['care','돌보기'],['status','상태'],['family','가족'],['chat','대화'],['quest','미션'],['weather','날씨']];
const layout=document.querySelector('.game-layout'),bar=document.createElement('nav');bar.className='land-tabs';
bar.innerHTML=TABS.map(([id,name])=>`<button type="button" data-tab="${id}">${name}</button>`).join('');layout?.appendChild(bar);
const show=id=>{root.dataset.tab=id;for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.tab===id));const log=document.querySelector('#chatLog');if(id==='chat'&&log)log.scrollTop=log.scrollHeight;};
bar.addEventListener('click',e=>{const b=e.target.closest('button');if(b)show(b.dataset.tab);});show('care');
// The shop shows one page of goods at a time instead of a long list.
const list=document.querySelector('#decorItems'),pager=document.createElement('div');let page=0,shownList='';
pager.className='land-pager';pager.style.visibility='hidden';pager.innerHTML='<button type="button" data-step="-1" aria-label="이전 상품">‹</button><span></span><button type="button" data-step="1" aria-label="다음 상품">›</button>';list?.after(pager);
function paginate(){if(!list)return;const items=[...list.children];for(const x of items)x.classList.remove('land-off');if(!list.clientHeight)shownList='';if(!mq.matches||!items.length||!list.clientHeight){pager.style.visibility='hidden';return;}
 const key=decorStudioMode+':'+decorCategory+':'+items.length,fresh=key!==shownList;shownList=key;
 const cols=getComputedStyle(list).gridTemplateColumns.split(' ').length,rows=Math.max(1,Math.floor((list.clientHeight+6)/(items[0].offsetHeight+6))),per=cols*rows,pages=Math.ceil(items.length/per);
 // A newly opened list starts on the page that holds the chosen item.
 if(fresh)page=Math.floor(Math.max(0,items.findIndex(x=>x.matches('.selected')))/per);
 page=Math.min(Math.max(page,0),pages-1);items.forEach((x,i)=>x.classList.toggle('land-off',Math.floor(i/per)!==page));pager.style.visibility=pages<2?'hidden':'visible';pager.querySelector('span').textContent=`${page+1} / ${pages}`;}
pager.addEventListener('click',e=>{const b=e.target.closest('button');if(b){page+=+b.dataset.step;paginate();}});
if(list){new MutationObserver(()=>requestAnimationFrame(paginate)).observe(list,{childList:true});new ResizeObserver(()=>requestAnimationFrame(paginate)).observe(list);}
// The coins and the save button move up into the top bar, and go back when the phone is upright.
const header=document.querySelector('.header-right'),remember=(q,to)=>{const el=document.querySelector(q);return el&&to&&{el,to,home:el.parentNode,next:el.nextSibling};};
// With two cats, their name buttons sit under the tabs so either one can be picked from the care screen.
const moved=[remember('.intro .wallet',header),remember('#saveBtn',header),remember('#familyTabs',layout)].filter(Boolean);
// The photo colour screen keeps the pictures on the left and splits its long controls into tabs.
const photo=document.querySelector('#photoFur'),previews=photo?.querySelector('.photo-fur-previews');
if(previews){const tabs=document.createElement('nav');tabs.className='land-photo-tabs';tabs.innerHTML=[['coat','무늬 유형'],['fit','추출·영역'],['color','색 조정']].map(([id,name])=>`<button type="button" data-tab="${id}">${name}</button>`).join('');previews.after(tabs);
 const pick=id=>{photo.dataset.tab=id;for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.tab===id));if(id==='color')document.querySelector('#photoFurAdjust').open=true;};
 tabs.addEventListener('click',e=>{const b=e.target.closest('button');if(b)pick(b.dataset.tab);});pick('coat');}
// A ball placed for the old screen shape is brought back inside the play field.
addEventListener('resize',()=>requestAnimationFrame(()=>{const field=document.querySelector('#playfield'),ball=field?.querySelector('button');if(!ball||!field.clientWidth)return;
 for(const [side,size,box] of [['left','offsetWidth','clientWidth'],['top','offsetHeight','clientHeight']])if(ball.style[side])ball.style[side]=`${Math.min(parseFloat(ball.style[side]),Math.max(0,field[box]-ball[size]-8))}px`;}));
function apply(){root.classList.toggle('land',mq.matches);for(const m of moved)if(mq.matches)m.to===header?m.to.prepend(m.el):m.to.appendChild(m.el);else if(m.el.parentNode===m.to)m.home.insertBefore(m.el,m.next);if(mq.matches)scrollTo(0,0);paginate();}
mq.addEventListener('change',apply);apply();
})();
