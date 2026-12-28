import {toolIcon} from './bento/UI.js?v=28u7'
import {scopedSearchRecords} from './liquid-ui.js?v=2026.12.22';
import {TOOL_GROUPS,matchesText,toolGroup} from './organization.js?v=2026.12.22';
import { logout } from './web.js?v=2026.12.22';
import { isBusy, refreshSnapshot, syncState, currentSnapshot } from './api.js?v=2026.12.27r5';
import { createNavigation,TAB_LABELS } from './navigation.js?v=2026.12.22';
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
const menuControl=$('menu')
menuControl.onclick=()=>menuControl.openDrawer()
menuControl.openDrawer=()=>{if(drawer.open){closeDrawer();return;}$('drawerSearch').value='';$('drawerCategory').value='';filterTools();drawer.showModal();$('menu').setAttribute('aria-expanded','true');};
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
 if($('backPage'))$('backPage').hidden=name==='home'||currentAccess.home!==true;

}
function go(name){
 closeDrawer();
 const current=navigation.current();
 const changed=navigation.go(name);
 if(changed){recordRoute26();scrollPositions.set(current,window.scrollY||0);renderTab();window.scrollTo(0,scrollPositions.get(name)||0);}
 return navigation.current()===name;
}
all('[data-tab]').forEach(b=>b.onclick=()=>go(b.dataset.tab));
addEventListener('portalnavigate',e=>go(e.detail));

let catalog=[], currentAccess={}, currentSection="home";
function available(tile){return currentAccess.home===true&&!!tile&&!tile.hidden&&(!tile.dataset.tab||currentAccess[tile.dataset.tab]===true)&&(!tile.closest('#admin')||currentAccess.office===true&&!$('admin').hidden);}
function groupOptions(select){const keep=select.value;const groups=TOOL_GROUPS.filter(g=>catalog.some(x=>x.group===g));select.replaceChildren(uiOption('All categories',''),...groups.map(g=>uiOption(g,g)));select.value=groups.includes(keep)?keep:'';}
function matches(c,query,category){return (!category||c.group===category)&&matchesText(query,c.title,c.detail,c.group,tr?.t(c.title),tr?.t(c.detail),tr?.t(c.group));}
// All new shortcuts forward to existing actions, after checking live visibility.
const iconPaths={Communication:'M3 5h18v14H3zM3 6l9 7 9-7',Attendance:'M5 5h14v15H5zM8 3v4m8-4v4M5 10h14m-11 5 2 2 5-5','Student records':'M4 4h16v16H4zM8 8h8m-8 4h8m-8 4h5',Academics:'M2 9l10-5 10 5-10 5zM6 12v5c4 3 8 3 12 0v-5','Staff & access':'M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-6 9v-2a6 6 0 0 1 12 0v2m3-15a3 3 0 0 1 0 6m0 3a5 5 0 0 1 5 5','School settings':'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4',Analytics:'M4 20V4m0 16h16M8 16v-4m4 4V8m4 8V5'};
function groupIcon(group){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.classList.add('liquid-row-icon');
 const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',iconPaths[group]||iconPaths['School settings']);svg.append(p);return svg;
}
function finderButton(c){
 const button=Object.assign(document.createElement('button'),{type:'button',className:'liquid-row'});if(c.tile.id)button.dataset.liquidId=c.tile.id;if(c.tile.dataset.tab)button.dataset.liquidTab=c.tile.dataset.tab;
 const copy=document.createElement('span'),title=document.createElement('b'),detail=document.createElement('small'),arrow=document.createElement('span');
 button.setAttribute('aria-label',c.title);button.title=c.title;uiText(title,c.title);copy.append(title);if(c.detail){uiText(detail,c.detail);copy.append(detail);}
 arrow.textContent='›';arrow.className='liquid-row-arrow';arrow.setAttribute('aria-hidden','true');
 button.append(toolIcon(c.tile,groupIcon(c.group)),copy,arrow);if(c.tile.dataset.tab===currentSection)button.setAttribute('aria-current','page');
 button.onclick=()=>{if(isBusy()||!available(c.tile))return;closeDrawer();if($('m-ux-search').open)$('m-ux-search').close();collapseFab();c.tile.click();};return button;
}
// Compact only the Home shortcuts. Search and Modules retain all authorized destinations.
let compactHome=false,homeKey=''
addEventListener('institutionaccess',e=>{
 homeKey='gurukul.compact.'+(e.detail?.userId||'')
 try{compactHome=localStorage.getItem(homeKey)==='yes'}catch{}
 queueMicrotask(rebuildTools)
})
function showGroups(host,results){
 const home=host.id==='uxHomeGroups'
 const occasional=x=>['m-promote','m-csv','m-reset','m-holiday'].includes(x.tile.dataset.open)||['studentBulkTile','promotionTile'].includes(x.tile.id)||['mail','tv','live','operations'].includes(x.tile.dataset.tab)
 const toggle=home&&results.some(occasional)
 if(toggle&&compactHome)results=results.filter(x=>!occasional(x))
 host.replaceChildren();
 for(const group of TOOL_GROUPS){
  const tools=results.filter(x=>x.group===group);if(!tools.length)continue;
  const section=document.createElement('section'),title=document.createElement('h3'),items=document.createElement('div');
  section.className='liquid-group';title.className='tool-category-title';uiText(title,group);items.className='tool-category-list';items.append(...tools.map(finderButton));section.append(title,items);host.append(section);
  section.dataset.tone=[[/attendance/i,'green'],[/student/i,'blue'],[/academic|exam/i,'indigo'],[/staff|employee/i,'teal'],[/analyt|intel/i,'purple'],[/communi/i,'pink'],[/setting/i,'orange'],[/live/i,'cyan']].find(([re])=>re.test(group))?.[1]||'blue'
  if(host.id==='drawerTools'){
   const control=document.createElement('button')
   control.type='button';control.className='groupTrigger';control.textContent=title.textContent
   control.setAttribute('aria-expanded','true')
   control.onclick=()=>control.setAttribute('aria-expanded',String(!(items.hidden=!items.hidden)))
   title.replaceChildren(control)
  }
 }
 if(toggle){
  const more=document.createElement('button');more.type='button';more.className='ghost'
  more.textContent=compactHome?'Show occasional tools':'Keep daily tools on Home'
  more.setAttribute('aria-expanded',String(!compactHome))
  more.onclick=()=>{compactHome=!compactHome;try{localStorage.setItem(homeKey,compactHome?'yes':'no')}catch{}showGroups(host,catalog)}
  host.append(more)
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
 const host=$('uxHomeGroups');host.hidden=filtered||!catalog.length;
 for(const id of ['homeAttendance','homeStudents']){
  const group=$(id);group.hidden=filtered||catalog.length>0||[...group.querySelectorAll('button.tile')].every(b=>b.hidden);
 }
}
function rebuildTools(){
 const tiles=[...all('[data-panel="home"] .tile').filter(available),...all('#admin .tile:not([data-open="m-promote"])').filter(available)];
 catalog=tiles.map(tile=>({tile,title:tr?.source(tile.querySelector('b'))||tile.querySelector('b')?.textContent||tile.getAttribute('aria-label')||tile.textContent,detail:tr?.source(tile.querySelector('small')||tile.querySelector('span'))||tile.querySelector('small')?.textContent||tile.querySelector('span')?.textContent||'',group:toolGroup(tile.id,tile.dataset.tab,tile.dataset.open)}));
 // Remove duplicate routes from the category collection, not the original DOM.
 catalog=catalog.filter((c,i,a)=>!c.tile.dataset.tab||a.findIndex(v=>v.tile.dataset.tab===c.tile.dataset.tab)===i);
 groupOptions($('homeCategory'));groupOptions($('drawerCategory'));$('drawerExtra').hidden=!catalog.length;
 drawer.dataset.liquidReady=String(catalog.length>0);showGroups($('uxHomeGroups'),catalog);filterTools();filterHome();renderFab();if($('m-ux-search').open)renderSearch();
}
// Search existing authorized, already-loaded records; never request an unscoped directory.
function searchRecords(q){
 return scopedSearchRecords(currentSnapshot(),q,{students:available($('studentManageTile')),staff:available(document.querySelector('#admin [data-open="m-manage-users"]')),classes:currentAccess.home===true&&currentAccess.class===true},matchesText);
}
const searchKind=document.createElement('select')
 searchKind.setAttribute('aria-label','Search category')
 for(const [id,title] of [['','All categories'],['tools','Modules'],['student','Students'],['staff','Staff'],['class','Classes']])searchKind.add(new Option(title,id))
 $('uxSearchResults').before(searchKind);searchKind.onchange=renderSearch
 function renderSearch(){
 const host=$('uxSearchResults'),q=$('uxQuery').value,tools=searchKind.value&&searchKind.value!=='tools'?[]:catalog.filter(x=>available(x.tile)&&matches(x,q,'')),records=searchRecords(q).filter(x=>!searchKind.value||searchKind.value===x.kind);
 showGroups(host,tools);
 for(const kind of ['student','staff','class']){
  const matches=records.filter(r=>r.kind===kind);if(!matches.length)continue;
  const section=document.createElement('section'),h=document.createElement('h3'),list=document.createElement('div');section.className='liquid-group';h.className='tool-category-title';uiText(h,kind==='student'?'Students':kind==='class'?'Classes':'Staff');list.className='tool-category-list';
  for(const r of matches.slice(0,30)){
   const b=document.createElement('button'),copy=document.createElement('span'),name=document.createElement('b'),detail=document.createElement('small');
   b.type='button';b.className='liquid-row';name.textContent=r.title||r.id;detail.textContent=r.detail;copy.append(name,detail);b.append(groupIcon(kind==='student'?'Student records':kind==='class'?'Attendance':'Staff & access'),copy);
   b.onclick=()=>{if(isBusy()||!searchRecords($('uxQuery').value).some(x=>x.kind===r.kind&&x.id===r.id))return;$('m-ux-search').close();dispatchEvent(new CustomEvent('liquidrecordopen',{detail:{kind:r.kind,id:r.id}}));};list.append(b);
  }
  section.append(h,list);host.append(section);
 }
 const shown=tools.length+Math.min(30,records.filter(r=>r.kind==='student').length)+Math.min(30,records.filter(r=>r.kind==='staff').length)+Math.min(30,records.filter(r=>r.kind==='class').length);
 $('uxSearchCount').textContent=q.trim()?shown+' / '+(tools.length+records.length):'';
 $('uxSearchEmpty').hidden=shown!==0;
}
let searchTimer;
$('uxQuery').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(renderSearch,100);});
$('uxClear').onclick=()=>{$('uxQuery').value='';renderSearch();$('uxQuery').focus();};
addEventListener('bentosearch',event=>{
 if(isBusy()||!currentAccess.home)return
 const query=$('uxQuery'),modal=$('m-ux-search')
 clearTimeout(searchTimer);searchKind.value=''
 query.value=String(event.detail||'')
 renderSearch()
 if(!modal.open)modal.showModal()
 query.focus()
})
$('uxSearchOpen').onclick=()=>{if(isBusy()||currentAccess.home!==true)return;$('uxQuery').value='';renderSearch();$('m-ux-search').showModal();$('uxQuery').focus();};
$('m-ux-search').addEventListener('close',()=>{clearTimeout(searchTimer);searchKind.value='';$('uxQuery').value='';$('uxSearchResults').replaceChildren();});
$('m-ux-search').addEventListener('keydown',e=>{
 if(!['ArrowDown','ArrowUp'].includes(e.key))return;
 const buttons=[...$('uxSearchResults').querySelectorAll('button')],idx=buttons.indexOf(document.activeElement);if(!buttons.length)return;
 e.preventDefault();buttons[idx<0?0:Math.max(0,Math.min(buttons.length-1,idx+(e.key==='ArrowDown'?1:-1)))].focus();
});
function activity(){
 $('uxActivitySync').textContent=$('syncLabel').textContent;
 $('uxActivityRefresh').disabled=$('syncButton').disabled;
 const next=$('smartCard'),action=$('smartAction');$('uxActivityNext').hidden=next.hidden||action.hidden;
 $('uxActivityNextTitle').textContent=$('smartTitle').textContent;$('uxActivityDetail').textContent=$('smartDetail').textContent;$('uxActivityAction').textContent=action.textContent;
}
$('uxActivityOpen').onclick=()=>{if(isBusy()||currentAccess.home!==true)return;activity();$('m-ux-activity').showModal();};
$('uxActivityRefresh').onclick=()=>{if(!$('syncButton').disabled)$('syncButton').click();};
$('uxActivityAction').onclick=()=>{if(isBusy()||$('smartCard').hidden||$('smartAction').hidden)return;$('m-ux-activity').close();if(currentSection!=='home')$('bottomNav').querySelector('[data-tab=home]').click();if(currentSection==='home')$('smartAction').click();};
function collapseFab(){$('uxFabActions').hidden=true;$('uxFabToggle').setAttribute('aria-expanded','false');}
let lastQuick=[];let aiAccess=false
addEventListener('institutionaccess',e=>{aiAccess=e.detail.permissions?.modules?.terminal===true;queueMicrotask(renderFab)})
function renderFab(){
 const host=$('uxFabActions');
 const ids=['admissionTile','studentManageTile','promotionTile','studentBulkTile'];
 const tools=currentSection==='home'?catalog.filter(c=>ids.includes(c.tile.id)&&available(c.tile)):currentSection==='office'?catalog.filter(c=>c.tile.closest('#admin')&&available(c.tile)):[];
 const ai=aiAccess&&currentAccess.studio===true&&['home','office'].includes(currentSection)
 const visible=currentAccess.home===true&&(ai||tools.length>=2)
 const signature=JSON.stringify([currentSection,visible,ai,tools.map(c=>[c.tile.id,c.title,c.detail])])
 if(host.dataset.layout===signature&&tools.every((c,i)=>lastQuick[i]===c.tile))return
 host.dataset.layout=signature
 lastQuick=tools.map(c=>c.tile)
 if(!visible)collapseFab()
 host.replaceChildren()
 $('uxFab').hidden=(!ai&&tools.length<2)||currentAccess.home!==true
 if(ai&&!$('uxFab').hidden){
  const chat=document.createElement('button');chat.type='button';chat.className='liquid-row';chat.title='Gurukul AI';chat.setAttribute('aria-label',chat.title)
  const icon=groupIcon('Analytics'),copy=document.createElement('span'),name=document.createElement('b'),arrow=document.createElement('span')
  icon.firstChild.setAttribute('d','M10 3l2.7 6.3L19 12l-6.3 2.7L10 21l-2.7-6.3L1 12l6.3-2.7zM19 2v6m-3-3h6')
  name.textContent=chat.title;copy.append(name);arrow.className='liquid-row-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='›';chat.append(icon,copy,arrow)
  chat.onclick=()=>{if(aiAccess&&currentAccess.studio&&!isBusy()){collapseFab();go('studio')}}
  host.append(chat)
 }
 if(!$('uxFab').hidden)host.append(...tools.map(finderButton));
}
$('uxFabToggle').onclick=()=>{if(isBusy())return;const open=$('uxFabActions').hidden;$('uxFabActions').hidden=!open;$('uxFabToggle').setAttribute('aria-expanded',String(open));};
document.addEventListener('click',e=>{if(!$('uxFab').contains(e.target))collapseFab();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('uxFabActions').hidden){collapseFab();$('uxFabToggle').focus();}});
addEventListener('sectionchange',e=>{if(currentSection!==e.detail)collapseFab();currentSection=e.detail;renderFab();});
addEventListener('syncstate',()=>{if($('m-ux-activity').open)queueMicrotask(activity);});
addEventListener('snapshotrefresh',()=>{if($('m-ux-search').open)renderSearch();if($('m-ux-activity').open)queueMicrotask(activity);});
addEventListener('navigationaccess',e=>{
 currentAccess=e.detail;navigation.setAccess(e.detail);
 if(e.detail.home!==true){for(const id of ['m-ux-search','m-ux-activity','m-glass-profile','drawer'])if($(id).open)$(id).close();}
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
 const t=k=>tr?tr.t(k):k;label.textContent=s.state==='refreshing'?t('Syncing data…'):s.state==='updating'?(time?t('Last synced')+' '+time:t('Sync pending')):s.state==='stale'?(time?t(reason)+' · '+t('Last synced')+' '+time:t(reason)+' · '+t('Retrying automatically')):s.state==='ready'?(time?t('Last synced')+' '+time:t('Up to date')):t('Waiting for sync');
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
toast.setAttribute('aria-live','polite');
toast.setAttribute('aria-atomic','true');
function hideNotification(){
 if(toast.matches?.('[popover]')&&typeof toast.hidePopover==='function'){
  try{toast.hidePopover()}catch{}
 }
 toast.classList.remove('notification-fallback')
}
new MutationObserver(() => {
  clearTimeout(timer);
  hideNotification()
  const text=toast.textContent.trim()
  toast.dataset.tone=/error|failed|cannot|could not|invalid|denied|offline|unable|wrong/i.test(text)?'red':/saved|success|completed|updated|sent|recorded/i.test(text)?'green':/pending|wait|retry/i.test(text)?'amber':'blue'
  if(!text)return
  try{
   if(typeof toast.showPopover!=='function')throw Error()
   toast.popover='manual'
   toast.showPopover()
  }catch{
   toast.removeAttribute('popover')
   toast.classList.add('notification-fallback')
  }
  timer=setTimeout(hideNotification,6500)
}).observe(toast,{childList:true,characterData:true,subtree:true});
toast.addEventListener('click',hideNotification)

window.gurukulBack=()=>{
 if(isBusy())return true;
 if(document.documentElement.dataset.tvDedicated==='true')return true;
 const d=[...document.querySelectorAll('dialog[open]')].pop();
 if(d){if(d===drawer)closeDrawer();else if(d.id==='ask')d.close('no');else back(d);return true;}
 const current=navigation.current();if(navigation.back()){scrollPositions.set(current,window.scrollY||0);renderTab();window.scrollTo(0,scrollPositions.get(navigation.current())||0);return true;}
 return false;
};

$('backPage').onclick=()=>{
 if(navigation.current()==='live'&&!isBusy()){
  if(!window.gurukulBack())go('home')
  recordRoute26(true);return
 }
 if(routeHost.history.state?.guard===guard26&&guard26&&routeHost.history.state.level>0&&!isBusy())routeHost.history.back()
 else window.gurukulBack()
};

addEventListener('gurukulLanguage',()=>{rebuildTools();renderSync(syncState());});

// Persist no user ID, token, record ID or form values in browser history.
let guard26='',level26=0
function recordRoute26(replace=false){
 if(!guard26||currentAccess.home!==true)return
 const state={guard:guard26,level:level26+(replace?0:1),tab:navigation.current()}
 try{
  if(window!==top&&parent.document.getElementById('staffPortal')){
   parent.history[replace?'replaceState':'pushState']({...state,staffShell:true},'',parent.location.pathname+parent.location.search+'#staff/'+state.tab)
  }else history[replace?'replaceState':'pushState'](state,'')
  level26=state.level
 }
 catch{guard26=''} // restricted embed keeps native in-portal Back
}
addEventListener('signedin',()=>{
 guard26=Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-')
 level26=0;queueMicrotask(()=>{
  const requested=routeHost.location.hash.match(/^#staff\/([a-z]+)$/)?.[1]
  recordRoute26(true)
  if(requested&&requested!=='home'&&currentAccess[requested]===true)go(requested)
 })
})
const routeHost=(()=>{try{if(window!==top&&parent.document.getElementById('staffPortal'))return parent}catch{}return window})()
 const onRoute27=event=>{
 const state=event.state
 if(!guard26||state?.guard!==guard26||currentAccess.home!==true||$('portal').hidden)return
 const old=navigation.current()
 level26=state.level
 if(isBusy()||document.querySelector('dialog[open]')){
  if(!isBusy())window.gurukulBack()
  recordRoute26(true);return
 }
 const tab=currentAccess[state.tab]===true?state.tab:'home'
 if(old!==tab&&navigation.go(tab)){
  scrollPositions.set(old,window.scrollY||0);renderTab()
  window.scrollTo(0,scrollPositions.get(tab)||0)
 }
 if(tab!==state.tab)recordRoute26(true)
}
routeHost.addEventListener('popstate',onRoute27)
addEventListener('pagehide',()=>routeHost.removeEventListener('popstate',onRoute27),{once:true})
addEventListener('pagehide',e=>{if(guard26&&e.persisted)$('portal').hidden=true})
addEventListener('pageshow',e=>{if(guard26&&e.persisted&&!document.documentElement.hasAttribute('data-registered-pc'))location.reload()})
addEventListener('beforeunload',e=>{
 if(guard26&&isBusy()&&!$('portal').hidden){e.preventDefault();e.returnValue=true}
})

 // Work within the current permission-filtered catalogue.
 addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&currentAccess.home===true&&!document.querySelector('dialog[open]')){
   e.preventDefault();$('uxSearchOpen').click()
  }
 })
 const help27=document.createElement('button')
 help27.type='button';help27.textContent='Quick tour';help27.className='ghost'
 $('m-glass-profile')?.append(help27)
 help27.onclick=()=>{
  const d=document.createElement('dialog'),title=document.createElement('h3'),desc=document.createElement('p'),next=document.createElement('button'),exit=document.createElement('button')
  const slides=document.documentElement.lang==='hi'?[['मॉड्यूल','मॉड्यूल में आपके लिए उपलब्ध काम देखें।'],['खोज','खोज के लिए Ctrl + K दबाएँ।'],['गतिविधि','गतिविधि खोलकर नए संदेश देखें।']]:[['Modules','Open Modules to see the tools available to your account.'],['Search','Press Ctrl + K or tap Search to find a tool or a record.'],['Activity','Open Activity to check updates. Return to Profile to adjust appearance and language.']]
  let i=0
  const paint=()=>{title.textContent=(i+1)+' / 3 · '+slides[i][0];desc.textContent=slides[i][1];next.hidden=i===2;if(next.hidden)exit.focus()}
  desc.setAttribute('aria-live','polite');d.setAttribute('aria-label','Quick tour')
  exit.textContent='Close';exit.onclick=()=>d.close();next.textContent='Next';next.onclick=()=>{i++;paint()}
  d.onclose=()=>d.remove();d.append(title,desc,next,exit);document.body.append(d);paint();d.showModal()
 }
 function label27(b){
  const text=b.getAttribute('aria-label')||b.textContent.trim()
  if(!b.title&&text&&text.length<90)b.title=text
  if(/whatsapp|व्हाट्सऐप/i.test(text)&&text.length<90)b.classList.add('wa-action27')
 }
 document.querySelectorAll('button').forEach(label27)
 new MutationObserver(records=>{
  for(const r of records)for(const n of r.addedNodes){
   if(n.nodeType!==1)continue
   if(n.matches('button'))label27(n)
   else if(n.childElementCount)n.querySelectorAll('button').forEach(label27)
  }
 }).observe(document.body,{childList:true,subtree:true})

document.documentElement.dataset.controlsReady='true'
