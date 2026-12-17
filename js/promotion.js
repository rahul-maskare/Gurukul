import {api} from './api.js?v=3.2';
const $=id=>document.getElementById(id),dialog=$('m-promote'),preview=$('promotionPreview'),commit=$('promotionCommit'),list=$('promotionRoster');
let meta=null,plan=null,receipt=null,loading=false,seq=0;
function say(msg,error=false){$('promotionMessage').textContent=msg;$('promotionMessage').classList.toggle('error',error);}
const option=(id,label)=>new Option(label,id);
const ids=()=>[...list.querySelectorAll('input:checked:not(:disabled)')].map(c=>c.value);
function selection(){
 const n=ids().length;$('promotionCount').textContent=n+' selected'+(n>100?' (maximum 100)':'');
 $('promotionSave').disabled=!(receipt||n>0&&n<=100&&$('promotionReason').value.trim()&&(!plan?.targetCount||$('promotionOccupied').checked));
}
function resetPreview(){plan=null;receipt=null; $('promotionReviewAgain').hidden=true;commit.querySelectorAll('input,textarea,button').forEach(e=>e.disabled=false);commit.hidden=true;list.replaceChildren();$('promotionReason').value='';$('promotionOccupied').checked=false;$('promotionSave').textContent='Confirm promotion';$('promotionSave').disabled=true;preview.hidden=false;preview.querySelectorAll('select,button').forEach(e=>e.disabled=false);}
function fillTargets(){const keep=$('promotionTo').value,source=$('promotionFrom').value;$('promotionTo').replaceChildren(option('','Choose destination class'),...(meta?.targets||[]).filter(c=>c.id!==source).map(c=>option(c.id,c.name)));$('promotionTo').value=[...$('promotionTo').options].some(o=>o.value===keep)?keep:'';}
async function loadMeta(){
 if(loading)return;loading=true;
 try{meta=await api('promote',{mode:'meta'},{fresh:true});$('promotionSession').textContent='Academic session: '+meta.session;
  if(receipt){say('Unfinished request. Retry the same receipt to check saved records.');return;}
  resetPreview();$('promotionFrom').replaceChildren(option('','Choose current class'),...meta.sources.map(c=>option(c.id,c.name)));
  if(meta.sources.length===1)$('promotionFrom').value=meta.sources[0].id;
  fillTargets();$('promotionResume').hidden=!meta.pending?.length;
  $('promotionPending').replaceChildren(option('','Choose pending operation'),...(meta.pending||[]).map(p=>option(p.id,p.label)));
  if(!meta.sources.length)say('No eligible source classes. Ask the administrator to assign a class.');
 }catch(e){say(e.message,true);preview.hidden=true;commit.hidden=true;}finally{loading=false;}
}
document.addEventListener('click',e=>{if(e.target.closest?.('[data-open="m-promote"]'))queueMicrotask(()=>{if(dialog.open)loadMeta();});});
$('promotionFrom').onchange=()=>{resetPreview();fillTargets();say('');};
$('promotionTo').onchange=()=>{resetPreview();say('');};
preview.onsubmit=async e=>{
 e.preventDefault();const request=++seq,fromClassId=$('promotionFrom').value,toClassId=$('promotionTo').value;
 try{
  const result=await api('promote',{mode:'preview',fromClassId,toClassId},{fresh:true});
  if(request!==seq||!dialog.open)return;
  plan={...result,fromClassId,toClassId};receipt=null;list.replaceChildren();
  for(const s of result.students){
   const label=document.createElement('label');label.className='promotion-row';
   const cb=document.createElement('input');cb.type='checkbox';cb.value=s.id;cb.disabled=!s.eligible;
   const info=document.createElement('span'),name=document.createElement('b'),sub=document.createElement('small');
   name.textContent=s.name;sub.textContent=s.id+(s.eligible?'':' · '+(s.status==='PENDING'?'Promotion pending':'Already promoted this session'));info.append(name,sub);label.append(cb,info);list.append(label);
  }
  $('promotionSummary').textContent=result.from+' → '+result.to+' · '+result.students.filter(s=>s.eligible).length+' eligible · '+result.targetCount+' already in destination';
  $('promotionOccupiedLabel').hidden=!result.targetCount;$('promotionOccupied').checked=false;
  $('promotionReason').value='';commit.hidden=false;selection();say(result.students.length?'Choose students and enter the reason.':'No active students in this class.');
 }catch(err){say(err.message,true);}
};
$('promotionAll').onclick=()=>{let n=0;for(const c of list.querySelectorAll('input:not(:disabled)'))c.checked=n++<100;selection();};
$('promotionNone').onclick=()=>{for(const c of list.querySelectorAll('input:not(:disabled)'))c.checked=false;selection();};
list.addEventListener('change',selection);$('promotionReason').oninput=selection;$('promotionOccupied').onchange=selection;
function freeze(){
 preview.hidden=true;$('promotionResume').hidden=true;
 for(const el of commit.querySelectorAll('input,textarea,button'))if(!['promotionSave','promotionReviewAgain'].includes(el.id))el.disabled=true;
 $('promotionReviewAgain').hidden=false;$('promotionSave').disabled=false;$('promotionSave').textContent='Retry same promotion';
}
async function submitReceipt(){
 if(loading||!receipt)return;loading=true;freeze();$('promotionSave').disabled=true;
 try{
  const result=await api('promote',{mode:'commit',...receipt},{fresh:true});
  receipt=null;resetPreview();commit.querySelectorAll('input,textarea,button').forEach(e=>e.disabled=false);$('promotionSave').disabled=true;
  loading=false;await loadMeta();say(result.message+'. Directory will refresh automatically.');
 }catch(err){say(err.message+' Check the receipt before changing anything. Retry uses the same selection.',true);$('promotionSave').disabled=false;}
 finally{loading=false;}
}
commit.onsubmit=async e=>{
 e.preventDefault();
 if(receipt){await submitReceipt();return;}
 const studentIds=ids(),reason=$('promotionReason').value.trim();
 if(!plan||!studentIds.length||studentIds.length>100||!reason||plan.targetCount&&!$('promotionOccupied').checked)return;
 if(!window.confirm('Promote '+studentIds.length+' selected student(s) from '+plan.from+' to '+plan.to+'? This changes current class membership.'))return;
 receipt={session:plan.session,fromClassId:plan.fromClassId,toClassId:plan.toClassId,studentIds,reason,operationId:crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''),confirm:true,confirmOccupied:$('promotionOccupied').checked};
 await submitReceipt();
};
$('promotionResumeButton').onclick=async()=>{
 const id=$('promotionPending').value;if(!id)return;
 try{const recovered=await api('promote',{mode:'resume',operationId:id},{fresh:true});if(!window.confirm('Resume '+recovered.studentIds.length+' students from the saved promotion receipt?'))return;receipt=recovered;commit.hidden=false;list.replaceChildren();$('promotionSummary').textContent='Recovering saved promotion receipt: '+id;$('promotionReason').value=recovered.reason;await submitReceipt();}catch(err){say(err.message,true);}
};

$('promotionReviewAgain').onclick=()=>{if(loading||!window.confirm('Check saved status before making a new selection? Any reserved operation can be resumed from the saved receipt.'))return;resetPreview();loadMeta();};
