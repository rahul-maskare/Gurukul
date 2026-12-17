/* One persistent receipt per action context; never claim success before a server response. */
export function clearReceipt(context){
 const host=context?.closest?.('dialog')||context?.closest?.('section')||context;
 if(host)host.querySelector(':scope > .operation-receipt')?.remove();
}
export function receipt(context,message,kind='success'){
 const host=context?.closest?.('dialog')||context?.closest?.('section')||context;
 if(!host||host.tagName==='DIALOG'&&!host.open){
  const global=document.getElementById('msg');if(global){if(globalThis.GurukulI18n)globalThis.GurukulI18n.text(global,message);else global.textContent=String(message);}return;
 }
 clearReceipt(context);
 const status=document.createElement('div');status.className='operation-receipt no-print';status.dataset.kind=kind;
 status.setAttribute('role',kind==='error'?'alert':'status');status.setAttribute('aria-live','polite');status.tabIndex=-1;
 if(globalThis.GurukulI18n)globalThis.GurukulI18n.text(status,message);else status.textContent=String(message);
 const title=host.querySelector(':scope > h3,:scope > h2');if(title)title.after(status);else host.prepend(status);
 if(host.tagName==='DIALOG')host.scrollTop=0;
 status.scrollIntoView?.({block:'nearest',behavior:'instant'});
}
export function finish(context,message,{reset=true,kind='success'}={}){
 if(reset)context.reset();
 receipt(context,message,kind);
}
