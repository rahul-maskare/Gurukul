// The public projection is the sole source for live listings.
import {request} from './connection.js'
import {render} from './home.js?v=2026.12.22'
const list=document.getElementById('schoolList'),route=document.body.dataset.route
async function load(){
 list.setAttribute('aria-busy','true')
 try{
  const data=await request('config')
  if(!data)return
  const model=render(data,'en')
  if(route==='admissions'){
   const target=model.querySelector('[data-kind=admissions]')
   if(target&&data.admissionOpen===true&&data.choices?.length){
    const a=document.createElement('a')
    a.className='schoolAction';a.href='../#'+encodeURIComponent(target.id);a.textContent='Apply for admission'
    list.replaceChildren(a)
   }else list.textContent='Online applications are currently closed.'
   return
  }
  const kind=route==='events'?'notices':route
  const section=model.querySelector('[data-kind="'+kind+'"]')
  if(!section)return
  const items=data.doc[kind].filter(item=>item.enabled)
  const cards=[...section.querySelectorAll('[data-slot] article')].filter((_,i)=>route!=='events'||['holiday','event'].includes(items[i]?.type||items[i]?.category))
  for(const card of cards)card.querySelectorAll('iframe').forEach(el=>el.remove())
  if(cards.length)list.replaceChildren(...cards)
  else list.textContent='No current entries.'
 }catch{
  const retry=document.createElement('button')
  retry.textContent='Retry live updates';retry.className='schoolAction';retry.onclick=()=>{retry.disabled=true;load()}
  list.replaceChildren(retry)
 }finally{list.removeAttribute('aria-busy')}
}
load()
