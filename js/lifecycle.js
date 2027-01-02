export async function openLifecycle(api){
 const call=(op,data={})=>api('lifecycle',{op,data})
 let meta=await call('overview'),busy=false
 const dialog=document.createElement('dialog')
 dialog.id='lcDialog'
 dialog.innerHTML=`<style>
 #lcDialog{box-sizing:border-box;width:min(960px,96vw);max-height:92dvh;overflow:auto;border:1px solid #8998ac66;border-radius:20px;color:inherit;background:var(--card,Canvas);padding:clamp(12px,3vw,28px);font:inherit}
 #lcDialog::backdrop{background:#08182aac}
 #lcDialog :is(nav,section,form){display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin-block:14px}
 #lcDialog label{display:grid;gap:4px;flex:1 1 175px;min-width:0}
 #lcDialog :is(button,input,select){font:inherit;padding:10px;max-width:100%;min-width:0;box-sizing:border-box;border:1px solid #8395ae88;border-radius:10px;color:inherit;background:transparent}
 #lcDialog button{cursor:pointer}#lcDialog button:hover,#lcDialog button:focus-visible{background:#16666b;color:white}
 #lcDialog option{background:Canvas;color:CanvasText}
 #lcDialog article{border-top:1px solid #8395ae66;padding:12px 0;overflow-wrap:anywhere}
 #lcDialog strong{display:block;padding:12px;border-radius:12px;background:#16988d1f}
 #lcDialog output{display:block;color:inherit;font-weight:600;position:sticky;top:0;background:Canvas;color:CanvasText}
 #lcDialog progress{width:100%}#lcDialog progress[hidden]{display:none}
 @media print{@page{size:A4;margin:16mm}body:has(#lcDialog[open])>*:not(#lcDialog){display:none!important}#lcDialog[open]{position:static;display:block;width:100%;max-height:none;overflow:visible;border:0;color:black;background:white}#lcDialog :is(nav,button,output,progress,form){display:none!important}#lcDialog article{break-inside:avoid}}
 </style><nav></nav><output role="status"></output><progress hidden></progress><div></div>`
 document.body.append(dialog)
 const nav=dialog.querySelector('nav'),body=dialog.querySelector('div'),msg=dialog.querySelector('output'),bar=dialog.querySelector('progress')
 const hi=document.documentElement.lang.startsWith('hi'),t=(a,b)=>hi?b:a
 const el=(parent,tag,text='')=>{const x=document.createElement(tag);x.textContent=text;parent.append(x);return x}
 function button(parent,label,fn){
  const x=el(parent,'button',label);x.type='button'
  x.onclick=async()=>{
   if(busy)return
   busy=true;bar.hidden=false;msg.textContent=''
   try{await fn()}catch(e){msg.textContent=e.message}finally{busy=false;bar.hidden=true}
  }
 }
 function field(f,name,label,value='',options){
  const l=el(f,'label',label),x=el(l,options?'select':'input');x.name=name
  if(options)for(const v of options)x.add(new Option(v,v))
  if(/^(date|start|end|promotion|from|to)$/.test(name))x.type='date'
  x.value=value;return x
 }
 const data=f=>Object.fromEntries(new FormData(f))
 const page=title=>{body.replaceChildren();el(body,'h2',title)}
 const write=async(op,p,question)=>{
  if(!confirm(question))return null
  const result=await api('lifecycle',{op,data:p,confirm:true,key:crypto.randomUUID()})
  meta=await call('overview');msg.textContent=result.progress?result.progress.done+' / '+result.progress.total:result.status
  return result
 }
 const sessions=()=>meta.sessions.map(x=>x.name)
 const print=()=>button(body,t('Print / Save PDF','प्रिंट / पीडीएफ'),()=>window.print())
 function home(){
  page(t('Student Lifecycle & Academic Session Management','विद्यार्थी जीवनचक्र एवं शैक्षणिक सत्र'))
  const grid=el(body,'section')
  for(const k of ['ACTIVE','GRADUATED','TRANSFERRED','WITHDRAWN','INACTIVE','SCHEDULED'])el(grid,'strong',(meta.counts[k]||0)+' · '+k)
  if(!meta.enabled)el(body,'p',t('Migration has not been approved.','माइग्रेशन की स्वीकृति लंबित है।'))
  for(const x of meta.sessions)el(body,'article',x.name+' · '+x.status+' · '+x.start+' – '+x.end)
  for(const b of meta.batches)button(body,t('Verify / resume ','जाँचें / जारी रखें ')+b.id+' ('+b.count+')',()=>write('resume',{id:b.id},'Process up to eight remaining approved decisions?'))
 }
 function config(x={}){
  page(t('Academic sessions','शैक्षणिक सत्र'))
  for(const r of meta.sessions)button(body,r.name,()=>config(r))
  button(body,'+ '+t('New','नया'),()=>config())
  const f=el(body,'form')
  field(f,'name',t('Session','सत्र'),x.name||'').readOnly=!!x.name
  for(const [k,l] of [['start','Start / आरंभ'],['end','End / समाप्ति'],['promotion','Promotion / पदोन्नति']])field(f,k,l,x[k])
  field(f,'status','Status / स्थिति',x.status||'DRAFT',['DRAFT','UPCOMING','ACTIVE','CLOSING','CLOSED','ARCHIVED'])
  field(f,'order','Class order · last class graduates / कक्षा क्रम',(x.map?Object.keys(x.map):meta.classes).join(', '))
  button(f,'Save / सहेजें',async()=>{
   const p=data(f);p.order=p.order.split(',').map(v=>v.trim());p.version=x.version||0
   if(await write('session',p,'Confirm '+p.name+' · '+p.status+' · '+p.order.join(' → ')+'?'))home()
  })
 }
 function directory(){
  page(t('Students & archive','विद्यार्थी और अभिलेख'))
  const f=el(body,'form')
  field(f,'text','Name, ID, class / नाम, आईडी, कक्षा')
  field(f,'status','Status / स्थिति','',['','ACTIVE','GRADUATED','TRANSFERRED','WITHDRAWN','INACTIVE','SCHEDULED'])
  field(f,'session','Session / सत्र','',['',...sessions()])
  const results=el(body,'div')
  async function search(offset=0){
   const r=await call('search',{...data(f),offset});results.replaceChildren()
   el(results,'p',r.total+' records')
   for(const x of r.list)button(el(results,'article'),[x.name,x.student,x.cls,x.status].join(' · '),()=>profile(x.student))
   if(offset)button(results,'←',()=>search(offset-40))
   if(offset+40<r.total)button(results,'→',()=>search(offset+40))
  }
  button(f,'Search / खोजें',()=>search());return search()
 }
 function certificate(c){
  page(c.school);el(body,'p',c.address+' · '+c.dise);el(body,'h2','TRANSFER CERTIFICATE · '+c.number)
  for(const k of ['status','name','guardian','dob','admission','joined','cls','session','result','leaving','reason','issued','by','supersedes'])if(c[k])el(body,'article',k.toUpperCase()+'    '+c[k])
  el(body,'p','Prepared by                       Principal / Authorized Signatory');print()
  if(c.status==='ISSUED')button(body,'Cancel certificate',async()=>{
   const reason=prompt('Reason for cancellation');if(reason&&await write('cancelTC',{student:c.student,number:c.number,reason},'Permanently retire this number?'))await profile(c.student)
  })
 }
 async function profile(student){
  const r=await call('profile',{student});page(r.name+' · '+student+' · '+r.status)
  for(const x of r.periods)el(body,'article',[x.session,x.cls,x.section,x.roll,x.start,x.end?'until '+x.end+' (exclusive)':'',x.outcome||x.type].filter(Boolean).join(' · '))
  print()
  for(const x of r.events){
   const row=el(body,'article',[x.type,x.effective,x.reason,x.actor,x.status].filter(Boolean).join(' · ')+' ')
   if(['TRANSFERRED','WITHDRAWN','GRADUATED'].includes(x.type)&&x.status==='COMPLETED'){
    const last=r.certs.filter(c=>c.movement===x.operation).pop()
    if(!last||last.status==='CANCELLED')button(row,last?'Reissue TC':'Issue TC',async()=>{
     if(await write('issueTC',{student,movement:x.operation,supersedes:last?.number||''},'Verified the admission and leaving details? Allocate an official number?'))await profile(student)
    })
   }
   if(x.status==='SCHEDULED')button(row,'Reverse / वापस लें',async()=>{
    const reason=prompt('Correction reason');if(reason&&await write('reverse',{student,operation:x.operation,version:r.version,reason},'Restore the previous enrollment and preserve this audit entry?'))await profile(student)
   })
  }
  for(const c of r.certs)button(body,c.number+' · '+c.status,()=>certificate(c))
  const f=el(body,'form')
  field(f,'type','Action / कार्रवाई','TRANSFERRED',['TRANSFERRED','WITHDRAWN','INACTIVE','REACTIVATE','READMISSION','SECTION_CHANGE','PROMOTED','REPEATED','GRADUATED'])
  field(f,'date','Last enrolled day for exits, start day for entries / तिथि',meta.today)
  field(f,'session','Target session / सत्र',r.session,sessions())
  field(f,'cls','Class / कक्षा',r.cls,meta.classes)
  field(f,'section','Section / अनुभाग',r.section)
  field(f,'roll','Roll / अनुक्रमांक')
  field(f,'reason','Reason / कारण')
  field(f,'destination','Destination school / अगला विद्यालय')
  field(f,'override','Override reason / विशेष कारण')
  button(f,'Preview / समीक्षा',async()=>{
   const p={...data(f),student,version:r.version,enrollment:r.enrollment},plan=await call('preview',p)
   if(await write('move',p,[r.name,p.type,plan.effective,plan.periods.at(-1).cls,p.reason,'This changes future rosters. Existing history stays available.'].join('\n')))await profile(student)
  })
 }
 function promote(){
  page(t('Annual promotion review','वार्षिक पदोन्नति समीक्षा'))
  const f=el(body,'form'),list=el(body,'div')
  field(f,'session','From / वर्तमान','',['',...sessions()]);field(f,'target','To / अगला','',['',...sessions()]);field(f,'cls','Class / कक्षा','',['',...meta.classes])
  button(f,'Preview / समीक्षा',async()=>{
   const p=data(f),target=meta.sessions.find(x=>x.name===p.target),source=meta.sessions.find(x=>x.name===p.session)
   if(!target||!source||target.start<=source.end)throw Error('Select consecutive sessions')
   const rows=await call('recommend',p);list.replaceChildren()
   const choices=rows.map(x=>{
    const line=el(list,'article',x.name+' · '+x.student+' · '+x.cls+' · '+x.grade)
    const sel=field(line,'decision','Decision / निर्णय',x.decision,x.grade==='PENDING'?['HOLD']:['HOLD',x.next?'PROMOTED':'GRADUATED','REPEATED'])
    return {x,sel}
   })
   button(list,'Approve / स्वीकृत करें',async()=>{
    const items=choices.filter(c=>c.sel.value!=='HOLD').map(({x,sel})=>({student:x.student,enrollment:x.enrollment,version:x.version,type:sel.value,session:p.target,cls:sel.value==='REPEATED'?x.cls:x.next,section:x.section,date:sel.value==='GRADUATED'?source.end:target.promotion,reason:'Annual review '+source.name}))
    if(!items.length||items.length>40)throw Error('Select 1–40 students. Use a class filter or Hold.')
    if(await write('batch',{items},items.length+' decisions. Back up and approve? Use Verify / resume on Home to process.'))home()
   })
  })
 }
 function reports(){
  page(t('Movement register','विद्यार्थी गतिविधि रजिस्टर'))
  const f=el(body,'form'),out=el(body,'div')
  field(f,'from','From / से');field(f,'to','To / तक');field(f,'type','Action / कार्रवाई')
  button(f,'View / देखें',async()=>{
   const rows=await call('report',data(f));out.replaceChildren()
   const filter=data(f)
   if(filter.from&&filter.to){
    const stats=await call('statistics',filter),cards=el(out,'section')
    for(const [k,v] of Object.entries(stats))el(cards,'strong',k+' · '+v)
   }
   for(const r of rows)el(out,'article',[r.student,r.type,r.effective,r.reason,r.actor].join(' · '))
   button(out,'CSV',()=>{
    const keys=['student','type','effective','status','reason','actor','at','operation']
    const csv=[keys,...rows.map(r=>keys.map(k=>r[k]))].map(a=>a.map(v=>'"'+String(v||'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
    const link=el(out,'a');link.download='movement.csv';link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
   })
  });print()
 }
 dialog.addEventListener('submit',e=>e.preventDefault())
 for(const [title,fn] of [['Home / मुख्य',home],['Sessions / सत्र',config],['Archive / अभिलेख',directory],['Promotion / पदोन्नति',promote],['Reports / रिपोर्ट',reports],['Close / बंद',()=>dialog.close()]])button(nav,title,fn)
 dialog.onclose=()=>dialog.remove();home();dialog.showModal()
}
