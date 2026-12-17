import { logout } from './web.js?v=3.2';
import { isBusy, refreshSnapshot, syncState } from './api.js?v=3.2';
import { createNavigation,TAB_LABELS } from './navigation.js?v=3.2';
const $ = id => document.getElementById(id);
const all = q => [...document.querySelectorAll(q)];
const navigation=createNavigation();
const drawer=$('drawer');

function back(d,close=true){
 const child=d.querySelector('#studentPatchForm:not([hidden]),#manageUserForm:not([hidden]),#studentAdminForm:not([hidden])');
 if(child){child.hidden=true;return true;}
 if(close)d.close();return false;
}
all('dialog:not(#ask):not(#drawer)').forEach(d => {
  const close = Object.assign(document.createElement('button'), { type: 'button', textContent: '×', className: 'close', ariaLabel: 'Close' });
  close.onclick = () => back(d);
  d.addEventListener('cancel',e=>{if(back(d,false))e.preventDefault();});
  d.prepend(close);
});
all('[data-open]').forEach(b => b.onclick = () => $(b.dataset.open).showModal());
function closeDrawer(){if(drawer.open)drawer.close();}
$('menu').onclick=()=>{if(drawer.open){closeDrawer();return;}$('drawerSearch').value='';filterTools();drawer.showModal();$('menu').setAttribute('aria-expanded','true');};
$('drawerClose').onclick=closeDrawer;
drawer.addEventListener('close',()=> $('menu').setAttribute('aria-expanded','false'));
drawer.addEventListener('click',e=>{
 if(e.target!==drawer)return;
 const r=drawer.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDrawer();
});

function renderTab(){
 const name=navigation.current();
 all('[data-tab]').forEach(b=>{
  const active=b.dataset.tab===name;
  b.setAttribute('aria-selected',String(active));
  if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 });
 all('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==name);
 $('pageTitle').textContent=TAB_LABELS[name]||'Home';
 $('backPage').hidden=name==='home';
}
function go(name){
 closeDrawer();
 const changed=navigation.go(name);
 renderTab();
 if(changed)window.scrollTo(0,0);
 return navigation.current()===name;
}
all('[data-tab]').forEach(b=>b.onclick=()=>go(b.dataset.tab));
addEventListener('portalnavigate',e=>go(e.detail));

function filterTools(){
 const q=$('drawerSearch').value.trim().toLowerCase();
 let visible=0;
 all('#drawerTools button').forEach(b=>{b.hidden=!!q&&!b.textContent.toLowerCase().includes(q);if(!b.hidden)visible++;});
 $('drawerNoResults').hidden=visible!==0;
}
$('drawerSearch').oninput=filterTools;
function updateHomeGroups(){
 for(const id of ['homeAttendance','homeStudents']){
  const group=$(id);
  group.hidden=[...group.querySelectorAll('button.tile')].every(b=>b.hidden);
 }
}
function rebuildTools(){
 updateHomeGroups();
 const tools=[];
 for(const id of ['admissionTile','studentManageTile','studentBulkTile','promotionTile']){
  const tile=$(id);if(tile&&!tile.hidden)tools.push(tile);
 }
 if(!$('admin').hidden)tools.push(...all('#admin .tile:not([hidden]):not([data-open="m-promote"])'));
 $('drawerTools').replaceChildren(...tools.map(tile=>{
  const button=Object.assign(document.createElement('button'),{type:'button',textContent:tile.querySelector('b').textContent});
  button.onclick=()=>{closeDrawer();if(!tile.hidden&&(!tile.closest('#admin')||!$('admin').hidden))tile.click();};
  return button;
 }));
 $('drawerExtra').hidden=tools.length===0;
 filterTools();
}
addEventListener('navigationaccess',e=>{
 navigation.setAccess(e.detail);
 for(const b of all('[data-tab]'))b.hidden=e.detail[b.dataset.tab]!==true;
 renderTab();rebuildTools();
});
addEventListener('signedin', e => {
  $('login').reset();
  $('landing').hidden = true;
  $('logout').hidden = false;
  $('menu').hidden = $('syncButton').hidden = $('syncStrip').hidden = $('bottomNav').hidden = false;
  document.body.classList.add('portal-ready');
  $('drawerName').textContent=$('who').textContent;
  $('drawerRole').textContent=String(e.detail).replaceAll('_',' ');
  renderTab();rebuildTools();renderSync(syncState());
});
$('logout').onclick=()=>{closeDrawer();logout();};

function renderSync(s){
 const b=$('syncButton'),strip=$('syncStrip'),label=$('syncLabel');
 b.disabled=s.state==='refreshing'||s.state==='updating';
 strip.dataset.state=s.state;
 const time=s.updatedAt?new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'}).format(new Date(s.updatedAt)):'';
 label.textContent=s.state==='refreshing'?'Syncing data…':s.state==='updating'?(time?'Last synced '+time:'Sync pending'):s.state==='stale'?(time?'Sync failed · Last synced '+time:'Not synced · Tap refresh'):s.state==='ready'?(time?'Last synced '+time:'Up to date'):'Waiting for sync';
 b.setAttribute('aria-label',s.state==='stale'?'Retry data sync':'Refresh data');
}
addEventListener('syncstate',e=>renderSync(e.detail));
$('syncButton').onclick=async()=>{
 if(isBusy())return;
 try{await refreshSnapshot({force:true});}catch(_){/* failure is displayed in the sync strip; preserve session */}
};

// Hide mobile navigation while editing a field.
function editing(){
 const e=document.activeElement;
 const text=e?.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=file]):not([type=date]):not([type=month])');
 document.body.classList.toggle('editing-field',!!text);
}
document.addEventListener('focusin',editing);
document.addEventListener('focusout',()=>setTimeout(editing,0));

let timer;
const toast = $('msg');
new MutationObserver(() => {
  clearTimeout(timer);
  if(typeof toast.hidePopover==='function'&&toast.matches(':popover-open'))toast.hidePopover();
  const text = toast.textContent;
  if (!text) return;
  if(typeof toast.showPopover==='function'){toast.showPopover();if(!text.endsWith('…'))timer=setTimeout(()=>toast.hidePopover(),6000);}else{toast.classList.add('notification-fallback');timer=setTimeout(()=>toast.classList.remove('notification-fallback'),6000);}
}).observe(toast, { childList: true });

window.gurukulBack=()=>{
 if(isBusy())return true;
 const d=[...document.querySelectorAll('dialog[open]')].pop();
 if(d){if(d===drawer)closeDrawer();else if(d.id==='ask')d.close('no');else back(d);return true;}
 if(navigation.back()){renderTab();window.scrollTo(0,0);return true;}
 return false;
};

$('backPage').onclick=()=>window.gurukulBack();
