// Communication actions run inside the portal's script lock or waEndpoint_.
function waRows_(t){return insRows_('WA_'+t)}
function waFind_(t,id){return insGet_('WA_'+t,id)}
function waPut_(t,r){return insWrite_('WA_'+t,{...r,_row:waFind_(t,r.id)?._row})}
function waId_(){return Utilities.getUuid()}
function waCheck_(v,msg='Communication action unavailable'){if(!v)throw Error(msg)}
function waLog_(actor,action,ref=''){insWrite_('WA_Audit',{id:waId_(),actor,action,ref,at:insNow_()})}
function waSafe_(f){try{if(insRelease_().wa_rules&&props_().getProperty('WA_INSTALLED'))f()}catch(e){try{waLog_('SYSTEM','Automation failed • review source records')}catch(_){}}}
function waSettings_(){return waFind_('Settings','school')||{id:'school',paused:true,approval:'existing',language:'en',start:8,end:20,poll:10,attempts:4}}
function waPhone_(s){
 let n=String(s||'').trim().replace(/[ ()-]/g,'')
 if(/^[6-9]\d{9}$/.test(n))n='+91'+n
 return /^\+[1-9]\d{7,14}$/.test(n)?n:''
}
function waDefaults_(){
 return {
 CHECK_IN:'{{name}}, your check-in on {{date}} at {{time}} was recorded. {{status}} • {{schoolName}}',
 CHECK_OUT:'{{name}}, you checked out at {{time}} on {{date}}. Recorded hours {{hours}} • {{schoolName}}',
 LEAVE_RECORDED:'{{name}}, your attendance on {{date}} was recorded as {{status}}. {{schoolName}}',
 SHIFT_REMINDER:'{{name}}, check-in for {{shift}} is missing. Please check in or record your leave or absence. {{schoolName}}',
 BIRTHDAY:'Happy birthday, {{name}}! Wishing you a wonderful year ahead. From everyone at {{schoolName}}',
 KIOSK_ALERT:'Several staff marked attendance at one school computer within five minutes. Check the school alerts.',
 REVIEW_NEEDED:'{{schoolName}} • Admission {{applicationNumber}} for {{appliedClass}} needs your review. Please open Admissions.',
 APPLICATION_VERIFIED:'Dear {{parentName}}, documents for {{applicationNumber}} have been verified. Final approval is pending.',
 APPLICATION_RECOMMENDED:'Dear {{parentName}}, {{applicationNumber}} was recommended for final review. Admission is still pending.',
 APPLICATION_CORRECTED:'Dear {{parentName}}, the school updated application {{applicationNumber}}. Please contact the school if you have questions.',
 STUDENT_ID_READY:'Dear {{parentName}}, your child {{studentName}}’s school identity card is attached. Please keep it secure. {{schoolName}}',
 ADMISSION_SUBMITTED:`Dear {{parentName}},

Thank you for choosing {{schoolName}}.

Your child’s admission application has been successfully submitted.

Student Name: {{studentName}}
Applied Class: {{appliedClass}}
Application Number: {{applicationNumber}}
Academic Session: {{academicSession}}

{{routing}}

Please find your submitted admission application attached for your reference.

You will be automatically notified once your admission application has been approved.

Regards,
{{schoolName}}
Admission Department`,
 ADMISSION_APPROVED:`Congratulations! 🎉

Dear {{parentName}},

We are delighted to inform you that the admission application of your child, {{studentName}}, has been successfully approved by the school authorities.

Admission Status: CONFIRMED
Student Name: {{studentName}}
Class: {{confirmedClass}}
Admission Number: {{admissionNumber}}
Academic Session: {{academicSession}}

We warmly welcome your child to the {{schoolName}} family and look forward to a wonderful academic journey together.

Please find the official admission confirmation letter attached.

For further assistance, please contact the school administration at {{schoolContact}}.

Regards,
{{schoolName}}
Admission Department`,
 ADMIT_CARD_READY:`Dear {{parentName}},

The admission card of your child, {{studentName}}, for {{confirmedClass}} has been successfully generated.

Please download the attached admission card and take a clear printout for your records and school use.

Kindly keep this document safe and present it whenever required by the school authorities.

Thank you for your cooperation.

Regards,
{{schoolName}}
School Administration`,
 APPLICATION_REJECTED:'Dear {{parentName}}, application {{applicationNumber}} for {{studentName}} was not approved. Contact {{schoolName}} for details.',
 APPLICATION_INCOMPLETE:'Dear {{parentName}}, please contact {{schoolName}} about missing information in application {{applicationNumber}}.',
 APPLICATION_WITHDRAWN:'Dear {{parentName}}, {{schoolName}} has recorded withdrawal of application {{applicationNumber}}.',
 STUDENT_MARKED:'{{studentName}} · {{confirmedClass}} · {{attendanceDate}} · {{attendanceStatus}} · {{schoolName}}',
 STUDENT_ABSENT:'{{studentName}} • {{confirmedClass}} was recorded absent on {{attendanceDate}}. Please contact {{schoolName}} if this is incorrect.',
 ANNOUNCEMENT:'{{announcementTitle}}\n{{announcementContent}}\n{{schoolName}}'
 }
}
function installCommunication_(){
 const l=LockService.getScriptLock();l.waitLock(20000)
 try{
 requestRows=new Map()
 for(const t of WA_TABLES)waCheck_(sheet_(t,INS_HEAD).getRange(1,1,1,3).getDisplayValues()[0].join('|')===INS_HEAD.join('|'),'Header conflict '+t)
 if(!props_().getProperty('WA_FOLDER')){
 const f=DriveApp.createFolder('Gurukul • Private delivery')
 f.setSharing(DriveApp.Access.PRIVATE,DriveApp.Permission.NONE)
 props_().setProperty('WA_FOLDER',f.getId())
 }
 if(!waFind_('Settings','school'))waPut_('Settings',waSettings_())
 for(const [event,body] of Object.entries(waDefaults_())){
 const id=event+'.en.1'
 if(!waFind_('Templates',id))waPut_('Templates',{id,event,body,lang:'en',version:1,published:true,enabled:false,delay:0,actor:'INSTALL'})
 }
 props_().setProperty('WA_INSTALLED','1')
 }finally{requestRows=null;l.releaseLock()}
}
function waFolder_(){
 const f=DriveApp.getFolderById(props_().getProperty('WA_FOLDER'))
 waCheck_(f.getSharingAccess()===DriveApp.Access.PRIVATE&&!f.getEditors().length&&!f.getViewers().length,'Restrict the delivery folder to its owner')
 return f
}
function waFile_(id){
 const f=DriveApp.getFileById(id)
 waCheck_(!f.isTrashed()&&f.getSharingAccess()===DriveApp.Access.PRIVATE&&!f.getEditors().length&&!f.getViewers().length,'Private file unavailable')
 return f
}
function waTemplate_(event,lang){
 const list=waRows_('Templates').filter(t=>t.event===event&&t.published).sort((a,b)=>b.version-a.version)
 return list.find(t=>t.lang===lang)||list.find(t=>t.lang===waSettings_().language)
}
function waVars_(event){
 const common='schoolName schoolAddress schoolContact schoolEmail '
 const more={CHECK_IN:'name date time status',CHECK_OUT:'name date time hours',LEAVE_RECORDED:'name date time status',SHIFT_REMINDER:'name date time shift',BIRTHDAY:'name date',KIOSK_ALERT:'name date time',REVIEW_NEEDED:'applicationNumber appliedClass',APPLICATION_VERIFIED:'applicationNumber parentName appliedClass studentName',APPLICATION_RECOMMENDED:'applicationNumber parentName appliedClass studentName',APPLICATION_CORRECTED:'applicationNumber parentName appliedClass studentName'}
 if(more[event])return (common+more[event]).split(' ')
 return (common+(event==='ANNOUNCEMENT'?'announcementTitle announcementContent':['STUDENT_ABSENT','STUDENT_MARKED'].includes(event)?'studentName confirmedClass attendanceDate attendanceStatus':'parentName guardianName studentName studentId applicationNumber registrationNumber appliedClass academicSession applicationDate '+(event==='ADMISSION_SUBMITTED'?'routing classTeacherName':'confirmedClass admissionNumber approvalDate rollNumber'))).trim().split(' ')
}
function waRender_(body,v){
 const out=body.replace(/{{(\w+)}}/g,(_,k)=>{
 waCheck_(Object.prototype.hasOwnProperty.call(v,k)&&String(v[k]??'').trim(),'Missing '+k)
 return v[k]
 })
 waCheck_(!/{{|}}/.test(out)&&out.trim()&&out.length<=1000,'Check placeholders or caption length')
 return out
}
function waSchool_(b){return {schoolName:b.name,schoolContact:b.phone,schoolAddress:b.address||b.location,schoolEmail:b.email}}
function waConsent_(c,scope,yes,actor,proof){
 insWrite_('WA_Consent',{id:waId_(),cid:c.id,phone:c.phone,scope,yes,actor,proof,at:insNow_(),version:1})
 waLog_(actor,yes?'Consent recorded':'Consent withdrawn',c.id)
 if(!yes)for(const j of waRows_('Queue'))if(j.cid===c.id&&j.scope===scope&&waPending_(j)&&!j.started)waPut_('Queue',{...j,status:'CANCELLED',error:'Consent withdrawn'})
}
function waValid_(c,scope,decision){
 if(!c?.verified||!c.phone)return false
 const last=waRows_('Consent').filter(x=>x.cid===c.id&&x.scope===scope&&x.phone===c.phone).pop()
 if(!last?.yes)return false
 if(c.type==='application'){
 const a=insGet_('Admission_Requests',c.entity)
 return a&&a.number===c.ref&&(decision?a.status===decision:['PENDING','ENROLLED'].includes(a.status))&&(a.status==='ENROLLED'?users_().some(x=>x.Active==='TRUE'&&x.Role==='STUDENT'&&x.UserID===c.entity&&waPhone_(x.Phone)===(a.registeredPhone||c.phone)&&(a.waPhone||waPhone_(x.Phone))===c.phone):waPhone_(a.extra.whatsappNo||a.data.phone)===c.phone)
 }
 return users_().some(u=>u.UserID===c.entity&&u.Active==='TRUE'&&waPhone_(u.Phone)===c.phone)
}
function waPending_(j){return ['QUEUED','PROCESSING','WAITING_FOR_DOCUMENT','WAITING_FOR_DEPENDENCY','SCHEDULED','RETRY_PENDING','CONSENT_REQUIRED'].includes(j.status)}
function waAdd_(j){
 if(waFind_('Queue',j.id))return
 const now=Date.now()
 insWrite_('WA_Queue',{direction:'OUT',created:now,at:now,attempts:0,actor:'SYSTEM',status:j.error?'FAILED':j.at>now?'SCHEDULED':j.dep?'WAITING_FOR_DEPENDENCY':j.doc?'WAITING_FOR_DOCUMENT':'QUEUED',...j})
 waLog_(j.actor||'SYSTEM','Queued '+j.event,j.id)
}
function waAuto_(event,c,vars,key,snapshot,dep){
 const t=waTemplate_(event,c.lang)
 if(!t?.enabled)return
 const id=event+'.'+key
 if(waFind_('Queue',id))return id
 let text='',error='',doc=''
 try{text=waRender_(t.body,vars)}catch(e){error=e.message}
 if(snapshot){
 const d=waFind_('Documents',id)
 if(!d){
 const file=waFolder_().createFile(Utilities.newBlob(JSON.stringify(snapshot),'application/json',waId_()+'.json'))
 waPut_('Documents',{id,cid:c.id,ref:key,version:1,type:event,snapshot:file.getId(),snapshotHash:hmac_(JSON.stringify(snapshot))})
 }
 doc=id
 }
 waAdd_({id,application:c.type==='application'?c.entity:vars.reviewId||'',cid:c.id,phone:c.phone,event,template:t.id,scope:c.type==='application'?'admission':'school',expires:['SHIFT_REMINDER','BIRTHDAY','CHECK_IN','CHECK_OUT','REVIEW_NEEDED'].includes(event)?Date.now()+(1440-minute318_(fmt_('HH:mm')))*60000:0,module:'wa_rules',doc,text,error,dep:dep||'',at:Date.now()+t.delay*60000})
 return id
}
function waAdmission_(r,card){
 if(!r.waConsent||!insRelease_().wa_docs)return
 const id='A.'+r.number,d=r.data,phone=waPhone_(r.extra.whatsappNo||d.phone)
 let c=waFind_('Contacts',id)
 if(!c&&!card){
 c=waPut_('Contacts',{id,phone,entity:r.id,ref:r.number,type:'application',verified:false,lang:r.waLang||'en'})
 waConsent_(c,'admission',true,'GUARDIAN',r.number)
 }
 if(!c||c.phone!==phone)return
 const school=card?.school||deskSchool_()
 const v={...waSchool_(school),parentName:d.father||d.mother,guardianName:d.father||d.mother,studentName:d.name,studentId:r.id,applicationNumber:r.number,registrationNumber:r.number,appliedClass:r.cls,academicSession:r.session,applicationDate:r.date}
 if(!card){
 const teachers=deskReviewers_(r.cls),owner=assign319_(r,teachers).owner
 v.classTeacherName=teachers.find(x=>x.UserID===owner)?.FullName
 v.routing=owner&&!r.waAdminFinal?'Your application has been forwarded to the respective Class Teacher and concerned school authorities for review and approval.':'Your application is pending review by the school administration.'
 const student={...r.extra,gender:d.gender||'',name:d.name,childId:r.id,fatherName:d.father,motherName:d.mother,dob:d.dob,mobile:d.phone,category:d.category,caste:d.caste,aadhaarNo:d.aadhaar,apaarId:d.apaar,studentPenId:d.pen,ifscCode:d.ifsc,bankAccountNo:d.bank}
 waAuto_('ADMISSION_SUBMITTED',c,v,r.number,{school,student,photo:r.photo,meta:{applicationNo:r.number,date:r.date,classApplyingFor:r.cls,session:r.session}})
 }else{
 Object.assign(v,{confirmedClass:r.cls,admissionNumber:card.enrollment,approvalDate:card.date,rollNumber:card.roll})
 const dep=waAuto_('ADMISSION_APPROVED',c,v,r.number,{card})
 if(dep)waAuto_('ADMIT_CARD_READY',c,v,r.number,{card},dep)
 if(dep&&insRelease_().cards&&waTemplate_('STUDENT_ID_READY',c.lang)?.enabled){
  try{
  const person=users_().find(x=>x.UserID===r.id&&x.Role==='STUDENT'&&x.Active==='TRUE')
  waCheck_(person)
  waAuto_('STUDENT_ID_READY',c,v,r.number,{identity:identity322_(person)},dep)
  }catch(_){waLog_('SYSTEM','ID card blocked. Verify photo, logo and signature, then queue ID from Documents.',r.number)}
 }
 }
}
function waDecision_(r,status){
 const c=waFind_('Contacts','A.'+r.number)
 if(!c||!r.waConsent)return
 const event='APPLICATION_'+status,t=waTemplate_(event,c.lang)
 if(!t?.enabled)return
 const text=waRender_(t.body,{...waSchool_(schoolInfo_()),parentName:r.data.father||r.data.mother,studentName:r.data.name,applicationNumber:r.number,registrationNumber:r.number,applicationDate:r.date,academicSession:r.session,appliedClass:r.cls})
 waAdd_({id:event+'.'+r.number,cid:c.id,phone:c.phone,template:t.id,scope:'admission',module:'wa_rules',event,text,decision:status,at:Date.now()+t.delay*60000})
}
function waAttendance_(s,date,status='Absent'){
 const c=waFind_('Contacts','U.'+s.UserID)
 if(c&&waValid_(c,'school'))waAuto_(status==='Absent'?'STUDENT_ABSENT':'STUDENT_MARKED',c,{...waSchool_(schoolInfo_()),studentName:s.FullName,confirmedClass:s.Class_Or_Dept,attendanceDate:date,attendanceStatus:status},c.id+'.'+date+(status==='Absent'?'':'.'+status))
}
function waEndpoint_(env){
 const secret=props_().getProperty('WA_SECRET'),raw=env.payload
 waCheck_(/^[a-f0-9]{64}$/.test(secret||'')&&typeof raw==='string'&&typeof env.mac==='string')
 const expected=Utilities.base64Encode(Utilities.computeHmacSha256Signature(raw,secret,Utilities.Charset.UTF_8))
 let diff=expected.length^env.mac.length
 for(let i=0;i<expected.length;i++)diff|=expected.charCodeAt(i)^env.mac.charCodeAt(i)
 waCheck_(!diff)
 const q=JSON.parse(raw),lock=LockService.getScriptLock()
 lock.waitLock(15000)
 try{
 requestRows=new Map()
 const now=Date.now(),p=props_()
 waCheck_(Number.isSafeInteger(q.ts)&&Math.abs(now-q.ts)<120000&&q.ts>Number(p.getProperty('WA_LAST_TS')||0)&&p.getProperty('WA_SECRET')===secret)
 const minute='wa'+Math.floor(now/60000),cache=CacheService.getScriptCache(),n=Number(cache.get(minute)||0)
 waCheck_(n<75);cache.put(minute,String(n+1),125)
 p.setProperty('WA_LAST_TS',String(q.ts))
 const idle=q.method==='poll'&&q.state==='READY'&&!q.error&&!q.hold&&!q.pending&&!q.completed;
 const hit=idle&&cache.get('waIdle323');
 if(hit)return json_({ok:true,data:JSON.parse(hit)});
 const data=waGateway_(q)
 SpreadsheetApp.flush()
 if(idle&&!data.job&&!data.restart)cache.put('waIdle323',JSON.stringify(data),15)
 return json_({ok:true,data})
 }finally{requestRows=null;lock.releaseLock()}
}
function waEligible_(j,settings,release){
 if(j.project&&!waProjectAllowed_(j))return false
 const hour=Number(fmt_('H'))
 if(settings.paused||planReadOnly319_()||!release.communication||!release.wa_gateway||!release[j.module]||j.doc&&!release.wa_docs||j.scheduled&&!release.wa_schedule||(hour<settings.start||hour>=settings.end)&&!(j.event==='BIRTHDAY'&&settings.midnightBirthdays===true))return false
 const c=waFind_('Contacts',j.cid)
 if(j.notice){const n=insGet_('School_Notices',j.notice);if(!n||!deskActive_(n)||!release[n.kind])return false}
 if(!c||c.phone!==j.phone||!waValid_(c,j.scope,j.decision))return false
 if(['ID_CARD','STUDENT_ID_READY'].includes(j.event)&&!release.cards)return false
 if(j.event==='REVIEW_NEEDED'){
 if(!release.admission||!release.admission_call)return false
 const a=insGet_('Admission_Requests',j.application)
 if(!a||a.status!=='PENDING')return false
 const owner=a.waAdminFinal||a.waRecommended?'':assign319_(a,deskReviewers_(a.cls)).owner
 if(owner?owner!==c.entity:!users_().some(x=>x.UserID===c.entity&&x.Role==='ADMIN'&&insAllowed_(x,'admission_call','finalize')))return false
 }
 if(j.event==='SHIFT_REMINDER'){
 const u=users_().find(x=>x.UserID===c.entity),s=u&&arrival318_(u,fmt_('yyyy-MM-dd'))?.shift
 if(!s||today_(u).row.Mode||minute318_(fmt_('HH:mm'))>=minute318_(s.finish))return false
 }
 if(['STUDENT_ABSENT','STUDENT_MARKED','CHECK_IN','CHECK_OUT','SHIFT_REMINDER','LEAVE_RECORDED'].includes(j.event)&&!release.attendance)return false
 if(j.scope==='admission'&&(!release.admission||!release.admission_call))return false
 if(j.actor!=='SYSTEM'){
 const a=j.actor==='DEVELOPER'?insDeveloper_():users_().find(u=>u.UserID===j.actor&&u.Active==='TRUE')
 if(!a)return false
 const actor=insEffectiveActor_(a)
 if(j.multiple&&(!release.wa_bulk||!insAllowed_(actor,'wa_bulk','create')))return false
 if(['MARKSHEET','EXAM_ADMIT'].includes(j.event)){
 const perm=j.event==='MARKSHEET'?'marksheet.print':'admit.print'
 if(actor.Role!=='ADMIN'||!insExamAllowed_(actor,perm))return false
 try{
 const current=ex3StudentPrint_(actor,{...j.context,studentId:c.entity},perm)
 if(current.publication?.id!==j.publication||j.event==='EXAM_ADMIT'&&hmac_(JSON.stringify(current.schedule))!==j.scheduleHash)return false
 }catch(_){return false}
 }
 if(j.event==='ID_CARD'&&!insAllowed_(actor,'cards','print'))return false
 if(j.event==='ATTENDANCE'&&(!insAllowed_(actor,'reports','print')||!insReportScope_(actor).target(users_().find(x=>x.UserID===c.entity))))return false
 if(j.event==='PAYSLIP'&&(!insAllowed_(actor,'payroll','print')||users_().filter(x=>x.Active==='TRUE'&&waPhone_(x.Phone)===c.phone).length!==1))return false
 if(j.event==='REPLY'&&(!release.wa_chats||!insAllowed_(actor,'wa_chats','update')||actor.Role!=='ADMIN'&&waFind_('Conversations',j.phone.slice(1))?.assigned!==actor.UserID))return false
 if(!insAllowed_(actor,j.module,'create')||!waVisible_(actor,c,j.module)||j.doc&&!insAllowed_(actor,'wa_docs','create')||j.scheduled&&!insAllowed_(actor,'wa_schedule','create'))return false
 }
 return true
}
function waClaim_(s,release,now){
 for(const j of waRows_('Queue')){
 if(!waPending_(j))continue
 if(j.status==='PROCESSING'){
 if(j.until>now)continue
 if(j.started){waPut_('Queue',{...j,status:'UNKNOWN',error:'Gateway interrupted after send authorization'});continue}
 }
 if(['APPLICATION_VERIFIED','APPLICATION_RECOMMENDED','APPLICATION_CORRECTED','REVIEW_NEEDED'].includes(j.event)&&j.application&&insGet_('Admission_Requests',j.application)?.status!=='PENDING'){waPut_('Queue',{...j,status:'CANCELLED',error:'Review already closed'});continue}
 if(j.notice&&insGet_('School_Notices',j.notice)?.closed){waPut_('Queue',{...j,status:'CANCELLED'});continue}
 if(j.expires&&now>=j.expires){waPut_('Queue',{...j,status:'EXPIRED'});continue}
 if(j.event==='SHIFT_REMINDER'){
 const c=waFind_('Contacts',j.cid)
 if(c&&today_({UserID:c.entity}).row.Mode){waPut_('Queue',{...j,status:'CANCELLED',error:'Attendance recorded'});continue}
 }
 if(j.at>now||j.dep&&!['SENT','DELIVERED','READ'].includes(waFind_('Queue',j.dep)?.status))continue
 if(!waEligible_(j,s,release)){
 if(j.status!=='CONSENT_REQUIRED'&&!waValid_(waFind_('Contacts',j.cid),j.scope,j.decision))waPut_('Queue',{...j,status:'CONSENT_REQUIRED'})
 continue
 }
 const lease=waId_()
 waPut_('Queue',{...j,lease,until:now+300000,status:'PROCESSING',attempts:j.attempts+1,started:false})
 return {id:j.id,lease,text:j.text,phone:j.phone,document:!!j.doc}
 }
 return null
}
function waDigest_(bytes){return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes))}
function waPdf_(d,b64){
 waCheck_(typeof b64==='string'&&b64.length<=(d.snapshot?5300000:1900000)&&b64.startsWith('JVBER'))
 const bytes=Utilities.base64Decode(b64),body=Utilities.newBlob(bytes).getDataAsString('ISO-8859-1')
 waCheck_(body.startsWith('%PDF-')&&body.slice(-1024).includes('%%EOF')&&!/\/(JavaScript|JS|Launch|EmbeddedFile|RichMedia)\b/i.test(body),'Unsupported PDF')
 const file=waFolder_().createFile(Utilities.newBlob(bytes,'application/pdf',waId_()+'.pdf'))
 return waPut_('Documents',{...d,file:file.getId(),hash:waDigest_(bytes),size:bytes.length})
}
function waRead_(d){
 const b=waFile_(d.file).getBlob().getBytes()
 waCheck_(waDigest_(b)===d.hash,'Document changed')
 return Utilities.base64Encode(b)
}
function waIncoming_(q){
 const phone=waPhone_(q.phone)
 waCheck_(phone&&typeof q.provider==='string'&&q.provider.length<=220)
 if(waRows_('Queue').some(j=>j.provider===q.provider))return true
 const text=String(q.text||'').slice(0,4000),contacts=waRows_('Contacts').filter(c=>c.phone===phone)
 const stop=/^(stop|unsubscribe|बंद)$/i.test(text.trim())
 for(const c of contacts){
 if(stop)for(const scope of ['school','admission'])waConsent_(c,scope,false,'RECIPIENT',q.provider)
 if(c.type==='application'&&!c.verified&&text.trim().toUpperCase()==='VERIFY '+c.ref.toUpperCase()){
 // The guardian proves possession of both the submitted number and application receipt.
 waPut_('Contacts',{...c,verified:true,verifiedAt:insNow_()});waLog_('RECIPIENT','Receipt verified',c.id)
 }
 }
 if(q.control)return true
 const id=waId_()
 let doc=''
 if(q.pdf){try{waPdf_({id,phone,type:'INCOMING',version:1},q.pdf);doc=id}catch(_){}}
 if(q.mediaData&&!doc){
 try{
 const types={'image/png':[137,80,78,71,13,10,26,10],'image/jpeg':[255,216,255],'audio/ogg':[79,103,103,83],'audio/mpeg':[73,68,51]}
 const mime=String(q.mime||'').split(';')[0]
 waCheck_(Object.prototype.hasOwnProperty.call(types,mime)&&typeof q.mediaData==='string'&&q.mediaData.length<=1900000)
 const bytes=Utilities.base64Decode(q.mediaData)
 waCheck_(types[mime].every((n,i)=>(bytes[i]&255)===n))
 const file=waFolder_().createFile(Utilities.newBlob(bytes,mime,waId_()))
 waPut_('Documents',{id,phone,type:'INCOMING',file:file.getId(),mime,hash:waDigest_(bytes),version:1,size:bytes.length})
 doc=id
 }catch(_){}
 }
 insWrite_('WA_Queue',{id,phone,text:text.startsWith('VERIFY ')?'Verification request':text,provider:q.provider,direction:'IN',created:Date.now(),status:'RECEIVED',event:'INCOMING',doc,media:!!q.media})
 return true
}
function waGateway_(q){
 const s=waSettings_(),r=insRelease_(),now=Date.now()
 if(q.method==='health'){
 const holds={},gateway=waFind_('Gateway','local')||{}
 for(const j of waRows_('Queue').filter(waPending_).slice(0,100)){
  let reason='Ready for review'
  try{
   if(j.status==='PROCESSING')reason='In flight'
   else if(j.at>now)reason='Scheduled, delayed or retry'
   else if(j.dep&&!['SENT','DELIVERED','READ'].includes(waFind_('Queue',j.dep)?.status))reason='Waiting for previous send'
   else if(!waValid_(waFind_('Contacts',j.cid),j.scope,j.decision))reason='Verify phone, consent and record status'
   else if(j.doc&&!waFind_('Documents',j.doc))reason='Missing document reference'
   else if(!r[j.module]||j.doc&&!r.wa_docs)reason='Release required'
   else if(j.status==='RETRY_PENDING')reason='Retry due'
  }catch{reason='Source lookup failed'}
  holds[reason]=(holds[reason]||0)+1
 }
 return {holds,version:gateway.version||'',pendingLocal:gateway.pending||0,localError:!!gateway.error,installed:!!props_().getProperty('WA_INSTALLED'),released:['communication','wa_gateway','wa_rules','wa_docs','wa_chats','wa_send'].filter(k=>r[k]),paused:s.paused,window:[s.start,s.end],hour:Number(fmt_('H')),readOnly:planReadOnly319_(),session:waFind_('Gateway','local')?.state||'No heartbeat',lastHeartbeat:waFind_('Gateway','local')?.heartbeat||0,states:waRows_('Queue').reduce((a,j)=>{a[j.status]=(a[j.status]||0)+1;return a},{})}
 }
 waCheck_(r.communication&&r.wa_gateway)
 if(q.method==='poll'){
 const g=waFind_('Gateway','local')||{id:'local'}
 waCheck_(['STARTING','READY','QR_REQUIRED','AUTH_FAILURE','OFFLINE'].includes(q.state))
 if(g.state!==q.state)waLog_('GATEWAY',q.state)
 const restart=g.restart&&g.restart!==q.completed
 waPut_('Gateway',{id:'local',heartbeat:now,state:q.state,uptime:Number(q.uptime)||0,version:String(q.version).slice(0,20),pending:Number(q.pending)||0,restart:restart?g.restart:'',error:q.error?'Sync error':''})
 return {poll:s.poll,restart:restart?g.restart:'',inbound:!!r.wa_chats,job:!restart&&!q.hold&&q.state==='READY'&&!s.paused?waClaim_(s,r,now):null}
 }
 if(q.method==='incoming'){
 if(!r.wa_chats){
  waCheck_(/^(stop|unsubscribe|बंद|verify [a-z0-9-]+)$/i.test(String(q.text||'').trim()))
  return waIncoming_({phone:q.phone,provider:q.provider,text:q.text,control:true})
 }
 return waIncoming_(q)
 }
 if(q.method==='acks'){
  waCheck_(Array.isArray(q.items)&&q.items.length<=24)
  const receipts=new Map()
  for(const item of q.items){
   waCheck_(typeof item.provider==='string'&&item.provider.length<=220&&[2,3,4].includes(item.ack))
   receipts.set(item.provider,Math.max(receipts.get(item.provider)||0,item.ack))
  }
  for(const j of waRows_('Queue'))if(j.direction==='OUT'&&j.provider&&receipts.has(j.provider)&&['SENT','DELIVERED'].includes(j.status)){
   const seen=receipts.get(j.provider)>=3
   if(seen||j.status!=='DELIVERED')waPut_('Queue',{...j,status:seen?'READ':'DELIVERED',delivered:j.delivered||now,read:seen?now:null})
  }
  return true
 }
 if(q.method==='ack'){
 const j=waRows_('Queue').find(x=>x.direction==='OUT'&&x.provider&&x.provider===q.provider)
 if(j&&['SENT','DELIVERED'].includes(j.status)&&[2,3,4].includes(q.ack))waPut_('Queue',{...j,status:q.ack===2?'DELIVERED':'READ',delivered:j.delivered||now,read:q.ack>=3?now:null})
 return true
 }
 const j=waFind_('Queue',q.id)
 waCheck_(j&&j.lease&&j.lease===q.lease)
 if(q.method==='result'){
 if(j.status!=='PROCESSING'&&j.status!=='UNKNOWN')return true
 if(j.started){
 const sent=q.status==='SENT'&&typeof q.provider==='string'&&q.provider.length>0&&q.provider.length<220
 waPut_('Queue',{...j,status:sent?'SENT':'UNKNOWN',sent:sent?now:null,provider:sent?q.provider:'',error:sent?'':'Submission uncertain'})
 }else{
 const retry=q.status==='TEMPORARY'&&j.attempts<s.attempts
 waPut_('Queue',{...j,status:retry?'RETRY_PENDING':'FAILED',error:q.status==='INVALID'?'Number unavailable':'Document or gateway unavailable',at:now+Math.min(3600000,30000*2**j.attempts)})
 }
 waLog_('GATEWAY','Result '+waFind_('Queue',j.id).status,j.id);return true
 }
 waCheck_(j.status==='PROCESSING'&&!j.started&&now<j.until&&(!j.expires||j.expires>now)&&waEligible_(j,s,r))
 const d=j.doc&&waFind_('Documents',j.doc)
 if(j.doc)waCheck_(d&&d.cid===j.cid)
 if(q.method==='storeStart'){
 waCheck_(d&&d.snapshot&&!d.file)
 waPdf_(d,q.pdf)
 waPut_('Queue',{...j,started:true,until:Date.now()+300000});return true
 }
 if(q.method==='start'){
 waCheck_(!j.doc||d.file);waPut_('Queue',{...j,started:true,until:now+300000});return true
 }
 waCheck_(d)
 if(q.method==='store'){if(!d.file&&d.snapshot)waPdf_(d,q.pdf);return true}
 waCheck_(q.method==='document')
 if(d.file)return {pdf:waRead_(d),type:d.type}
 const source=waFile_(d.snapshot).getBlob().getDataAsString()
 waCheck_(d.snapshotHash===hmac_(source),'Source version changed')
 const snapshot=JSON.parse(source)
 if(snapshot.photo){
 const b=DriveApp.getFileById(snapshot.photo).getBlob()
 waCheck_(/^image\/(jpeg|png)$/.test(b.getContentType()))
 snapshot.photo='data:'+b.getContentType()+';base64,'+Utilities.base64Encode(b.getBytes())
 }
 return {snapshot,type:d.type}
}
function waVisible_(u,c,k){
 if(!c)return false
 if(u.Role==='ADMIN')return true
 if(c.type!=='user')return false
 const p=users_().find(x=>x.UserID===c.entity)
 if(k==='wa_docs')return c.entity===u.UserID&&p?.Active==='TRUE'
 return p?.Active==='TRUE'&&insScope_(u,k,p)&&(u.Role!=='TEACHER'||p.Role==='STUDENT'&&classes_(u).includes(p.Class_Or_Dept))
}
function waPortal_(u,q){
 const rel=insRelease_(),admin=u.Role==='ADMIN',actor=u.UserID
 waCheck_(props_().getProperty('WA_INSTALLED')&&rel.communication&&!insDisplayOnly_(u),'Install and release Communication Center first')
 insRequire_(u,'communication')
 const can=(m,a='view')=>!!rel['wa_'+m]&&insAllowed_(u,'wa_'+m,a)
 const need=(m,a='view')=>waCheck_(can(m,a)&&(a==='view'||!planReadOnly319_()),'Permission denied or module paused')
 const mode=q.mode,s=waSettings_(),now=Date.now(),id=q.id,find=t=>waFind_(t,id)
 const log=(action,ref=id)=>waLog_(actor,action,ref)
 const page=items=>{const i=Math.max(0,Number(q.offset)||0);return {items:items.slice(i,i+40),total:items.length}}
 if(mode==='menu')return Object.entries(WA_PARTS).filter(([k])=>can(k.slice(3))&&(admin||k!=='wa_docs')).map(([k,name])=>({key:k.slice(3),name,actions:INS_ACTIONS.filter(a=>can(k.slice(3),a))}))
 const part=q.part
 waCheck_(Object.prototype.hasOwnProperty.call(WA_PARTS,'wa_'+part))
 need(part)
 if(mode==='stats'){
 waCheck_(['dashboard','analytics','gateway'].includes(part))
 const g=waFind_('Gateway','local')||{},counts={},times=[]
 const from=Number(q.from)||0,to=Number(q.to)||now
 for(const j of waRows_('Queue')){
 if(j.created<from||j.created>to||q.filter&&![j.event,j.actor,j.status,j.template,j.campaign,j.module].includes(q.filter))continue
 for(const k of [j.status,j.direction==='IN'?'Incoming':j.actor==='SYSTEM'?'Automatic':'Manual',j.direction==='IN'&&!j.seen?'Unread':null])if(k)counts[k]=(counts[k]||0)+1
 if(j.sent)times.push((j.sent-j.created)/1000)
 }
 return {g,counts,window:[s.start,s.end],hour:Number(fmt_('H')),paused:s.paused,online:now-g.heartbeat<Math.max(120000,s.poll*3000),average:times.length?Math.round(times.reduce((a,b)=>a+b,0)/times.length):null}
 }
 if(mode==='control'){
 need('gateway','settings');waCheck_(['pause','resume','restart'].includes(q.command))
 if(q.command==='restart')waPut_('Gateway',{...waFind_('Gateway','local'),id:'local',restart:waId_()})
 else waPut_('Settings',{...s,paused:q.command==='pause'})
 log(q.command);return true
 }
 if(mode==='settings'){
 need('settings')
 if(q.save){
 need('settings','settings')
 const {approval,start,end,language,poll,attempts}=q
 waCheck_(['existing','admin','recommend'].includes(approval)&&['en','hi'].includes(language)&&[start,end,poll,attempts].every(Number.isInteger)&&start>=0&&end>start&&end<=24&&poll>=5&&poll<=300&&attempts>=1&&attempts<=8,'Review settings')
 log('Settings changed');return waPut_('Settings',{...s,approval,start,end,language,poll,attempts,midnightBirthdays:q.midnightBirthdays===true})
 }
 return s
 }
 if(mode==='audit'){need('audit');return page(waRows_('Audit').slice().reverse())}
 if(mode==='snippet'){
 need('templates','update')
 const name=insText_(q.name,'template title',65),body=insText_(q.body,'message',1000)
 waCheck_(!/{{|}}/.test(body),'Quick replies must contain final text')
 need('templates','finalize')
 const event='CUSTOM.'+hmac_(name).slice(0,22),lang=q.lang==='hi'?'hi':'en'
 const version=1+waRows_('Templates').filter(x=>x.event===event&&x.lang===lang).length
 const row={id:event+'.'+lang+'.'+version,name,body,lang,event,version,enabled:!q.archive,published:true,actor}
 waPut_('Templates',row);log(q.archive?'Archived reply':'Published reply',row.id);return true
 }
 if(mode==='replies'){
 need('send','create')
 const latest=new Map()
 for(const x of waRows_('Templates'))if(x.name&&x.published)latest.set(x.event+x.lang,x)
 return [...latest.values()].filter(x=>x.enabled).map(({name,body,lang,id})=>({name,body,lang,id}))
 }
 if(mode==='templates'||mode==='template'){
 need('templates')
 const defaults=waDefaults_()
 if(mode==='templates')return {defaults,vars:Object.fromEntries(Object.keys(defaults).map(k=>[k,waVars_(k)])),versions:waRows_('Templates').reverse()}
 need('templates','update')
 const {event,lang,published,enabled,delay}=q,body=insText_(q.body,'message',1000)
 waCheck_(Object.prototype.hasOwnProperty.call(defaults,event)&&['hi','en'].includes(lang)&&typeof published==='boolean'&&typeof enabled==='boolean'&&Number.isInteger(delay)&&delay>=0&&delay<=10080)
 if(published)need('templates','finalize')
 const prev=waRows_('Templates').filter(t=>t.event===event&&t.lang===lang&&t.published).pop()
 if(published&&enabled!==!!prev?.enabled)need('rules','settings')
 waRender_(body,Object.fromEntries(waVars_(event).map(k=>[k,'x'])))
 const version=1+waRows_('Templates').filter(x=>x.event===event&&x.lang===lang).length
 const row={id:event+'.'+lang+'.'+version,event,lang,version,body,published,enabled,delay,actor}
 waPut_('Templates',row);log(published?'Published':'Draft',row.id);return true
 }
 if(mode==='directory'){
 need('contacts','settings');insNeedAdmin_(u)
 return page(users_().filter(x=>x.Active==='TRUE'&&waPhone_(x.Phone)&&[x.UserID,x.FullName,x.Class_Or_Dept].join(' ').toLowerCase().includes(String(q.search||'').toLowerCase())).map(x=>({id:x.UserID,name:x.FullName,staff:insStaff_(x),cls:x.Class_Or_Dept,phone:waPhone_(x.Phone)})))
 }
 if(mode==='verify'){
 need('contacts','settings');insNeedAdmin_(u)
 const proof=insText_(q.proof,'evidence reference',100)
 let c=find('Contacts')
 if(q.user){
 const x=users_().find(x=>x.UserID===q.user&&x.Active==='TRUE')
 waCheck_(x&&waPhone_(x.Phone)&&waPhone_(x.Phone)===q.phone,'Phone changed')
 waCheck_(!q.birthday||validDate_(q.birthday)&&q.birthday<=fmt_('yyyy-MM-dd'),'Check birth date')
 c={id:'U.'+x.UserID,birthday:insStaff_(x)?q.birthday||waFind_('Contacts','U.'+x.UserID)?.birthday||'':'',entity:x.UserID,phone:q.phone,type:'user',lang:q.lang==='hi'?'hi':'en'}
 }
 waCheck_(c&&c.phone===q.phone)
 const scope=c.type==='application'?'admission':'school'
 waPut_('Contacts',{...c,verified:q.yes===true,verifiedAt:insNow_(),by:actor})
 waConsent_(c,scope,q.yes===true,actor,proof);return true
 }
 const contacts=waRows_('Contacts')
 const visible=(c,m=part)=>waVisible_(u,c,'wa_'+m)
 function allowedChat(phone){
 const all=contacts.filter(c=>c.phone===phone)
 return admin||all.length&&all.every(c=>visible(c,'chats'))&&waFind_('Conversations',phone.slice(1))?.assigned===actor
 }
 if(mode==='contacts'){
 waCheck_(['contacts','bulk','send','announcements','docs','schedule','chats'].includes(part))
 const directory=new Map(users_().map(x=>[x.UserID,x]))
 const apps=new Map(insRows_('Admission_Requests').map(x=>[x.number,x]))
 return page(contacts.filter(c=>visible(c)&&(part==='contacts'||c.type==='user')&&(part!=='chats'||allowedChat(c.phone))).map(c=>{
 const x=directory.get(c.entity),a=apps.get(c.ref)
 return {id:c.id,name:x?.FullName||a?.data?.name||c.ref,cls:x?.Class_Or_Dept||a?.cls,ref:c.ref,phone:c.phone,verified:c.verified,eligible:!!waValid_(c,c.ref?'admission':'school')}
 }).filter(x=>[x.name,x.cls,x.ref,x.phone,x.id].join(' ').toLowerCase().includes(String(q.search||'').toLowerCase())))
 }
 if(mode==='chats'){
 need('chats')
 const by=new Map()
 for(const j of waRows_('Queue').slice().reverse()){
 if(!allowedChat(j.phone)||j.direction==='OUT'&&!admin&&(!j.cid||!visible(waFind_('Contacts',j.cid),'chats')))continue
 const key=j.phone
 if(!by.has(key)){
 const conv=waFind_('Conversations',key.slice(1))
 const names=contacts.filter(c=>c.phone===key).map(c=>c.entity)
 by.set(key,{phone:key,assigned:conv?.assigned,archived:conv?.archived,refs:names,unread:0,last:j.created})
 }
 if(j.direction==='IN'&&!j.seen)by.get(key).unread++
 }
 return page([...by.values()].filter(x=>[x.phone,...x.refs].join(' ').toLowerCase().includes(String(q.search||'').toLowerCase())))
 }
 if(mode==='reply'){
 need('chats','update');need('send','create')
 const phone=waPhone_(q.phone)
 waCheck_(allowedChat(phone)&&/^[a-f0-9-]{36}$/.test(q.request))
 const c=contacts.find(x=>x.phone===phone&&visible(x,'send')&&waValid_(x,x.type==='application'?'admission':'school'))
 waCheck_(c,'Verify the recipient and consent first')
 const text=insText_(q.text,'reply',1000)
 waCheck_(!/{{|}}/.test(text))
 waAdd_({id:q.request,cid:c.id,phone,text,actor,scope:c.type==='application'?'admission':'school',module:'wa_send',event:'REPLY'})
 return true
 }
 if(mode==='conversation'){
 need('chats','update');waCheck_(q.phone&&waPhone_(q.phone)===q.phone&&allowedChat(q.phone))
 const key=q.phone.slice(1),old=waFind_('Conversations',key)||{id:key}
 if(q.note)insWrite_('WA_Queue',{id:waId_(),phone:q.phone,direction:'NOTE',event:'Internal note',actor,text:insText_(q.note,'note',1000),status:'PRIVATE',created:now})
 else if(q.read){for(const j of waRows_('Queue').filter(j=>j.phone===q.phone&&j.direction==='IN'&&!j.seen).slice(-40))waPut_('Queue',{...j,seen:actor})}
 else{
 insNeedAdmin_(u)
 waCheck_(!q.assigned||users_().some(x=>x.UserID===q.assigned&&x.Active==='TRUE'&&insAllowed_(x,'wa_chats')),'Choose an authorized account')
 waPut_('Conversations',{...old,assigned:q.assigned||'',archived:!!q.archived})
 }
 log('Conversation updated',key);return true
 }
 if(mode==='messages'){
 waCheck_(['chats','history','failed','queue','schedule','docs','announcements','bulk'].includes(part))
 if(part==='chats')waCheck_(allowedChat(q.phone))
 return page(waRows_('Queue').slice().reverse().filter(j=>{
 if(part==='chats')return j.phone===q.phone
 if(!admin&&j.actor!==actor)return false
 if(part==='history')return j.direction==='OUT'&&(admin||visible(waFind_('Contacts',j.cid)))
 if(part==='docs')return !!j.doc
 if(part==='schedule')return j.scheduled&&waPending_(j)&&(admin||visible(waFind_('Contacts',j.cid)))
 if(part==='failed')return ['UNKNOWN','FAILED'].includes(j.status)
 if(part==='queue')return waPending_(j)
 return !!j.campaign
 }).map(({id,event,phone,text,actor,created,status,error,at,doc,direction,campaign,template})=>({id,event,phone,text,actor,created,status,error,at,doc:!!doc,direction,campaign,template})))
 }
 if(mode==='pdf'){
 need('docs','print');insNeedAdmin_(u)
 const j=find('Queue'),d=waFind_('Documents',j?.doc)
 waCheck_(d?.file&&(j.direction==='IN'?can('chats'):d.cid===j.cid),'PDF unavailable')
 if(['MARKSHEET','EXAM_ADMIT'].includes(d.type))waCheck_(insExamAllowed_(u,d.type==='MARKSHEET'?'marksheet.print':'admit.print'))
 if(['ID_CARD','STUDENT_ID_READY'].includes(d.type))insRequire_(u,'cards','print')
 if(d.type==='PAYSLIP')insRequire_(u,'payroll','print')
 if(d.type==='ATTENDANCE')insRequire_(u,'reports','print')
 if(d.type.startsWith('ADMISSION')||d.type==='ADMIT_CARD_READY'){insRequire_(u,'admission','print');waCheck_(perms_(u).can_view_sensitive_students===true||insIsDeveloper_(u))}
 log('File opened');return {mime:d.mime||'application/pdf',data:waRead_(d)}
 }
 if(mode==='campaignCancel'){
 need('queue','delete');need('announcements','update')
 waCheck_(id&&find('Campaigns'))
 for(const j of waRows_('Queue').filter(j=>j.campaign===id&&waPending_(j)&&!j.started))waPut_('Queue',{...j,status:'CANCELLED'})
 log('Campaign stopped');return true
 }
 if(mode==='action'){
 const j=find('Queue')
 waCheck_(j&&j.direction==='OUT')
 if(q.command==='cancel'){
 need('queue','delete');waCheck_(waPending_(j)&&!j.started);waPut_('Queue',{...j,status:'CANCELLED'})
 }else{
 need('failed','update')
 if(q.command==='retry'){waCheck_(j.status==='FAILED'&&j.text&&!j.started&&waValid_(waFind_('Contacts',j.cid),j.scope,j.decision),'Verify recipient and consent first');waPut_('Queue',{...j,status:'QUEUED',attempts:0,at:now,error:'',lease:'',previousAttempt:{at:j.updatedAt,error:j.error||''}})}
 else{need('failed','finalize');waCheck_(j.status==='UNKNOWN'&&['confirmed','unsent'].includes(q.command))
 waPut_('Queue',{...j,status:q.command==='confirmed'?'SENT':'FAILED',started:false,lease:'',proof:insText_(q.proof,'confirmation evidence',100),error:''})}
 }
 log(q.command);return true
 }
 if(mode==='drafts'){
 need('send','create')
 if(q.save){
 const text=insText_(q.text,'draft',1000)
 waPut_('Settings',{id:'draft.'+actor,text,actor});log('Saved draft');return true
 }
 return waFind_('Settings','draft.'+actor)?.text||''
 }
 if(mode==='reports'){
 need('docs','create')
 const academic=['MARKSHEET','EXAM_ADMIT'].includes(q.kind),identity=q.kind==='ID_CARD',salary=q.kind==='PAYSLIP'
 if(!admin)waCheck_(!academic&&!salary&&q.ids?.length===1&&q.ids[0]==='U.'+u.UserID)
 waCheck_((academic||identity||salary||q.kind==='ATTENDANCE')&&/^\d{4}-(0[1-9]|1[0-2])$/.test(q.month)&&/^[a-f0-9-]{36}$/.test(q.request)&&Array.isArray(q.ids)&&q.ids.length&&q.ids.length<=10,'Select a month and up to 10 recipients')
 if(!academic)insRequire_(u,identity?'cards':salary?'payroll':'reports','print')
 if(q.ids.length>1)need('bulk','create')
 const list=[],records=[]
 const text=insText_(q.text,'caption',900)
 waCheck_(!/{{|}}/.test(text))
 for(const cid of new Set(q.ids)){
 const c=contacts.find(x=>x.id===cid&&x.type==='user')
 waCheck_(waValid_(c,'school'),'Check verified recipients')
 const person=users_().find(x=>x.UserID===c.entity)
 let snapshot,ref
 if(academic){
 const perm=q.kind==='MARKSHEET'?'marksheet.print':'admit.print'
 waCheck_(admin&&insExamAllowed_(u,perm)&&person.Role==='STUDENT')
 const ctx={examId:q.examId,section:q.section||'',classId:q.classId,studentId:c.entity}
 const out=ex3StudentPrint_(u,ctx,perm)
 waCheck_(out.publication||out.schedule?.length,'Publish results or the exam timetable first')
 snapshot={academic:out};ref=out.publication?.id||q.examId+'.'+c.entity
 }else if(identity){
 snapshot={identity:identity322_(person)}
 ref='ID.'+person.UserID+'.'+currentSession_()
 }else if(salary){
 waCheck_(insStaff_(person)&&users_().filter(x=>x.Active==='TRUE'&&waPhone_(x.Phone)===c.phone).length===1,'Payslips require a unique staff phone')
 const f=insPayrollCurrent_(person,q.month)
 waCheck_(f?.status==='FINALIZED','Finalized payroll required')
 snapshot={salary:{person:f.person,school:f.school,month:f.month,final:insPublic_(f)}}
 ref=f.id
 }else{
 snapshot={report:report_(u,{month:q.month,userId:c.entity,officialPrint:true})}
 ref='attendance.'+c.entity+'.'+q.month
 }
 const version=hmac_(JSON.stringify(snapshot))
 list.push([c.id,person.FullName,c.phone,ref,version])
 records.push({snapshot,version,ref,c})
 }
 if(!q.commit)return list
 waCheck_(JSON.stringify(q.list)===JSON.stringify(list),'Source or recipient changed. Preview again.')
 for(const {snapshot,version,ref,c} of records){
 const doc=q.kind+'.'+version+'.'+c.id,mid=q.request+'.'+c.id
 if(waFind_('Queue',mid))continue
 if(!waFind_('Documents',doc)){
 const file=waFolder_().createFile(Utilities.newBlob(JSON.stringify(snapshot),'application/json',waId_()+'.json'))
 waPut_('Documents',{id:doc,cid:c.id,ref,version,type:q.kind,snapshot:file.getId(),snapshotHash:hmac_(JSON.stringify(snapshot))})
 }
 waCheck_(waFind_('Documents',doc).cid===c.id)
 waAdd_({id:mid,module:'wa_docs',scope:'school',actor,cid:c.id,phone:c.phone,event:q.kind,...(academic?{context:{examId:q.examId,classId:q.classId,section:q.section||''},publication:snapshot.academic.publication?.id,scheduleHash:hmac_(JSON.stringify(snapshot.academic.schedule||[]))}:{}),doc,text,multiple:list.length>1})
 }
 return true
 }
 if(mode==='notices'){
 need('announcements','create')
 return insRows_('School_Notices').filter(n=>!n.closed&&n.end>=fmt_('yyyy-MM-dd')&&insAllowed_(u,n.kind,'finalize')).map(n=>({id:n.id,title:n.title,message:n.message,start:n.start,end:n.end}))
 }
 if(mode==='compose'){
 waCheck_(['send','schedule','docs','bulk','announcements'].includes(part));need(part,'create')
 const bulk=['bulk','announcements'].includes(part)
 if(!bulk)need('send','create')
 let text=insText_(q.text,'message',1000),at=q.at||now,expires=q.expires||0
 if(q.notice){
 need('announcements','create')
 const n=insGet_('School_Notices',q.notice)
 waCheck_(part==='announcements'&&n&&!n.closed&&insAllowed_(u,n.kind,'finalize')&&text===[n.title,n.message].filter(Boolean).join('\n'),'Select an active notice again')
 at=Math.max(at,Date.parse(n.start+'T00:00:00+05:30'))
 expires=Math.min(expires||Infinity,Date.parse(n.end+'T23:59:59+05:30'))
 if(at>now)need('schedule','create')
 }
 waCheck_(!/{{|}}/.test(text)&&Number.isSafeInteger(at)&&(!expires||Number.isSafeInteger(expires)&&expires>at)&&Array.isArray(q.ids)&&q.ids.length&&q.ids.length<=(bulk?40:1)&&/^[a-f0-9-]{36}$/.test(q.request),'Check recipient, date and message')
 if(q.at)need('schedule','create')
 if(q.pdf){need('docs','create');waCheck_(!bulk&&admin&&q.confirm===true,'Verify document ownership')}
 const phones=new Set(),ok=[]
 let duplicate=0
 for(const cid of q.ids){
 const c=contacts.find(x=>x.id===cid)
 waCheck_(c?.type==='user'&&visible(c)&&(bulk||visible(c,'send')))
 if(!waValid_(c,'school'))continue
 if(phones.has(c.phone)){duplicate++;continue}
 phones.add(c.phone);ok.push(c)
 }
 const list=ok.map(c=>[c.id,c.phone])
 if(!q.commit)return {list,duplicate,excluded:q.ids.length-ok.length-duplicate}
 waCheck_(ok.length&&JSON.stringify(list)===JSON.stringify(q.list),'Recipient list changed, please review')
 const campaign=bulk?q.request:''
 if(bulk&&!waFind_('Campaigns',campaign))waPut_('Campaigns',{id:campaign,actor,count:ok.length,at})
 for(const c of ok){
 const mid=q.request+'.'+c.id
 if(waFind_('Queue',mid))continue
 if(q.pdf)waPdf_({id:mid,cid:c.id,ref:insText_(q.ref,'document number and version',100),version:1,type:'DOCUMENT'},q.pdf)
 waAdd_({id:mid,cid:c.id,phone:c.phone,text,actor,scope:'school',module:'wa_'+part,scheduled:!!q.at||at>now,notice:q.notice||'',at,expires,campaign,doc:q.pdf?mid:'',event:bulk?'ANNOUNCEMENT':'MANUAL'})
 }
 return {count:ok.length}
 }
 throw Error('Choose a communication action')
}

// Run from the owner editor BEFORE any gateway is reconnected to a restored spreadsheet.
// Repeat until the returned remaining count is zero. Unknown jobs require human evidence.
function quarantineRestoredCommunication_(){
 const lock=LockService.getScriptLock()
 lock.waitLock(20000)
 try{
 requestRows=new Map()
 props_().deleteProperty('WA_SECRET')
 waPut_('Settings',{...waSettings_(),paused:true})
 const pending=waRows_('Queue').filter(waPending_)
 for(const j of pending.slice(0,25)){
 insWrite_('WA_Queue',{...j,lease:'',started:false,status:'UNKNOWN',error:'Backup restored. Verify in WhatsApp before reconciliation.'})
 }
 waLog_('OWNER','Restore quarantine',String(Math.min(pending.length,25)))
 return {remaining:Math.max(0,pending.length-25)}
 }finally{requestRows=null;lock.releaseLock()}
}

// Shared API clients never receive a gateway credential, phone directory or Drive access.
function waProjectConfig_(name){
 if(!/^[a-z][a-z0-9_-]{1,31}$/.test(name))return null
 try{
  const cfg=JSON.parse(props_().getProperty('WA_PROJECT_'+name)||'null')
  return cfg?.enabled===true&&/^[0-9a-f]{64}$/.test(cfg.key)&&typeof cfg.owner==='string'&&Array.isArray(cfg.users)&&cfg.users.length>0?cfg:null
 }catch{return null}
}
function waProjectAllowed_(j){
 const cfg=waProjectConfig_(j.project)
 return !!cfg&&cfg.owner===j.actor&&cfg.users.includes(j.cid.slice(2))&&j.cid.startsWith('U.')&&(!j.doc||cfg.pdf===true)&&j.binding===hmac_(cfg.key)
}
function waProjectEndpoint_(env){
 const lock=LockService.getScriptLock()
 let locked=false
 const fail=code=>json_({ok:false,code})
 try{
  const {project,payload,mac}=env
  if(typeof project!=='string'||typeof payload!=='string'||payload.length>1950000||typeof mac!=='string'||mac.length!==44)return fail('DENIED')
  const cfg=waProjectConfig_(project)
  if(!cfg)return fail('DENIED')
  const signature=Utilities.base64Encode(Utilities.computeHmacSha256Signature('waProjectV1\n'+project+'\n'+payload,cfg.key,Utilities.Charset.UTF_8))
  let diff=0
  for(let i=0;i<44;i++)diff|=signature.charCodeAt(i)^mac.charCodeAt(i)
  if(diff)return fail('DENIED')
  const q=JSON.parse(payload)
  if(!Number.isSafeInteger(q.ts)||Math.abs(Date.now()-q.ts)>90000||typeof q.nonce!=='string'||! /^[a-f0-9]{32}$/.test(q.nonce))return fail('EXPIRED')
  if(!lock.tryLock(6000))return fail('BUSY')
  locked=true;requestRows=new Map()
  const props=props_(),now=Date.now()
  if(JSON.stringify(cfg)!==JSON.stringify(waProjectConfig_(project))||Math.abs(now-q.ts)>90000)return fail('DENIED')
  const key='WA_USAGE_'+project,usage=JSON.parse(props.getProperty(key)||'[]').filter(x=>x[0]>now-185000)
  if(usage.some(x=>x[1]===q.nonce))return fail('REPLAY')
  if(usage.filter(x=>x[0]>now-60000).length>=15)return fail('RATE_LIMIT')
  usage.push([now,q.nonce]);props.setProperty(key,JSON.stringify(usage))
  const rel=insRelease_(),owner=users_().find(x=>x.UserID===cfg.owner&&x.Active==='TRUE'&&['ADMIN','SUPER_ADMIN','TEACHER','EMPLOYEE'].includes(x.Role))
  if(!owner||!props.getProperty('WA_INSTALLED')||!rel.communication||!rel.wa_send)return fail('DISABLED')
  const actor=insEffectiveActor_(owner)
  if(insDisplayOnly_(actor)||!insAllowed_(actor,'wa_send','create'))return fail('DENIED')
  const settings=waSettings_()
  if(q.op==='health'){
   const g=waFind_('Gateway','local')
   return json_({ok:true,state:g&&now-g.heartbeat<180000?g.state:'NO_RECENT_HEARTBEAT',paused:settings.paused||!rel.wa_gateway||planReadOnly319_()})
  }
  if(typeof q.id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(q.id))return fail('INVALID_ID')
  const id='API.'+project+'.'+q.id,old=waFind_('Queue',id)
  const status=j=>json_({ok:true,id:q.id,status:j.status,created:j.created,sent:j.sent||null,delivered:j.delivered||null,read:j.read||null})
  if(old&&(!waProjectAllowed_(old)||old.project!==project))return fail('DENIED')
  if(q.op==='status')return old?status(old):fail('NOT_FOUND')
  if(q.op!=='send'||typeof q.userId!=='string'||!cfg.users.includes(q.userId))return fail('DENIED')
  if(typeof q.text!=='string'||!q.text.trim()||q.text.length>1000||/{{|}}/.test(q.text))return fail('INVALID_TEXT')
  const cid='U.'+q.userId,doc=q.pdf===undefined?'':id
  if(doc&&(cfg.pdf!==true||!rel.wa_docs||!insAllowed_(actor,'wa_docs','create')||typeof q.pdf!=='string'||q.pdf.length>1900000||!q.pdf.startsWith('JVBER')))return fail('PDF_DENIED')
  const fingerprint=hmac_(JSON.stringify([cid,q.text,q.pdf||'']))
  if(old)return old.fingerprint===fingerprint?status(old):fail('ID_CONFLICT')
  if(settings.paused||!rel.wa_gateway||planReadOnly319_())return fail('PAUSED')
  const contact=waFind_('Contacts',cid)
  if(!contact||contact.type!=='user'||contact.entity!==q.userId||!waValid_(contact,'school')||!waVisible_(actor,contact,'wa_send')||doc&&!waVisible_(actor,contact,'wa_docs'))return fail('RECIPIENT_UNAVAILABLE')
  if(doc){
   const prev=waFind_('Documents',doc)
   if(prev&&(prev.cid!==cid||prev.fingerprint!==fingerprint))return fail('ID_CONFLICT')
   if(!prev)waPdf_({id:doc,cid,ref:id,version:1,type:'PROJECT_PDF',fingerprint},q.pdf)
  }
  waAdd_({id,project,binding:hmac_(cfg.key),fingerprint,cid,scope:'school',phone:contact.phone,text:q.text,doc,actor:cfg.owner,module:'wa_send',event:'PROJECT_MESSAGE',expires:now+86400000})
  SpreadsheetApp.flush()
  return status(waFind_('Queue',id))
 }catch{return fail('CHECK_STATUS')}
 finally{if(locked){try{SpreadsheetApp.flush()}finally{requestRows=null;lock.releaseLock()}}}
}
