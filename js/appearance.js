/* Appearance is a non-sensitive device preference. Never store school records here. */
(()=>{let mode='system';try{mode=globalThis.GurukulPreferences?.get('appearance')||localStorage.getItem('gurukul.appearance')||'system';}catch{}
if(!['light','dark','system'].includes(mode))mode='system';
function apply(value){if(!['light','dark','system'].includes(value))return;mode=value;
 if(mode==='system')delete document.documentElement.dataset.appearance;else document.documentElement.dataset.appearance=mode;
 try{globalThis.GurukulPreferences?globalThis.GurukulPreferences.set('appearance',mode):localStorage.setItem('gurukul.appearance',mode);}catch{}
 document.querySelectorAll('[data-appearance-picker]').forEach(e=>e.value=mode);
}
apply(mode);
document.addEventListener('DOMContentLoaded',()=>{document.querySelectorAll('[data-appearance-picker]').forEach(e=>{e.value=mode;e.addEventListener('change',()=>apply(e.value));});});
})();
