const {chromium}=require('playwright');
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
const external=[];await ctx.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://localhost'))return r.continue();external.push(u);return r.abort()});
// Stand-in for the phone app's Filesystem and Share plugins.
await ctx.addInitScript(()=>{window.__shared=null;window.Capacitor={isNativePlatform:()=>true,Plugins:{
 Filesystem:{writeFile:o=>{window.__written=o;return Promise.resolve({uri:'file:///cache/'+o.path})}},
 Share:{share:o=>{window.__shared=o;return Promise.resolve({})}}}}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/');await p.waitForTimeout(800);
ok(external.every(u=>u.startsWith('https://touch-time.goatcounter.com/count')),'nothing loads from the internet except the stats count ('+external.length+')');
ok(await p.evaluate(()=>document.fonts.check('700 20px "Oswald"')&&document.fonts.check('400 16px "Inter"')),'fonts load from inside the app');
ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.brand')).fontFamily.includes('Oswald')),'headings use the bundled font');
await p.click('.acct');await p.fill('#first','Sam');await p.fill('#last','Lee');await p.fill('#pname','Sam');await p.fill('#pw','secret12');await p.click('[data-form=create-player] button[type=submit]');await p.waitForTimeout(300);await p.click('.acct');
await p.click('text=Download backup');await p.waitForTimeout(300);
const w=await p.evaluate(()=>window.__written),s=await p.evaluate(()=>window.__shared);
ok(w&&/^touch-time-sam-.*\.json$/.test(w.path)&&w.directory==='CACHE'&&JSON.parse(w.data).app==='touch-time','backup file written in the app');
ok(s&&s.files&&s.files[0]==='file:///cache/'+w.path,'share sheet opens with the backup');
const r=await (await fetch('http://localhost:8765/privacy.html')).text();ok(r.includes('Data')||r.includes('does not collect'),'privacy page is in the app build');
console.log('errors:',errs.length?errs:'none');console.log(fails?fails+' FAILED':'ALL PASSED');await b.close()})();
