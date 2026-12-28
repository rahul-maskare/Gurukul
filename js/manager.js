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
 frame.srcdoc='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><base href="'+base+'"><link rel="stylesheet" href="css/editor.css?v=2026.12.28"></head><body><div id="editor"><div class="loading-panel" role="status">Loading…</div></div><script type="module" src="js/bento/UI.js?v=2026.12.27r5"></script><script type="module" src="js/editor.js?v=2026.12.27r5"></script></body></html>'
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
 frame.onload=()=>{
  fit();const doc=frame.contentDocument
  let active=null,previous=null
  observer=new MutationObserver(()=>{
   const preview=doc.querySelector('iframe[title="Website preview"]')
   if(preview===active)return
   active=preview;doc.body.classList.toggle('previewOpen',!!preview)
   if(!preview){previous?.focus();return}
   previous=doc.activeElement
   // React owns srcdoc. A second navigation here could clear a partially rendered preview.
   preview.setAttribute('loading','eager')
   const close=preview.previousElementSibling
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
 dialog.onclose=()=>{observer?.disconnect();window.visualViewport?.removeEventListener('resize',fit);dialog.remove()}
 dialog.append(frame);document.body.append(dialog);dialog.showModal();fit()
}
