import {secureRequest} from './secure-transport.js?v=2026.12.22';
import {API_URL} from './config.js?v=2026.12.22';
import {logoFor} from './branding.js?v=2026.12.22';
const landing=document.getElementById('landing'),board=document.getElementById('bulletins');
import {node,button,sheet,input,preview,application} from './admission-form.js?v=2026.12.22';
async function request(op,data={}){
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),45000);
 try{
  const out=await secureRequest(API_URL,{action:'schoolPublic',op,...data},c.signal);
  if(!out.ok)throw Error(out.error||'Request unavailable');return out.data;
 }catch(e){if(c.signal.aborted)throw Error('Connection timed out. Retry with this form.');throw e;}finally{clearTimeout(timer);}
}
function result(d,n,o){
 const f=node('form'),cls=input(f,'Class','select',true,[...new Set(o.choices.map(x=>x.className))]),exam=input(f,'Published marksheet','select',true);
 cls.onchange=()=>{const list=o.choices.filter(x=>x.className===cls.value);exam.replaceChildren(...list.map(x=>new Option(x.label,x.key)));};
 if(cls.options.length===2){cls.selectedIndex=1;cls.onchange();}
 const sid=input(f,'Samagra ID','text',true),dob=input(f,'Date of birth','date',true);
 sid.pattern='[0-9]{9}';sid.inputMode='numeric';sid.maxLength=9;
 const view=node('div');f.oninput=()=>view.replaceChildren();f.onsubmit=e=>{e.preventDefault();go.click();};
 const go=button('View marksheet',async()=>{
  if(!f.reportValidity())return;
  view.replaceChildren();const key=exam.value,identity=sid.value,birth=dob.value;
  const r=await request('result',{id:n.id,key,samagra:identity,dob:birth});
  const print=await import('./academic-exam-print.js?v=2026.12.22');
  const html=r.templateRows?await print.templateHTML(r):print.marksheetHTML(r);
  if(key===exam.value&&identity===sid.value&&birth===dob.value)preview(view,html);
 });f.append(go);d.append(f,view);
}
async function show(n){
 const d=sheet(n.title);d.append(node('p',n.message));
 if(n.kind==='notices')return;
 const finish=globalThis.gActivity?.(),msg=node('p','');d.append(msg);
 try{const o=await request('options',{id:n.id});msg.remove();if(!o.choices.length){d.append(node('p','No available choices.'));return;}
  if(n.kind==='public_results')result(d,n,o);else application(d,n,o,request);
 }catch(e){msg.textContent=e.message;}finally{finish?.()}
}
let refreshing=false;const seen=new Set();
async function refresh(){
 if(document.getElementById('login')||window.top!==window||document.documentElement.hasAttribute('data-registered-pc')||refreshing||landing.hidden||document.hidden)return;refreshing=true;
 try{
  const notices=await request('feed');if(landing.hidden)return;board.replaceChildren();
  for(const n of notices){
   const b=button(n.title,()=>show(n));b.className='ghost';board.append(b);
   if(n.placement!=='popup')board.append(node('p',n.message));
  }
  const pop=notices.filter(n=>n.placement!=='banner'&&!seen.has(n.id));
  if(window.top===window&&pop.length&&!document.querySelector('dialog[open]')&&!landing.contains(document.activeElement)){
   const d=sheet('School notices');for(const n of pop)d.append(node('p',n.message),button(n.title,()=>{d.close();show(n);}));
   for(const n of pop)seen.add(n.id);
  }
 }catch{board.replaceChildren(button('Retry school notices',refresh));}finally{refreshing=false;}
}
new MutationObserver(()=>{if(!landing.hidden)refresh();}).observe(landing,{attributes:true,attributeFilter:['hidden']});
setTimeout(refresh,400);setInterval(refresh,60000);
