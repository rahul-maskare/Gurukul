import {PROTECTED_URL} from './settings.js'
import {request} from './connection.js'
import {hydrate} from './hydrate.js'
const lang=document.documentElement.lang==='hi'||new URLSearchParams(location.search).get('lang')==='hi'?'hi':'en'
const formPage=document.body.dataset.form||''
const staff=document.querySelector('#staff')
const configured=/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(PROTECTED_URL)
if(configured&&staff){staff.href=PROTECTED_URL;staff.hidden=false}
async function start(){
 const [{render},data]=await Promise.all([import('./render.js'),request('config')])
 if(!data)throw Error()
 const model=new DOMParser().parseFromString(render(data,lang),'text/html')
 const main=model.querySelector('main')
 const settings=model.querySelector('#settings')
 const viewer=model.querySelector('#viewer')
 if(!settings||!main||!viewer)throw Error()
 document.documentElement.lang=lang
 document.title=model.title
 for(const el of model.head.querySelectorAll('style,meta[name=description],meta[property],link[rel=icon],script[type="application/ld+json"]'))document.head.append(el)
 if(formPage){
  if(!['admissions','donate'].includes(formPage))throw Error()
  const section=main.querySelector('[data-kind="'+formPage+'"]')
  if(!section)throw Error()
  main.replaceChildren(section)
 }else{
  for(const zone of main.querySelectorAll('[data-slot=admissions],[data-id=donateForm]')){
   const admission=zone.hasAttribute('data-slot'),labels=JSON.parse(settings.textContent).labels
   const next=document.createElement('a')
   next.className='submit320 inline-block'
   next.textContent=admission?(data.choices.length?labels.apply:labels.closed):zone.querySelector('button')?.textContent
   if(configured&&data.writable&&(!admission||data.choices.length)){
    next.href=PROTECTED_URL+'?page='+(admission?'admissions':'donate')+'&lang='+lang
    next.target='_blank';next.rel='noopener'
   }else if(!configured||!data.writable)next.textContent=labels.closed
   zone.replaceWith(next)
  }
  for(const item of main.querySelectorAll('[data-amount]')){
    const node=document.createElement('div');node.className=item.className;node.textContent=item.textContent;item.replaceWith(node)
  }
  for(const el of main.querySelectorAll('[data-command=openLoginModal],a[href="/staff/index.html"]')){
    if(!configured){el.remove();continue}
    const link=document.createElement('a');link.href=PROTECTED_URL;link.className=el.className
    link.append(...el.childNodes);el.replaceWith(link)
  }
 }
 document.body.className=model.body.className
 document.body.replaceChildren(main,viewer,settings)
 hydrate(!!formPage)
 if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
}
start().catch(()=>{const message=document.getElementById('message');if(message)message.textContent=lang==='hi'?'वेबसाइट अभी उपलब्ध नहीं है।':'Website unavailable. Please try again later.'})
