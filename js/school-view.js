(()=>{
 const root=document.documentElement,os=matchMedia('(prefers-color-scheme:dark)')
 function sync(){
  let pref='system'
  try{pref=localStorage.getItem('gurukul.appearance')||pref}catch{}
  root.dataset.appearance=['light','dark'].includes(pref)?pref:os.matches?'dark':'light'
  document.querySelectorAll('.schoolMode').forEach(el=>el.value=pref)
 }
 sync()
 os.addEventListener?.('change',sync)
 addEventListener('storage',sync)
 addEventListener('pageshow',sync)
 document.addEventListener('change',e=>{
  if(!e.target.matches('.schoolMode'))return
  const value=e.target.value
  try{localStorage.setItem('gurukul.appearance',value)}catch{}
  root.dataset.appearance=value==='system'?(os.matches?'dark':'light'):value
 })
 document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.schoolNav details[open]').forEach(d=>d.open=false)})
 document.addEventListener('click',e=>{
  for(const d of document.querySelectorAll('.schoolNav details[open]'))if(!d.contains(e.target)||e.target.closest('a'))d.open=false
  if(e.target.closest('.softTools'))queueMicrotask(sync)
 })
 document.addEventListener('DOMContentLoaded',()=>{
  sync()
  document.querySelectorAll('.schoolYear').forEach(el=>el.textContent=new Date().getFullYear())
  if(document.body.dataset.route==='login')location.replace('../#staff')
 })
})()
