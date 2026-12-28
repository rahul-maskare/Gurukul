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
   }
  }
  const bottom=opening.querySelector('.schoolFoot').cloneNode(true)
  if(main.querySelector('[data-kind=contact]'))bottom.querySelector('div p:last-of-type').remove()
  bottom.querySelector('strong').textContent=name
  bottom.querySelector('.schoolYear').textContent=new Date().getFullYear()
  main.append(bottom)
}
