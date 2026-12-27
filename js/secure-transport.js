// Application-layer encryption, in addition to HTTPS. No persistent encryption key.
const utf8=new TextEncoder(),decode=new TextDecoder('utf-8',{fatal:true});
function b64(bytes){let s='';const a=new Uint8Array(bytes);for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function bytes(s){if(typeof s!=='string'||! /^[A-Za-z0-9_-]+$/.test(s)||s.length%4===1)throw Error('Invalid secure response');const a=Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));if(b64(a)!==s)throw Error('Invalid secure response');return a;}
const aad=(d,q)=>utf8.encode('GURUKUL-TRANSPORT-V1|'+d+'|'+q.kid+'|'+q.rid+'|'+q.ts);
let key,keyPromise;
function sameOriginKeyStore(){
 try{if(parent!==window&&parent.document.getElementById('staffPortal'))return parent}catch{}
 return globalThis
}
const publicKeys=sameOriginKeyStore().__schoolPublicKeys??=new Map();
async function post(url,body,signal){
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body),signal,cache:'no-store',credentials:'omit',redirect:'follow'});
 if(!r.ok)throw Error('Server HTTP '+r.status);
 try{return await r.json();}catch{throw Error('Invalid server response. Check Apps Script deployment.');}
}
async function publicKey(url){
 if(key)return key;
 if(keyPromise)return keyPromise;
 if(!globalThis.crypto?.subtle)throw Error('Secure transport requires HTTPS and a modern browser.');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 keyPromise=(async()=>{
   let shared=publicKeys.get(url)
   if(!shared||Date.now()-shared.time>300000){
     const time=Date.now()
     shared={time,promise:post(url,{action:'secureKey'},controller.signal)}
     publicKeys.set(url,shared)
   }
   const k=await shared.promise.catch(e=>{publicKeys.delete(url);throw e});
   if(k?.code==='TRANSPORT_BUSY')throw Error('Server busy. Try again shortly.');
   if(k?.v!==1||! /^[a-f0-9]{32}$/.test(k?.kid)||k?.key?.kty!=='RSA'||bytes(k.key.n).length!==256||k.key.e!=='AQAB')throw Error('Secure API is not configured. Contact the administrator.');
   const imported=await crypto.subtle.importKey('jwk',{...k.key,alg:'RSA-OAEP-256'}, {name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
   return key={kid:k.kid,imported,offset:Number.isSafeInteger(k.serverTime)?k.serverTime-shared.time:0};
 })().finally(()=>{keyPromise=null;clearTimeout(timer);});
 return keyPromise;
}
export const warmSecureTransport=url=>publicKey(url).then(()=>undefined);
export async function secureRequest(url,body,signal,recovered=false){
 const k=await publicKey(url);
 if(signal?.aborted){const e=Error("Request timed out");e.name="AbortError";throw e;}
 const material=crypto.getRandomValues(new Uint8Array(64));
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const q={action:'secure',v:1,kid:k.kid,rid:crypto.randomUUID().replace(/-/g,''),ts:Date.now()+k.offset,iv:b64(iv)};
 try{
  const payload=utf8.encode(JSON.stringify(body));
  if(payload.length>2000000)throw Error('Request is too large. Reduce the batch or image size.');
  const req=await crypto.subtle.importKey('raw',material.subarray(0,32),'AES-GCM',false,['encrypt']);
  const res=await crypto.subtle.importKey('raw',material.subarray(32),'AES-GCM',false,['decrypt']);
  q.ek=b64(await crypto.subtle.encrypt({name:'RSA-OAEP'},k.imported,material));
  material.fill(0);
  q.ct=b64(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad('req',q),tagLength:128},req,payload));
  const envelope=await post(url,q,signal);
  if(envelope?.ok===false&&!envelope.ct&&['KEY_CHANGED','CLOCK_SKEW'].includes(envelope.code)){
   if(key===k){key=null;publicKeys.delete(url);}
   if(!recovered&&['login','session'].includes(body.action))return secureRequest(url,body,signal,true);
   throw Error('Secure connection changed. Check automatic date and time, then reopen the portal.');
  }
  if(envelope?.ok===false&&envelope.code==='TRANSPORT_BUSY'&&!envelope.ct){
   if(!recovered&&['bootstrap','session'].includes(body.action)){
    await new Promise(resolve=>setTimeout(resolve,450+Math.random()*600))
    return secureRequest(url,body,signal,true)
   }
   throw Error('Server busy. Try again shortly.')
  }
  if(envelope?.v!==1||envelope.kid!==q.kid||envelope.rid!==q.rid||envelope.ts!==q.ts){if(key===k){key=null;publicKeys.delete(url);}throw Error('Secure response rejected. Reload or retry manually.');}
  const responseIv=iv.slice();responseIv[0]^=128;
  let clear;
  try{clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:responseIv,additionalData:aad('res',q),tagLength:128},res,bytes(envelope.ct));}
  catch{throw Error('Secure response authentication failed. Check saved records before retrying.');}
  return JSON.parse(decode.decode(clear));
 }finally{material.fill(0);}
}
