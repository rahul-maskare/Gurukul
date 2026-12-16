const renderResult = async (w,d) => (await import('./result.js')).renderResult(w,d);
import { api } from './api.js';
const $ = id => document.getElementById(id);
const say = t => $('msg').textContent = t;
let cls = '';
const el = (tag, props) => Object.assign(document.createElement(tag), props);

$('load').onsubmit = async e => {
  e.preventDefault();
  cls = new FormData($('load')).get('cls').trim();
  $('roll').hidden = true;
  say('Loading…');
  try {
    const list = await api('roster', { cls });
    $('list').replaceChildren(...list.map(s => {
      const row = el('div', { className: 'pupil' });
      row.dataset.id = s.id;
      if (s.photo) row.append(el('img', { src: s.photo, alt: '' }));
      const pick = el('select', { required: true });
      pick.append(...['', 'Present', 'Absent', 'Leave'].map(v => new Option(v || 'Choose', v)));
      pick.value = s.status;
      row.append(el('b', { textContent: `${s.name} (${s.id})` }), pick, el('input', { placeholder: 'Remarks', value: s.remarks }));
      return row;
    }));
    $('roll').hidden = !list.length;
    say(list.length ? '' : 'No students in this class');
  } catch (err) { say(err.message); }
};
$('all').onclick = () => $('list').querySelectorAll('select').forEach(s => s.value = 'Present');
$('load').oninput = () => $('roll').hidden = true;
$('roll').onsubmit = async e => {
  e.preventDefault();
  const marks = [...$('list').children].map(r => ({ id: r.dataset.id, status: r.querySelector('select').value, remarks: r.querySelector('input').value }));
  say('Saving…');
  try { say(await api('mark', { cls, marks })); } catch (err) { say(err.message); }
};

