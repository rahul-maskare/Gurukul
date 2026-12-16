import { API_URL } from './config.js';
let pending=0, overlay, blocked=[];
function busy(){
 if(++pending!==1)return;
 const toast=document.getElementById('msg');if(toast){toast.textContent='';if(toast.matches(':popover-open'))toast.hidePopover();}
 overlay=document.createElement('div');overlay.setAttribute('role','status');overlay.setAttribute('aria-live','polite');overlay.tabIndex=-1;
 overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#102b39bb;display:grid;place-items:center;color:white;font:600 18px system-ui;';
 const panel=document.createElement('div');panel.style.cssText='background:#123c49;padding:28px;border-radius:18px;text-align:center;box-shadow:0 10px 40px #0005';panel.textContent='Loading…';overlay.append(panel);
 const host=[...document.querySelectorAll('dialog[open]')].pop()||document.body;
 blocked=[...host.children].map(e=>[e,e.inert]);blocked.forEach(([e])=>e.inert=true);host.append(overlay);overlay.focus();
}
function idle(){if(--pending!==0)return;overlay?.remove();blocked.forEach(([e,v])=>e.inert=v);blocked=[];}
for(const event of ['click','submit','keydown','pointerdown','change'])document.addEventListener(event,e=>{if(pending&&e.isTrusted){e.preventDefault();e.stopImmediatePropagation();}},true);
document.addEventListener('cancel',e=>{if(pending)e.preventDefault();},true);
async function request(action,body={},silent=false){
 if(!silent)busy();const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
 try{const res=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...body,action,token:localStorage.token}),signal:controller.signal});if(!res.ok)throw Error('Server HTTP '+res.status);let out;try{out=await res.json();}catch{throw Error('Invalid server response. Verify API deployment.');}if(!out||out.ok!==true)throw Error(out?.error||'Request failed');return out.data;}catch(e){if(e.name==='AbortError')throw Error('Request timed out. Reload saved records before retrying.');throw e;}finally{clearTimeout(timer);if(!silent)idle();}
}

// In-memory cache only. No student data is persisted in browser storage.
let snapshot=null, stamp=0, generation=0, refreshPromise=null;
const ttl=60000;
const reads=new Set(['people','studentList','admissionClasses','roster','status','studentDetail','studentCard','report','admissionGet']);
const details=new Map();
export function seedSnapshot(value){snapshot=value;stamp=Date.now();details.clear();}
export function currentSnapshot(){return snapshot;}
export async function refreshSnapshot(){
 if(refreshPromise)return refreshPromise;
 const version=generation;
 refreshPromise=request('bootstrap',{},true).then(value=>{if(version===generation){seedSnapshot(value);dispatchEvent(new CustomEvent('snapshotrefresh',{detail:value}));}return value;}).catch(e=>{if(e.message.startsWith('Session expired')){localStorage.removeItem('token');location.reload();}throw e;}).finally(()=>refreshPromise=null);
 return refreshPromise;
}
export async function api(action,body={}){
 const fresh=snapshot&&Date.now()-stamp<ttl;
 if(fresh){const value=action==='people'?snapshot.directory:action==='studentList'?snapshot.studentList:action==='admissionClasses'?snapshot.admissionClasses:action==='roster'&&Object.hasOwn(snapshot.rosters,body.cls)?snapshot.rosters[body.cls]:action==='status'?snapshot.attendance:undefined;if(value!=null)return structuredClone(value);}
 const key=JSON.stringify([action,body]);
 if(action==='studentCard'){const cached=details.get(JSON.stringify(['studentDetail',body]));if(cached&&Date.now()-cached.at<ttl&&cached.value.cardAllowed){const {name,phone,father,dob,bloodGroup,address}=cached.value.data;return {data:{name,phone,father,dob,bloodGroup,address},photo:cached.value.photo};}}
 if(['studentDetail','studentCard'].includes(action)&&details.has(key)){const item=details.get(key);if(Date.now()-item.at<ttl)return structuredClone(item.value);}
 const mutation=!reads.has(action)&&!['login','session'].includes(action)&&!(action==='perms'&&body.load);
 if(mutation){generation++;snapshot=null;details.clear();}
 const version=generation;
 const result=await request(action,body);
 if(result?.snapshot)seedSnapshot(result.snapshot);
 if(['studentDetail','studentCard'].includes(action)&&version===generation)details.set(key,{at:Date.now(),value:result});
 if(mutation){if(refreshPromise)await refreshPromise.catch(()=>{});refreshSnapshot().catch(()=>{});}
 return result;
}
setInterval(()=>{if(localStorage.token&&!document.hidden&&!pending)refreshSnapshot().catch(()=>{});},ttl);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&localStorage.token&&!pending&&Date.now()-stamp>=ttl)refreshSnapshot().catch(()=>{});});
