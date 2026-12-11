const {chromium}=require('playwright');
const URL='http://localhost:8765/';
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
// Stand-in for claude.ai's online storage, shared across "devices" via window.__seed.
const mockCloud=`(function(){var data=window.__seed||{};window.__cloud=data;
function ref(path){return{get:function(){return Promise.resolve({exists:path in data,data:function(){return data[path]&&JSON.parse(data[path])}})},
set:function(v){data[path]=JSON.stringify(v);return Promise.resolve()},delete:function(){delete data[path];return Promise.resolve()},
collection:function(n){return{doc:function(id){return ref(path+'/'+n+'/'+id)}}}}}
window.claude={use:function(n){return new Promise(function(r){setTimeout(function(){r(n==='user'?{id:function(){return Promise.resolve('u_test')}}:n==='db'?{doc:ref}:null)},50)})}}})();`;
async function newDevice(b,opts={}){const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});
if(opts.seed!==undefined)await ctx.addInitScript('window.__seed='+JSON.stringify(opts.seed)+';'+mockCloud);
if(opts.legacy)await ctx.addInitScript(l=>{if(!localStorage.getItem('touchtime.players'))for(const k in l)localStorage.setItem(k,l[k])},opts.legacy);
const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error')p.errs.push(m.text())});
p.on('dialog',d=>{p.errs.push('dialog used: '+d.message());d.dismiss()});p.on('response',r=>{if(r.status()>=400)p.errs.push(r.status()+' '+r.url())});
await p.goto(URL);await p.waitForTimeout(400);return p}
const txt=p=>p.locator('#app').innerText();
async function signUp(p,first,last,name,pw,email){await p.fill('#first',first);await p.fill('#last',last);await p.fill('#pname',name);await p.fill('#pw',pw);if(email)await p.fill('#email',email);await p.click('[data-form=create-player] button[type=submit]');await p.waitForTimeout(300)}
(async()=>{const b=await chromium.launch();
console.log('== Device 1 (online account, with progress from the old app)');
const legacy={'touchtime.log':JSON.stringify([{t:Date.now()-864e5,s:600,d:'toe'}]),'touchtime.favs':'["dr_box"]','touchtime.tests':JSON.stringify([{t:Date.now()-864e5,id:'t_toe',sc:77}]),'touchtime.mine':JSON.stringify([{id:'my1',n:'Old practice',l:['toe'],e:'⭐',my:1,d:'x'}])};
const p=await newDevice(b,{seed:{},legacy});
ok((await txt(p)).toLowerCase().includes('practice of the day')&&(await p.locator('.acct').innerText()).includes('Sign in'),'opens straight to the app as a guest, Sign in top right');
ok((await p.locator('.stat .big').nth(2).innerText())==='10m','old-app progress shows for the guest');
await p.click('.acct');ok((await txt(p)).includes('Create an account'),'Sign in opens create-account page');
await p.click('[data-form=create-player] button[type=submit]');ok(await p.locator('#app h2').first().innerText()==='Create an account','empty form blocked');
await signUp(p,'Sam','Rivera','Sam','12345');ok((await txt(p)).includes('Create an account'),'short password blocked');
await p.fill('#pw','secret12');await p.click('[data-form=create-player] button[type=submit]');await p.waitForTimeout(300);
ok((await p.locator('.acct').innerText()).includes('Sam'),'account created and signed in');
ok((await p.locator('.stat .big').nth(2).innerText())==='10m','old-app progress moved into first account');
ok((await txt(p)).includes('Old practice'),'old custom practice kept');
// every tab
for(const t of ['Train','Drills','Tests','Rewards']){await p.click(`.tab:has-text("${t}")`);ok((await txt(p)).length>200,'tab '+t)}
// every drill, test and practice page via their own buttons
let bad=[];
await p.click('.tab:has-text("Drills")');
for(const topic of await p.locator('.chips').first().locator('.chip').allInnerTexts()){
  await p.locator('.chips').first().locator('.chip',{hasText:topic}).click();
  const ids=await p.$$eval('#results [data-action=open-drill]',e=>e.map(x=>x.dataset.id));
  for(const id of ids){await p.click(`#results [data-id="${id}"][data-action=open-drill]`);
    const h=await txt(p);if(!h.includes('How to do it')||!h.includes('What you need')||await p.locator('.detail .pitch').count()!==1)bad.push(id);
    await p.click('[data-action=close-drill]')}}
const drillsSeen=await p.evaluate(()=>TT.DRILLS.length);
ok(bad.length===0,'all '+drillsSeen+' drill pages open fully (bad: '+bad.join(',')+')');
bad=[];let tcount=0;await p.click('.tab:has-text("Tests")');
for(const topic of await p.locator('.chips').first().locator('.chip').allInnerTexts()){
  await p.locator('.chips').first().locator('.chip',{hasText:topic}).click();
  const ids=await p.$$eval('#results [data-action=open-test]',e=>e.map(x=>x.dataset.id));
  for(const id of ids){tcount++;await p.click(`#results [data-id="${id}"]`);const h=await txt(p);if(!h.includes('How to count')||!h.includes('Stars in'))bad.push(id);await p.click('[data-action=close-test]')}}
ok(bad.length===0&&tcount===61,'all '+tcount+' test pages open fully');
bad=[];await p.click('.tab:has-text("Train")');
const pids=[...new Set(await p.$$eval('[data-action=open-practice]',e=>e.map(x=>x.dataset.id)))];
for(const id of pids){await p.locator(`[data-action=open-practice][data-id="${id}"]`).first().click();const n=await p.locator('.detail [data-action=open-drill]').count();
  if(!n)bad.push(id);
  await p.locator('.detail [data-action=open-drill]').first().click();ok2=(await p.locator('[data-action=close-drill]').innerText()).includes('Back to practice');if(!ok2)bad.push(id+'(back)');
  await p.click('[data-action=close-drill]');await p.click('[data-action=close-practice]')}
ok(bad.length===0,'all '+pids.length+' practices open, each drill opens and returns to the practice');
// search + level + favorites
await p.click('.tab:has-text("Drills")');await p.fill('.srch','wall');ok(await p.locator('#results .row').count()>0,'search');await p.fill('.srch','');
await p.click('.chip:has-text("Favorites")');ok(await p.locator('#results .row').count()===1,'favorites from old app kept');
// full flows with short timers
await p.evaluate(()=>TT.sessions.drill('toe',1));await p.waitForTimeout(4600);ok((await p.locator('#timer').innerText()).includes('complete'),'drill finishes');await p.click('#timer .go');
await p.click('.tab:has-text("Tests")');await p.click('.chip:has-text("Dribbling")');await p.click('[data-id=t_toe]');
await p.evaluate(()=>{TT.TESTS.find(t=>t.id==='t_toe').seconds=1});await p.click('text=Start test');await p.click('#timer >> text=Start');await p.waitForTimeout(3300);
ok(await p.locator('#timer .tap, #timer [data-action=test-count]').count()===0,'no tap counter during the test');
await p.waitForTimeout(1500);
ok(await p.evaluate(()=>document.activeElement&&document.activeElement.id==='score'),'score box is ready to type in when time is up');
ok((await p.locator('#timer').innerText()).includes('How many taps did you get?'),'asks how many taps');
const before=await p.evaluate(()=>TT.store.state.results.length);
await p.click('text=Save result');ok((await p.locator('#score').count())===1&&(await p.evaluate(()=>TT.store.state.results.length))===before,'empty score is not saved');
await p.fill('#score','-3');await p.press('#score','Enter');ok((await p.evaluate(()=>TT.store.state.results.length))===before,'negative score is not saved');
await p.fill('#score','4.5');await p.press('#score','Enter');ok((await p.evaluate(()=>TT.store.state.results.length))===before,'decimal score is not saved');
await p.fill('#score','57');await p.press('#score','Enter');await p.waitForTimeout(200);
const tt=await p.locator('#timer').innerText();ok(tt.includes('57 taps'),'typed score 57 saved (Enter key works)');
ok(await p.evaluate(()=>TT.store.state.results.slice(-1)[0].sc===57),'57 stored as the result');
await p.click('#timer >> text=Done');
await p.click('[data-action=close-test]');await p.click('.tab:has-text("Train")');
await p.click('text=+ Build your own');await p.fill('.field','Sam session');await p.locator('[data-action=builder-add]').nth(0).click();await p.click('text=Save practice');ok((await txt(p)).includes('Sam session'),'practice builder');
await p.click('[data-action=close-practice]');
// account page
await p.click('.acct');ok((await txt(p)).includes('Saved to your account'),'account page shows online saving');
await p.fill('#pprofile','Sammy');await p.click('[data-form=profile] button[type=submit]');ok((await p.locator('.detail h2').innerText()).includes('Sammy'),'rename profile');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('text=Download backup')]);ok(/^touch-time-sammy-.*\.json$/.test(dl.suggestedFilename()),'backup downloads: '+dl.suggestedFilename());
await dl.saveAs('backup.json');
await p.waitForTimeout(1600);
// second player on same device
await p.click('text=Sign out');ok((await p.locator('.acct').innerText()).includes('Sign in'),'sign out returns to guest');
ok((await p.locator('.stat .big').nth(2).innerText())==='0s','guest starts fresh after progress moved to account');
await p.click('.acct');ok((await txt(p)).includes('Pick your profile'),'Sign in lists profiles');
await signUp(p,'Alex','Kim','Alex','alexpass1');
ok((await p.locator('.stat .big').nth(2).innerText())==='0s','new player starts with fresh progress');
await p.evaluate(()=>TT.store.logTime('dr_box',120));
await p.click('.acct');await p.click('text=Sign out');await p.click('.acct');
await p.click('[data-action=choose-player]:has-text("Sammy")');ok((await p.locator('.acct').innerText()).includes('Sammy'),'switching profiles on this device needs no password');
const samTotal=await p.locator('.stat .big').nth(2).innerText();
await p.waitForTimeout(1800);
const cloud=await p.evaluate(()=>window.__cloud);
ok(Object.keys(cloud).length===3,'online storage has player list + 2 players ('+Object.keys(cloud).length+' docs)');
console.log('  errors device 1:',p.errs.length?p.errs:'none');
console.log('== Device 2 (same account, new phone)');
const q=await newDevice(b,{seed:cloud});await q.waitForTimeout(600);await q.click('.acct');
const names=await q.$$eval('[data-action=choose-player] h3',e=>e.map(x=>x.textContent));
ok(names.includes('Sammy')&&names.includes('Alex'),'players appear on new device: '+names);
await q.click('[data-action=choose-player]:has-text("Sammy")');
ok((await q.locator('.stat .big').nth(2).innerText())===samTotal,'progress followed to new device ('+samTotal+')');
ok((await txt(q)).includes('Sam session'),'custom practice followed');
await q.evaluate(()=>TT.store.logTime('toe',300));await q.waitForTimeout(1800);
const cloud2=await q.evaluate(()=>window.__cloud);
await q.click('.acct');await q.click('text=Sign out');await q.click('.acct');await q.click('[data-action=choose-player]:has-text("Alex")');
await q.click('.acct');await q.click('text=Deactivate account');await q.fill('#dpw','alexpass1');await q.click('[data-form=deactivate] button[type=submit]');await q.waitForTimeout(1600);await q.click('.acct');
const after=await q.$$eval('[data-action=choose-player] h3',e=>e.map(x=>x.textContent));ok(!after.includes('Alex'),'delete account');
const cloud3=await q.evaluate(()=>window.__cloud);
console.log('  errors device 2:',q.errs.length?q.errs:'none');
console.log('== Device 1 again');
const r=await newDevice(b,{seed:cloud3});await r.waitForTimeout(600);await r.click('.acct');
const n3=await r.$$eval('[data-action=choose-player] h3',e=>e.map(x=>x.textContent));ok(!n3.includes('Alex'),'deleted player stays deleted');
console.log('== Offline (GitHub Pages / no account)');
const o=await newDevice(b,{});
await o.click('.tab:has-text("Drills")');await o.click('[data-action=open-drill]>>nth=0');ok((await txt(o)).includes('How to do it'),'guest can use drills without an account');
await o.evaluate(()=>TT.store.logTime('toe',90));await o.reload();await o.waitForTimeout(300);ok((await o.locator('.stat .big').nth(2).innerText())==='1m 30s','guest progress saved on device');
await o.click('.acct');await signUp(o,'Kim','Lee','Kim','kimpass99');await o.click('.acct');
ok((await txt(o)).includes('saved on this device'),'without online account: saves on device');
await o.setInputFiles('[data-input=import]','backup.json');await o.waitForTimeout(300);await o.click('[data-action=close-account]');
ok((await o.locator('.stat .big').nth(2).innerText())!=='1m 30s','restore backup adds to guest progress that moved in');
await o.reload();await o.waitForTimeout(300);ok((await o.locator('.acct').innerText()).includes('Kim'),'stays signed in after reload');
console.log('  errors offline:',o.errs.length?o.errs:'none');
console.log(fails?`${fails} FAILED`:'ALL PASSED');await b.close()})();
