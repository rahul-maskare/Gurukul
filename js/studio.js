// Shared by the website and Android WebView. No student data in persistent storage.
export function studio319({N,field,fields,btn,section,table,call,can,allowed,status,host,modal,printDoc,schoolDate,money,access,refresh,uid,platformCall}){
 const options=values=>values.map(t=>[t,t]);
 const now=()=>schoolDate().slice(0,7),labels=access.labels||{};
 function error(e){status('studio',e.message||'Please refresh and retry.',true);}
 function attach(root,fn){
  let seq=0;
  return async(...args)=>{const id=++seq,stopLoad=globalThis.gActivity?.();root.replaceChildren();const target=N('div');try{await fn(target,...args);if(id===seq)root.replaceChildren(target);}catch(e){if(id===seq)root.replaceChildren(N('p',e.message));}finally{stopLoad?.()}};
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
  const c=N('div','','g-chat'),log=N('div','','g-thread'),hint=N('div','','g-hint'),context=N('small')
  const month=field('Report month','month',now()),lang=field('Language','select',document.documentElement.lang==='hi'?'hi':'en',[['en','English'],['hi','हिन्दी']])
  const top=N('div','','g-bar'),tools=N('details'),optionsBox=N('div','','g-options'),composer=N('div','','g-compose')
  const input=N('textarea'),text={e:input,v:()=>input.value},thread=[],controller=new AbortController()
  const native=!!globalThis.GurukulNative, Speech=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition
  const modes=[['school','School search']]
  if(allowed('assistant'))modes.push(['chat','AI chat'])
  const modePicker=field('Conversation','select','school',modes),ai=()=>modePicker.v()==='chat'
  let selected='',cls='',ticket=0,recognition=null,speak=false,live=false,busy=false,timer,again,speechTimer,epoch=0
  const scan=field('Non-confidential image','file'),quick=N('div','','g-quick'),read=field('Read replies aloud','checkbox')
  c.dataset.terminal=''
  log.setAttribute('role','log');log.setAttribute('aria-label','Conversation')
  hint.setAttribute('role','status')
  input.rows=1;input.autocomplete='off';input.setAttribute('aria-label','Message')
  const mic=btn('Mic',()=>{if(recognition||live){stop();return}begin()},'ghost')
  mic.setAttribute('aria-label','Microphone')
  const send=btn('Send',()=>submit()),cancel=btn('Stop',stop,'ghost')
  function scroll(){log.scrollTop=log.scrollHeight}
  function bubble(value,user=false){
   const node=N('div',value,user?'g-ask':'g-answer')
   log.append(node);while(log.childElementCount>40)log.firstChild.remove()
   scroll();return node
  }
  function state(){
   send.disabled=busy||!!recognition;input.readOnly=!!recognition
   mic.disabled=busy;mic.setAttribute('aria-pressed',String(!!recognition))
   cancel.hidden=!(reading||live||recognition||globalThis.speechSynthesis?.speaking)
   log.setAttribute('aria-busy',String(busy))
  }
  const canRead=allowed('speech')&&(native?typeof globalThis.GurukulNative.chatSpeak==='function':!!globalThis.speechSynthesis)
  let popup=null,reading=false,previousMatches=[]
  function dismiss(){
   if(!popup)return
   const {dialog,content,back}=popup
   popup=null
   if(back.isConnected)back.before(content)
   dialog.close();dialog.remove()
  }
  function results(content,words,hi,auto=true){
   if(typeof document.createElement('dialog').showModal!=='function')return
   const back=btn(hi?'परिणाम खोलें':'Open results',open,'ghost')
   content.after(back)
   function open(){
    dismiss()
    const dialog=N('dialog','','g-results'),bar=N('div','','g-bar')
    const title=hi?'परिणाम':'Results'
    dialog.setAttribute('aria-label',title)
    bar.append(N('strong',title))
    if(canRead)bar.append(btn(hi?'सभी सुनें':'Read all',()=>{stop();say(words,hi,true)},'ghost'),btn(hi?'रोकें':'Stop',stop,'ghost'))
    const close=()=>{stop();dismiss()}
    bar.append(btn(hi?'बंद करें':'Close',close))
    dialog.oncancel=e=>{e.preventDefault();close()}
    dialog.onclose=()=>{if(popup?.dialog===dialog)close()}
    dialog.addEventListener('click',e=>{if(content.contains(e.target)&&e.target.closest('button'))close()},{capture:true})
    dialog.append(bar,content);c.append(dialog);popup={dialog,content,back};dialog.showModal()
   }
   if(auto&&!live)open()
  }
  function stop(){
   epoch++;live=false;reading=false;if(native)globalThis.GurukulNative.stopChatSpeech?.();clearTimeout(again);clearTimeout(speechTimer)
   const old=recognition;recognition=null
   try{old?.abort?.();globalThis.speechSynthesis?.cancel()}catch{}
   if(old)hint.textContent=''
   state()
  }
  function say(answer,hi,manual=false){
   const mark=epoch,language=hi?'hi-IN':'en-IN'
   const chunks=String(answer).match(/[\s\S]{1,180}(?:\s|$)|[\s\S]{1,180}/gu)||[]
   function fail(){
    if(mark!==epoch)return
    reading=live=false;hint.textContent='Speech unavailable. Check the device voice language.';state()
    if(popup)popup.dialog.append(N('p',hint.textContent))
   }
   function next(){
    if(mark!==epoch||controller.signal.aborted)return
    if(canRead&&(speak||manual)&&chunks.length){
     reading=true;state()
     const part=chunks.shift()
     if(native){platformCall('chatSpeak',[part,language],60000).then(next,fail);return}
     const msg=new SpeechSynthesisUtterance(part)
     msg.lang=language;msg.onend=next;msg.onerror=fail
     const local=speechSynthesis.getVoices?.().find(v=>v.localService&&v.lang.startsWith(language.slice(0,2)))
     if(local)msg.voice=local
     speechSynthesis.speak(msg);return
    }
    reading=false;state()
    if(live)again=setTimeout(()=>{if(mark===epoch&&!document.hidden&&c.isConnected&&!busy)begin()},500)
   }
   next()
  }
  function begin(){
   if(busy||recognition)return
   if(!native&&!isSecureContext){hint.textContent='Open this page over HTTPS for dictation.';return}
   if(!native&&!Speech){hint.textContent='Use the keyboard microphone or a browser with speech recognition.';return}
   clearTimeout(timer);globalThis.speechSynthesis?.cancel()
   const code=lang.v()==='hi'?'hi-IN':'en-IN',mark=++epoch
   const fail=message=>{if(mark===epoch){stop();hint.textContent=message}}
   function final(value){
    if(mark!==epoch||!recognition)return
    if(!value?.trim())return fail('No speech detected. Tap Mic to try again.')
    clearTimeout(speechTimer);recognition=null;input.value=value.trim();state()
    if(ai()){hint.textContent='Review your message before sending to AI.';return}
    submit(true)
   }
   hint.textContent='Listening… · बोलिए'
   speechTimer=setTimeout(()=>fail('Listening timed out. Tap Mic to retry.'),native?90000:25000)
   try{
    if(native){
     recognition={};state()
     const localized=typeof globalThis.GurukulNative.chatDictate==='function'
     platformCall(localized?'chatDictate':'dictate',localized?[code]:[],90000).then(final,()=>fail('Dictation cancelled or unavailable. Check the device speech service.'))
     return
    }
    const r=recognition=new Speech();state()
    r.lang=code;r.interimResults=true;r.continuous=false
    r.onresult=e=>{
     if(recognition!==r)return
     const value=e.results[e.resultIndex]
     input.value=value[0].transcript
     if(value.isFinal)final(input.value)
    }
    r.onerror=e=>{if(recognition===r)fail(({
     'not-allowed':'Allow microphone access in site settings, then retry.',
     'service-not-allowed':'Speech service blocked. Check browser privacy settings.',
     'audio-capture':'Check the microphone and close other audio apps.',
     'network':'Speech service offline. Check your connection and retry.'
    })[e.error]||'No speech detected. Tap Mic to retry.')}
    r.onend=()=>{if(recognition===r)fail('Listening ended. Tap Mic to retry.')}
    r.start()
   }catch{fail('Unable to start dictation. Check microphone permissions.')}
  }
  function reset(){
   dismiss();stop();clearTimeout(timer);ticket++;busy=false;selected=cls=context.textContent=input.value=scan.e.value=hint.textContent=''
   previousMatches=[];log.replaceChildren();thread.length=0;tools.open=false;state()
   quick.hidden=month.l.hidden=ai()
   input.maxLength=ai()?1200:140
   input.placeholder=ai()?'Ask AI…':'Search school records…'
   bubble(ai()?'General questions only. Confirm before sending to the external AI. School records stay separate.':'Ask about authorized school records in English or Hindi. Try a class, name or Samagra ID.')
  }
  const dispose=()=>{reset();controller.abort()}
  const listeners={signal:controller.signal}
  addEventListener('sectionchange',e=>{if(e.detail!=='studio')dispose()},listeners)
  addEventListener('pagehide',dispose,listeners)
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!(native&&recognition))stop()},listeners)
  c.addEventListener('dispose',dispose,listeners)
  function resize(){
   const height=globalThis.visualViewport?.height||innerHeight
   c.style.setProperty('--chat-height',Math.max(190,Math.min(height-(height<520?68:166),820))+'px')
   if(document.activeElement===input)c.scrollIntoView({block:'nearest'})
  }
  globalThis.visualViewport?.addEventListener('resize',resize,listeners)
  addEventListener('resize',resize,listeners)
  input.onfocus=()=>requestAnimationFrame(resize)
  function submit(voice=false){
   if(busy||recognition||!text.v().trim())return
   if(!voice)stop()
   return ai()?guide(false):ask('','',0,voice)
  }
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submit()}}
  input.oninput=()=>{if(live)stop()}
  async function ask(mode='',id='',offset=0,voice=false,query=input.value){
   if(busy||ai()||recognition||controller.signal.aborted)return
   dismiss();if(reading)stop();const seq=++ticket,v=query.trim()
   const follow=/^(?:(?:what is|tell me|show|give me|his|her|their|उसका|उसकी) )*(?:samagra|samgra|samagr|roll|details|information|profile|जानकारी|समग्र)(?: id| number| आईडी)?[?.!]?$/i.test(v)||/^(?:generate |show )?(?:their |his |her )?(?:monthly )?(?:report|attendance report|रिपोर्ट)[?.!]?$/i.test(v)||/^(?:(?:show |their |his |her |my )*(?:attendance|photo|report|फोटो|उपस्थिति|हाजिरी)[?.!]?)$/i.test(v)||/their photo|उसकी फोटो/i.test(v);
   const low=/lowest|सबसे कम|sabse kam/i.test(v);
   const reference=v.match(/^(?:show |open |select )?(?:result |number |#|क्रमांक )?(\d{1,2})(?:[. ]+(photo|attendance|profile|फोटो|उपस्थिति))?$/i)
   if(!id&&reference&&previousMatches[+reference[1]-1]&&(!/^\d+$/.test(v)||previousMatches.length>1)){
    id=previousMatches[+reference[1]-1];mode=/photo|फोटो/i.test(v)?'photo':/attendance|उपस्थिति/i.test(v)?'attendance':'profile'
   }
   const prior=/^(?:show |his |her |their )*(?:last month['’]?s? (?:attendance|report)|(?:attendance|report) (?:for )?last month|पिछले महीने की उपस्थिति)[?.!]?$/i.test(v)
   let reportMonth=month.v()
   if(prior&&selected&&!id){
    const today=schoolDate(),date=new Date(today.slice(0,7)+'-01T00:00:00Z')
    date.setUTCMonth(date.getUTCMonth()-1);reportMonth=date.toISOString().slice(0,7)
    id=selected;mode='attendance'
   }
   const request={text:v,lang:lang.v(),month:reportMonth,id:id||(follow?selected:''),cls:low?cls:'',offset,mode:mode||(/report|रिपोर्ट/i.test(v)?'attendance':''),voice};
   if(!v&&!id)return reset();
   busy=true;state();input.value='';bubble(v,true)
   const out=bubble('');hint.textContent='Checking authorized records…'
   try{
    const d=await call('findRecords',request);if(seq!==ticket||!c.isConnected)return;
    previousMatches=d.items.map(item=>item.id);cls=d.cls||'';selected=d.items.length===1&&!d.more&&(d.items[0].rank===100||d.items[0].percent!=null)?d.items[0].id:'';
    context.textContent=selected?'Selected · '+d.items[0].name+' · '+selected:cls;
    out.append(N('small',d.source+' · '+(d.session||'')+' · '+new Date(d.at).toLocaleString()+' · '+d.month));
    if(d.pay)out.append(table(['Status','Salary'],[[d.pay[1],money(d.pay[0])]]));
    if(d.tasks)out.append(table(['Task','Due','Status'],d.tasks));
    if(!d.items.length&&!d.tasks&&!d.pay)out.append(N('p',d.hi?'कोई अधिकृत रिकॉर्ड नहीं मिला।':'No matching authorized records.'));
    if(d.excluded)out.append(N('p',d.excluded+' excluded for incomplete or conflicting attendance.'));
    if(d.items.length===1&&d.items[0].rank<100&&!id&&!d.summary)out.append(N('p','Possible match. Select the record to verify.'));
    if(d.items.length>1)out.append(N('p',d.hi?'रिकॉर्ड चुनें या क्रमांक बोलें':'Select a record or say its number'));
    for(const [index,r] of d.items.entries()){
     const row=N('div','','ins-actions');
     const choose=m=>{return ask(m,r.id,0,false,r.id);};
     row.append(btn((d.items.length>1?(index+1)+'. ':'')+r.name+' · '+r.id+' · '+(r.cls||r.role)+(r.roll?' · Roll '+r.roll:'')+(r.percent!=null?' · '+r.percent+'%':''),()=>choose('profile'),'ghost'));
     if(r.report&&allowed('attendance')&&allowed('reports'))row.append(btn(d.hi?'उपस्थिति':'Attendance',()=>choose('attendance'),'ghost'));
     if(allowed('portraits'))row.append(btn(d.hi?'फोटो':'Photo',()=>choose('photo'),'ghost'));
     out.append(row);
    }
    if(d.more)out.append(btn('Next results',()=>ask(mode,id,offset+30,false,v)));
    if(offset)out.append(btn('Previous results',()=>ask(mode,id,offset-30,false,v)));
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
    out.prepend(N('p',answer));hint.textContent='';scroll()
    const spoken=[answer,...Array.from(out.querySelectorAll?.('.ins-actions button:first-child, tr, p')||[],el=>el.tagName==='TR'?Array.from(el.cells,x=>x.textContent).join(', '):el.textContent).filter(v=>v!==answer)]
    if(d.more)spoken.push(d.hi?'और परिणाम के लिए अगला पृष्ठ चुनें':'Select Next results for more records.')
    const words=spoken.join('. ')
    results(out,words,d.hi);say(words,d.hi)
   }catch(e){if(seq===ticket){live=false;out.textContent=e.message||'Search unavailable.';hint.textContent='';if(!input.value)input.value=v}}
   finally{finish7?.();if(seq===ticket){busy=false;state();scroll()}}
  }
  async function guide(imageMode){
   const prompt=text.v().trim(),file=scan.e.files?.[0]
   if(busy||recognition||(!imageMode&&!prompt))return
   if(imageMode&&!file){hint.textContent='Choose a picture first.';return}
   if(!confirm(imageMode?'Send this image to the external AI for transcription?':'Send this question and recent general chat to the external AI?'))return
   stop();tools.open=false;busy=true;state()
   const seq=++ticket,body={mode:imageMode?'ocr':'chat',confirm:true,lang:lang.v()}
   bubble(imageMode?'Read image':prompt,true);const finish7=globalThis.gActivity?.();hint.textContent=''
   if(!imageMode)input.value=''
   try{
    if(imageMode){
     if(file.size>10000000)throw Error('Choose a picture under 10 MB.')
     const bmp=await createImageBitmap(file),canvas=N('canvas')
     let scale=Math.min(1,1250/Math.max(bmp.width,bmp.height))
     try{
      do{
       canvas.width=Math.max(1,bmp.width*scale);canvas.height=Math.max(1,bmp.height*scale)
       canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height)
       body.image=canvas.toDataURL('image/jpeg',.72);scale*=.75
      }while(body.image.length>700000&&canvas.width>180)
     }finally{bmp.close()}
     if(body.image.length>700000)throw Error('Select a smaller image.')
    }else body.question=[...thread.slice(-2),prompt].join('\n').slice(-1200)
    if(seq!==ticket)return
    const result=await call('guide',body)
    if(seq!==ticket||!c.isConnected)return
    const reply=bubble(result.text);hint.textContent='';results(reply,result.text,lang.v()==='hi',imageMode)
    if(imageMode){
     scan.e.value=''
     if(!ai())reply.append(btn('Review for school search',()=>{input.value=result.text.slice(0,140);input.focus()},'ghost'))
    }else{thread.splice(0,thread.length,prompt,result.text);say(result.text,lang.v()==='hi')}
   }catch(e){if(seq===ticket){hint.textContent=e.message||'AI unavailable.';if(!imageMode&&!input.value)input.value=prompt}}
   finally{finish7?.();if(seq===ticket){busy=false;state();scroll()}}
  }
  modePicker.e.onchange=reset
  modePicker.e.setAttribute('aria-label','Conversation type')
  tools.append(N('summary','Options'),optionsBox)
  fields(optionsBox,[month,lang])
  if(allowed('speech')){
   optionsBox.append(N('small','Voice uses your device or browser service. Avoid private identifiers.'))
   if(canRead){
    read.e.onchange=()=>{speak=read.v();if(!speak)stop()};optionsBox.append(read.l)
   }
   if(!native&&Speech){
    const liveButton=btn('Live school voice',()=>{if(!busy&&!ai()){stop();tools.open=false;live=true;speak=read.e.checked=true;begin()}},'ghost')
    tools.addEventListener('toggle',()=>liveButton.hidden=ai())
    optionsBox.append(liveButton)
   }
   composer.append(mic)
  }
  if(allowed('ocr')){
   scan.e.accept='image/jpeg,image/png,image/webp'
   optionsBox.append(scan.l,btn('Read image text',()=>guide(true)))
  }
  optionsBox.append(btn('Clear conversation',reset,'ghost'))
  if(modes.length>1)top.append(modePicker.e)
  else top.append(N('strong','School search'))
  top.append(tools)
  const pref='quick22:'+uid
  let rank={}
  try{rank=JSON.parse(localStorage.getItem(pref)||'{}')||{}}catch{}
  const shortcuts=[['Class 8 students','students'],['कक्षा 8','students'],['Who has the lowest attendance?','reports'],['My tasks','tasks'],['My salary','salary']]
  const adapt=field('Remember shortcut usage on this device','checkbox')
  adapt.e.checked=!!rank.on
  adapt.e.onchange=()=>{rank={on:adapt.e.checked};try{localStorage.setItem(pref,JSON.stringify(rank))}catch{}}
  optionsBox.append(adapt.l)
  for(const [phrase,permission] of shortcuts.sort((a,b)=>(rank[b[0]]||0)-(rank[a[0]]||0))){
   if(allowed(permission))quick.append(btn(phrase,()=>{if(rank.on){rank[phrase]=(rank[phrase]||0)+1;try{localStorage.setItem(pref,JSON.stringify(rank))}catch{}}return ask('','',0,false,phrase)},'ghost'))
  }
  composer.prepend(input);composer.append(send,cancel)
  c.append(top,context,log,quick,hint,composer);root.append(c);reset();resize()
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
  const draw=async()=>{dispose?.();const m=pick.v(),box=m==='terminal'?N('div','','g-shell'):section(labels[m]);body.replaceChildren(box);
   try{if(m==='terminal')dispose=terminal(box);else if(m==='finance')await finance(box);else if(m==='transfer')transfer(box);else if(m==='automation')await automation(box);else await cases(box,m);}catch(e){box.append(N('p',e.message));}
  };
  pick.e.onchange=draw;await draw();
 }
 return {controls,mount};
}
