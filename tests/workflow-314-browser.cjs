// Real Chromium; all school data and transport keys here are synthetic. The
// Apps Script network request is intercepted locally, never sent to production.
const {chromium}=require('playwright'),crypto=require('node:crypto'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {call,login,inspect,store}=require('./mock-server.cjs');const root=path.resolve(__dirname,'..');
const {context}=require('./mock-server.cjs'),vm=require('vm');vm.runInContext("testProperties.set('GURUKUL_DEVELOPER_HASH',hash('FixtureDeveloperSecret2026','dead1234'))",context);
const pair=crypto.generateKeyPairSync('rsa',{modulusLength:2048}),kid=crypto.randomBytes(16).toString('hex'),pub=pair.publicKey.export({format:'jwk'}),aad=(d,q)=>Buffer.from('GURUKUL-TRANSPORT-V1|'+d+'|'+q.kid+'|'+q.rid+'|'+q.ts);
function envelope(q){if(q.action==='secureKey')return {v:1,kid,key:pub};assert.equal(q.action,'secure');const mat=crypto.privateDecrypt({key:pair.privateKey,padding:crypto.constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},Buffer.from(q.ek,'base64url')),iv=Buffer.from(q.iv,'base64url'),b=Buffer.from(q.ct,'base64url'),dec=crypto.createDecipheriv('aes-256-gcm',mat.subarray(0,32),iv);dec.setAAD(aad('req',q));dec.setAuthTag(b.subarray(-16));const body=JSON.parse(Buffer.concat([dec.update(b.subarray(0,-16)),dec.final()]).toString());const result=call(body);iv[0]^=128;const enc=crypto.createCipheriv('aes-256-gcm',mat.subarray(32),iv);enc.setAAD(aad('res',q));const ct=Buffer.concat([enc.update(JSON.stringify(result)),enc.final(),enc.getAuthTag()]).toString('base64url');return {v:1,kid,rid:q.rid,ts:q.ts,ct};}
const server=http.createServer((request,res)=>{let rel=new URL(request.url,'http://localhost').pathname.slice(1)||'index.html',file=path.join(root,rel);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',{'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.ttf':'font/ttf'}[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});

(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const errors=[];let page;
 try{
 const url='http://127.0.0.1:'+server.address().port;
 async function setup(id,password,width=390){
 const p=await browser.newPage({viewport:{width,height:850}});
 p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.route('https://script.google.com/**',async route=>{try{const out=envelope(route.request().postDataJSON());await route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(out)});}catch(e){console.error(e);await route.abort();}});
 await p.goto(url);await p.locator('#login').waitFor({state:'visible'});await p.locator('#login [name=userId]').fill(id);await p.locator('#login [name=password]').fill(password);await p.locator('#login button[type=submit]').click();await p.locator('#landing').waitFor({state:'hidden'});return p;
 }
 const open=async(tab)=>{await page.evaluate(t=>dispatchEvent(new CustomEvent('portalnavigate',{detail:t})),tab);await page.locator('[data-panel='+tab+']').waitFor({state:'visible'});};
 // Start with exam and marks unpublished, existing permission management already released.
 const devLogin=call({action:'login',userId:'DEVELOPER',password:'FixtureDeveloperSecret2026',sessionOnly:true}).data;
 for(const module of ['exam','marks','exam_marks','mail','operations'])assert(call({action:'institution',token:devLogin.token,op:'releaseSave',module,enabled:false,confirm:true}).ok);
 page=await setup('DEVELOPER','FixtureDeveloperSecret2026',1280);
 await page.getByRole('button',{name:'Admin mode',exact:true}).click();
 await page.getByLabel('Preview account',{exact:true}).selectOption('ADMIN');
 await page.getByText('Test Admin · ADMIN',{exact:true}).waitFor();
 assert.equal(await page.locator('#developerHome').getByText('Bulk Email Studio',{exact:true}).count(),0);
 await page.getByRole('button',{name:'Developer mode',exact:true}).click();
 await page.getByRole('button',{name:'Open Developer Control',exact:true}).click();
 const panel=page.locator('#ins-developer');await panel.getByRole('heading',{name:'Publish modules together'}).waitFor();
 const select=async(id)=>panel.locator('.workflow-choice').filter({has:page.locator('b',{hasText:new RegExp('^'+id+'$')})}).locator('input').check();
 await select('Marks entry');await select('Bulk Email Studio');await select('Operations & Setup');
 await panel.getByRole('button',{name:'Review publish',exact:true}).click();
 await panel.getByRole('heading',{name:'Required main modules (included automatically)'}).waitFor();
 assert.match(await panel.locator('.workflow-review').innerText(),/Marks Management/);
 assert.match(await panel.locator('.workflow-review').innerText(),/Exam Management/);
 await panel.getByRole('button',{name:'Confirm and publish',exact:true}).click();
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('#ins-developer .workflow-choice')).some(e=>e.textContent.includes('Bulk Email Studio')&&e.textContent.includes('Published')));
 assert.equal(call({action:'institution',token:devLogin.token,op:'releaseList'}).data.find(x=>x.id==='exam_marks').enabled,true);
 console.log('PASS Chromium desktop developer preview, multiple publication selection and exact parent plan');
 await page.close();page=await setup('ADMIN','TestPass123',390);
 assert.equal(await page.locator('#developerHome:visible').count(),0);
 await open('operations');await page.getByRole('heading',{name:'Action checklist'}).waitFor();assert(await page.getByText('Students attendance not marked',{exact:true}).count());
 await open('mail');const m=page.locator('#ins-mail');await m.getByLabel('Paste email addresses or CSV with To, Name, CC, BCC headers',{exact:true}).fill('To,Name\nmock1@example.invalid,Alice\nmock2@example.invalid,Bob');
 await m.getByRole('button',{name:'Use pasted recipients'}).click();
 await m.getByLabel('Subject',{exact:true}).fill('School notice for {{name}}');
 await m.getByLabel('Message (plain text)',{exact:true}).fill('Dear {{name}},\nPlease review the synthetic school notice.');
 await m.getByLabel('Preview individual recipient',{exact:true}).selectOption('1');
 assert.match(await m.locator('.mail-preview').innerText(),/Dear Bob/);
 await m.getByLabel('I have authorization to contact these recipients',{exact:true}).check();
 const previous=inspect().emails.length;
 await m.getByRole('button',{name:'Review and send campaign'}).click();
 await m.getByText('2 / 2 processed · 2 sent · 0 require verification',{exact:true}).waitFor({timeout:30000});
 assert.equal(inspect().emails.length,previous+2);assert(inspect().emails.at(-1)[0].body.includes('Bob'));
 await m.getByRole('button',{name:'Load recent delivery history'}).click();await m.getByText('m***@example.invalid',{exact:true}).first().waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert((await page.evaluate(()=>scrollY))>0);
 console.log('PASS Chromium mobile email merge previews, two synthetic individual sends, delivery history, no horizontal overflow and vertical scrolling');
 await page.close();page=null;assert.deepEqual(errors,[]);console.log('PASS no uncaught browser exceptions');
 }catch(e){if(page)console.log('PAGE STATE', (await page.locator('body').innerText()).slice(0,5000));throw e;}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
