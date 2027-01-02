import {profileIssue13_,checkPhoto15} from './validation13.js?v=15';
import './ui.js?v=28u7'
import './glass.js?v=2026.12.27r5'
import {applyBrand,getBrand,logoFor} from './branding.js?v=2026.12.22';
import {createReportView,reportPhoto} from './report-view.js?v=2026.12.22';
import {recordChoices,matchesText} from './organization.js?v=2026.12.22';
import {receipt,finish,clearReceipt} from './feedback.js?v=2026.12.22';
import {schoolDate,normalizeAdmission,admissionAdvice,bulkOutcome} from './intelligence.js?v=2026.12.22';
import './student-id-print.js?v=2026.12.22';
import {settings322} from './campus.js?v=2026.12.22';
settings322(api);
if((()=>{try{return sessionStorage.getItem('supportView323')}catch{return false}})()){
 const b=document.createElement('button');b.textContent='Read-only · Return to Developer';b.style.cssText='position:fixed;top:8px;right:8px;z-index:2147483647'
 b.onclick=()=>{sessionStorage.removeItem('supportView323');location.reload()};document.body.append(b)
}
window.devPhoto323=shrink;
for(const form of [document.getElementById('user'),document.querySelector('#manageUserForm [data-user-fields="details"]')]){
 if(!form)continue
 for(const [name,text,type] of [['staffDob','Date of birth','date'],['staffAddress','Address','text'],['staffAadhaar','Aadhaar','text'],['tvOnly','TV display only · choose Employee','checkbox']]){
  if(name==='tvOnly'&&form.id!=='user')continue
  const l=document.createElement('label'),v=document.createElement('input')
  v.name=name;v.type=type;v.maxLength=name==='staffAadhaar'?12:160
  if(name==='staffAadhaar'){v.inputMode='numeric';v.pattern='[0-9]{12}'}
  if(form.id!=='user')v.placeholder='Leave blank to keep current value'
  l.append(text,v);form.insertBefore(l,Array.from(form.children).find(x=>x.tagName==='BUTTON')||null)
 }
}
import { createSessionRestorer } from './startup.js?v=2026.12.22';
import { allowedTabs,nextAction,sameSchoolDay } from './navigation.js?v=2026.12.22';
import { api, seedSnapshot, withBusy, refreshSnapshot, currentSnapshot, syncState } from './api.js?v=2026.12.27r5';
import { platformCall, consumeInitial, hasSession, logout, rememberedId, publicBrand, warmLogin } from './web.js?v=2026.12.22';
import { parseDelimited, readWorkbook } from './spreadsheet.js?v=2026.12.22';
import { hasUnsavedRoll,setRollActor } from './teacher.js?v=2026.12.22';
import {canPromote,canRemote,attendanceBody} from './attendance-access.js?v=2026.12.22';
import './promotion.js?v=2026.12.22';
const $ = id => document.getElementById(id);
const tr=globalThis.GurukulI18n;const uiText=(e,t)=>tr?tr.text(e,t):(e.textContent=t,e),uiOption=(t,v)=>tr?tr.option(t,v):new Option(t,v);
const debounce=(fn,delay=120)=>{let timer;return()=>{clearTimeout(timer);timer=setTimeout(fn,delay);};};
const say = t => $('msg').textContent = t;
const run = fn => async e => {
 e?.preventDefault();say('');
 const f=e?.currentTarget?.tagName==='FORM'?e.currentTarget:null;
 const confirmed=f&&['holiday','config','reset','override','classManager','perms','csv','studentAdminForm','leave'].includes(f.id);
 if(confirmed)clearReceipt(f);
 try{
  const message=await fn(e);
  if(message&&confirmed){
   let suffix='';
   if(f.id==='csv')try{await pickers();}catch{suffix=' — refresh the directory manually.';}
   finish(f,String(message)+suffix,{reset:['holiday','reset','classManager'].includes(f.id)});
  }else if(message)say(message);
 }catch(err){if(confirmed)receipt(f,err.message,'error');else say(err.message);}
};
const form = f => { const o = {}; for (const [k, v] of new FormData(f)) o[k] = k in o ? o[k] + ',' + v : v; return o; };
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const gps = () => platformCall('location',[],120000);
let loginInFlight=false,brandTimer;
import {pcMode,pcLoginChoice,requirePcSession} from './pc-verification.js'
const schoolPc=document.documentElement.hasAttribute('data-registered-pc')
if(pcMode||!schoolPc)pcLoginChoice($('login'))
if(schoolPc){
 $('rememberDevice').checked=false
 $('rememberDevice').closest('label').hidden=true
 $('returnSchool').hidden=true
 $('login').autocomplete='off'
 const help=document.createElement('p');help.textContent='Registered school computer · Use your normal staff ID and password. Sign out after use. Automatic sign-out after 90 seconds idle or 15 minutes total.'
 $('login').prepend(help)
}
function showLogin(){
 $('sessionStart').dataset.phase='done';$('sessionStart').hidden=true;$('portal').hidden=true;$('landing').hidden=false;$('login').hidden=false;
 $('login').elements.userId.value=pcMode?'':rememberedId();
 if(schoolPc)return
 join22(api)
 warmLogin().catch(()=>{});
 clearTimeout(brandTimer);brandTimer=setTimeout(()=>{if(!loginInFlight&&!signedInUser&&!$('login').elements.password.value&&!$('login').elements.userId.matches(':focus'))publicBrand().then(b=>{if(!signedInUser&&!loginInFlight)applyBrand(b);}).catch(()=>{});},2500);
}
$('passwordToggle').onclick=()=>{
 const input=$('login').elements.password,show=input.type==='password';input.type=show?'text':'password';
 $('passwordToggle').textContent=show?'Hide':'Show';$('passwordToggle').setAttribute('aria-pressed',String(show));$('passwordToggle').setAttribute('aria-label',show?'Hide password':'Show password');
};
$('login').onsubmit=async e=>{
 e.preventDefault();if(loginInFlight)return;loginInFlight=true;const submit=$('login').querySelector('[type=submit]');submit.disabled=true;submit.setAttribute('aria-busy','true');clearTimeout(brandTimer);$('loginError').hidden=true;
 try{const u=await api('login',{...form($('login')),sessionOnly:true,rememberDevice:$('rememberDevice').checked});$('login').elements.password.value='';await enter(u);}
 catch(err){$('login').elements.password.value='';if(hasSession()){location.reload();return;}$('loginError').textContent=err.message;$('loginError').hidden=false;}finally{submit.disabled=false;submit.removeAttribute('aria-busy');loginInFlight=false;}
};
let role = '', signedInUser = null, latestAttendance=null;
import {mount26} from './group26.js?v=report14';
mount26(api,platformCall,()=>signedInUser?.perms?.institution?.capabilities);
let recommendation=null;
let reportUsers = [], reportClasses = [];
function renderReportUsers(){
 const category=$('reportCategory'), cls=$('reportClass'), user=$('reportUser'), keep=user.value, previous=category.value, oldClass=cls.value;
 const allowed=reportUsers.length>0;
 const roles=[...new Set(reportUsers.map(u=>String(u.role||'').toUpperCase()).filter(Boolean))];
 category.replaceChildren(new Option('All authorized users',''),...roles.map(r=>new Option(r.replaceAll('_',' '),r)),new Option('Other staff','OTHER_STAFF'));
 category.value=[...category.options].some(o=>o.value===previous)?previous:'';
 cls.replaceChildren(new Option('All classes',''),...reportClasses.map(c=>new Option(c,c))); cls.value=reportClasses.includes(oldClass)?oldClass:'';
 category.hidden=$('reportSearch').hidden=!allowed; cls.hidden=!allowed||category.value!=='STUDENT';
 const q=$('reportSearch').value.trim().toLowerCase();
 const list=allowed?reportUsers.filter(u=>{const r=String(u.role||'').toUpperCase(); const classes=String(u.classes||u.cls||u.classOrDept||u.Class_Or_Dept||'').split(',').map(x=>x.trim()); return (!category.value||(category.value==='OTHER_STAFF'?!['TEACHER','EMPLOYEE','STUDENT','ADMIN','PARENT'].includes(r):r===category.value))&&(cls.hidden||!cls.value||classes.includes(cls.value))&&[u.name,u.id].join(' ').toLowerCase().includes(q); }):[];
 const filtered=true;
 user.replaceChildren(new Option(filtered?'Select a user':'My own sheet',''),...list.map(u=>new Option(`${u.name} (${u.id}, ${u.role})`,u.id))); user.value=list.some(u=>String(u.id)===keep)?keep:(list.length===1?list[0].id:''); user.required=filtered; $('reportCount').textContent=allowed?`${list.length} users`:'';
}
$('reportCategory').onchange=()=>{$('reportClass').value='';renderReportUsers();}; $('reportClass').onchange=renderReportUsers; $('reportSearch').oninput=debounce(renderReportUsers);

import {join22,reviews22} from './access22.js'
async function enter(u) {
  if(!u?.role||u.role==='STUDENT')throw Error('This account is not eligible to use the app.');
  role = u.role;
  signedInUser = u;
  document.getElementById('lcTile')?.remove();
  document.getElementById('lcDialog')?.remove();
  if(role==='ADMIN'&&u.lifecycleReady&&!u.supportView323){
    const tile=document.createElement('button');
    tile.type='button';tile.id='lcTile';tile.className='tile action-row';
    tile.textContent='Student Lifecycle & Academic Session Management · विद्यार्थी जीवनचक्र';
    tile.onclick=run(async()=>{const m=await import('./lifecycle.js?v=1');await m.openLifecycle(api)});
    $('promotionTile').after(tile)
  }
  reviews22(api,u);
  if(u.snapshot)seedSnapshot(u.snapshot);
  const session=u.academicSession||'';const y=new Date().getFullYear();const sessions=[...new Set([session,...Array.from({length:5},(_,i)=>{const a=y-2+i;return a+'-'+String(a+1).slice(-2);})])].filter(Boolean);$('sessionChoice').replaceChildren(...sessions.map(v=>new Option(v,v)));$('sessionChoice').value=session;
  applyBrand(u.config?.BRAND_PROFILE||{...getBrand(),name:u.org||getBrand().name,dise:u.config?.DISE_CODE||getBrand().dise});
  for (const [k, v] of Object.entries(u.config||{})) if ($('config').elements[k]) $('config').elements[k].value = v;
  applyBrand(getBrand());
  const displayName=String(u.name||u.userId||'').trim();
  const initials=displayName.split(/\s+/).filter(Boolean).slice(0,2).map(x=>Array.from(x)[0]).join('').toUpperCase()||'G';
  $('who').textContent=displayName;
  $('welcomeTitle').textContent=displayName?'Welcome, '+displayName:'Welcome';
  $('profileMeta').textContent=[String(u.accountRole||u.role||'').replaceAll('_',' ').toLowerCase().replace(/\b\w/g,x=>x.toUpperCase()),u.branch].filter(Boolean).join(' · ');
  $('profileInitial').textContent=initials;
  $('drawerInitial').textContent=initials;
  if(u.photo){const avatar=document.createElement('img');avatar.src=u.photo;avatar.alt='';avatar.style.cssText='width:100%;height:100%;border-radius:50%;object-fit:cover';$('drawerInitial').replaceChildren(avatar)}
  $('me').hidden=!u.photo;
  $('profileInitial').hidden=!!u.photo;
  $('me').onerror=()=>{$('me').hidden=true;$('profileInitial').hidden=false;};
  if(u.photo)$('me').src=u.photo;else $('me').removeAttribute('src');
  $('login').hidden = true;
  $('portal').hidden = false;
  $('staff').hidden = ['ADMIN','DEVELOPER','STUDENT','PARENT'].includes(u.role);
  $('admin').hidden = u.role !== 'ADMIN';
  $('pupil').hidden = !(u.role === 'ADMIN' || (u.perms?.can_admit_students === true && !u.perms.deny_admitStudent && !u.perms.deny_admissionClasses));
  $('admissionTile').hidden = $('pupil').hidden;
  $('studentManageTile').hidden=!(canEditProfiles()||canPrintCards()); $('studentBulkTile').hidden=u.role!=='ADMIN';
  applyAccess();
  latestAttendance=u.attendance||null;
  renderNextAction();
  dispatchEvent(new CustomEvent('signedin', { detail: u.accountRole||u.role }));
  const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  $('override').elements.date.value = today;
  $('report').elements.month.value = today.slice(0, 7);
  if(u.perms?.institution?.displayOnly===true){dispatchEvent(new CustomEvent('portalnavigate',{detail:'tv'}));return;}
  renderReportUsers();
  // A valid session is enough to open the portal. Populate directory/roster data separately.
  if(u.attendance)renderAttendance(u.attendance);
  if(u.snapshot?.directory)await pickers({snapshot:u.snapshot});
  else refreshSnapshot({force:true}).catch(()=>{});
}
const allowed = action => signedInUser?.perms?.['deny_'+action]!==true;
const canEditProfiles=()=>signedInUser?.perms?.institution?.modules?.students!==false&&(role==='ADMIN'||(role==='TEACHER'&&signedInUser?.perms?.can_edit_student_profiles===true&&allowed('studentList')&&allowed('studentDetail')&&allowed('studentPatch')));
const canPrintCards=()=>signedInUser?.perms?.institution?.modules?.cards!==false&&(role==='ADMIN'||(signedInUser?.perms?.can_print_student_cards===true&&allowed('studentList')&&allowed('studentCard')));
function applyAccess(){
 const access=allowedTabs(role,signedInUser?.perms||{}),mine=access.mine,roll=access.class;
 $('attendanceAdminTools').hidden=role!=='ADMIN'||!roll;
 $('staff').hidden=!mine;$('admin').hidden=role!=='ADMIN';$('teacher').hidden=!roll;
 setRollActor(role,signedInUser?.perms||{});
 const remote=canRemote(role,signedInUser?.perms||{});
 $('staffRemoteOption').hidden=!remote;$('staffRemote').disabled=!remote;if(!remote)$('staffRemote').checked=false;
 $('promotionTile').hidden=!canPromote(role,signedInUser?.perms||{});
 $('pupil').hidden=!(role==='ADMIN'||(signedInUser?.perms?.can_admit_students===true&&allowed('admitStudent')&&allowed('admissionClasses')));
 $('admissionTile').hidden=$('pupil').hidden;$('studentManageTile').hidden=!(canEditProfiles()||canPrintCards());$('studentBulkTile').hidden=role!=='ADMIN';
 const m=signedInUser?.perms?.institution?.modules;
 if(m){
  $('admissionTile').hidden=$('admissionTile').hidden||!m.admission;
  $('pupil').hidden=$('pupil').hidden||!m.admission;
  for(const label of document.querySelectorAll('[data-employee-label]'))uiText(label,m.payroll?'Employee & Payroll Management':'Employee services');
  $('studentBulkTile').hidden=$('studentBulkTile').hidden||!m.admission;
  $('studentManageTile').hidden=$('studentManageTile').hidden||(!m.students&&!m.cards);
  $('promotionTile').hidden=$('promotionTile').hidden||!m.classes;
  const mapping={'m-user':'users','m-manage-users':'users','m-csv':'users','m-directory':'users','m-reset':'users','m-config':'settings','m-classes':'classes','m-promote':'classes','m-holiday':'attendance','m-override':'attendance','m-perms':'permissions'};
  const caps=signedInUser.perms.institution.capabilities||{},actions={'m-user':'create','m-manage-users':'update','m-csv':'create','m-directory':'view','m-reset':'update','m-config':'settings','m-classes':'update','m-promote':'update','m-holiday':'update','m-override':'update','m-perms':'settings'};
  for(const b of document.querySelectorAll('#admin [data-open]'))if(mapping[b.dataset.open])b.hidden=!m[mapping[b.dataset.open]]||!(caps[mapping[b.dataset.open]]||[]).includes(actions[b.dataset.open]||'view');
  // Legacy action permissions are only rendered for modules this actor can access.
  const extra={can_admit_students:'admission',can_mark_student_attendance:'attendance',can_promote_students:'classes',can_edit_student_profiles:'students',can_print_student_cards:'cards',can_view_sensitive_students:'students',can_print_all_reports:'reports',MANUAL_REMOTE:'attendance'};
  const actionModules={checkin:'attendance',checkout:'attendance',roster:'attendance',mark:'attendance',report:'reports',leave:'attendance',admitStudent:'admission',admissionClasses:'admission',admissionGet:'admission',studentList:'students',studentDetail:'students',studentPatch:'students',promote:'classes',studentCard:'cards'};
  for(const b of $('perms').querySelectorAll('[type=checkbox]')){
   const module=extra[b.name]||actionModules[b.name.replace(/^allow_/,'')],visible=!!m[module];
   b.disabled=!visible;const label=b.closest('label');if(label)label.hidden=!visible;
  }
  for(const fieldset of $('perms').querySelectorAll('fieldset'))fieldset.hidden=![...fieldset.querySelectorAll('[type=checkbox]')].some(b=>!b.disabled);
  // Do not advertise another administrator's management actions.
  const privileged=signedInUser.perms.institution.developer===true||signedInUser.perms.institution.superAdmin===true;
  const registrationRole=$('user').elements.role;
  if(registrationRole)for(const o of registrationRole.options)if(o.value==='ADMIN'){o.hidden=!privileged;o.disabled=!privileged;}
  const manageSelect=$('manageSelect');
  if(manageSelect&&manageSelect.options)for(const o of manageSelect.options){const u=directoryUsers.find(u=>u.id===o.value);if(u?.role==='ADMIN'&&u.id!==signedInUser.userId&&!privileged)o.disabled=true;}

 }
 dispatchEvent(new CustomEvent('navigationaccess',{detail:access}));
 dispatchEvent(new CustomEvent('institutionaccess',{detail:{role,userId:signedInUser?.userId,permissions:signedInUser?.perms?.institution}}));
}
function renderNextAction(){
 if(!signedInUser){$('smartCard').hidden=true;return;}
 const data=currentSnapshot()||signedInUser.snapshot||{};
 recommendation=syncState().state==='stale'?{title:'Refresh school data',detail:'The last sync is delayed. Check the connection before relying on current totals.',label:'View sync status',sync:true}:nextAction({role,permissions:signedInUser.perms,attendance:latestAttendance,rosters:data.rosters,admission:!$('admissionTile').hidden,manage:!$('studentManageTile').hidden,dayCurrent:sameSchoolDay(syncState().updatedAt),shiftEnd:signedInUser.config?.SHIFT_END});
 $('smartCard').hidden=!recommendation;
 if(!recommendation)return;
 uiText($('smartTitle'),recommendation.title);
 uiText($('smartDetail'),recommendation.detail);
 uiText($('smartAction'),recommendation.label);
 $('smartAction').hidden=false;
}
$('smartAction').onclick=()=>{
 const action=recommendation;if(!action)return;if(action.sync){$('syncInfo').click();return;}
 if(action.tile){const tile=$(action.tile);if(tile&&!tile.hidden)tile.click();return;}
 if(action.tab&&allowedTabs(role,signedInUser?.perms||{})[action.tab]){
   dispatchEvent(new CustomEvent('portalnavigate',{detail:action.tab}));
   if(action.cls){
     const sel=$('load').elements.cls;
     if(hasUnsavedRoll()){say('Finish or submit the current roll call before switching classes.');return;}
     if([...sel.options].some(o=>o.value===action.cls)){sel.value=action.cls;$('load').requestSubmit();}
   }
 }
};

function renderAttendance(r){if(!r)return;
 if(pcMode){
  for(const id of ['in','out']){
   const label=$(id)?.querySelector('span')
   if(label)uiText(label,document.documentElement.lang==='hi'?'स्कूल पीसी प्रमाणपत्र · GPS आवश्यक नहीं':'School PC certificate · No GPS')
  }
 }
latestAttendance=r;renderNextAction();const checked=!!r['In Time'], ended=!!r['Out Time'], leave=!checked&&['Absent','Comp-off','Half-Day','Leave'].includes(r.Mode); $('in').hidden=checked||ended||leave||!allowed('checkin'); $('out').hidden=!checked||ended||leave||!allowed('checkout'); $('leaveTile').hidden=checked||ended||leave||!allowed('leave'); $('staffRemoteOption').hidden=!canRemote(role,signedInUser?.perms||{})||($('in').hidden&&$('out').hidden);if($('staffRemoteOption').hidden)$('staffRemote').checked=false;uiText($('attendanceState'),(checked&&r.Mode==='Half-Day'?'Half-Day · ':'')+(ended?'Attendance completed':checked?'Checked in at '+r['In Time']:leave?'Leave recorded: '+r.Mode:'Attendance not marked today')); const next=ended||leave?'No further action today.':checked?(!$('out').hidden?'Next: check out when your work is finished.':'Check-out is restricted; contact admin.'):!$('in').hidden?'Next: check in when you arrive.':!$('leaveTile').hidden?'Leave recording is available.':'No attendance actions permitted; contact admin.'; const hint=document.createElement('small');hint.className='smart-next';uiText(hint,r.shiftSummary?r.shiftSummary+' · '+next:next);$('attendanceState').append(hint);if($('leaveTile').hidden&&$('m-leave').open)$('m-leave').close();}
async function refreshAttendance(){if(['ADMIN','STUDENT','PARENT'].includes(role))return; try{renderAttendance(await api('status'));}catch(e){for(const id of ['in','out','leaveTile'])$(id).hidden=true;$('attendanceState').textContent='Attendance status unavailable. Refresh to retry.';throw e;}}

const staffProof=()=>pcMode?requirePcSession():schoolPc?{}:attendanceBody(role,signedInUser?.perms||{},$('staffRemote').checked,gps);
$('in').onclick = run(()=>withBusy(async()=>{const result=await api('checkin',await staffProof());$('staffRemote').checked=false;renderAttendance(result.attendance);return result.message;}));
$('out').onclick = run(async()=>{if(!await ask('Check out now?'))return '';return withBusy(async()=>{const result=await api('checkout',await staffProof());$('staffRemote').checked=false;renderAttendance(result.attendance);return result.message;});});
$('leave').onsubmit = run(async()=>{const result=await api('leave',form($('leave')));$('m-leave').close();$('leave').reset();renderAttendance(result.attendance);return result.message;});
for (const id of ['pupil', 'override', 'reset', 'holiday', 'config']) {
  const action = { pupil: 'admitStudent', user: 'saveUser', override: 'override', reset: 'resetDevice', holiday: 'holiday', config: 'config' }[id];
  $(id).onsubmit = run(async () => api(action, await withPhoto($(id))));
}
$('reportType').onchange=()=>{const f=$('report').elements.month;const year=$('reportType').value==='yearly';f.type=year?'number':'month';f.value=new Date().toISOString().slice(0,year?4:7);f.min=year?'2020':'';f.max=year?'2100':'';};
let reportRevision=0,printingReport=false;
const reportView=createReportView({onState:loading=>{
 $('showReport').disabled=loading;
 $('reportLoading').hidden=!loading||printingReport;
 $('reportProgress').hidden=!loading||printingReport;
 $('reportCancel').hidden=!loading||printingReport;
}});
const reportKey=()=>JSON.stringify(form($('report')));
function clearReport(){
 ++reportRevision;reportView.cancel();$('print').hidden=true;$('sheet').replaceChildren();$('reportMessage').textContent='';
}
$('reportCancel').onclick=()=>{clearReport();uiText($('reportMessage'),'Report loading cancelled.');};
addEventListener('sectionchange',e=>{if(e.detail!=='reports'&&reportView.busy()&&!printingReport)clearReport();});
addEventListener('navigationaccess',e=>{if(e.detail.reports!==true)clearReport();});
async function renderReport(request,{official=false}={}) {
  const key=reportKey(),revision=++reportRevision;
  $('print').hidden=true;$('sheet').replaceChildren();$('reportMessage').textContent='';
  const result=await reportView.load(async valid=>{
  const r = await api('report', request,{fresh:true,silent:!official});
  if(!valid()||revision!==reportRevision||key!==reportKey())return null;
  if(!r||!Array.isArray(r.days)||!r.days.length||r.days.length>366)throw Error('No valid report records returned. Check the selected period.');
  const groups = new Map();
  for (const d of r.days) {
    const raw = String(d.date), m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/), n = raw.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
    const key = m ? m[1]+'-'+m[2] : n ? n[3]+'-'+n[2] : '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(d);
  }
  if (!groups.size) throw Error('No report records returned');
  const status = d => String(d.status || d.remarks || '').trim();
  const labels = ['Present','Absent','Holiday','Week Off',r.student?'Leave':'Comp-off'];if(r.days.some(d=>d.status==='Half-Day'))labels.push('Half-Day');
  const ownReport = signedInUser && (!request.userId || request.userId === (signedInUser.userId || signedInUser.id));
  const profile = r.profile || r.employee || {};
  let directoryUser = {};
  try {
    const targetId = request.userId || r.userId || signedInUser?.userId || signedInUser?.id;
    if (targetId) {
      directoryUser = reportUsers.find(u => String(u.id || u.userId) === String(targetId)) || {};
    }
  } catch (_) { /* Directory access may be restricted. */ }
  const sources = [r, profile, directoryUser, ownReport ? signedInUser : {}];
  const field = (...keys) => sources.flatMap(o => keys.map(k => o?.[k])).find(v => v != null && String(v).trim()) || 'Not available';
  const email = field('email', 'Email');
  const phone = field('phone', 'Phone', 'mobile', 'Mobile', 'mobileNumber', 'MobileNumber', 'phoneNumber', 'PhoneNumber', 'moNumber');
  const post = field('designation', 'Designation', 'post', 'Post', 'jobTitle', 'role', 'Role');
  const photoCandidates = sources.flatMap(u => [u?.photoUrl, u?.PhotoUrl, u?.photo])
    .map(v => String(v || '').trim()).filter(v => /^(https?:\/\/|data:image\/(png|jpeg|webp);base64,)/i.test(v));
  const photos = [...new Set(photoCandidates)];
  const initials = String(r.name || '').trim().split(/\s+/).map(x => x[0] || '').slice(0, 2).join('').toUpperCase();
  $('sheet').innerHTML = [...groups].map(([key,days]) => {
    const title = key ? new Date(key+'-01T12:00:00').toLocaleString('en-GB',{month:'long',year:'numeric'}).toUpperCase() : 'ATTENDANCE';
    const counts = labels.map(k => [k,days.filter(d=>status(d).toLowerCase()===k.toLowerCase()).length]);
    return `<section class="attendance-page"><header>${logoFor(r.branding||getBrand())?`<img src="${esc(logoFor(r.branding||getBrand()))}" alt="School logo">`:''}<h1>${esc(r.org)}</h1><div>${esc(r.branch)} / ${r.student?'STUDENT':'STAFF'} RECORDS</div></header>
    <div class="report-line"><h2>Monthly attendance statement</h2><b>${esc(title)}</b></div>
    <div class="report-profile" style="height:auto;min-height:18mm;gap:3mm"><div style="min-width:0;overflow-wrap:anywhere"><strong>${esc(r.name)}</strong><div style="font-size:12px;line-height:1.3"><div>Email: ${esc(email)}</div><div>Mobile: ${esc(phone)}</div><div>Post: ${esc(post)}</div></div></div><div class="report-avatar" style="flex-shrink:0">${esc(initials)}</div></div>
    <div class="attendance-metrics">${[['Total days',days.length],...counts].map(([k,v])=>`<div><small>${esc(k)}</small><b>${v}</b></div>`).join('')}</div>
    <table><colgroup>${[15,15,12,12,26,20].map(w=>`<col style="width:${w}%">`).join('')}</colgroup><thead><tr>${['DATE','DAY','IN TIME','OUT TIME','SIGNATURE','REMARKS'].map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${days.map(d=>`<tr class="${['Holiday','Week Off'].includes(status(d))?'off':''}">${[d.date,d.day,d.in,d.out,'',d.remarks||d.status||''].map((v,i)=>`<td${i===5&&/^Absent\b/i.test(status(d))?' class="absent-remark"':''}>${esc(v??'')}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <div class="report-verify"><div><b>ATTENDANCE VERIFICATION</b><p>Reporting period: ${esc(days[0].date)} – ${esc(days.at(-1).date)}</p><p>Unrecorded dates are left blank.</p>${r.student&&r.percent!=null&&groups.size===1?`<p>Attendance: ${esc(r.percent)}%</p>`:''}</div><div class="report-stamp">Official stamp &amp; authorized signatory</div></div><footer>This is a computer-generated attendance report based on system records.<br>Subject to verification and approval by the school administration.</footer></section>`;
  }).join('');
  const photo=reportPhoto(photos).then(img=>{
   if(!img||revision!==reportRevision||key!==reportKey())return;
   img.alt='Profile photo of '+(r.name||'user');
   for(const avatar of $('sheet').querySelectorAll('.report-avatar'))avatar.replaceChildren(img.cloneNode(true));
  }).catch(()=>{/* Initials remain available when optional image fails. */});
  if(official)await photo;
  if(!valid()||revision!==reportRevision||key!==reportKey())return null;
  $('print').hidden=!(signedInUser?.perms?.institution?.capabilities?.reports||['print']).includes('print');
  return true;
  },{preview:!official});
  return result===true;
}
$('report').onsubmit=async e=>{
 e.preventDefault();if(reportView.busy()||printingReport)return;
 try{const key=reportKey();const ok=await renderReport(form($('report')));if(!ok&&key!==reportKey()&&!reportView.busy())uiText($('reportMessage'),'Selection changed. Show report again.');}
 catch(err){uiText($('reportMessage'),err.message||'Unable to load report. Try again.');}
};
$('report').addEventListener('change',clearReport);
$('print').onclick=run(()=>withBusy(async()=>{
 if(printingReport||reportView.busy())return;
 printingReport=true;$('print').disabled=true;
 try{
 // Printing always revalidates permission and fetches current records.
 if(!await renderReport({...form($('report')),officialPrint:true},{official:true}))return;
 const revision=reportRevision,key=reportKey();
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
 let css;try{const response=await fetch('css/styles.css',{signal:controller.signal});if(!response.ok)throw Error('Could not load report print format. Try again.');css=await response.text();}finally{clearTimeout(timer);}
 if(revision!==reportRevision||key!==reportKey()||!allowedTabs(role,signedInUser?.perms||{}).reports)return;
 const content=$('sheet').innerHTML;
 const html='<!doctype html><html><head><meta charset="utf-8"><style>'+css+'\n@page{size:A4 portrait;margin:8mm}body{background:white;color:#172b40}#sheet .attendance-page{width:auto;min-height:0;margin:0;padding:0}</style></head><body><main id="sheet">'+content+'</main></body></html>';
 return await platformCall('print',[html,'attendance'],30000);
 }finally{printingReport=false;$('print').disabled=false;}
}));

let directoryUsers = [], directoryClasses = [], previousDirectoryKey='',pendingDirectory=null;
async function pickers({snapshot,ifChanged=false,fresh=false}={}) {
  const { users, classes, reportUserIds } = snapshot?.directory||await api('people',{}, {fresh});
  const admission=snapshot?.admissionClasses||currentSnapshot()?.admissionClasses;
  const key=JSON.stringify([users,classes,admission,reportUserIds]);
  if(ifChanged&&key===previousDirectoryKey){if(role==='ADMIN')directoryReady=true;return;}
  const reportIds=new Set(Array.isArray(reportUserIds)?reportUserIds:[]); reportUsers=(users||[]).filter(u=>reportIds.has(u.id)&&!['ADMIN','PARENT'].includes(u.role)); reportClasses=[...new Set(reportUsers.filter(u=>u.role==='STUDENT').map(u=>u.classes).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})); renderReportUsers(); if(!Array.isArray(reportUserIds)&&!$('report').hidden)uiText($('reportMessage'),'Report access requires the matching Apps Script update. Contact the Developer.');
  if(!$('pupil').hidden&&role!=='ADMIN')await loadAdmissionClasses(admission);
  if(role === 'ADMIN'){ if(!$('pupil').hidden){const sel=$('admissionClass'),keep=sel.value;sel.replaceChildren(uiOption('Choose class',''),...classes.map(c=>new Option(c,c)));sel.value=classes.includes(keep)?keep:'';} directoryUsers=users; directoryClasses=classes; directoryReady=true; if($('m-directory').open)renderDirectory(); refreshClassManager(); if($('m-manage-users').open)renderManagedUsers(); }
  const opt = (value, text) => value===''?uiOption(text,value):new Option(text,value);
  document.querySelectorAll('[data-pick]').forEach(sel => {
    const kind = sel.dataset.pick, keep = sel.value, selected=[...sel.selectedOptions].map(o=>o.value);
    const formID=sel.form?.id, staffOnly=['perms','reset'].includes(formID);
    const people = kind==='classes'?[]:users.filter(x=>(formID!=='override'||!['ADMIN','PARENT'].includes(x.role))&&(!staffOnly||x.role!=='STUDENT')).map(x => opt(x.id, `${x.name} (${x.id}, ${x.role.toLowerCase()}${x.on ? '' : ', inactive'})`));
    const items = kind === 'users' ? people : kind === 'classes' ? classes.map(c => opt(c, c)) : [...classes.map(c => opt(c, c)), ...people];
    sel.replaceChildren(...(sel.dataset.blank && !sel.multiple ? [opt('', sel.dataset.blank)] : []), ...items);
    if(!sel.multiple){sel.value=keep;if(sel.selectedIndex<0)sel.value='';}else{const chosen=new Set(selected);for(const o of sel.options)o.selected=chosen.has(o.value);}
  });
  const rollClass=$('load').elements.cls;if(!rollClass.value&&classes.length===1&&!hasUnsavedRoll())rollClass.value=classes[0];
  previousDirectoryKey=key;
}
const norm = r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k.toLowerCase().replace(/[^a-z]/g, ''), String(v).trim()]).filter(([, v]) => v !== ''));
const parseRows = parseDelimited;
const staffTemplate28=document.createElement('button')
 staffTemplate28.type='button';staffTemplate28.textContent='Download staff Excel template'
 staffTemplate28.onclick=run(()=>platformCall('saveTemplate',['STAFF28:'+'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']))
 $('csv').before(staffTemplate28)
 $('csv').elements.file.accept='.xlsx,.csv'
 $('csv').onsubmit = run(async () => {
  const f = $('csv').elements, file = f.file.files[0];
  let rows;
  if (file && /\.xlsx?$/i.test(file.name)) {
    rows = await readWorkbook(file,true);
  } else rows = parseRows(file ? await file.text() : f.paste.value);
  rows = rows.map(norm);
  if (!rows.length) return 'Choose a file or paste rows first';
  if(!await ask('Import '+rows.length+' staff records? Matching staff IDs with the same role may be updated.'))return '';
  let saved = 0;
  const skipped = [], created = [];
  for (let i = 0; i < rows.length; i += 25) {
    
    const r = await api('import', { rows: rows.slice(i, i + 25).map(x => ({ role: f.role.value, ...x })) });
    saved += r.saved;
    skipped.push(...r.skipped);
    created.push(...r.created);
  }
  if (created.length) {
    $('created').value = 'UserID, Name, Password\n' + created.map(c => `${c.id}, ${c.name}, ${c.password}`).join('\n');
    $('m-created').showModal();
  }
  if(!skipped.length)$('csv').reset();
  return `${saved} imported` + (skipped.length ? `. Skipped (check ID, role and class): ${skipped.join(', ')}` : '');
});


const boxes = () => [...$('perms').querySelectorAll('[type=checkbox]')].filter(b=>!b.disabled);
let permBaseline=null, permLoadedId='';
function updatePermUI(){
 const f=$('perms'), u=directoryUsers.find(x=>x.id===f.elements.userId.value), ready=!!u&&permLoadedId===u.id&&!!permBaseline&&u.role!=='ADMIN';
 $('permEditor').hidden=!ready; $('permProfile').hidden=!u;
 $('permProfile').textContent=u?`${u.name} • ${u.id} • ${u.role} • ${u.on?'Active':'Inactive'}${u.role==='ADMIN'?' — protected administrator':''}`:'';
 if(!ready){$('permSave').disabled=true;return;}
 const p=Object.fromEntries(boxes().map(b=>[b.name,b.checked]));
 const changed=boxes().filter(b=>b.checked!==permBaseline[b.name]).length;
 $('permGrants').textContent=boxes().filter(b=>b.checked).length;
 $('permDenials').textContent=boxes().filter(b=>!b.checked).length;
 $('permChanges').textContent=changed; $('permSave').disabled=!changed; $('permReset').disabled=!changed;
 const notes=[];
 if(p.can_admit_students&&(!p.allow_admitStudent||!p.allow_admissionClasses))notes.push('Student admission is granted but blocked by a restriction.');
 if(p.can_mark_student_attendance&&(!p.allow_roster||!p.allow_mark))notes.push('Class roll call is granted but blocked by a restriction.');
 if(p.MANUAL_REMOTE&&!p.allow_checkin&&!p.allow_checkout&&(!p.can_mark_student_attendance||!p.allow_mark))notes.push('Remote attendance is granted but all attendance writes are restricted.');
 if(p.can_edit_student_profiles&&u.role!=='TEACHER')notes.push('Profile editing requires teacher role and assigned classes.');
 if(p.can_mark_student_attendance&&!['TEACHER','EMPLOYEE'].includes(u.role))notes.push('Roll call requires a teacher/employee and an assigned class.');
 if(p.can_promote_students&&(!p.allow_promote||!['TEACHER','EMPLOYEE'].includes(u.role)))notes.push('Promotion requires the action grant, teacher/employee role and an assigned source class.');
 if((p.can_mark_student_attendance||p.can_promote_students)&&['TEACHER','EMPLOYEE'].includes(u.role)&&!String(u.classes||'').trim())notes.push('Assign at least one school class to this staff account.');
 
 $('permAdvice').textContent=notes.join(' ')||'No conflicting settings detected. Role and class rules still apply.';
 $('permAdvice').classList.toggle('perm-warning',notes.length>0);
}
$('permSearch').oninput=()=>{const sel=$('perms').elements.userId, keep=sel.value,q=$('permSearch').value.trim().toLowerCase();const list=directoryUsers.filter(u=>u.role!=='STUDENT'&&[u.name,u.id,u.role,u.phone].join(' ').toLowerCase().includes(q));sel.replaceChildren(uiOption('Choose a person',''),...list.map(u=>new Option(`${u.name} (${u.id}) — ${u.role}`,u.id)));sel.value=list.some(u=>u.id===keep)?keep:'';updatePermUI();};
$('perms').elements.userId.onchange=run(async()=>{const id=$('perms').elements.userId.value;permLoadedId='';permBaseline=null;updatePermUI();const u=directoryUsers.find(x=>x.id===id);if(!u||u.role==='ADMIN')return;const p=await api('perms',{userId:id,load:true});if($('perms').elements.userId.value!==id)return;boxes().forEach(b=>b.checked=b.name.startsWith('allow_')?p['deny_'+b.name.slice(6)]!==true:p[b.name]===true);permBaseline=Object.fromEntries(boxes().map(b=>[b.name,b.checked]));permLoadedId=id;updatePermUI();});
boxes().forEach(b=>b.onchange=updatePermUI);
$('permReset').onclick=()=>{if(permBaseline)boxes().forEach(b=>b.checked=permBaseline[b.name]);updatePermUI();};
$('perms').onsubmit=run(async()=>{if(!permBaseline||permLoadedId!==$('perms').elements.userId.value||$('permSave').disabled)return;const result=await api('perms',{...form($('perms')),positivePermissions:true,access:Object.fromEntries(boxes().map(b=>[b.name,b.checked]))});$('perms').reset();permBaseline=null;permLoadedId='';boxes().forEach(b=>b.checked=false);updatePermUI();return result;});

function ask(text) {
  const box = $('ask');
  uiText($('question'),text);
  box.returnValue = 'no';
  box.showModal();
  return new Promise(ok => box.addEventListener('close', () => ok(box.returnValue === 'yes'), { once: true }));
}

$('here').onclick = run(async () => {
  const p = await gps();
  $('config').elements.TARGET_LAT.value = p.lat.toFixed(7);
  $('config').elements.TARGET_LNG.value = p.lng.toFixed(7);
  return `Location filled (accuracy ${Math.round(p.accuracy)} m). Press Save settings.`;
});
const resume=createSessionRestorer({
  hasSession,logout:showLogin,consumeInitial,
  fetchSession:()=>api('session',{sessionOnly:true},{silent:true}),
  seedSnapshot,enter,
  loading:()=>{
    $('sessionStart').dataset.phase='loading';$('sessionStart').hidden=false;
    $('sessionRecovery').hidden=false;$('sessionRetry').disabled=true;
    $('sessionStatus').textContent='Restoring your secure session…';
  },
  ready:()=>{$('sessionStart').dataset.phase='done';$('sessionStart').hidden=true;$('sessionRetry').disabled=false;},
  failed:err=>{
    signedInUser=null;
    $('portal').hidden=true;
    $('menu').hidden=$('bottomNav').hidden=$('syncStrip').hidden=$('syncButton').hidden=true;
    document.body.classList.remove('portal-ready');
    $('sessionStart').dataset.phase='failed';$('sessionStart').hidden=false;$('sessionRetry').disabled=false;
    $('sessionStatus').textContent=err.message||'Could not connect. Your saved session is still protected.';
    $('sessionRecovery').hidden=false;
  }
});
$('sessionRetry').onclick=resume;
$('sessionSwitch').onclick=()=>{if(confirm('Sign out of this device and use another account?'))logout();};
// Do not wait for remote images, missing photos, or slow subresources.
if(document.readyState==='complete')queueMicrotask(resume);
else document.addEventListener('DOMContentLoaded',resume,{once:true});
async function shrink(file) {
  await checkPhoto15(file);
  const img = await createImageBitmap(file), scale = Math.min(1, 320 / Math.max(img.width, img.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * scale), height: Math.round(img.height * scale) });
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8);
}
async function withPhoto(f) {
  const body = form(f), file = f.elements.photoFile?.files[0];
  delete body.photoFile;
  if (file) body.photoData = await shrink(file);
  return body;
}


const directoryRoles=['TEACHER','EMPLOYEE','STUDENT','ADMIN','PARENT','PRINCIPAL','VICE_PRINCIPAL','HR','ACCOUNTANT','LIBRARIAN','TRANSPORT','SECURITY','RECEPTIONIST','AUDITOR'];
let directoryPage=0,directoryReady=false;const pageSize=50;
function renderDirectory(){
 if(role!=='ADMIN')return;
 const select=$('directoryRole'), previous=select.value,scope=$('directoryClass'),priorScope=scope.value;
 select.replaceChildren(new Option('All authorized users',''),...[...new Set([...directoryRoles,...directoryUsers.map(u=>String(u.role).toUpperCase())])].map(r=>new Option(r.replaceAll('_',' '),r)));select.value=previous;
 const scopes=[...new Set(directoryUsers.filter(u=>!select.value||u.role===select.value).flatMap(u=>String(u.classes||u.cls||u.classOrDept||'').split(',').map(v=>v.trim()).filter(Boolean)))].sort((a,b)=>a.localeCompare(b,'en-IN',{numeric:true}));
 scope.replaceChildren(new Option('All classes / departments',''),...scopes.map(v=>new Option(v,v)));scope.value=scopes.includes(priorScope)?priorScope:'';
 const list=recordChoices(directoryUsers,{role:select.value,scope:scope.value,status:$('directoryStatus').value,sort:$('directorySort').value,query:$('directorySearch').value});
 const pages=Math.max(1,Math.ceil(list.length/pageSize));directoryPage=Math.min(directoryPage,pages-1);
 const start=directoryPage*pageSize,shown=list.slice(start,start+pageSize);
 $('directoryCount').textContent=list.length?shown.length+' of '+list.length+' matching records':'No matching records';
 $('directoryPage').textContent='Page '+(directoryPage+1)+' of '+pages;$('directoryPrev').disabled=directoryPage===0;$('directoryNext').disabled=directoryPage>=pages-1;
 $('directoryRows').replaceChildren(...shown.map(u=>{const tr=document.createElement('tr'); for(const v of [u.id,u.name,u.role,u.classes||u.cls||u.classOrDept,u.email,u.phone,u.on?'Active':'Inactive']){const td=document.createElement('td');td.textContent=v??'';tr.append(td);}const td=document.createElement('td'), b=document.createElement('button');b.type='button';b.textContent='Edit';b.onclick=async()=>{try{if(u.role!=='STUDENT'){openManagedUser(u.id);return;}await openStudentManager(u.id);}catch(e){say(e.message);}};td.append(b);tr.append(td);return tr;}));
}
function filterDirectory(){directoryPage=0;renderDirectory();}
for(const id of ['directoryRole','directoryClass','directoryStatus','directorySort'])$(id).onchange=filterDirectory;
$('directorySearch').oninput=debounce(filterDirectory);$('directoryFilter').onsubmit=e=>e.preventDefault();
$('directoryPrev').onclick=()=>{directoryPage--;renderDirectory();};$('directoryNext').onclick=()=>{directoryPage++;renderDirectory();};
$('directoryRefresh').onclick=run(async()=>{await pickers({fresh:true});renderDirectory();return 'Directory refreshed';});
// Do not strand a modal with empty dropdowns when the initial background sync failed.
const directoryDialogs=new Set(['m-directory','m-manage-users','m-perms','m-reset','m-classes','m-override','m-user']);
async function ensureDirectory(dialog){
 if(role!=='ADMIN'||!directoryDialogs.has(dialog.id))return;
 const old=dialog.querySelector('.directory-recovery');old?.remove();
 try{
  if(!directoryReady)await pickers({fresh:true});
  else if(pendingDirectory){const value=pendingDirectory;pendingDirectory=null;await pickers({snapshot:value,ifChanged:true});}
  if(dialog.id==='m-directory')renderDirectory();
  if(dialog.id==='m-manage-users')renderManagedUsers();
 }catch(e){
  if(!dialog.open)return;
  const box=document.createElement('section'),message=document.createElement('p'),button=document.createElement('button');
  box.className='directory-recovery';message.textContent=e.message;message.setAttribute('role','status');button.type='button';button.textContent='Retry loading choices';button.onclick=()=>ensureDirectory(dialog);box.append(message,button);dialog.prepend(box);
 }
}
document.addEventListener('click',e=>{
 const opener=e.target.closest?.('[data-open]');if(opener&&directoryDialogs.has(opener.dataset.open))queueMicrotask(()=>{const d=$(opener.dataset.open);if(d.open)ensureDirectory(d);});
});
for(const id of directoryDialogs)$(id).addEventListener('close',()=>{if(pendingDirectory&&!document.querySelector('dialog[open]')&&!hasUnsavedRoll()){const value=pendingDirectory;pendingDirectory=null;pickers({snapshot:value,ifChanged:true}).catch(()=>{});}});
function refreshClassManager(){const s=$('classExisting'),keep=s.value;s.replaceChildren(new Option('New class',''),...directoryClasses.map(c=>new Option(c,c)));s.value=directoryClasses.includes(keep)?keep:'';$('className').value=s.value;$('classExisting').onchange();}
$('classExisting').onchange=()=>{$('className').value=$('classExisting').value;const edit=!!$('classExisting').value;$('classDelete').disabled=$('classDelete').hidden=!edit;$('className').disabled=false;$('className').placeholder='Class or section';$('classManager').querySelector('button').textContent=edit?'Rename class':'Add class';};
async function changeClass(operation){if(role!=='ADMIN')throw Error('Admin only');const oldName=$('classExisting').value,name=$('className').value.trim();if(operation!=='delete'&&!name)throw Error('Enter class name');if(operation!=='delete'&&directoryClasses.some(c=>c.toLowerCase()===name.toLowerCase()&&c!==oldName))throw Error('Class already exists');await api('classManage',{operation,oldName,name});$('classExisting').value='';$('classExisting').onchange();let message='Class list updated successfully';try{await pickers();}catch{message+=' — refresh the directory manually.';}$('classMessage').textContent='';return message;}
$('classManager').onsubmit=run(()=>{return changeClass($('classExisting').value?'update':'add');});
$('classDelete').onclick=run(async()=>{if($('classExisting').value&&await ask('Delete this class?'))await changeClass('delete');});

async function loadAdmissionClasses(cached){const sel=$('admissionClass'),keep=sel.value;const list=cached??await api('admissionClasses');sel.replaceChildren(uiOption('Choose class',''),...list.map(c=>new Option(c,c)));sel.value=list.includes(keep)?keep:'';}
async function prepareAdmissionChoices(){
 $('registrationRetry').hidden=true;$('registerStudentButton').disabled=true;
 try{await loadAdmissionClasses();$('registerStudentButton').disabled=false;$('registrationMessage').textContent='';}
 catch(e){$('registrationMessage').textContent=e.message;$('registrationRetry').hidden=false;}
}
$('registrationRetry').onclick=prepareAdmissionChoices;
$('admissionTile').addEventListener('click',async e=>{
 if(!signedInUser?.perms?.institution?.modules?.admission_call)return;
 e.preventDefault();e.stopImmediatePropagation();
 const b=$('admissionTile');if(b.disabled)return;b.disabled=true;
 try{
  const [ui,o]=await Promise.all([import('./admission-form.js?v=pending1'),api('institution',{op:'staffOptions'})]);
  if(!o.choices.length)throw Error('No eligible class. Check the class assignment.');
  const d=ui.sheet('Student Admission Form');
  ui.application(d,{id:'staff'},{...o,allowPendingSamagra:role==='ADMIN'&&signedInUser.accountRole!=='DEVELOPER'&&!signedInUser.supportView323},async(_,data)=>{
   const response=await api('admitStudent',{sssm:data.samagra,classes:data.cls,form319:data});
   dispatchEvent(new CustomEvent('applicationreceived'));return response;
  });
 }catch(err){$('msg').textContent=err.message;}finally{b.disabled=false;}
},true);
$('admissionTile').addEventListener('click',async()=>{
 const f=$('pupil');f.reset();f.elements.sssm.readOnly=false;delete f.dataset.editId;
 $('registrationTitle').textContent='Student Admission Form';$('registerStudentButton').textContent='Submit admission';$('registrationMessage').textContent='';
 $('admissionSession').textContent=signedInUser?.academicSession||'';
 f.elements.enrollmentDate.value=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()); updateAdmissionProgress();
 await prepareAdmissionChoices();
});
$('pupil').onsubmit=async e=>{
 e.preventDefault();const f=e.currentTarget,b=$('registerStudentButton'),m=$('registrationMessage');if(b.disabled)return;b.disabled=true;m.textContent='';clearReceipt(f);
 try{const data=await withPhoto(f);data.userId=data.sssm;data.edit=!!f.dataset.editId;const clean=normalizeAdmission(data),issues=admissionAdvice(clean);if(issues.length)throw Error(issues[0]);const result=await api('admitStudent',clean);f.reset();delete f.dataset.editId;f.elements.sssm.readOnly=false;$('registrationTitle').textContent='Student Admission Form';b.textContent='Submit admission';f.elements.enrollmentDate.value=schoolDate();updateAdmissionProgress();$('roll').hidden=true;let message=result?.applicationNo?'Application sent for review · '+result.applicationNo:clean.edit?'Student information updated successfully':'Student registered successfully';try{await pickers();}catch(err){message+=' — refresh attendance list manually.';}receipt(f,message);}catch(err){m.textContent='';receipt(f,err.message,'error');}finally{b.disabled=false;}
};

const genderChoices=['','Female','Male','Other','Prefer not to say']
function genderSelect(){
 const select=document.createElement('select');select.name='gender'
 for(const value of genderChoices)select.append(new Option(value||'Not recorded',value))
 return select
}
for(const parent of [$('user'),$('manageUserForm').querySelector('[data-user-fields="details"]'),$('pupil')]){
 if(!parent||parent.querySelector('[name=gender]'))continue
 const label=document.createElement('label');label.textContent='Gender';label.append(genderSelect())
 const anchor=parent.querySelector('[name=name]')
 if(anchor)(anchor.closest('label')||anchor).after(label)
}
let managedTask='';
function renderManagedUsers(preferred){
 const sel=$('manageSelect'),keep=preferred??sel.value,roleSel=$('manageRole'),oldRole=roleSel.value;
 const staff=directoryUsers.filter(u=>u.role!=='STUDENT'&&(u.role!=='ADMIN'||u.id===signedInUser?.userId||signedInUser?.perms?.institution?.developer===true||signedInUser?.perms?.institution?.superAdmin===true)),roles=[...new Set(staff.map(u=>u.role))].sort();
 roleSel.replaceChildren(new Option('All staff roles',''),...roles.map(x=>new Option(x.replaceAll('_',' '),x)));roleSel.value=roles.includes(oldRole)?oldRole:'';
 const list=recordChoices(staff,{role:roleSel.value,status:$('manageStatus').value,query:$('manageSearch').value});
 sel.replaceChildren(new Option('Select user',''),...list.map(u=>new Option(u.name+' ('+u.id+') — '+u.role,u.id)));sel.value=list.some(u=>u.id===keep)?keep:'';showManagedUser();
}
async function showManagedUser(){const u=directoryUsers.find(x=>x.id===$('manageSelect').value);$('manageActions').hidden=!u;$('manageUserForm').hidden=true;managedTask='';$('manageSummary').textContent=u?`${u.name} • ${u.role} • ${u.on?'Active':'Inactive'} • ${u.phone||''}`:'';const img=$('managePhoto');img.hidden=!u?.photo;if(u?.photo)img.src=u.photo;else img.removeAttribute('src');$('manageMessage').textContent='';if(u?.hasPhoto&&!u.photo&&$('m-manage-users').open){try{const r=await api('staffPhoto',{userId:u.id},{fresh:true});if($('manageSelect').value===u.id&&r.photo){img.src=r.photo;img.hidden=false;}}catch{/* photo is optional */}}}
function openManagedUser(id){$('manageSearch').value='';$('manageRole').value='';$('manageStatus').value='';$('m-manage-users').showModal();renderManagedUsers(id);}
$('manageSearch').oninput=debounce(()=>renderManagedUsers());$('manageRole').onchange=()=>renderManagedUsers();$('manageStatus').onchange=()=>renderManagedUsers();$('manageSelect').onchange=showManagedUser;
$('user').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button'),m=$('userCreateMessage');if(b.disabled)return;b.disabled=true;m.textContent='';clearReceipt(f);try{const data=await withPhoto(f);const result=await api('saveUser',{...data,mode:'create'});f.reset();let message=String(result);try{await pickers();}catch(err){message+=' — refresh directory manually.';}receipt(f,message);}catch(err){m.textContent='';receipt(f,err.message,'error');}finally{b.disabled=false;}};
for(const b of document.querySelectorAll('[data-user-task]'))b.onclick=async()=>{const u=directoryUsers.find(x=>x.id===$('manageSelect').value);if(!u)return;const task=b.dataset.userTask;const m=$('manageMessage');m.textContent='';if(task==='permissions'||task==='device'){const f=$(task==='permissions'?'perms':'reset');if(task==='permissions'){$('permSearch').value='';$('permSearch').oninput();}f.elements.userId.value=u.id;$(task==='permissions'?'m-perms':'m-reset').showModal();if(task==='permissions')f.elements.userId.dispatchEvent(new Event('change'));return;}managedTask=task;const f=$('manageUserForm');f.reset();for(const field of f.querySelectorAll('[data-user-fields]')){field.hidden=field.dataset.userFields!==task;field.disabled=field.hidden;}for(const [k,v] of Object.entries({name:u.name,gender:u.gender,email:u.email,phone:u.phone,role:u.role,active:u.on?'TRUE':'FALSE'}))f.elements[k].value=v??'';f.elements.classes.replaceChildren(...directoryClasses.map(c=>new Option(c,c,false,String(u.classes||'').split(',').map(x=>x.trim()).includes(c))));$('manageTaskTitle').textContent=b.textContent;f.hidden=false;};
$('manageUserForm').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button'),m=$('manageMessage'),id=$('manageSelect').value,task=managedTask;if(b.disabled||!id||!task)return;b.disabled=true;m.textContent='';clearReceipt(f);try{const data=await withPhoto(f);if(task==='password'&&data.password!==data.confirmPassword)throw Error('Passwords do not match');delete data.confirmPassword;const result=await api('saveUser',{...data,userId:id,mode:'update',task});f.reset();f.hidden=true;let message=String(result);try{await pickers();renderManagedUsers(id);}catch(err){message+=' — refresh directory manually.';}receipt(f,message);}catch(err){m.textContent='';receipt(f,err.message,'error');}finally{b.disabled=false;}};

function updateAdmissionProgress(){const f=$('pupil'),required=[...f.querySelectorAll('[required]')],count=required.filter(x=>String(x.value).trim()&&x.validity.valid).length,issues=admissionAdvice(form(f));$('admissionProgress').textContent=count+' of '+required.length+' required fields complete'+(issues.length?' · '+issues[0]:count===required.length?' · Ready to register':'');}
$('pupil').addEventListener('input',updateAdmissionProgress);
$('m-pupil').addEventListener('close',()=>{$('pupil').reset();delete $('pupil').dataset.editId;});

const studentGroups={photo:['photoFile'],personal:['name','dob','gender','bloodGroup'],contact:['father','mother','phone','email','address'],school:['enrollment','enrollmentDate','sssm','pen','apaar'],sensitive:['aadhaar','health','category','caste','casteCertificate','domicileCertificate','bank','ifsc']};
const studentLabels={gender:'Gender',photo:'Photograph',personal:'Personal information',contact:'Parents and contact',school:'School records',sensitive:'Sensitive information',name:'Student name',dob:'Date of birth',bloodGroup:'Blood group',father:'Father name',mother:'Mother name',phone:'Parent mobile',email:'Email',address:'Address',enrollment:'Enrollment number',enrollmentDate:'Admission date',roll:'Roll number',sssm:'Samagra ID',pen:'PEN',apaar:'APAAR',aadhaar:'Aadhaar',health:'Health information',category:'Category',caste:'Caste',casteCertificate:'Caste certificate number',domicileCertificate:'Domicile certificate number',bank:'Bank account',ifsc:'IFSC',photoFile:'Upload photograph'};
let studentDirectory=[],studentRecord=null,studentTask='';
function studentFilter(){const c=$('studentManageClass').value,q=$('studentManageSearch').value.toLowerCase(),sel=$('studentManageSelect'),old=sel.value;sel.replaceChildren(new Option('Select student',''),...studentDirectory.filter(x=>(!c||x.cls===c)&&matchesText(q,x.id,x.name)).map(x=>new Option(x.name+' ('+x.id+')',x.id)));sel.value=old;if(!sel.value)clearStudentSelection();}
let studentDetailSeq=0;
function clearStudentSelection(){studentDetailSeq++;studentRecord=null;$('studentManageActions').hidden=true;$('studentPatchForm').hidden=true;$('studentAdminForm').hidden=true;}
let studentRetryMode='list',studentPreferred='';
async function loadStudentChoices(id=studentPreferred){
 studentRetryMode='list';$('studentManageRetry').hidden=true;
 try{
  studentDirectory=await api('studentList');const old=$('studentManageClass').value,classes=[...new Set(studentDirectory.map(x=>x.cls))].sort((a,b)=>a.localeCompare(b,'en-IN',{numeric:true}));
  $('studentManageClass').replaceChildren(new Option('All permitted classes',''),...classes.map(c=>new Option(c,c)));$('studentManageClass').value=classes.includes(old)?old:'';
  studentFilter();$('studentManageMessage').textContent='';if(id){$('studentManageSelect').value=id;await selectStudent();}
 }catch(e){$('studentManageMessage').textContent=e.message;$('studentManageRetry').textContent='Retry loading students';$('studentManageRetry').hidden=false;}
}
async function openStudentManager(id){$('m-student-manage').showModal();if(id)$('studentManageClass').value='';clearStudentSelection();$('studentManageSelect').value='';$('studentManageSearch').value='';$('studentManageMessage').textContent='';studentPreferred=id||'';await loadStudentChoices();}
addEventListener('schoolreport',async e=>{
 const {id,month}=e.detail||{};
 if(!signedInUser||!allowedTabs(role,signedInUser.perms).reports||!id||!month)return;
 try{
  await pickers({fresh:true});
  const own=id===signedInUser.userId;
  if(!own&&!reportUsers.some(p=>p.id===id))throw Error('Report unavailable for this account.');
  dispatchEvent(new CustomEvent('portalnavigate',{detail:'reports'}));
  if($('report').closest('[data-panel]').hidden)return;
  $('reportType').value='monthly';$('reportType').onchange();$('report').elements.month.value=month;
  $('reportCategory').value='';$('reportClass').value='';$('reportSearch').value='';renderReportUsers();
  $('reportUser').value=id;
  if(!own&&$('reportUser').value!==id)throw Error('Select the report user again.');
  $('report').requestSubmit();
 }catch(err){say(err.message);}
});
// UI search only opens records already supplied in the current authorized snapshot.
addEventListener('liquidrecordopen',async e=>{
 const v=e.detail||{},data=currentSnapshot();
 if(!signedInUser||!v.id)return;if(!data){say('Refresh school data before opening a profile.');return;}if(v.kind==='student'&&!data.studentList?.some(x=>x.id===v.id)){say('Refresh the student list or check your permission.');return;}
 if(v.kind==='student'&&$('studentManageTile').hidden){say('Student profile access is unavailable.');return;}
 if(v.kind==='student'&&!$('studentManageTile').hidden&&(canEditProfiles()||canPrintCards())&&data.studentList?.some(x=>x.id===v.id)){openStudentManager(v.id).catch(err=>say(err.message));return;}
 const manage=document.querySelector('#admin [data-open="m-manage-users"]');
 if(v.kind==='staff'&&role==='ADMIN'&&allowedTabs(role,signedInUser.perms||{}).office&&manage&&!manage.hidden&&data.directory?.users?.some(x=>x.id===v.id&&x.role!=='STUDENT')){
  if(hasUnsavedRoll()){say('Finish or submit the current roll call before switching classes.');return;}
  try{await pickers({snapshot:data,ifChanged:true});if(currentSnapshot()===data&&!manage.hidden)openManagedUser(v.id);}catch(err){say(err.message);}return;
 }
 if(v.kind==='class'&&allowedTabs(role,signedInUser.perms||{}).class&&Object.hasOwn(data.rosters||{},v.id)){
  if(hasUnsavedRoll()){say('Finish or submit the current roll call before switching classes.');return;}
  const btn=document.querySelector('[data-panel="home"] [data-tab="class"]'),sel=$('load').elements.cls;
  if(btn&&!btn.hidden&&[...sel.options].some(o=>o.value===v.id)){btn.click();if(!$('teacher').closest('[data-panel]').hidden){sel.value=v.id;$('load').requestSubmit();}}
 }

});
$('studentManageTile').onclick=()=>openStudentManager();$('studentManageClass').onchange=studentFilter;$('studentManageSearch').oninput=debounce(studentFilter);
$('studentManageRetry').onclick=()=>studentRetryMode==='detail'?selectStudent():loadStudentChoices();
async function selectStudent(){studentRetryMode='detail';$('studentManageRetry').hidden=true;$('studentManageMessage').textContent='';clearStudentSelection();const id=$('studentManageSelect').value;if(!id)return;const seq=studentDetailSeq;try{const data=canEditProfiles()?await api('studentDetail',{userId:id}):{data:{},sensitive:false};if(seq!==studentDetailSeq||$('studentManageSelect').value!==id||!$('m-student-manage').open)return;studentRecord=data;const a=$('studentManageActions');a.replaceChildren();$('studentAdminForm').hidden=true;for(const task of (canEditProfiles()?Object.keys(studentGroups).filter(t=>!schoolPc||['contact','personal'].includes(t)):[])){if(task==='sensitive'&&!studentRecord.sensitive)continue;const b=document.createElement('button');b.type='button';b.className='tile';b.textContent=studentLabels[task];b.onclick=()=>editStudentGroup(task);a.append(b);}if(role==='ADMIN'&&signedInUser?.perms?.institution?.modules?.students!==false){const b=document.createElement('button');b.type='button';b.className='tile';b.textContent='Class / active status';b.onclick=()=>{const f=$('studentAdminForm');$('studentPatchForm').hidden=true;f.elements.classes.replaceChildren(...directoryClasses.map(c=>new Option(c,c)));f.elements.classes.value=studentRecord.data.classes;f.elements.active.value=studentRecord.data.active===false?'FALSE':'TRUE';f.elements.reason.value='';f.hidden=false;};a.append(b);}if(canPrintCards()){const b=document.createElement('button');b.type='button';b.className='tile';b.textContent='Print ID card';b.onclick=printStudentCard;a.append(b);
 const perms=signedInUser?.perms?.institution
 if(canPrintCards()&&perms?.modules?.communication&&perms.capabilities?.wa_docs?.includes('create')){
  const send=document.createElement('button');send.type='button';send.className='tile';send.textContent='Get ID card on WhatsApp'
  const email=send.cloneNode(false);email.textContent='Email ID card'
  email.onclick=send.onclick=async event=>{
   const email22=event.currentTarget===email
   email.disabled=send.disabled=true
   const message=$('studentManageMessage')
   try{
    const args={email22,op:'communication',part:'docs',mode:'reports',ids:['U.'+id],kind:'ID_CARD',text:'School ID card',month:schoolDate().slice(0,7),request:crypto.randomUUID()}
    if(id!==$('studentManageSelect').value)return
    const result=await api('institution',{...args,direct:true},{fresh:true})
    if(globalThis.gReportFeedback20)globalThis.gReportFeedback20(result);else message.textContent=result?.duplicate?'Already requested':'Message queued'
   }catch(err){message.textContent=err.message}finally{email.disabled=send.disabled=false}
  };a.append(send,email)
 }}a.hidden=false;}catch(e){if(seq!==studentDetailSeq||$('studentManageSelect').value!==id)return;$('studentManageMessage').textContent=e.message;$('studentManageRetry').textContent='Retry loading selected student';$('studentManageRetry').hidden=false;}}
$('studentManageSelect').onchange=selectStudent;
function editStudentGroup(task){$('studentAdminForm').hidden=true;studentTask=task;const f=$('studentPatchFields');f.replaceChildren();$('studentPatchTitle').textContent=studentLabels[task];if(task==='photo'&&studentRecord.photo){const im=document.createElement('img');im.src=studentRecord.photo;im.style.width='90px';f.append(im);}for(const k of studentGroups[task]){if(k==='sssm'&&(studentRecord.data.sssm||signedInUser.role!=='ADMIN'))continue;const l=document.createElement('label');l.textContent=studentLabels[k];if(k==='gender'){const select=genderSelect();select.value=studentRecord.data.gender||'';l.append(select);f.append(l);continue;}const i=document.createElement(k==='bloodGroup'?'select':'input');i.name=k;if(k==='caste')i.setAttribute('list','communities');if(k==='bloodGroup'){i.replaceChildren(...['','A+','A-','B+','B-','AB+','AB-','O+','O-'].map(v=>new Option(v||'Not recorded',v)));i.value=studentRecord.data[k]||'';l.append(i);f.append(l);continue;}i.type=k==='photoFile'?'file':['dob','enrollmentDate'].includes(k)?'date':k==='email'?'email':'text';if(i.type==='file'){i.accept='image/jpeg,image/png';i.required=true;}else{i.value=studentRecord.data[k]||'';i.maxLength=300;}l.append(i);f.append(l);}$('studentPatchForm').hidden=false;}
$('studentPatchForm').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');if(b.disabled)return;b.disabled=true;try{const data=await withPhoto(f);const result=await api('studentPatch',{...data,userId:$('studentManageSelect').value,task:studentTask});f.reset();$('studentPatchFields').replaceChildren();f.hidden=true;await selectStudent();receipt(f,String(result||'Student information updated successfully'));}catch(err){$('studentManageMessage').textContent=err.message;}finally{b.disabled=false;}};
async function printStudentCard(){if(!canPrintCards()||!studentRecord)return;const id=$('studentManageSelect').value;try{
 const message=await withBusy(async()=>{const record=await api('studentCard',{userId:id,format:'card317'},{fresh:true});
 if(!record.schoolInfo)throw Error('Update the school server before printing cards.');
 record.schoolInfo.logoUrl ||= logoFor();return window.printStudentIDCard(record);});say(message);
 }catch(e){say(e.message);}
}
$('studentAdminForm').onsubmit=run(async()=>{const f=$('studentAdminForm');if(!await ask('Update the selected student’s current class/status? Previous attendance will be retained.'))return;const result=await api('studentAdminUpdate',{...form(f),userId:$('studentManageSelect').value});f.reset();f.hidden=true;const selected=$('studentManageSelect').value;try{await pickers();studentDirectory=await api('studentList');studentFilter();$('studentManageSelect').value=selected;await selectStudent();}catch{}return result;});
const bulkFields=['sssm','name','classes','dob','father','mother','phone','email','address','enrollment','enrollmentDate','pen','apaar','category','caste','aadhaar','health','casteCertificate','domicileCertificate','bank','ifsc','bloodGroup'];
$('studentBulkTile').onclick=()=>{$('studentBulkResult').textContent='';$('m-student-bulk').showModal();};$('studentBulkTemplate').onclick=run(()=>platformCall('saveTemplate',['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'],120000));
$('studentBulkTemplate').textContent='Download student Excel template'
 $('studentBulkTemplate').hidden=false
 $('studentBulkTemplate').style.setProperty('display','inline-flex','important')
 $('m-student-bulk').querySelector('h3')?.after($('studentBulkTemplate'))
const sheetUpload=document.createElement('input')
sheetUpload.type='file';sheetUpload.accept='.xlsx';sheetUpload.setAttribute('aria-label','Upload student Excel workbook')
$('studentBulkTemplate').after(sheetUpload)
sheetUpload.onchange=async()=>{
 const file=sheetUpload.files[0];if(!file)return
 const field=$('studentBulkText'),msg=$('studentBulkResult')
 if(field.value.trim()){msg.textContent='Clear or submit the existing rows before importing.';sheetUpload.value='';return}
 sheetUpload.disabled=true
 try{
  const records=await readWorkbook(file,true)
  if(!records.length||records.length>25)throw Error('Upload 1–25 rows.')
  const rows=records.map((x,i)=>{
   if(JSON.stringify(Object.keys(x))!==JSON.stringify(bulkFields))throw Error('Keep the original workbook columns.')
   if(Object.values(x).some(v=>/[\r\n\t]/.test(v)))throw Error('Line breaks in row '+(i+2))
   return bulkFields.map(k=>x[k]).join('\t')
  })
  if(field.value.trim())throw Error('Rows changed during import.')
  field.value=[bulkFields.join('\t'),...rows].join('\n')
  msg.textContent=rows.length+' rows ready for registration.'
 }catch(e){msg.textContent=e.message}finally{sheetUpload.disabled=false;sheetUpload.value=''}
}
$('studentBulkForm').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');if(b.disabled)return;b.disabled=true;try{const lines=$('studentBulkText').value.replace(/\r/g,'').split('\n').filter(x=>x.trim());const header=lines.shift()||'',head=header.split('\t').map(x=>x.trim());if(head.some(x=>!bulkFields.includes(x))||new Set(head).size!==head.length)throw Error('Use the template headers');const students=lines.map(line=>{const cells=line.split('\t');if(cells.length>head.length)throw Error('Too many columns');return normalizeAdmission(Object.fromEntries(head.map((k,i)=>[k,cells[i]||''])));});if(students.length<1||students.length>25)throw Error('Submit 1–25 rows at a time.');if(!await ask('Register '+students.length+' students? Existing IDs will not be overwritten.'))return;const result=await api('studentBulk',{students});const outcome=bulkOutcome(header,lines,result);$('studentBulkText').value=outcome.retry;$('studentBulkResult').textContent=result.filter(r=>!r.ok).map(r=>'Row '+r.row+': '+r.error).join('\n');let message=outcome.message;try{await pickers();}catch{message+=' Refresh the directory manually.';}receipt(f,message,outcome.failed?'warning':'success');}catch(err){$('studentBulkResult').textContent=err.message;}finally{b.disabled=false;}};

// Accessible choice chips mirror the original multi-select, preserving FormData.
function classChoices(sel){let panel=sel.nextElementSibling;if(!panel?.classList.contains('class-choices')){panel=document.createElement('div');panel.className='class-choices';panel.setAttribute('role','group');panel.setAttribute('aria-label','Assigned classes');sel.after(panel);sel.classList.add('choice-source');}panel.replaceChildren(...[...sel.options].map(o=>{const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=o.selected;c.onchange=()=>{o.selected=c.checked;};l.append(c,document.createTextNode(o.text));return l;}));}
for(const sel of document.querySelectorAll('select[multiple][name=classes]')){new MutationObserver(()=>classChoices(sel)).observe(sel,{childList:true,subtree:true});sel.form.addEventListener('reset',()=>queueMicrotask(()=>classChoices(sel)));classChoices(sel);}

// A prior-day snapshot must not present today's attendance actions as verified.
addEventListener('syncstate',e=>{
 if(!signedInUser)return;
 if(e.detail.state==='updating'){pendingDirectory=null;directoryReady=false;}
 if(e.detail.state==='ready'&&pendingDirectory&&!reportView.busy()&&!printingReport&&!globalThis.GurukulMotion?.isScrolling()&&!document.querySelector('dialog[open]')&&!document.activeElement?.closest('form')&&$('roll').hidden){
  const value=pendingDirectory;pendingDirectory=null;pickers({snapshot:value,ifChanged:true}).catch(()=>{if(signedInUser?.snapshot===value)pendingDirectory=value;});
 }
 if(e.detail.state==='stale'||(e.detail.state==='ready'&&recommendation?.sync))renderNextAction();
 if(e.detail.state==='stale'&&!sameSchoolDay(e.detail.updatedAt)){
   for(const id of ['in','out','leaveTile'])$(id).hidden=true;
   uiText($('attendanceState'),'Refresh to load today’s attendance.');
   renderNextAction();
 }
});
// Refresh permission scope and attendance without resetting active forms.
function stableAccess319(value){
 return JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
}
addEventListener('snapshotrefresh',e=>{
 if(!signedInUser)return;
 const v=e.detail;
 const firstDirectory=!signedInUser.snapshot?.directory;
 if(v.role!==role||stableAccess319(v.permissions)!==stableAccess319(signedInUser.perms)||(role!=='ADMIN'&&!firstDirectory&&JSON.stringify(v.directory?.classes||[])!==JSON.stringify(signedInUser.snapshot?.directory?.classes||[]))){location.reload();return;}
 signedInUser.config=v.config;applyBrand(v.config?.BRAND_PROFILE);signedInUser.academicSession=v.academicSession;signedInUser.snapshot=v;
 if(v.attendance)renderAttendance(v.attendance);else renderNextAction();
 if(v.permissions?.institution?.displayOnly===true)return;
 const safeToApply=()=>!reportView.busy()&&!printingReport&&!document.querySelector('dialog[open]')&&!document.activeElement?.closest('form')&&$('roll').hidden;
 const apply=()=>{if(signedInUser?.snapshot!==v)return;if(!firstDirectory&&(!safeToApply()||globalThis.GurukulMotion?.isScrolling())){pendingDirectory=v;return;}pendingDirectory=null;pickers({snapshot:v,ifChanged:true}).catch(()=>{pendingDirectory=v;});};
 if(firstDirectory)apply();else if(safeToApply()){if(globalThis.GurukulMotion?.isScrolling())GurukulMotion.whenIdle(apply);else apply();}else pendingDirectory=v;
});

let correctionKey='';
const correction=$('override');
const selectedCorrection=()=>JSON.stringify([correction.elements.userId.value,correction.elements.date.value]);
function resetCorrection(){correctionKey='';$('saveCorrection').disabled=true;$('correctionCurrent').textContent='Load the current record before saving.';}
for(const name of ['userId','date'])correction.elements[name].addEventListener('change',resetCorrection);
function time24(value){const m=String(value||'').match(/^(\d{1,2}):(\d{2}) (AM|PM)$/);return m?String(+m[1]%12+(m[3]==='PM'?12:0)).padStart(2,'0')+':'+m[2]:'';}
$('loadCorrection').onclick=run(async()=>{
 const f=correction;if(!f.elements.userId.value||!f.elements.date.value)throw Error('Select person and date.');
 const current=await api('attendanceGet',{userId:f.elements.userId.value,date:f.elements.date.value},{fresh:true});
 correctionKey=selectedCorrection();const row=current.record||{};
 for(const opt of f.elements.status.options)opt.hidden=current.student?!['Present','Absent','Leave',...(row.Status==='Half-Day'?['Half-Day']:[])].includes(opt.value):opt.value==='Leave';
 for(const name of ['in','out']){f.elements[name].disabled=current.student;f.elements[name].parentElement.hidden=current.student;f.elements[name].value=time24(row[name==='in'?'In Time':'Out Time']);}
 f.elements.status.value=current.student?(row.Status||''):['Absent','Comp-off','Half-Day'].includes(row.Mode)?row.Mode:row['In Time']?'Present':'';
 f.elements.remarks.value=row.Remarks||'';f.elements.reason.value='';$('correctionCurrent').textContent=current.found?'Current: '+[row.Status||row.Mode,row['In Time'],row['Out Time'],row.Remarks].filter(Boolean).join(' • '):'No recorded attendance for this date.';
 $('saveCorrection').disabled=false;
});
correction.onsubmit=run(async()=>{if(correctionKey!==selectedCorrection())throw Error('Load the selected record first.');if(!await ask('Save this attendance correction?'))return;const result=await api('override',form(correction));correction.reset();resetCorrection();return result;});
$('reset').onsubmit=run(async()=>{if(!await ask('Reset this user’s registered device?'))return;return api('resetDevice',form($('reset')));});

// Remove sensitive inputs from closed dialogs; never clear a failed form while it is open.
$('m-student-manage').addEventListener('close',()=>{clearStudentSelection();$('studentPatchFields').replaceChildren();$('studentPatchForm').reset();$('studentAdminForm').reset();$('studentManageSelect').value='';$('studentManageMessage').textContent='';clearReceipt($('studentPatchForm'));});
$('m-manage-users').addEventListener('close',()=>{$('manageUserForm').reset();$('managePhoto').removeAttribute('src');$('managePhoto').hidden=true;clearReceipt($('manageUserForm'));});
$('m-created').addEventListener('close',()=>{$('created').value='';});
for(const d of document.querySelectorAll('dialog'))d.addEventListener('close',()=>d.querySelector(':scope > .operation-receipt')?.remove());
for(const f of document.querySelectorAll('form'))f.addEventListener('input',()=>clearReceipt(f));

addEventListener('admissionapproved',()=>refreshSnapshot().catch(()=>say('Refresh the student directory.')));

const warmed11=new Set()
addEventListener('institutionaccess',({detail})=>{
 const modules=detail.permissions?.modules
 if(!modules||detail.permissions.displayOnly||navigator.connection?.saveData)return
 const files=[modules.communication&&'communication.js?v=28u7',modules.admission&&'admission-form.js?v=2026.12.22',modules.terminal&&'studio.js?v=28u7']
 for(const file of files.filter(Boolean)){
  if(warmed11.has(file))continue
  warmed11.add(file)
  const link=document.createElement('link')
  link.rel='modulepreload';link.fetchPriority='low';link.href=new URL('js/'+file,document.baseURI).href
  document.head.append(link)
 }
})

;// Validate active record fields only. Password, access switches, filters and generated IDs have separate rules.
(()=>{
 const rules={manageUserForm:'',studentPatchForm:'name dob gender father mother phone email address category caste bank ifsc health bloodGroup photoFile',user:'userId name email phone staffDob staffAadhaar staffAddress photoFile gender role password',pupil:'sssm name dob category caste classes father mother grandfatherName phone email address bloodGroup health enrollmentDate photoFile gender',leave:'type reason',holiday:'date type note',override:'userId date status reason',studentAdminForm:'classes active reason',load:'cls',reset:'userId'}
 function update(f){
  if(!f||!Object.prototype.hasOwnProperty.call(rules,f.id))return
  const tv=f.id==='user'&&f.elements.tvOnly?.checked
  const keys=rules[f.id].split(' ')
  for(const e of f.elements){
   if(!e.name||!e.setCustomValidity||e.type==='hidden'||e.type==='checkbox'||e.type==='radio')continue
   if(keys.includes(e.name))e.required=!tv||['name','role','userId','password'].includes(e.name)
   if(f.id==='pupil'&&['bank','ifsc'].includes(e.name))e.required=!!(f.elements.bank.value.trim()||f.elements.ifsc.value.trim())
   if(f.id==='user'&&e.name==='classes')e.required=f.elements.role.value==='TEACHER'
   if(e.disabled||e.readOnly||e.type==='password'||e.name==='userId')continue
   const file=e.files?.[0]
   if(e.type==='file')e.setCustomValidity(file&&(!['image/jpeg','image/png'].includes(file.type)||!file.size||file.size>6291456)?'Choose a JPEG or PNG up to 6 MB.':'')
   else if(keys.includes(e.name)||['bank','ifsc','aadhaar','pen','apaar','email','phone','name','staffDob','staffAddress','staffAadhaar'].includes(e.name))e.setCustomValidity(e.value?profileIssue13_(e.name,e.value,new Date(Date.now()+19800000).toISOString().slice(0,10)):'')
  }
 }
 const pupil=document.getElementById('pupil')
 if(pupil){
  const mobile=pupil.elements.phone
  mobile.closest('label').firstChild.textContent='Guardian WhatsApp number *'
  const grandfather=document.createElement('label')
  grandfather.textContent='Grandfather’s name *'
  grandfather.append(Object.assign(document.createElement('input'),{name:'grandfatherName',maxLength:100,required:true}))
  pupil.elements.father.closest('label').after(grandfather)
  pupil.elements.bank.closest('fieldset').querySelector('legend').textContent='Bank details · leave both blank if unavailable'
  for(const e of pupil.querySelectorAll('legend,label'))for(const t of e.childNodes)if(t.nodeType===3)t.nodeValue=t.nodeValue.replace(/ \(optional[^)]*\)/i,'').replace('Optional sensitive','Sensitive')
  for(const key of ['aadhaar','pen','apaar','casteCertificate','domicileCertificate']){
   const input=pupil.elements[key];if(!input)continue
   const label=document.createElement('label'),box=document.createElement('input')
   box.type='checkbox';box.name=key+'Pending'
   label.append(box,' Not issued yet')
   input.closest('label').after(label)
   const sync=()=>{input.disabled=box.checked;input.required=!box.checked;if(box.checked){input.value='';input.setCustomValidity('')}}
   box.onchange=sync;pupil.addEventListener('reset',()=>queueMicrotask(sync));sync()
  }
 }
 for(const f of document.forms)update(f)
 for(const event of ['input','change','focusin','click','reset'])document.addEventListener(event,e=>{
  const f=e.target.form||e.target.closest?.('form')
  if(event==='reset')queueMicrotask(()=>update(f));else update(f)
 },true)
 document.addEventListener('submit',e=>{
  const f=e.target;if(!Object.prototype.hasOwnProperty.call(rules,f.id))return
  update(f)
  if(!f.reportValidity()){e.preventDefault();e.stopImmediatePropagation()}
 },true)

})();
