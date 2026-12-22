/* Appearance is a non-sensitive device preference. Never store school records here. */
(()=>{let mode='system';try{mode=globalThis.GurukulPreferences?.get('appearance')||localStorage.getItem('gurukul.appearance')||'system';}catch{}
if(!['light','dark','system'].includes(mode))mode='system';
function apply(value){if(!['light','dark','system'].includes(value))return;mode=value;
 document.documentElement.dataset.appearance=mode==='system'?(window.matchMedia?.('(prefers-color-scheme: dark)')?.matches?'dark':'light'):mode;
 try{globalThis.GurukulPreferences?globalThis.GurukulPreferences.set('appearance',mode):localStorage.setItem('gurukul.appearance',mode);}catch{}
 document.querySelectorAll('[data-appearance-picker]').forEach(e=>e.value=mode);
}
apply(mode);
window.matchMedia?.('(prefers-color-scheme: dark)')?.addEventListener?.('change',()=>{if(mode==='system')apply(mode)});
document.addEventListener('DOMContentLoaded',()=>{document.querySelectorAll('[data-appearance-picker]').forEach(e=>{e.value=mode;e.addEventListener('change',()=>apply(e.value));});});
})();
