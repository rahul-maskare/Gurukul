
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
  d.classList.add('registration25')
  const f=make('form');box.append(f,status)
  status.tabIndex=-1
  status.style.cssText='display:block;white-space:normal;overflow-wrap:anywhere;padding:10px;font-weight:600'
  d.addEventListener('cancel',e=>{if(busy)e.preventDefault()})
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
  field('email',reset?'Registered email or mobile below':'Email','email',150).required=!reset
  const phone=field('phone','WhatsApp · +91 India','tel',16)
  phone.required=!reset;phone.placeholder='10-digit mobile';phone.pattern='[6-9][0-9]{9}';phone.inputMode='numeric'
  phone.addEventListener('input',()=>{phone.value=phone.value.replace(/[\s()-]/g,'').replace(/^(?:[+]91|0091|91)(?=[6-9]\d{9}$)/,'');controls.email.setCustomValidity('')})
  let documents
  if(!reset){
   field('role','Role',['TEACHER','EMPLOYEE']);field('name','Full name').minLength=2
   field('dob','Date of birth','date');field('gender','Gender',['Male','Female','Other'])
   field('address','Address','text',120);field('city','City');field('state','State')
   field('pin','PIN code','text',6).pattern='[1-9][0-9]{5}'
   field('department','Department');field('designation','Designation');field('qualification','Qualification');field('joining','Joining date','date')
   field('fatherName',"Father’s name",'text',80).minLength=2
   const extra=(name,label,max)=>{const el=field(name,label,'text',max);el.required=false;return el}
   const aadhaar=extra('aadhaar','Aadhaar number · 12 digits',12);aadhaar.pattern='[2-9][0-9]{11}';aadhaar.inputMode='numeric'
   aadhaar.required=true
   extra('bankName','Bank name',90);extra('bankBranch','Bank branch',90)
   const acc=extra('account','Bank account number',20);acc.inputMode='numeric';acc.pattern='[0-9]{6,20}'
   extra('ifsc','Bank IFSC',11).pattern='[a-zA-Z]{4}0[a-zA-Z0-9]{6}'
   documents=files23(f)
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
  f.noValidate=true;f.onsubmit=e=>{e.preventDefault();go('finish')}
  let busy=false,until=0,preparedFile,preparedPhoto
  let timer
  function countdown(){
   clearTimeout(timer)
   if(!f.isConnected)return
   const left=Math.max(0,Math.ceil((until-Date.now())/1000))
   request.disabled=busy||left>0
   if(until)request.textContent=left?'Resend code in '+left+'s':'Resend code'
   if(left)timer=setTimeout(countdown,Math.min(1000,until-Date.now()+20))
  }
  f.closest('dialog').addEventListener('close',()=>clearTimeout(timer),{once:true})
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
   if(reset)controls.email.setCustomValidity(!controls.email.value&&!phone.value?'Enter email or mobile number':'')
   else{
    const v=k=>controls[k].value.trim()
    controls.account.required=controls.bankName.required=controls.ifsc.required=!!(v('bankName')||v('account')||v('bankBranch')||v('ifsc'))
   }
   if(!f.reportValidity()){
    const bad=f.querySelector(':invalid')
    status.textContent=bad?.validationMessage||'Check the highlighted field.'
    bad?.scrollIntoView({block:'center'});code.disabled=!until;return
   }
   busy=request.disabled=submit.disabled=true;d.querySelector('header button').disabled=true;status.textContent=op==='start'?'Requesting code…':'Submitting…'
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
    const data={op,reset,id:controls.id.value,email:controls.email.value,phone:phone.value?'+91'+phone.value:''}
    if(op==='finish'){
     Object.assign(data,Object.fromEntries(new FormData(f)))
     data.phone=phone.value?'+91'+phone.value:''
     if(!reset){data.photo=preparedPhoto;Object.assign(data,await documents())}
    }
    const r=await api('enroll22',data,{silent:true})
    if(!r?.message)throw Error('No confirmation received. Check with the school before retrying.')
    status.textContent=r.message+(data.retainPapers?(r.retainedCount===data.privatePapers.length?' Private files saved.':' Document storage unconfirmed. Contact the school. Do not resubmit.'):'')
    if(op==='finish'){
     f.reset();f.remove()
     if(r.pdf)try{receipt23(box,r.pdf)}catch{status.textContent+=' PDF preview unavailable.'}
     status.focus();return
    }
    until=Date.now()+60000;code.disabled=false;code.focus()
   }catch(e){
    status.textContent=e?.message||'No confirmation received. Check with the school before retrying.'
    status.focus()
   }
   finally{busy=false;d.querySelector('header button').disabled=false;countdown();submit.disabled=code.disabled=!until;status.scrollIntoView({block:'nearest'})}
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
  gdPanel(box,call)
  const archive=make('details'),out=make('div')
  archive.append(make('summary','Approved staff documents'),out);box.append(archive)
  archive.ontoggle=async()=>{
   if(!archive.open||out.childElementCount)return
   const rows=await call('approved23');if(!rows)return
   if(!rows.length)out.append(make('p','No approved documents yet.'))
   for(const row of rows)out.append(button(row.name+' · '+row.id,async()=>{
    const result=await call('papers23',{id:row.id});if(!result)return
    out.querySelector('article')?.remove()
    const area=make('article');area.append(make('strong',row.name+' · '+row.id))
    for(const doc of result.documents){const img=make('img');img.src=doc.src;img.alt=doc.label;area.append(make('p',doc.label),img)}
    out.prepend(area)
   }))
  }
  if(!list.length)status.textContent='No pending registrations.'
  for(const item of list)box.append(button(item.name+' · '+item.role+' · '+item.id,async()=>{
   const a=await call('show',{id:item.id});if(!a)return
   const img=make('img'),dl=make('dl'),reason=make('textarea')
   img.width=116;img.alt='Staff photograph';if(a.photo)img.src=a.photo
   for(const [k,v] of Object.entries(a))if(!['photo','revision','updatedAt','documents'].includes(k))dl.append(make('dt',k.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase())),make('dd',v))
   reason.placeholder='Reason for rejection';reason.maxLength=250;reason.setAttribute('aria-label',reason.placeholder)
   const decide=async op=>{
    if(op==='reject'&&!reason.value.trim()){reason.focus();status.textContent='Enter a reason.';return}
    const buttons=box.querySelectorAll('button');buttons.forEach(b=>b.disabled=true)
    if(await call(op,{id:a.id,revision:a.revision,reason:reason.value})){box.replaceChildren();dispatchEvent(new Event('reviewchanged23'))}
    else buttons.forEach(b=>b.disabled=false)
   }
   const docs=(a.documents||[]).map(x=>{const d=make('details'),pic=make('img');pic.src=x.src;pic.alt=x.label;d.append(make('summary',x.label),pic);return d})
   box.replaceChildren(img,dl,...docs,reason,button('Approve',()=>decide('approve')),button('Reject',()=>decide('reject')),button('Back to requests',()=>{box.closest('dialog').close();b.click()}));box.scrollTop=0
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

function reviewLayout23(){
 const css=document.createElement('style')
 css.textContent=`
 html body dialog.access22[open]{width:min(94vw,780px)!important;max-height:92vh!important;max-height:92dvh!important;display:flex!important;flex-direction:column!important;flex-wrap:nowrap!important;overflow:hidden!important;box-sizing:border-box;gap:10px;padding:16px!important}
 html body dialog.access22>header{position:static!important;display:flex!important;flex:none;justify-content:space-between!important;align-items:center;inset:auto!important;width:100%!important;transform:none!important;height:auto!important;padding:4px!important}
 html body dialog.access22>header h2{flex:1;min-width:0;font-size:20px;overflow-wrap:anywhere}
 html body dialog.access22>section{display:grid!important;grid-template-columns:minmax(0,1fr);width:100%;min-height:0;overflow:auto;overscroll-behavior:contain;gap:10px;padding:6px;box-sizing:border-box}
 html body dialog.access22 section>*{min-width:0;max-width:100%;box-sizing:border-box}
 html body dialog.access22 section button{height:auto!important;min-height:44px;white-space:normal!important;overflow-wrap:anywhere;padding:11px!important}
 html body dialog.access22 dl{margin:0;display:grid!important;grid-template-columns:minmax(95px,32%) minmax(0,1fr);gap:7px 12px;align-items:start}
 html body dialog.access22 :is(dt,dd){margin:0;overflow-wrap:anywhere;font-size:15px;line-height:1.45}
 html body dialog.access22 img{object-fit:contain;height:auto;max-width:100%}
 html body dialog.access22 form{width:100%;display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));align-content:start;gap:14px}
 html body dialog.access22 :is(label,input,select,textarea){width:100%!important;min-width:0!important;max-width:100%!important;box-sizing:border-box;white-space:normal!important}
 html body dialog.access22 [role=status]{margin:0;max-height:20vh;overflow:auto}

 html body dialog.access22.registration25[open]{height:auto!important;max-height:92dvh!important;max-width:96vw!important;padding:clamp(8px,2vw,16px)!important}
 html body dialog.access22.registration25>section{display:block!important;flex:1 1 auto!important;min-height:0!important;overflow:auto!important;padding:6px 6px 20px!important}
 html body dialog.access22.registration25 section form{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-auto-rows:max-content!important;align-items:start!important;gap:16px!important;height:auto!important;max-height:none!important;overflow:visible!important;margin:0!important;padding:0!important}
 html body dialog.access22.registration25 form>label{display:flex!important;flex-flow:column nowrap!important;gap:6px!important;align-items:stretch!important;justify-content:start!important;line-height:1.45!important;overflow-wrap:anywhere!important}
 html body dialog.access22.registration25 form :is(label,input,select,button,small,img){position:static!important;inset:auto!important;transform:none!important;float:none!important;box-sizing:border-box!important;height:auto!important;max-height:none!important;min-width:0!important;margin:0!important;grid-area:auto!important}
 html body dialog.access22.registration25 form :is(input,select){display:block!important;min-height:46px!important;padding:10px!important;line-height:1.4!important;font-size:16px!important}
 html body dialog.access22.registration25 form :is(button,label:has(input[type=file]),label:has(input[name=code])){grid-column:1/-1!important;width:100%!important}
 html body dialog.access22.registration25 form img{max-height:180px!important;object-fit:contain!important}
 html body dialog.access22.registration25 form :is([hidden],small:empty){display:none!important}
 @media(max-width:680px){html body dialog.access22.registration25 section form{grid-template-columns:minmax(0,1fr)!important;gap:12px!important}}
 html body dialog.access22 .receipt23{display:block;padding:14px;border:1px solid currentColor;border-radius:16px;text-align:center}
 `
 document.head.append(css)
}
reviewLayout23()
function files23(form){
 const inputs=[]
 for(const label of ['Aadhaar']){
  const group=make('label',label+' · JPG, JPEG or PNG · Mask the first 8 digits before upload. Checked only unless you opt in below.'),input=make('input')
  input.required=true;input.type='file';input.accept='.jpg,.jpeg,.png,image/jpeg,image/png'
  const preview=make('img');preview.hidden=true;preview.alt=label+' preview'
  let url=''
  function clear(){if(url)URL.revokeObjectURL(url);url='';preview.hidden=true;preview.removeAttribute('src')}
  input.onchange=()=>{clear();const file=input.files[0];if(file&&/^(image\/jpeg|image\/png)$/.test(file.type)){url=URL.createObjectURL(file);preview.src=url;preview.hidden=false}}
  form.addEventListener('reset',clear);form.closest('dialog')?.addEventListener('close',clear,{once:true})
  group.append(input,preview);form.append(group);inputs.push({label,input})
 }
 const keep=make('input'),caption=make('label','Allow private school storage and admin review until removed · वैकल्पिक निजी संग्रह')
 keep.type='checkbox';keep.style.setProperty('width','auto','important');caption.prepend(keep)
 const more=make('input'),extra=make('label','Optional qualification certificate · JPG / PNG')
 more.type='file';more.accept='image/jpeg,image/png';extra.append(more);extra.hidden=true
 keep.onchange=()=>{extra.hidden=!keep.checked;if(!keep.checked)more.value=''}
 form.append(caption,extra)
 return async()=>{
  const docs=[]
  for(const {label,input} of inputs)if(input.files[0])docs.push({label,data:await prepareStaffPhoto(input.files[0])})
  if(!keep.checked)return {documents:docs}
  const {maskRegistrationImage}=await import('./mask-registration.js')
  docs[0].data=await maskRegistrationImage(docs[0].data)
  const privatePapers=[{label:'Masked Aadhaar',data:docs[0].data}]
  if(more.files.length)privatePapers.push({label:'Qualification',data:await prepareStaffPhoto(more.files[0])})
  return {documents:docs,privatePapers,retainPapers:true}
 }
}
function receipt23(box,pdf){
 const bytes=Uint8Array.from(atob(pdf),x=>x.charCodeAt(0)),url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
 const a=make('a','Open registration PDF · Print / Save')
 a.className='receipt23';a.href=url;a.target='_blank';a.rel='noopener noreferrer'
 box.append(a);box.closest('dialog').addEventListener('close',()=>setTimeout(()=>URL.revokeObjectURL(url),30000),{once:true})
}

function gdPanel(box,call){
 const panel=make('details'),kind=make('select'),term=make('input'),results=make('div')
 panel.append(make('summary','Private registration documents · निजी दस्तावेज़'))
 kind.append(new Option('Staff / Teacher','STAFF'),new Option('Student','STUDENT'))
 kind.setAttribute('aria-label','Registration type')
 term.placeholder='User ID or student application number'
 term.setAttribute('aria-label',term.placeholder)
 let busy=false
 const search=button('Find documents',()=>load())
 async function load(){
  if(busy||!term.value.trim())return
  const query={term:term.value.trim(),kind:kind.value}
  results.replaceChildren()
  busy=panel.inert=true
  try{
   const r=await call('gdList',query)
   for(const doc of r?.items||[]){
    const item=make('article'),preview=make('div')
    item.append(make('h3',doc.label+' · '+doc.state),
     make('p',new Date(doc.at).toLocaleDateString()+(doc.by?' · '+doc.by:'')+(doc.reviewDue?' · Retention review due':'')))
    for(const [op,title] of [['gdView','Preview'],['gdDownload','Download'],['gdVerify','Verify'],['gdReject','Reject'],['gdTrash','Move to trash']]){
     item.append(button(title,async()=>{
      if(busy)return
      const body={...query,uid:doc.uid,version:doc.version}
      const change=!['gdView','gdDownload'].includes(op)
      if(change){
       const reason=prompt(title+' — enter a reason (3–120 characters, no identity numbers)')
       if(!reason||reason.trim().length<3||reason.length>120)return
       if(!confirm(title+' · '+doc.label+' · '+query.term+'? '+(op==='gdTrash'?'The file will move to Drive trash. ':'')+'Registration status stays unchanged.'))return
       Object.assign(body,{reason,confirmed:true})
      }
      if(op==='gdDownload'&&!confirm('Save a private copy on this device?'))return
      busy=panel.inert=true
      let r
      try{r=await call(op,body)}finally{busy=panel.inert=false}
      if(!r)return
      if(change)return load()
      if(op==='gdView'){
       const img=make('img');img.src=r.src;img.alt=doc.label
       preview.replaceChildren(img,button('Hide image',()=>preview.replaceChildren()))
      }else{
       const link=make('a');link.href=r.src;link.download=doc.label+'.jpg';link.click()
      }
     }))
    }
    item.append(preview);results.append(item)
   }
  }finally{busy=panel.inert=false}
 }
 term.oninput=kind.onchange=()=>results.replaceChildren()
 panel.ontoggle=()=>{if(!panel.open)results.replaceChildren()}
 panel.append(kind,term,search,results);box.append(panel)
}
