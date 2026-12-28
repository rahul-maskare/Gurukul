import {requestHealth,isBusy} from './api.js?v=2026.12.27r5';
import {installNavigationGesture} from './navigation-gesture.js?v=2026.12.22';
const $=id=>document.getElementById(id);
let access={},section='home',role='';
const nav=$('bottomNav');
const destinations=[nav.querySelector('[data-tab=home]'),$('glassModulesOpen'),$('uxSearchOpen'),$('uxActivityOpen'),$('glassProfileOpen')];
const dialogDestinations=[['drawer',1],['m-ux-search',2],['m-ux-activity',3],['m-glass-profile',4]];
const gesture=installNavigationGesture(nav,destinations,{canStart:()=>access.home===true&&!isBusy(),select:button=>button.click()});
function navState(){
 const index=dialogDestinations.reduce((v,[id,i])=>$(id).open?i:v,section==='home'?0:1);
 const allowed=access.home===true;
 if(!allowed)gesture.cancel();
 for(const [i,b] of destinations.entries()){
  b.hidden=!allowed;
  b.dataset.active=String(i===index&&allowed);
  if(i===index&&allowed)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 }
 nav.style.setProperty('--liquid-index',String(index));
}
addEventListener('navigationaccess',e=>{access=e.detail;navState();});
addEventListener('sectionchange',e=>{section=e.detail;navState();});
for(const [id] of dialogDestinations){
 const modal=$(id);
 modal.addEventListener('close',navState);
 new MutationObserver(navState).observe(modal,{attributes:true,attributeFilter:['open']});
}
$('glassModulesOpen').onclick=()=>{if(access.home===true)$('menu').openDrawer ? $('menu').openDrawer() : $('menu').click();};
$('glassProfileOpen').onclick=()=>{
 if(access.home!==true)return;
 $('glassProfileName').textContent=$('drawerName').textContent;
 const tr=globalThis.GurukulI18n;const source=tr?.source($('drawerRole'))||$('drawerRole').textContent;if(tr)tr.text($('glassProfileRole'),source);else $('glassProfileRole').textContent=source;
 $('glassProfileInitial').textContent=$('drawerInitial').textContent;
 for(const id of ['glassProfileInitial']){
 const el=$(id),img=$('me');if(!el||!img||img.hidden||!img.getAttribute('src'))continue;
 const photo=img.cloneNode(false);photo.removeAttribute('id');photo.alt='';photo.style.cssText='width:100%;height:100%;border-radius:50%;object-fit:cover';el.replaceChildren(photo)
 }
 $('m-glass-profile').showModal();
};
$('glassProfileLogout').onclick=()=>{$('m-glass-profile').close();$('logout').click();};
addEventListener('institutionaccess',e=>{role=e.detail.role;$('glassHealth').hidden=role!=='ADMIN'||e.detail.permissions?.modules?.settings!==true;});
$('glassHealth').onclick=()=>{
 if(role!=='ADMIN'||$('glassHealth').hidden)return;
 $('drawer').close();const v=requestHealth();
 $('glassHealthText').textContent='This session only — no student data or request bodies are stored.\n\n'+(v.length?v.map(x=>x.action+' · '+x.count+' requests · '+x.failures+' failed · avg '+x.averageMs+' ms · max '+x.maxMs+' ms').join('\n'):'No measurements yet.');
 $('m-glass-health').showModal();
};
