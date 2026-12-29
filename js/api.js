import { platformCall, hasSession, isSessionValidated, logout } from './web.js?v=2026.12.22';
let pending=0, overlay=null, slowTimer=null, observer=null;
export const isBusy=()=>pending>0;
// Keep scrolling and native touch gestures available. Only activation/editing
// is gated while foreground work is pending; no persistent inert or focus trap.
function placeLoader(){
 if(!overlay)return;
 const host=[...document.querySelectorAll('dialog[open]')].pop()||document.body;
 if(overlay.showPopover){
  if(!overlay.isConnected)document.body.append(overlay)
  if(!overlay.matches(':popover-open'))try{overlay.popover='manual';overlay.showPopover()}catch{overlay.removeAttribute('popover')}
 }else if(overlay.parentNode!==host && overlay.parent!==host)host.append(overlay);
}
let stop13;
export function busy(){
 if(++pending!==1)return;
 if(globalThis.gActivity){stop13=globalThis.gActivity();return}
 try{
  const toast=document.getElementById('msg');if(toast){toast.textContent='';if(typeof toast.hidePopover==='function'&&toast.matches(':popover-open'))toast.hidePopover();}
  overlay=document.createElement('div');overlay.id='requestLoading';overlay.setAttribute('role','status');overlay.setAttribute('aria-live','polite');
  overlay.style.cssText='pointer-events:none;touch-action:auto';
  const panel=document.createElement('div');panel.className='loading-panel';
  const label=t=>overlay?.setAttribute('aria-label',t);
  label('Loading…');overlay.append(panel);const current=overlay;setTimeout(()=>{if(overlay===current)placeLoader()},420);
  // Reparent if a workflow closes or opens a dialog while awaiting its result.
  if(typeof MutationObserver==='function'){observer=new MutationObserver(()=>{if(overlay?.isConnected)placeLoader()});observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});}
  slowTimer=setTimeout(()=>{if(pending)label('Still working… Please wait');},8000);
 }catch(_){/* An optional indicator cannot trap the operation or skip cleanup. */}
}
export function idle(){
 if(pending===0||--pending!==0)return;
 stop13?.();stop13=null;clearTimeout(slowTimer);slowTimer=null;observer?.disconnect();observer=null;
 try{overlay?.remove();}catch{}finally{overlay=null;if(refreshRequested)Promise.resolve().then(refreshAfterWrite);}
}
export async function withBusy(fn){busy();try{return await fn();}finally{idle();}}
function blockActivation(e){
 if(!pending||!e.isTrusted)return;
 // Wheel, touchmove, pointerdown and scrolling keys on non-input surfaces
 // must not be cancelled. Block duplicate actions and edits, including keyboard.
 if(e.type==='keydown'&&!e.target?.closest?.('input,textarea,select,button,[contenteditable=true]')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End',' '].includes(e.key))return;
 e.preventDefault();e.stopImmediatePropagation();
}
for(const event of ['click','submit','keydown','beforeinput','change'])document.addEventListener(event,blockActivation,true);
document.addEventListener('cancel',e=>{if(pending)e.preventDefault();},true);
// Bounded, in-memory timing aggregates. No payloads, IDs, tokens, or raw error messages.
const health=new Map();
export function requestHealth(){return [...health.entries()].map(([action,x])=>({action,count:x.count,failures:x.failures,averageMs:Math.round(x.total/x.count),maxMs:x.max}));}
async function measured(action,fn){
 const key=/^[a-zA-Z]{1,32}$/.test(action)?action:'other',start=Date.now();let failed=false;
 try{return await fn();}catch(e){failed=true;throw e;}finally{const duration=Math.max(0,Date.now()-start);if(!health.has(key)&&health.size>=60)health.delete(health.keys().next().value);const x=health.get(key)||{count:0,failures:0,total:0,max:0};x.count++;x.failures+=Number(failed);x.total+=duration;x.max=Math.max(x.max,duration);health.set(key,x);}
}
async function request(action,body={},silent=false){
 let selected;try{selected=globalThis.sessionStorage?.getItem('supportView323')}catch{}
 if(selected&&action!=='login')body={...body,supportView323:selected}
 const call=()=>platformCall('request',[action,JSON.stringify(body)],action==='session'?45000:65000);
 return silent?measured(action,call):withBusy(()=>measured(action,call));
}
// All data is in memory, scoped to the current validated session. Never persist snapshots.
let snapshot=null, stamp=0, generation=0, refreshPromise=null, writeDepth=0, foreground=0, refreshRequested=false,examGeneration=0,institutionGeneration=0;
const ttl=60000;
// Only cache admission choices and school branding. Never cache documents or submissions.
let options11,refreshTimer11,context11=0
globalThis.addEventListener?.('institutionaccess',()=>{context11++;options11=undefined})
function eligible11(){
 return canSync()&&online()&&!writeDepth&&!document.hidden&&Date.now()>=retryAfter
}
let readCount=0,readTimer;
async function lightRead(fn){
 const stop=globalThis.gActivity?.();if(stop){try{return await fn()}finally{stop()}}
 if(++readCount===1){
  readTimer=setTimeout(()=>{
   if(!readCount||document.getElementById('quickRead26'))return;
   const n=document.createElement('div');n.id='quickRead26';n.className='no-print';n.setAttribute('role','status');n.setAttribute('aria-label','Loading…');
   n.style.cssText='z-index:2147483645;pointer-events:none';
   document.body.append(n)
   if(n.showPopover){try{n.popover='manual';n.showPopover()}catch{n.removeAttribute('popover')}}
   else ([...document.querySelectorAll('dialog[open]')].pop()||document.body).append(n)
  },700)
 }
 try{return await fn()}finally{if(!--readCount){clearTimeout(readTimer);document.getElementById('quickRead26')?.remove()}}
}
const reads=new Set(['people','studentList','admissionClasses','roster','status','studentDetail','studentCard','staffPhoto','report','admissionGet','attendanceGet']);
const reusableReads=new Set(['people','studentList','admissionClasses','roster','status']);
const examReads=new Set(['meta','currentRoster','roster','results','reportResults','annualRules','annual','timetableList','substituteOptions','timetablePublishList','timetablePrint','grantList','syllabusGet','paperGet','attendanceList','categories','assessmentList','seatingList','printRoster','markPrint','markPrintBatch','annualPrint','templatePrint','admitPrint','dashboard','settingsGet','history']);
const examShare=new Set(['meta','currentRoster','roster','results','annualRules','annual','timetableList','substituteOptions','timetablePublishList','syllabusGet','attendanceList','categories','assessmentList','seatingList','dashboard','settingsGet','history']);
const inFlight=new Map();
// Keep space for interactive writes. Never replay a submission.
let activeReads20=0
const waiting20=[]
async function boundedRead20(fn,current){
 if(activeReads20>=3){
  await new Promise((resolve,reject)=>{
   const start=()=>{clearTimeout(timer);resolve()}
   const timer=setTimeout(()=>{
    const i=waiting20.indexOf(start)
    if(i>=0)waiting20.splice(i,1)
    reject(Error('Too many open views. Retry this screen.'))
   },12000)
   waiting20.push(start)
  })
 }else activeReads20++
 try{
  if(!current())throw Error('Data changed. Reopen this view.')
  return await fn()
 }finally{
  const next=waiting20.shift()
  if(next)next();else activeReads20--
 }
}
const dateFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});
const dateKey=()=>dateFormatter.format(new Date());
let cacheDate='',lastSuccess=0,retryAfter=0,failures=0,state='empty',lastError='';
const canSync=()=>isSessionValidated();
const online=()=>globalThis.navigator?.onLine!==false;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const message=e=>String(e?.message||e||'Request failed');
const temporary=e=>/Server busy|Connection unavailable|Network request failed|Server HTTP (408|429|500|502|503|504)\b|Empty server response/i.test(message(e));
export function syncState(){return {state,updatedAt:lastSuccess,error:lastError,retryAt:retryAfter};}
function publishSync(value,error=''){state=value;lastError=error;dispatchEvent(new CustomEvent('syncstate',{detail:syncState()}));}
function validateSnapshot(value){
 if(!value||typeof value!=='object'||!Array.isArray(value.directory?.users)||!Array.isArray(value.directory?.classes)||!Array.isArray(value.studentList)||!Array.isArray(value.admissionClasses)||!value.rosters||typeof value.rosters!=='object'||Array.isArray(value.rosters)||!value.permissions||typeof value.permissions!=='object'||Array.isArray(value.permissions)||typeof value.role!=='string')throw Error('Invalid synchronization response. Check Apps Script deployment.');
 return value;
}
export function seedSnapshot(value){
 if(!value)return;
 validateSnapshot(value);
 clearTimeout(refreshTimer11);refreshTimer11=setTimeout(scheduledRefresh,ttl-4900);
 snapshot=value;stamp=lastSuccess=Date.now();cacheDate=dateKey();failures=0;retryAfter=0;publishSync('ready');
}
export function currentSnapshot(){return snapshot;}
export function clearSnapshot(){clearTimeout(refreshTimer11);options11=undefined;generation++;snapshot=null;stamp=0;}
function expire(e){if(message(e).startsWith('Session expired')){clearSnapshot();logout();}throw e;}
function failedSync(e){
 failures++;retryAfter=Date.now()+Math.min(120000,5000*2**Math.min(failures-1,5))+Math.floor(Math.random()*1500);
 publishSync('stale',message(e));
 const failedAt=retryAfter
 setTimeout(()=>{if(retryAfter===failedAt&&state==='stale')scheduledRefresh()},Math.max(0,failedAt-Date.now())+120)
 dispatchEvent(new CustomEvent('snapshoterror',{detail:message(e)}));
}
export async function refreshSnapshot({force=false}={}){
 if(!canSync()||writeDepth)return;
 if(refreshPromise)return refreshPromise;
 if(!online()){const e=Error('No internet connection. Sync will resume when online.');failedSync(e);throw e;}
 if(!force&&(foreground||pending))return;
 refreshRequested=false;
 const version=generation,base=snapshot;
 const known=base&&cacheDate===dateKey()&&/^[0-9a-f]{64}$/.test(base.syncRevision||'')?base.syncRevision:'';
 publishSync('refreshing');
 refreshPromise=request('bootstrap',{syncVersion:1,knownRevision:known,withBadge323:true},true).then(value=>{
   if(version!==generation||writeDepth||!canSync())return;
   if(value?.notModified===true){
     if(!known||!base||value.syncRevision!==known)throw Error('Invalid synchronization response. Refresh to reload data.');
     seedSnapshot(base);
     return base;
   }
   validateSnapshot(value);seedSnapshot(value);dispatchEvent(new CustomEvent('snapshotrefresh',{detail:value}));
   return value;
 }).catch(e=>{
   if(message(e).startsWith('Session expired'))expire(e);
   if(version===generation&&!writeDepth&&canSync())failedSync(e);
   throw e;
 }).finally(()=>{
   refreshPromise=null;
   if(refreshRequested)refreshAfterWrite();
 });
 return refreshPromise;
}
function cached(action,body){
 if(!snapshot||Date.now()-stamp>=ttl||cacheDate!==dateKey())return undefined;
 const value=action==='people'?snapshot.directory:action==='studentList'?snapshot.studentList:action==='admissionClasses'?snapshot.admissionClasses:action==='roster'&&Object.hasOwn(snapshot.rosters||{},body.cls)?snapshot.rosters[body.cls]:action==='status'?snapshot.attendance:undefined;
 return value==null?undefined:structuredClone(value);
}
// Join a background sync briefly. A slow or failed sync must not hold the screen hostage.
async function joinSnapshot(){
 if(!refreshPromise)return;
 let timer;try{await Promise.race([refreshPromise,new Promise(resolve=>timer=setTimeout(resolve,110))]);}
 catch(e){if(!hasSession())throw e;}
 finally{clearTimeout(timer);}
}
function refreshAfterWrite(){
 if(writeDepth||!canSync())return;
 if(refreshPromise||pending||foreground){refreshRequested=true;return;}
 if(!online()){refreshRequested=false;failedSync(Error('No internet connection. Sync will resume when online.'));return;}
 refreshSnapshot().catch(()=>{});
}
export async function api(action,body={},options={}){
 const scope11=context11
 const choices=action==='institution'&&body.op==='staffOptions'&&Object.keys(body).length===1
 if(choices&&!options.fresh&&options11&&eligible11()&&options11.day===dateKey()&&options11.until>Date.now())return structuredClone(options11.value)
 const reuse=!options.fresh&&reusableReads.has(action);
 if(reuse){
  let value=cached(action,body);
  if(value!==undefined)return value;
  if(!online())throw Error('No internet connection. Reconnect and retry.');
  if(refreshPromise){await joinSnapshot();value=cached(action,body);if(value!==undefined)return value;}
 }
 if(!online())throw Error('No internet connection. Reconnect and retry.');
 const examRead=action==='exam'&&examReads.has(body.op);
 const promotionRead=action==='promote'&&['meta','preview','resume','status'].includes(body.mode);
 const comm=action==='institution'&&body.op==='communication'
 const communicationRead=comm&&!body.save&&!body.commit&&!body.direct&&['menu','messages','settings','stats','templates','chats','contacts','replies','reports','notices','pdf','drafts'].includes(body.mode)
 const institutionRead=communicationRead||action==='institution'&&body.op==='collective26'&&['options','view'].includes(body.mode)||action==='institution'&&['liveStatus','liveHosts','wingSetup322','sheetLookup','followPlan','staffOptions','pendingCount','policyInfo','policyPlan','ledger','caseList','scheduleList','exportPreview','findRecords','arrivalList','reviewItems','desk','applicationDetail','mySlips','mySlip','access','brandingGet','releaseList','releasePlan','developerOverview','developerPreview','grantBatchPlan','operationsOverview','mailInfo','mailContacts','mailHistory','grantUsers','grantGet','payrollConfig','salaryTargets','payrollTargets','salary','payrollDetail','payrollOverview','attendanceAnalytics','tvSummary','analyticsOptions','academicAnalytics','analyticsAlerts','taskOptions','tasks','performance'].includes(body.op);
 const read=institutionRead||promotionRead||reusableReads.has(action)||examShare.has(body.op)&&action==='exam'||action==='studentDetail'||action==='staffPhoto'||(action==='perms'&&body.load===true);
 // Only changes to the directory, attendance or grants require a full snapshot.
 const directAttendance=['checkin','checkout','leave'].includes(action);
 const mutation=!directAttendance&&(action==='institution'?['pc26','matrix26','publishChoice','verifyPhysical','policyApply','arrivalSave','arrivalStop','grantSave','copy323','grantBatchApply','releaseSave','releaseBulk','releaseApply','brandingSave','protectionSave','approveApplication'].includes(body.op):!promotionRead&&(action!=='exam'||body.op==='grantSave')&&!examRead&&!reads.has(action)&&!['login','session','bootstrap'].includes(action)&&!(action==='perms'&&body.load));
 if(mutation){writeDepth++;clearSnapshot();publishSync('updating');}
 if(action==='exam'&&!examRead)examGeneration++;
 if(action==='institution'&&!institutionRead)institutionGeneration++;
 if(!read||options.fresh&&choices)options11=undefined;
 // Fresh directory/status/roster reads still bypass saved data, but identical
 // concurrent reads share one authorized request within the same generation.
 const share=action==='bootstrap'||reads.has(action)||action==='report'||institutionRead||(action==='exam'&&examShare.has(body.op));
 const examVersion=examGeneration,institutionVersion=institutionGeneration;
 const key=share?generation+':'+(action==='exam'?examVersion+':':action==='institution'?institutionVersion+':':'')+action+':'+JSON.stringify(body):null;
 if(key&&inFlight.has(key))return structuredClone(await inFlight.get(key));
 const version=generation;
 const isCurrent=()=>version===generation&&(action!=='exam'||examVersion===examGeneration)&&(action!=='institution'||institutionVersion===institutionGeneration);
 const run20=async()=>{
  foreground++;
  try{
   const start=Date.now();
   try{return await request(action,body,true);}
   catch(e){
    // At most ONE quick retry of explicitly read-only calls. Never retry timeouts,
    // cryptographic/integrity errors, login, permission errors or database writes.
    if(!read||!temporary(e)||Date.now()-start>23000||!online()||!isCurrent()||!canSync())throw e;
    await sleep(350+Math.floor(Math.random()*350));
    if(!isCurrent()||!canSync())throw e;
    return await request(action,body,true);
   }
  }finally{foreground--;}
 };
 try{
  const work=read?()=>boundedRead20(run20,()=>scope11===context11&&isCurrent()&&hasSession()):run20
  const callPromise=comm?(options.silent?work():lightRead(work)):options.silent===true&&(action==='session'||action==='report'||institutionRead||action==='institution'&&['liveClose','mailSend','guide'].includes(body.op))?work():share&&action!=='bootstrap'?lightRead(work):withBusy(work);
  const promise=callPromise.then(result=>{if(share&&!isCurrent())throw Error('Data changed while loading. Please refresh this screen.');return result;});
  if(key)inFlight.set(key,promise);
  const result=await promise;
  if(choices&&scope11===context11&&eligible11()&&isCurrent()&&result?.choices?.length)options11={value:structuredClone(result),day:dateKey(),until:Date.now()+45000};
  if(directAttendance&&result?.attendance){
    generation++;
    if(snapshot){snapshot={...snapshot,attendance:result.attendance,syncRevision:''};}
   }
   if(result?.snapshot&&version===generation)seedSnapshot(result.snapshot);
  return key?structuredClone(result):result;
 }catch(e){if(action==='institution'&&/Unknown (institutional|workflow|email) operation|Unsupported institutional operation/i.test(message(e)))throw Error('Apps Script version mismatch. Update Institutional.gs, Code.gs and Email.gs together, then deploy a new version of the same web app.');return expire(e);}
 finally{
   if(key)inFlight.delete(key);
   if(mutation){writeDepth--;refreshAfterWrite();}else if(refreshRequested&&!foreground&&!pending)refreshAfterWrite();
 }
}
function scheduledRefresh(){
 if(canSync()&&online()&&!document.hidden&&!globalThis.GurukulMotion?.isScrolling()&&!pending&&!foreground&&!writeDepth&&Date.now()>=retryAfter&&(state==='stale'||!snapshot||Date.now()-stamp>=ttl-6000||cacheDate!==dateKey()))refreshSnapshot().catch(()=>{});
}
setInterval(scheduledRefresh,20000+Math.floor(Math.random()*3000));
document.addEventListener('visibilitychange',scheduledRefresh);
globalThis.addEventListener?.('online',()=>{retryAfter=0;scheduledRefresh();});
globalThis.addEventListener?.('offline',()=>{if(canSync())publishSync('stale','No internet connection. Sync will resume when online.');});

let lastIntent11=0
function prepare11(event){
 if(!event.target?.closest?.('#admissionTile,[data-liquid-id="admissionTile"],#uxFabToggle')||!eligible11()||foreground||pending||Date.now()-lastIntent11<8000)return
 const tile=document.getElementById('admissionTile')
 if(!tile||tile.hidden||!snapshot?.permissions?.institution?.modules?.admission_call)return
 lastIntent11=Date.now()
 api('institution',{op:'staffOptions'},{silent:true}).catch(()=>{})
}
for(const type of ['pointerover','focusin','touchstart'])document.addEventListener(type,prepare11,{passive:true})
