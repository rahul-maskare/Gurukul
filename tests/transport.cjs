'use strict';
// Uses the actual secure envelope handler and Web Crypto client in an isolated VM.
// Default: Node crypto emulates node-forge interface (protocol/business adapter tests).
// --forge: execute the generated standalone crypto bundle in a GAS-like VM; required before deployment.
const crypto=require('node:crypto'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),real=process.argv.includes('--forge');
const keypair=crypto.generateKeyPairSync('rsa',{modulusLength:2048});
const config={kid:crypto.randomBytes(16).toString('hex'),privatePem:keypair.privateKey.export({type:'pkcs1',format:'pem'}).toString(),publicKey:keypair.publicKey.export({format:'jwk'}),seed:crypto.randomBytes(32).toString('base64url')};
const p=new Map([['GURUKUL_TRANSPORT_CONFIG',JSON.stringify(config)]]);
const props={getProperty:k=>p.get(k)||null,setProperty:(k,v)=>p.set(k,v),getProperties:()=>Object.fromEntries(p),deleteProperty:k=>p.delete(k)};
const toSigned=b=>[...b].map(x=>x>127?x-256:x);
const U={getUuid:()=>crypto.randomUUID(),base64DecodeWebSafe:s=>toSigned(Buffer.from(s,'base64url')),base64EncodeWebSafe:a=>Buffer.from(a).toString('base64url'),computeHmacSha256Signature:(a,k)=>toSigned(crypto.createHmac('sha256',Buffer.from(k)).update(Buffer.from(a)).digest())};
function byteBuffer(x){return {getBytes:()=>x};}
const forge={pki:{privateKeyFromPem:pem=>({decrypt(s){return crypto.privateDecrypt({key:pem,padding:crypto.constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},Buffer.from(s,'latin1')).toString('latin1');}})},md:{sha256:{create:()=>({})}},util:{createBuffer:byteBuffer,decodeUtf8:s=>Buffer.from(s,'latin1').toString('utf8'),encodeUtf8:s=>Buffer.from(s,'utf8').toString('latin1')},cipher:{}};
function cipher(decrypt,key){let c,parts=[];const f={output:null,mode:{},start(o){c=(decrypt?crypto.createDecipheriv:crypto.createCipheriv)('aes-256-gcm',Buffer.from(key,'latin1'),Buffer.from(o.iv,'latin1'));c.setAAD(Buffer.from(o.additionalData,'latin1'));if(decrypt)c.setAuthTag(Buffer.from(o.tag.getBytes(),'latin1'));},update(b){parts.push(c.update(Buffer.from(b.getBytes(),'latin1')));},finish(){try{parts.push(c.final());f.output=byteBuffer(Buffer.concat(parts).toString('latin1'));if(!decrypt)f.mode.tag=byteBuffer(c.getAuthTag().toString('latin1'));return true;}catch{return false;}}};return f;}
forge.cipher.createCipher=(_,k)=>cipher(false,k);forge.cipher.createDecipher=(_,k)=>cipher(true,k);
let writes=0,calls=0,locked=false,busyLock=false,flushFails=false,wire=[],responseTransform=x=>x,requestTransform=x=>x;
const ctx=vm.createContext({console:{log(){},warn(){}},Utilities:U,SpreadsheetApp:{flush(){assert(locked);if(flushFails)throw Error("flush failed");}},PropertiesService:{getScriptProperties:()=>props},LockService:{getScriptLock:()=>({waitLock(){if(busyLock)throw Error("Lock timeout");assert(!locked);locked=true;},releaseLock(){assert(locked);locked=false;}})},ContentService:{MimeType:{JSON:'JSON'},createTextOutput:s=>({setMimeType:()=>s})},gurukulForge_:()=>forge,route:q=>{assert(locked);calls++;if(q.action==='login'){if(q.password!=='SecretPass!')throw Error('Wrong password');return {token:'private-session-token',name:'विद्यार्थी Test'};}if(q.token!=='private-session-token')throw Error('Session expired. Log in again.');if(q.action==='mark'){writes++;return {saved:true};}if(q.action==='denied')throw Error('Permission denied');return {student:'Confidential विद्यार्थी',records:q.records||[]};}});
vm.runInContext(fs.readFileSync(path.join(root,'backend/SecureTransport.gs'),'utf8'),ctx);
if(real){vm.runInContext(fs.readFileSync(path.join(root,'backend/CryptoLibrary.gs'),'utf8'),ctx);vm.runInContext('const props=()=>PropertiesService.getScriptProperties();'+fs.readFileSync(path.join(root,'backend/OrganizationSetup.gs'),'utf8'),ctx);vm.runInContext('setupTransportCheck_()',ctx);console.log('PASS actual bundled RSA pair and transport configuration preflight');}
const code=fs.readFileSync(path.join(root,'backend/Code.gs'),'utf8');
vm.runInContext('let requestRows=null;'+code.slice(code.indexOf('function doPost(e)'),code.indexOf('function route(q)')),ctx);
function server(q){ctx.packet=JSON.stringify(q);return JSON.parse(vm.runInContext('doPost({postData:{contents:packet}})',ctx));}
const client=fs.readFileSync(path.join(root,'js/secure-transport.js'),'utf8').replace('export async function secureRequest','async function secureRequest').replace('export const warmSecureTransport','const warmSecureTransport');
const wc=crypto.webcrypto;
const browser=vm.createContext({crypto:wc,TextEncoder,TextDecoder,btoa,atob,AbortController,setTimeout,clearTimeout,fetch:async(url,opts)=>{const q=JSON.parse(opts.body);wire.push(q);const output=responseTransform(server(requestTransform(q)));wire.push(output);return {ok:true,json:async()=>output};}});
vm.runInContext(client,browser);
const ask=body=>{browser.body=body;return vm.runInContext("secureRequest('https://local.invalid/exec',body,new AbortController().signal)",browser);};
let count=0;function pass(s){console.log('PASS '+s);count++;}
(async()=>{
 assert.equal(server({action:'login',password:'SecretPass!'}).ok,false);assert.equal(calls,0);pass('Plain JSON login and protected routes are rejected by default');
 const publicKey=server({action:'secureKey'});assert.equal(publicKey.key.kty,'RSA');assert(!JSON.stringify(publicKey).includes('privatePem'));pass('Unauthenticated key endpoint returns only the public key');
 const l=await ask({action:'login',userId:'Test',password:'SecretPass!'});assert.equal(l.data.token,'private-session-token');assert.equal(l.data.name,'विद्यार्थी Test');
 assert(!JSON.stringify(wire).includes('SecretPass!'));assert(!JSON.stringify(wire).includes('private-session-token'));assert(!JSON.stringify(wire).includes('विद्यार्थी'));pass('Browser login credentials, token, and Hindi response encrypted on wire');
 const m=await ask({action:'mark',token:l.data.token});assert.equal(m.data.saved,true);assert.equal(writes,1);const packet=wire.at(-2);const previous=calls;assert.equal(server(packet).ok,false);assert.equal(writes,1);assert.equal(calls,previous);pass('Identical captured write cannot be replayed');
 const clone=JSON.parse(JSON.stringify(packet));clone.rid=crypto.randomBytes(16).toString('hex');assert.equal(server(clone).ok,false);assert.equal(writes,1);pass('Changing request identifier invalidates authentication');
 requestTransform=q=>q.action==='secure'?{...q,ct:(q.ct[0]==='A'?'B':'A')+q.ct.slice(1)}:q;
 await assert.rejects(ask({action:'mark',token:l.data.token}),/Secure response rejected/);assert.equal(writes,1);requestTransform=q=>q;pass('Tampered ciphertext rejected before business write');
 const r=await ask({action:'denied',token:l.data.token});assert.equal(r.ok,false);assert.equal(r.error,'Permission denied');assert(!JSON.stringify(wire.at(-1)).includes('Permission denied'));pass('Authorization errors are returned inside authenticated encryption');
 const expired=await ask({action:'people',token:'bad'});assert.equal(expired.error,'Session expired. Log in again.');pass('Session error contract preserved');
 responseTransform=q=>q.ct?{...q,ct:(q.ct[0]==='A'?'B':'A')+q.ct.slice(1)}:q;
 await assert.rejects(ask({action:'people',token:l.data.token}),/authentication failed/);responseTransform=q=>q;pass('Tampered response rejected by Web Crypto');
 responseTransform=q=>q.ct?{ok:true,data:{student:'plaintext'}}:q;
 await assert.rejects(ask({action:'people',token:l.data.token}),/Secure response rejected/);responseTransform=q=>q;pass('Client never accepts plaintext downgrade');
 const beforeBusy=calls;busyLock=true;
 await assert.rejects(ask({action:'people',token:l.data.token}),/Server busy/);assert.equal(calls,beforeBusy);assert.equal(wire.at(-1).ct,undefined);busyLock=false;
 const afterBusy=await ask({action:'people',token:l.data.token});assert.equal(afterBusy.ok,true);pass('Contended lock returns generic transport busy without executing query; next request recovers');
 flushFails=true;const flush=await ask({action:'people',token:l.data.token});assert.equal(flush.ok,false);assert.match(flush.error,/Database confirmation unavailable/);assert(!locked);flushFails=false;pass('Database flush failure cannot report success and lock always releases');
 const pkeys=wire.filter(q=>q.action==='secureKey').length;
 await ask({action:'people',token:l.data.token});assert.equal(wire.filter(q=>q.action==='secureKey').length,pkeys);pass('Known public key is reused after temporary congestion');
 const big='अभिनव'+'x'.repeat(180000);const large=await ask({action:'people',token:l.data.token,records:[big]});assert.equal(large.data.records[0],big);pass('Large Unicode payload round trip');
 const stale={...packet,ts:Date.now()-121000};assert.equal(server(stale).ok,false);pass('Expired envelope rejected');
 assert.equal(server({action:'secure',v:1,kid:config.kid,rid:'a'.repeat(32),ts:Date.now(),ek:'a',ct:'b',iv:'c'}).ok,false);pass('Malformed envelope rejected');
 const rotated={...config,kid:crypto.randomBytes(16).toString('hex')};
 p.set('GURUKUL_TRANSPORT_CONFIG',JSON.stringify(rotated));
 const pre=calls;
 assert.equal((await ask({action:'login',userId:'Test',password:'SecretPass!'})).data.token,'private-session-token');
 assert.equal(calls,pre+1);
 let skew=true;
 requestTransform=q=>{if(skew&&q.action==='secure'){skew=false;return {...q,ts:q.ts-300000};}return q;};
 assert.equal((await ask({action:'login',userId:'Test',password:'SecretPass!'})).ok,true);
 assert.equal(calls,pre+2);
 skew=true;const oldWrites=writes;
 await assert.rejects(ask({action:'mark',token:l.data.token}),/Secure connection changed/);assert.equal(writes,oldWrites);
 pass('Stale key and skew recover login exactly once, writes never retried');
 assert(!locked);console.log(count+' transport scenarios passed; '+(real?'actual bundled node-forge in VM':'Node crypto adapter; dependency build still required'));
})().catch(e=>{console.error(e);process.exitCode=1;});
