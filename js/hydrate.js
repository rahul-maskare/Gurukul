import {request as sendRequest} from './connection.js';import {PROTECTED_URL} from './settings.js';export function hydrate(formPage){
'use strict'
const settings=JSON.parse(document.getElementById('settings').textContent),L=settings.labels
const el=(tag,t='')=>{const e=document.createElement(tag);e.textContent=t;return e}
const viewer=document.querySelector('#viewer'),inside=viewer.querySelector('div')
viewer.querySelector('button').onclick=()=>viewer.close()
viewer.addEventListener('close',()=>inside.replaceChildren())
function show(...nodes){inside.replaceChildren(...nodes);viewer.showModal()}
const id=(parent,key)=>parent.querySelector('[data-id="'+key+'"]')
let dirty=false
document.addEventListener('input',()=>dirty=true)
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-command],[data-amount]')
 if(!b){if(e.target.matches('article img'))show(e.target.cloneNode());return}
 const {key,command,amount}=b.dataset,root=b.closest('[data-kind]')
 if(amount&&formPage){const a=id(root,'donorAmount');a.value=amount;a.focus();dirty=true}
 if(!formPage&&command==='toggleLanguage'&&(!dirty||confirm(L.leave)))location.search='?lang='+(document.documentElement.lang==='hi'?'en':'hi')
 if(command==='openLoginModal')window.open(PROTECTED_URL,'_blank','noopener')
 if(command==='copyValue'){const text=id(root,key).textContent;try{await navigator.clipboard.writeText(text);show(el('p','✓ '+text))}catch{show(el('p',text))}}
 if(command?.startsWith('filter')){
  const category=({'Campus & Prayer':'campus','Classrooms & Learning':'classrooms','Computer Lab':'computer','Cultural & Events':'events','Gurukul Life':'gurukul'})[key]||key
  root.querySelectorAll('[data-cat]').forEach(a=>a.hidden=category!=='all'&&category!==a.dataset.cat)
  root.querySelectorAll('[data-command="'+command+'"]').forEach(a=>a.setAttribute('aria-pressed',String(a===b)))
 }
})
async function photo(file){
 if(!file?.size)return ''
 if(file.size>8000000||!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error()
 const bmp=await createImageBitmap(file),c=el('canvas'),scale=Math.min(1,550/Math.max(bmp.width,bmp.height))
 c.width=bmp.width*scale;c.height=bmp.height*scale;c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close()
 return c.toDataURL('image/jpeg',.72)
}
function wire(form,path,read){
 const info=el('p'),request=crypto.randomUUID()
 info.setAttribute('role','status');form.append(info)
 if(!settings.writable){form.replaceChildren(el('p',L.closed));return}
 form.onsubmit=async e=>{
  e.preventDefault();if(form.inert)return
  form.inert=true;info.textContent=L.wait
  try{
   const data=await read()
   const value=await sendRequest(path==='admissions'?'apply':'pledge',{data:{revision:settings.revision,request,...data}})
   if(!value)throw Error()
   if(path==='donations'){form.replaceChildren(el('p',L.pledged+' · '+value.id));return}
   const print=el('button',L.print);print.type='button';print.className='submit320'
   print.onclick=()=>{
    const action=el('button',L.print);action.onclick=()=>window.print()
    const parts=[action,el('h1',settings.school),el('p',[value.applicationNo,value.date,settings.session].join(' · '))]
    if(data.photo){const img=el('img');img.src=data.photo;img.width=96;parts.push(img)}
    for(const f of settings.fields)if(f.enabled&&f.key!=='photo')parts.push(el('p',f.label+' — '+(f.key==='cls'?data.cls:data.student[f.key]||'—')))
    show(...parts,el('p',L.checklist),el('p',L.footer),el('p','\n'+L.guardian+' __________    '+L.school+' __________'))
   }
   form.replaceChildren(el('strong',value.applicationNo+' '),print);form.inert=false;print.click()
  }catch{info.textContent=L.retry}finally{form.inert=false}
 }
}
if(formPage)for(const slot of document.querySelectorAll('[data-slot=admissions]')){
 if(!settings.choices.length){slot.textContent=L.closed;continue}
 const form=el('form');slot.replaceChildren(form)
 for(const f of settings.fields.filter(x=>x.enabled)){
  const label=el('label',f.label+(f.required?' *':'')),input=el(f.type==='select'?'select':'input')
  if(f.type==='select')input.append(new Option('—',''),...settings.choices.map(x=>new Option(x,x)))
  else input.type=f.type
  if(f.type==='file')input.accept='image/png,image/jpeg,image/webp'
  if(['mobile','childId'].includes(f.key)){input.inputMode='numeric';input.pattern=f.key==='mobile'?'[0-9]{10}':'[0-9]{9}'}
  input.required=f.required;input.name=f.key;label.append(input);form.append(label)
 }
 const consent=el('label',L.consent),check=el('input'),submit=el('button',L.apply)
 check.type='checkbox';check.required=true;consent.prepend(check);submit.className='submit320'
 form.append(el('p',L.checklist),consent,submit)
 wire(form,'admissions',async()=>{const {cls,photo:file,...student}=Object.fromEntries(new FormData(form));return {cls,student,consent:check.checked,session:settings.session,photo:await photo(file)}})
}
if(formPage)for(const form of document.querySelectorAll('[data-id=donateForm]')){
 const value=k=>id(form,'donor'+k).value.trim()
 wire(form,'donations',()=>({name:value('Name'),phone:value('Phone'),amount:Number(value('Amount')),utr:value('Utr')}))
}
const pop=settings.feed.filter(x=>/popup|both/i.test(x.placement))
if(!formPage&&pop.length)show(...pop.flatMap(x=>[el('strong',x.title),el('p',x.message)]))
let checking=false
async function refresh(){
 if(checking||document.hidden)return
 checking=true
 try{const next=await sendRequest('config')
 if(next?.doc.revision!==settings.revision||next.today!==settings.today||JSON.stringify(next.feed)!==JSON.stringify(settings.feed)||JSON.stringify(next.choices)!==JSON.stringify(settings.choices)){
 if(!dirty&&!viewer.open)location.reload()
 else if(!document.querySelector('#refresh320')){const msg=el('p',L.newVersion);msg.id='refresh320';msg.setAttribute('role','alert');document.body.prepend(msg)}
 }}catch{}finally{checking=false}
}
if(!formPage){setInterval(refresh,120000);document.addEventListener('visibilitychange',refresh)}

}