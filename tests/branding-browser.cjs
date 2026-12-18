// Real Chromium; all school data and transport keys here are synthetic. The
// Apps Script network request is intercepted locally, never sent to production.
const {chromium}=require('playwright'),crypto=require('node:crypto'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {call,login}=require('./mock-server.cjs');const root=path.resolve(__dirname,'..');
const {context}=require('./mock-server.cjs'),vm=require('vm');vm.runInContext("testProperties.set('GURUKUL_DEVELOPER_HASH',hash('FixtureDeveloperSecret2026','dead1234'))",context);
const pair=crypto.generateKeyPairSync('rsa',{modulusLength:2048}),kid=crypto.randomBytes(16).toString('hex'),pub=pair.publicKey.export({format:'jwk'}),aad=(d,q)=>Buffer.from('GURUKUL-TRANSPORT-V1|'+d+'|'+q.kid+'|'+q.rid+'|'+q.ts);
function envelope(q){if(q.action==='secureKey')return {v:1,kid,key:pub};assert.equal(q.action,'secure');const mat=crypto.privateDecrypt({key:pair.privateKey,padding:crypto.constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},Buffer.from(q.ek,'base64url')),iv=Buffer.from(q.iv,'base64url'),b=Buffer.from(q.ct,'base64url'),dec=crypto.createDecipheriv('aes-256-gcm',mat.subarray(0,32),iv);dec.setAAD(aad('req',q));dec.setAuthTag(b.subarray(-16));const body=JSON.parse(Buffer.concat([dec.update(b.subarray(0,-16)),dec.final()]).toString());const result=call(body);iv[0]^=128;const enc=crypto.createCipheriv('aes-256-gcm',mat.subarray(32),iv);enc.setAAD(aad('res',q));const ct=Buffer.concat([enc.update(JSON.stringify(result)),enc.final(),enc.getAuthTag()]).toString('base64url');return {v:1,kid,rid:q.rid,ts:q.ts,ct};}
const server=http.createServer((request,res)=>{let rel=new URL(request.url,'http://localhost').pathname.slice(1)||'index.html',file=path.join(root,rel);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',{'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.ttf':'font/ttf'}[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});

(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const errors=[];
 try{
 const url='http://127.0.0.1:'+server.address().port;
 async function setup(id,password){
 const p=await browser.newPage({viewport:{width:390,height:850}});
 p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.route('https://script.google.com/**',async route=>{try{const out=envelope(route.request().postDataJSON());await route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(out)});}catch(e){console.error(e);await route.abort();}});
 await p.goto(url);await p.locator('#login').waitFor({state:'visible'});if(id){await p.locator('#login [name=userId]').fill(id);await p.locator('#login [name=password]').fill(password);await p.locator('#login button[type=submit]').click();await p.locator('#landing').waitFor({state:'hidden'});}
 return p;
 }
 const dev=await setup('DEVELOPER','FixtureDeveloperSecret2026');
 await dev.evaluate(()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'developer'})));
 const panel=dev.locator('#ins-developer');await panel.locator('summary').filter({hasText:'Institution branding & delivery'}).click();await panel.getByLabel('Institution name',{exact:true}).waitFor();
 await panel.getByLabel('Institution name',{exact:true}).fill('New Academy');
 await panel.getByLabel('Short name',{exact:true}).fill('New Academy');
 await panel.getByLabel('ID card name',{exact:true}).fill('New Academy');
 await panel.getByLabel('UDISE code (optional)',{exact:true}).fill('12345678901');
 await panel.getByLabel('Choose school logo',{exact:true}).setInputFiles(path.join(root,'tests/fixture-logo.png'));
 await dev.waitForFunction(()=>document.querySelector('#ins-developer img')?.src.startsWith('data:image/png;base64,'));
 await panel.getByLabel('New school Apps Script /exec URL',{exact:true}).fill('https://script.google.com/macros/s/NEW_TEST/exec');
 await panel.getByLabel('New Android application ID',{exact:true}).fill('com.test.academy.app');
 await panel.getByLabel('Android launcher name',{exact:true}).fill('New Academy');
 await panel.getByRole('button',{name:'Generate delivery profile',exact:true}).click();
 const profile=JSON.parse(await panel.getByLabel('Delivery profile JSON',{exact:true}).inputValue());
 assert.equal(profile.brand.name,'New Academy');assert.equal(call({action:'branding'}).data.name,'Gurukul School Devtola');
 await panel.getByRole('button',{name:'Save branding for this institution',exact:true}).click();
 await dev.waitForFunction(()=>document.title==='New Academy');
 assert.equal(await dev.locator('#appHeader [data-school-name]').innerText(),'New Academy');
 const loginPage=await setup();await loginPage.waitForFunction(()=>document.title==='New Academy');assert.equal(await loginPage.locator('[data-school-welcome]').innerText(),'Welcome to New Academy');
 const admin=await setup('ADMIN','TestPass123');
 assert.equal(await admin.locator('[data-tab=developer]:visible,[data-liquid-tab=developer]:visible').count(),0);
 assert.equal(await admin.locator('#appHeader [data-school-name]').innerText(),'New Academy');
 assert.deepEqual(errors,[]);
 console.log('PASS Real Chromium mobile: Developer branding form, actual image upload/compression, independent delivery profile, confirmed save, updated header and unauthenticated login, Admin has no Developer Control; no uncaught JS errors.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
