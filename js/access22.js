
// Keep only the prepared image for this form, never the original in storage.
async function prepareStaffPhoto(file){
 const invalid=()=>Error('Select a valid JPG, JPEG or PNG photo.')
 if(!file||!/[.](jpe?g|png)$/i.test(file.name))throw invalid()
 const h=new Uint8Array(await file.slice(0,8).arrayBuffer())
 const png=/[.]png$/i.test(file.name)
 if(!(png?[137,80,78,71,13,10,26,10]:[255,216,255]).every((n,i)=>h[i]===n))throw invalid()
 const url=URL.createObjectURL(file)
 try{
  const img=new Image()
  await new Promise((ok,fail)=>{img.onload=ok;img.onerror=()=>fail(invalid());img.src=url})
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  if(!ctx)throw Error('This device could not prepare the photo.')
  const size=Math.max(img.naturalWidth,img.naturalHeight)
  for(let side=Math.min(1400,size);side>=1;side=Math.floor(side*.75)){
   canvas.width=Math.max(1,Math.round(img.naturalWidth*side/size))
   canvas.height=Math.max(1,Math.round(img.naturalHeight*side/size))
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(img,0,0,canvas.width,canvas.height)
   const result=canvas.toDataURL('image/jpeg',.88)
   if(result.startsWith('data:image/jpeg;base64,')&&result.length<350000)return result
  }
  throw invalid()
 }finally{URL.revokeObjectURL(url)}
}
const make=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el}
function button(label,run){
 const b=make('button',label);b.type='button';b.onclick=run;return b
}
function panel(title){
 const d=make('dialog'),h=make('header'),box=make('section'),status=make('p')
 d.className='access22';status.setAttribute('role','status')
 h.append(make('h2',title),button('Close',()=>d.close()))
 d.append(h,box,status);document.body.append(d);d.showModal()
 d.onclose=()=>d.remove()
 return {d,box,status}
}
const css=make('style',`
dialog.access22{box-sizing:border-box;inline-size:min(96vw,680px);max-inline-size:96vw;max-height:90vh;max-height:90dvh;overflow:auto;overscroll-behavior:contain;padding:18px;border-radius:22px}
.access22 header,.access22 section,.access22 form,.join22{display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between}
.access22 header{position:static}.access22 form{width:100%;align-items:flex-start}
.access22 label{flex:1 1 245px;min-width:0}.access22 input,.access22 select,.access22 textarea{display:block;box-sizing:border-box;width:100%;max-width:100%;min-width:0;font-size:16px}
.access22 small{display:block;color:inherit;font-weight:bold}
.access22 p,.access22 dl,.access22 img{max-width:100%;overflow-wrap:anywhere}
.access22 dt{font-weight:bold}.access22 dd{margin:2px 0 10px}
.join22{justify-content:center;margin:12px auto}.join22 button{font-size:14px}
.clock22{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;max-width:100%}.clock22 button{min-height:40px;font-size:14px}
@media screen and (max-width:760px){
html,body{max-width:100%;min-width:0}
dialog[open]{box-sizing:border-box;max-inline-size:98vw;max-block-size:96dvh;overscroll-behavior:contain}
dialog form,dialog label,dialog fieldset,.g-compose,.g-options,.g-chat{min-width:0;max-width:100%;box-sizing:border-box}
input,select,textarea,button{box-sizing:border-box;min-width:0;max-width:100%}
.g-chat[data-terminal]{width:100%;height:min(78dvh,710px);display:flex;flex-direction:column;overflow:hidden}
.g-chat .g-thread{min-height:0;flex:1;overflow:auto}.g-chat .g-quick,.g-chat .g-compose{flex-wrap:wrap;max-height:25dvh;overflow:auto}
.g-chat .g-compose textarea{flex:1 1 130px;min-width:0}
}`)
document.head.append(css)
export function join22(api){
 const login=document.getElementById('login')
 if(!login||document.querySelector('.join22'))return
 login.elements.userId.placeholder='Staff ID, email or mobile'
 const row=make('div');row.className='join22'
 row.append(button('Staff registration',()=>apply(false)),button('Forgot password?',()=>apply(true)))
 login.append(row)
 function apply(reset){
  const {d,box,status}=panel(reset?'Reset password':'Staff registration')
  const f=make('form');box.append(f)
  const controls={}
  function field(k,title,type='text',max=70){
   const label=make('label',title),el=make(Array.isArray(type)?'select':'input'),error=make('small')
   if(Array.isArray(type))el.append(new Option('Choose…',''),...type.map(v=>new Option(v,v)))
   else {el.type=type;el.maxLength=max}
   el.name=k;el.required=true;controls[k]=el;label.append(el,error);f.append(label)
   el.oninvalid=()=>error.textContent=el.validationMessage
   el.oninput=()=>{el.setCustomValidity('');error.textContent=''}
   return el
  }
  field('id','Teacher / Employee ID','text',40).pattern='[a-zA-Z0-9][a-zA-Z0-9_.\\-]{1,39}'
  field('email','Email','email',150)
  const phone=field('phone','WhatsApp with country code','tel',16);phone.placeholder='+91…';phone.pattern='\\+[1-9][0-9]{7,14}'
  if(!reset){
   field('role','Role',['TEACHER','EMPLOYEE']);field('name','Full name').minLength=2
   field('dob','Date of birth','date');field('gender','Gender',['Male','Female','Other'])
   field('address','Address','text',120);field('city','City');field('state','State')
   field('pin','PIN code','text',6).pattern='[1-9][0-9]{5}'
   field('department','Department');field('designation','Designation');field('qualification','Qualification');field('joining','Joining date','date')
   const file=field('photo','Photo · JPG, JPEG or PNG','file');file.accept='.jpg,.jpeg,.png,image/jpeg,image/png'
  }
  for(const key of ['password','confirm']){
   const el=field(key,key==='confirm'?'Confirm password':'New password','password',128);el.minLength=8;el.autocomplete='new-password'
   el.addEventListener('input',()=>controls.confirm.setCustomValidity(''))
  }
  const request=button('Send code by email and WhatsApp',()=>go('start'))
  f.append(request)
  const code=field('code','Six-digit code','text',6);code.inputMode='numeric';code.autocomplete='one-time-code';code.pattern='[0-9]{6}';code.disabled=true
  const submit=make('button',reset?'Update password':'Submit for approval');submit.disabled=true;submit.type='submit';f.append(submit)
  f.onsubmit=e=>{e.preventDefault();go('finish')}
  let busy=false,until=0,preparedFile,preparedPhoto
  async function go(op){
   if(busy)return
   if(op==='start'&&Date.now()<until){status.textContent='Wait '+Math.ceil((until-Date.now())/1000)+' seconds to resend.';return}
   code.disabled=op==='start'
   controls.confirm.setCustomValidity(controls.password.value===controls.confirm.value?'':'Passwords must match')
   if(!reset){
    const file=controls.photo.files[0]
    controls.photo.setCustomValidity(file&&(!/[.](jpe?g|png)$/i.test(file.name))?'Select a JPG, JPEG or PNG':'')
   }
   if(!reset){
    const t=controls
    t.name.setCustomValidity(/^[\p{L}\p{M} .’'-]{2,70}$/u.test(t.name.value.trim())?'':'Use your full name')
    t.dob.setCustomValidity(t.dob.value&&t.dob.value>=new Date().toISOString().slice(0,10)?'Choose a past date':'')
    t.joining.setCustomValidity(t.joining.value&&t.joining.value<=t.dob.value?'Joining must follow birth':'')
    t.pin.setCustomValidity(t.pin.value.startsWith('0')?'Invalid PIN':'')
   }
   phone.setCustomValidity(phone.value.startsWith('+91')&&!/^\+91[6-9]\d{9}$/.test(phone.value)?'Use +91 followed by 10 digits':'')
   if(!f.reportValidity()){code.disabled=!until;return}
   busy=request.disabled=submit.disabled=true;status.textContent=op==='start'?'Requesting code…':'Submitting…'
   try{
    if(!reset&&preparedFile!==controls.photo.files[0]){
     const input=controls.photo,selected=input.files[0]
     status.textContent='Preparing photo…'
     try{preparedPhoto=await prepareStaffPhoto(selected)}
     catch(e){input.setCustomValidity(e.message);input.reportValidity();throw e}
     if(input.files[0]!==selected)throw Error('Photo changed. Please try again.')
     preparedFile=selected
     status.textContent=op==='start'?'Requesting code…':'Submitting…'
    }
    const data={op,reset,id:controls.id.value,email:controls.email.value,phone:phone.value}
    if(op==='finish'){
     Object.assign(data,Object.fromEntries(new FormData(f)))
     if(!reset)data.photo=preparedPhoto
    }
    const r=await api('enroll22',data,{silent:true})
    status.textContent=r.message
    if(op==='finish'){f.reset();f.remove();return}
    until=Date.now()+60000;request.textContent='Resend code';code.disabled=false;code.focus()
   }catch(e){status.textContent=e.message}
   finally{busy=request.disabled=false;submit.disabled=code.disabled=!until;status.scrollIntoView({block:'nearest'})}
  }
 }
}
export function reviews22(api,u){
 const select=document.getElementById('manageSelect')
 document.getElementById('review22')?.remove()
 if(!select||u.role!=='ADMIN'||!u.perms?.institution?.capabilities?.users?.includes('create')||document.getElementById('review22'))return
 const b=button('Registration requests',async()=>{
  const {box,status}=panel('Registration requests')
  async function call(op,body={}){
   status.textContent='Working…'
   try{const r=await api('review22',{op,...body},{silent:true,fresh:true});status.textContent=r.message||'';return r}
   catch(e){status.textContent=e.message;return null}
  }
  const list=await call('list')
  if(!list)return
  if(!list.length)status.textContent='No pending registrations.'
  for(const item of list)box.append(button(item.name+' · '+item.role+' · '+item.id,async()=>{
   const a=await call('show',{id:item.id});if(!a)return
   const img=make('img'),dl=make('dl'),reason=make('textarea')
   img.width=116;img.alt='Staff photograph';if(a.photo)img.src=a.photo
   for(const [k,v] of Object.entries(a))if(!['photo','revision','updatedAt'].includes(k))dl.append(make('dt',k),make('dd',v))
   reason.placeholder='Reason for rejection';reason.maxLength=250;reason.setAttribute('aria-label',reason.placeholder)
   const decide=async op=>{
    if(op==='reject'&&!reason.value.trim()){reason.focus();status.textContent='Enter a reason.';return}
    const buttons=box.querySelectorAll('button');buttons.forEach(b=>b.disabled=true)
    if(await call(op,{id:a.id,revision:a.revision,reason:reason.value}))box.replaceChildren()
    else buttons.forEach(b=>b.disabled=false)
   }
   box.replaceChildren(img,dl,reason,button('Approve',()=>decide('approve')),button('Reject',()=>decide('reject')))
  }))
 });b.id='review22';(select.closest('dialog')?.querySelector('h3')||select).after(b)
}
// Retain native time values and validation, expose an explicit meridiem control.
function clock(input){
 if(input.dataset.clock22||input.hidden)return
 input.dataset.clock22='1'
 const box=make('span');box.className='clock22'
 const out=make('span'),refresh=()=>{
  box.hidden=input.hidden;
  out.textContent=input.value?String(+input.value.slice(0,2)%12||12)+input.value.slice(2,5):''
  box.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(!!input.value&&Math.floor(+input.value.slice(0,2)/12)===i)))
 }
 for(const [i,label] of ['AM','PM'].entries())box.append(button(label,()=>{
  if(input.disabled||input.readOnly)return
  input.value=String((+input.value.slice(0,2)||0)%12+12*i).padStart(2,'0')+(input.value.slice(2)||':00')
  input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}))
 }))
 input.refresh22=refresh;box.prepend(out);input.after(box);input.addEventListener('input',refresh);input.addEventListener('change',refresh);refresh()
}
function scan(el){
 if(el.nodeType!==1)return
 if(el.matches('input[type=time]'))clock(el)
 else el.querySelectorAll('input[type=time]').forEach(clock)
}
scan(document.body)
new MutationObserver(rows=>rows.forEach(r=>r.addedNodes.forEach(scan))).observe(document.body,{subtree:true,childList:true})
const syncClocks=()=>document.querySelectorAll('input[type=time]').forEach(i=>i.refresh22?.())
document.addEventListener('toggle',syncClocks,true)
document.addEventListener('focusin',e=>{if(e.target.type==='time')e.target.refresh22?.()})
addEventListener('institutionaccess',syncClocks)
addEventListener('snapshotrefresh',syncClocks)
