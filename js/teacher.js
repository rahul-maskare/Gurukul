import {pcMode,requirePcSession} from './pc-verification.js'
import {matchesText} from './organization.js?v=2026.12.22';
import {receipt} from './feedback.js?v=2026.12.22';
import { api,withBusy } from './api.js?v=2026.12.27r5';
import {platformCall} from './web.js?v=2026.12.22';
import {canRemote,attendanceBody} from './attendance-access.js?v=2026.12.22';
const $ = id => document.getElementById(id);
const say = t => {const e=$('msg');if(globalThis.GurukulI18n)GurukulI18n.text(e,t);else e.textContent=t;};
let cls = '', actorRole='', actorPerms={};
export function setRollActor(role,permissions){
 actorRole=role;actorPerms=permissions||{};
 const granted=canRemote(role,actorPerms),option=$('rollRemoteOption'),control=$('rollRemote');
 option.hidden=!granted;control.disabled=!granted;if(!granted)control.checked=false;
 uiText($('rollLocationNote'),document.documentElement.hasAttribute('data-registered-pc')?'School computer certificate and school network required.':role==='ADMIN'?'Administrative roll call; no GPS required.':granted?'Location is verified on every submission. Select remote only when needed.':'Student attendance is accepted only inside the school geofence. GPS will be checked when you submit.');
}

const el = (tag, props) => Object.assign(document.createElement(tag), props);
const tr=globalThis.GurukulI18n;const uiText=(e,t)=>tr?tr.text(e,t):(e.textContent=t,e),uiOption=(t,v)=>tr?tr.option(t,v):new Option(t,v);
export function hasUnsavedRoll(){
 return !$('roll').hidden&&[...$('list').children].some(r=>r.dataset.original!==JSON.stringify([r.querySelector('select').value,r.querySelector('input').value]));
}

$('load').onsubmit = async e => {
  e.preventDefault();
  if(hasUnsavedRoll()&&!confirm('Discard unsaved attendance changes and reload the class?'))return;
  cls = new FormData($('load')).get('cls').trim();
  $('roll').hidden = true;
  say('');
  try {
    const list = await api('roster', { cls });
    $('list').replaceChildren(...list.map(s => {
      const row = el('div', { className: 'pupil' });
      row.dataset.id = s.id; row.dataset.name=s.name; row.dataset.original=JSON.stringify([s.status,s.remarks]);
      if (s.photo) row.append(el('img', { src: s.photo, alt: '', loading:'lazy', decoding:'async' }));
      const pick = el('select', { required: true });
      pick.append(...['', 'Present', 'Absent', 'Leave',...(s.cutoff||s.status==='Half-Day'?['Half-Day']:[])].map(v => uiOption(s.cutoff&&v==='Present'?'Present by '+s.cutoff:s.cutoff&&v==='Half-Day'?'After '+s.cutoff+' · Half-Day':v||'Choose',v)));
      pick.value = s.status;
      const remark=el('input', { placeholder: 'Remarks', value: s.remarks });tr?.attr(remark,'placeholder','Remarks');row.append(el('b', { textContent: `${s.name} (${s.id})` }), pick, remark);
      if(s.cutoff){
       const time=el('input',{type:'time',className:'arrival-time'}),label=el('label',{textContent:'Actual arrival after '+s.cutoff});
       label.append(time);row.append(label);
       function sync(){label.hidden=pick.value!=='Half-Day'||s.status==='Half-Day';time.disabled=label.hidden;time.required=!label.hidden;}
       pick.addEventListener('change',sync);sync();
      }
      return row;
    }));
    $('rollSearch').value='';$('rollFilter').value='';$('roll').hidden = !list.length; updateRoll();
    say(list.length ? '' : 'No students in this class');
  } catch (err) { say(err.message); }
};
$('all').onclick = () => { [...$('list').children].filter(row=>!row.hidden).forEach(row=>{const s=row.querySelector('select');if(!s.value)s.value='Present';});updateRoll(); };
$('load').elements.cls.onchange = e => {
  if(hasUnsavedRoll()&&!confirm('Discard unsaved attendance changes and switch class?')){e.target.value=cls;return;}
  $('roll').hidden=true;
};
$('roll').onsubmit = async e => {
  e.preventDefault();
  const marks = [...$('list').children].map(r => ({ id: r.dataset.id, status: r.querySelector('select').value, remarks: r.querySelector('input').value,...r.querySelector('.arrival-time:enabled')?{arrival:r.querySelector('.arrival-time').value}:{} }));
  say('');
  if(marks.some(m=>!m.status)){say('Mark all pending students before submitting.');return;}
  try { const changed=marks.filter((m,i)=>JSON.stringify([m.status,m.remarks])!==$('list').children[i].dataset.original);if(!changed.length){receipt($('roll'),'Attendance is already up to date.');return;} const result=await withBusy(async()=>{const proof=pcMode?requirePcSession():document.documentElement.hasAttribute('data-registered-pc')?{}:await attendanceBody(actorRole,actorPerms,$('rollRemote').checked,()=>platformCall('location',[],120000));return api('mark',{cls,marks:changed,...proof});});$('rollRemote').checked=false;receipt($('roll'),String(result||'Student attendance saved successfully')); for(const r of $('list').children)r.dataset.original=JSON.stringify([r.querySelector('select').value,r.querySelector('input').value]);updateRoll(); if(changed.some(m=>m.arrival))await $('load').onsubmit({preventDefault(){}}); } catch (err) { say(err.message); }
};


function filterRoll(){
 const query=$('rollSearch').value,status=$('rollFilter').value,rows=[...$('list').children];let shown=0,visiblePending=0;
 for(const row of rows){const v=row.querySelector('select').value,changed=row.dataset.original!==JSON.stringify([v,row.querySelector('input').value]);row.hidden=!(matchesText(query,row.dataset.name,row.dataset.id)&&(!status||status==='pending'&&!v||status==='changed'&&changed||v===status));if(!row.hidden){shown++;if(!v)visiblePending++;}}
 $('rollFilteredCount').textContent=shown+' of '+rows.length+' students shown';$('all').hidden=!visiblePending;
}
let searchTimer,editTimer;$('rollSearch').oninput=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(filterRoll,120);};$('rollFilter').onchange=filterRoll;
function updateRoll(){const rows=[...$('list').children], pending=rows.filter(r=>!r.querySelector('select').value).length, changed=rows.some(r=>r.dataset.original!==JSON.stringify([r.querySelector('select').value,r.querySelector('input').value]));$('rollSummary').textContent=`${rows.length-pending}/${rows.length} marked · ${pending} pending. ${pending?'Next: mark remaining students.':changed?'Next: submit attendance changes.':'Attendance saved; no further changes needed.'}`; $('roll').lastElementChild.disabled=!!pending||!changed; filterRoll();}
$('list').addEventListener('input',e=>{if(e.target?.tagName==='SELECT'){clearTimeout(editTimer);updateRoll();}else{clearTimeout(editTimer);editTimer=setTimeout(updateRoll,100);}});
$('list').addEventListener('change',e=>{if(e.target?.tagName!=='SELECT')updateRoll();});
