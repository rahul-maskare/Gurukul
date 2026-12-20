export function openManager(){
 const dialog=document.createElement('dialog'),frame=document.createElement('iframe')
 dialog.style.cssText='width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;padding:0;border:0;margin:0'
 frame.style.cssText='width:100%;height:100%;border:0'
 frame.title='Public Website Manager'
 const base=new URL('../',import.meta.url).href
 frame.srcdoc='<!doctype html><html><head><meta charset="utf-8"><base href="'+base+'"><link rel="stylesheet" href="css/editor.css"></head><body><div id="editor">Loading…</div><script type="module" src="js/editor.js"></script></body></html>'
 dialog.oncancel=e=>{if(!confirm('Close the editor? Unsaved changes will be lost.'))e.preventDefault()}
 dialog.onclose=()=>dialog.remove()
 dialog.append(frame);document.body.append(dialog);dialog.showModal()
}
