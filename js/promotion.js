import {api} from './api.js?v=2026.12.27r5';
import {nextClass,visiblePromotion} from './organization.js?v=2026.12.22';
const $=id=>document.getElementById(id),dialog=$('m-promote'),preview=$('promotionPreview'),commit=$('promotionCommit'),list=$('promotionRoster');
let meta=null,plan=null,receipt=null,loading=false,seq=0;
function say(msg,error=false){$('promotionMessage').textContent=msg;$('promotionMessage').classList.toggle('error',error);}
const option=(id,label)=>new Option(label,id);
const ids=()=>[...list.querySelectorAll('input:checked:not(:disabled)')].map(c=>c.value);
const reason=()=>$('promotionReasonChoice').value==='custom'?$('promotionReason').value.trim():$('promotionReasonChoice').value;
function reasonUI(){const custom=$('promotionReasonChoice').value==='custom';$('promotionCustomReason').hidden=!custom;$('promotionReason').required=custom;}
function selection(){
 const n=ids().length,limit=meta?.limit||100;
 $('promotionCount').textContent=n+' selected / '+limit+(n>limit?' maximum exceeded':'');
 $('promotionSave').disabled=!(receipt||n>0&&n<=limit&&reason()&&(!plan?.targetCount||$('promotionOccupied').checked));
}
function resetPreview(){
 seq++;plan=null;receipt=null;$('promotionReviewAgain').hidden=true;commit.querySelectorAll('input,select,textarea,button').forEach(e=>e.disabled=false);commit.hidden=true;list.replaceChildren();
 $('promotionReasonChoice').value='';$('promotionReason').value='';reasonUI();$('promotionSearch').value='';$('promotionFilter').value='eligible';$('promotionOccupied').checked=false;
 $('promotionSave').textContent='Confirm promotion';$('promotionSave').disabled=true;preview.hidden=false;
}
function fillTargets(suggest=false){
 const keep=$('promotionTo').value,source=meta?.sources.find(x=>x.id===$('promotionFrom').value);
 const targets=(meta?.targets||[]).filter(c=>c.id!==source?.id),next=nextClass(source,targets);
 const label=$('promotionSuggestion');label.textContent=next?'Suggested next class: '+next.name+'. Review before confirming.':source?'No unambiguous next class. Choose the destination.':'';
 $('promotionTo').replaceChildren(option('','Choose destination class'),...targets.map(c=>option(c.id,c.name+(c.id===next?.id?' · Suggested':''))));
 $('promotionTo').value=suggest?(next?.id||''):targets.some(c=>c.id===keep)?keep:next?.id||'';
}
function renderHistory(){
 $('promotionResume').hidden=!meta.pending?.length;
 $('promotionPending').replaceChildren(option('','Choose pending operation'),...(meta.pending||[]).map(p=>option(p.id,p.label+' · '+p.pending+' pending')));
 if(meta.pending?.length===1)$('promotionPending').value=meta.pending[0].id;
 $('promotionHistoryBox').hidden=!meta.recent?.length;
 $('promotionHistory').replaceChildren(option('','Choose a receipt'),...(meta.recent||[]).map(p=>option(p.id,p.label+' · '+p.complete+'/'+p.total+' completed')));
 if(meta.recent?.length===1)$('promotionHistory').value=meta.recent[0].id;
}
async function loadMeta(){
 if(loading)return;loading=true;$('promotionRetry').hidden=true;
 try{
  const oldSource=$('promotionFrom').value;
  meta=await api('promote',{mode:'meta'},{fresh:true});if(!dialog.open)return;
  $('promotionSession').textContent='Academic session: '+meta.session;
  if(receipt){freeze();say('An unfinished request is available. Check or retry the same receipt.');return;}
  resetPreview();$('promotionFrom').replaceChildren(option('','Choose current class'),...meta.sources.map(c=>option(c.id,c.name+' · '+c.eligible+' of '+c.total+' eligible')));
  if(meta.sources.some(c=>c.id===oldSource))$('promotionFrom').value=oldSource;else if(meta.sources.length===1)$('promotionFrom').value=meta.sources[0].id;
  fillTargets(true);renderHistory();
  say(meta.sources.length?'':'No eligible source classes. Ask the administrator to assign a class.');
 }catch(e){say(e.message,true);$('promotionRetry').hidden=false;if(!receipt){preview.hidden=true;commit.hidden=true;}}finally{loading=false;}
}
$('promotionRetry').onclick=loadMeta;
document.addEventListener('click',e=>{if(e.target.closest?.('[data-open="m-promote"]'))queueMicrotask(()=>{if(dialog.open)loadMeta();});});
dialog.addEventListener('close',()=>{seq++;});
$('promotionFrom').onchange=()=>{resetPreview();fillTargets(true);say('');};
$('promotionTo').onchange=()=>{resetPreview();say('');};
function filterRows(){
 if(!plan)return;
 const visible=new Set(visiblePromotion(plan.students,$('promotionSearch').value,$('promotionFilter').value).map(s=>s.id));
 for(const row of list.children)row.hidden=!visible.has(row.dataset.studentId);
 $('promotionAll').disabled=![...list.children].some(r=>!r.hidden&&!r.querySelector('input').disabled);
}
preview.onsubmit=async e=>{
 e.preventDefault();if(loading)return;const request=++seq,fromClassId=$('promotionFrom').value,toClassId=$('promotionTo').value;
 try{
  const result=await api('promote',{mode:'preview',fromClassId,toClassId},{fresh:true});
  if(request!==seq||!dialog.open)return;
  plan={...result,fromClassId,toClassId};receipt=null;list.replaceChildren();
  for(const s of [...result.students].sort((a,b)=>String(a.name).localeCompare(String(b.name),'en-IN',{numeric:true})||a.id.localeCompare(b.id))){
   const label=document.createElement('label');label.className='promotion-row';label.dataset.studentId=s.id;
   const cb=document.createElement('input');cb.type='checkbox';cb.value=s.id;cb.disabled=!s.eligible;
   const info=document.createElement('span'),name=document.createElement('b'),sub=document.createElement('small');
   name.textContent=s.name;sub.textContent=s.id+(s.eligible?' · Eligible':' · '+(s.status==='PENDING'?'Promotion pending':'Already promoted this session'));info.append(name,sub);label.append(cb,info);list.append(label);
  }
  $('promotionSummary').textContent=result.from+' → '+result.to+' · '+result.students.filter(s=>s.eligible).length+' eligible · '+result.targetCount+' already in destination';
  $('promotionOccupiedLabel').hidden=!result.targetCount;$('promotionOccupied').checked=false;
  $('promotionReasonChoice').value='';$('promotionReason').value='';reasonUI();$('promotionSearch').value='';$('promotionFilter').value=result.students.some(s=>s.eligible)?'eligible':'';
  commit.hidden=false;filterRows();selection();say(result.students.length?'Select students, choose a reason and confirm.':'No active students in this class.');
 }catch(err){say(err.message+' Use Load students to retry.',true);}
};
$('promotionSearch').oninput=filterRows;$('promotionFilter').onchange=filterRows;
$('promotionAll').textContent='Select visible eligible students'
const whole323=document.createElement('button');whole323.type='button';whole323.textContent='Select entire eligible class'
$('promotionAll').after(whole323)
whole323.onclick=()=>{
 const eligible=[...list.querySelectorAll('input:not(:disabled)')]
 if(eligible.length>(meta?.limit||100)){say('This class exceeds the batch limit. Promote in groups.');return}
 $('promotionSearch').value='';$('promotionFilter').value='eligible'
 $('promotionFilter').dispatchEvent(new Event('change'))
 eligible.forEach(c=>c.checked=true);selection()
}
$('promotionAll').onclick=()=>{let n=ids().length,limit=meta?.limit||100;for(const r of list.children){const c=r.querySelector('input');if(!r.hidden&&!c.disabled&&!c.checked&&n<limit){c.checked=true;n++;}}selection();};
$('promotionNone').onclick=()=>{for(const c of list.querySelectorAll('input:not(:disabled)'))c.checked=false;selection();};
list.addEventListener('change',selection);$('promotionReason').oninput=selection;$('promotionReasonChoice').onchange=()=>{reasonUI();selection();};$('promotionOccupied').onchange=selection;
function freeze(){
 preview.hidden=true;$('promotionResume').hidden=true;
 for(const el of commit.querySelectorAll('input,select,textarea,button'))if(!['promotionSave','promotionReviewAgain'].includes(el.id))el.disabled=true;
 $('promotionReviewAgain').hidden=false;$('promotionSave').disabled=false;$('promotionSave').textContent='Retry same promotion';
}
async function submitReceipt(){
 if(loading||!receipt)return;loading=true;freeze();$('promotionSave').disabled=true;
 try{
  const result=await api('promote',{mode:'commit',...receipt},{fresh:true});
  receipt=null;resetPreview();loading=false;await loadMeta();say(result.message+'. '+result.remaining+' remaining in source class. Directory refreshes automatically.');
 }catch(err){say(err.message+' Check the receipt before changing anything. Retry uses the same selection.',true);$('promotionSave').disabled=false;}
 finally{loading=false;}
}
commit.onsubmit=async e=>{
 e.preventDefault();
 if(receipt){await submitReceipt();return;}
 const studentIds=ids(),why=reason();
 if(!plan||!studentIds.length||studentIds.length>(meta?.limit||100)||!why||plan.targetCount&&!$('promotionOccupied').checked)return;
 if(!window.confirm('Promote '+studentIds.length+' selected student(s) from '+plan.from+' to '+plan.to+'? This changes current class membership.'))return;
 receipt={session:plan.session,fromClassId:plan.fromClassId,toClassId:plan.toClassId,studentIds,reason:why,operationId:crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''),confirm:true,confirmOccupied:$('promotionOccupied').checked};
 await submitReceipt();
};
$('promotionResumeButton').onclick=async()=>{
 const id=$('promotionPending').value;if(!id)return;
 try{const recovered=await api('promote',{mode:'resume',operationId:id},{fresh:true});if(!window.confirm('Resume '+recovered.studentIds.length+' students from the saved promotion receipt?'))return;receipt=recovered;commit.hidden=false;list.replaceChildren();$('promotionSummary').textContent='Recovering saved promotion receipt: '+id;$('promotionReasonChoice').value='custom';$('promotionReason').value=recovered.reason;reasonUI();await submitReceipt();}catch(err){say(err.message,true);}
};
$('promotionStatusButton').onclick=async()=>{
 const id=$('promotionHistory').value;if(!id)return;
 try{const r=await api('promote',{mode:'status',operationId:id},{fresh:true});say(r.label+': '+r.complete+' of '+r.total+' completed. '+(r.pending?r.pending+' pending. Use the saved receipt to resume.':'All students in this receipt completed.'));}catch(e){say(e.message,true);}
};
$('promotionReviewAgain').onclick=async()=>{
 if(loading||!receipt)return;
 loading=true;$('promotionSave').disabled=true;
 try{
  const r=await api('promote',{mode:'status',operationId:receipt.operationId},{fresh:true});
  if(r.pending){say(r.complete+' of '+r.total+' completed. '+r.pending+' pending. Retry the same receipt to finish.');return;}
  resetPreview();loading=false;await loadMeta();say(r.complete+' students promoted. The saved receipt is complete.');
 }catch(e){say(e.message+' The original receipt is retained. Retry the same promotion when connected.',true);}
 finally{loading=false;if(receipt)$('promotionSave').disabled=false;}
};
