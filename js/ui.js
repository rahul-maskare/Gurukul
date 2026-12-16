const $ = id => document.getElementById(id);
const all = q => [...document.querySelectorAll(q)];

function back(d,close=true){
 const child=d.querySelector('#studentPatchForm:not([hidden]),#manageUserForm:not([hidden])');
 if(child){child.hidden=true;return true;}
 if(close)d.close();return false;
}
all('dialog:not(#ask)').forEach(d => {
  const close = Object.assign(document.createElement('button'), { type: 'button', textContent: '×', className: 'close', ariaLabel: 'Close' });
  close.onclick = () => back(d);
  d.addEventListener('cancel',e=>{if(back(d,false))e.preventDefault();});
  d.prepend(close);
});
all('[data-open]').forEach(b => b.onclick = () => $(b.dataset.open).showModal());

let currentRole = '';
function tab(name) {
  if (name === 'mine' && currentRole === 'ADMIN') name = 'home';
  all('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name));
  all('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== name);
}
all('[data-tab]').forEach(b => b.onclick = () => tab(b.dataset.tab));

addEventListener('signedin', e => {
  currentRole = e.detail;
  $('m-login').close();
  $('login').reset();
  $('landing').hidden = $('signin').hidden = true;
  $('logout').hidden = false;
  all('.tile[data-open]').forEach(t => t.hidden = !!$(t.dataset.open)?.querySelector('form')?.hidden);
  const show = { mine: !['ADMIN', 'STUDENT', 'PARENT'].includes(e.detail), class: ['TEACHER', 'ADMIN'].includes(e.detail), office: e.detail === 'ADMIN' };
  all('[data-tab]').forEach(b => b.hidden = show[b.dataset.tab] === false);
  $('menu').hidden = false;
  $('drawerTools').replaceChildren(...($('admin').hidden ? [] : all('#admin .tile:not([hidden])')).map(t =>
    Object.assign(document.createElement('button'), { type: 'button', textContent: t.querySelector('b').textContent, onclick: () => $(t.dataset.open).showModal() })));
  tab('home');
});
$('logout').onclick = () => { localStorage.removeItem('token'); location.reload(); };

let timer;
const toast = $('msg');
new MutationObserver(() => {
  clearTimeout(timer);
  if (toast.matches(':popover-open')) toast.hidePopover();
  const text = toast.textContent;
  if (!text) return;
  toast.showPopover();
  if (!text.endsWith('…')) timer = setTimeout(() => toast.hidePopover(), 6000);
}).observe(toast, { childList: true });
$('drawer').addEventListener('click', e => { if (e.target.closest('button')) $('drawer').hidePopover(); });
