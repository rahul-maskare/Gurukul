// Private helpers. All writes are serialized by the main router or the trigger.
function wingCheck_(v){
 try{
  const rows=JSON.parse(v),seen=new Set(),names=new Set(),active=activeClasses_()
  if(!Array.isArray(rows)||rows.length>30||v.length>12000)return false
  for(const w of rows){
   if(typeof w.name!=='string'||!w.name.trim()||w.name.length>60||names.has(w.name.trim().toLowerCase())||!Array.isArray(w.classes)||!Number.isInteger(w.start)||w.start<1||w.start>999999999)return false
   names.add(w.name.trim().toLowerCase())
   for(const c of w.classes){if(!active.includes(c)||seen.has(c))return false;seen.add(c)}
  }
  return true
 }catch(_){return false}
}
function wingNext_(records,cls,config){
 const groups=JSON.parse(config.ROLL_WINGS||'[]'),w=groups.find(g=>g.classes.includes(cls))
 if(!w)return null
 const clsById=new Map(users_().filter(x=>x.Role==='STUDENT').map(x=>[x.UserID,x.Class_Or_Dept]))
 const used=new Set(records.map(x=>Number(x.Roll)))
 let n=w.start
 for(const x of records)if(w.classes.includes(clsById.get(admissionStudentId_(x))||x.Class)&&/^\d+$/.test(x.Roll))n=Math.max(n,Number(x.Roll)+1)
 while(used.has(n))n++
 if(!Number.isSafeInteger(n))throw Error('Check roll settings')
 return String(n)
}
function staffCard322_(u,internal){
 if(!internal)insRequire_(u,'cards','print')
 if(insDisplayOnly_(u)||!['ADMIN','TEACHER','EMPLOYEE'].includes(u.Role)||u.UserID==='DEVELOPER')throw Error('Staff account required')
 const c=config_(),b=schoolInfo_(c)
 return {schoolInfo:{...b,session:currentSession_(),udiseCode:b.dise,signatureUrl:c.ID_CARD_SIGNATURE_URL||'',signatureLabel:'Principal / Headmaster'},students:[{staff:true,id:u.UserID,name:u.FullName,role:u.Role,department:u.Class_Or_Dept,mobile:u.Phone,photoUrl:staffPhotoValue_(u)}]}
}
function expireBackups322_(){
 const now=new Date(),d=now.getUTCDate()
 now.setUTCDate(1);now.setUTCMonth(now.getUTCMonth()-1)
 now.setUTCDate(Math.min(d,new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,0)).getUTCDate()))
 const dirs=folder_('Backups').getFolders()
 while(dirs.hasNext()){
  const f=dirs.next()
  if(!/^(Daily|Weekly|Monthly) \d{4}-\d\d-\d\d \d{4}$/.test(f.getName())||f.getDateCreated()>=now||f.getFolders().hasNext())continue
  const files=f.getFiles();let ok=true
  while(files.hasNext()){const file=files.next();if(file.getMimeType()!==MimeType.GOOGLE_SHEETS||file.getDateCreated()>=now){ok=false;break}}
  if(ok)f.setTrashed(true)
 }
}
function kiosk322_(e){
 const p=props_(),key=p.getProperty('KIOSK_SECRET'),raw=e.payload
 waCheck_(/^[a-f0-9]{64}$/.test(key||'')&&typeof raw==='string'&&raw.length<600&&typeof e.mac==='string')
 const mac=Utilities.base64Encode(Utilities.computeHmacSha256Signature(raw,key,Utilities.Charset.UTF_8))
 let diff=e.mac.length^mac.length
 for(let i=0;i<mac.length;i++)diff|=mac.charCodeAt(i)^e.mac.charCodeAt(i)
 waCheck_(!diff)
 const q=JSON.parse(raw),lock=LockService.getScriptLock()
 lock.waitLock(15000)
 try{
  requestRows=new Map()
  waCheck_(p.getProperty('KIOSK_SECRET')===key&&Number.isSafeInteger(q.ts)&&Math.abs(Date.now()-q.ts)<60000&&q.ts>Number(p.getProperty('KIOSK_LAST')||0))
  p.setProperty('KIOSK_LAST',String(q.ts))
  waCheck_(/^[a-f0-9]{64}$/.test(q.device)&&JSON.parse(p.getProperty('KIOSK_DEVICES')||'[]').includes(q.device)&&['checkin','checkout'].includes(q.action))
  const user=users_().find(x=>x.UserID===q.id&&x.Active==='TRUE'&&['TEACHER','EMPLOYEE'].includes(x.Role))
  waCheck_(user&&!planReadOnly319_())
  const u=insEffectiveActor_(user),req={action:q.action}
  guard319_(u,req);insGateRoute_(u,req);enforceAction_(u,req)
  const shift=arrival318_(u,fmt_('yyyy-MM-dd'))?.shift,t=minute318_(fmt_('HH:mm'))
  waCheck_(shift&&t>=minute318_(shift.open)&&(q.action==='checkin'?t<minute318_(shift.finish):t>=minute318_(shift.finish)&&t<=minute318_(shift.finish)+30))
  const proof={mode:'School PC '+q.device.slice(0,12),distance:null}
  const result=(q.action==='checkin'?checkin_:checkout_)(u,{},proof)
  const k='PC_'+q.device,recent=JSON.parse(p.getProperty(k)||'[]').filter(x=>x.at>Date.now()-300000)
  recent.push({id:q.id,at:Date.now()});p.setProperty(k,JSON.stringify(recent.slice(-10)))
  if(new Set(recent.map(x=>x.id)).size>=3){
   for(const a of users_().filter(x=>x.Role==='ADMIN'&&x.Active==='TRUE')){
    save_('Intelligence_Alerts',HEAD.Intelligence_Alerts,{Timestamp:insNow_(),UserID:a.UserID,AlertType:'KIOSK',Severity:'HIGH',Description:proof.mode+' marked multiple staff in five minutes',Resolved:'FALSE'})
    waSafe_(()=>staffEvent322_('KIOSK_ALERT',a,{},q.device+'.'+Math.floor(Date.now()/300000)))
   }
  }
  return json_({ok:true,message:result.message})
 }finally{requestRows=null;lock.releaseLock()}
}
function staffEvent322_(event,user,extra,key){
 const c=waFind_('Contacts','U.'+user.UserID)
 if(!c||!waValid_(c,'school'))return
 return waAuto_(event,c,{...waSchool_(schoolInfo_()),name:user.FullName,date:fmt_('yyyy-MM-dd'),time:fmt_('HH:mm'),...extra},c.id+'.'+key)
}
function reviewAlert322_(r){
 const owner=r.waAdminFinal?'':assign319_(r,deskReviewers_(r.cls)).owner
 for(const x of users_().filter(x=>x.Active==='TRUE'&&(owner?x.UserID===owner:x.Role==='ADMIN')))
  staffEvent322_('REVIEW_NEEDED',x,{reviewId:r.id,applicationNumber:r.number,appliedClass:r.cls},r.number)
}
function parentEvent322_(r,event){
 if(!r.waConsent)return
 const c=waFind_('Contacts','A.'+r.number)
 if(c)waAuto_(event,c,{...waSchool_(schoolInfo_()),applicationNumber:r.number,appliedClass:r.cls,parentName:r.data.father||r.data.mother,studentName:r.data.name},r.number+'.'+(r.revision||0))
}
function installCampusTimer_(){
 if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='campusTimer_'))ScriptApp.newTrigger('campusTimer_').timeBased().everyMinutes(5).create()
}
function campusTimer_(){
 const lock=LockService.getScriptLock()
 if(!lock.tryLock(1000))return
 try{
  requestRows=new Map()
  const p=props_(),day=fmt_('yyyy-MM-dd'),t=minute318_(fmt_('HH:mm'))
  if(t<5||!p.getProperty('WA_INSTALLED')||planReadOnly319_())return
  const rel=insRelease_()
  if(!rel.communication||!rel.wa_rules)return
  const birthday=p.getProperty('BIRTHDAY_RUN')!==day
  const rules=rel.attendance&&rel.arrival_rules?insRows_('Arrival_Rules').filter(r=>!r.stopped&&r.start<=day&&(!r.end||day<=r.end)&&r.shift&&minute318_(r.shift.begin)+30<=t&&t<minute318_(r.shift.finish)):[]
  if(!birthday&&!rules.length)return
  const people=users_().filter(x=>x.Active==='TRUE')
  if(birthday){
   const profiles=new Map()
   for(const x of rows_('Directory|Student_Admission',ADMISSION_FIELDS)){
    const id=admissionStudentId_(x)
    if(!profiles.has(id)||id===x.ID)profiles.set(id,x.DOB)
   }
   for(const x of people)if(String(profiles.get(x.UserID)||x.DOB||waFind_('Contacts','U.'+x.UserID)?.birthday||'').slice(5)===day.slice(5))staffEvent322_('BIRTHDAY',x,{},day)
   p.setProperty('BIRTHDAY_RUN',day)
  }
  if(!rules.length||fmt_('u')==='7'||rows_('Holidays').some(x=>x.Date===day))return
  const marked=new Set(rows_(monthTab_('Staff',new Date()),STAFF).filter(r=>r.Date===day&&(r.Mode||r['In Time'])).map(r=>r.UserID))
  for(const x of people)if(x.Role==='TEACHER'&&!marked.has(x.UserID)){
   const s=arrival318_(x,day)?.shift
   if(s&&minute318_(s.begin)+30<=t&&t<minute318_(s.finish))staffEvent322_('SHIFT_REMINDER',x,{shift:s.name},day)
  }
 }finally{requestRows=null;lock.releaseLock()}
}
function identity322_(u){
 let out
 if(u.Role==='STUDENT'){
  const p=studentAdmission_(u.UserID,currentSession_()),c=config_(),b=schoolInfo_(c)
  out={schoolInfo:{...b,name:c.ID_CARD_NAME||b.name,session:currentSession_(),udiseCode:b.dise,signatureUrl:c.ID_CARD_SIGNATURE_URL||'',signatureLabel:'Principal / Headmaster'},students:[{id:u.UserID,samagra:p.Samagra||u.UserID,name:u.FullName,fatherName:p.Father,motherName:p.Mother,studentClass:u.Class_Or_Dept,roll:p.Roll,dob:p.DOB,mobile:u.Phone,address:p.Address,photoUrl:centralStudentPhoto_(u,p)}]}
 }else out=staffCard322_(u,true)
 // No remote downloads from the gateway. Do not send national identifiers.
 for(const img of [out.schoolInfo.logoUrl,out.students[0].photoUrl,out.schoolInfo.signatureUrl||'data:image/png;base64,'])waCheck_(/^data:image\/(png|jpeg|webp);base64,/.test(img),'Upload a school logo, photo and any signature instead of external links')
 return out
}
