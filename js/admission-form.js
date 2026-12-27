import {logoFor} from './branding.js?v=2026.12.22';
const board=document.getElementById('bulletins');
const node=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e;};
function button(title,fn){
 const b=node('button',title);b.type='button';b.onclick=async()=>{
  if(b.disabled)return;b.disabled=true;b.textContent='Please wait…';
  try{await fn();}catch(e){const host=b.closest('dialog')||board;let msg=host.querySelector('[role=alert]');if(!msg){msg=node('p');msg.role='alert';host.append(msg);}msg.textContent=e.message;}
  finally{b.disabled=false;b.textContent=title;}
 };return b;
}
function sheet(title){
 const d=node('dialog');d.className='ins-dialog';d.style.cssText='width:min(94vw,820px);max-height:92dvh;overflow:auto;overflow-wrap:anywhere';
 function close(e){e?.preventDefault();if(d.dataset.saving||d.dataset.dirty&&!confirm('Discard this application?'))return;d.close();}
 d.append(button('Close',close),node('h2',title));d.oncancel=close;d.onclose=()=>d.remove();document.body.append(d);d.showModal();return d;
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
 if(!file)return '';if(!['image/jpeg','image/png'].includes(file.type)||file.size>6000000)throw Error('Select a JPEG or PNG under 6 MB.');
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
   const config=o.fields?.find(x=>x.key===(k==='villageCity'&&key!=='currentAddress'?'':k))
   if(config&&!config.enabled&&!['name','fatherName','motherName','dob','mobile','childId'].includes(k))continue
   const e=map[k]=input(g,config?.label||label.replace(/^\d+\. /,''),defaults[k]?'select':k==='dob'?'date':['mobile','whatsappNo'].includes(k)?'tel':'text',['name','fatherName','motherName','dob','mobile','childId'].includes(k),defaults[k]);
   e.name=key?key+'.'+k:k;if(config?.required)e.required=true;
   if(k==='caste')e.setAttribute('list','communities');
   if(key)e.maxLength=80;
   const size={mobile:10,whatsappNo:10,childId:9,aadhaarNo:12,apaarId:12}[k];
   if(size){e.pattern='[0-9]{'+size+'}';e.maxLength=size;e.inputMode='numeric';}
  }return map;
 }
 const s=group('Student & family','',family);s.motherTongue.value='Hindi';s.nationality.value='Indian';s.birthState.value='Madhya Pradesh';s.dob.max=o.date;
 s.dob.onchange=()=>s.dobInWords.value=dobWords(s.dob.value);
 f.append(button('Use mobile for WhatsApp',()=>s.whatsappNo.value=s.mobile.value));
 const perm=group('Permanent address','permanentAddress',address),now=group('Current address','currentAddress',address);
 f.append(button('Copy permanent address',()=>{for(const k in perm)if(now[k]&&perm[k])now[k].value=perm[k].value;}));
 group('Previous examination','previousExam',previous);
 const pf=o.fields?.find(x=>x.key==='photo');const photo=input(f,pf?.label||'Student photograph','file',!!pf?.required&&!!pf?.enabled);if(pf&&!pf.enabled)photo.parentElement.hidden=true;photo.accept='image/png,image/jpeg';
 const wa=o.wa?input(f,o.locale==='hi'?'मेरे सत्यापित WhatsApp नंबर पर प्रवेश संदेश और निजी दस्तावेज़ भेजें (वैकल्पिक)':'Send admission updates and private documents to my verified WhatsApp number (optional)','checkbox',false):null;
 const consent=input(f,o.consent||'I am authorized to submit this information for admission.','checkbox',true);
 const ref=crypto.randomUUID();
 const opt=wa?input(f,o.locale==='hi'?'नामांकन के बाद उपस्थिति और स्कूल दस्तावेज़ WhatsApp पर प्राप्त करें':'After enrolment, receive attendance and school documents on the same registered mobile','checkbox',false):null
 if(wa&&/^\+\d{8,15}$/.test(o.waNumber)){
  const link=node('a',o.locale==='hi'?'WhatsApp जोड़ें':'Connect WhatsApp before submitting')
  link.className='wa27';link.href='https://wa.me/'+o.waNumber.slice(1)+'?text='+encodeURIComponent('VERIFY JOIN-'+ref)
  link.target='_blank';link.rel='noopener noreferrer'
  const note=node('p',o.locale==='hi'?'स्वचालित PDF के लिए अपने WhatsApp नंबर से एक बार संदेश भेजें। ':'Send the prefilled message once from your WhatsApp number for automatic PDF delivery. ')
  note.append(link);f.append(note)
  wa.onchange=()=>{note.hidden=!wa.checked;opt.disabled=!wa.checked};wa.onchange()
 }
 f.oninput=()=>d.dataset.dirty='1';
 const save=button('Submit application',async()=>{
  if(!f.reportValidity())return;
  const values=m=>Object.fromEntries(Object.entries(m).map(([k,v])=>[k,v.value.trim()]));
  const student=values(s);for(const k in groups)if(k)student[k]=values(groups[k]);
  const data={schoolOpt:opt?.checked===true,waConsent:wa?.checked===true,student,cls:cls.value,session:o.session,request:ref,id:n.id,samagra:student.childId,consent:consent.checked};
  f.inert=true;d.dataset.saving='1';
  try{
   data.photo=await photoData(photo.files[0]);
   if(o.fields&&data.photo.length>395000)throw Error('Choose a smaller photograph.')
   const receipt=await request('apply',data);
   if(!receipt?.applicationNo)throw Error('Application was not confirmed. Please check with the school.')
   delete d.dataset.dirty;f.remove();d.append(node('h3','Application received · '+receipt.applicationNo),node('p','Awaiting school review. Print a copy before closing this window.'));
   if(data.waConsent&&!receipt.waLinked)d.append(node('p',o.locale==='hi'?'अपने पंजीकृत WhatsApp से विद्यालय को यह संदेश भेजें। निजी दस्तावेज़ सत्यापन के बाद ही भेजे जाएंगे।':'To verify this number, send the following message from your registered WhatsApp to the school WhatsApp account. Documents are held until verification.'),node('strong','VERIFY '+receipt.applicationNo));
   if(data.waConsent&&/^\+\d{8,15}$/.test(o.waNumber)){
    const a=node('a',o.locale==='hi'?'WhatsApp पर प्राप्त करें':'Get on WhatsApp')
    a.href='https://wa.me/'+o.waNumber.slice(1)+'?text='+encodeURIComponent('VERIFY '+receipt.applicationNo);a.target='_blank';a.rel='noopener noreferrer';a.className='wa27';d.append(a)
   }
   const show=async()=>{const mod=await import('./admission-print.js?v=2026.12.22');preview(d,mod.admissionHTML({...o.schoolInfo,logoUrl:o.schoolInfo.logoUrl||logoFor()}, {...receipt,session:o.session,classApplyingFor:data.cls},student,data.photo));};
   const open=button('Prepare admission form',async()=>{await show();open.remove();});d.append(open);open.click();
  }finally{f.inert=false;delete d.dataset.saving;}
 });f.onsubmit=e=>{e.preventDefault();save.click();};f.append(save);d.append(f);
 // Optional step mode keeps a single form and its original validation.
 const hi=o.locale==='hi',parts=[...f.children],heads=parts.filter(x=>x.tagName==='H3')
 if(heads.length>=4){
  const split=[0,parts.indexOf(heads[1]),parts.indexOf(heads[3]),parts.length]
  const back=button(hi?'पीछे':'Previous',()=>step(i-1))
  const next=button(hi?'आगे':'Next',()=>{
   for(const x of f.querySelectorAll('input,select,textarea'))if(x.closest('[data-fold27]')===null&&!x.reportValidity())return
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
