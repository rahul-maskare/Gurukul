import { platformCall, hasSession, isSessionValidated, logout } from './web.js?v=3.2';
let pending=0, overlay=null, blocked=[];
export const isBusy=()=>pending>0;
export function busy(){
 if(++pending!==1)return;
 const toast=document.getElementById('msg');if(toast){toast.textContent='';if(typeof toast.hidePopover==='function'&&toast.matches(':popover-open'))toast.hidePopover();}
 overlay=document.createElement('div');overlay.setAttribute('role','status');overlay.setAttribute('aria-live','polite');
 overlay.tabIndex=-1;overlay.id='requestLoading';
 overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#102b39bb;display:grid;place-items:center;color:white;font:600 18px system-ui;';
 const panel=document.createElement('div');panel.className='loading-panel';panel.style.cssText='padding:22px 24px;text-align:center';panel.textContent='Loading…';overlay.append(panel);
 const host=[...document.querySelectorAll('dialog[open]')].pop()||document.body;
 blocked=[...host.children].map(e=>[e,e.inert]);blocked.forEach(([e])=>e.inert=true);host.append(overlay);overlay.focus();
}
export function idle(){if(pending===0||--pending!==0)return;overlay?.remove();blocked.forEach(([e,v])=>e.inert=v);blocked=[];}
export async function withBusy(fn){busy();try{return await fn();}finally{idle();}}
for(const event of ['click','submit','keydown','pointerdown','change'])document.addEventListener(event,e=>{if(pending&&e.isTrusted){e.preventDefault();e.stopImmediatePropagation();}},true);
document.addEventListener('cancel',e=>{if(pending)e.preventDefault();},true);
async function request(action,body={},silent=false){
 const call=()=>platformCall('request',[action,JSON.stringify(body)],action==='session'?30000:55000);
 return silent?call():withBusy(call);
}
let snapshot=null, stamp=0, generation=0, refreshPromise=null, writeDepth=0;
const ttl=60000;
const reads=new Set(['people','studentList','admissionClasses','roster','status','studentDetail','studentCard','staffPhoto','report','admissionGet','attendanceGet']);
const reusableReads=new Set(['people','studentList','admissionClasses','roster','status']);
const inFlight=new Map();
const dateKey=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
let cacheDate='',lastSuccess=0,retryAfter=0,failures=0,state='empty';
export function syncState(){return {state,updatedAt:lastSuccess};}
function publishSync(value){state=value;dispatchEvent(new CustomEvent('syncstate',{detail:syncState()}));}
export function seedSnapshot(value){
 if(!value)return;
 snapshot=value;stamp=lastSuccess=Date.now();cacheDate=dateKey();failures=0;retryAfter=0;publishSync('ready');
}
export function currentSnapshot(){return snapshot;}
export function clearSnapshot(){generation++;snapshot=null;stamp=0;}
function expire(e){if(e.message.startsWith('Session expired')){clearSnapshot();logout();}throw e;}
export async function refreshSnapshot(){
 if(!isSessionValidated()||writeDepth)return;
 if(refreshPromise)return refreshPromise;
 const version=generation;
 publishSync('refreshing');
 refreshPromise=request('bootstrap',{},true).then(value=>{
   if(version===generation&&!writeDepth){seedSnapshot(value);dispatchEvent(new CustomEvent('snapshotrefresh',{detail:value}));}
   return value;
 }).catch(e=>{
   if(e.message.startsWith('Session expired'))expire(e);
   if(version===generation&&!writeDepth){
     failures++;retryAfter=Date.now()+Math.min(300000,15000*2**Math.min(failures,5));publishSync('stale');
     dispatchEvent(new CustomEvent('snapshoterror',{detail:e.message}));
   }
   throw e;
 }).finally(()=>refreshPromise=null);
 return refreshPromise;
}
function cached(action,body){
 if(!snapshot||Date.now()-stamp>=ttl||cacheDate!==dateKey())return undefined;
 const value=action==='people'?snapshot.directory:action==='studentList'?snapshot.studentList:action==='admissionClasses'?snapshot.admissionClasses:action==='roster'&&Object.hasOwn(snapshot.rosters||{},body.cls)?snapshot.rosters[body.cls]:action==='status'?snapshot.attendance:undefined;
 return value==null?undefined:structuredClone(value);
}
export async function api(action,body={},options={}){
 const reuse=!options.fresh&&reusableReads.has(action);
 if(reuse){
  let value=cached(action,body);
  if(value!==undefined)return value;
  // A post-write bootstrap already carries these values. Join it rather than
  // making a second serialized backend call for the same directory/roster.
  if(refreshPromise){
   try{await withBusy(()=>refreshPromise);}catch(e){if(!hasSession())throw e;}
   value=cached(action,body);
   if(value!==undefined)return value;
  }
 }
 // Sensitive profiles, official print and explicit fresh reads always go to the server.
 const examRead=action==='exam'&&['meta','currentRoster','roster','results','reportResults','annualRules','annual','timetableList','substituteOptions','timetablePublishList','timetablePrint','grantList','syllabusGet','paperGet','attendanceList','categories','assessmentList','seatingList','printRoster','markPrint','markPrintBatch','annualPrint','templatePrint','admitPrint','dashboard','settingsGet','history'].includes(body.op);
 const promotionRead=action==='promote'&&['meta','preview','resume'].includes(body.mode);
 const mutation=!promotionRead&&(action!=='exam'||body.op==='grantSave')&&!examRead&&!reads.has(action)&&!['login','session','bootstrap'].includes(action)&&!(action==='perms'&&body.load);
 if(mutation){writeDepth++;clearSnapshot();publishSync('updating');}
 const key=reuse?generation+':'+action+':'+JSON.stringify(body):null;
 if(key&&inFlight.has(key))return structuredClone(await inFlight.get(key));
 try{
  const work=request(action,body,options.silent===true&&action==='session');
  if(key)inFlight.set(key,work);
  const result=await work;
  if(result?.snapshot)seedSnapshot(result.snapshot);
  return key?structuredClone(result):result;
 }catch(e){return expire(e);}
 finally{
   if(key)inFlight.delete(key);
   if(mutation){writeDepth--;if(refreshPromise)refreshPromise.finally(()=>refreshSnapshot().catch(()=>{})).catch(()=>{});else refreshSnapshot().catch(()=>{});}
 }
}
function scheduledRefresh(){
 if(isSessionValidated()&&!document.hidden&&!pending&&!writeDepth&&Date.now()>=retryAfter&&(!snapshot||Date.now()-stamp>=ttl||cacheDate!==dateKey()))refreshSnapshot().catch(()=>{});
}
setInterval(scheduledRefresh,15000);
document.addEventListener('visibilitychange',scheduledRefresh);
