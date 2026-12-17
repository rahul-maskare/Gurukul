(()=>{const allowed={language:['en','hi'],appearance:['system','light','dark'],effects:['auto','reduced','full']};
 const fallback={language:'en',appearance:'system',effects:'auto'};
 const read=key=>{let v;try{v=localStorage.getItem('gurukul.'+key);}catch{}return allowed[key]?.includes(v)?v:fallback[key];};
 const save=(key,value)=>{if(!allowed[key]?.includes(value))return false;try{localStorage.setItem('gurukul.'+key,value);}catch{}return true;};
 globalThis.GurukulPreferences={get:read,set:save};
})();
