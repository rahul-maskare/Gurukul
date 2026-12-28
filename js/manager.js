export function openManager(){
 const dialog=document.createElement('dialog'),frame=document.createElement('iframe')
 dialog.style.cssText='width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;padding:0;border:0;margin:0;overflow:hidden;inset:0;transform:none'
 frame.style.cssText='width:100%;height:100%;border:0'
 for(const [key,value] of Object.entries({position:'fixed',margin:'0',padding:'0',inset:'0',transform:'none',animation:'none',border:'none','border-radius':'0','max-height':'100dvh','max-width':'100vw',width:'100vw',overflow:'hidden'}))dialog.style.setProperty(key,value,'important')
 frame.style.cssText+=';display:block!important;margin:0!important;padding:0!important;position:absolute!important;inset:0!important;border:none!important;max-height:100%!important'
 dialog.style.setProperty('translate','none','important')
 frame.title='Public Website Manager';dialog.className='cms-window28'
 const base=new URL('../',import.meta.url).href
 // Start the authorized read in parallel with the editor bundle.
 frame.__initialEdit=import('./connection.js').then(m=>m.request('edit',{},true))
 frame.__initialEdit.catch(()=>{})
 frame.__publishComplete=()=>{
  try{const shell=window.parent.document.getElementById('staffPortal');if(shell)shell.dataset.published='yes'}catch{}
 }
 frame.srcdoc='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><base href="'+base+'"><link rel="stylesheet" href="css/editor.css?v=2026.12.28"><link rel="stylesheet" href="css/experience.css?v=7"><script src="js/experience.js?v=7"></script><link rel="stylesheet" href="css/workshop.css?v=7"></head><body><div id="editor"><div id="gBoot7" role="status" aria-label="Loading editor"><img src="assets/loading.gif" alt="" width="74" height="74"></div></div><script type="module" src="js/bento/UI.js?v=28u7"></script><script type="module" src="js/editor.js?v=28u7"></script></body></html>'
 dialog.oncancel=e=>{if(!confirm('Close the editor? Unsaved changes will be lost.'))e.preventDefault()}
 const fit=()=>{
  const v=window.visualViewport
  dialog.style.setProperty('height',(v?.height||innerHeight)+'px','important')
  dialog.style.setProperty('top',(v?.offsetTop||0)+'px','important')
  const gap=frame.getBoundingClientRect().top-(v?.offsetTop||0)
  if(gap>0)frame.style.setProperty('height',Math.max(160,(v?.height||innerHeight)-gap)+'px','important')
  else frame.style.setProperty('height','100%','important')
 }
 let observer
 // Only offer a restart while the editor has not mounted. Never discard a live draft.
 const startup=setTimeout(()=>{
  const doc=frame.contentDocument,boot=doc?.getElementById('gBoot7')
  if(!boot||!dialog.open)return
  const message=doc.createElement('p')
  message.textContent='Website editor is taking longer than expected. Check your connection.'
  message.setAttribute('role','alert')
  const retry=doc.createElement('button'),close=doc.createElement('button')
  retry.type=close.type='button'
  retry.textContent='Retry'
  close.textContent='Close'
  retry.onclick=()=>{if(boot.isConnected){dialog.close();openManager()}}
  close.onclick=()=>dialog.close()
  const box=doc.createElement('section')
  box.append(message,retry,close)
  boot.replaceChildren(box)
 },30000)
 frame.onload=()=>{
  fit();const doc=frame.contentDocument
  if(!doc?.getElementById('editor'))return
  observer?.disconnect()
  if(!doc.getElementById('gBoot7'))clearTimeout(startup)
  let active=null,previous=null
  observer=new MutationObserver(()=>{
   if(!doc.getElementById('gBoot7'))clearTimeout(startup)
   const preview=doc.querySelector('iframe[title="Website preview"]')
   if(preview===active)return
   active=preview;doc.body.classList.toggle('previewOpen',!!preview)
   if(!preview){previous?.focus();return}
   previous=doc.activeElement
   // React owns srcdoc. A second navigation here could clear a partially rendered preview.
   preview.setAttribute('loading','eager')
   const close=preview.previousElementSibling
   if(!close)return
   close.classList.add('previewClose')
   close.focus({preventScroll:true})
  })
  observer.observe(doc.getElementById('editor'),{childList:true,subtree:true})
 }
 const cancel=dialog.oncancel
 dialog.oncancel=e=>{
  const button=frame.contentDocument?.querySelector('.previewClose')
  if(button){e.preventDefault();button.click()}else cancel(e)
 }
 window.visualViewport?.addEventListener('resize',fit)
 dialog.onclose=()=>{clearTimeout(startup);observer?.disconnect();window.visualViewport?.removeEventListener('resize',fit);dialog.remove()}
 dialog.append(frame);document.body.append(dialog);dialog.showModal();fit()
}
