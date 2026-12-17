/* Scroll-aware scheduling without touch blocking, DOM scans or per-frame work. */
(()=>{
 let last=0,choice='auto';const prefs=globalThis.GurukulPreferences;
 const now=()=>Date.now(),isScrolling=()=>last>0&&now()-last<900;
 document.addEventListener('scroll',()=>{last=now();},{passive:true,capture:true});
 function apply(value){if(!['auto','reduced','full'].includes(value))return;choice=value;document.documentElement.dataset.effects=value;prefs?.set('effects',value);for(const e of document.querySelectorAll('[data-effects-picker]'))e.value=value;}
 apply(prefs?.get('effects')||'auto');
 for(const e of document.querySelectorAll('[data-effects-picker]'))e.addEventListener('change',()=>apply(e.value));
 globalThis.GurukulMotion={isScrolling,whenIdle(fn,maxWait=2000){const started=now();function attempt(){if(!isScrolling()||now()-started>=maxWait)fn();else setTimeout(attempt,150);}setTimeout(attempt,0);},getEffects:()=>choice};
})();
