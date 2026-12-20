// One entry point. The staff document is part of this build, never supplied by CMS.
const portal=document.getElementById('staffPortal')
const site=document.getElementById('publicSite')
const retry=document.getElementById('retrySite')
const lang=new URLSearchParams(location.search).get('lang')==='hi'?'hi':'en'
let loaded=false, loading=false, lastFocus
const schoolDefault=document.getElementById('welcomeName').textContent
const identityKey='school.home.'+location.pathname+'.'+lang
function badge(name,logo,motto='',tagline=''){
 document.getElementById('welcomeMotto').textContent=motto
 document.getElementById('welcomeTagline').textContent=tagline
 if(name)document.getElementById('welcomeName').textContent=name
 if(logo&&/^data:image\/png;base64,/.test(logo))document.getElementById('welcomeLogo').src=logo
}
try{const cached=JSON.parse(localStorage.getItem(identityKey));if(cached)badge(cached.name,cached.logo,cached.motto,cached.tagline)}catch{}
function fitStaff(){
 if(!portal.open||!window.visualViewport)return
 portal.style.height=visualViewport.height+'px'
 portal.style.top=visualViewport.offsetTop+'px'
}
window.visualViewport?.addEventListener('resize',fitStaff)
window.visualViewport?.addEventListener('scroll',fitStaff)
function closeLogin(){
 portal.close();portal.classList.remove('workspace')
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
  const workspace=frame.contentDocument?.getElementById('portal')
  if(workspace){
   const sync=()=>{portal.classList.toggle('workspace',!workspace.hidden);fitStaff()}
   new MutationObserver(sync).observe(workspace,{attributes:true,attributeFilter:['hidden']});sync()
  }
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
 msg.textContent=''
 try{
  const [{render},{hydrate},data]=await Promise.all([
   import('./render.js'),import('./hydrate.js?v=3.20.4'),
   import('./connection.js').then(m=>m.request('config'))
  ])
  if(!data){
   try{localStorage.removeItem(identityKey)}catch{}
   badge(schoolDefault,'');document.getElementById('welcomeLogo').src='assets/logo.webp'
   msg.textContent=lang==='hi'?'विद्यालय की वेबसाइट प्रकाशित नहीं है।':'The school website is not published.'
   retry.hidden=false
   return
  }
  const open=data.admissionOpen===true&&data.choices?.length
  if(!open){
   data.doc.sections=data.doc.sections.filter(s=>s.kind!=='admissions')
   data.feed=data.feed.filter(n=>n.kind!=='admission_call')
  }
  const model=new DOMParser().parseFromString(render(data,lang),'text/html')
  const main=model.querySelector('main'),settings=model.querySelector('#settings'),viewer=model.querySelector('#viewer')
  if(!main||!settings||!viewer)throw Error()
  const school=data.schoolInfo||{},logo=school.logoUrl||''
  const name=data.doc.brand.schoolName[lang]||school.name
  const hero=data.doc.sections.find(s=>s.kind==='hero'&&s.enabled)
  const motto=hero?.fields?.find(x=>x.id==='f0')?.value?.[lang]||''
  const tagline=data.doc.brand.tagline?.[lang]||''
  try{localStorage.setItem(identityKey,JSON.stringify({name,logo,motto,tagline}))}catch{}
  if(/^data:image\/png;base64,/.test(logo)||!data.doc.brand.logoUrl){
   for(const box of main.querySelectorAll('[data-id=headerLogoBox],[data-id=heroEmblemBox]')){
    const img=document.createElement('img')
    img.src=logo||'assets/logo.webp';img.alt=name;img.className='w-full h-full object-contain'
    box.replaceChildren(img)
   }
  }
  const admission=main.querySelector('[data-kind=admissions]')
  for(const link of main.querySelectorAll('a[href="#admissions"]')){
   if(!admission)link.remove()
   else link.href='#'+admission.id
  }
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
  try{hydrate(false,data)}catch(err){site.replaceChildren(fallback);throw err}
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
