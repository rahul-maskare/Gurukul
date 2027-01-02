import {profileIssue13_,checkPhoto15} from "./validation13.js?v=15";
import {logoFor} from './branding.js?v=2026.12.22';
const board=document.getElementById('bulletins');
const node=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e;};
function button(title,fn){
 const b=node('button',title);b.type='button';b.onclick=async()=>{
  if(b.disabled)return;b.disabled=true;b.textContent='Please wait…';
  try{await fn();}catch(e){const host=b.closest('dialog')||board;let msg=host.querySelector('[role=alert]');if(!msg){msg=node('p');msg.role='alert';host.append(msg);}msg.textContent=e?.message||'Submission unconfirmed. Check with the school before retrying.';msg.tabIndex=-1;msg.focus();msg.scrollIntoView({block:'center'});}
  finally{b.disabled=false;b.textContent=title;}
 };return b;
}
function sheet(title){
 const d=node('dialog');d.className='ins-dialog form28';d.style.cssText='width:min(94vw,820px);max-height:92dvh;overflow:auto;overflow-wrap:anywhere';
 function close(e){e?.preventDefault();if(d.dataset.saving||d.dataset.dirty&&!confirm('Discard this application?'))return;d.close();}
 d.append(button('Close',close),node('h2',title));d.oncancel=close;d.onclose=()=>d.remove();document.body.append(d);d.addEventListener('scroll',()=>{if(d.scrollLeft)d.scrollLeft=0},{passive:true})
 d.showModal();return d;
}
function input(root,label,type='text',required=false,items=[]){
 const l=node('label',label+(required?' *':'')),e=node(type==='select'?'select':'input');
 if(type==='select')e.replaceChildren(new Option('Choose…',''),...items.map(x=>new Option(x,x)));
 else e.type=type;
 if(type==='text'||type==='tel')e.maxLength=100;
 e.required=required;e.style.cssText='width:100%;min-width:0;box-sizing:border-box';l.append(e);root.append(l);return e;
}
function preview(d,html){
 const frame=node('iframe');frame.title='Document preview';frame.style.cssText='width:100%;height:60dvh;border:0';frame.setAttribute('sandbox','allow-same-origin allow-modals');
 const print=button('Print / Save PDF',()=>frame.contentWindow.print());print.disabled=true;
 frame.onload=()=>{print.disabled=false;};frame.srcdoc=html;d.append(print,frame);
}
export const family={name:"1. Student's Name",fatherName:"2. Father's Name",grandfatherName:"3. Grandfather's Name (Father's Father)",occupation:'4. Occupation',motherName:"5. Mother's Name",annualFamilyIncome:'6. Annual Family Income',dob:'7. Date of Birth (Numeric)',dobInWords:'Date of Birth (In Words)',category:'9. Category',caste:'8. Caste',motherTongue:'10. Mother Tongue',birthPlace:'11. Place of Birth',birthState:'12. State of Birth',nationality:'13. Nationality',childId:'14. Child ID (Samagra) No.',familyId:'Family ID (Samagra) No.',mobile:'15. Mobile No.',whatsappNo:'16. WhatsApp No.',bplAplCardNo:'17. BPL / APL Card No.',aadhaarNo:'18. Aadhaar No.',bankName:'19. Bank Name',ifscCode:'20. IFSC Code',bankAccountNo:'21. Bank Account No.',apaarId:'22. APAAR ID No.',studentPenId:'23. Student PEN ID No.',gender:'Gender / लिंग'};
export const address={villageCity:'Village/City',post:'Post',houseNoLocality:'House No. & Locality',tehsil:'Tehsil',district:'District'};
export const previous={marksObtained:'Marks Obtained',percentage:'Percentage (%)',schoolName:'Previous School Name'};
function dobWords(iso){
 const small='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
 function word(n){if(n<20)return small[n];const base=n<100?10:n<1000?100:1000;
 return (base===10?'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')[Math.floor(n/10)]:word(Math.floor(n/base))+(base===100?' hundred':' thousand'))+(n%base?' '+word(n%base):'');}
 if(!iso)return '';const [y,m,day]=iso.split('-').map(Number);return word(day)+' '+new Date(y,m-1,1).toLocaleString('en-IN',{month:'long'})+' '+word(y);
}
async function photoData(file){
 if(!file)throw Error('Student photograph required.');await checkPhoto15(file);if(!['image/jpeg','image/png'].includes(file.type)||file.size>6000000)throw Error('Select a JPEG or PNG under 6 MB.');
 const img=await createImageBitmap(file);const c=node('canvas'),scale=Math.min(1,600/Math.max(img.width,img.height));c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();return c.toDataURL('image/jpeg',.78);
}
function application(d,n,o,request){
 const f=node('form'),groups={},cls=input(f,'Applying for · '+o.session,'select',true,o.choices);
 cls.name='cls';if(o.choices.length===1)cls.selectedIndex=1;
 const defaults={gender:['Female','Male','Other','Prefer not to say'],category:['General','OBC','SC','ST','Other'],motherTongue:['Hindi','Marathi','English','Gondi','Other'],nationality:['Indian','Other']};
 function group(title,key,fields){
  const g=node('div');g.className='ins-fields';g.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px';f.append(node('h3',title),g);
  const map=groups[key]={};
  for(const [k,label] of Object.entries(fields)){
   if(k==='whatsappNo')continue
   const optional=['bankAccountNo','ifscCode','bankName','bplAplCardNo'].includes(k)
   const config=o.fields?.find(x=>x.key===(k==='villageCity'&&key!=='currentAddress'?'':k))
   const e=map[k]=input(g,k==='mobile'?(o.locale==='hi'?'अभिभावक का WhatsApp नंबर (+91)':'Guardian WhatsApp number (+91)'):(config?.label||label.replace(/^\d+\. /,''))+(optional?(o.locale==='hi'?' (वैकल्पिक)':' (optional)'):''),defaults[k]?'select':k==='dob'?'date':['mobile','whatsappNo'].includes(k)?'tel':'text',!optional,defaults[k]);
   e.name=key?key+'.'+k:k;
   if(['name','fatherName','motherName','grandfatherName'].includes(k)){
    e.maxLength=100;e.addEventListener('input',()=>e.setCustomValidity(e.value&&(!/\p{L}/u.test(e.value)||/[<>]/.test(e.value))?'Enter a name using letters.':''))
   }
   if(k==='ifscCode'){e.pattern='[A-Za-z]{4}0[A-Za-z0-9]{6}';e.title='Use 4 letters, zero and 6 letters or digits'}
   if(k==='bankAccountNo'){e.pattern='[0-9]{6,20}';e.inputMode='numeric'}
   if(k==='percentage'){e.type='number';e.min='0';e.max='100';e.step='any'}
   if(k==='caste')e.setAttribute('list','communities');
   if(key)e.maxLength=80;
   const size={familyId:8,mobile:10,whatsappNo:10,childId:9,aadhaarNo:12,apaarId:12}[k];
   if(size){e.pattern='[0-9]{'+size+'}';e.maxLength=size;e.inputMode='numeric';}
  }return map;
 }
 const s=group('Student & family','',family);s.motherTongue.value='Hindi';s.nationality.value='Indian';s.birthState.value='Madhya Pradesh';s.dob.max=o.date;
 s.dob.onchange=()=>s.dobInWords.value=dobWords(s.dob.value);s.dobInWords.readOnly=true;

 const perm=group('Permanent address','permanentAddress',address),now=group('Current address','currentAddress',address);
 f.append(button('Copy permanent address',()=>{for(const k in perm)if(now[k]&&perm[k])now[k].value=perm[k].value;}));
 const flags={}
 function exception(key,label,fields){
  const box=input(f,label,'checkbox');flags[key]=box
  box.onchange=()=>{for(const el of fields){
   el.disabled=box.checked;el.required=!box.checked;el.setCustomValidity('')
   if(box.checked)el.value=''
  }}
 }
 for(const [key,label] of [['aadhaarNo','Aadhaar'],['apaarId','APAAR'],['studentPenId','PEN']])
  exception(key+'Pending',label+' '+(o.locale==='hi'?'अभी जारी नहीं हुआ':'not issued yet'),[s[key]])
 if(n.id==='staff'&&o.allowPendingSamagra===true)exception('childIdPending',o.locale==='hi'?'बच्चे की समग्र आईडी अभी जारी नहीं हुई है':'Individual Samagra ID not issued yet',[s.childId])
 const prior=group('Previous examination','previousExam',previous)
 exception('firstSchool',o.locale==='hi'?'यह पहला स्कूल है':'This is my first school',Object.values(prior))
 const pf=o.fields?.find(x=>x.key==='photo'),photo=input(f,pf?.label||'Student photograph','file',true)
 photo.name='photo';photo.accept='.jpg,.jpeg,.png,image/png,image/jpeg'
 const check=()=>{
  if(s.dob.value&&!s.dobInWords.value)s.dob.onchange()
  const bank=[s.bankName,s.ifscCode,s.bankAccountNo],started=bank.some(e=>e.value.trim())
  for(const el of bank)el.required=started
  for(const el of f.elements){
   if(!el.name||el.disabled||el===photo)continue
   if(!el.required&&!el.value.trim()){el.setCustomValidity("");continue}
   el.setCustomValidity(profileIssue13_(el.name,el.value,o.date))
  }
  const file=photo.files[0]
  photo.setCustomValidity(file&&(!['image/png','image/jpeg'].includes(file.type)||!file.size||file.size>6000000)?'Choose a JPEG or PNG up to 6 MB.':'')
 }
 f.addEventListener('input',check)
 f.addEventListener('change',check)
 f.addEventListener('click',()=>queueMicrotask(check))
 const ref=crypto.randomUUID()
 if(o.wa)f.append(node('p',o.locale==='hi'?'प्रवेश फ़ॉर्म, निर्णय और स्कूल दस्तावेज़ आपके मोबाइल पर WhatsApp से भेजे जाएँगे। नंबर सही भरें।':'Your form, admission updates and school documents will go to the mobile number above on WhatsApp. Use your own number.'))
 const kind=input(f,'Optional private document · वैकल्पिक दस्तावेज़','select',false,['Masked Aadhaar','Birth certificate','Transfer certificate'])
 const attachment=input(f,'JPG / PNG · Mask the first 8 Aadhaar digits before uploading. आधार के पहले 8 अंक छिपाएँ।','file')
 attachment.accept=photo.accept
 const keep=input(f,'I have guardian authorisation for private school storage and review until removed. निजी संग्रह और जाँच की अनुमति है।','checkbox')
 keep.style.width='auto'
 attachment.onchange=()=>{keep.required=kind.required=!!attachment.files.length}
 const consent=input(f,o.consent||'I am authorized to submit this information for admission.','checkbox',true)

 f.oninput=()=>d.dataset.dirty='1';
 const save=button('Submit application',async()=>{
  d.querySelector('[role=alert]')?.remove();check();if(!f.reportValidity())return;
  const values=m=>Object.fromEntries(Object.entries(m).map(([k,v])=>[k,v.value.trim()]));
  const student=values(s);for(const [key,el] of Object.entries(flags))if(el.checked)student[key]=true;student.whatsappNo=student.mobile;for(const k in groups)if(k)student[k]=values(groups[k]);
  const data={registration28:!!o.wa,schoolOpt:!!o.wa,waConsent:!!o.wa,student,cls:cls.value,session:o.session,request:ref,id:n.id,samagra:student.childId,consent:consent.checked};
  const stop=globalThis.gActivity?.();f.inert=true;d.dataset.saving='1';
  try{
   if(attachment.files.length){
    if(!kind.value||!keep.checked)throw Error('Choose a category and confirm permission.')
    data.privatePapers=[{label:kind.value,data:await gdImage(attachment.files[0])}]
    if(kind.value==='Masked Aadhaar'){
     const {maskRegistrationImage}=await import('./mask-registration.js')
     data.privatePapers[0].data=await maskRegistrationImage(data.privatePapers[0].data)
    }
    data.retainPapers=true
   }
   data.photo=await photoData(photo.files[0]);
   if(data.photo.length>395000)throw Error('Choose a smaller photograph.')
   const receipt=await request('apply',data);
   if(!receipt?.applicationNo)throw Error('Application was not confirmed. Please check with the school.')
   delete d.dataset.dirty;f.remove();d.append(node('h3','Application received · '+receipt.applicationNo),node('p','Awaiting school review. Print a copy before closing this window.'));
   if(data.retainPapers)d.append(node('p',receipt.retainedCount===1?'Private document saved.':'Document storage unconfirmed. Contact the school. Do not resubmit.'))
   if(receipt.ticket){
    const status=node('span');status.role='status'
    const get=button(o.locale==='hi'?'WhatsApp पर प्राप्त करें':'Get on WhatsApp',async()=>{
     status.textContent=await request('receipt28',{op:'receipt28',ref:receipt.applicationNo,ticket:receipt.ticket})
    })
    get.className='wa27';d.append(get,status)
   }
   const show=async()=>{const mod=await import('./admission-print.js?v=2026.12.22');preview(d,mod.admissionHTML({...o.schoolInfo,logoUrl:o.schoolInfo.logoUrl||logoFor()}, {...receipt,session:o.session,classApplyingFor:data.cls},student,data.photo));};
   const open=button('Prepare admission form',async()=>{await show();open.remove();});d.append(open);open.click();
  }finally{stop?.();f.inert=false;delete d.dataset.saving;}
 });f.onsubmit=e=>{e.preventDefault();save.click();};f.append(save);d.append(f);
 // Optional step mode keeps a single form and its original validation.
 const hi=o.locale==='hi',parts=[...f.children],heads=parts.filter(x=>x.tagName==='H3')
 if(heads.length>=4){
  const split=[0,parts.indexOf(heads[1]),parts.indexOf(heads[3]),parts.length]
  const back=button(hi?'पीछे':'Previous',()=>step(i-1))
  const next=button(hi?'आगे':'Next',()=>{
   check();for(const x of f.querySelectorAll('input,select,textarea'))if(x.closest('[data-fold27]')===null&&!x.reportValidity())return
   step(i+1)
  })
  let i=-1
  const title=node('strong'),mode=node('button');mode.type='button';mode.onclick=()=>step(i===-1?0:-1)
  function step(k){
   i=k
   parts.forEach((x,m)=>{
    if(i<0||m>=split[i]&&m<split[i+1]){
     if(x.hasAttribute('data-fold27')){x.style.display=x.dataset.fold27;delete x.dataset.fold27}
    }else if(!x.hasAttribute('data-fold27')){x.dataset.fold27=x.style.display;x.style.display='none'}
   })
   title.textContent=i===-1?'':' '+(i+1)+' / 3 '
   mode.textContent=i===-1?(hi?'चरणों में भरें':'Fill in steps'):(hi?'सभी दिखाएँ':'Show entire form')
   back.hidden=i<=0;next.hidden=i===-1||i===2;d.scrollTop=0
  }
  f.prepend(mode,title);f.append(back,next);step(-1)
  f.addEventListener('keydown',e=>{if(i>=0&&i<2&&e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();next.click()}})
  f.addEventListener('invalid',e=>{if(e.target.closest('[data-fold27]'))step(-1)},true)
 }

}

export {node,button,sheet,input,preview,application};

async function gdImage(file){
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
