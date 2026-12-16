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
export async function api(action,body={}){
 busy();const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
 try{const res=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...body,action,token:localStorage.token}),signal:controller.signal});if(!res.ok)throw Error('Server HTTP '+res.status);let out;try{out=await res.json();}catch{throw Error('Invalid server response. Verify API deployment.');}if(!out||out.ok!==true)throw Error(out?.error||'Request failed');return out.data;}catch(e){if(e.name==='AbortError')throw Error('Request timed out. Reload saved records before retrying.');throw e;}finally{clearTimeout(timer);idle();}
}
