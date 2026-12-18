// Drag the floating navigation indicator without changing the active page
// until release. Use the existing buttons so normal navigation guards apply.
const DRAG_THRESHOLD=9;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

// Measure once at pointerdown; the axis also supports a wide-screen side rail.
export function navigationGeometry(buttons){
 const rects=buttons.map(b=>b.getBoundingClientRect());
 if(rects.length<2||rects.some(r=>!r.width||!r.height))return null;
 const first=rects[0],last=rects[rects.length-1];
 const axis=Math.abs(last.left-first.left)>=Math.abs(last.top-first.top)?'x':'y';
 const centers=rects.map(r=>axis==='x'?r.left+r.width/2:r.top+r.height/2);
 if(centers.some((c,i)=>i>0&&c<=centers[i-1]))return null;
 return {axis,centers};
}
export function navigationPreview(centers,coordinate){
 const n=centers.length;
 if(n<2)return 0;
 if(coordinate<=centers[0])return 0;
 if(coordinate>=centers[n-1])return n-1;
 for(let i=1;i<n;i++){
  if(coordinate<=centers[i])return i-1+(coordinate-centers[i-1])/(centers[i]-centers[i-1]);
 }
 return n-1;
}

export function installNavigationGesture(nav,buttons,{canStart,select}){
 let gesture=null,suppressUntil=0,previewed=-1;
 const enabled=()=>canStart()&&!nav.hidden&&buttons.every(b=>!b.hidden&&!b.disabled);
 const axisPoint=(e,axis)=>axis==='x'?e.clientX:e.clientY;
 const active=()=>buttons.findIndex(b=>b.dataset.active==='true');
 function clearPreview(){
  delete nav.dataset.liquidDragging;
  nav.style.removeProperty('--liquid-preview-index');
  if(previewed>=0)delete buttons[previewed].dataset.liquidPreview;
  previewed=-1;
 }
 function finish(suppress=false){
  const g=gesture;
  gesture=null;
  if(suppress||g?.dragging)suppressUntil=Date.now()+500;
  clearPreview();
  if(g&&nav.hasPointerCapture?.(g.id)){
   try{nav.releasePointerCapture(g.id);}catch{/* pointer already ended */}
  }
 }
 function draw(e){
  const g=gesture;
  const last=g.centers.length-1;
  const index=clamp(navigationPreview(g.centers,axisPoint(e,g.axis)),0,last);
  g.choice=Math.round(index);
  nav.style.setProperty('--liquid-preview-index',String(index));
  if(previewed!==g.choice){
   if(previewed>=0)delete buttons[previewed].dataset.liquidPreview;
   previewed=g.choice;
   buttons[previewed].dataset.liquidPreview='true';
  }
 }
 nav.addEventListener('pointerdown',e=>{
  if(e.isPrimary===false||e.button!==0)return;
  if(gesture)finish(true);
  suppressUntil=0;
  if(!enabled()||active()<0)return;
  const geometry=navigationGeometry(buttons);
  if(!geometry)return;
  gesture={...geometry,id:e.pointerId,x:e.clientX,y:e.clientY,dragging:false,choice:active()};
 });
 nav.addEventListener('pointermove',e=>{
  const g=gesture;
  if(!g||g.id!==e.pointerId)return;
  if(!enabled()){finish(true);return;}
  if(!g.dragging){
   const dx=Math.abs(e.clientX-g.x),dy=Math.abs(e.clientY-g.y);
   const along=g.axis==='x'?dx:dy,cross=g.axis==='x'?dy:dx;
   // Leave vertical scrolling (horizontal scrolling on side rails) to the browser.
   if(cross>=DRAG_THRESHOLD&&cross>along*1.2){finish(true);return;}
   if(along<DRAG_THRESHOLD||along<cross*1.2)return;
   g.dragging=true;
   nav.dataset.liquidDragging='true';
   try{nav.setPointerCapture?.(g.id);}catch{/* capture may be unavailable */}
  }
  draw(e);
  if(e.cancelable)e.preventDefault();
 });
 nav.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  if(!gesture.dragging){finish();return;}
  if(!enabled()){finish(true);return;}
  draw(e);
  const choice=gesture.choice;
  finish(true);
  // No API request on move, no artificial selection on a cancelled or denied action.
  if(choice!==active()&&enabled())select(buttons[choice]);
 });
 nav.addEventListener('pointercancel',e=>{if(gesture?.id===e.pointerId)finish(true);});
 nav.addEventListener('lostpointercapture',e=>{if(e.target===nav&&gesture?.id===e.pointerId)finish(true);});
 nav.addEventListener('pointerleave',e=>{if(gesture?.id===e.pointerId&&!gesture.dragging)finish();});
 nav.addEventListener('click',e=>{
  // Pointer activation after a drag must not repeat the selected action.
  // Keyboard (detail 0) and our intentional button.click() still work normally.
  if(e.isTrusted&&e.detail>0&&Date.now()<suppressUntil){
   e.preventDefault();e.stopImmediatePropagation();
  }
 },true);
 globalThis.addEventListener?.('blur',()=>{if(gesture)finish(true);});
 globalThis.addEventListener?.('resize',()=>{if(gesture)finish(true);});
 return {cancel(){if(gesture)finish(true);}};
}
