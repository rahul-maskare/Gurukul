import './student-id-print.js';
import { api } from './api.js';
import './teacher.js';
const $ = id => document.getElementById(id);
const say = t => $('msg').textContent = t;
const run = fn => async e => { e?.preventDefault(); say(''); try { say(await fn(e) || '');
  if (['user', 'csv', 'promote', 'pupil'].includes(e?.target?.id)) await pickers();
} catch (err) { say(err.message); } };
const form = f => { const o = {}; for (const [k, v] of new FormData(f)) o[k] = k in o ? o[k] + ',' + v : v; return o; };
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const gps = () => new Promise((ok, no) => navigator.geolocation.getCurrentPosition(
  p => ok({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
  () => no(new Error('Allow location access and try again')), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }));

$('login').onsubmit = run(async () => {
  const deviceId = localStorage.deviceId ||= crypto.randomUUID();
  const u = await api('login', { ...form($('login')), deviceId });
  localStorage.token = u.token;
  await enter(u);
});
let role = '', signedInUser = null;
let reportUsers = [], reportClasses = [];
function renderReportUsers(){
 const category=$('reportCategory'), cls=$('reportClass'), user=$('reportUser'), keep=user.value, previous=category.value, oldClass=cls.value;
 const allowed=role==='ADMIN'||!!signedInUser?.perms?.can_print_all_reports;
 const roles=[...new Set(reportUsers.map(u=>String(u.role||'').toUpperCase()).filter(Boolean))];
 category.replaceChildren(new Option('All users',''),...roles.map(r=>new Option(r.replaceAll('_',' '),r)),new Option('Other staff','OTHER_STAFF'));
 category.value=[...category.options].some(o=>o.value===previous)?previous:'';
 cls.replaceChildren(new Option('All classes',''),...reportClasses.map(c=>new Option(c,c))); cls.value=reportClasses.includes(oldClass)?oldClass:'';
 category.hidden=$('reportSearch').hidden=!allowed; cls.hidden=!allowed||category.value!=='STUDENT';
 const q=$('reportSearch').value.trim().toLowerCase();
 const list=allowed?reportUsers.filter(u=>{const r=String(u.role||'').toUpperCase(); const classes=String(u.classes||u.cls||u.classOrDept||u.Class_Or_Dept||'').split(',').map(x=>x.trim()); return (!category.value||(category.value==='OTHER_STAFF'?!['TEACHER','EMPLOYEE','STUDENT','ADMIN','PARENT'].includes(r):r===category.value))&&(cls.hidden||!cls.value||classes.includes(cls.value))&&[u.name,u.id].join(' ').toLowerCase().includes(q); }):[];
 const filtered=role==='ADMIN'||(allowed&&!!(category.value||q));
 user.replaceChildren(new Option(filtered?'Select a user':'My own sheet',''),...list.map(u=>new Option(`${u.name} (${u.id}, ${u.role})`,u.id))); user.value=list.some(u=>String(u.id)===keep)?keep:''; user.required=filtered; $('reportCount').textContent=allowed?`${list.length} users`:'';
}
$('reportCategory').onchange=()=>{$('reportClass').value='';renderReportUsers();}; $('reportClass').onchange=renderReportUsers; $('reportSearch').oninput=renderReportUsers;

async function enter(u) {
  role = u.role;
  signedInUser = u;
  for (const [k, v] of Object.entries(u.config)) if ($('config').elements[k]) $('config').elements[k].value = v;
  $('org').textContent = u.org;
  $('who').textContent = `${u.name}, ${u.branch}`;
  $('me').hidden = !u.photo;
  if (u.photo) $('me').src = u.photo;
  $('login').hidden = true;
  $('portal').hidden = false;
  $('staff').hidden = ['ADMIN','STUDENT','PARENT'].includes(u.role);
  $('admin').hidden = u.role !== 'ADMIN';
  $('pupil').hidden = !(u.role === 'ADMIN' || (u.perms?.can_admit_students === true && !u.perms.deny_admitStudent && !u.perms.deny_admissionClasses));
  $('admissionTile').hidden = $('pupil').hidden;
  $('studentManageTile').hidden=!(canEditProfiles()||canPrintCards()); $('studentBulkTile').hidden=u.role!=='ADMIN';
  dispatchEvent(new CustomEvent('signedin', { detail: u.role }));
  $('teacher').hidden = !['TEACHER', 'ADMIN'].includes(u.role)||(u.role!=='ADMIN'&&(u.perms?.can_mark_student_attendance===false||!allowed('roster')||!allowed('mark'))); for(const el of document.querySelectorAll('[data-tab=class]'))el.hidden=$('teacher').hidden; for(const el of document.querySelectorAll('[data-tab=reports]'))el.hidden=!allowed('report');
  const today = new Date().toLocaleDateString('en-CA');
  $('override').elements.date.value = today;
  $('report').elements.month.value = today.slice(0, 7);
  renderReportUsers();
  if (u.role !== 'STUDENT') await pickers();
  if(u.attendance)renderAttendance(u.attendance); else await refreshAttendance().catch(()=>{});
}
const canEditProfiles=()=>role==='ADMIN'||(role==='TEACHER'&&signedInUser?.perms?.can_edit_student_profiles===true);
const canPrintCards=()=>role==='ADMIN'||signedInUser?.perms?.can_print_student_cards===true;
const allowed = action => role==='ADMIN'||signedInUser?.perms?.['deny_'+action]!==true;
function renderAttendance(r){const checked=!!r['In Time'], ended=!!r['Out Time'], leave=['Absent','Comp-off','Half-Day','Leave'].includes(r.Mode); $('in').hidden=checked||ended||leave||!allowed('checkin'); $('out').hidden=!checked||ended||leave||!allowed('checkout'); $('leaveTile').hidden=checked||ended||leave||!allowed('leave'); $('attendanceState').textContent=ended?'Attendance completed':checked?'Checked in at '+r['In Time']:leave?'Leave recorded: '+r.Mode:'Attendance not marked today'; if($('leaveTile').hidden&&$('m-leave').open)$('m-leave').close();}
async function refreshAttendance(){if(['ADMIN','STUDENT','PARENT'].includes(role))return; try{renderAttendance(await api('status'));}catch(e){for(const id of ['in','out','leaveTile'])$(id).hidden=true;$('attendanceState').textContent='Attendance status unavailable. Refresh to retry.';throw e;}}

$('in').onclick = run(async () => { const result=await api('checkin', await gps()); renderAttendance(result.attendance); return result.message; });
$('out').onclick = run(async () => await ask('Check out now?') ? api('checkout').then(m=>{renderAttendance(m.attendance);return m.message;}) : '');
$('leave').onsubmit = run(async()=>{const result=await api('leave',form($('leave')));$('m-leave').close();$('leave').reset();renderAttendance(result.attendance);return result.message;});
for (const id of ['pupil', 'override', 'reset', 'holiday', 'config']) {
  const action = { pupil: 'admitStudent', user: 'saveUser', override: 'override', reset: 'resetDevice', holiday: 'holiday', config: 'config' }[id];
  $(id).onsubmit = run(async () => api(action, await withPhoto($(id))));
}
$('reportType').onchange=()=>{const f=$('report').elements.month;const year=$('reportType').value==='yearly';f.type=year?'number':'month';f.value=new Date().toISOString().slice(0,year?4:7);f.min=year?'2020':'';f.max=year?'2100':'';};
$('voiceLeave').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return say('Voice recognition unavailable; type your reason.');const r=new SR();r.lang='en-IN';r.onresult=e=>$('leave').elements.reason.value=e.results[0][0].transcript;r.onerror=()=>say('Voice recognition failed.');r.start();};
$('report').onsubmit = run(async () => {
  const request = form($('report'));
  const r = await api('report', request);
  const groups = new Map();
  for (const d of r.days) {
    const raw = String(d.date), m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/), n = raw.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
    const key = m ? m[1]+'-'+m[2] : n ? n[3]+'-'+n[2] : '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(d);
  }
  if (!groups.size) throw Error('No report records returned');
  const status = d => String(d.status || d.remarks || '').trim();
  const labels = ['Present','Absent','Holiday','Week Off',r.student?'Leave':'Comp-off'];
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
    return `<section class="attendance-page"><header><img src="assets/logo.webp" alt="School logo"><h1>${esc(r.org)}</h1><div>${esc(r.branch)} / ${r.student?'STUDENT':'STAFF'} RECORDS</div></header>
    <div class="report-line"><h2>Monthly attendance statement</h2><b>${esc(title)}</b></div>
    <div class="report-profile" style="height:auto;min-height:18mm;gap:3mm"><div style="min-width:0;overflow-wrap:anywhere"><strong>${esc(r.name)}</strong><div style="font-size:12px;line-height:1.3"><div>Email: ${esc(email)}</div><div>Mobile: ${esc(phone)}</div><div>Post: ${esc(post)}</div></div></div><div class="report-avatar" style="flex-shrink:0">${esc(initials)}</div></div>
    <div class="attendance-metrics">${[['Total days',days.length],...counts].map(([k,v])=>`<div><small>${esc(k)}</small><b>${v}</b></div>`).join('')}</div>
    <table><colgroup>${[15,15,12,12,26,20].map(w=>`<col style="width:${w}%">`).join('')}</colgroup><thead><tr>${['DATE','DAY','IN TIME','OUT TIME','SIGNATURE','REMARKS'].map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${days.map(d=>`<tr class="${['Holiday','Week Off'].includes(status(d))?'off':''}">${[d.date,d.day,d.in,d.out,'',d.remarks||d.status||''].map((v,i)=>`<td${i===5&&/^Absent\b/i.test(status(d))?' class="absent-remark"':''}>${esc(v??'')}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <div class="report-verify"><div><b>ATTENDANCE VERIFICATION</b><p>Reporting period: ${esc(days[0].date)} – ${esc(days.at(-1).date)}</p><p>Unrecorded dates are left blank.</p>${r.student&&r.percent!=null&&groups.size===1?`<p>Attendance: ${esc(r.percent)}%</p>`:''}</div><div class="report-stamp">Official stamp &amp; authorized signatory</div></div><footer>This is a computer-generated attendance report based on system records.<br>Subject to verification and approval by the school administration.</footer></section>`;
  }).join('');
  await Promise.all([...$('sheet').querySelectorAll('.report-avatar')].map(async avatar => {
    for (const url of photos) {
      const img = new Image();
      img.alt = 'Profile photo of ' + (r.name || 'user');
      img.referrerPolicy = 'no-referrer';
      const loaded = await new Promise(resolve => {
        const timer = setTimeout(() => resolve(false), 8000);
        img.onload = () => { clearTimeout(timer); resolve(true); };
        img.onerror = () => { clearTimeout(timer); resolve(false); };
        img.src = url;
      });
      if (loaded) { avatar.replaceChildren(img); break; }
    }
  }));
  $('print').hidden = false;
});
$('print').onclick = () => window.print();

let directoryUsers = [], directoryClasses = [];
async function pickers() {
  const { users, classes } = await api('people');
  reportUsers=(users||[]).filter(u=>u.role!=='ADMIN'); reportClasses=classes||[]; renderReportUsers();
  if(!$('pupil').hidden&&role!=='ADMIN')await loadAdmissionClasses();
  if(role === 'ADMIN'){ if(!$('pupil').hidden){const sel=$('admissionClass'),keep=sel.value;sel.replaceChildren(new Option('Choose class',''),...classes.map(c=>new Option(c,c)));sel.value=classes.includes(keep)?keep:'';} directoryUsers=users; directoryClasses=classes; renderDirectory(); refreshClassManager(); renderManagedUsers(); }
  const opt = (value, text) => new Option(text, value);
  document.querySelectorAll('[data-pick]').forEach(sel => {
    const kind = sel.dataset.pick, keep = sel.value;
    const people = users.filter(x=>(sel.form?.id!=='override'||x.role!=='ADMIN')&&(!['perms','reset'].includes(sel.form?.id)||x.role!=='STUDENT')).map(x => opt(x.id, `${x.name} (${x.id}, ${x.role.toLowerCase()}${x.on ? '' : ', inactive'})`));
    const items = kind === 'users' ? people : kind === 'classes' ? classes.map(c => opt(c, c)) : [...classes.map(c => opt(c, c)), ...people];
    sel.replaceChildren(...(sel.dataset.blank && !sel.multiple ? [opt('', sel.dataset.blank)] : []), ...items);
    if (!sel.multiple) sel.value = [...sel.options].some(o => o.value === keep) ? keep : '';
  });
}
const norm = r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k.toLowerCase().replace(/[^a-z]/g, ''), String(v).trim()]).filter(([, v]) => v !== ''));
function parseRows(raw) {
  const text = raw.replace(/^\uFEFF/, '').trim(), sep = text.split('\n')[0].includes('\t') ? '\t' : ',';
  const out = [[]];
  for (const [, quoted, plain, end] of (text + '\n').matchAll(new RegExp(`(?:"((?:[^"]|"")*)"|([^${sep}\\r\\n]*))(${sep}|\\r?\\n)`, 'g'))) {
    out.at(-1).push((quoted?.replace(/""/g, '"') ?? plain).trim());
    if (end !== sep) out.push([]);
  }
  const head = out.shift();
  return out.filter(r => r.some(Boolean)).map(r => Object.fromEntries(head.map((h, i) => [h, r[i] || ''])));
}
const loadXlsx = () => window.XLSX ? 0 : new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'),
  { src: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', onload: ok, onerror: () => no(new Error('Could not load the Excel reader. Use CSV or paste instead.')) })));
$('csv').onsubmit = run(async () => {
  const f = $('csv').elements, file = f.file.files[0];
  let rows;
  if (file && /\.xlsx?$/i.test(file.name)) {
    await loadXlsx();
    const book = XLSX.read(await file.arrayBuffer());
    rows = XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { defval: '' });
  } else rows = parseRows(file ? await file.text() : f.paste.value);
  rows = rows.map(norm);
  if (!rows.length) return 'Choose a file or paste rows first';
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
  return `${saved} imported` + (skipped.length ? `. Skipped (check ID, role and class): ${skipped.join(', ')}` : '');
});


const boxes = () => [...$('perms').querySelectorAll('[type=checkbox]')];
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
 if(p.can_admit_students&&(!p.allow_admitStudent||!p.allow_admissionClasses))notes.push('Student registration is granted but blocked by a restriction.');
 if(p.can_mark_student_attendance&&(!p.allow_roster||!p.allow_mark))notes.push('Class roll call is granted but blocked by a restriction.');
 if(p.can_print_all_reports&&!p.allow_report)notes.push('Report access is granted but reports are blocked.');
 if(p.MANUAL_REMOTE&&!p.allow_checkin)notes.push('Remote check-in is granted but check-in is blocked.');
 if(p.can_edit_student_profiles&&u.role!=='TEACHER')notes.push('Profile editing requires teacher role and assigned classes.');
 if(p.can_mark_student_attendance&&u.role!=='TEACHER')notes.push('Roll call still requires the teacher role and assigned class.');
 
 $('permAdvice').textContent=notes.join(' ')||'No conflicting settings detected. Role and class rules still apply.';
 $('permAdvice').classList.toggle('perm-warning',notes.length>0);
}
$('permSearch').oninput=()=>{const sel=$('perms').elements.userId, keep=sel.value,q=$('permSearch').value.trim().toLowerCase();const list=directoryUsers.filter(u=>u.role!=='STUDENT'&&[u.name,u.id,u.role,u.phone].join(' ').toLowerCase().includes(q));sel.replaceChildren(new Option('Choose a person',''),...list.map(u=>new Option(`${u.name} (${u.id}) — ${u.role}`,u.id)));sel.value=list.some(u=>u.id===keep)?keep:'';updatePermUI();};
$('perms').elements.userId.onchange=run(async()=>{const id=$('perms').elements.userId.value;permLoadedId='';permBaseline=null;updatePermUI();const u=directoryUsers.find(x=>x.id===id);if(!u||u.role==='ADMIN')return;const p=await api('perms',{userId:id,load:true});if($('perms').elements.userId.value!==id)return;boxes().forEach(b=>b.checked=b.name.startsWith('allow_')?p['deny_'+b.name.slice(6)]!==true:b.name==='can_mark_student_attendance'?p[b.name]!==false:p[b.name]===true);permBaseline=Object.fromEntries(boxes().map(b=>[b.name,b.checked]));permLoadedId=id;updatePermUI();});
boxes().forEach(b=>b.onchange=updatePermUI);
$('permReset').onclick=()=>{if(permBaseline)boxes().forEach(b=>b.checked=permBaseline[b.name]);updatePermUI();};
$('perms').onsubmit=run(async()=>{if(!permBaseline||permLoadedId!==$('perms').elements.userId.value||$('permSave').disabled)return;const result=await api('perms',{...form($('perms')),positivePermissions:true,access:Object.fromEntries(boxes().map(b=>[b.name,b.checked]))});permBaseline=Object.fromEntries(boxes().map(b=>[b.name,b.checked]));updatePermUI();return result;});

function ask(text) {
  const box = $('ask');
  $('question').textContent = text;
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
async function resume() {
  if (!localStorage.token) return $('m-login').showModal();
  say('');
  try {
    const u = await api('session');
    localStorage.token = u.token;
    await enter(u);
    say('');
  } catch (err) {
    if (err.message.startsWith('Session expired')) { localStorage.removeItem('token'); $('m-login').showModal(); }
    say(err.message);
  }
}
addEventListener('load', resume);

async function shrink(file) {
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
function renderDirectory(){
 if(role!=='ADMIN')return;
 const select=$('directoryRole'), previous=select.value;
 select.replaceChildren(new Option('All users',''),...[...new Set([...directoryRoles,...directoryUsers.map(u=>String(u.role).toUpperCase())])].map(r=>new Option(r.replaceAll('_',' '),r)));
 select.value=previous;
 const q=$('directorySearch').value.trim().toLowerCase();
 const list=directoryUsers.filter(u=>(!select.value||String(u.role).toUpperCase()===select.value)&&[u.id,u.name,u.role,u.classes,u.cls,u.email,u.phone].join(' ').toLowerCase().includes(q));
 $('directoryCount').textContent=`${list.length} records`;
 $('directoryRows').replaceChildren(...list.map(u=>{const tr=document.createElement('tr'); for(const v of [u.id,u.name,u.role,u.classes||u.cls||u.classOrDept,u.email,u.phone,u.on?'Active':'Inactive']){const td=document.createElement('td');td.textContent=v??'';tr.append(td);}const td=document.createElement('td'), b=document.createElement('button');b.type='button';b.textContent='Edit';b.onclick=async()=>{try{if(u.role!=='STUDENT'){$('m-directory').close();openManagedUser(u.id);return;}$('m-directory').close();await openStudentManager(u.id);return;const record=await api('admissionGet',{userId:u.id});const f=$(u.role==='STUDENT'?'pupil':'user');f.reset();for(const [k,v] of Object.entries({userId:u.id,name:u.name,role:u.role,email:u.email,phone:u.phone}))if(f.elements[k])f.elements[k].value=v??'';const assigned=String(u.classes||u.cls||'').split(',').map(x=>x.trim());for(const o of f.elements.classes.options)o.selected=assigned.includes(o.value);if(record){f.dataset.editId=u.id;f.elements.userId.readOnly=true;$('registrationTitle').textContent='Edit student';$('registerStudentButton').textContent='Save changes';$('registrationMessage').textContent='';$('admissionSession').textContent=signedInUser?.academicSession||'';await loadAdmissionClasses();f.elements.classes.value=record.classes;const map={father:'Father',mother:'Mother',phone:'Phone',dob:'DOB',sssm:'Samagra',ifsc:'IFSC',bank:'BankAccount',enrollment:'Enrollment',enrollmentDate:'EnrollmentDate',roll:'Roll',pen:'PEN',apaar:'APAAR',address:'Address',caste:'Caste'};for(const [k,v] of Object.entries(map))if(f.elements[k])f.elements[k].value=record.profile[v]|| (k==='phone'?record.phone:'')||'';updateAdmissionProgress();} $('m-directory').close();$(u.role==='STUDENT'?'m-pupil':'m-user').showModal();}catch(e){say(e.message);}};td.append(b);tr.append(td);return tr;}));
}
$('directoryRole').onchange=renderDirectory;$('directorySearch').oninput=renderDirectory;$('directoryFilter').onsubmit=e=>e.preventDefault();$('directoryRefresh').onclick=run(async()=>{await pickers();return 'Directory refreshed';});$('m-directory').addEventListener('toggle',e=>{if(e.newState==='open'&&role==='ADMIN')pickers().catch(err=>say(err.message));});
function refreshClassManager(){const s=$('classExisting'),keep=s.value;s.replaceChildren(new Option('New class',''),...directoryClasses.map(c=>new Option(c,c)));s.value=directoryClasses.includes(keep)?keep:'';$('className').value=s.value;$('classDelete').disabled=true;$('className').disabled=!!s.value;}
$('classExisting').onchange=()=>{$('className').value=$('classExisting').value;$('classDelete').disabled=true;$('className').disabled=!!$('classExisting').value;};
async function changeClass(operation){if(role!=='ADMIN')throw Error('Admin only');const oldName=$('classExisting').value,name=$('className').value.trim();if(operation!=='delete'&&!name)throw Error('Enter class name');if(operation!=='delete'&&directoryClasses.some(c=>c.toLowerCase()===name.toLowerCase()&&c!==oldName))throw Error('Class already exists');await api('classManage',{operation,oldName,name});await pickers();$('classMessage').textContent='Class list updated.';}
$('classManager').onsubmit=run(()=>{if($('classExisting').value)throw Error('Existing class names are protected. Select New class.');return changeClass('add');});
$('classDelete').onclick=run(async()=>{if($('classExisting').value&&await ask('Delete this class?'))await changeClass('delete');});

async function loadAdmissionClasses(){const sel=$('admissionClass'),keep=sel.value;const list=await api('admissionClasses');sel.replaceChildren(new Option('Choose class',''),...list.map(c=>new Option(c,c)));sel.value=list.includes(keep)?keep:'';}
$('admissionTile').addEventListener('click',async()=>{
 const f=$('pupil');f.reset();f.elements.userId.readOnly=false;delete f.dataset.editId;
 $('registrationTitle').textContent='Student Registration';$('registerStudentButton').textContent='Register student';$('registrationMessage').textContent='';
 $('admissionSession').textContent=signedInUser?.academicSession||'';
 f.elements.enrollmentDate.value=new Date().toLocaleDateString('en-CA'); updateAdmissionProgress();
 $('registerStudentButton').disabled=true;
 try{if(role!=='ADMIN')await loadAdmissionClasses();$('registerStudentButton').disabled=false;}catch(e){$('registrationMessage').textContent=e.message;}
});
$('pupil').onsubmit=async e=>{
 e.preventDefault();const f=e.currentTarget,b=$('registerStudentButton'),m=$('registrationMessage');if(b.disabled)return;b.disabled=true;m.textContent='';
 try{const data=await withPhoto(f);data.edit=!!f.dataset.editId;const result=await api('admitStudent',data);m.textContent=result;say(result);f.reset();delete f.dataset.editId;f.elements.userId.readOnly=false;$('registrationTitle').textContent='Student Registration';b.textContent='Register student';$('roll').hidden=true;try{await pickers();}catch(err){m.textContent=result+' — refresh attendance list manually.';}}catch(err){m.textContent=err.message;}finally{b.disabled=false;}
};

let managedTask='';
function renderManagedUsers(preferred){const sel=$('manageSelect'),keep=preferred??sel.value,q=$('manageSearch').value.toLowerCase().trim();const list=directoryUsers.filter(u=>u.role!=='STUDENT'&&[u.id,u.name,u.role,u.phone].join(' ').toLowerCase().includes(q));sel.replaceChildren(new Option('Select user',''),...list.map(u=>new Option(`${u.name} (${u.id}) — ${u.role}`,u.id)));sel.value=list.some(u=>u.id===keep)?keep:'';showManagedUser();}
function showManagedUser(){const u=directoryUsers.find(x=>x.id===$('manageSelect').value);$('manageActions').hidden=!u;$('manageUserForm').hidden=true;managedTask='';$('manageSummary').textContent=u?`${u.name} • ${u.role} • ${u.on?'Active':'Inactive'} • ${u.phone||''}`:'';const img=$('managePhoto');img.hidden=!u?.photo;if(u?.photo)img.src=u.photo;else img.removeAttribute('src');$('manageMessage').textContent='';}
function openManagedUser(id){$('manageSearch').value='';renderManagedUsers(id);$('m-manage-users').showModal();}
$('manageSearch').oninput=()=>renderManagedUsers();$('manageSelect').onchange=showManagedUser;
$('user').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button'),m=$('userCreateMessage');if(b.disabled)return;b.disabled=true;m.textContent='';try{const data=await withPhoto(f);const result=await api('saveUser',{...data,mode:'create'});f.reset();m.textContent=result;try{await pickers();}catch(err){m.textContent=result+' — refresh directory manually.';}}catch(err){m.textContent=err.message;}finally{b.disabled=false;}};
for(const b of document.querySelectorAll('[data-user-task]'))b.onclick=async()=>{const u=directoryUsers.find(x=>x.id===$('manageSelect').value);if(!u)return;const task=b.dataset.userTask;const m=$('manageMessage');m.textContent='';if(task==='permissions'||task==='device'){const f=$(task==='permissions'?'perms':'reset');if(task==='permissions'){$('permSearch').value='';$('permSearch').oninput();}f.elements.userId.value=u.id;$('m-manage-users').close();$(task==='permissions'?'m-perms':'m-reset').showModal();if(task==='permissions')f.elements.userId.dispatchEvent(new Event('change'));return;}managedTask=task;const f=$('manageUserForm');f.reset();for(const field of f.querySelectorAll('[data-user-fields]')){field.hidden=field.dataset.userFields!==task;field.disabled=field.hidden;}for(const [k,v] of Object.entries({name:u.name,email:u.email,phone:u.phone,role:u.role,active:u.on?'TRUE':'FALSE'}))f.elements[k].value=v??'';f.elements.classes.replaceChildren(...directoryClasses.map(c=>new Option(c,c,false,String(u.classes||'').split(',').map(x=>x.trim()).includes(c))));$('manageTaskTitle').textContent=b.textContent;f.hidden=false;};
$('manageUserForm').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button'),m=$('manageMessage'),id=$('manageSelect').value,task=managedTask;if(b.disabled||!id||!task)return;b.disabled=true;m.textContent='';try{const data=await withPhoto(f);if(task==='password'&&data.password!==data.confirmPassword)throw Error('Passwords do not match');delete data.confirmPassword;const result=await api('saveUser',{...data,userId:id,mode:'update',task});f.reset();f.hidden=true;try{await pickers();renderManagedUsers(id);}catch(err){m.textContent=result+' — refresh directory manually.';return;}m.textContent=result;}catch(err){m.textContent=err.message;}finally{b.disabled=false;}};

function updateAdmissionProgress(){const f=$('pupil'), required=[...f.querySelectorAll('[required]')], count=required.filter(x=>x.value.trim()&&x.validity.valid).length;$('admissionProgress').textContent=`${count} of ${required.length} required fields complete`; }
$('pupil').addEventListener('input',updateAdmissionProgress);
$('m-pupil').addEventListener('close',()=>{$('pupil').reset();delete $('pupil').dataset.editId;});

const studentGroups={photo:['photoFile'],personal:['name','dob','bloodGroup'],contact:['father','mother','phone','email','address'],school:['enrollment','enrollmentDate','roll','sssm','pen','apaar'],sensitive:['aadhaar','health','caste','casteCertificate','domicileCertificate','bank','ifsc']};
const studentLabels={photo:'Photograph',personal:'Personal information',contact:'Parents and contact',school:'School records',sensitive:'Sensitive information',name:'Student name',dob:'Date of birth',bloodGroup:'Blood group',father:'Father name',mother:'Mother name',phone:'Parent mobile',email:'Email',address:'Address',enrollment:'Enrollment number',enrollmentDate:'Admission date',roll:'Roll number',sssm:'Samagra ID',pen:'PEN',apaar:'APAAR',aadhaar:'Aadhaar',health:'Health information',caste:'Caste',casteCertificate:'Caste certificate number',domicileCertificate:'Domicile certificate number',bank:'Bank account',ifsc:'IFSC',photoFile:'Upload photograph'};
let studentDirectory=[],studentRecord=null,studentTask='';
function studentFilter(){const c=$('studentManageClass').value,q=$('studentManageSearch').value.toLowerCase(),sel=$('studentManageSelect'),old=sel.value;sel.replaceChildren(new Option('Select student',''),...studentDirectory.filter(x=>(!c||x.cls===c)&&[x.id,x.name].join(' ').toLowerCase().includes(q)).map(x=>new Option(x.name+' ('+x.id+')',x.id)));sel.value=old;clearStudentSelection();}
function clearStudentSelection(){studentRecord=null;$('studentManageActions').hidden=true;$('studentPatchForm').hidden=true;}
async function openStudentManager(id){$('m-student-manage').showModal();clearStudentSelection();$('studentManageMessage').textContent='';try{studentDirectory=await api('studentList');$('studentManageClass').replaceChildren(new Option('All permitted classes',''),...[...new Set(studentDirectory.map(x=>x.cls))].map(c=>new Option(c,c)));$('studentManageSearch').value='';studentFilter();if(id){$('studentManageSelect').value=id;await selectStudent();}}catch(e){$('studentManageMessage').textContent=e.message;}}
$('studentManageTile').onclick=()=>openStudentManager();$('studentManageClass').onchange=studentFilter;$('studentManageSearch').oninput=studentFilter;
async function selectStudent(){clearStudentSelection();const id=$('studentManageSelect').value;if(!id)return;try{studentRecord=canEditProfiles()?await api('studentDetail',{userId:id}):{data:{},sensitive:false};const a=$('studentManageActions');a.replaceChildren();for(const task of (canEditProfiles()?Object.keys(studentGroups):[])){if(task==='sensitive'&&!studentRecord.sensitive)continue;const b=document.createElement('button');b.type='button';b.className='tile';b.textContent=studentLabels[task];b.onclick=()=>editStudentGroup(task);a.append(b);}if(canPrintCards()){const b=document.createElement('button');b.type='button';b.className='tile';b.textContent='Print ID card';b.onclick=printStudentCard;a.append(b);}a.hidden=false;}catch(e){$('studentManageMessage').textContent=e.message;}}
$('studentManageSelect').onchange=selectStudent;
function editStudentGroup(task){studentTask=task;const f=$('studentPatchFields');f.replaceChildren();$('studentPatchTitle').textContent=studentLabels[task];if(task==='photo'&&studentRecord.photo){const im=document.createElement('img');im.src=studentRecord.photo;im.style.width='90px';f.append(im);}for(const k of studentGroups[task]){const l=document.createElement('label');l.textContent=studentLabels[k];const i=document.createElement(k==='bloodGroup'?'select':'input');i.name=k;if(k==='bloodGroup'){i.replaceChildren(...['','A+','A-','B+','B-','AB+','AB-','O+','O-'].map(v=>new Option(v||'Not recorded',v)));i.value=studentRecord.data[k]||'';l.append(i);f.append(l);continue;}i.type=k==='photoFile'?'file':['dob','enrollmentDate'].includes(k)?'date':k==='email'?'email':'text';if(i.type==='file'){i.accept='image/jpeg,image/png';i.required=true;}else{i.value=studentRecord.data[k]||'';i.maxLength=300;}l.append(i);f.append(l);}$('studentPatchForm').hidden=false;}
$('studentPatchForm').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');if(b.disabled)return;b.disabled=true;try{const data=await withPhoto(f);await api('studentPatch',{...data,userId:$('studentManageSelect').value,task:studentTask});$('m-student-manage').close();clearStudentSelection();say('Student information updated');}catch(err){$('studentManageMessage').textContent=err.message;}finally{b.disabled=false;}};
async function printStudentCard(){if(!canPrintCards()||!studentRecord)return;const id=$('studentManageSelect').value;const w=window.open('','_blank','width=420,height=650');if(!w){say('Allow popups to print');return;}w.opener=null;try{const record=await api('studentCard',{userId:id});const t=record.data,c=signedInUser.config||{};const data={school:{name:c.ID_CARD_NAME||'GURUKUL SCHOOL',motto:c.ID_CARD_MOTTO||'A home of quality & morality',logoUrl:new URL('../assets/logo.webp',import.meta.url).href,principalSignatureUrl:c.ID_CARD_SIGNATURE_URL||''},student:{studentId:id,fullName:t.name,fatherName:t.father,dateOfBirth:t.dob,bloodGroup:t.bloodGroup,phone:t.phone,address:t.address,photoUrl:record.photo}};await window.printStudentIDCard(data,w);}catch(e){w.close();say(e.message);}}
const bulkFields=['userId','name','classes','dob','father','mother','phone','email','address','enrollment','enrollmentDate','roll','sssm','pen','apaar','caste','aadhaar','health','casteCertificate','domicileCertificate','bank','ifsc','bloodGroup'];
$('studentBulkTile').onclick=()=>{$('studentBulkResult').textContent='';$('m-student-bulk').showModal();};$('studentBulkTemplate').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bulkFields.join('\t')+'\n'],{type:'text/tab-separated-values'}));a.download='student-registration.tsv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('studentBulkForm').onsubmit=async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button');if(b.disabled)return;b.disabled=true;try{const lines=$('studentBulkText').value.replace(/\r/g,'').split('\n').filter(x=>x.trim());const head=lines.shift().split('\t').map(x=>x.trim());if(head.some(x=>!bulkFields.includes(x))||new Set(head).size!==head.length)throw Error('Use the template headers');const students=lines.map(line=>{const cells=line.split('\t');if(cells.length>head.length)throw Error('Too many columns');return Object.fromEntries(head.map((k,i)=>[k,cells[i]||'']));});const result=await api('studentBulk',{students});$('studentBulkResult').textContent=result.map(r=>'Row '+r.row+': '+(r.ok?'Registered':r.error)).join('\n');}catch(err){$('studentBulkResult').textContent=err.message;}finally{b.disabled=false;}};

// Accessible choice chips mirror the original multi-select, preserving FormData.
function classChoices(sel){let panel=sel.nextElementSibling;if(!panel?.classList.contains('class-choices')){panel=document.createElement('div');panel.className='class-choices';panel.setAttribute('role','group');panel.setAttribute('aria-label','Assigned classes');sel.after(panel);sel.classList.add('choice-source');}panel.replaceChildren(...[...sel.options].map(o=>{const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=o.selected;c.onchange=()=>{o.selected=c.checked;};l.append(c,document.createTextNode(o.text));return l;}));}
for(const sel of document.querySelectorAll('select[multiple][name=classes]')){new MutationObserver(()=>classChoices(sel)).observe(sel,{childList:true,subtree:true});sel.form.addEventListener('reset',()=>queueMicrotask(()=>classChoices(sel)));classChoices(sel);}
