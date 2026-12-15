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
let role = '';
async function enter(u) {
  role = u.role;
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
  $('pupil').hidden = !(u.role === 'TEACHER' && u.perms.can_edit_student_profiles);
  dispatchEvent(new CustomEvent('signedin', { detail: u.role }));
  $('teacher').hidden = !['TEACHER', 'ADMIN'].includes(u.role);
  const today = new Date().toLocaleDateString('en-CA');
  $('override').elements.date.value = today;
  $('report').elements.month.value = $('emailuser').elements.month.value = today.slice(0, 7);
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
  const action = { emailuser: 'emailUser', send: 'send', pupil: 'saveUser', user: 'saveUser', override: 'override', promote: 'promote', reset: 'resetDevice', holiday: 'holiday', config: 'config' }[id];
  $(id).onsubmit = run(async () => api(action, await withPhoto($(id))));
}
$('promote').onsubmit = run(async () => await ask('Promote this class?') ? api('promote', form($('promote'))) : '');
$('reportType').onchange=()=>{const f=$('report').elements.month;const year=$('reportType').value==='yearly';f.type=year?'number':'month';f.value=new Date().toISOString().slice(0,year?4:7);f.min=year?'2020':'';f.max=year?'2100':'';};
$('voiceLeave').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return say('Voice recognition unavailable; type your reason.');const r=new SR();r.lang='en-IN';r.onresult=e=>$('leave').elements.reason.value=e.results[0][0].transcript;r.onerror=()=>say('Voice recognition failed.');r.start();};
$('report').onsubmit = run(async () => {
  const r = await api('report', form($('report')));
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
  const photo = String(r.photoUrl || r.photo || '');
  const validPhoto = /^(https?:\/\/|data:image\/(png|jpeg|webp);base64,)/i.test(photo);
  $('sheet').innerHTML = [...groups].map(([key,days]) => {
    const title = key ? new Date(key+'-01T12:00:00').toLocaleString('en-GB',{month:'long',year:'numeric'}).toUpperCase() : 'ATTENDANCE';
    const counts = labels.map(k => [k,days.filter(d=>status(d).toLowerCase()===k.toLowerCase()).length]);
    return `<section class="attendance-page"><header><img src="assets/report-logo.jpg" alt="School logo"><h1>${esc(r.org)}</h1><div>${esc(r.branch)} / ${r.student?'STUDENT':'STAFF'} RECORDS</div></header>
    <div class="report-line"><h2>Monthly attendance statement</h2><b>${esc(title)}</b></div>
    <div class="report-profile"><div><strong>${esc(r.name)}</strong><div>${esc(r.email||'')}</div></div><div class="report-avatar">${validPhoto?`<img src="${esc(photo)}" alt="Profile">`:esc(String(r.name||'').split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase())}</div></div>
    <div class="attendance-metrics">${[['Total days',days.length],...counts].map(([k,v])=>`<div><small>${esc(k)}</small><b>${v}</b></div>`).join('')}</div>
    <table><colgroup>${[15,15,12,12,26,20].map(w=>`<col style="width:${w}%">`).join('')}</colgroup><thead><tr>${['DATE','DAY','IN TIME','OUT TIME','SIGNATURE','REMARKS'].map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${days.map(d=>`<tr class="${['Holiday','Week Off'].includes(status(d))?'off':''}">${[d.date,d.day,d.in,d.out,'',d.remarks||d.status||''].map((v,i)=>`<td${i===5&&/^Absent\b/i.test(status(d))?' class="absent-remark"':''}>${esc(v??'')}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <div class="report-verify"><div><b>ATTENDANCE VERIFICATION</b><p>Reporting period: ${esc(days[0].date)} – ${esc(days.at(-1).date)}</p><p>Unrecorded dates are left blank.</p>${r.student&&r.percent!=null&&groups.size===1?`<p>Attendance: ${esc(r.percent)}%</p>`:''}</div><div class="report-stamp">Official stamp &amp; authorized signatory</div></div><footer>This is a computer-generated attendance report based on system records.<br>Subject to verification and approval by the school administration.</footer></section>`;
  }).join('');
  $('print').hidden = false;
});
$('print').onclick = () => window.print();

async function pickers() {
  const { users, classes } = await api('people');
  const opt = (value, text) => new Option(text, value);
  document.querySelectorAll('[data-pick]').forEach(sel => {
    const kind = sel.dataset.pick, keep = sel.value;
    const people = users.map(x => opt(x.id, `${x.name} (${x.id}, ${x.role.toLowerCase()}${x.on ? '' : ', inactive'})`));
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
  return `${saved} imported` + (skipped.length ? `. Skipped (check ID, role, class 1-8): ${skipped.join(', ')}` : '');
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
