import { API_URL } from './config.js';
export async function api(action, body = {}) {
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),30000);
 try {
 const res=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...body,action,token:localStorage.token}),signal:controller.signal});
 if(!res.ok)throw Error('Server HTTP '+res.status);
 let out;try{out=await res.json();}catch{throw Error('Invalid server response. Verify API deployment.');}
 if(!out||out.ok!==true)throw Error(out?.error||'Request failed');return out.data;
 }catch(e){if(e.name==='AbortError')throw Error('Request timed out. Reload saved records before retrying.');throw e;}finally{clearTimeout(timer);}
}
