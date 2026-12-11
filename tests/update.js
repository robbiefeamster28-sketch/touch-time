const {chromium}=require('playwright');
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
(async()=>{const b=await chromium.launch();
async function run(versionBody){const ctx=await b.newContext();let loads=0,vreq=0;
  if(versionBody)await ctx.route('**/version.json*',r=>{vreq++;r.fulfill({contentType:'application/json',body:versionBody})});
  else ctx.on('request',r=>{if(r.url().includes('version.json'))vreq++});
  const p=await ctx.newPage();p.on('request',q=>{if(q.isNavigationRequest()&&q.resourceType()==='document')loads++});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8765/');await p.waitForTimeout(2500);const intro=await p.evaluate(()=>sessionStorage.getItem('touchtime.intro'));await ctx.close();return {loads,vreq,errs,intro}}
let r=await run(null);ok(r.loads===1&&r.vreq===1,'same version: checks once, no reload');
r=await run('{"build":"newer123"}');ok(r.loads===2,'newer version published: reloads once ('+r.loads+' loads)');
ok(r.vreq===2,'after reloading, it checks again but doesn’t loop');
ok(r.intro==='1','the opening animation still played on the fresh page');
r=await run('not json');ok(r.loads===1&&r.errs.length===0,'broken version file: no reload, no error');
const p=await b.newPage();let v=0;p.on('request',q=>{if(q.url().includes('version.json'))v++});await p.goto('http://localhost:8765/index.html'.replace('8765/','8765/'));
await p.waitForTimeout(300);
console.log(fails?fails+' FAILED':'ALL PASSED');await b.close()})();
