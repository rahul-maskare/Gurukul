import { api } from './api.js';
import './teacher.js';
const $ = id => document.getElementById(id);
const say = t => $('msg').textContent = t;
const run = fn => async e => { e?.preventDefault(); say('Working…'); try { say(await fn(e) || ''); } catch (err) { say(err.message); } };
const form = f => Object.fromEntries(new FormData(f));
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
  $('login').hidden = true;
  $('portal').hidden = false;
  $('staff').hidden = u.role === 'STUDENT';
  $('admin').hidden = u.role !== 'ADMIN';
  $('send').hidden = !(u.role === 'ADMIN' || u.perms.can_send_notifications);
  $('pupil').hidden = !(u.role === 'TEACHER' && u.perms.can_edit_student_profiles);
  dispatchEvent(new CustomEvent('signedin', { detail: u.role }));
  $('teacher').hidden = !['TEACHER', 'ADMIN'].includes(u.role);
  await showNews();
}
$('in').onclick = run(async () => api('checkin', await gps().catch(err => { if (role === 'ADMIN') return {}; throw err; })));
$('out').onclick = run(async () => await ask('Check out now?') ? api('checkout') : '');
$('leave').onsubmit = run(() => api('leave', form($('leave'))));
for (const id of ['send', 'pupil', 'user', 'override', 'reset', 'holiday', 'config']) {
  const action = { send: 'send', pupil: 'saveUser', user: 'saveUser', override: 'override', promote: 'promote', reset: 'resetDevice', holiday: 'holiday', config: 'config' }[id];
  $(id).onsubmit = run(() => api(action, form($(id))));
}
$('promote').onsubmit = run(async () => await ask('Promote this class?') ? api('promote', form($('promote'))) : '');
$('report').onsubmit = run(async () => {
  const r = await api('report', form($('report'))), s = r.sum;
  $('sheet').innerHTML = `<img class="plogo" src="assets/logo.png" alt=""><h2>${esc(r.org)}</h2>
  <p class="range"><b>${esc(r.branch)}</b><b>${r.days[0].date} TO ${r.days.at(-1).date}</b></p>
  <table><tr>${['DATE','DAY','NAME','IN TIME','OUT TIME','SIGNATURE','REMARKS'].map(h => `<th>${h}</th>`).join('')}</tr>
  ${r.days.map(d => `<tr>${[d.date, d.day, r.name, d.in, d.out, '', d.remarks].map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table>
  <div class="foot"><p>Total Working days = ${s.total}<br>${['Present','Absent','Holiday','Week Off', r.student ? 'Leave' : 'Comp-off'].map(k => `${k} = ${s[k]}`).join('<br>')}${r.student && r.percent !== null ? `<br>Attendance = ${r.percent}%` : ''}</p>
  <p class="stamp">Official Stamp &amp; Signatory</p></div>`;
  $('print').hidden = false;
});
$('print').onclick = () => window.print();

function parseCsv(text) {
  const out = [[]];
  for (const [, quoted, plain, sep] of text.replace(/^\uFEFF/, '').trim().concat('\n').matchAll(/(?:"((?:[^"]|"")*)"|([^,\r\n]*))(,|\r?\n)/g)) {
    out.at(-1).push((quoted?.replace(/""/g, '"') ?? plain).trim());
    if (sep !== ',') out.push([]);
  }
  const head = out.shift().map(h => h.toLowerCase());
  return out.filter(r => r.some(Boolean)).map(r => Object.fromEntries(head.map((h, i) => [h, r[i] || ''])));
}
$('csv').onsubmit = run(async () => {
  const list = parseCsv(await $('csv').elements.file.files[0].text());
  let saved = 0;
  const skipped = [];
  for (let i = 0; i < list.length; i += 25) {
    say(`Importing ${i} of ${list.length}…`);
    const r = await api('import', { students: list.slice(i, i + 25) });
    saved += r.saved;
    skipped.push(...r.skipped);
  }
  return `${saved} students imported` + (skipped.length ? `. Skipped: ${skipped.join(', ')}` : '');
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
  const p = await api('perms', { userId: $('perms').elements.userId.value, load: true });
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
