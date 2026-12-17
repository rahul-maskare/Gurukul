import {TOOL_GROUPS,matchesText,toolGroup} from './organization.js?v=3.8.1';
import { logout } from './web.js?v=3.8.1';
import { isBusy, refreshSnapshot, syncState } from './api.js?v=3.8.1';
import { createNavigation,TAB_LABELS } from './navigation.js?v=3.8.1';
const $ = id => document.getElementById(id);
const all = q => [...document.querySelectorAll(q)];
const navigation=createNavigation();
const tr=globalThis.GurukulI18n;const uiText=(e,t)=>tr?tr.text(e,t):(e.textContent=t,e),uiOption=(t,v)=>tr?tr.option(t,v):new Option(t,v);
const scrollPositions=new Map();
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
$('menu').onclick=()=>{if(drawer.open){closeDrawer();return;}$('drawerSearch').value='';$('drawerCategory').value='';filterTools();drawer.showModal();$('menu').setAttribute('aria-expanded','true');};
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
 uiText($('pageTitle'),TAB_LABELS[name]||'Home');
 dispatchEvent(new CustomEvent('sectionchange',{detail:name}));
 $('backPage').hidden=name==='home';
}
function go(name){
 closeDrawer();
 const current=navigation.current();
 const changed=navigation.go(name);
 if(changed){scrollPositions.set(current,window.scrollY||0);renderTab();window.scrollTo(0,scrollPositions.get(name)||0);}
 return navigation.current()===name;
}
all('[data-tab]').forEach(b=>b.onclick=()=>go(b.dataset.tab));
addEventListener('portalnavigate',e=>go(e.detail));

let catalog=[];
function available(tile){return !tile.hidden&&(!tile.closest('#admin')||!$('admin').hidden);}
function groupOptions(select){const keep=select.value;const groups=TOOL_GROUPS.filter(g=>catalog.some(x=>x.group===g));select.replaceChildren(uiOption('All categories',''),...groups.map(g=>uiOption(g,g)));select.value=groups.includes(keep)?keep:'';}
function matches(c,query,category){return (!category||c.group===category)&&matchesText(query,c.title,c.detail,c.group,tr?.t(c.title),tr?.t(c.detail),tr?.t(c.group));}
function finderButton(c){
 const button=Object.assign(document.createElement('button'),{type:'button',textContent:c.title,className:'ghost'});
 uiText(button,c.title);button.onclick=()=>{closeDrawer();if(available(c.tile))c.tile.click();};return button;
}
function showGroups(host,results){
 host.replaceChildren();
 for(const group of TOOL_GROUPS){
  const tools=results.filter(x=>x.group===group);if(!tools.length)continue;
  const section=document.createElement('section'),title=document.createElement('h3'),items=document.createElement('div');
  title.className='tool-category-title';uiText(title,group);items.className='tool-category-list';items.append(...tools.map(finderButton));section.append(title,items);host.append(section);
 }
}
function filterTools(){
 const q=$('drawerSearch').value,cat=$('drawerCategory').value,results=catalog.filter(x=>matches(x,q,cat));
 showGroups($('drawerTools'),results);$('drawerNoResults').hidden=results.length!==0;
}
function filterHome(){
 const q=$('homeSearch').value,cat=$('homeCategory').value,filter=!!q.trim()||!!cat;
 const results=filter?catalog.filter(x=>matches(x,q,cat)):[];
 $('homeMatches').hidden=!filter||!results.length;$('homeNoResults').hidden=!filter||!!results.length;
 if(filter)showGroups($('homeMatches'),results);
 updateHomeGroups(filter);
}
let toolTimer,homeTimer;$('drawerSearch').oninput=()=>{clearTimeout(toolTimer);toolTimer=setTimeout(filterTools,120);};$('drawerCategory').onchange=filterTools;
$('homeSearch').oninput=()=>{clearTimeout(homeTimer);homeTimer=setTimeout(filterHome,120);};$('homeCategory').onchange=filterHome;
function updateHomeGroups(filtered=false){
 for(const id of ['homeAttendance','homeStudents']){
  const group=$(id);group.hidden=filtered||[...group.querySelectorAll('button.tile')].every(b=>b.hidden);
 }
}
function rebuildTools(){
 const tiles=[...all('[data-panel="home"] .tile').filter(available),...(!$('admin').hidden?all('#admin .tile:not([hidden]):not([data-open="m-promote"])'):[])];
 catalog=tiles.map(tile=>({tile,title:tr?.source(tile.querySelector('b'))||tile.querySelector('b')?.textContent||tile.textContent,detail:tr?.source(tile.querySelector('small')||tile.querySelector('span'))||tile.querySelector('small')?.textContent||tile.querySelector('span')?.textContent||'',group:toolGroup(tile.id,tile.dataset.tab,tile.dataset.open)}));
 groupOptions($('homeCategory'));groupOptions($('drawerCategory'));$('drawerExtra').hidden=!catalog.length;filterTools();filterHome();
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
  uiText($('drawerRole'),String(e.detail));
  renderTab();rebuildTools();renderSync(syncState());
});
$('logout').onclick=()=>{closeDrawer();logout();};

function renderSync(s){
 const b=$('syncButton'),strip=$('syncStrip'),label=$('syncLabel');
 b.disabled=s.state==='refreshing'||s.state==='updating';
 strip.dataset.state=s.state;
 const time=s.updatedAt?new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'}).format(new Date(s.updatedAt)):'';
 const reason=/busy/i.test(s.error||'')?'Server busy':/internet|network|connection unavailable/i.test(s.error||'')?'Connection interrupted':/timed out/i.test(s.error||'')?'Sync timed out':'Sync delayed';
 const t=k=>tr?tr.t(k):k;label.textContent=s.state==='refreshing'?t('Syncing data…'):s.state==='updating'?(time?t('Last synced')+' '+time:t('Sync pending')):s.state==='stale'?(time?t(reason)+' · '+t('Last synced')+' '+time:t(reason)+' · '+t('Tap refresh')):s.state==='ready'?(time?t('Last synced')+' '+time:t('Up to date')):t('Waiting for sync');
 strip.title=s.error||'';b.title=s.error||'Refresh data';
 $('syncInfo').hidden=s.state!=='stale';
 $('syncDiagnostic').textContent=label.textContent+(s.error?' — '+s.error:'');
 $('syncAdvice').textContent=s.state==='stale'?(s.retryAt>Date.now()?'Automatic retry is scheduled when connected and idle. You can refresh manually.':'Check your connection and refresh.'):'Only confirmed server responses update the synchronization time.';
 $('syncRetry').disabled=b.disabled;
 b.setAttribute('aria-label',s.state==='stale'?'Retry data sync. '+(s.error||''):'Refresh data');
}
addEventListener('syncstate',e=>renderSync(e.detail));
$('syncButton').onclick=async()=>{
 if(isBusy())return;
 try{await refreshSnapshot({force:true});}catch(_){/* failure is displayed in the sync strip; preserve session */}
};

$('syncInfo').onclick=()=>$('m-sync').showModal();
 $('syncRetry').onclick=async()=>{try{await refreshSnapshot({force:true});if(syncState().state==='ready')$('m-sync').close();}catch{/* current cause remains in the dialog */}};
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
 if(document.documentElement.dataset.tvDedicated==='true')return true;
 const d=[...document.querySelectorAll('dialog[open]')].pop();
 if(d){if(d===drawer)closeDrawer();else if(d.id==='ask')d.close('no');else back(d);return true;}
 const current=navigation.current();if(navigation.back()){scrollPositions.set(current,window.scrollY||0);renderTab();window.scrollTo(0,scrollPositions.get(navigation.current())||0);return true;}
 return false;
};

$('backPage').onclick=()=>window.gurukulBack();

addEventListener('gurukulLanguage',()=>{rebuildTools();renderSync(syncState());});
