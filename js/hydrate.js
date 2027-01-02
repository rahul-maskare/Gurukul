import {profileIssue13_} from './validation13.js';import {request as sendRequest} from './connection.js';export function hydrate(formPage,site){
'use strict'
const settings=JSON.parse(document.getElementById('settings').textContent),L=settings.labels
const el=(tag,t='')=>{const e=document.createElement(tag);e.textContent=t;return e}
const viewer=document.querySelector('#viewer'),inside=viewer.querySelector('div')
viewer.querySelector('button').onclick=()=>viewer.close()
viewer.addEventListener('close',()=>inside.replaceChildren())
function show(...nodes){viewer.classList.remove("notice324");inside.replaceChildren(...nodes);viewer.showModal()}
const id=(parent,key)=>parent.querySelector('[data-id="'+key+'"]')
let dirty=false
document.addEventListener('input',()=>dirty=true)
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-command],[data-amount]')
 if(!b){if(e.target.matches('article img'))show(e.target.cloneNode());return}
 const {key,command,amount}=b.dataset,root=b.closest('[data-kind]')
 if(amount){const a=id(root,'donorAmount');if(!a)return;a.value=amount;a.focus();dirty=true}
 if(!formPage&&command==='toggleLanguage'&&(!dirty||confirm(L.leave)))location.search='?lang='+(document.documentElement.lang==='hi'?'en':'hi')

 if(command==='copyValue'){const text=id(root,key).textContent;try{await navigator.clipboard.writeText(text);show(el('p','✓ '+text))}catch{show(el('p',text))}}
 if(command?.startsWith('filter')){
  const category=({'Campus & Prayer':'campus','Classrooms & Learning':'classrooms','Computer Lab':'computer','Cultural & Events':'events','Gurukul Life':'gurukul'})[key]||key
  root.querySelectorAll('[data-cat]').forEach(a=>a.hidden=category!=='all'&&category!==a.dataset.cat)
  root.querySelectorAll('[data-command="'+command+'"]').forEach(a=>a.setAttribute('aria-pressed',String(a===b)))
 }
})
function wire(form,path,read){
 const info=el('p'),request=crypto.randomUUID()
 info.setAttribute('role','status');form.append(info)
 if(!settings.writable){form.replaceChildren(el('p',L.closed));return}
 form.onsubmit=async e=>{
  e.preventDefault();if(form.inert)return
  const done=globalThis.gActivity?.();form.inert=true;info.textContent=L.wait
  try{
   const data=await read()
   const value=await sendRequest('pledge',{data:{revision:settings.revision,request,...data}})
   if(!value)throw Error()
   form.replaceChildren(el('p',L.pledged+' · '+value.id))
  }catch(e){info.textContent=e?.message||L.retry}finally{done?.();form.inert=false}
 }
}
for(const slot of document.querySelectorAll('[data-slot=admissions]')){
 if(!site.admissionOpen||!settings.choices.length){slot.remove();continue}
 const apply=el('button',L.apply);apply.type='button';apply.className='submit320'
 slot.replaceChildren(apply)
 apply.onclick=async()=>{
  if(apply.disabled)return
  apply.disabled=true;const stop=globalThis.gActivity?.()
  try{
   const {sheet,application}=await import('./admission-form.js?v=2026.12.22')
   const d=sheet(L.apply)
   d.classList.add('apply324')
   d.append(el('p',L.checklist))
   application(d,{id:'website'},{wa:site.wa,waNumber:site.waNumber,choices:settings.choices,session:settings.session,date:site.today,schoolInfo:site.schoolInfo,fields:settings.fields,consent:L.consent,locale:document.documentElement.lang},async(_,payload)=>{
    const s=payload.student
    if(payload.op==='receipt28')return sendRequest('receipt28',payload)
    return sendRequest('apply',{privatePapers:payload.privatePapers,retainPapers:payload.retainPapers,registration28:payload.registration28,waConsent:payload.waConsent,schoolOpt:payload.schoolOpt,waLang:document.documentElement.lang,details:s,data:{revision:settings.revision,request:payload.request,cls:payload.cls,session:payload.session,consent:payload.consent,photo:payload.photo,student:{name:s.name,fatherName:s.fatherName,motherName:s.motherName,dob:s.dob,mobile:s.mobile,childId:s.childId,villageCity:s.currentAddress.villageCity,schoolName:s.previousExam.schoolName}}})
   })
  }catch{show(el('p',L.retry))}finally{stop?.();apply.disabled=false}
 }
}
for(const form of document.querySelectorAll('[data-id=donateForm]')){
 for(const k of ['Name','Phone','Amount','Utr']){
  const field=id(form,'donor'+k)
  if(!field)continue
  field.required=true
  if(k==='Amount'){field.min='1';field.max='10000000';field.step='1'}
  if(k==='Phone'){field.pattern='[6-9][0-9]{9}';field.inputMode='numeric'}
  field.addEventListener('input',()=>field.setCustomValidity(profileIssue13_(k.toLowerCase(),field.value,site.today)))
 }
 const value=k=>id(form,'donor'+k).value.trim()
 wire(form,'donations',()=>({name:value('Name'),phone:value('Phone'),amount:Number(value('Amount')),utr:value('Utr')}))
}
const pop=settings.feed.filter(x=>/popup|both/i.test(x.placement))
if(!formPage&&pop.length){
 const hi=document.documentElement.lang==='hi'
 const close=viewer.querySelector('button')
 close.setAttribute('aria-label',hi?'बंद करें':'Close')
 const cards=pop.map(x=>{
  const card=el('article'),tag=el('small',hi?'विद्यालय सूचना':'School announcement')
  card.append(tag,el('h2',x.title),el('p',x.message))
  const apply=document.querySelector('[data-slot=admissions] button')
  if(x.kind==='admission_call'&&apply){
   const action=el('button',L.apply);action.className='submit320'
   action.onclick=()=>{viewer.close();apply.click()};card.append(action)
  }
  return card
 })
 const ok=el('button',hi?'ठीक है':'Got it')
 ok.onclick=()=>viewer.close();show(...cards,ok);viewer.classList.add('notice324')
}
let checking=false
async function refresh(){
 if(checking||document.hidden||document.getElementById('staffPortal')?.open)return
 checking=true
 try{const next=await sendRequest('config')
 if(!next?.admissionOpen){
  for(const node of document.querySelectorAll('[data-kind=admissions],a[href="#admissions"]'))node.remove()
  for(const form of document.querySelectorAll('.apply324 form:not([inert])')){
   form.inert=true;form.before(el('p',L.closed))
  }
 }
 if(next?.doc?.revision!==settings.revision||next?.today!==settings.today||site.schoolInfo?.logoUrl!==next?.schoolInfo?.logoUrl||JSON.stringify(next?.feed)!==JSON.stringify(settings.feed)||JSON.stringify(next?.choices)!==JSON.stringify(settings.choices)){
 if(!dirty&&!viewer.open&&!document.querySelector('dialog[open]')&&!document.getElementById('staffPortal')?.open)location.reload()
 else if(!document.querySelector('#refresh320')){const msg=el('p',L.newVersion);msg.id='refresh320';msg.setAttribute('role','alert');document.body.prepend(msg)}
 }}catch{}finally{checking=false}
}
if(!formPage){setInterval(refresh,120000);document.addEventListener('visibilitychange',refresh)}

}