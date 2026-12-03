/* Phones (Safari especially) can keep an old index.html, which keeps loading old game files.
   Compare this page's build number with the server's and reload once onto the newest build.
   Saved progress lives in localStorage (nyang-day-v1) and is not touched. */
(function(){
 'use strict';
 const meta=document.querySelector('meta[name="nyang-build"]'),current=Number(meta?.content||0),KEY='nyang-build-reload';
 async function check(){
  if(!current||typeof fetch!=='function')return;
  try{
   const response=await fetch(location.pathname+'?build-check='+Date.now(),{cache:'no-store'});
   if(!response.ok)return;
   const match=(await response.text()).match(/name="nyang-build" content="(\d+)"/),latest=match?Number(match[1]):0;
   if(!(latest>current))return;
   let tried=null;try{tried=sessionStorage.getItem(KEY);}catch{}
   if(tried===String(latest))return; // reload at most once per new build, never loop
   try{sessionStorage.setItem(KEY,String(latest));}catch{}
   const url=new URL(location.href);url.searchParams.set('v',String(latest));location.replace(url.toString());
  }catch{}
 }
 check();
 // Coming back to a tab left open for a while: check again, but never in the middle of a dialog.
 let hiddenAt=0;
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){hiddenAt=Date.now();return;}
  if(hiddenAt&&Date.now()-hiddenAt>10*60*1000&&!document.querySelector('dialog[open]'))check();
 });
})();
