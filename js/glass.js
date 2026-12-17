import {requestHealth} from './api.js?v=3.8.1';
const $=id=>document.getElementById(id);
let access={},section='home',role='';
function navState(){
 const mine=document.querySelector('#bottomNav [data-tab=mine]'),cls=document.querySelector('#bottomNav [data-tab=class]');
 // Both remain reachable in the authorized module drawer. The capsule has at most five controls.
 cls.hidden=!access.class||!!access.mine&&section!=='class';
 mine.hidden=!access.mine||!!access.class&&section==='class';
 const visible=[...document.querySelectorAll('#bottomNav [data-tab]:not([hidden])')].some(b=>b.dataset.tab===section);
 $('glassModulesOpen').dataset.active=String(!visible);
}
addEventListener('navigationaccess',e=>{access=e.detail;navState();});
addEventListener('sectionchange',e=>{section=e.detail;navState();});
$('glassModulesOpen').onclick=()=>$('menu').click();
$('glassProfileOpen').onclick=()=>{
 $('glassProfileName').textContent=$('drawerName').textContent;
 const tr=globalThis.GurukulI18n;const source=tr?.source($('drawerRole'))||$('drawerRole').textContent;if(tr)tr.text($('glassProfileRole'),source);else $('glassProfileRole').textContent=source;
 $('glassProfileInitial').textContent=$('drawerInitial').textContent;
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
