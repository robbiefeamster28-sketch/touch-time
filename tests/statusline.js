const {chromium}=require('playwright');
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
(async()=>{const b=await chromium.launch();
async function line(init){const ctx=await b.newContext();await ctx.addInitScript(init||(()=>{}));const p=await ctx.newPage();await p.goto('http://localhost:8765/');await p.waitForTimeout(300);await p.click('.acct');const t=await p.locator('.stats-status').innerText();await ctx.close();return t}
ok((await line(()=>{window.TT_FORCE_ANALYTICS=true})).includes('counted (touch-time.goatcounter.com)'),'website/app: says it is counted');
ok((await line(()=>{Object.defineProperty(Navigator.prototype,'doNotTrack',{get:()=>'1'})})).includes('Do Not Track'),'Do Not Track: says why not');
ok((await line()).includes('testing on this computer'),'local testing: says why not');
const ctx=await b.newContext();const p=await ctx.newPage();await p.setContent('<iframe src="http://localhost:8765/" style="width:390px;height:800px"></iframe>');await p.waitForTimeout(800);
const f=p.frames()[1];await f.click('.acct');const t=await f.locator('.stats-status').innerText();ok(t.includes('preview'),'inside a frame like the claude.ai preview: says it is not counted');
console.log(fails?fails+' FAILED':'ALL PASSED');await b.close()})();
