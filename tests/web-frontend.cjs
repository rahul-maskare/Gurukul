/* Browser transport and frontend cache tests against actual Apps Script route logic in a synthetic fixture. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {call}=require('./mock-server.cjs');
const pair=crypto.generateKeyPairSync('rsa',{modulusLength:2048});
const kid=crypto.randomBytes(16).toString('hex');
const pub=pair.publicKey.export({format:'jwk'});
const aad=(dir,q)=>Buffer.from('GURUKUL-TRANSPORT-V1|'+dir+'|'+q.kid+'|'+q.rid+'|'+q.ts);
function open(q){
 const keys=crypto.privateDecrypt({key:pair.privateKey,oaepHash:'sha256',padding:crypto.constants.RSA_PKCS1_OAEP_PADDING},Buffer.from(q.ek,'base64url'));
 const iv=Buffer.from(q.iv,'base64url'),data=Buffer.from(q.ct,'base64url');
 const d=crypto.createDecipheriv('aes-256-gcm',keys.subarray(0,32),iv);d.setAAD(aad('req',q));d.setAuthTag(data.subarray(-16));
 const body=JSON.parse(Buffer.concat([d.update(data.subarray(0,-16)),d.final()]));
 return {body,reply:o=>{iv[0]^=128;const c=crypto.createCipheriv('aes-256-gcm',keys.subarray(32),iv);c.setAAD(aad('res',q));const ct=Buffer.concat([c.update(JSON.stringify(o)),c.final(),c.getAuthTag()]).toString('base64url');return {v:1,kid:q.kid,rid:q.rid,ts:q.ts,ct};}};
}
const eventually=async f=>{for(let i=0;i<1000;i++){if(f())return;await new Promise(r=>setTimeout(r,1));}throw Error('Timed out waiting for encrypted request');};

const dir=path.resolve(__dirname,'../js');
let count=0;const pass=n=>{++count;console.log('PASS '+n);};
function element(){return {style:{},children:[],inert:false,setAttribute(){},append(x){this.children.push(x);x.parent=this},focus(){},remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}}}
function browser(storage=new Map()){
 const body=element(),main=element();body.append(main);
 const tabStorage=new Map();const env={tabStorage,calls:[],dispatched:[],events:{},reloads:0,fail:'',failOnce:'',defer:false,respond:null,keyCalls:0,document:{body,hidden:false,addEventListener(){},getElementById(){return null},createElement:element,querySelectorAll(){return []}},main};
 const ctx=vm.createContext({console,document:env.document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},sessionStorage:{getItem:k=>tabStorage.get(k)||null,setItem:(k,v)=>tabStorage.set(k,v),removeItem:k=>tabStorage.delete(k)},crypto:crypto.webcrypto,btoa,atob,TextEncoder,location:{reload:()=>env.reloads++},navigator:{geolocation:{getCurrentPosition:ok=>ok({coords:{latitude:21.82,longitude:80.2,accuracy:5},timestamp:Date.now()})}},setTimeout,clearTimeout,setInterval:()=>0,AbortController,structuredClone,Intl,Date,TextDecoder,URL,CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail}},addEventListener:(n,f)=>env.events[n]=f,dispatchEvent(e){env.dispatched.push(e.type);},fetch:async(url,opt)=>{
  const wire=JSON.parse(opt.body);
  if(wire.action==='secureKey'){env.keyCalls++;return {ok:true,json:async()=>({v:1,kid,key:pub})};}
  assert.equal(wire.action,'secure');
  const secure=open(wire),q=secure.body;env.calls.push({url,opt,q,wire});
  if(env.failOnce===q.action){env.failOnce='';return {ok:false,status:503};}
  if(env.fail==='busy')return {ok:true,json:async()=>({ok:false,code:'TRANSPORT_BUSY'})};
  if(env.fail==='network')throw new TypeError('offline');
  if(env.fail==='html')return {ok:true,json:async()=>{throw Error('html')}};
  if(env.fail==='http')return {ok:false,status:503};
  if(env.fail==='hang')await new Promise((resolve,reject)=>opt.signal.addEventListener('abort',()=>{const e=Error('aborted');e.name='AbortError';reject(e);},{once:true}));
  if(env.defer===true||env.defer===q.action)await new Promise(r=>env.respond=r);
  return {ok:true,json:async()=>secure.reply(call(q))};
 }});
 const mods=new Map();
 function load(name){const file=path.resolve(dir,name.split("?")[0]);if(!mods.has(file))mods.set(file,new vm.SourceTextModule(fs.readFileSync(file,'utf8'),{context:ctx,identifier:file}));return mods.get(file);}
 env.init=async()=>{const a=load('api.js');await a.link((spec,ref)=>load(path.resolve(path.dirname(ref.identifier),spec)));await a.evaluate();env.api=a.namespace;env.web=load('web.js').namespace;};
 env.load=load;env.ctx=ctx;env.storage=storage;return env;
}
(async()=>{
 const b=browser(new Map([['deviceId','DEVICE-T1']]));await b.init();const {api:a,web:w}=b;
 assert.equal(w.hasSession(),false);await assert.rejects(()=>a.api('people'),/Session expired/);assert.equal(b.reloads,1);pass('No saved account rejects protected requests');
 // Open a fresh browser after the expired request.
 const c=browser(b.storage);await c.init();const u=await c.api.api('login',{userId:'T1',password:'TestPass123'});
 assert.equal(u.role,'TEACHER');assert.ok(!('token'in u));assert.ok(c.storage.get('token'));assert.equal(c.storage.get('deviceId'),'DEVICE-T1');assert.equal(c.storage.get('gurukulUserId'),'T1');assert.equal(c.calls[0].q.deviceId,'DEVICE-T1');assert.equal(c.calls[0].opt.headers['Content-Type'],'text/plain;charset=utf-8');assert.ok(![...c.storage.values()].includes('TestPass123'));pass('Login preserves existing browser device, stores session not password and uses compatible Apps Script JSON');
 const ac=c.api;const before=c.calls.length;const dir=await ac.api('people');assert.ok(dir.users.some(x=>x.id==='S001'));assert.ok(!dir.users.some(x=>x.id==='S003'));await ac.api('roster',{cls:'Class 5'});assert.equal(c.calls.length,before);pass('Scoped login snapshot eliminates repeat directory and roster network calls');
 dir.users.length=0;assert.ok((await ac.api('people')).users.length);pass('Cache returns detached data');
 const n=c.calls.length;await ac.api('studentDetail',{userId:'S001'});await ac.api('studentCard',{userId:'S001'});assert.equal(c.calls.length,n+2);await assert.rejects(()=>ac.api('studentCard',{userId:'S003'}));pass('Private detail and card requests are fresh; other class denied');
 const d=browser(c.storage);await d.init();assert.equal(d.web.hasSession(),true);
 assert.equal(d.web.isSessionValidated(),false);await d.api.refreshSnapshot();assert.equal(d.calls.length,0);pass('Background sync cannot start before the saved token is validated');assert.equal(d.web.rememberedId(),'T1');const renewed=await d.api.api('session',{},{silent:true});assert.equal(renewed.userId,'T1');assert.equal(d.calls.length,1);pass('Reopening restores and renews session without password');
 const l=browser(c.storage);await l.init();const lightweight=await l.api.api('session',{sessionOnly:true},{silent:true});assert.equal(lightweight.userId,'T1');assert.equal(lightweight.snapshot,undefined);assert.equal(l.web.isSessionValidated(),true);assert.equal(l.calls.length,1);await l.api.refreshSnapshot();assert.ok(l.api.currentSnapshot().directory.users.length);pass('Lightweight restore validates first and fetches directory separately');
 d.fail='network';await assert.rejects(()=>d.api.api('session',{},{silent:true}),/Connection unavailable/);assert.equal(d.web.hasSession(),true);d.fail='';pass('Offline restore preserves remembered login');
 d.fail='hang';await assert.rejects(()=>d.web.platformCall('request',['session',JSON.stringify({sessionOnly:true})],20),/timed out/);assert.equal(d.web.hasSession(),true);d.fail='';await d.api.api('session',{sessionOnly:true},{silent:true});pass('Hung connection times out, retains saved token and can retry');
 d.fail='html';await assert.rejects(()=>d.api.api('session',{},{silent:true}),/Invalid server response/);d.fail='http';await assert.rejects(()=>d.api.api('session',{},{silent:true}),/HTTP 503/);d.fail='';pass('Unexpected HTML and server errors handled');
 const gps=await d.web.platformCall('location');assert.equal(gps.lat,21.82);assert.equal(gps.accuracy,5);assert.ok(Number.isFinite(gps.fixAt));pass('Browser location forwards coordinates and accuracy');
 d.api.busy();d.api.busy();assert.equal(d.document.body.children.filter(e=>e.id==='requestLoading').length,1);assert.equal(d.main.inert,false);d.api.idle();d.api.idle();assert.equal(d.main.inert,false);pass('One scroll-safe loader across nested operations');
 d.defer=true;let k=d.calls.length;const p1=d.api.refreshSnapshot(),p2=d.api.refreshSnapshot();await eventually(()=>d.calls.length===k+1&&d.respond);assert.equal(d.calls.length,k+1);d.respond();await Promise.all([p1,p2]);d.defer=false;pass('Background refresh coalesces requests');
 d.api.clearSnapshot();d.defer=true;d.respond=null;k=d.calls.length;const q1=d.api.api('people'),q2=d.api.api('people');await eventually(()=>d.calls.length===k+1&&d.respond);assert.equal(d.calls.length,k+1);d.respond();await Promise.all([q1,q2]);d.defer=false;pass('Concurrent identical reads are deduplicated');
 await d.api.api('mark',{...gps,cls:'Class 5',marks:[{id:'S002',status:'Present',remarks:''}]});await eventually(()=>d.calls.at(-1).q.action==='bootstrap');await d.api.refreshSnapshot();assert.equal((await d.api.api('roster',{cls:'Class 5'})).find(x=>x.id==='S002').status,'Present');pass('Successful write refreshes scoped snapshot and roster');
 d.fail='network';k=d.calls.filter(c=>c.q.action==='mark').length;await assert.rejects(()=>d.api.api('mark',{...gps,cls:'Class 5',marks:[]}));assert.equal(d.calls.filter(c=>c.q.action==='mark').length,k+1);await new Promise(r=>setImmediate(r));assert.equal(d.api.isBusy(),false);d.fail='';pass('Uncertain writes are not automatically retried; loader clears');
 await d.api.refreshSnapshot();assert.equal(d.api.syncState().state,'ready');pass('Manual sync recovery updates freshness');
 // Intermittent safe reads recover once, with no new key handshake or permanent loader.
 let countRead=d.calls.filter(c=>c.q.action==='people').length,keyCount=d.keyCalls;
 d.failOnce='people';await d.api.api('people',{}, {fresh:true});assert.equal(d.calls.filter(c=>c.q.action==='people').length,countRead+2);assert.equal(d.keyCalls,keyCount);assert.equal(d.api.isBusy(),false);pass('Transient HTTP 503 recovers through one read-only retry using the existing public key');
 d.api.clearSnapshot();d.defer='bootstrap';d.respond=null;const slow=d.api.refreshSnapshot();await eventually(()=>d.respond);
 const early=await d.api.api('people');assert.ok(early.users.length);assert.equal(d.calls.at(-1).q.action,'people');assert.equal(d.api.isBusy(),false);d.respond();await slow;d.defer=false;pass('Slow background bootstrap does not prevent a direct foreground directory read');
 d.fail='busy';await assert.rejects(d.api.refreshSnapshot({force:true}),/Server busy/);assert.equal(d.api.syncState().state,'stale');assert.match(d.api.syncState().error,/Server busy/);assert.ok(d.api.syncState().retryAt>Date.now());d.fail='';await d.api.refreshSnapshot({force:true});assert.equal(d.api.syncState().state,'ready');pass('Sync congestion preserves last data, records cause, backs off and manual retry recovers');
 d.defer='exam';d.respond=null;k=d.calls.length;const ex1=d.api.api('exam',{op:'meta'},{fresh:true}),ex2=d.api.api('exam',{op:'meta'},{fresh:true});await eventually(()=>d.respond);assert.equal(d.calls.length,k+1);d.respond();await Promise.allSettled([ex1,ex2]);d.defer=false;assert.equal(d.api.isBusy(),false);pass('Simultaneous fresh examination metadata requests coalesce without persisting sensitive data');
 d.failOnce='mark';k=d.calls.filter(c=>c.q.action==='mark').length;await assert.rejects(d.api.api('mark',{...gps,cls:'Class 5',marks:[]}),/HTTP 503/);assert.equal(d.calls.filter(c=>c.q.action==='mark').length,k+1);await d.api.refreshSnapshot({force:true});pass('HTTP 503 on attendance write never triggers automatic write retry');
 // A compact unchanged response still refreshes the timestamp and retains all data.
 await d.api.refreshSnapshot({force:true});const snapshot=d.api.currentSnapshot();assert.match(snapshot.syncRevision,/^[a-f0-9]{64}$/);
 const redraws=d.dispatched.filter(t=>t==='snapshotrefresh').length;await d.api.refreshSnapshot({force:true});assert.equal(d.dispatched.filter(t=>t==='snapshotrefresh').length,redraws);assert.equal(d.calls.at(-1).q.knownRevision,snapshot.syncRevision);assert.equal(d.api.currentSnapshot().syncRevision,snapshot.syncRevision);assert.equal(d.api.syncState().state,'ready');pass('Unchanged conditional snapshot refresh keeps scoped data without a redundant redraw');
 d.failOnce='promote';let pcount=d.calls.filter(c=>c.q.action==='promote').length;await assert.rejects(d.api.api('promote',{mode:'meta'},{fresh:true}),/permission/);assert.equal(d.calls.filter(c=>c.q.action==='promote').length,pcount+2);pass('Promotion metadata safely retries temporary transport failure and surfaces permission denial without additional retry');
 d.defer='institution';d.respond=null;k=d.calls.length;const i1=d.api.api('institution',{op:'access'},{fresh:true}),i2=d.api.api('institution',{op:'access'},{fresh:true});await eventually(()=>d.respond);assert.equal(d.calls.length,k+1);d.respond();await Promise.all([i1,i2]);d.defer=false;assert.equal(d.api.isBusy(),false);const health=d.api.requestHealth();assert.ok(health.some(x=>x.action==='institution'&&x.count>=1));assert.ok(health.every(x=>Object.keys(x).sort().join(',')==='action,averageMs,count,failures,maxMs'));pass('Two simultaneous institutional reads use one transport request (2 to 1); local timing aggregates exclude payloads and identity');
 d.web.logout();assert.equal(d.web.hasSession(),false);assert.equal(d.storage.has('token'),false);assert.equal(d.reloads,1);assert.equal(d.storage.get('gurukulUserId'),'T1');pass('Logout removes token; remembered ID and device survive');
 const e=browser(new Map([['token','1.T1.invalid']]));await e.init();await assert.rejects(()=>e.api.api('session',{},{silent:true}),/Session expired/);assert.equal(e.storage.has('token'),false);pass('Invalid saved session cannot access dashboard');
 const shared=browser(new Map([['deviceId','DEVICE-T1']]));await shared.init();await shared.api.api('login',{userId:'T1',password:'TestPass123',rememberDevice:false,sessionOnly:true});assert.equal(shared.storage.has('token'),false);assert.ok(shared.tabStorage.has('gurukulTabToken'));shared.web.logout();assert.equal(shared.tabStorage.has('gurukulTabToken'),false);assert.equal(shared.storage.get('deviceId'),'DEVICE-T1');pass('Shared-device mode keeps authentication only for this browser tab');
 const spread=d.load('spreadsheet.js');await spread.link(()=>{throw Error('unexpected import')});await spread.evaluate();const parse=spread.namespace.parseDelimited;
 const rows=parse('StudentID,FullName,Phone\r\n001,"Student, A",0012345678\r\n');assert.equal(rows[0].StudentID,'001');assert.equal(rows[0].FullName,'Student, A');assert.equal(rows[0].Phone,'0012345678');assert.equal(parse('Name\tClass\nA\tClass 1')[0].Class,'Class 1');assert.throws(()=>parse('Name,name\nA,B'),/duplicate/);pass('CSV and TSV preserve quoted names and leading zeros; duplicate headers rejected');
 console.log(count+' browser transport/frontend scenarios passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
