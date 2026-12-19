// Transport only. No database changes. Protocol Gurukul-Transport/1:
// RSA-OAEP (SHA-256 + MGF1 SHA-256), independent AES-256-GCM request/response keys.
// CryptoLibrary.gs is generated from the pinned node-forge dependency by tools/setup.cjs.
const GURUKUL_TRANSPORT_CONFIG_ = 'GURUKUL_TRANSPORT_CONFIG';
const GURUKUL_REPLAY_PREFIX_ = 'GURUKUL_TRANSPORT_REPLAY_';
const GURUKUL_TRANSPORT_ERROR_ = 'Secure connection rejected. Reload the portal and try again.';
function gurukulTransportConfig_(){
  const raw=PropertiesService.getScriptProperties().getProperty(GURUKUL_TRANSPORT_CONFIG_);
  if(!raw)throw Error('Transport not configured');
  const c=JSON.parse(raw);
  if(!c||!c.privatePem||!c.seed||!c.publicKey||c.publicKey.kty!=='RSA'||! /^[a-f0-9]{32}$/.test(c.kid))throw Error('Transport not configured');
  return c;
}
function gurukulPublicKey_(){
  const c=gurukulTransportConfig_();
  return {v:1,serverTime:Date.now(),kid:c.kid,key:{kty:'RSA',n:c.publicKey.n,e:c.publicKey.e,alg:'RSA-OAEP-256',ext:true}};
}
function gurukulBytes_(s,max){
  if(typeof s!=='string'||s.length>Math.ceil(max*4/3)+2||! /^[A-Za-z0-9_-]+$/.test(s)||s.length%4===1)throw Error('Invalid encoding');
  const bytes=Utilities.base64DecodeWebSafe(s+'='.repeat((4-s.length%4)%4));
  if(bytes.length>max||gurukulB64_(bytes)!==s)throw Error('Invalid encoding');
  return bytes.map(x=>x&255);
}
function gurukulB64_(bytes){return Utilities.base64EncodeWebSafe(Array.from(bytes,x=>x>127?x-256:x)).replace(/=+$/,'');}
function gurukulBinary_(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode.apply(null,bytes.slice(i,i+8192));return s;}
function gurukulArray_(s){return Array.from(s,c=>c.charCodeAt(0));}
function gurukulAad_(direction,q){return 'GURUKUL-TRANSPORT-V1|'+direction+'|'+q.kid+'|'+q.rid+'|'+q.ts;}
function gurukulResponseIv_(iv){const v=iv.slice();v[0]^=128;return v;}
// Server replay ledger, kept outside student/attendance sheets. doPost holds the existing
// script lock during reservation. Unlike ScriptCache, these entries cannot be evicted early by cache pressure.
function gurukulReserve_(q,now){
  const p=PropertiesService.getScriptProperties(),minute=Math.floor(now/60000),bucket=Math.floor(q.ts/60000);
  const marker=GURUKUL_REPLAY_PREFIX_+'GC';
  const last=p.getProperty(marker);
  if(last!==String(minute)){
    Object.keys(p.getProperties()).forEach(k=>{
      if(k.startsWith(GURUKUL_REPLAY_PREFIX_)&&k!==marker){
        const old=Number(k.slice(GURUKUL_REPLAY_PREFIX_.length).split('_')[0]);
        if(Number.isFinite(old)&&old<minute-3)p.deleteProperty(k);
      }
    });
    p.setProperty(marker,String(minute));
  }
  const name=GURUKUL_REPLAY_PREFIX_+bucket+'_'+q.rid[0];
  const old=p.getProperty(name)||'';
  if(old.split(',').includes(q.rid)||old.length>=7900)throw Error('Duplicate or busy');
  p.setProperty(name,old+q.rid+',');
}
// node-forge requires randomness for RSA private operation blinding. A dedicated,
// randomly generated server-only 256-bit seed is provisioned by setup.cjs.
// No Math.random or public/client-provided seed is used.
function gurukulEntropy_(count){
  const secret=gurukulBytes_(gurukulTransportConfig_().seed,32);
  if(secret.length!==32||!Number.isInteger(count)||count<0||count>65536)throw Error('Invalid entropy request');
  const context=Utilities.getUuid()+'|'+Utilities.getUuid()+'|'+Date.now();
  const out=[];
  for(let n=0;out.length<count;n++){
    const block=Utilities.computeHmacSha256Signature(gurukulArray_(context+'|'+n),secret.map(x=>x>127?x-256:x));
    block.forEach(x=>out.push(x&255));
  }
  return out.slice(0,count);
}
function gurukulOpen_(q,reserveNow=true,config=gurukulTransportConfig_()){
  if(!q||q.action!=='secure'||q.v!==1||typeof q.kid!=='string'||! /^[a-f0-9]{32}$/.test(q.kid)
     ||typeof q.rid!=='string'||! /^[a-f0-9]{32}$/.test(q.rid)||!Number.isSafeInteger(q.ts))throw Error('Invalid envelope');
  const now=Date.now();
  if(q.ts<now-120000||q.ts>now+30000)throw Error('Expired request');
  if(config.kid!==q.kid)throw Error('Unknown key');
  const wrapped=gurukulBytes_(q.ek,256),iv=gurukulBytes_(q.iv,12),sealed=gurukulBytes_(q.ct,2000016);
  if(wrapped.length!==256||iv.length!==12||sealed.length<17)throw Error('Invalid length');
  const forge=gurukulForge_();
  const key=forge.pki.privateKeyFromPem(config.privatePem);
  const keys=key.decrypt(gurukulBinary_(wrapped),'RSA-OAEP',{md:forge.md.sha256.create(),mgf1:{md:forge.md.sha256.create()}});
  if(keys.length!==64)throw Error('Invalid key');
  const decipher=forge.cipher.createDecipher('AES-GCM',keys.slice(0,32));
  decipher.start({iv:gurukulBinary_(iv),additionalData:gurukulAad_('req',q),tagLength:128,tag:forge.util.createBuffer(gurukulBinary_(sealed.slice(-16)))});
  decipher.update(forge.util.createBuffer(gurukulBinary_(sealed.slice(0,-16))));
  if(!decipher.finish())throw Error('Invalid authentication tag');
  const body=JSON.parse(forge.util.decodeUtf8(decipher.output.getBytes()));
  if(!body||typeof body!=='object'||Array.isArray(body)||typeof body.action!=='string'||['secure','secureKey'].includes(body.action))throw Error('Invalid request');
  let reserved=false;
  const reserve=()=>{if(reserved)throw Error('Duplicate reservation');const at=Date.now();if(q.ts<at-120000||q.ts>at+30000)throw Error('Expired request');gurukulReserve_(q,at);reserved=true;};
  if(reserveNow)reserve();
  let sealedOnce=false;
  return {body,reserve,seal:value=>{
    if(!reserved||sealedOnce)throw Error('Response not available');sealedOnce=true;
    const cipher=forge.cipher.createCipher('AES-GCM',keys.slice(32));
    cipher.start({iv:gurukulBinary_(gurukulResponseIv_(iv)),additionalData:gurukulAad_('res',q),tagLength:128});
    cipher.update(forge.util.createBuffer(forge.util.encodeUtf8(JSON.stringify(value))));
    if(!cipher.finish())throw Error('Encryption failed');
    return {v:1,kid:q.kid,rid:q.rid,ts:q.ts,ct:gurukulB64_(gurukulArray_(cipher.output.getBytes()+cipher.mode.tag.getBytes()))};
  }};
}
