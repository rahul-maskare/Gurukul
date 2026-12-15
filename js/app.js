import { api } from './api.js';
import './teacher.js';
const $ = id => document.getElementById(id);
const say = t => $('msg').textContent = t;
const run = fn => async e => { e?.preventDefault(); say('Working…'); try { say(await fn(e) || '');
  if (['user', 'csv', 'promote', 'pupil'].includes(e?.target?.id)) pickers().catch(() => {});
  if (e?.target?.id === 'send') showSent().catch(() => {}); } catch (err) { say(err.message); } };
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
 const filtered=allowed&&!!(category.value||q);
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
  $('staff').hidden = ['STUDENT','PARENT'].includes(u.role);
  $('admin').hidden = u.role !== 'ADMIN';
  $('send').hidden = !(u.role === 'ADMIN' || u.perms.can_send_notifications);
  $('pupil').hidden = !(u.role === 'ADMIN' || (u.perms.can_admit_students && !u.perms.deny_admitStudent));
  $('admissionTile').hidden = $('pupil').hidden;
  $('subjectTile').hidden=!(role==='ADMIN'||u.perms.can_manage_class_subjects); $('teacherManageTile').hidden=!(role==='ADMIN'||u.perms.can_manage_teachers); $('className').disabled=role!=='ADMIN'; $('classManager').querySelector('button').hidden=role!=='ADMIN'; $('classDelete').hidden=role!=='ADMIN';
  $('marksTile').hidden=!(role==='ADMIN'||(u.perms.can_update_student_marks&&!u.perms.deny_marksAssignments&&!u.perms.deny_marksList&&!u.perms.deny_marksSave));
  $('marksPanel').hidden=$('marksTile').hidden;
  dispatchEvent(new CustomEvent('signedin', { detail: u.role }));
  $('marksTile').hidden=$('marksPanel').hidden;
  $('teacher').hidden = !['TEACHER', 'ADMIN'].includes(u.role);
  const today = new Date().toLocaleDateString('en-CA');
  $('override').elements.date.value = today;
  $('report').elements.month.value = $('emailuser').elements.month.value = today.slice(0, 7);
  renderReportUsers();
  if (u.role !== 'STUDENT') await pickers();
  await refreshAttendance().catch(()=>{});
  $('sentbox').hidden = $('send').hidden;
  await showNews();
  if (!$('sentbox').hidden) await showSent();
}
async function refreshAttendance(){ if(['STUDENT','PARENT'].includes(role)) return; const r=await api('status'); $('in').hidden=!!r['In Time']; $('out').hidden=!r['In Time']||!!r['Out Time']; }
$('in').onclick = run(async () => { const msg=await api('checkin', await gps().catch(err => { if (role === 'ADMIN') return {}; throw err; })); await refreshAttendance(); return msg; });
$('out').onclick = run(async () => await ask('Check out now?') ? api('checkout').then(async m=>{await refreshAttendance();return m;}) : '');
$('leave').onsubmit = run(() => api('leave', form($('leave'))));
for (const id of ['emailuser', 'send', 'pupil', 'user', 'override', 'reset', 'holiday', 'config']) {
  const action = { emailuser: 'emailUser', send: 'send', pupil: 'admitStudent', user: 'saveUser', override: 'override', promote: 'promote', reset: 'resetDevice', holiday: 'holiday', config: 'config' }[id];
  $(id).onsubmit = run(async () => api(action, await withPhoto($(id))));
}
$('promote').onsubmit = run(async () => await ask('Promote this class?') ? api('promote', form($('promote'))) : '');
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
      const directory = await api('people');
      directoryUser = (directory.users || []).find(u => String(u.id || u.userId) === String(targetId)) || {};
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
    return `<section class="attendance-page"><header><img src="assets/report-logo.jpg" alt="School logo"><h1>${esc(r.org)}</h1><div>${esc(r.branch)} / ${r.student?'STUDENT':'STAFF'} RECORDS</div></header>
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
  reportUsers=users||[]; reportClasses=classes||[]; renderReportUsers();
  if(role === 'ADMIN'){ if(!$('pupil').hidden) await loadAdmissionClasses(); directoryUsers=users; directoryClasses=classes; renderDirectory(); refreshClassManager(); }
  const opt = (value, text) => new Option(text, value);
  document.querySelectorAll('[data-pick]').forEach(sel => {
    const kind = sel.dataset.pick, keep = sel.value;
    const people = users.filter(x=>!['perms','reset'].includes(sel.form?.id)||x.role!=='STUDENT').map(x => opt(x.id, `${x.name} (${x.id}, ${x.role.toLowerCase()}${x.on ? '' : ', inactive'})`));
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
    say(`Importing ${i} of ${rows.length}…`);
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

async function showNews() {
  const list = await api('news');
  $('news').replaceChildren(...(list.length ? list.map(n => `${n.when} | ${n.title}: ${n.message}`) : ['No announcements'])
    .map(t => Object.assign(document.createElement('p'), { textContent: t })));
}
const boxes = () => $('perms').querySelectorAll('[type=checkbox]');
const lockPerms = locked => $('perms').querySelector('button').disabled = locked;
lockPerms(true);
$('perms').elements.userId.oninput = () => { lockPerms(true); boxes().forEach(b => b.checked = false); };
$('perms').elements.userId.onchange = run(async () => {
  const id = $('perms').elements.userId.value;
  if (!id) return '';
  const p = await api('perms', { userId: id, load: true });
  boxes().forEach(b => b.checked = b.name === 'can_mark_student_attendance' ? p[b.name] !== false : p[b.name] === true);
  lockPerms(false);
});
$('perms').onsubmit = run(() => api('perms', form($('perms'))));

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
  say('Signing you in…');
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
async function showSent() {
  const list = await api('sent');
  $('sent').replaceChildren(...(list.length ? list.map(n => {
    const box = document.createElement('details'), head = document.createElement('summary'), body = document.createElement('p');
    head.textContent = `${n.when} | ${n.title} | to ${n.audience} | ${n.channel} (${n.status})`;
    body.textContent = n.to.length ? 'Received by: ' + n.to.join(', ') : 'No recipient list saved';
    box.append(head, body);
    return box;
  }) : [Object.assign(document.createElement('p'), { textContent: 'Nothing sent yet' })]));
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
 $('directoryRows').replaceChildren(...list.map(u=>{const tr=document.createElement('tr'); for(const v of [u.id,u.name,u.role,u.classes||u.cls||u.classOrDept,u.email,u.phone,u.on?'Active':'Inactive']){const td=document.createElement('td');td.textContent=v??'';tr.append(td);}const td=document.createElement('td'), b=document.createElement('button');b.type='button';b.textContent='Edit';b.onclick=async()=>{try{const record=u.role==='STUDENT'?await api('admissionGet',{userId:u.id}):null;const f=$(u.role==='STUDENT'?'pupil':'user');f.reset();for(const [k,v] of Object.entries({userId:u.id,name:u.name,role:u.role,email:u.email,phone:u.phone}))if(f.elements[k])f.elements[k].value=v??'';const assigned=String(u.classes||u.cls||'').split(',').map(x=>x.trim());for(const o of f.elements.classes.options)o.selected=assigned.includes(o.value);if(record){await loadAdmissionClasses();f.elements.classes.value=record.classes;const map={father:'Father',mother:'Mother',phone:'Phone',dob:'DOB',sssm:'Samagra',ifsc:'IFSC',bank:'BankAccount',enrollment:'Enrollment',enrollmentDate:'EnrollmentDate',roll:'Roll',pen:'PEN',apaar:'APAAR',address:'Address',caste:'Caste'};for(const [k,v] of Object.entries(map))if(f.elements[k])f.elements[k].value=record.profile[v]|| (k==='phone'?record.phone:'')||'';} $('m-directory').close();$(u.role==='STUDENT'?'m-pupil':'m-user').showModal();}catch(e){say(e.message);}};td.append(b);tr.append(td);return tr;}));
}
$('directoryRole').onchange=renderDirectory;$('directorySearch').oninput=renderDirectory;$('directoryFilter').onsubmit=e=>e.preventDefault();$('directoryRefresh').onclick=run(async()=>{await pickers();return 'Directory refreshed';});$('m-directory').addEventListener('toggle',e=>{if(e.newState==='open'&&role==='ADMIN')pickers().catch(err=>say(err.message));});
function refreshClassManager(){const s=$('classExisting'),keep=s.value;s.replaceChildren(new Option('New class',''),...directoryClasses.map(c=>new Option(c,c)));s.value=directoryClasses.includes(keep)?keep:'';$('className').value=s.value;$('classDelete').disabled=!s.value;}
$('classExisting').onchange=()=>{$('className').value=$('classExisting').value;$('classDelete').disabled=!$('classExisting').value;};
async function changeClass(operation){if(role!=='ADMIN')throw Error('Admin only');const oldName=$('classExisting').value,name=$('className').value.trim();if(operation!=='delete'&&!name)throw Error('Enter class name');if(operation!=='delete'&&directoryClasses.some(c=>c.toLowerCase()===name.toLowerCase()&&c!==oldName))throw Error('Class already exists');await api('classManage',{operation,oldName,name});await pickers();$('classMessage').textContent='Class list updated.';}
$('classManager').onsubmit=run(()=>changeClass($('classExisting').value?'update':'add'));
$('classDelete').onclick=run(async()=>{if($('classExisting').value&&await ask('Delete this class?'))await changeClass('delete');});

async function loadAdmissionClasses(){const sel=$('admissionClass'),keep=sel.value;const list=await api('admissionClasses');sel.replaceChildren(new Option('Choose class',''),...list.map(c=>new Option(c,c)));sel.value=list.includes(keep)?keep:'';}
$('admissionTile').addEventListener('click',()=>loadAdmissionClasses().catch(e=>say(e.message)));

let managedSubjects=[];
function renderManagedSubjects(list){managedSubjects=list; $('subjectExisting').replaceChildren(new Option('New subject',''),...list.filter(s=>s.ClassID).map(s=>new Option(s.SubjectNameEnglish,s.SubjectID)));$('subjectHindi').value='';$('subjectEnglish').value='';$('subjectRows').replaceChildren(...list.map(s=>{const tr=document.createElement('tr');for(const v of [s.SubjectNameHindi,s.SubjectNameEnglish,s.ClassID?'Additional':'Standard',s.Active==='TRUE'?'Active':'Inactive'])tr.insertCell().textContent=v;return tr;}));}
async function loadManagedSubjects(){const cls=$('classExisting').value;if(!cls)throw Error('Save or select a class first');const list=await api('classSubjects',{cls});if(cls===$('classExisting').value)renderManagedSubjects(list);}
$('subjectLoad').onclick=run(loadManagedSubjects);
$('classExisting').addEventListener('change',()=>{renderManagedSubjects([]);if($('classExisting').value)loadManagedSubjects().catch(e=>say(e.message));});
$('subjectExisting').onchange=()=>{const s=managedSubjects.find(s=>s.SubjectID===$('subjectExisting').value);$('subjectHindi').value=s?.SubjectNameHindi||'';$('subjectEnglish').value=s?.SubjectNameEnglish||'';};
async function saveManagedSubject(operation){const cls=$('classExisting').value;if(!cls)throw Error('Select class');const list=await api('subjectManage',{cls,operation,id:$('subjectExisting').value,hindi:$('subjectHindi').value,english:$('subjectEnglish').value});if(cls===$('classExisting').value)renderManagedSubjects(list);$('subjectMessage').textContent='Subject configuration saved.';}
$('subjectForm').onsubmit=run(()=>saveManagedSubject($('subjectExisting').value?'update':'add'));
$('subjectToggle').onclick=run(async()=>{const s=managedSubjects.find(s=>s.SubjectID===$('subjectExisting').value);if(!s)throw Error('Select an additional subject');await saveManagedSubject(s.Active==='TRUE'?'disable':'enable');});

let tmData;
const tm=$('tmForm');
function tmSubjects(){const list=tmData?.subjects.find(x=>x.cls===tm.elements.cls.value)?.subjects||[];tm.elements.subject.replaceChildren(new Option('Choose subject',''),...list.filter(s=>s.Active==='TRUE').map(s=>new Option(s.SubjectNameEnglish,s.SubjectID)));tm.elements.subject.disabled=tm.elements.role.value==='Class Teacher';tm.elements.subject.required=!tm.elements.subject.disabled;}
async function tmRefresh(){tmData=await api('teacherManagement');tm.elements.cls.replaceChildren(...tmData.classes.map(c=>new Option(c,c)));tm.elements.teacherId.replaceChildren(...tmData.teachers.map(t=>new Option(t.name,t.id)));tmSubjects();$('tmRows').replaceChildren(...tmData.assignments.map(a=>{const div=document.createElement('div');div.textContent=[a.Class,a.TeacherName,a.Role,a.Subject,a.StartDate?a.StartDate+' to '+a.EndDate:'Permanent',a.Active==='TRUE'?'Enabled':'Revoked'].filter(Boolean).join(' | ');if(a.AssignmentID&&a.Active==='TRUE'){const b=document.createElement('button');b.type='button';b.textContent='Revoke';b.onclick=run(async()=>{if(await ask('Revoke temporary assignment?')){await api('temporaryRevoke',{id:a.AssignmentID});await tmRefresh();}});div.append(b);}return div;}));}
$('tmLoad').onclick=run(tmRefresh);tm.elements.cls.onchange=tmSubjects;tm.elements.role.onchange=tmSubjects;tm.elements.type.onchange=()=>{$('tmDates').hidden=tm.elements.type.value!=='Temporary';for(const k of ['start','end','reason'])tm.elements[k].required=!$('tmDates').hidden;};tm.onsubmit=run(async()=>{const q=Object.fromEntries(new FormData(tm));await api(q.type==='Temporary'?'temporaryAssign':'allot',q);await tmRefresh();return 'Assignment saved';});
$('teacherManageTile').addEventListener('click',()=>tmRefresh().catch(e=>say(e.message)));$('subjectTile').addEventListener('click',async()=>{try{const d=await api('teacherManagement');directoryClasses=d.classes;refreshClassManager();}catch(e){say(e.message);}});
