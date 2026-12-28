import {publicTools} from './bento/UI.js?v=2026.12.27r5'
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
 lastFocus?.focus()
 if(!loaded)start()
}
function openLogin(){
 if(portal.open)return
 if(!history.state?.staffShell)history.pushState({staffShell:true},'')
 lastFocus=document.activeElement
 const frame=document.createElement('iframe')
 frame.title='Staff / Institute Login'
 frame.allow="microphone 'self'; geolocation 'self'; camera 'self'"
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
addEventListener('pageshow',e=>{if(e.persisted&&portal.open)closeLogin()})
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
  while(portal.open)await new Promise(resolve=>portal.addEventListener('close',resolve,{once:true}))
  document.documentElement.lang=lang
  if(lang==='hi'&&model.title)document.title=model.title
  const nav=opening.querySelector('.schoolNav').cloneNode(true)
  nav.querySelector('[data-id=headerSchoolName]').textContent=name
  const prior=main.querySelector('[data-kind=navigation]')
  // Keep school-configured section links available in the compact menu.
  const drawer=nav.querySelector('details nav')
  const seen=new Set()
  for(const el of prior?.querySelectorAll('a[href]')||[]){
   const href=el.getAttribute('href')
   if(seen.has(href)||href==='#staff'||!el.textContent.trim()||!safe(href,true))continue
   seen.add(href)
   const link=document.createElement('a');link.href=href;link.textContent=el.textContent.trim()
   drawer.append(link)
  }
  const seal=prior?.querySelector('[data-id=headerLogoBox] img')
  if(seal)nav.querySelector('img').replaceWith(seal)
  nav.querySelector('select').value=opening.querySelector('select.schoolMode').value
  if(prior){nav.id=prior.id;nav.dataset.kind='navigation';prior.replaceWith(nav)}
  else main.prepend(nav)
  const banner=main.querySelector('[data-kind=hero]')
  if(banner){
   banner.classList.add('schoolHero')
   const cols=banner.querySelector(':scope > div.max-w-7xl')
   if(cols){
    const explore=document.createElement('a')
    explore.href='about/';explore.className='schoolExplore';explore.textContent=lang==='hi'?'विद्यालय का परिचय →':'Explore our school →'
    cols.firstElementChild.lastElementChild.append(explore)
    const art=document.createElement('div');art.className='schoolArt'
    const photo=banner.querySelector(':scope > img')
    if(photo){photo.className='';photo.alt=name;photo.fetchPriority='high';art.append(photo)}
    const identity=cols.lastElementChild
    cols.append(art)
    if(identity!==cols.firstElementChild){identity.className='schoolIdentity';banner.after(identity)}
   }
  }
  const bottom=opening.querySelector('.schoolFoot').cloneNode(true)
  if(main.querySelector('[data-kind=contact]'))bottom.querySelector('div p:last-of-type').remove()
  bottom.querySelector('strong').textContent=name
  bottom.querySelector('.schoolYear').textContent=new Date().getFullYear()
  main.append(bottom)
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
 }finally{loading=false}
}
retry.onclick=start
if(/^#staff(?:\/[a-z]+)?$/.test(location.hash))openLogin()
else start()
