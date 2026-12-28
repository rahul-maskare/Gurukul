export function applySchoolLayout(main,opening,name,lang,safe){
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
    const paths=document.createElement('nav')
    paths.className='schoolPaths'
    paths.setAttribute('aria-label',lang==='hi'?'त्वरित लिंक':'Explore Gurukul')
    for(const [kind,en,hi,line] of [
     ['wings','Academics','कक्षाएँ','M2 9l10-5 10 5-10 5z M6 12v5q6 5 12 0v-5'],
     ['notices','Notice board','सूचना पट्ट','M4 4h16v16H4z M8 9h8 M8 14h5'],
     ['gallery','School gallery','चित्र दीर्घा','M3 4h18v16H3z M3 17l5-5 3 3 5-6 5 7'],
     ['contact','Contact us','संपर्क','M3 5h18v14H3z M3 6l9 7 9-7']
    ]){
     const target=main.querySelector('[data-kind="'+kind+'"][id]:not([hidden])')
     if(!target?.id)continue
     const a=document.createElement('a')
     a.href='#'+encodeURIComponent(target.id)
     const icon=document.createElementNS('http://www.w3.org/2000/svg','svg')
     icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true')
     const path=document.createElementNS(icon.namespaceURI,'path')
     path.setAttribute('d',line);path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.8')
     icon.append(path);a.append(icon,lang==='hi'?hi:en);paths.append(a)
    }
    if(paths.childElementCount)banner.after(paths)
   }
  }
  const bottom=opening.querySelector('.schoolFoot').cloneNode(true)
  if(main.querySelector('[data-kind=contact]'))bottom.querySelector('div p:last-of-type').remove()
  bottom.querySelector('strong').textContent=name
  bottom.querySelector('.schoolYear').textContent=new Date().getFullYear()
  main.append(bottom)
}
