// Browser platform. No Android bridge, third-party scripts or stored passwords.
import {API_URL,INSTALLATION_BRAND} from './config.js?v=3.13.0';
import {applyBrand,getBrand} from './branding.js?v=3.13.0';
import {secureRequest,warmSecureTransport} from './secure-transport.js?v=3.20.0';
const read=key=>{try{return localStorage.getItem(key)||'';}catch{return '';}};
const write=(key,value)=>{try{value?localStorage.setItem(key,value):localStorage.removeItem(key);}catch{/* private mode may block persistence */}};
const readTab=k=>{try{return sessionStorage.getItem(k)||'';}catch{return '';}};
const writeTab=(k,v)=>{try{v?sessionStorage.setItem(k,v):sessionStorage.removeItem(k);}catch{}};
// A new endpoint must never receive a saved session from a different installation.
const previousEndpoint=read('gurukul.endpoint');
if((previousEndpoint&&previousEndpoint!==API_URL)||(!previousEndpoint&&INSTALLATION_BRAND?.custom)){
 for(const key of ['token','deviceId','gurukulUserId'])write(key,'');writeTab('gurukulTabToken','');
}
write('gurukul.endpoint',API_URL);
if(INSTALLATION_BRAND)applyBrand(INSTALLATION_BRAND);
export const warmLogin=()=>warmSecureTransport(API_URL);
export async function publicBrand(){
 const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
 try{const out=await secureRequest(API_URL,{action:'branding'},c.signal);if(!out?.ok)throw Error('School identity unavailable');return out.data;}finally{clearTimeout(t);}
}
let token=readTab('gurukulTabToken')||read('token'),device=read('deviceId'),epoch=0,closed=false,validated=false,remember=!readTab('gurukulTabToken');
const active=new Set();
export function hasSession(){return !!token&&!closed;}
export function isSessionValidated(){return hasSession()&&validated;}
export function consumeInitial(){return null;}
export function rememberedId(){return read('gurukulUserId');}
function clear(){validated=false;closed=true;epoch++;if(token===read('token'))write('token','');token='';writeTab('gurukulTabToken','');for(const controller of active)controller.abort();}
export function logout(){if(closed)return;clear();location.reload();}
const identity=t=>String(t||'').split('.')[1];
addEventListener('storage',e=>{
 if(e.key!=='token'||!remember)return;
 if(!e.newValue||identity(e.newValue)!==identity(token)){validated=false;closed=true;epoch++;token='';for(const c of active)c.abort();location.reload();}
 else if(!closed)token=e.newValue;
});
async function request(action,raw,timeout){
 const body=JSON.parse(raw||'{}');
 if(action==='login'){
   if(!device){device=crypto.randomUUID();write('deviceId',device);}
   remember=body.rememberDevice!==false;delete body.rememberDevice;
 }else if(!hasSession())throw Error('Session expired. Log in again.');
 // Renew shortly before expiry. Session responses carry a fresh, scoped snapshot.
 const expires=Number(token.split('.')[0]);
 const renewal=action==='bootstrap'&&Number.isFinite(expires)&&expires-Date.now()<600000;
 const route=renewal?'session':action;
 // New sessions use a device-bound signed token; old token requests remain compatible.
 body.deviceBound=true;body.deviceId=device;
 const version=epoch, controller=new AbortController();active.add(controller);
 const timer=setTimeout(()=>controller.abort(),timeout);
 try{
   const out=await secureRequest(API_URL,{...body,action:route,token:action==='login'?'':token},controller.signal);
   if(controller.signal.aborted)throw Error('Request timed out. Retry connection.');
   if(version!==epoch||closed)throw Error('Session closed');
   if(!out||out.ok!==true)throw Error(out?.error||'Request failed');
   const data=out.data;
   if(route==='login'||route==='session'){
     if(!data?.token||!data.role||data.role==='STUDENT')throw Error('Invalid account session.');
     token=data.token;validated=true;if(remember){write('token',token);writeTab('gurukulTabToken','');}else{write('token','');writeTab('gurukulTabToken',token);}write('gurukulUserId',data.userId||body.userId||'');
     if(renewal){if(!data.snapshot)throw Error('The server needs the current Gurukul backend.');return data.snapshot;}
     const {token:privateToken,...user}=data;return user;
   }
   return data;
 }catch(e){
   if(e.name==='AbortError')throw Error('Request timed out. Check saved records before retrying.');
   if(e.name==='TypeError')throw Error('Connection unavailable. Check your internet and retry.');
   throw e;
 }finally{clearTimeout(timer);active.delete(controller);}
}
function locationFix(){
 return new Promise((resolve,reject)=>{
  if(!navigator.geolocation){reject(Error('Location unavailable. Use HTTPS and a supported browser.'));return;}
  let best,id,done=false
  const finish=message=>{
   if(done)return
   done=true;clearTimeout(timer);if(id!=null)navigator.geolocation.clearWatch(id)
   if(best&&!message)resolve(best)
   else reject(Error(message||'No fresh location. Enable precise location, move near a window and retry.'))
  }
  const timer=setTimeout(()=>finish(),24000)
  id=navigator.geolocation.watchPosition(p=>{
   const {latitude:lat,longitude:lng,accuracy}=p.coords
   if(done||Date.now()-p.timestamp>15000||!Number.isFinite(accuracy)||accuracy<0)return
   if(!best||accuracy<best.accuracy)best={lat,lng,accuracy,fixAt:p.timestamp}
   if(accuracy<=6)finish()
  },e=>{if(e.code===1)finish('Allow precise location for this site and retry.')},{enableHighAccuracy:true,timeout:22000,maximumAge:0})
 });
}
function template(text){
 const url=URL.createObjectURL(new Blob([text],{type:'text/tab-separated-values;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='gurukul-student-registration.tsv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 return 'Registration template downloaded.';
}
// Keep private report content in a temporary, script-free frame. Never place it in a public URL.
async function printDocument(html,kind){
 if(!hasSession())throw Error('Session expired. Log in again.');
 const doc=new DOMParser().parseFromString(html,'text/html');
 doc.querySelectorAll('script,iframe,object,embed,base,link,form,meta[http-equiv]').forEach(e=>e.remove());
 for(const e of doc.querySelectorAll('*'))for(const a of [...e.attributes])if(/^on/i.test(a.name))e.removeAttribute(a.name);
 for(const e of doc.querySelectorAll('img[src]')){
  const url=new URL(e.getAttribute('src'),document.baseURI);
  if(url.protocol!=='https:'&&url.protocol!=='data:'&&url.origin!==location.origin)e.removeAttribute('src');
  else e.src=url.href;
 }
 const policy=doc.createElement('meta');policy.httpEquiv='Content-Security-Policy';policy.content="default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:";doc.head.prepend(policy);
 doc.title=getBrand().shortName+' '+(kind==='card'?'Student ID Card':kind.startsWith('marksheet')?'Marksheet':kind==='exam-report'?'Examination Report':'Attendance Report');
 const frame=document.createElement('iframe');frame.title=doc.title;frame.setAttribute('sandbox','allow-same-origin allow-modals');frame.style.cssText='position:fixed;left:-10000px;top:0;width:900px;height:1100px;border:0;';
 try{
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Print preview took too long. Please retry.')),15000);
   frame.onload=()=>{clearTimeout(timer);resolve();};frame.onerror=()=>{clearTimeout(timer);reject(Error('Could not prepare print preview.'));};
   frame.srcdoc='<!doctype html>'+doc.documentElement.outerHTML;document.body.append(frame);
  });
  if(!hasSession())throw Error('Session expired.');
  const w=frame.contentWindow;
  if(!w?.document?.body?.children.length)throw Error('Print preview is unavailable in this browser.');
  if(w.document.fonts?.ready)await w.document.fonts.ready;
  if([...w.document.images].some(i=>i.hasAttribute('src')&&!i.naturalWidth))throw Error('A report image could not load. Please retry.');
  w.addEventListener('afterprint',()=>frame.remove(),{once:true});
  w.focus();w.print();setTimeout(()=>frame.remove(),120000);
  return 'Print preview opened. Choose Print or Save as PDF.';
 }catch(e){frame.remove();throw e;}
}
export async function platformCall(method,args=[],timeout=50000){
 switch(method){
  case 'request':return request(args[0],args[1],timeout);
  case 'location':return locationFix();
  case 'saveTemplate':return template(args[0]);
  case 'print':return printDocument(args[0],args[1]);
  default:throw Error('This action is unavailable in the web browser.');
 }
}
