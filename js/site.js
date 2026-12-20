// One entry point. The staff document is part of this build, never supplied by CMS.
const portal=document.getElementById('staffPortal')
const site=document.getElementById('publicSite')
const retry=document.getElementById('retrySite')
const lang=new URLSearchParams(location.search).get('lang')==='hi'?'hi':'en'
let loaded=false, loading=false, lastFocus
function fitStaff(){
 if(!portal.open||!window.visualViewport)return
 portal.style.height=visualViewport.height+'px'
 portal.style.top=visualViewport.offsetTop+'px'
}
window.visualViewport?.addEventListener('resize',fitStaff)
window.visualViewport?.addEventListener('scroll',fitStaff)
function closeLogin(){
 portal.close()
 portal.querySelector('iframe')?.remove()
 document.documentElement.style.overflow=''
 if(location.hash==='#staff')history.replaceState(null,'',location.pathname+location.search)
 lastFocus?.focus()
 if(!loaded)start()
}
function openLogin(){
 if(portal.open)return
 lastFocus=document.activeElement
 const frame=document.createElement('iframe')
 frame.title='Staff / Institute Login'
 frame.allow="microphone 'self'; geolocation 'self'; camera 'self'"
 frame.style.cssText='display:block;width:100%;height:100%;border:0'
 frame.onload=()=>{
  const home=frame.contentDocument?.getElementById('returnSchool')
  if(home)home.onclick=closeLogin
 }
 frame.srcdoc=document.getElementById('staffDocument').content.textContent
 portal.append(frame)
 portal.showModal();fitStaff()
 document.documentElement.style.overflow='hidden'
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  frame.animate?.([{opacity:.5,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:200,easing:'ease-out'})
}
portal.oncancel=e=>{
 e.preventDefault()
 if(portal.querySelector('iframe')?.contentDocument?.getElementById('landing')?.getClientRects().length)closeLogin()
}
site.addEventListener('click',e=>{
 if(e.target.closest('[data-command=openLoginModal],a[href="/staff/index.html"],a[href="#staff"]')){
  e.preventDefault();openLogin()
 }
})
addEventListener('hashchange',()=>{if(location.hash==='#staff')openLogin()})
async function start(){
 if(loading||loaded)return
 loading=true
 retry.hidden=true
 const msg=document.getElementById('message')
 msg.textContent='Loading… · कृपया प्रतीक्षा करें'
 try{
  const [{render},{hydrate},data]=await Promise.all([
   import('./render.js'),import('./hydrate.js?v=3.20.3'),
   import('./connection.js').then(m=>m.request('config'))
  ])
  if(!data){
   msg.textContent=lang==='hi'?'विद्यालय की वेबसाइट प्रकाशित नहीं है।':'The school website is not published.'
   retry.hidden=false
   return
  }
  const model=new DOMParser().parseFromString(render(data,lang),'text/html')
  const main=model.querySelector('main'),settings=model.querySelector('#settings'),viewer=model.querySelector('#viewer')
  if(!main||!settings||!viewer)throw Error()
  for(const link of main.querySelectorAll('a[href="/staff/index.html"],a[data-command=openLoginModal]')){
   link.href='#staff';link.removeAttribute('target')
  }
  if(!main.querySelector('[data-command=openLoginModal],a[href="#staff"]')){
   const login=document.createElement('button')
   login.dataset.command='openLoginModal';login.className='submit320'
   login.textContent=lang==='hi'?'कर्मचारी प्रवेश':'Staff / Institute Login'
   main.prepend(login)
  }
  while(portal.open)await new Promise(resolve=>portal.addEventListener('close',resolve,{once:true}))
  document.documentElement.lang=lang
  document.title=model.title
  for(const el of model.head.querySelectorAll('style,meta[name=description],meta[property],link[rel=icon],script[type="application/ld+json"]'))document.head.append(el)
  document.body.className=model.body.className
  const fallback=site.firstElementChild
  site.replaceChildren(main,viewer,settings)
  try{hydrate(false)}catch(err){site.replaceChildren(fallback);throw err}
  loaded=true
  if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
 }catch{
  msg.textContent=lang==='hi'?'वेबसाइट लोड नहीं हुई। पुनः प्रयास करें या कर्मचारी प्रवेश चुनें।':'Could not load school information. Retry or use staff login.'
  retry.hidden=false
 }finally{loading=false}
}
retry.onclick=start
if(location.hash==='#staff')openLogin()
else start()
