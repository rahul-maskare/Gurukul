/* Fail-safe controls are intentionally independent of the main ES modules. */
(function(){
 const section=document.getElementById('sessionStart');
 const status=document.getElementById('sessionStatus');
 const retry=document.getElementById('sessionRetry');
 const swap=document.getElementById('sessionSwitch');
 if(!section||!status||!retry||!swap)return;
 // Main app replaces these handlers once loaded.
 if(!retry.onclick)retry.onclick=()=>location.reload();
 if(!swap.onclick)swap.onclick=()=>{
  if(!confirm('Sign out of this device and use another account?'))return;
  try{localStorage.removeItem('token');sessionStorage.removeItem('gurukulTabToken');}catch{}
  location.reload();
 };
 const warn=()=>{
  if(section.hidden)return;
  if(section.dataset.phase==='boot'){
   status.textContent='The portal scripts are taking longer to load. Retry connection or reload the portal.';
   retry.disabled=false;
  }else if(section.dataset.phase==='loading'){
   status.textContent='The server is taking longer than expected. Your saved login is protected. You can wait or reload the portal.';
  }
 };
 setTimeout(warn,8000);
})();
