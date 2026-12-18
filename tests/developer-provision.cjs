/* Synthetic database and actual credential derivation; never contacts the live school. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {context,call,login}=require('./mock-server.cjs');
const run=s=>vm.runInContext(s,context);
let locks=0,releases=0,uiCalls=0;
context.LockService={getScriptLock:()=>({waitLock(){locks++;},releaseLock(){releases++;}})};
context.SpreadsheetApp.getUi=()=>{uiCalls++;throw Error('Cannot call SpreadsheetApp.getUi() from this context.');};
const password='Synthetic-only-f3b7d6429a57c1e4-credential',rotated='Synthetic-only-1e56a2dccf90347b-rotated';
(async()=>{
 assert.throws(()=>run('provisionGurukulDeveloper()'),/No spreadsheet dialog is available.*offline Gurukul Developer Setup/);
 assert.equal(run("testProperties.has('GURUKUL_DEVELOPER_HASH')"),false);
 // A headless temporary setup script accepts only the locally derived hash.
 const html=fs.readFileSync(path.resolve(__dirname,'../../developer-fix/Developer_Setup.html'),'utf8');
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 const buttons={};const offline=vm.createContext({crypto:crypto.webcrypto,TextEncoder,document:{getElementById:id=>buttons[id]??=( {})}});
 vm.runInContext(script,offline);offline.p=password;
 const digest=await vm.runInContext("setupDigest(p,'abcdef01')",offline);
 context.password=password;assert.equal(digest,run("hash(password,'abcdef01')"));
 (buttons.mode??={}).value='create';await vm.runInContext('generate()',offline);
 const generated=buttons.secret.value,setup=buttons.code.value;
 assert.match(generated,/^[a-f0-9]{64}$/);assert(!setup.includes(generated));
 assert.match(setup,/insApplyDeveloperHash_\("[a-f0-9]{8}:[a-f0-9]{64}", false\)/);
 buttons.mode.value='rotate';await vm.runInContext('generate()',offline);
 assert.notEqual(buttons.secret.value,generated);assert.match(buttons.code.value,/, true\)/);

 context.digest=digest;
 assert.throws(()=>run("insApplyDeveloperHash_('raw password',false)"),/Invalid developer/);
 assert.throws(()=>run("insApplyDeveloperHash_(digest,true)"),/Provision developer first/);
 assert.equal(run("insApplyDeveloperHash_(digest,false)"),'Developer account provisioned; use the password saved from the setup generator');
 assert.equal(uiCalls,1);assert.equal(run("testProperties.get('GURUKUL_DEVELOPER_HASH')"),digest);
 assert.equal(run("testProperties.has('GURUKUL_DEVELOPER_SETUP_SECRET')"),false);
 assert.throws(()=>run('insApplyDeveloperHash_(digest,false)'),/already provisioned/);
 const dev=call({action:'login',userId:'DEVELOPER',password,sessionOnly:true});
 assert.equal(dev.ok,true,dev.error);assert.equal(dev.data.accountRole,'DEVELOPER');assert.equal(dev.data.role,'ADMIN');
 const admin=login('ADMIN').data;assert.equal(call({action:'insApplyDeveloperHash_',token:admin.token,digest,rotate:true}).ok,false);
 assert.throws(()=>run('insApplyDeveloperHash_(digest,true)'),/new developer credential/);
 offline.p=rotated;context.nextDigest=await vm.runInContext("setupDigest(p,'fedcba10')",offline);
 assert.match(run('insApplyDeveloperHash_(nextDigest,true)'),/prior developer sessions revoked/);
 assert.equal(call({action:'session',token:dev.data.token,sessionOnly:true}).ok,false);
 assert.equal(call({action:'login',userId:'DEVELOPER',password,sessionOnly:true}).ok,false);
 assert.equal(call({action:'login',userId:'DEVELOPER',password:rotated,sessionOnly:true}).ok,true);
 // The original temporary property path still works.
 context.nextPassword='Third-synthetic-credential-2026-12-17';
 run("testProperties.set('GURUKUL_DEVELOPER_SETUP_SECRET',nextPassword)");
 assert.match(run('rotateGurukulDeveloper()'),/prior developer sessions revoked/);
 assert.equal(run("testProperties.has('GURUKUL_DEVELOPER_SETUP_SECRET')"),false);
 assert.equal(uiCalls,1);assert.equal(locks,releases);
 assert.equal(call({action:'login',userId:'DEVELOPER',password:context.nextPassword,sessionOnly:true}).ok,true);
 console.log('PASS Headless setup, offline digest compatibility, missing UI recovery, no raw password persistence, duplicate provision rejected, admin cannot invoke setup, rotation invalidates login/session, legacy property cleanup and lock release.');
})().catch(e=>{console.error(e);process.exitCode=1});
