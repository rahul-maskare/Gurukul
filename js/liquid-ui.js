// Presentation components: native selects remain the single source of truth.
// No network operations, persisted records, or permission changes.
export function gestureChoice(dx,dy,width,index,count){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dx)<24||Math.abs(dx)<=Math.abs(dy)*1.5||count<2)return index;
 return Math.max(0,Math.min(count-1,index+Math.sign(dx)*Math.max(1,Math.round(Math.abs(dx)/Math.max(44,width/count)))));
}
export function keyboardChoice(key,index,count){
 if(key==='ArrowRight'||key==='ArrowDown')return (index+1)%count;
 if(key==='ArrowLeft'||key==='ArrowUp')return (index+count-1)%count;
 if(key==='Home')return 0;if(key==='End')return count-1;
 return index;
}
const ids=['rollFilter','promotionFilter','reportType','directoryStatus','manageStatus'];
const components=new Map();
// Only the authorized bootstrap data, and only fields needed by the search row.
export function scopedSearchRecords(data,q,scope,matches){
 if(!data||!String(q||'').trim())return [];
 const records=[];
 if(scope.students)for(const r of data.studentList||[])if(matches(q,r.name,r.id,r.cls))records.push({kind:'student',id:r.id,title:r.name,detail:[r.id,r.cls].filter(Boolean).join(' · ')});
 if(scope.staff&&data.role==='ADMIN')for(const r of data.directory?.users||[])if(r.role!=='STUDENT'&&matches(q,r.name,r.id,r.role,r.classes))records.push({kind:'staff',id:r.id,title:r.name,detail:[r.id,r.role].filter(Boolean).join(' · ')});
 if(scope.classes)for(const cls of Object.keys(data.rosters||{}))if(matches(q,cls))records.push({kind:'class',id:cls,title:cls,detail:''});
 return records;
}
function eligible(select){
 return select&&!select.multiple&&select.options.length>=2&&select.options.length<=6&&[...select.options].every(o=>!o.disabled)&&!select.required;
}
function createSegment(select){
 if(!eligible(select)||components.has(select))return;
 const wrap=document.createElement('div'),track=document.createElement('div'),indicator=document.createElement('span');
 wrap.className='liquid-segment';track.className='liquid-segment-track';track.setAttribute('role','radiogroup');
 track.setAttribute('aria-label',select.getAttribute('aria-label')||select.closest('label')?.firstChild?.textContent?.trim()||'Options');
 indicator.className='liquid-segment-indicator';indicator.setAttribute('aria-hidden','true');track.append(indicator);wrap.append(track);
 select.insertAdjacentElement('afterend',wrap);
 const originalTab=select.getAttribute('tabindex');select.tabIndex=-1;select.setAttribute('aria-hidden','true');select.classList.add('liquid-native-select');
 let signature='',buttons=[],gesture=null,suppressUntil=0;
 const options=()=>[...select.options];
 function sync(){
  if(!eligible(select)){
   observer.disconnect();select.removeEventListener('change',sync);wrap.remove();select.classList.remove('liquid-native-select');select.removeAttribute('aria-hidden');
   if(originalTab==null)select.removeAttribute('tabindex');else select.setAttribute('tabindex',originalTab);
   components.delete(select);return;
  }
  const opts=options(),next=JSON.stringify(opts.map(o=>[o.value,o.textContent]));
  if(next!==signature){
   signature=next;buttons.forEach(b=>b.remove());buttons=opts.map((option,i)=>{
    const b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.className='liquid-segment-option';
    // Option text may already be translated; do not change select values.
    b.textContent=option.textContent;
    b.addEventListener('click',e=>{e.preventDefault();if(Date.now()>=suppressUntil)choose(i);});
    b.addEventListener('keydown',e=>{if(!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();const n=keyboardChoice(e.key,i,buttons.length);choose(n);buttons[n]?.focus();});
    track.append(b);return b;
   });
   track.style.setProperty('--segment-count',String(opts.length));
  }
  const idx=Math.max(0,select.selectedIndex);
  track.style.setProperty('--segment-index',String(idx));wrap.hidden=select.hidden;
  buttons.forEach((b,i)=>{b.disabled=select.disabled;b.setAttribute('aria-checked',String(i===idx));b.tabIndex=i===idx?0:-1;});
 }
 function choose(i){
  if(document.getElementById('requestLoading')||select.disabled||select.hidden||i<0||i>=select.options.length)return;
  if(select.selectedIndex!==i){select.selectedIndex=i;select.dispatchEvent(new Event('change',{bubbles:true}));}
  sync();
  const b=buttons[i];if(b){if(b.offsetLeft<wrap.scrollLeft)wrap.scrollLeft=b.offsetLeft;else if(b.offsetLeft+b.offsetWidth>wrap.scrollLeft+wrap.clientWidth)wrap.scrollLeft=b.offsetLeft+b.offsetWidth-wrap.clientWidth;}
 }
 track.addEventListener('pointerdown',e=>{if(e.button!==0||select.disabled)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,index:select.selectedIndex};},{passive:true});
 track.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
  const next=gestureChoice(dx,dy,track.clientWidth,gesture.index,buttons.length);
  if(Math.abs(dx)>=24&&Math.abs(dx)>Math.abs(dy)*1.5){suppressUntil=Date.now()+350;choose(next);buttons[next]?.focus({preventScroll:true});}
  gesture=null;
 },{passive:true});
 for(const name of ['pointercancel','pointerleave'])track.addEventListener(name,()=>{gesture=null;});
 select.addEventListener('change',sync);
 const observer=new MutationObserver(sync);observer.observe(select,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled','hidden','selected','label','value']});
 components.set(select,{sync,observer});sync();
}
function refreshSegments(){
 // Only known small filter selects, never large selectors or form record fields.
 for(const [select,c] of components)if(!select.isConnected){c.observer.disconnect();components.delete(select);}else c.sync();
 for(const id of ids)createSegment(document.getElementById(id));
 for(const select of document.querySelectorAll('select[data-liquid-segment]'))createSegment(select);
}
let pending=false;
function schedule(){if(pending)return;pending=true;queueMicrotask(()=>{pending=false;refreshSegments();});}
let dialogSequence=0;
function decorateDialog(dialog){
 if(dialog.dataset.liquidDialog)return;
 dialog.dataset.liquidDialog='true';
 const heading=dialog.querySelector('h3,h2');
 if(heading&&!dialog.hasAttribute('aria-labelledby')&&!dialog.hasAttribute('aria-label')){
  heading.id||=(dialog.id||'liquid-dialog-'+(++dialogSequence))+'-heading';dialog.setAttribute('aria-labelledby',heading.id);
 }
 if(dialog.id==='ask'||dialog.id==='drawer')return;
 const handle=document.createElement('div');handle.className='liquid-sheet-handle';handle.setAttribute('aria-hidden','true');dialog.prepend(handle);
 let start=null;
 // Only read-only sheets support drag-to-dismiss. Edit forms always keep the existing close workflow.
 const readable=()=>!dialog.querySelector('form,input,textarea,select,[contenteditable=true]')&&!document.querySelector('#requestLoading:not([hidden])');
 handle.addEventListener('pointerdown',e=>{if(readable()){start={y:e.clientY,id:e.pointerId};try{handle.setPointerCapture(e.pointerId);}catch{}}},{passive:true});
 handle.addEventListener('pointerup',e=>{if(start&&start.id===e.pointerId&&e.clientY-start.y>55&&readable()){const close=dialog.querySelector('.close');if(close)close.click();else dialog.close();}start=null;},{passive:true});
 handle.addEventListener('pointercancel',()=>{start=null;});
}
if(typeof document!=='undefined'){
 refreshSegments();
 for(const d of document.querySelectorAll('dialog'))decorateDialog(d);
 for(const event of ['sectionchange','navigationaccess','gurukulLanguage','signedin'])addEventListener(event,schedule);
 document.addEventListener('reset',schedule,true);
 document.addEventListener('focusin',schedule,true);
 // Only react to new dialogs and configured selects, not routine table updates.
 new MutationObserver(entries=>{
  for(const e of entries)for(const n of e.removedNodes||[])if(n.nodeType===1&&(n.matches('select[data-liquid-segment]')||n.childElementCount&&n.querySelector?.('select[data-liquid-segment]')))schedule();
  for(const e of entries)for(const n of e.addedNodes)if(n.nodeType===1){
   if(n.matches('select[data-liquid-segment]')||n.childElementCount&&n.querySelector?.('select[data-liquid-segment]'))schedule();
   if(n.matches('dialog'))decorateDialog(n);
   else if(n.childElementCount&&n.querySelectorAll){for(const d of n.querySelectorAll('dialog'))decorateDialog(d);}
  }
 }).observe(document.body,{childList:true,subtree:true});
}
