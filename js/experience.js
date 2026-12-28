// Shared UI services for the portal, editor, and public entry.
(()=>{
 if(window.gActivity)return
 const tasks=new Set()
 let logo,timer
 function place(){
  if(!tasks.size)return
  if(!logo){
   logo=document.createElement('div');logo.id='gActivity';logo.setAttribute('role','status')
   logo.setAttribute('aria-label','Working · कृपया प्रतीक्षा करें')
   logo.append(Object.assign(new Image(),{src:new URL('assets/loading.gif',document.baseURI).href,alt:''}))
  }
  if(logo.showPopover){
   if(!logo.isConnected)document.body.append(logo)
   if(!logo.matches(':popover-open'))try{logo.popover='manual';logo.showPopover()}catch{logo.removeAttribute('popover')}
  }else{
   const host=Array.from(document.querySelectorAll('dialog[open]')).pop()||document.body
   if(logo.parentNode!==host)host.append(logo)
  }
 }
 window.gActivity=()=>{
  const key={};tasks.add(key)
  if(tasks.size===1)timer=setTimeout(place,matchMedia('(max-width:760px)').matches?120:330)
  const end=()=>{
   clearTimeout(timeout)
   if(!tasks.delete(key)||tasks.size)return
   clearTimeout(timer);logo?.remove()
  }
  const timeout=setTimeout(end,120000)
  return end
 }
 document.addEventListener('toggle',()=>{if(tasks.size&&logo?.isConnected)place()},true)
 document.addEventListener('DOMContentLoaded',()=>{
  const scope=document.getElementById('portal')
  const pick='button,label,legend,summary,h1,h2,h3,h4,th,td,small,strong,b,span,p,input,textarea,select,a,[role=status],[role=alert]'
  const ignored='[hidden],.print-only,.print-active,#reportPaper,#gActivity,svg,template,script,iframe'
  const pending=new Set(),repaired=new Set()
  const rgb=s=>s?.match(/[\d.]+/g)?.map(Number)
  const blend=(fg,bg,a)=>fg.slice(0,3).map((v,i)=>a*v+(1-a)*bg[i])
  const lum=c=>.05+c.slice(0,3).reduce((s,x,i)=>s+[.2126,.7152,.0722][i]*(x<10.315?x/3294.6:((x/255+.055)/1.055)**2.4),0)
  const ratio=(x,y)=>Math.max(x,y)/Math.min(x,y)
  let frame
  function flush(){
   frame=null
   const cache=new Map(),changes=[]
   function surface(e){
    if(!e)return document.documentElement.dataset.appearance==='dark'?[37,41,49]:[250,250,250]
    if(cache.has(e))return cache.get(e)
    const style=getComputedStyle(e),c=rgb(style.backgroundColor)
    const base=(!c||c.length<3)?surface(e.parentElement):c[3]===undefined||c[3]===1?c:blend(c,surface(e.parentElement),c[3])
    cache.set(e,base);return base
   }
   let count=0
   for(const e of pending){
    pending.delete(e)
    if(++count>160){pending.add(e);break}
    if(!e.isConnected||e.closest(ignored)||e.closest('.schoolArt'))continue
    if(!e.matches('select,input,textarea')&&![...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()))continue
    if(!e.getClientRects().length)continue
    const style=getComputedStyle(e),fg=rgb(style.color)
    if(!fg||fg.length<3||style.backgroundImage.includes('url('))continue
    const bg=surface(e),L=lum(bg)
    if(ratio(lum(blend(fg,bg,fg[3]??1)),L)<4.5){
     const col=ratio(.05,L)>ratio(1.05,L)?(ratio(.061,L)>=4.5?'#10202a':'#000'):'#fff'
     changes.push([e,col])
    }
   }
   for(const [el,c] of changes){el.setAttribute('data-g-ink',c);repaired.add(el)}
   if(pending.size)frame=requestAnimationFrame(flush)
  }
  function scan(node){
   if(node?.nodeType!==1||node.closest(ignored))return
   if(node.matches(pick))pending.add(node)
   if(node.childElementCount)node.querySelectorAll(pick).forEach(e=>pending.add(e))
   if(!frame&&pending.size)frame=requestAnimationFrame(flush)
  }
  const observer=new MutationObserver(entries=>{
   for(const r of entries){
    if(r.type==='attributes'){
     if(r.attributeName==='data-appearance'||r.attributeName==='open'||r.attributeName==='hidden'){
      for(const e of repaired)if(!e.isConnected||r.target.contains(e)){e.removeAttribute('data-g-ink');repaired.delete(e)}
      scan(r.target)
     }
    }else{
     if(r.target.matches?.(pick))scan(r.target)
     for(const n of r.addedNodes)scan(n)
    }
   }
   for(const el of repaired)if(!el.isConnected)repaired.delete(el)
  })
  observer.observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['hidden','open','data-appearance'],childList:true})
  scan(document.body)
  if(scope){
   // A single tooltip is shared by the rail, quick tabs and module picker.
   const tip=document.createElement('div');tip.id='gHint';tip.hidden=true;tip.setAttribute('aria-hidden','true')
   document.body.append(tip)
   const hide=()=>{tip.hidden=true}
   function show(e){
    const b=e.target.closest?.('#softRail button,#bottomNav button,#drawerTools .liquid-row')
    if(!b){hide();return}
    const label=b.getAttribute('aria-label')||b.title||b.querySelector('b')?.textContent
    if(!label)return
    if(b.closest('dialog'))b.closest('dialog').append(tip);else document.body.append(tip)
    tip.textContent=label;tip.hidden=false
    const u=b.getBoundingClientRect(),v=tip.offsetParent?.getBoundingClientRect(),left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,u.left+u.width/2-tip.offsetWidth/2))
    tip.style.left=left-(tip.parentNode===document.body?0:v?.left||0)+'px'
    tip.style.top=(u.top>55?u.top-tip.offsetHeight-6:u.bottom+6)-(tip.parentNode===document.body?0:v?.top||0)+'px'
   }
   for(const type of ['pointerover','focusin'])document.addEventListener(type,show)
   for(const type of ['pointerout','focusout','click','scroll','keydown'])document.addEventListener(type,hide,true)
  }
 })
})()

// Keep the outer page in place for nested dialogs, including older WebViews.
document.addEventListener('DOMContentLoaded',()=>{
 let restore=null
 function update(){
  const locked=!!document.querySelector('dialog[open],[aria-modal="true"]:not([hidden]):not(dialog)')
  if(locked&&!restore){
   const body=document.body,x=scrollX,y=scrollY,keys=['position','top','left','width'],values=keys.map(k=>[k,body.style.getPropertyValue(k),body.style.getPropertyPriority(k)])
   body.dataset.modal10=''
   if(!CSS.supports('selector(:has(dialog))')||/iPhone|iPad|iPod/.test(navigator.userAgent)){
    for(const [k,v] of Object.entries({position:'fixed',top:-y+'px',left:-x+'px',width:'100%'}))body.style.setProperty(k,v,'important')
   }
   restore=()=>{delete body.dataset.modal10;for(const [k,v,priority] of values)body.style.setProperty(k,v,priority);window.scrollTo({top:y,left:x,behavior:'instant'})}
  }else if(!locked&&restore){restore();restore=null}
 }
 new MutationObserver(records=>{
  if(records.some(r=>r.type==='attributes'?r.target.matches('dialog,[aria-modal]')||r.attributeName==='aria-modal':[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches('dialog,[aria-modal]')||n.querySelector('dialog,[aria-modal]')))))update()
 }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','aria-modal','hidden']})
 update()
})

;(()=>{
 // Route diagonal precision scrolling to the nearest vertical pane, preserving zoom and horizontal gestures.
 document.addEventListener('wheel',e=>{
  if(!e.cancelable||e.defaultPrevented||e.ctrlKey||e.metaKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return
  const dialog=e.target.closest?.('dialog[open]')
  if(!dialog||e.target.closest('select,textarea,[contenteditable=true]'))return
  for(let n=e.target;n&&n!==dialog.parentElement;n=n.parentElement){
   const max=n.scrollHeight-n.clientHeight
   if(max>1&&/auto|scroll/.test(getComputedStyle(n).overflowY)&&(e.deltaY<0?n.scrollTop>0:n.scrollTop<max-1)){
    n.scrollTop+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?n.clientHeight:1);e.preventDefault();return
   }
  }
 },{passive:false,capture:true})
})()

