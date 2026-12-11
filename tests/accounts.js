const {chromium}=require('playwright');const fs=require('fs');
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
const URL='http://localhost:8765/';
async function device(b,init){const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});
await ctx.addInitScript(i=>{sessionStorage.setItem('touchtime.intro','1');if(i&&!localStorage.getItem('touchtime.players'))for(const k in i)localStorage.setItem(k,i[k])},init||null);
const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('dialog',d=>{p.errs.push('dialog: '+d.message());d.dismiss()});
await p.goto(URL);await p.waitForTimeout(300);return p}
const txt=p=>p.locator('#app').innerText();
const toast=async p=>{await p.waitForTimeout(80);return p.locator('#toast').innerText()};
const focused=p=>p.evaluate(()=>document.activeElement&&document.activeElement.id);
async function fillSignUp(p,o){for(const [id,v] of Object.entries(o))await p.fill('#'+id,v)}
const submit=(p,form)=>p.click(`[data-form=${form}] button[type=submit]`);
(async()=>{const b=await chromium.launch();
console.log('== Creating an account');
const p=await device(b);await p.click('.acct');
const labels=await p.$$eval('[data-form=create-player] label',l=>l.map(x=>x.textContent.trim()));
ok(JSON.stringify(labels)===JSON.stringify(['First name','Last name','Profile name','Password','Email (optional)']),'form asks first, last, profile name, password, optional email: '+labels.join(' | '));
await submit(p,'create-player');ok((await toast(p)).includes('first name')&&await focused(p)==='first','missing first name: says so and puts cursor there');
await fillSignUp(p,{first:'Sam'});await submit(p,'create-player');ok((await toast(p)).includes('last name')&&await focused(p)==='last','missing last name caught');
await fillSignUp(p,{last:'Rivera',pname:'S'});await submit(p,'create-player');ok((await toast(p)).includes('at least 2')&&await focused(p)==='pname','one-letter profile name caught');
await fillSignUp(p,{pname:'Sam<b>'});await submit(p,'create-player');ok((await toast(p)).includes('Profile names can use')&&await focused(p)==='pname','odd characters in profile name caught');
await fillSignUp(p,{pname:'SamTheStriker',pw:'12345'});await submit(p,'create-player');ok((await toast(p)).includes('6 characters')&&await focused(p)==='pw','short password caught');
await fillSignUp(p,{pw:'goal4life',email:'sam@nowhere'});await submit(p,'create-player');ok((await toast(p)).includes('email')&&await focused(p)==='email','bad email caught');
await p.click('[data-action=toggle-pw][data-for=pw]');ok(await p.$eval('#pw',i=>i.type)==='text'&&(await p.locator('[data-for=pw]').innerText())==='Hide','Show button reveals the password');
await p.click('[data-action=toggle-pw][data-for=pw]');ok(await p.$eval('#pw',i=>i.type)==='password','Hide button hides it again');
await fillSignUp(p,{email:'Sam@Example.com'});await submit(p,'create-player');await p.waitForTimeout(300);
ok((await p.locator('.acct').innerText()).includes('SamTheStriker'),'account created, top bar shows the profile name');
const ls=await p.evaluate(()=>JSON.stringify(localStorage));
ok(!ls.includes('goal4life')&&!/sam@example\.com/i.test(ls),'password and email are never stored as typed');
ok(ls.includes('Rivera'),'first and last name are saved');
await p.click('.acct');ok((await txt(p)).includes('Sam Rivera'),'Account page shows the full name');
await p.evaluate(()=>TT.store.logTime('toe',600));

console.log('== Same device, second profile');
await p.click('[data-action=sign-out]');await p.click('.acct');
await fillSignUp(p,{first:'Jo',last:'Park',pname:'samthestriker',pw:'jojojo1'});await submit(p,'create-player');
ok((await toast(p)).includes('already used')&&await focused(p)==='pname','profile name already used on this device is caught (any capitals)');
await fillSignUp(p,{pname:'JoP'});await submit(p,'create-player');await p.waitForTimeout(300);
ok((await p.locator('.stat .big').nth(2).innerText())==='0s','new profile starts fresh');
await p.click('.acct');await p.click('[data-action=sign-out]');await p.click('.acct');
await p.click('[data-action=choose-player]:has-text("SamTheStriker")');
ok((await p.locator('.acct').innerText()).includes('SamTheStriker')&&(await p.locator('.stat .big').nth(2).innerText())==='10m','switching profiles needs no password, progress is there');

console.log('== Account page');
await p.click('.acct');
await fillSignUp(p,{pprofile:'JoP'});await submit(p,'profile');ok((await toast(p)).includes('already used'),'can’t rename to another profile’s name');
await fillSignUp(p,{pfirst:'Samuel',pprofile:'SamR'});await submit(p,'profile');await p.waitForTimeout(150);
ok((await txt(p)).includes('Samuel Rivera')&&(await p.locator('.acct').innerText()).includes('SamR'),'profile edit saved');
await fillSignUp(p,{oldpw:'wrongpass',newpw:'newgoal55'});await submit(p,'change-password');ok((await toast(p)).includes('isn’t right')&&await focused(p)==='oldpw','change password: wrong current password refused');
await fillSignUp(p,{oldpw:'goal4life',newpw:'newgoal55'});await submit(p,'change-password');ok((await toast(p)).includes('Password changed'),'change password works');
ok(await p.evaluate(()=>TT.store.checkPassword('newgoal55')&&!TT.store.checkPassword('goal4life')),'new password is the one that works');
ok((await txt(p)).includes('An email is saved'),'reset email is shown as saved');

console.log('== Forgot password');
await p.click('[data-action=account-forgot]');
await fillSignUp(p,{remail:'other@example.com',rpw:'fresh123'});await submit(p,'reset-password');ok((await toast(p)).includes('isn’t the email'),'wrong email can’t reset');
await fillSignUp(p,{remail:'  SAM@example.com ',rpw:'fresh123'});await submit(p,'reset-password');ok((await toast(p)).includes('New password set'),'right email (any capitals/spaces) resets the password');
ok(await p.evaluate(()=>TT.store.checkPassword('fresh123')),'reset password works');
await fillSignUp(p,{memail:'',mpw:'nope'});await submit(p,'set-email');ok((await toast(p)).includes('isn’t right'),'changing email needs the password');
await fillSignUp(p,{memail:'samr@example.org',mpw:'fresh123'});await submit(p,'set-email');ok((await toast(p)).includes('Email saved'),'email changed with password');

console.log('== Backup and sign in on another device');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('text=Download backup')]);await dl.saveAs('acct-backup.json');
const bk=JSON.parse(fs.readFileSync('acct-backup.json','utf8'));
ok(bk.account&&bk.account.name==='SamR'&&!JSON.stringify(bk).includes('fresh123'),'backup holds the account, not the password itself');
const q=await device(b);await q.click('.acct');await q.click('[data-action=auth-transfer]');
ok((await txt(q)).includes('Sign in from another device'),'"Signed up on another device?" opens backup sign-in');
await submit(q,'transfer');ok((await toast(q)).includes('Choose the backup'),'needs a file');
await q.setInputFiles('#tfile','acct-backup.json');await q.fill('#tpw','wrongpass');await submit(q,'transfer');await q.waitForTimeout(300);
ok((await toast(q)).includes('isn’t right'),'wrong password refused on the other device');
await q.fill('#tpw','fresh123');await submit(q,'transfer');await q.waitForTimeout(400);
ok((await q.locator('.acct').innerText()).includes('SamR')&&(await q.locator('.stat .big').nth(2).innerText())==='10m','signed in on the other device with progress');
await q.click('.acct');ok((await txt(q)).includes('Samuel Rivera'),'names came across');

console.log('== Deactivate');
await q.click('[data-action=account-deactivate]');ok((await txt(q)).includes('can’t be undone'),'deactivate explains what happens');
await submit(q,'deactivate');ok((await toast(q)).includes('Enter your password'),'needs the password');
await q.fill('#dpw','nope123');await submit(q,'deactivate');ok((await toast(q)).includes('isn’t right')&&(await q.locator('.acct').innerText()).includes('SamR'),'wrong password: account stays');
await q.fill('#dpw','fresh123');await submit(q,'deactivate');await q.waitForTimeout(200);
ok((await q.locator('.acct').innerText()).includes('Sign in'),'right password: account deactivated');
await q.click('.acct');ok(!(await txt(q)).includes('SamR'),'it’s gone from the profile list');
ok(await q.evaluate(()=>!Object.keys(localStorage).some(k=>k.startsWith('touchtime.player.p')&&JSON.parse(localStorage[k]).log.length)),'its progress was removed');

console.log('== Accounts from the earlier version (name + PIN)');
const old=await device(b,{'touchtime.players':JSON.stringify([{id:'pold',name:'Oldie',pin:'h12abc',created:1,updated:1}]),'touchtime.current':JSON.stringify('pold'),'touchtime.player.pold':JSON.stringify({log:[{t:Date.now(),s:300,d:'toe'}],favs:[],tres:[],mine:[]})});
ok((await old.locator('.acct').innerText()).includes('Oldie')&&(await old.locator('.stat .big').nth(2).innerText())==='5m','old account still signed in with progress');
await old.click('.acct');ok((await txt(old)).includes('doesn’t have a password yet'),'asks to add a password');
await fillSignUp(old,{pfirst:'Ollie',plast:'Day'});await submit(old,'profile');ok((await txt(old)).includes('Ollie Day'),'can add first and last name');
await fillSignUp(old,{newpw:'oldie123'});await submit(old,'set-password');ok((await toast(old)).includes('Password saved')&&await old.evaluate(()=>TT.store.checkPassword('oldie123')),'password added');
await old.click('[data-action=sign-out]');await old.click('.acct');await old.click('[data-action=choose-player]:has-text("Oldie")');ok((await old.locator('.acct').innerText()).includes('Oldie'),'switches without the old PIN');

for(const [n,x] of [['first device',p],['other device',q],['old account',old]])console.log('  errors '+n+':',x.errs.length?x.errs:'none');
console.log(fails?fails+' FAILED':'ALL PASSED');await b.close()})();
