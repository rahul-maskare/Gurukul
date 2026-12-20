import {secureRequest} from './secure-transport.js?v=3.18.0';
import {API_URL} from './config.js?v=3.13.0';
import {logoFor} from './branding.js?v=3.13.0';
const landing=document.getElementById('landing'),board=document.getElementById('bulletins');
const node=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e;};
function button(title,fn){
 const b=node('button',title);b.type='button';b.onclick=async()=>{
  if(b.disabled)return;b.disabled=true;b.textContent='Please wait…';
  try{await fn();}catch(e){const host=b.closest('dialog')||board;let msg=host.querySelector('[role=alert]');if(!msg){msg=node('p');msg.role='alert';host.append(msg);}msg.textContent=e.message;}
  finally{b.disabled=false;b.textContent=title;}
 };return b;
}
async function request(op,data={}){
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),45000);
 try{
  const out=await secureRequest(API_URL,{action:'schoolPublic',op,...data},c.signal);
  if(!out.ok)throw Error(out.error||'Request unavailable');return out.data;
 }catch(e){if(c.signal.aborted)throw Error('Connection timed out. Retry with this form.');throw e;}finally{clearTimeout(timer);}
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
function result(d,n,o){
 const f=node('form'),cls=input(f,'Class','select',true,[...new Set(o.choices.map(x=>x.className))]),exam=input(f,'Published marksheet','select',true);
 cls.onchange=()=>{const list=o.choices.filter(x=>x.className===cls.value);exam.replaceChildren(...list.map(x=>new Option(x.label,x.key)));};
 if(cls.options.length===2){cls.selectedIndex=1;cls.onchange();}
 const sid=input(f,'Samagra ID','text',true),dob=input(f,'Date of birth','date',true);
 sid.pattern='[0-9]{9}';sid.inputMode='numeric';sid.maxLength=9;
 const view=node('div');f.oninput=()=>view.replaceChildren();f.onsubmit=e=>{e.preventDefault();go.click();};
 const go=button('View marksheet',async()=>{
  if(!f.reportValidity())return;
  view.replaceChildren();const key=exam.value,identity=sid.value,birth=dob.value;
  const r=await request('result',{id:n.id,key,samagra:identity,dob:birth});
  const print=await import('./academic-exam-print.js?v=3.18.0');
  const html=r.templateRows?await print.templateHTML(r):print.marksheetHTML(r);
  if(key===exam.value&&identity===sid.value&&birth===dob.value)preview(view,html);
 });f.append(go);d.append(f,view);
}
export const family={name:"1. Student's Name",fatherName:"2. Father's Name",grandfatherName:"3. Grandfather's Name (Father's Father)",occupation:'4. Occupation',motherName:"5. Mother's Name",annualFamilyIncome:'6. Annual Family Income',dob:'7. Date of Birth (Numeric)',dobInWords:'Date of Birth (In Words)',category:'9. Category',caste:'8. Caste',motherTongue:'10. Mother Tongue',birthPlace:'11. Place of Birth',birthState:'12. State of Birth',nationality:'13. Nationality',childId:'14. Child ID (Samagra) No.',familyId:'Family ID (Samagra) No.',mobile:'15. Mobile No.',whatsappNo:'16. WhatsApp No.',bplAplCardNo:'17. BPL / APL Card No.',aadhaarNo:'18. Aadhaar No.',bankName:'19. Bank Name',ifscCode:'20. IFSC Code',bankAccountNo:'21. Bank Account No.',apaarId:'22. APAAR ID No.',studentPenId:'23. Student PEN ID No.'};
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
function application(d,n,o){
 const f=node('form'),groups={},cls=input(f,'Applying for · '+o.session,'select',true,o.choices);
 if(o.choices.length===1)cls.selectedIndex=1;
 const defaults={category:['General','OBC','SC','ST','Other'],motherTongue:['Hindi','Marathi','English','Gondi','Other'],nationality:['Indian','Other']};
 function group(title,key,fields){
  const g=node('div');g.className='ins-fields';g.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px';f.append(node('h3',title),g);
  const map=groups[key]={};
  for(const [k,label] of Object.entries(fields)){
   const e=map[k]=input(g,label.replace(/^\d+\. /,''),defaults[k]?'select':k==='dob'?'date':['mobile','whatsappNo'].includes(k)?'tel':'text',['name','fatherName','motherName','dob','mobile','childId'].includes(k),defaults[k]);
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
 f.append(button('Copy permanent address',()=>{for(const k in perm)now[k].value=perm[k].value;}));
 group('Previous examination','previousExam',previous);
 const photo=input(f,'Student photograph','file');photo.accept='image/png,image/jpeg';
 const consent=input(f,'I am authorized to submit this information for admission.','checkbox',true);
 const ref=crypto.randomUUID();f.oninput=()=>d.dataset.dirty='1';
 const save=button('Submit application',async()=>{
  if(!f.reportValidity())return;
  const values=m=>Object.fromEntries(Object.entries(m).map(([k,v])=>[k,v.value.trim()]));
  const student=values(s);for(const k in groups)if(k)student[k]=values(groups[k]);
  const data={student,cls:cls.value,session:o.session,request:ref,id:n.id,samagra:student.childId,consent:consent.checked};
  f.inert=true;d.dataset.saving='1';
  try{
   data.photo=await photoData(photo.files[0]);
   const receipt=await request('apply',data);
   delete d.dataset.dirty;f.remove();d.append(node('h3','Application received · '+receipt.applicationNo),node('p','Awaiting school review. Print a copy before closing this window.'));
   const show=async()=>{const mod=await import('./admission-print.js?v=3.18.0');preview(d,mod.admissionHTML({...o.schoolInfo,logoUrl:o.schoolInfo.logoUrl||logoFor()}, {...receipt,session:o.session,classApplyingFor:data.cls},student,data.photo));};
   const open=button('Prepare admission form',async()=>{await show();open.remove();});d.append(open);open.click();
  }finally{f.inert=false;delete d.dataset.saving;}
 });f.onsubmit=e=>{e.preventDefault();save.click();};f.append(save);d.append(f);
}
async function show(n){
 const d=sheet(n.title);d.append(node('p',n.message));
 if(n.kind==='notices')return;
 const msg=node('p','Loading…');d.append(msg);
 try{const o=await request('options',{id:n.id});msg.remove();if(!o.choices.length){d.append(node('p','No available choices.'));return;}
  if(n.kind==='public_results')result(d,n,o);else application(d,n,o);
 }catch(e){msg.textContent=e.message;}
}
let refreshing=false;const seen=new Set();
async function refresh(){
 if(refreshing||landing.hidden||document.hidden)return;refreshing=true;
 try{
  const notices=await request('feed');if(landing.hidden)return;board.replaceChildren();
  for(const n of notices){
   const b=button(n.title,()=>show(n));b.className='ghost';board.append(b);
   if(n.placement!=='popup')board.append(node('p',n.message));
  }
  const pop=notices.filter(n=>n.placement!=='banner'&&!seen.has(n.id));
  if(pop.length&&!document.querySelector('dialog[open]')&&!landing.contains(document.activeElement)){
   const d=sheet('School notices');for(const n of pop)d.append(node('p',n.message),button(n.title,()=>{d.close();show(n);}));
   for(const n of pop)seen.add(n.id);
  }
 }catch{board.replaceChildren(button('Retry school notices',refresh));}finally{refreshing=false;}
}
new MutationObserver(()=>{if(!landing.hidden)refresh();}).observe(landing,{attributes:true,attributeFilter:['hidden']});
setTimeout(refresh,400);setInterval(refresh,60000);
