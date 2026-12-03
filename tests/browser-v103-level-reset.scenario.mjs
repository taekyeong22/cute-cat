export default async function(page){
 const R=(f,a)=>page.evaluate(f,a);
 const size=id=>R(id=>{const a=window.__actors.get(id);const b=new window.__T.Box3().setFromObject(a);return +(b.max.y-b.min.y).toFixed(3);},id);
 await R(()=>{state.xp=xpThreshold(22);commit();});await page.waitForTimeout(1200);
 await R(()=>{adoptSecondCat('두부','');});await page.waitForTimeout(1500);
 await R(()=>{familyCat('second').xp=xpThreshold(8);selectFamilyCat('first');commit();});await page.waitForTimeout(1200);
 const h0=await size('first');
 await R(()=>openAudioSettings());await page.waitForTimeout(300);
 const label0=await R(()=>({t:$('#resetCatLevel').textContent,d:$('#resetCatLevel').disabled}));
 await page.locator('#resetCatLevel').click();const armed=await R(()=>$('#resetCatLevel').textContent);
 await page.waitForTimeout(4300);const disarmed=await R(()=>({t:$('#resetCatLevel').textContent,lv:levels()}));
 await page.locator('#resetCatLevel').click();await page.waitForTimeout(400);
 await page.locator('dialog#audioSettings').screenshot({path:'/home/claude/tools/lr-armed.png'});
 await page.locator('#resetCatLevel').click();await page.waitForTimeout(1500);
 const after=await R(()=>({lv:levels(),first:growthProgress(familyCat('first')).level,second:growthProgress(familyCat('second')).level,btn:$('#resetCatLevel').textContent,dis:$('#resetCatLevel').disabled,hint:$('#audioHint').textContent,levelText:$('#level').textContent,saved:(()=>{const s=JSON.parse(localStorage.getItem('nyang-day-v1'));return JSON.stringify(s).length>0;})()}));
 await page.locator('dialog#audioSettings').screenshot({path:'/home/claude/tools/lr-done.png'});
 await R(()=>closeAudioSettings());await page.waitForTimeout(1500);const h1=await size('first');
 // reload: persisted?
 await page.reload();await page.waitForTimeout(3000);await page.locator('text=소리 없이 시작').first().click().catch(()=>{});await page.waitForTimeout(1500);
 const reloaded=await R(()=>({first:growthProgress(familyCat('first')).level,second:growthProgress(familyCat('second')).level}));
 console.log(JSON.stringify({label0,armed,disarmed,after,h0,h1,reloaded}));
}
