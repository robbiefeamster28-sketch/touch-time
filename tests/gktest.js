const {chromium}=require('playwright');
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>sessionStorage.setItem('touchtime.intro','1'));await p.goto('http://localhost:8765/');await p.waitForTimeout(300);
const app=async()=>(await p.locator('#app').innerText()).toLowerCase();
await p.click('.tab:has-text("Drills")');await p.click('.chip:has-text("Goalkeeper")');
const gk=await p.$$eval('#results [data-action=open-drill]',e=>e.map(x=>x.dataset.id));ok(gk.length===54,'Goalkeeper topic lists 54 drills');
const groups=await p.$$eval('#results h3.grp',h=>h.map(x=>x.textContent));ok(groups.length>=8,'grouped by family: '+groups.join(' | '));
let bad=[];for(const id of gk){await p.click(`#results [data-id="${id}"][data-action=open-drill]`);const a=await app();if(!a.includes('how to do it')||!a.includes('what you need')||!a.includes('in the video')||await p.locator('.detail svg.pitch').count()!==1)bad.push(id);await p.click('[data-action=close-drill]')}
ok(bad.length===0,'all 54 goalkeeper drill pages open with demo, video text, needs, steps '+bad.join(','));
await p.click('.chip:has-text("Passing")');const lp=await p.$$eval('#results [data-action=open-drill]',e=>e.map(x=>x.dataset.id).filter(i=>i.startsWith('lp_')));ok(lp.length===9,'9 long-pass drills under Passing');
bad=[];for(const id of lp){await p.click(`#results [data-id="${id}"][data-action=open-drill]`);if(!(await app()).includes('how to do it'))bad.push(id);await p.click('[data-action=close-drill]')}ok(bad.length===0,'long-pass pages open');
await p.fill('.srch','long pass');ok((await p.locator('#results .row').count())>=9,'search "long pass" finds them');await p.fill('.srch','');
await p.click('.tab:has-text("Train")');
for(const id of ['gk_hand','gk_tb','gk_feet','gk_dive','gk_vdive','gk_dist','gk_full','lp']){
  await p.click(`[data-action=open-practice][data-id="${id}"]`);const n=await p.locator('.detail [data-action=open-drill]').count();
  await p.evaluate(()=>{const b=document.querySelector('[data-action=length]');b.dataset.value='1';b.click()});
  await p.click('[data-action=start-practice]');await p.click('[data-action=practice-go]');await p.waitForTimeout(4400);
  const t=(await p.locator('#timer').innerText()).toLowerCase();ok(n>=8&&t.includes('next drill in')&&t.includes('drill 2 of '+n),'practice '+id+': '+n+' drills, runs with the break');
  await p.click('text=Return to practice');await p.click('[data-action=close-practice]');}
await p.click('.tab:has-text("Rewards")');ok((await app()).includes('goalkeeper'),'Goalkeeper shows in topic mastery');
console.log('errors:',errs.length?errs:'none');console.log(fails?fails+' FAILED':'ALL PASSED');await b.close()})();
