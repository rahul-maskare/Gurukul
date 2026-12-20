// Shared by the website and Android WebView. No student data in persistent storage.
export function studio319({N,field,fields,btn,section,table,call,can,allowed,status,host,modal,printDoc,schoolDate,money,access,refresh,uid,platformCall}){
 const options=values=>values.map(t=>[t,t]);
 const now=()=>schoolDate().slice(0,7),labels=access.labels||{};
 function error(e){status('studio',e.message||'Please refresh and retry.',true);}
 function attach(root,fn){
  let seq=0;
  return async(...args)=>{const id=++seq;root.replaceChildren(N('p','Loading…'));const target=N('div');try{await fn(target,...args);if(id===seq)root.replaceChildren(target);}catch(e){if(id===seq)root.replaceChildren(N('p',e.message));}};
 }
 async function controls(root,list){
  const d=await call('policyInfo'),p=d.policy,c=section('School release boundary');
  c.append(N('p',d.school+' · '+d.version+' · Policy '+p.version+' · '+d.effective.length+' effective releases'),N('p',d.support?'Time-limited school support active':'Student records closed to Developer'),N('p',d.metrics.samples?'Recent server search · median '+d.metrics.median+' ms · p95 '+d.metrics.p95+' ms':'No recent search samples'));
  const core=field('Limit school to attendance, students and essential administration','checkbox',p.core),pause=field('Pause school access','checkbox',p.pause),plan=field('Plan','select',p.plan,options(['Lifetime','Trial','Monthly','Annual','Custom'])),expiry=field('Last writable day','date',p.expires),supervisor=field('Super administrator','select',p.supervisor,[['','None'],...d.accounts.filter(x=>x.role==='ADMIN').map(x=>[x.id,x.name+' · '+x.id])]),limit=field('AI guidance calls per day','number',p.limit);
  fields(c,[core,pause,plan,expiry,supervisor,limit]);plan.e.onchange=()=>expiry.l.hidden=plan.v()==='Lifetime';plan.e.onchange();
  const preview=N('div');
  async function planChange(body){
   const result=await call('policyPlan',body);
   preview.replaceChildren(N('p',result.scope+' · '+result.active+' general releases · '+(result.paused?'Paused':'Running')+' · Expires '+(result.expires||'never')),table(['Module','School access'],result.changes),btn('Confirm policy change',async()=>{
    if(!confirm('Apply the previewed school access settings?'))return;
    await call('policyApply',{...body,confirm:true,rev:result.rev});await refresh();
   }));
  }
  c.oninput=()=>preview.replaceChildren();
  c.append(btn('Preview policy',()=>planChange({core:core.v(),pause:pause.v(),plan:plan.v(),supervisor:supervisor.v(),limit:limit.v(),expires:expiry.v(),module:'',state:'Draft',testers:[]})));
  if(d.history.length){const previous=field('Restore saved policy','select',d.history[0].id,d.history.map(x=>[x.id,'Version '+x.version+' · '+x.date]));c.append(previous.l,btn('Preview restore',()=>planChange({rollback:previous.v()}),'ghost'));}
  c.append(preview);const advanced=N('details');advanced.append(N('summary','Plan, access pause & AI limits'),c);root.append(advanced);
 }
 function terminal(root){
  const c=section('Gurukul Intelligence'),text=field('Search or ask · खोजें','search'),month=field('Report month','month',now()),lang=field('Language','select','en',[['en','English'],['hi','हिन्दी']]),out=N('div'),hint=N('p'),context=N('p');
  out.setAttribute('aria-live','polite');text.e.autocomplete='off';fields(c,[text,month,lang]);c.append(context,hint);
  let listen,selected='',cls='',timer,ticket=0,recognition=null,speak=false,live=false;
  const log=N('div'),history=N('details');history.append(N('summary','Earlier questions'),log);c.append(history);
  function remember(question,answer){log.append(N('strong',question),N('p',answer));while(log.childElementCount>16)log.firstChild.remove();}
  function listenAgain(){if(live&&!document.hidden&&c.isConnected&&!controller.signal.aborted)setTimeout(()=>{if(live&&!recognition&&c.isConnected)listen();},350);}
  function say(answer,hi){if(!speak||!globalThis.SpeechSynthesisUtterance){listenAgain();return;}const msg=new SpeechSynthesisUtterance(answer);msg.lang=hi?'hi-IN':'en-IN';msg.onend=listenAgain;msg.onerror=()=>live=false;speechSynthesis.speak(msg);}

  function stop(){live=false;const old=recognition;recognition=null;old?.abort();globalThis.speechSynthesis?.cancel();}
  function reset(){stop();log.replaceChildren();clearTimeout(timer);ticket++;selected='';cls='';context.textContent='';text.e.value='';out.replaceChildren();hint.textContent='';}
  const controller=new AbortController();
  const dispose=()=>{reset();controller.abort();};
  addEventListener('sectionchange',e=>{if(e.detail!=='studio')dispose();},{signal:controller.signal});
  addEventListener('pagehide',dispose,{signal:controller.signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();},{signal:controller.signal});
  c.dataset.terminal='';c.addEventListener('dispose',dispose);
  async function ask(mode='',id='',offset=0,voice=false){
   clearTimeout(timer);const seq=++ticket,v=text.v().trim();
   const follow=/^(?:(?:what is|tell me|show|give me|his|her|their|उसका|उसकी) )*(?:samagra|samgra|samagr|roll|details|information|profile|जानकारी|समग्र)(?: id| number| आईडी)?[?.!]?$/i.test(v)||/^(?:generate |show )?(?:their |his |her )?(?:monthly )?(?:report|attendance report|रिपोर्ट)[?.!]?$/i.test(v)||/^(?:(?:show |their |his |her |my )*(?:attendance|photo|report|फोटो|उपस्थिति|हाजिरी)[?.!]?)$/i.test(v)||/their photo|उसकी फोटो/i.test(v);
   const low=/lowest|सबसे कम|sabse kam/i.test(v);
   const request={text:v,lang:lang.v(),month:month.v(),id:id||(follow?selected:''),cls:low?cls:'',offset,mode:mode||(/report|रिपोर्ट/i.test(v)?'attendance':''),voice};
   if(!v&&!id)return reset();
   hint.textContent='Checking authorized records…';out.replaceChildren();
   try{
    const d=await call('findRecords',request);if(seq!==ticket||!c.isConnected)return;
    cls=d.cls||'';selected=d.items.length===1&&!d.more&&(d.items[0].rank===100||d.items[0].percent!=null)?d.items[0].id:'';
    context.textContent=selected?'Selected · '+d.items[0].name+' · '+selected:cls;
    hint.textContent=d.source+' · '+(d.session||'')+' · '+new Date(d.at).toLocaleString()+' · '+d.month;
    if(d.pay)out.append(table(['Status','Salary'],[[d.pay[1],money(d.pay[0])]]));
    if(d.tasks)out.append(table(['Task','Due','Status'],d.tasks));
    if(!d.items.length&&!d.tasks&&!d.pay)out.append(N('p',d.hi?'कोई अधिकृत रिकॉर्ड नहीं मिला।':'No matching authorized records.'));
    if(d.excluded)out.append(N('p',d.excluded+' excluded for incomplete or conflicting attendance.'));
    if(d.items.length===1&&d.items[0].rank<100&&!id&&!d.summary)out.append(N('p','Possible match. Select the record to verify.'));
    if(d.items.length>1)out.append(N('p',d.hi?'एक रिकॉर्ड चुनें':'Select a record'));
    for(const r of d.items){
     const row=N('div','','ins-actions');
     const choose=m=>{text.e.value=r.id;return ask(m,r.id);};
     row.append(btn(r.name+' · '+r.id+' · '+(r.cls||r.role)+(r.roll?' · Roll '+r.roll:'')+(r.percent!=null?' · '+r.percent+'%':''),()=>choose('profile'),'ghost'));
     if(r.report&&allowed('attendance')&&allowed('reports'))row.append(btn(d.hi?'उपस्थिति':'Attendance',()=>choose('attendance'),'ghost'));
     if(allowed('portraits'))row.append(btn(d.hi?'फोटो':'Photo',()=>choose('photo'),'ghost'));
     out.append(row);
    }
    if(d.more)out.append(btn('Next results',()=>ask(mode,id,offset+30)));
    if(offset)out.append(btn('Previous results',()=>ask(mode,id,offset-30)));
    if(d.photo){const image=N('img');image.alt=d.items[0].name;image.width=140;image.src=d.photo;out.append(image);}
    if(request.mode==='photo'&&id&&d.items.length===1&&!d.photo)out.append(N('p','No available photograph.'));
    if(d.summary){
     if(selected){
      const detail={id:selected,month:d.month};
      out.append(btn('Open monthly report',()=>dispatchEvent(new CustomEvent('schoolreport',{detail}))));
     }
     const bar=N('progress');bar.max=100;bar.setAttribute('aria-label','Attendance percentage');
     if(d.summary.percent!==null){bar.value=d.summary.percent;out.append(bar,N('strong',d.summary.percent+'%'));}
     out.append(table(['Day','Status','In','Out'],d.summary.days.map(x=>[x.date,x.status||'Unmarked',x.in,x.out])));
    }
    if(d.profile)out.prepend(table(['Student','Details'],Object.entries(d.profile).filter(([,v])=>v!=='')));
    const answer=d.items.length===1?[d.items[0].name,d.items[0].cls,d.profile?.roll?(d.hi?'अनुक्रमांक ':'Roll ')+d.profile.roll:'',d.summary?.percent!=null?d.summary.percent+'%':'',d.photo?(d.hi?'फोटो उपलब्ध है':'Photo shown'):''].filter(Boolean).join(' · '):d.tasks?d.tasks.length+' tasks':d.pay?'Salary available on screen':d.hi?d.items.length+' रिकॉर्ड मिले':d.items.length+' matching records';
    out.prepend(N('p',answer));remember(v,answer);if(!voice||live||speak)say(answer,d.hi);
   }catch(e){if(seq===ticket){hint.textContent=e.message;live=false;}}
  }
  text.e.oninput=()=>{clearTimeout(timer);ticket++;out.replaceChildren();if(!text.v().trim())return reset();if(text.v().trim().length<2){hint.textContent='';return;}timer=setTimeout(()=>ask(),420);};
  text.e.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ask();}};
  c.append(btn('Search',()=>ask()),btn('New search',reset,'ghost'));
  for(const phrase of ['Class 8 students','कक्षा 8','Who has the lowest attendance?','My tasks','My salary']){
   if(phrase==='My tasks'&&!allowed('tasks')||phrase==='My salary'&&!allowed('salary')||phrase.includes('lowest')&&!allowed('reports')||phrase.includes('8')&&!allowed('students'))continue;
   c.append(btn(phrase,()=>{text.e.value=phrase;return ask();},'ghost'));
  }
  const Speech=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
  if(Speech&&allowed('speech')){
   c.append(N('p','Optional speech uses the device or browser recognition service. Avoid speaking private identifiers.'));
   function begin(){const r=recognition=new Speech();r.lang=lang.v()==='hi'?'hi-IN':'en-IN';r.interimResults=true;r.continuous=false;
    let heard=false;
    r.onresult=e=>{if(recognition!==r)return;const v=e.results[e.resultIndex];text.e.value=v[0].transcript;if(v.isFinal&&!heard){heard=true;ask('','',0,true);}};
    r.onerror=()=>{if(recognition===r){live=false;hint.textContent='Speech unavailable. Type instead.';}};
    r.onend=()=>{if(recognition===r){recognition=null;if(!heard)live=false;}};r.start();hint.textContent='Listening…';
   }
   listen=begin;
   c.append(btn('Speak',()=>{stop();begin();}),btn('Live voice',()=>{stop();live=true;speak=true;begin();}),btn('Stop microphone & sound',()=>{stop();speak=false;},'ghost'));
   if(globalThis.speechSynthesis){const toggle=field('Speak answers','checkbox');toggle.e.onchange=()=>{speak=toggle.v();if(!speak)stop();};c.append(toggle.l);}
  }
  c.append(out);root.append(c);text.e.focus();
  if(allowed('sheet_lookup')&&allowed('students')){
   const sheet=N('details','','ins-card'),file=field('CSV or XLSX · up to 25 rows','file'),panel=N('div');
   file.e.accept='.csv,.xlsx';sheet.append(N('summary','Check a student list'),N('p','Only the selected column of IDs is sent after you review it. Files stay on this device.'),file.l,panel);
   file.e.onchange=async()=>{
    const f=file.e.files[0];panel.replaceChildren();if(!f)return;
    try{
     if(f.size>512000||!/[.](csv|xlsx)$/i.test(f.name))throw Error('Choose a CSV or XLSX under 500 KB.');
     const lib=await import('./spreadsheet.js?v=3.10');
     const rows=/[.]csv$/i.test(f.name)?lib.parseDelimited(await f.text()):await lib.readWorkbook(f);
     if(file.e.files[0]!==f)return;
     if(!rows.length||rows.length>25)throw Error('Use a header and 1–25 rows.');
     const keys=Object.keys(rows[0]),col=field('Student ID column','select','',[['','Select column'],...options(keys)]),review=N('div');
     panel.append(col.l,review);
     col.e.onchange=()=>{
      review.replaceChildren();if(!col.v())return;
      const raw=rows.map(r=>String(r[col.v()]??'').trim()),ids=[...new Set(raw)];
      review.append(N('p',(raw.length-ids.length)+' duplicate rows ignored'),table(['IDs to check'],ids.map(x=>[x])));
      if(ids.some(x=>!/^[A-Za-z0-9_.-]{1,64}$/.test(x))){review.append(N('p','Fix missing or invalid IDs and reload the file.'));return;}
      const target=N('div');review.append(btn('Check authorized matches',async()=>{
       const result=await call('sheetLookup',{ids});target.replaceChildren(table(['ID','Name','Class'],result.items.map(x=>[x.id,x.name,x.cls])),N('p',result.unmatched+' unavailable or unmatched'));
      }),target);
     };
    }catch(e){panel.replaceChildren(N('p',e.message));}
   };
   root.append(sheet);controller.signal.addEventListener('abort',()=>{file.e.value='';panel.replaceChildren();});
  }
  if(allowed('assistant')||allowed('ocr')){
   const box=section('AI chat & image reading'),answer=N('p'),question=field('General question · सामान्य प्रश्न','textarea'),scan=field('Read image','file'),thread=[];
   box.append(N('p','Use School search above for private records. Only send non-confidential questions or images to the external AI. It cannot access or change school data.'));
   async function send(mode){
    stop();const prompt=question.v().trim(),imageMode=mode==='ocr';
    if(imageMode?!scan.e.files?.length:!prompt)return;
    if(!confirm(imageMode?'Send this image to the AI provider for transcription?':'Send this question and recent general chat to the AI provider?'))return;
    const seq=++ticket;answer.textContent='Working…';
    try{
     const body={mode,confirm:true,lang:lang.v()};
     if(imageMode){
      const f=scan.e.files[0];if(f.size>10000000)throw Error('Choose a smaller picture');
      const bmp=await createImageBitmap(f),canvas=N('canvas'),scale=Math.min(1,1250/Math.max(bmp.width,bmp.height));canvas.width=bmp.width*scale;canvas.height=bmp.height*scale;canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();body.image=canvas.toDataURL('image/jpeg',.72);
     }else body.question=[...thread.slice(-2),prompt].join('\n').slice(-1200);
     const result=await call('guide',body);if(seq!==ticket||!box.isConnected)return;
     answer.textContent=result.text;
     if(imageMode){scan.e.value='';text.e.value=result.text.slice(0,140);hint.textContent='Review the text before searching.';}
     else{thread.push(prompt,result.text);thread.splice(0,Math.max(0,thread.length-4));remember(prompt,result.text);question.e.value='';say(result.text,lang.v()==='hi');}
    }catch(e){answer.textContent=e.message;}
   }
   if(allowed('assistant')){
    box.append(question.l,btn('Ask AI',()=>send('chat')));
    if(allowed('speech')&&Speech)box.append(btn('Dictate AI question',()=>{
     stop();const r=recognition=new Speech();r.lang=lang.v()==='hi'?'hi-IN':'en-IN';
     r.onresult=e=>{if(recognition===r)question.e.value=e.results[0][0].transcript;};
     r.onerror=()=>answer.textContent='Speech unavailable. Type instead.';
     r.onend=()=>{if(recognition===r)recognition=null;};r.start();
    },'ghost'));
   }
   if(allowed('ocr')){scan.e.accept='image/jpeg,image/png,image/webp';box.append(scan.l,btn('Read text',()=>send('ocr')));}
   box.append(answer,btn('Clear conversation',()=>{reset();thread.length=0;question.e.value=scan.e.value=answer.textContent='';},'ghost'));root.append(box);
  }
  return dispose;
 }
 async function cases(root,m){
  const filter=field('Search register','search'),open=field('Open only','checkbox',true),list=N('div'),form=N('div');
  let offset=0;
  const load=attach(list,async target=>{
   const d=await call('caseList',{module:m,search:filter.v(),open:open.v(),offset});
   if(!form.children.length&&can(m,'create')){
    const c=section('New record'),type=field('Type','select',d.types[0],options(d.types)),ref=field('Reference','text',crypto.randomUUID()),title=field('Title'),description=field('Details or document wording','textarea'),owner=field('Responsible staff','select',uid,d.owners.map(x=>[x.id,x.name+' · '+x.id])),due=field('Due / booking date','date',d.today),student=field('Student ID (optional)'),room=field('Room'),start=field('From','time','09:00'),end=field('To','time','10:00');
    fields(c,[type,ref,title,description,owner,due,student,room,start,end]);student.l.hidden=!['lessons','services','certificates'].includes(m);
    type.e.onchange=()=>{for(const f of [room,start,end])f.l.hidden=type.v()!=='Room booking';};type.e.onchange();
    c.append(btn('Save record',async()=>{if(!confirm('Save and assign this record?'))return;await call('caseSave',{module:m,ref:ref.v(),type:type.v(),title:title.v(),description:description.v(),owner:owner.v(),student:student.v(),due:due.v(),room:room.v(),start:start.v(),end:end.v(),confirm:true});form.replaceChildren();offset=0;await load();}));
    form.append(c);
   }
   target.append(N('p',d.total+' matching records'));
   for(const r of d.items){
    const card=section(r.title);card.append(N('p',[r.ref,r.type,r.person,r.owner,r.due,r.overdue?'Overdue':'',r.status].filter(Boolean).join(' · ')),N('p',r.description));
    if(r.room)card.append(N('p',r.room+' · '+[r.start,r.end].map(x=>Math.floor(x/60)+':'+String(x%60).padStart(2,'0')).join(' – ')));
    if(r.history.length)card.append(table(['When','By','Status','Evidence'],r.history.map(x=>[x.at,x.by,x.status,x.note])));
    if(r.issued&&r.status==='Complete'&&can(m,'print'))card.append(btn('Print issued document',()=>printDoc(r.type,r.issued.school,[['Reference',r.ref],['Name',r.issued.name],['Date',r.issued.at],['Statement',r.issued.wording]])));
    if(r.next.length){
     const note=field('Evidence, receipt or reason'),check=field('Official outcome checked','checkbox');card.append(note.l);
     if(['Submitted','Uncertain'].includes(r.status))card.append(check.l);
     for(const status of r.next)card.append(btn(status,async()=>{if(!confirm('Record '+status+' for '+r.ref+'?'))return;await call('caseMove',{module:m,ref:r.ref,revision:r.revision,status,note:note.v(),checked:check.v(),confirm:true});await load();},'ghost'));
    }
    target.append(card);
   }
   if(offset)target.append(btn('Previous',()=>{offset-=30;return load();}));
   if(offset+30<d.total)target.append(btn('Next',()=>{offset+=30;return load();}));
  });
  root.append(form,filter.l,open.l,btn('Search register',()=>{offset=0;return load();}),list);open.e.onchange=()=>{offset=0;load();};await load();
 }
 async function finance(root){
  const month=field('Month','month',now()),person=field('Student','select','',[['','All students']]),list=N('div'),form=N('div');
  const load=attach(list,async target=>{
   const d=await call('ledger',{month:month.v(),student:person.v()});
   if(person.e.options.length===1)for(const u of d.students)person.e.add(new Option(u.name+' · '+u.id,u.id));
   target.append(N('h3',d.session+(d.balance==null?'':' · Outstanding '+money(d.balance))),table(['Monthly entries','Total'],Object.entries(d.totals).map(([k,v])=>[k,money(v)])));
   if(!form.children.length&&can('finance','finalize')){
    const c=section('Record a transaction'),type=field('Entry','select',d.types[0],options(d.types)),ref=field('Unique voucher reference'),amount=field('Amount ₹','number'),date=field('Date','date',schoolDate()),memo=field('Description');
    fields(c,[type,ref,date,amount,memo]);c.append(btn('Post to ledger',async()=>{
     const student=d.types.indexOf(type.v())<3?person.v():'';
     if(!student&&d.types.indexOf(type.v())<3)throw Error('Choose one student above.');
     if(!confirm('Record '+type.v()+' '+money(amount.v())+' '+student+'? This is a permanent entry. No money will be transferred.'))return;
     await call('ledgerPost',{type:type.v(),ref:ref.v(),student,amount:amount.e.value,date:date.v(),memo:memo.v(),confirm:true});
     month.e.value=date.v().slice(0,7);person.e.value=student;form.replaceChildren();await load();
    }));form.append(c);
   }
   target.append(N('h3','Latest entries · up to 100'),table(['Date','Reference','Student','Entry','Description','Amount','Receipt'],d.items.map(r=>[r.date,r.id,r.student,r.type,r.memo,money(r.paise/100),r.receipt&&can('finance','print')?btn('Print',()=>printDoc('Fee receipt',r.receipt.school,[['Receipt',r.id],['Student',r.receipt.name],['Class',r.receipt.cls],['Date',r.date],['Received',money(r.paise/100)],['Details',r.memo]])):''])));
  });
  fields(root,[month,person]);root.append(form,list);month.e.onchange=person.e.onchange=load;await load();
 }
 function transfer(root){
  const template=field('Official template reference & version'),cls=field('Exact class name'),format=field('Format','select','CSV',options(['CSV','JSON'])),preview=N('div'),map=N('div'),lines=[];
  fields(root,[template,cls,format]);
  function add(){
   const key=field('Source','select','Name',options(['ID','Name','Class','DOB','Roll','Enrollment','Samagra','PEN','APAAR'])),label=field('Official column heading'),row=fields(map,[key,label]);
   lines.push({key,label,row});row.append(btn('Remove',()=>{row.remove();preview.replaceChildren();},'ghost'));preview.replaceChildren();
  }
  root.addEventListener('input',()=>preview.replaceChildren());add();
  root.append(map,btn('Add column',add,'ghost'),btn('Validate and preview',async()=>{
   const data={template:template.v(),cls:cls.v(),mapping:lines.filter(x=>x.row.parentNode).map(x=>({key:x.key.v(),label:x.label.v()})),json:format.v()==='JSON'};
   const d=await call('exportPreview',data);preview.replaceChildren(N('p',d.count+' records · '+d.errors+' missing values'),table(d.headers,d.sample));
   if(d.errors)preview.append(table(['Student','Missing field'],d.missing));
   else if(d.count)preview.append(btn('Prepare '+(data.json?'JSON':'CSV'),async()=>{
    if(!confirm('Prepare this file for authorized manual use? The school must verify the format before uploading.'))return;
    const value=await call('exportFile',{...data,revision:d.revision,confirm:true});
    const output=field('Prepared locally · no submission made','textarea',value);output.e.readOnly=true;preview.replaceChildren(output.l);
    preview.append(btn('Download file',()=>{
     const link=N('a');link.href=URL.createObjectURL(new Blob([value],{type:data.json?'application/json':'text/csv'}));link.download='school-export.'+(data.json?'json':'csv');link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }));
   }));
  }),preview);
 }
 async function automation(root){
  const d=await call('scheduleList'),state=field('Schedule','select',d.state==='Disabled'?'Paused':d.state,options(['Active','Paused','Cancelled'])),time=field('School time','time',d.time);
  root.append(N('p',d.state+' · Last briefing '+(d.day||'not generated')+' · Attempts '+d.attempts),table(['Issue','Count'],d.items));
  const reload=()=>{root.replaceChildren();return automation(root);};
  if(d.error)root.append(N('p',d.error));if(!access.developer&&can('automation','settings')){
   fields(root,[state,time]);root.append(btn('Save daily briefing',async()=>{await call('scheduleSave',{state:state.v(),time:time.v()});await reload();}));
   if(d.state==='Active')root.append(btn('Prepare today’s briefing',async()=>{await call('scheduleRun');await reload();}));
  }
 }
 async function mount(root){
  const available=Object.entries(labels).sort(([a],[b])=>Number(b==='terminal')-Number(a==='terminal')).filter(([id])=>allowed(id)&&!['ocr','assistant','speech','portraits','sheet_lookup'].includes(id));
  if(!available.length)return;
  const pick=field('Choose a service','select',available[0][0],available),body=N('div');let dispose;
  root.append(pick.l,body);
  const draw=async()=>{dispose?.();const m=pick.v(),box=section(labels[m]);body.replaceChildren(box);
   try{if(m==='terminal')dispose=terminal(box);else if(m==='finance')await finance(box);else if(m==='transfer')transfer(box);else if(m==='automation')await automation(box);else await cases(box,m);}catch(e){box.append(N('p',e.message));}
  };
  pick.e.onchange=draw;await draw();
 }
 return {controls,mount};
}
