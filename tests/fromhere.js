const {chromium}=require('playwright');
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>sessionStorage.setItem('touchtime.intro','1'));await p.goto('http://localhost:8765/');await p.waitForTimeout(300);
const T=async()=>(await p.locator('#timer').innerText()).toLowerCase();const app=async()=>(await p.locator('#app').innerText()).toLowerCase();
await p.click('[data-action=open-practice][data-id=ball]');const pname=await p.locator('.detail h2').innerText();
const names=await p.$$eval('.detail [data-action=open-drill] h3',h=>h.map(x=>x.textContent.replace(/^\d+\. /,'')));
await p.evaluate(()=>{const f=TT.TESTS;});
await p.click('.detail [data-action=open-drill][data-index="2"]');
let a=await app();ok(a.includes('start practice here')&&a.includes('drill 3 of '+names.length),'drill 3 opened from the practice: Start practice here');
ok(!a.includes('do just this drill')&&!a.includes('do drill'),'no single-drill button inside a practice');
await p.evaluate(()=>{});
// use 1-second drills for speed
await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-action=length]')][0];b.dataset.value='1';b.click()});
await p.click('[data-action=start-practice-here]');let t=await T();
ok(t.includes('drill 3 of '+names.length)&&t.includes(names[2].toLowerCase()),'run starts at drill 3 ('+names[2]+')');
await p.click('[data-action=practice-go]');await p.waitForTimeout(4400);t=await T();
ok(t.includes('next drill in')&&t.includes('drill 4 of')&&t.includes(names[3].toLowerCase()),'break + preview of drill 4 after drill 3');
await p.click('text=Return to practice');await p.waitForTimeout(200);
ok((await p.locator('.detail h2').innerText())===pname,'Return to practice lands on the practice page');
await p.click('.detail [data-action=open-drill][data-index="'+(names.length-1)+'"]');ok((await app()).includes('last drill in this practice'),'last drill says it’s the last one');

await p.click('[data-action=close-drill]');await p.click('[data-action=close-practice]');await p.click('.tab:has-text("Drills")');await p.click('#results [data-action=open-drill]>>nth=0');
a=await app();ok(!a.includes('start practice here')&&a.includes('do drill'),'from the Drills tab: just Do drill as before');
console.log('errors:',errs.length?errs:'none');console.log(fails?fails+' FAILED':'ALL PASSED');await b.close()})();
