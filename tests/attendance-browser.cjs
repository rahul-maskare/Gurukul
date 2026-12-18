// Real browser, synthetic encrypted transport and synthetic location only. No live database.
const {chromium}=require('playwright'),crypto=require('node:crypto'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {call,login,store}=require('./mock-server.cjs');const root=path.resolve(__dirname,'..');
const token=login('ADMIN').data.token,req=(action,x={})=>{let r=call({token,action,...x});assert.equal(r.ok,true,r.error);return r.data;};
req('classManage',{operation:'add',name:'Class 7'});
const classes=req('promote',{mode:'meta'}).targets,cls=n=>classes.find(x=>x.name===n).id;
req('perms',{userId:'T1',positivePermissions:true,access:{can_admit_students:true,can_edit_student_profiles:true,can_print_student_cards:true,can_mark_student_attendance:true,can_promote_students:true,allow_promote:true}});
req('saveUser',{mode:'update',task:'assignment',userId:'E1',role:'EMPLOYEE',classes:'Class 5'});
req('perms',{userId:'E1',positivePermissions:true,access:{can_mark_student_attendance:true,MANUAL_REMOTE:true}});
const pair=crypto.generateKeyPairSync('rsa',{modulusLength:2048}),kid=crypto.randomBytes(16).toString('hex'),pub=pair.publicKey.export({format:'jwk'}),aad=(d,q)=>Buffer.from('GURUKUL-TRANSPORT-V1|'+d+'|'+q.kid+'|'+q.rid+'|'+q.ts);
function envelope(q){if(q.action==='secureKey')return {v:1,kid,key:pub};assert.equal(q.action,'secure');const mat=crypto.privateDecrypt({key:pair.privateKey,padding:crypto.constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},Buffer.from(q.ek,'base64url')),iv=Buffer.from(q.iv,'base64url'),b=Buffer.from(q.ct,'base64url'),dec=crypto.createDecipheriv('aes-256-gcm',mat.subarray(0,32),iv);dec.setAAD(aad('req',q));dec.setAuthTag(b.subarray(-16));const body=JSON.parse(Buffer.concat([dec.update(b.subarray(0,-16)),dec.final()]).toString());const result=call(body);iv[0]^=128;const enc=crypto.createCipheriv('aes-256-gcm',mat.subarray(32),iv);enc.setAAD(aad('res',q));const ct=Buffer.concat([enc.update(JSON.stringify(result)),enc.final(),enc.getAuthTag()]).toString('base64url');return {v:1,kid,rid:q.rid,ts:q.ts,ct};}
const server=http.createServer((request,res)=>{let rel=new URL(request.url,'http://localhost').pathname.slice(1)||'index.html',file=path.join(root,rel);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',{'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.ttf':'font/ttf'}[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});let page;const errors=[];
try{
 const url='http://127.0.0.1:'+server.address().port;
 const setup=async(id,width)=>{const p=await browser.newPage({viewport:{width,height:850},geolocation:{latitude:21.82,longitude:80.2,accuracy:5},permissions:['geolocation']});p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.addInitScript(device=>localStorage.setItem('deviceId','DEVICE-'+device),id);await p.route('https://script.google.com/**',async route=>{try{const out=envelope(route.request().postDataJSON());await route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(out)});}catch(e){console.error('Intercept failure',e);await route.abort();}});await p.goto(url);await p.locator('#login').waitFor({state:'visible'});await p.locator('#login [name=userId]').fill(id);await p.locator('#login [name=password]').fill('TestPass123');await p.locator('#login button[type=submit]').click();await p.locator('#landing').waitFor({state:'hidden'});return p;};
 const tab=async(name)=>{if(name==='home'){await page.locator('#bottomNav [data-tab=home]').click();return;}await page.locator('#glassModulesOpen').click();await page.locator('#drawerTools [data-liquid-tab='+name+']').click();};
 const loadRoll=async()=>{await tab('class');await page.locator('#load [name=cls]').selectOption('Class 5');await page.locator('#load button').click();await page.locator('#roll').waitFor({state:'visible'});};
 page=await setup('T1',390);await page.locator('#uxHomeGroups [data-liquid-id=promotionTile]').waitFor({state:'visible'});await loadRoll();
 assert.equal(await page.locator('#rollRemoteOption:visible').count(),0);
 await page.locator('#all').click();await page.context().setGeolocation({latitude:50,longitude:80,accuracy:5});
 await page.locator('#roll button[type=submit], #roll > button:last-child').last().click();
 await page.getByText('Outside geofence or insufficient GPS accuracy',{exact:false}).waitFor();
 assert.equal((store.get('Students@2026|December')||[]).some(x=>x.StudentID==='S002'),false);
 await page.context().setGeolocation({latitude:21.82,longitude:80.2,accuracy:5});
 await page.locator('#roll > button:last-child').click();await page.getByText('1 students saved (Geofence)',{exact:false}).waitFor();
 console.log('PASS Chromium mobile GPS-only student attendance rejects outside and accepts inside');
 await tab('home');await page.locator('#uxHomeGroups [data-liquid-id=promotionTile]').click();await page.locator('#promotionTo').selectOption(cls('Class 6'));await page.locator('#promotionPreview button').click();
 await page.locator('#promotionRoster input').first().waitFor();await page.locator('#promotionRoster input').first().check();await page.locator('#promotionReasonChoice').selectOption('Annual class promotion');
 assert.equal(await page.locator('#promotionSave').isDisabled(),true);await page.locator('#promotionOccupied').check();await page.locator('#promotionSave').click();await page.getByText('1 student(s) promoted.',{exact:false}).waitFor();assert.equal(store.get('Users_&_Roles').find(x=>x.UserID==='S001').Class_Or_Dept,'Class 6');console.log('PASS Chromium delegated promotion preview, occupied-class confirmation, successful write');
 await page.close();page=await setup('E1',390);assert.equal(await page.locator('[data-liquid-id=promotionTile]:visible').count(),0);
 await loadRoll();await page.locator('#rollRemote').check();await page.locator('[data-liquid-id=promotionTile]:visible').count();await page.locator('#list select').first().selectOption('Absent');await page.context().setGeolocation({latitude:50,longitude:80,accuracy:5});
 await page.locator('#roll > button:last-child').click();await page.getByText('1 students saved (Remote)',{exact:false}).waitFor();
 console.log('PASS Chromium employee remote grant works; ungranted promotion hidden');
 await tab('mine');await page.locator('#staffRemote').check();await page.locator('#in').click();await page.locator('#out').waitFor({state:'visible'});await page.locator('#staffRemote').check();await page.locator('#out').click();await page.getByText('Attendance completed',{exact:false}).waitFor();console.log('PASS Chromium employee remote personal check-in and checkout');
 assert.equal(errors.length,0,errors.join('\n'));console.log('PASS No uncaught browser exceptions');
}catch(err){if(page){console.log('PAGE STATE', (await page.locator('body').innerText()).slice(0,3000));}throw err;}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
