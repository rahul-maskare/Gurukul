const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n}
const when=t=>t?new Date(t).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):'—'
const stamp=s=>s?Date.parse(s+'+05:30'):0
export async function openCenter(request,initial=''){
 if(!document.getElementById('communicationCSS')){
 const css=el('link');css.id='communicationCSS';css.href=new URL('../css/communication.css',import.meta.url);css.rel='stylesheet';document.head.append(css)
 }
 const dlg=el('dialog','','wa ins-dialog'),bar=el('header'),menu=el('select'),main=el('section'),status=el('div')
 let busy=false,part='',catalog=[],dirty=false
 menu.setAttribute('aria-label','Communication tools');status.role='status'
 const can=(k,a='view')=>catalog.find(x=>x.key===k)?.actions.includes(a)
 let preload=null,watch=null,refreshing=false
 const api=(mode,data={})=>{
  if(preload&&preload.mode===mode&&preload.part===part){const value=preload.value;preload=null;return Promise.resolve(value)}
  return request({part,mode,...data})
 }
 // Repaint only the open conversation or queue. Leave the reply form intact.
 const changed=new WeakMap()
 const live=setInterval(async()=>{
  if(!dlg.isConnected||!dlg.open){clearInterval(live);return}
  if(!watch||!watch.host.isConnected||busy||refreshing||document.hidden||globalThis.navigator?.onLine===false)return
  refreshing=true
  try{await watch.reload()}catch{if(!busy)status.textContent='Live refresh unavailable. Use Refresh to retry.'}
  finally{refreshing=false}
 },8000)
 dlg.addEventListener('close',()=>clearInterval(live),{once:true})
 async function run(fn){
 if(busy)return
 const done=globalThis.gActivity?.();busy=true;status.textContent='';main.inert=menu.disabled=true
 try{const result=await fn();status.textContent=typeof result==='string'?result:''}
 catch(e){status.textContent=e.message||'Request interrupted. Check history before retrying.'}
 finally{done?.();busy=false;main.inert=menu.disabled=false}
 }
 const btn=(label,fn)=>{const b=el('button',label);b.type='button';b.onclick=()=>run(fn);return b}
 const field=(host,label,type='text',value='',options=[])=>{
 const l=el('label',label),n=el(type==='area'?'textarea':type==='select'?'select':'input')
 if(type==='select')for(const [k,v] of options)n.add(new Option(v,k))
 else if(type!=='area')n.type=type
 if(type==='checkbox')n.checked=!!value;else n.value=value
 l.append(n);host.append(l);return n
 }
 const box=(host,title)=>{const b=el('article');if(title)b.append(el('h3',title));host.append(b);return b}
 const discard=()=>!dirty||confirm('Discard unfinished changes?')
 function close(){if(discard())dlg.close()}
 dlg.oncancel=e=>{e.preventDefault();close()}
 dlg.onclose=()=>{dlg.remove();removeEventListener('institutionaccess',revoke)}
 const revoke=e=>{if(!e.detail?.permissions?.modules?.communication||catalog.some(x=>!e.detail.permissions.modules['wa_'+x.key]))dlg.close()}
 addEventListener('institutionaccess',revoke)
 bar.append(el('strong','Communication Center'),menu,btn('Refresh',()=>discard()&&view()),btn('Close',close))
 dlg.append(bar,status,main);document.body.append(dlg);dlg.showModal()
 const go=key=>{if(!discard()){menu.value=part;return}menu.value=key;return view()}
 menu.onchange=()=>run(()=>go(menu.value))
 async function list(host,mode,params,render,offset=0){
 const scope=part,sequence=Symbol();host._waView=sequence
 const data=await api(mode,{...params,offset})
 if(!host.isConnected||part!==scope||host._waView!==sequence)return
 if((mode==='messages'&&['queue','history','chats'].includes(part))||mode==='chats'){
   if(!offset&&(mode==='messages'||!watch?.host.isConnected||watch.host===host))watch={host,reload:()=>list(host,mode,params,render)}
   if(offset&&watch?.host===host)watch=null
   const state=JSON.stringify([params,offset,data])
   if(changed.get(host)===state)return
   changed.set(host,state)
 }
 host.replaceChildren(el('small',data.total?String(offset+1)+'–'+(offset+data.items.length)+' of '+data.total:'No matching records'))
 for(const item of data.items)render(item)
 const page=n=>list(host,mode,params,render,n)
 if(offset)host.append(btn('Previous',()=>page(offset-40)))
 if(offset+40<data.total)host.append(btn('Next',()=>page(offset+40)))
 }
 async function search(host,mode,render){
 const q=field(host,'Search name, ID, number or class','search'),rows=el('div')
 const load=()=>list(rows,mode,{search:q.value},x=>render(rows,x))
 host.append(btn('Find',load),rows)
 q.onkeydown=e=>{if(e.key==='Enter')run(load)}
 await load()
 }
 async function view(){
 watch=null;dirty=false;part=menu.value;main.replaceChildren()
 if(['dashboard','analytics','gateway'].includes(part)){
 const filters=el('details')
 filters.append(el('summary','Filter by date or event'));main.append(filters)
 filters.open=part==='analytics'
 const controls=box(filters,'Period · India time'),today=new Date(Date.now()+19800000).toISOString().slice(0,10)
 const start=field(controls,'From','date',today),end=field(controls,'Through','date',today),filter=field(controls,'Exact status, event, template ID, campaign or sender ID')
 const out=el('div')
 async function stats(){
 const {g,diagnostic=[],counts,online,average,paused,window:hours,hour}=await api('stats',{from:stamp(start.value+'T00:00'),to:stamp(end.value+'T23:59')+59999,filter:filter.value.trim()})
 out.replaceChildren()
 const label={SESSION_STALLED:'Reconnecting WhatsApp',SYNC_RETRY:'Retrying sync',REVIEW:'Review held events',RECOVERED:'Recovered',QR_REQUIRED:'Pairing required',AUTH_FAILURE:'Authentication failed',STARTING:'Starting',READY:'Ready'}
 const info=box(out,(online?(label[g.condition]||g.state):'Offline or stale')+' · '+(paused?'Paused':'Automatic delivery'))
 if(hours)info.append(el('p','Sending hours '+hours[0]+':00 – '+hours[1]+':00 IST. '+(hour<hours[0]||hour>=hours[1]?'Outside sending hours. ':'')+(!online?'Check Ubuntu service, clock and deployment.':paused?'Resume sending in Gateway Management.':g.state!=='READY'?'Check pairing on the school server.':counts.CONSENT_REQUIRED?'Some deliveries are paused. Check delivery history.':'Scheduled messages run automatically.')))
 info.append(el('p','Last heartbeat '+when(g.heartbeat)+' · local events '+(g.pending??'—')+' · uptime '+(g.uptime??'—')+' s · version '+(g.build||g.version||'—')),el('p','Mean time to send including holds '+(average??'—')+' s '+(g.error||'')))
 if(diagnostic.length){const logs=el('details');logs.append(el('summary','Latest channel checks'));for(const row of diagnostic)logs.append(el('p',row.name.replaceAll('_',' ')+' · '+row.state+' · '+when(row.time)));info.append(logs)}
 if(part==='gateway'&&can('gateway','settings'))for(const command of ['pause','resume','restart'])info.append(btn(command==='pause'?'Emergency pause':command,async()=>{if(confirm(command+' delivery service?')){await api('control',{command});await stats()}}))
 const chart=box(out,'Message counts')
 if(!Object.keys(counts).length)chart.append(el('p','No activity in this period.'))
 for(const [name,num] of Object.entries(counts)){const p=el('progress');p.max=Math.max(...Object.values(counts));p.value=num;p.setAttribute('aria-label',name);chart.append(el('div',name+' · '+num),p)}
 }
 controls.append(btn('Apply',stats));main.append(out);await stats()
 if(['dashboard','gateway'].includes(part)){
  let last=Date.now()
  watch={host:out,reload:async()=>{if(Date.now()-last<20000||out.contains(document.activeElement)||out.querySelector('details[open]'))return;last=Date.now();await stats()}}
 }
 return
 }
 if(part==='settings'){
 const data=await api('settings'),fields={}
 for(const [k,label] of Object.entries({start:'Start hour',end:'End hour (exclusive)',poll:'Poll interval in seconds',attempts:'Maximum pre-send attempts'}))fields[k]=field(main,label,'number',data[k])
 const rapid=field(main,'Fast delivery checks · about 2 seconds plus server time (off uses poll interval)','checkbox',data.rapid!==false)
 const birthdays=field(main,'Allow birthday greetings after 00:05 IST even during quiet hours','checkbox',data.midnightBirthdays)
 const approval=field(main,'New application review','select',data.approval,[['existing','Existing assigned teacher / admin fallback'],['admin','Admin final'],['recommend','Teacher recommendation → admin final']])
 const lang=field(main,'Default language','select',data.language,[['en','English'],['hi','हिंदी']])
 if(can(part,'settings'))main.append(btn('Save settings',async()=>{await api('settings',{save:true,rapid:rapid.checked,midnightBirthdays:birthdays.checked,approval:approval.value,language:lang.value,...Object.fromEntries(Object.entries(fields).map(([k,n])=>[k,+n.value]))});return 'Saved'}))
 return
 }
 if(part==='permissions'){main.append(el('p','Use Individual User ID permissions to select Communication Center and its released tools. Teachers need assigned class scope and chat assignment. Changes require Developer or Super Admin.'),btn('Open permissions',()=>{dlg.close();dispatchEvent(new CustomEvent('portalnavigate',{detail:'permissions'}))}));return}
 if(part==='audit')return list(main,'audit',{},x=>box(main,x.action).append(el('p',[x.actor,when(x.at),x.ref].join(' · '))))
 if(['templates','rules'].includes(part)){
 if(!can('templates')){main.append(el('p','Template access required'));return}
 const {defaults,versions,vars}=await api('templates')
 if(can('templates','finalize')&&can('templates','update')&&can('rules','settings')){
  const auto=box(main,'Automatic school alerts')
  auto.append(el('p','Use published wording with no added delay for admissions, attached letters, cards and attendance. Applies to future events for opted-in recipients. Birthday and campaign settings stay unchanged.'))
  auto.append(btn('Enable admission and attendance alerts',async()=>{
   const result=await api('enable27');await view()
   return result.count+' templates updated.'+(result.paused?' Gateway is paused.':'')
  }))
 }
 if(part==='templates'&&can('templates','update')&&can('templates','finalize')){
 const panel=el('details');panel.append(el('summary','Reusable manual replies'))
 const old=versions.filter(t=>t.name)
 const list=field(panel,'Copy a previous reply','select','',[['','New'],...old.map(t=>[t.id,t.name+' · '+t.lang+' v'+t.version])])
 const name=field(panel,'Reply name'),body=field(panel,'Text','area'),l=field(panel,'Language','select','en',[['en','English'],['hi','हिंदी']])
 list.onchange=()=>{const t=old.find(x=>x.id===list.value);name.value=t?.name||'';body.value=t?.body||'';l.value=t?.lang||'en'}
 for(const archive of [false,true])panel.append(btn(archive?'Archive':'Publish reply',async()=>{
 if(!confirm('Update this reply?'))return
 await api('snippet',{name:name.value,body:body.value,lang:l.value,archive});await view();return 'Saved'
 }))
 main.append(panel)
 }
 const options=Object.keys(defaults).map(k=>[k,k.replaceAll('_',' ')])
 const event=field(main,'Automatic event','select',options[0][0],options),lang=field(main,'Language','select','en',[['en','English'],['hi','हिंदी']])
 const edit=el('div');main.append(edit)
 function load(){
 const list=versions.filter(x=>x.event===event.value&&x.lang===lang.value),current=list.find(x=>x.published)
 edit.replaceChildren()
 const history=field(edit,'Restore a version for editing','select',current?.id||'',[['','New'],...list.map(x=>[x.id,x.id+(x.published?' · published':' · draft')])])
 const body=field(edit,'Message','area'),enabled=field(edit,'Enable automation','checkbox')
 const timing=field(edit,'Send','select','now',[['now','Immediately'],['minute','After 1 minute'],['fixed','Fixed date and time (IST)'],['custom','Other delay']])
 const delay=field(edit,'Delay in minutes','number'),fixed=field(edit,'Send on (IST)','datetime-local')
 delay.min='0';delay.max='10080';delay.step='0.5'
 const note=el('small','After the selected time, new events send immediately. Sending hours still apply.')
 edit.append(note)
 function timingUI(){
  const birthday=event.value==='BIRTHDAY'
  timing.parentNode.hidden=birthday
  delay.parentNode.hidden=birthday||timing.value!=='custom'
  fixed.parentNode.hidden=note.hidden=birthday||timing.value!=='fixed'
 }
 timing.onchange=timingUI
 const preview=el('p','','bubble')
 function show(){preview.textContent=body.value;dirty=true}
 function restore(){const t=list.find(x=>x.id===history.value);body.value=t?.body||'';delay.value=event.value==='BIRTHDAY'?0:t?.delay||0;timing.value=event.value==='BIRTHDAY'?'now':t?.fixedAt>Date.now()?'fixed':t?.delay===1?'minute':t?.delay?'custom':'now';fixed.value=t?.fixedAt?new Date(t.fixedAt+19800000).toISOString().slice(0,16):'';timingUI();enabled.checked=t?.actor==='INSTALL'&&event.value==='BIRTHDAY'?true:!!t?.enabled;show();dirty=false}
 if(event.value==='BIRTHDAY'){delay.parentNode.hidden=true;edit.append(el('p','12:05 AM IST · Five minutes after midnight. No added delay.'))}
 history.onchange=restore;body.oninput=show;restore()
 enabled.disabled=!can('rules','settings')
 for(const k of vars[event.value])edit.append(btn(k,()=>{body.setRangeText('{{'+k+'}}',body.selectionStart,body.selectionEnd,'end');show()}))
 edit.append(preview,el('p',({ADMISSION_SUBMITTED:'Application PDF',ADMISSION_APPROVED:'Confirmation letter PDF',ADMIT_CARD_READY:'Admission card PDF',STUDENT_ID_READY:'Student ID card PDF'})[event.value]||'Text only'))
 if(lang.value==='en')edit.append(btn('Use default',()=>{body.value=defaults[event.value];show()}))
 for(const published of [false,true])if(can('templates','update')&&(!published||can('templates','finalize')))edit.append(btn(published?'Publish version':'Save draft',async()=>{
 const fixedAt=timing.value==='fixed'?stamp(fixed.value):0
 if(timing.value==='fixed'&&!(fixedAt>Date.now()))throw Error('Choose a future date and time in India.')
 if(timing.value==='custom'&&(!delay.value||!delay.reportValidity()))throw Error('Enter a delay between 0 and 10080 minutes.')
 if(published&&!confirm('Apply to future events?'))return
 await api('template',{event:event.value,lang:lang.value,body:body.value,delay:timing.value==='minute'?1:timing.value==='custom'?+delay.value:0,fixedAt,enabled:enabled.checked,published});await view();return 'Version saved'
 }))
 }
 event.onchange=lang.onchange=load;load();return
 }
 if(part==='contacts'){
 main.append(el('p','School profiles supply numbers automatically.'))

 return search(main,'contacts',(rows,x)=>{
 const b=box(rows,x.name+' · '+x.phone)
 const status=x.stopped?'Stopped by recipient':x.fileStatus|| (x.eligible?'Connected':x.fileStatus===''?'Automatic documents':'On hold')
 b.append(el('p',[x.ref||x.id,x.cls,status].filter(Boolean).join(' · ')))
 if(can(part,'settings')&&!x.stopped&&!x.virtual&&(x.eligible||x.fileStatus===''))b.append(btn('Pause delivery',async()=>{
 if(!confirm('Pause delivery for this contact?'))return
 await api('verify',{id:x.id,phone:x.phone,proof:'Paused in Communication Center',yes:false});await view();return 'Delivery paused'
 }))
 })
 }
 if(['send','bulk','announcements','schedule','docs'].includes(part)&&can(part,'create')&&(part!=='schedule'||can('send','create'))){
 const b=box(main,'Send to WhatsApp'),bulk=['bulk','announcements'].includes(part)||part==='docs'&&can('bulk','create'),selected=new Set()
 const recipients=el('div');b.append(recipients)
 await search(recipients,'contacts',(rows,x)=>{
 const c=field(rows,x.name+' · '+x.cls+' · '+x.phone+(x.eligible?'':' · '+(x.fileStatus||'Unavailable')),'checkbox',selected.has(x.id))
 c.disabled=!x.eligible;c.onchange=()=>{if(!bulk&&c.checked){selected.clear();for(const other of rows.querySelectorAll('input'))if(other!==c)other.checked=false}if(c.checked)selected.add(x.id);else selected.delete(x.id)}
 })
 const kind=part==='docs'?field(b,'Individual PDF per selected recipient','select','ATTENDANCE',[['ATTENDANCE','Monthly attendance'],['ID_CARD','School ID card'],['PAYSLIP','Finalized payslip'],...(can('send','create')?[['UPLOAD','Upload an existing individual PDF']]:[])]):null
 const month=kind?field(b,'Report month','month',new Date().toISOString().slice(0,7)):null
 const timing=el('details')
 timing.append(el('summary','Timing · send now by default'));b.append(timing)
 if(part==='schedule')timing.open=true
 const text=field(b,'Message','area'),at=can('schedule','create')?field(timing,'Schedule · India time','datetime-local'):null,expires=field(timing,'Expiry · India time','datetime-local')
 const ref=part==='docs'?field(b,'Original document number & version'):null
 const file=ref?field(b,'Single recipient PDF · up to 1.4 MB','file'):null
 let notice
 if(part==='announcements'){
 const notices=await api('notices')
 notice=field(b,'Use an existing portal announcement','select','',[['','WhatsApp only'],...notices.map(n=>[n.id,n.title+' · '+n.start+' – '+n.end])])
 notice.onchange=()=>{const n=notices.find(x=>x.id===notice.value);text.value=n?[n.title,n.message].filter(Boolean).join('\n'):'';text.readOnly=!!n}
 }
 if(file){
 file.accept='application/pdf'
 kind.onchange=()=>{const upload=kind.value==='UPLOAD'
 file.parentNode.hidden=ref.parentNode.hidden=!upload;month.parentNode.hidden=upload||kind.value==='ID_CARD'
 for(const n of [at,expires])if(n)n.parentNode.hidden=!upload}
 kind.onchange()
 }
 const review=el('div')
 if(part==='send')b.append(btn('Choose a saved reply',async()=>{
 const items=await api('replies')
 if(!items.length)return 'No published replies'
 const choice=field(b,'Choose a reply','select','',[['','Choose…'],...items.map(x=>[x.id,x.name+' · '+x.lang])])
 choice.onchange=()=>{text.value=items.find(x=>x.id===choice.value)?.body||'';text.dispatchEvent(new Event('input',{bubbles:true}))}
 }),btn('Save my draft',async()=>{await api('drafts',{save:true,text:text.value});dirty=false;return 'Draft saved'}),btn('Load my draft',async()=>{if(discard()){text.value=await api('drafts');text.dispatchEvent(new Event('input',{bubbles:true}))}}))
 let token=crypto.randomUUID()
 b.oninput=()=>{dirty=true;token=crypto.randomUUID();review.replaceChildren()}
 b.append(btn('Preview',async()=>{
 const data={notice:notice?.value||'',text:text.value,at:stamp(at?.value),expires:stamp(expires.value),ids:[...selected],request:token}
 if(kind&&kind.value!=='UPLOAD'){
 const args={ids:data.ids,request:token,kind:kind.value,month:month.value,text:data.text}
 const list=await api('reports',args)
 review.replaceChildren(el('p',args.text,'bubble'),el('p',list.map(x=>x.slice(0,4).join(' · ')).join(' / ')),btn('Send individual PDFs',async()=>{
 if(!confirm('Send one private document for each listed person?'))return
 await api('reports',{...args,list,commit:true});dirty=false;await view();return 'Documents requested'
 }))
 return
 }
 if(file){
 const f=file.files[0];if(!f||f.size>1400000||!ref.value.trim())throw Error('Select an individual PDF and enter its reference')
 data.pdf=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(f)})
 data.ref=ref.value;data.confirm=true
 }
 const result=await api('compose',data)
 review.replaceChildren(el('p',data.text,'bubble'),el('p',result.list.length+' eligible · '+result.duplicate+' duplicates · '+result.excluded+' excluded'),el('p',result.list.map(x=>x.join(' ')).join(', ')))
 if(data.pdf){
 review.append(el('p','Attachment · '+file.files[0].name+' · '+data.ref))
 const a=el('a','Check original PDF');a.href=URL.createObjectURL(file.files[0]);a.target='_blank';a.rel='noopener noreferrer'
 dlg.addEventListener('close',()=>URL.revokeObjectURL(a.href),{once:true});review.append(a)
 }
 if(result.list.length)review.append(btn('Send message',async()=>{
 if(!confirm(data.pdf?'Have you checked every page belongs to this recipient?':'Send the reviewed messages?'))return
 const r=await api('compose',{...data,commit:true,list:result.list});dirty=false;await view();return 'Delivery requested · '+r.count
 }))
 }),review)
 if(part==='send')return
 }
 function messages(host,phone){
 return list(host,'messages',{phone},j=>{
 const label={SUBMITTED:'Awaiting WhatsApp server confirmation',SENT:'Accepted · no device receipt yet',DELIVERED:'Delivered to device',READ:'Read',UNKNOWN:'Uncertain · check linked phone'}[j.status]||j.status
 const row=box(host,j.event+' · '+label)
 if(part==='history'&&['SENT','SUBMITTED'].includes(j.status)&&can('failed','update'))row.append(btn('Recheck receipt',async()=>{await api('action',{id:j.id,command:'recheck'});return 'Receipt check requested. No duplicate message will be sent.'}))
 row.classList.add(j.direction==='IN'?'incoming':'bubble')
 row.append(el('p',j.text),el('small',[j.actor||j.phone,when(j.created),j.template,j.error,j.campaign].filter(Boolean).join(' · ')))
 if(j.doc)row.append(el('small',j.direction==='IN'?'Attachment received · Open in WhatsApp':'Document · Delivery log only'))
 if(j.campaign&&part==='announcements'&&can('queue','delete')&&can('announcements','update'))row.append(btn('Stop remaining campaign',async()=>{
 if(confirm('Cancel all unsent jobs for this campaign?')){await api('campaignCancel',{id:j.campaign});await view()}
 }))
 const commands=part==='queue'&&j.status!=='SUBMITTED'&&can('queue','delete')?['cancel']:part==='failed'&&can('failed','update')?(['SUBMITTED','UNKNOWN'].includes(j.status)?(can('failed','finalize')?['confirmed','unsent']:[]):['retry']):[]
 const proof=commands.includes('unsent')?field(row,'Verify in WhatsApp first · evidence reference'):null
 for(const command of commands)row.append(btn(command,async()=>{if(confirm('Confirm '+command+'?')){await api('action',{id:j.id,command,proof:proof?.value});await view()}}))
 })
 }
 if(part==='chats'){
 const split=el('div','','split'),left=el('div'),right=el('div');split.append(left,right);main.append(split)
 await search(left,'chats',(rows,x)=>rows.append(btn(x.phone+' · '+x.unread+' unread '+x.refs.join(', ')+(x.archived?' · archived':''),async()=>{
 right.replaceChildren();const b=box(right,x.phone),log=el('div');right.append(log)
 const change=async args=>{await api('conversation',{phone:x.phone,...args});await view()}
 if(can('chats','update')){
 const assigned=field(b,'Staff ID','text',x.assigned||''),note=field(b,'Private note')
 b.append(btn('Assign',()=>change({assigned:assigned.value})),btn(x.archived?'Reopen':'Archive',()=>change({assigned:x.assigned,archived:!x.archived})),btn('Save private note',()=>{if(note.value)return change({note:note.value})}),btn('Mark read',()=>change({read:true})))
 }
 if(can('send','create')&&can('chats','update')){
 const reply=field(b,'Reply to '+x.phone,'area')
 let token=crypto.randomUUID()
 reply.oninput=()=>{token=crypto.randomUUID();dirty=true}
 b.append(btn('Send reply',async()=>{
 if(!confirm('Send this reply to '+x.phone+'?'))return
 await api('reply',{phone:x.phone,text:reply.value,request:token});dirty=false;reply.value='';await messages(log,x.phone);return 'Delivery requested'
 }))
 }
 await messages(log,x.phone);right.scrollIntoView({block:'start'})
 })))
 return
 }
 const out=el('div');main.append(out);await messages(out)
 }
 await run(async()=>{
 const today=new Date(Date.now()+19800000).toISOString().slice(0,10)
 const response=await request({mode:'menu',start26:initial||'auto',from:stamp(today+'T00:00'),to:stamp(today+'T23:59')+59999})
 catalog=response.catalog||response;preload=response.preload
 if(!catalog.length)return 'No released communication tools for this account'
 const primary=['dashboard','chats','send','docs','announcements','history','templates']
 const extra=el('optgroup');extra.label='Administration and delivery tools'
 const add=x=>new Option(x.key==='contacts'?'Directory and delivery preferences':x.key==='schedule'?'Scheduled deliveries':x.name,x.key)
 for(const k of primary){const x=catalog.find(x=>x.key===k);if(x)menu.add(add(x))}
 for(const x of catalog)if(!primary.includes(x.key))extra.append(add(x))
 if(extra.children.length)menu.append(extra)
 if(can(initial))menu.value=initial
 await view()
 })
}
