import {applySchoolLayout} from './school-layout.js?v=7'
import {publicTools} from './bento/UI.js?v=28u7'
// One entry point. The staff document is part of this build, never supplied by CMS.
const portal=document.getElementById('staffPortal')
const site=document.getElementById('publicSite')
const retry=document.getElementById('retrySite')
const lang=new URLSearchParams(location.search).get('lang')==='hi'?'hi':'en'
let attempts=0
let loaded=false, loading=false, lastFocus
const identityKey='school.home.'+location.pathname+'.'+lang
const icon=document.getElementById('schoolIcon')
const pngSrc=s=>typeof s==='string'&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(s)?s:''
const opening=document.getElementById('home325')
document.documentElement.lang=lang
if(lang==='hi')for(const el of opening.querySelectorAll('[data-hi325]'))el.textContent=el.dataset.hi325
opening.querySelector('[data-command=toggleLanguage]').onclick=()=>{
 location.search='?lang='+(lang==='en'?'hi':'en')
}
try{
 const cached=JSON.parse(localStorage.getItem(identityKey))
 if(cached?.name)for(const el of opening.querySelectorAll('[data-id=headerSchoolName],[data-id=heroTitle]'))el.textContent=cached.name
 if(pngSrc(cached?.logo)){
  icon.href=cached.logo
  for(const el of opening.querySelectorAll('header img,#hero img'))el.src=cached.logo
 }
 if(cached?.tagline)opening.querySelector('[data-i18n=headerSub]').textContent=cached.tagline
 if(cached?.motto)opening.querySelector('#hero [data-field=f0]').textContent=cached.motto
}catch{}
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
 if(history.state?.staffShell||location.hash.startsWith('#staff'))history.replaceState(null,'',location.pathname+location.search)
 if(portal.dataset.published==='yes'){location.reload();return}
 lastFocus?.focus()
 if(!loaded)start()
}
function openLogin(){
 if(portal.open)return
 if(!history.state?.staffShell)history.pushState({staffShell:true},'')
 lastFocus=document.activeElement
 const frame=document.createElement('iframe')
 frame.title='Staff / Institute Login'
 frame.allow="microphone 'self'; geolocation 'self'; camera 'self'; local-network-access 'self'"
 frame.style.cssText='display:block;width:100%;height:100%;border:0'
 frame.onload=()=>{
  if(!frame.contentDocument?.getElementById('login')&&!frame.contentDocument?.getElementById('portal')){
   if(portal.open)closeLogin()
   return
  }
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
addEventListener('popstate',e=>{
 if(portal.open&&!e.state?.staffShell)closeLogin()
 else if(!portal.open&&e.state?.staffShell)openLogin()
})
addEventListener('pageshow',e=>{if(!e.persisted||!portal.open)return
 // Restore via the normal authenticated boot path, retaining the authorized Live route.
 if(history.state?.staffShell&&location.hash==='#staff/live'){
  const frame=portal.querySelector('iframe')
  if(frame){frame.srcdoc=document.getElementById('staffDocument').content.textContent;return}
 }
 closeLogin()})
portal.oncancel=e=>{
 e.preventDefault()
 if(portal.querySelector('iframe')?.contentDocument?.getElementById('landing')?.getClientRects().length)closeLogin()
}
site.addEventListener('click',e=>{
 if(e.target.closest('[data-command=openLoginModal],a[href="/staff/index.html"],a[href="#staff"]')){
  e.preventDefault();openLogin()
 }
})
addEventListener('hashchange',()=>{if(/^#staff(?:\/[a-z]+)?$/.test(location.hash))openLogin()})
async function start(){
 if(loading||loaded)return
 attempts++
 loading=true
 const done=globalThis.gActivity?.()
 retry.hidden=true
 const msg=document.getElementById('message')
 msg.textContent=''
 try{
  const config=import('./connection.js').then(m=>m.request('config'))
  const [{render,media,safe},{hydrate},data]=await Promise.all([
   import('./home.js?v=2026.12.22'),import('./hydrate.js?v=2026.12.22'),config
  ])
  if(!data){
   try{localStorage.removeItem(identityKey)}catch{}
   opening.querySelector('#hero').hidden=true;opening.querySelectorAll('[data-static322]').forEach(x=>x.remove());loaded=false
   msg.textContent=lang==='hi'?'विद्यालय की वेबसाइट प्रकाशित नहीं है।':'The school website is not published.'
   retry.hidden=false
   return
  }
  const open=data.admissionOpen===true&&data.choices?.length
  if(!open){
   data.doc.sections=data.doc.sections.filter(s=>s.kind!=='admissions')
   data.feed=data.feed.filter(n=>n.kind!=='admission_call')
  }
  if(data.doc.donation?.enabled&&data.doc.sections.some(x=>x.kind==='donate')){
   const d=data.doc.donation
   if(d.qrImageUrl&&!safe(d.qrImageUrl))d.qrImageUrl=''
  }
  const model=render(data,lang)
  const main=model.querySelector('main'),settings=model.querySelector('#settings'),viewer=model.querySelector('#viewer')
  if(!main||!settings||!viewer)throw Error()
  const school=data.schoolInfo||{},logo=pngSrc(school.logoUrl)||media(school.logoUrl,true)||pngSrc(data.doc.brand.logoUrl)||media(data.doc.brand.logoUrl,true)||'assets/school325.png'
  const name=data.doc.brand.schoolName[lang]||school.name
  const hero=data.doc.sections.find(s=>s.kind==='hero'&&s.enabled)
  const motto=hero?.fields?.find(x=>x.id==='f0')?.value?.[lang]||''
  const tagline=data.doc.brand.tagline?.[lang]||''
  try{localStorage.setItem(identityKey,JSON.stringify({name,logo,motto,tagline}))}catch{}
  model.head.querySelector('link[rel=icon]')?.remove()
  icon.href=safe(data.doc.brand.faviconUrl)||logo
  for(const box of main.querySelectorAll('[data-id=headerLogoBox],[data-id=heroEmblemBox]')){
   const img=document.createElement('img')
   img.addEventListener('load',()=>{if(img.naturalWidth<4)img.src='assets/school325.png'})
   img.alt=name;img.className='w-full h-full object-contain'
   img.addEventListener('error',()=>{img.src='assets/logo.webp'},{once:true})
   img.src=pngSrc(logo)||'assets/school325.png'
   box.replaceChildren(img)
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
  const logos=[...main.querySelectorAll('[data-id=headerLogoBox] img,[data-id=heroEmblemBox] img')]
  if(!pngSrc(logo)&&logo!=='assets/school325.png'){
   const candidate=new Image()
   candidate.fetchPriority='high'
   candidate.onload=()=>candidate.naturalWidth>3&&logos.forEach(img=>{img.src=logo})
   candidate.src=logo
  }
  done?.()
  while(portal.open)await new Promise(resolve=>portal.addEventListener('close',resolve,{once:true}))
  document.documentElement.lang=lang
  if(lang==='hi'&&model.title)document.title=model.title
  applySchoolLayout(main,opening,name,lang,safe)
  const donate=main.querySelector('[data-kind=donate]')
  const nav23=document.createElement('nav')
  nav23.setAttribute('aria-label','School links')
  nav23.style.cssText='display:flex;gap:10px;flex-wrap:wrap;justify-content:center;padding:12px'
  const quick23=(label,url)=>{
   const a=document.createElement('a');a.textContent=label;a.href=url
   a.style.cssText='background:#075553;color:white;border-radius:32px;padding:10px 19px;font-weight:600'
   nav23.append(a)
  }
  quick23(lang==='hi'?'लाइव प्रसारण':'Live broadcast','watch/')
  if(donate){
   quick23(lang==='hi'?'सहयोग दें':'Donate','#'+donate.id)
   const qr=donate.querySelector('[data-id=donateQrImg]')
   if(qr){
    qr.referrerPolicy='no-referrer';qr.alt='School donation QR';qr.style.objectFit='contain'
    qr.onerror=()=>{qr.hidden=true;const p=document.createElement('p');p.textContent='QR unavailable. Contact the school before paying.';qr.after(p)}
   }
   donate.style.overflowWrap='anywhere'
  }
  const intro=main.querySelector('[data-kind=hero]')||main.querySelector('[data-kind=navigation]')
  if(intro)intro.after(nav23);else main.prepend(nav23)
  for(const el of model.head.querySelectorAll('style'))document.head.append(el)
  document.body.className=model.body.className
  const fallback=site.firstElementChild
  const focusLogin=site.contains(document.activeElement)&&document.activeElement.closest('[data-command=openLoginModal]')
  if(data.standaloneBanners){
   const area=document.createElement('aside')
   area.setAttribute('aria-label','School announcements')
   for(const n of data.feed||[]){
    if(!['banner','both'].includes(n.placement))continue
    const title=document.createElement('strong'),text=document.createElement('p')
    title.textContent=n.title;text.textContent=n.message;area.append(title,text)
   }
   if(area.childElementCount){area.style.cssText='padding:16px 5%;background:#104536;color:white;overflow-wrap:anywhere';main.prepend(area)}
  }
  site.replaceChildren(main,viewer,settings)
  publicTools(main,lang)
  try{hydrate(false,data)}catch(err){site.replaceChildren(fallback);throw err}
  loaded=true
  if(focusLogin)main.querySelector('[data-command=openLoginModal]')?.focus({preventScroll:true})
  if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
 }catch{
  msg.textContent=lang==='hi'?'सहेजी गई जानकारी दिखाई गई है। नई सूचनाएँ अभी उपलब्ध नहीं हैं।':'Showing saved school information. Live notices and forms are unavailable.'
  if(attempts<2)setTimeout(()=>{if(!portal.open&&!loaded&&attempts===1)start()},3500)
  retry.hidden=false
 }finally{done?.();loading=false}
}
retry.onclick=start
if(/^#staff(?:\/[a-z]+)?$/.test(location.hash))openLogin()
else start()
