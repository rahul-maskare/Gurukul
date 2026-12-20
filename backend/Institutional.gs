/* Gurukul institutional management. Additive tables, existing secure route and lock. */
const INS_HEAD=['ID','UpdatedAt','Record_JSON'];
const INS_TABLES=['Module_Registry','User_Module_Permissions','Payroll_Policies','Salary_Structures','Payroll_Records','Responsibilities','Performance_Rules','Performance_Scores','Employee_Awards','Institution_Job_Log','Email_Delivery_Log','School_Notices','Admission_Requests','Arrival_Rules','Review_Log'];
const INS_MODULES={
 attendance:'Attendance Management',students:'Student Management',admission:'Admission Management',classes:'Class Management',cards:'ID Card Management',users:'User Management',reports:'Reports',exam:'Exam Management',marks:'Marks Management',timetable:'Timetable Management',permissions:'Module & Permission Management',settings:'School Settings',
 payroll:'Employee & Payroll Management',salary:'Salary History / My Salary',resignation:'Resignation Application',analytics:'Analytical Dashboard',tv_display:'TV Analytical Dashboard',performance:'Performance & Recognition',tasks:'Responsibilities',mail:'Bulk Email Studio',live:'Live stream',notices:'Announcements',public_results:'Public results',admission_call:'Admission call & applications',payslip:'My payslips',operations:'Operations & Setup'
};
const INS_EXAM_TABS={dashboard:'Examination dashboard',sessions:'Academic sessions',subjects:'Subjects',classes:'Class subject setup',exams:'Examination setup',syllabus:'Syllabus / papers',timetable:'Timetable',attendance:'Examination attendance',marks:'Marks entry',grading:'Grading',assessments:'Co-scholastic assessment',results:'Results',annual:'Annual results',supplementary:'Supplementary exam',merit:'Merit list',admit:'Admit cards',seating:'Seating',invigilation:'Invigilation',marksheet:'Marksheets',reports:'Examination reports',intelligence:'Academic intelligence',permissions:'Exam permissions',automation:'Exam automation',history:'Exam history'};
for(const [k,label] of Object.entries(INS_EXAM_TABS))INS_MODULES['exam_'+k]=label;
const WORK318={
 arrival_rules:['Arrival rules','attendance'],
 clock_review:['Staff time review','attendance'],
 roll_review:['Class roll completion','attendance'],
 absence_review:['Student absence follow-up','attendance'],
 routing_review:['Admission routing','admission_call'],
 records_review:['Student record checks','students'],
 duty_review:['Duty deadlines','tasks'],
 balance_review:['Salary balances','payroll']
};
for(const [id,[name]] of Object.entries(WORK318))INS_MODULES[id]=name;
const INS_NEW=[...Object.keys(WORK318),'payroll','salary','resignation','analytics','tv_display','performance','tasks','mail','live','operations','notices','public_results','admission_call','payslip'];
const INS_ACTIONS=['view','create','update','delete','print','export','finalize','settings'];
const INS_SCOPES=['own','assigned','department','selected','institution'];
const INS_REQUEST_CACHE=new WeakMap();
function insCache_(){if(!requestRows)return null;let c=INS_REQUEST_CACHE.get(requestRows);if(!c){c=new Map();INS_REQUEST_CACHE.set(requestRows,c);}return c;}
const INS_LEGACY={
 checkin:'attendance',checkout:'attendance',leave:'attendance',status:'attendance',mark:'attendance',roster:'attendance',attendanceGet:'attendance',override:'attendance',holiday:'attendance',
 studentList:'students',studentDetail:'students',studentPatch:'students',studentAdminUpdate:'students',studentCard:'cards',studentBulk:'admission',admissionGet:'admission',admissionClasses:'admission',admitStudent:'admission',promote:'classes',classManage:'classes',
 report:'reports',staffPhoto:'users',saveUser:'users',import:'users',resetDevice:'users',perms:'permissions',config:'settings',exam:'exam'
};
const insText_=(v,label,max=150,required=true)=>ex3Text_(v,label,max,required);
const insNum_=(v,label,min=0,max=100000000)=>ex3Num_(v,label,min,max);
const insDate_=(v,label)=>ex3Date_(v,label);
const insRound_=v=>Math.round((v+Number.EPSILON)*100)/100;
const insNow_=()=>new Date().toISOString();
function insRows_(table){
 if(!INS_TABLES.includes(table))throw Error('Institutional table not registered');
 const cache=insCache_();if(cache?.has(table)&&requestRows.has(table))return cache.get(table);
 const records=rows(table,INS_HEAD).filter(r=>r.ID).map(r=>{let o;try{o=JSON.parse(r.Record_JSON);}catch(_){throw Error('Invalid institutional record in '+table);}if(!o||o.id!==r.ID)throw Error('Institutional record identity mismatch');return {...o,_row:r._row};});
 if(new Set(records.map(x=>x.id)).size!==records.length)throw Error('Duplicate institutional record in '+table);
 if(cache)cache.set(table,records);return records;
}
function insWrite_(table,record){
 if(!INS_TABLES.includes(table))throw Error('Institutional table not registered');
 const { _row,...data}=record;data.updatedAt=insNow_();const j=JSON.stringify(data);
 if(j.length>45000||typeof data.id!=='string'||!data.id||/^[=+\-@]/.test(data.id))throw Error('Invalid institutional record');
 const s=sheet(table,INS_HEAD);if(s.getRange(1,1,1,3).getDisplayValues()[0].join('|')!==INS_HEAD.join('|'))throw Error('Existing sheet header conflict: '+table);const row=_row||s.getLastRow()+1;
 if(row>s.getMaxRows())s.insertRowsAfter(s.getMaxRows(),100);
 s.getRange(row,1,1,3).setNumberFormat('@').setValues([[data.id,data.updatedAt,j]]);
 if(requestRows){requestRows.delete(table);insCache_()?.delete(table);if(table==='Module_Registry')insCache_()?.delete(':release');if(table==='User_Module_Permissions')insCache_()?.delete(':grants');if(['Module_Registry','User_Module_Permissions'].includes(table))insCache_()?.delete(':access');}
 return data;
}
function insPublic_(r){if(!r)return null;const {_row,...data}=r;return data;}
function insGet_(table,id){return insRows_(table).find(r=>r.id===id);}
// Only the server builds this actor after verifying the developer credential/token.
function insIsDeveloper_(u){return !!u&&u.UserID==='DEVELOPER'&&(u.Role==='DEVELOPER'||u.AuthenticatedRole==='DEVELOPER');}
function insEffectiveActor_(u){return insIsDeveloper_(u)?{...u,Role:'ADMIN',AuthenticatedRole:'DEVELOPER'}:u;}
function insActualRole_(u){return insIsDeveloper_(u)?'DEVELOPER':u.Role;}
function insNeedAdmin_(u){if(u.Role!=='ADMIN')throw Error('Administrator only');}
function insStaff_(u){return !!u&&!['ADMIN','DEVELOPER','STUDENT','PARENT'].includes(u.Role);}
function insDeveloper_(){
 // This identity is not in the user directory and cannot be created, reset or modified by school administrators.
 const hashValue=props().getProperty('GURUKUL_DEVELOPER_HASH');
 if(!/^[a-f0-9-]{8}:[a-f0-9]{64}$/.test(String(hashValue||'')))return null;
 return {UserID:'DEVELOPER',FullName:'Developer',Role:'DEVELOPER',PasswordHash:hashValue,DeviceID:'',Active:'TRUE',Permissions_JSON:'{}'};
}
function initializeInstitutionalV4(){
 const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{for(const t of INS_TABLES){const s=sheet(t,INS_HEAD),h=s.getRange(1,1,1,3).getDisplayValues()[0];if(h.join('|')!==INS_HEAD.join('|'))throw Error('Existing sheet header conflict: '+t);}return 'Institutional tables ready; no existing records changed';}finally{lock.releaseLock();}
}
// Editor-only setup. No default password or plaintext credential in source/logs.
// The legacy property or a bound spreadsheet dialog is still supported.
function insDeveloperSetupSecret_(){
 let secret=props().getProperty('GURUKUL_DEVELOPER_SETUP_SECRET');
 if(!secret){
  let ui,answer;
  try{ui=SpreadsheetApp.getUi();answer=ui.prompt('Developer credential','Enter a unique random password of at least 24 characters from your password manager. It is not logged.',ui.ButtonSet.OK_CANCEL);}
  catch(_){throw Error('No spreadsheet dialog is available in this execution context. Use the offline Gurukul Developer Setup generator and run its one-time hashed-credential helper in the Apps Script editor, or set the temporary GURUKUL_DEVELOPER_SETUP_SECRET property.');}
  if(answer.getSelectedButton()!==ui.Button.OK)throw Error('Credential setup cancelled');
  secret=answer.getResponseText();
 }
 if(typeof secret!=='string'||secret.length<24||secret.length>256||secret.trim()!==secret||new Set(secret).size<12)throw Error('Choose a unique random password of 24–256 characters');
 return secret;
}
// Private script-editor helper. Not an API action or browser-callable endpoint.
// Only accept the existing salted digest format; credential generation stays offline.
function insApplyDeveloperHash_(digest,rotate){
 if(typeof digest!=='string'||!/^[a-f0-9]{8}:[a-f0-9]{64}$/.test(digest)||typeof rotate!=='boolean')throw Error('Invalid developer setup digest or operation');
 const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{
  const existing=insDeveloper_();
  if(rotate&&!existing)throw Error('Provision developer first');
  if(!rotate&&existing)throw Error('Developer already provisioned; use owner-only rotation');
  if(!rotate&&users().some(x=>x.UserID.toUpperCase()==='DEVELOPER'))throw Error('Reserved DEVELOPER ID conflicts with an existing user. Contact script owner.');
  if(rotate&&existing.PasswordHash===digest)throw Error('Generate a new developer credential for rotation');
  props().setProperty('GURUKUL_DEVELOPER_HASH',digest);
  props().deleteProperty('GURUKUL_DEVELOPER_SETUP_SECRET');
  return rotate?'Developer password rotated; prior developer sessions revoked':'Developer account provisioned; use the password saved from the setup generator';
 }finally{lock.releaseLock();}
}
function provisionGurukulDeveloper(){
 if(insDeveloper_())throw Error('Developer already provisioned; use owner-only rotation');
 const secret=insDeveloperSetupSecret_();
 insApplyDeveloperHash_(hash(secret),false);
 return 'Developer account provisioned; use the password you supplied';
}
function rotateGurukulDeveloper(){
 if(!insDeveloper_())throw Error('Provision developer first');
 return insApplyDeveloperHash_(hash(insDeveloperSetupSecret_()),true);
}
function insExamParent_(tab){return ['marks','results','annual','assessments','merit','marksheet','supplementary','dashboard','intelligence'].includes(tab)?'marks':['timetable','seating','invigilation'].includes(tab)?'timetable':tab==='permissions'?'permissions':tab==='reports'?'reports':'exam';}
function insParents_(id,grants=false){
 if(Object.prototype.hasOwnProperty.call(WORK318,id))return ['operations',WORK318[id][1]];
 if(id==='payslip')return ['salary'];
 if(id==='admission_call')return ['admission'];
 if(id==='public_results')return ['exam_results','exam_marksheet'];
 if(id==='marks'||id==='timetable')return ['exam'];
 if(!grants&&['analytics','tv_display','performance'].includes(id))return ['attendance'];
 if(id.startsWith('exam_'))return [...new Set(['exam',insExamParent_(id.slice(5))])];
 return [];
}
function insModuleCategory_(id){
 if(Object.prototype.hasOwnProperty.call(WORK318,id))return 'School operations';
 if(id.startsWith('exam_')||['exam','marks','timetable'].includes(id))return 'Examination & academics';
 if(['students','admission','classes','cards'].includes(id))return 'Student records';
 if(['payroll','salary','resignation','tasks','performance'].includes(id))return 'Staff & payroll';
 if(['analytics','tv_display'].includes(id))return 'Analytics';
 if(id==='attendance')return 'Attendance';
 if(id==='admission_call')return 'Student records';if(id==='payslip')return 'Staff & payroll';if(id==='public_results')return 'Examination & academics';if(id==='mail'||id==='live'||id==='notices')return 'Communication';
 return 'Administration';
}
function insStoredRelease_(){
 const records=new Map(insRows_('Module_Registry').map(r=>[r.id,r.enabled===true]));
 return Object.fromEntries(Object.keys(INS_MODULES).map(id=>[id,records.get(id)===true]));
}
function insResolveRelease_(stored){
 const result={};function active(id){if(Object.prototype.hasOwnProperty.call(result,id))return result[id];return result[id]=stored[id]===true&&insParents_(id).every(active);}
 for(const id of Object.keys(INS_MODULES))active(id);return result;
}
function insRelease_(){
 const cache=insCache_();if(cache?.has(':release'))return cache.get(':release');
 const map=insResolveRelease_(insStoredRelease_());if(cache)cache.set(':release',map);return map;
}
function insGrant_(u){const cache=insCache_();let map=cache?.get(':grants');if(!map){map=new Map(insRows_('User_Module_Permissions').map(r=>[r.id,r.modules]));if(cache)cache.set(':grants',map);}return map.get(u.UserID)||{};}
function insDisplayOnly_(u){return insStaff_(u)&&insGrant_(u).tv_display?.displayOnly===true;}
function insAvailable_(u,module){return Object.prototype.hasOwnProperty.call(INS_MODULES,module)&&(insIsDeveloper_(u)||insRelease_()[module]===true);}
function insAllowed_(u,module,action='view'){
 if(!insAvailable_(u,module)||!INS_ACTIONS.includes(action))return false;
 if(['live','tv_display'].includes(module)&&action!=='view')return false;
 if(module==='payslip'&&!['view','print'].includes(action))return false;
 if(DESK_TYPES_.includes(module)&&!['view','finalize'].includes(action))return false;
 if(Object.prototype.hasOwnProperty.call(WORK318,module)){
  if(!['view',module==='arrival_rules'?'settings':'update'].includes(action))return false;
  if(!insIsDeveloper_(u)&&(u.Role!=='ADMIN'||!insParents_(module).every(x=>insAllowed_(u,x))))return false;
 }
 if(insIsDeveloper_(u))return true;
 if(module==='payslip'&&!insAllowed_(u,'salary','view'))return false;
 if([...Object.keys(WORK318),'mail','operations','notices','public_results'].includes(module)&&u.Role!=='ADMIN')return false;
 if(insDisplayOnly_(u)&&module!=='tv_display')return false;
 if((module==='marks'||module==='timetable')&&!insAllowed_(u,'exam','view'))return false;
 if(module.startsWith('exam_')&&(!insAllowed_(u,'exam','view')||!insAllowed_(u,insExamParent_(module.slice(5)),'view')))return false;
 const g=insGrant_(u)[module];
 // Published modules are available to administrators unless the developer
 // explicitly restricts the individual admin. Everyone else needs a grant.
 if(u.Role==='ADMIN'&&!g)return true;
 return (u.Role==='ADMIN'||insStaff_(u))&&g?.enabled===true&&Array.isArray(g.actions)&&g.actions.includes('view')&&g.actions.includes(action);
}
function insAccess_(u){
 const cache=insCache_(),key=JSON.stringify([u.UserID,u.Role,insActualRole_(u)]),memo=cache?.get(':access');if(memo?.has(key))return memo.get(key);
 const modules={},capabilities={},displayOnly=insDisplayOnly_(u),developer=insIsDeveloper_(u);
 for(const key of Object.keys(INS_MODULES)){
  modules[key]=insAllowed_(u,key,'view');
  if(modules[key])capabilities[key]=INS_ACTIONS.filter(action=>insAllowed_(u,key,action));
 }
 // Never send the release catalog/status or unpublished display names to a normal user.
 const result={modules,capabilities,displayOnly,developer,security:insProtection_(),apiVersion:'3.18.0',...(developer?{released:insRelease_()}: {})};
 if(cache){const map=memo||new Map();map.set(key,result);cache.set(':access',map);}return result;
}
function insClientPerms_(u){const p=insDisplayOnly_(u)?{}:perms(u),institution=insAccess_(u);
 for(const [action,module] of Object.entries(INS_LEGACY))if(!institution.modules[module]&&!(action==='studentList'&&institution.modules.cards))p['deny_'+action]=true;
 if(!insIsDeveloper_(u)&&p.examGrant){const g=p.examGrant;p.examGrant={...g,actions:Array.isArray(g.actions)?g.actions.filter(a=>typeof a==='string'&&insExamAllowed_(u,a)):[]};}
 return {...p,institution};}
function insRequire_(u,module,action='view'){if(!insAllowed_(u,module,action))throw Error('Module is unavailable or permission is denied');}
function insLegacyPermissionModule_(key){
 const extras={can_admit_students:'admission',can_mark_student_attendance:'attendance',can_promote_students:'classes',can_edit_student_profiles:'students',can_view_sensitive_students:'students',can_print_student_cards:'cards',can_print_all_reports:'reports',MANUAL_REMOTE:'attendance'};
 return extras[key]||INS_LEGACY[key.replace(/^(?:allow_|deny_)/,'')];
}
function insLegacyPermissionVisible_(u,key){const module=insLegacyPermissionModule_(key);return !!module&&insAllowed_(u,module,'view');}
function insLegacyAction_(q){
 if(q.action==='report'&&q.officialPrint===true)return 'print';
 if(['status','roster','report','studentList','studentDetail','studentCard','admissionClasses','admissionGet','staffPhoto','attendanceGet'].includes(q.action)||q.action==='perms'&&q.load||q.action==='promote'&&q.mode!=='commit')return q.action==='studentCard'?'print':'view';
 if(q.action==='admitStudent'||q.action==='studentBulk'||q.action==='import'||q.action==='saveUser'&&q.mode==='create')return 'create';
 if(['config','perms'].includes(q.action))return 'settings';
 return 'update';
}
function insGateRoute_(u,q){
 if(insDisplayOnly_(u)&&!['session','bootstrap','institution'].includes(q.action))throw Error('Display-only account: operation not permitted');
 if(q.action==='people')return; // limited shared selector: directory redaction in insDirectory_.
 const m=q.action==='studentList'&&!insAllowed_(u,'students','view')&&insAllowed_(u,'cards','print')?'cards':INS_LEGACY[q.action];if(m){insRequire_(u,m,q.action==='exam'?'view':insLegacyAction_(q));if(q.action!=='report'&&u.Role!=='ADMIN'&&insGrant_(u)[m]){
  const wanted=q.userId||q.studentId;
  if(wanted&&q.action!=='promote'){
   const existing=users().find(x=>x.UserID===wanted);
   const target=existing||((q.action==='admitStudent'&&q.edit!==true)?{UserID:String(wanted),Role:'STUDENT',Class_Or_Dept:String(q.classes||'').trim()}:null);
   if(!insScope_(u,m,target))throw Error('Record outside authorized module scope');
  }
  if(['roster','mark'].includes(q.action)){const group=users().filter(x=>x.Role==='STUDENT'&&x.Active==='TRUE'&&x.Class_Or_Dept===q.cls);if(group.some(x=>!insScope_(u,m,x)))throw Error('Class outside authorized module scope');}
  if(q.action==='promote'&&!['assigned','institution'].includes(insGrant_(u)[m].scope))throw Error('Promotion requires assigned-class or institutional scope');
 }}
}
function insExamModule_(action){if(action.startsWith('marks.')||action.startsWith('result.')||action.startsWith('marksheet.')||action.startsWith('assessment.')||action.startsWith('annual.'))return 'marks';if(action.startsWith('timetable.')||action.startsWith('seating.'))return 'timetable';if(action.startsWith('permission.'))return 'permissions';if(action.startsWith('report.'))return 'reports';return 'exam';}
function insExamAllowed_(u,action){
 const v=action.split('.')[1],op=['view'].includes(v)?'view':v==='print'?'print':v==='export'?'export':v==='publish'?'finalize':['create','enter'].includes(v)?'create':v==='manage'?'settings':'update';
 return insAllowed_(u,'exam','view')&&insAllowed_(u,insExamModule_(action),op)&&Object.entries(EX3_TABS).some(([tab,actions])=>actions.includes(action)&&insAllowed_(u,'exam_'+tab,op));
}
// Attendance reports have their own explicit target scope. A legacy broad
// print flag is never an authorization to read an unrelated person's data.
function insReportScope_(actor){
 const g=insGrant_(actor).reports;
 const scope=actor.Role==='ADMIN'?'institution':g?.scope;
 const classSet=new Set(scope==='selected_classes'?(Array.isArray(g.selectedClasses)?g.selectedClasses:[]):scope==='assigned'?classes(actor):[]);
 const selected=new Set(Array.isArray(g?.selected)?g.selected:[]);
 const allowed=insAllowed_(actor,'reports','view')&&(actor.Role==='ADMIN'||perms(actor).deny_report!==true);
 const target=p=>{
  if(!allowed||!p||['ADMIN','PARENT','DEVELOPER'].includes(p.Role))return false;
  if(actor.Role==='ADMIN')return true;
  if(p.Active!=='TRUE')return false;
  switch(scope){
   case 'own':return p.UserID===actor.UserID;
   case 'assigned':return p.UserID===actor.UserID||p.Role==='STUDENT'&&classSet.has(p.Class_Or_Dept);
   case 'selected_classes':return p.Role==='STUDENT'&&classSet.has(p.Class_Or_Dept);
   case 'all_classes':return p.Role==='STUDENT';
   case 'selected':return selected.has(p.UserID);
   case 'department':return p.UserID===actor.UserID||insStaff_(p)&&!!actor.Class_Or_Dept&&p.Class_Or_Dept===actor.Class_Or_Dept;
   case 'institution':return true;
   default:return false;
  }
 };
 // Class grants must not reveal attendance recorded under a different class.
 const record=r=>scope==='assigned'||scope==='selected_classes'?classSet.has(r.Class):true;
 return {target,record};
}
function insDirectory_(u,dir){
 if(insDisplayOnly_(u))return {users:[],classes:[],reportUserIds:[]};
 const m=insAccess_(u).modules,staff=m.users||m.permissions||m.attendance,student=m.students||m.admission||m.classes||m.cards||m.attendance;
 const ids=new Set(dir.reportUserIds||users().filter(insReportScope_(u).target).map(p=>p.UserID));
 return {users:dir.users.filter(x=>ids.has(x.id)||(x.role==='STUDENT'?student:staff||x.id===u.UserID)).map(x=>m.users?x:{id:x.id,name:x.name,role:x.role,classes:x.classes,on:x.on}),classes:student||m.exam?dir.classes:[],reportUserIds:[...ids]};
}
function insScope_(actor,module,target){
 if(actor.Role==='ADMIN')return true;if(!target)return false;
 const g=insGrant_(actor)[module];if(!g||!g.enabled)return false;
 switch(g.scope){
  case 'own':return actor.UserID===target.UserID;
  case 'assigned':return target.Role==='STUDENT'&&classes(actor).includes(target.Class_Or_Dept)||actor.UserID===target.UserID;
  case 'department':return insStaff_(target)&&!!actor.Class_Or_Dept&&actor.Class_Or_Dept===target.Class_Or_Dept;
  case 'selected':return g.selected.includes(target.UserID);
  case 'institution':return true;
  default:return false;
 }
}
function insPerson_(x){return {id:x.UserID,name:x.FullName,role:x.Role,department:x.Class_Or_Dept||''};}
function insTarget_(u,module,id,staffOnly=false,action='view'){
 insRequire_(u,module,action);const target=users().find(x=>x.UserID===String(id||u.UserID));if(!target||staffOnly&&!insStaff_(target)||!insScope_(u,module,target))throw Error('Record outside authorized scope');return target;
}
function insEnableReportLegacy_(actor,target){
 if(target.Role==='ADMIN')return;
 const p=perms(target);if(p.deny_report!==true)return;
 delete p.deny_report;target.Permissions_JSON=JSON.stringify(p);
 save(USERS,HEAD[USERS],target);audit(actor,'REPORT_ACTION_ENABLE',target.UserID);
}
function insVisibleGrants_(u,target){return Object.fromEntries(Object.entries(insGrant_(target)).filter(([id])=>insAllowed_(u,id,'view')));}
function insSaveGrant_(u,q){
 insNeedAdmin_(u);insRequire_(u,'permissions','settings');
 const target=users().find(x=>x.UserID===q.userId&&(insStaff_(x)||insIsDeveloper_(u)&&x.Role==='ADMIN'));if(!target)throw Error('Select an authorized account');
 const targetAdmin=target.Role==='ADMIN',key=q.module;
 if(!targetAdmin&&[...Object.keys(WORK318),'mail','operations','notices','public_results'].includes(key))throw Error('This module is administrator-only');
 if(!Object.prototype.hasOwnProperty.call(INS_MODULES,key)||!insAvailable_(u,key)||!insAllowed_(u,key,'view'))throw Error('Module is unavailable or permission is denied');
 if(q.enabled!==true&&q.enabled!==false)throw Error('Choose enabled or disabled');
 const actions=ex3List_(q.actions,'actions',8);if(actions.some(a=>!INS_ACTIONS.includes(a)||!insAllowed_(u,key,a)))throw Error('Invalid or unauthorized action');if(q.enabled&&!actions.includes('view'))throw Error('View permission is required');
 if(key==='live'&&actions.some(a=>a!=='view'))throw Error('Live stream is view-only');
 if(key==='tv_display'&&(actions.some(a=>a!=='view')||typeof q.displayOnly!=='boolean'||targetAdmin&&q.displayOnly))throw Error('TV dashboard is view-only; administrators cannot be dedicated display accounts');
 const scope=q.scope,report=key==='reports';if(!INS_SCOPES.includes(scope)&&!(report&&['selected_classes','all_classes'].includes(scope)))throw Error('Invalid scope');if(targetAdmin&&scope!=='institution')throw Error('Administrator scope is institution-wide');if(!targetAdmin&&!INS_NEW.includes(key)&&!report&&scope!=='assigned')throw Error('Existing modules retain their existing role/assignment scope. Choose Assigned');
 const selectedClasses=report&&scope==='selected_classes'?ex3List_(q.selectedClasses,'selected classes',100):[];
 if(q.enabled&&scope==='selected_classes'&&(!selectedClasses.length||selectedClasses.some(c=>!activeClasses().includes(c))))throw Error('Choose at least one registered class');
 const selected=scope==='selected'?ex3List_(q.selected,'selected users',100):[];
 if(q.enabled&&scope==='selected'&&(!selected.length||selected.some(id=>!users().some(x=>x.UserID===id))))throw Error('Select valid users');
 // Existing modules retain their underlying role/action/scope checks; explicit module controls are an additional restriction.
 // New payroll settings, finalization and employee salary write operations are admin-only.
 if(!targetAdmin&&['payroll','salary','resignation','performance','analytics'].includes(key)&&actions.some(a=>!['view','print','export'].includes(a)))throw Error('Staff grants for this module are read/print/export only');
 const old=insGet_('User_Module_Permissions',target.UserID),modules={...(old?.modules||{}),[key]:{enabled:q.enabled,actions,scope,selected,...(report?{selectedClasses}:{}),...(key==='tv_display'?{displayOnly:q.displayOnly}:{})}};insWrite_('User_Module_Permissions',{...old,id:target.UserID,modules,actor:u.UserID});audit(u,'MODULE_GRANT',target.UserID+' '+key+' '+q.enabled);if(key==='reports'&&q.enabled)insEnableReportLegacy_(u,target);return {saved:true,grants:insVisibleGrants_(u,target)};
}
function insDayList_(start,end){
 const a=insDate_(start,'start date'),b=insDate_(end,'end date');if(a>b||b>fmt('yyyy-MM-dd')||Date.parse(b)-Date.parse(a)>366*86400000)throw Error('Choose a valid past/current range of up to 367 days');
 const out=[];for(let d=new Date(a+'T12:00:00Z');d.toISOString().slice(0,10)<=b;d=new Date(d.getTime()+86400000))out.push(d.toISOString().slice(0,10));return out;
}
function insMonth_(month){if(!/^20\d{2}-(0[1-9]|1[0-2])$/.test(String(month||''))||month>fmt('yyyy-MM'))throw Error('Choose a current or previous month');const [y,m]=month.split('-').map(Number);return {start:month+'-01',end:month+'-'+new Date(Date.UTC(y,m,0)).getUTCDate(),days:new Date(Date.UTC(y,m,0)).getUTCDate()};}
function insPrevMonth_(month){const d=new Date(month+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()-1);return d.toISOString().slice(0,7);}
function insAttendanceIndex_(days,kind){
 const index=new Map(),months=[...new Set(days.map(d=>d.slice(0,7)))],ids=kind==='Staff'?'UserID':'StudentID',head=kind==='Staff'?STAFF:STUDENT;
 // Use existing date partition convention. One read per month / kind.
 for(const m of months)for(const r of rows(monthTab(kind,new Date(m+'-01T12:00:00Z')),head)){
  if(!r[ids]||!r.Date)continue;const k=r[ids]+'|'+r.Date;index.set(k,index.has(k)?{duplicate:true}:r);
 }return index;
}
function insOff_(date,hol){return hol.get(date)||(new Date(date+'T12:00:00Z').getUTCDay()===0?'Week Off':'');}
function insState_(r,off){
 if(r?.duplicate)return 'Conflict';
 if(r?.Status)return ['Present','Absent','Leave','Half-Day','Comp-off'].includes(r.Status)?r.Status:'Conflict';
 if(['Absent','Leave','Half-Day','Comp-off'].includes(r?.Mode))return r.Mode;
 if(r?.['In Time'])return 'Present';
 return off||'Pending';
}
function insHours_(r){const n=Number(r?.['Total Hours']);return r?.['In Time']&&r?.['Out Time']&&r['Total Hours']!==''&&Number.isFinite(n)&&n>=0&&n<=24?n:null;}
function insPeriod_(q){
 const now=fmt('yyyy-MM-dd');if(q.start||q.end)return insDayList_(q.start,q.end);
 return [now];
}
function insAttendance_(actor,q,module='analytics'){
 insRequire_(actor,module);if(!insAvailable_(actor,'attendance'))throw Error('Required module is unavailable');
 const days=insPeriod_(q),hol=new Map(rows('Holidays').map(x=>[x.Date,x.Type])),staffIndex=insAttendanceIndex_(days,'Staff'),studentIndex=insAttendanceIndex_(days,'Students');
 const people=users().filter(x=>x.Active==='TRUE'&&(insStaff_(x)||x.Role==='STUDENT')&&insScope_(actor,module,x)&&(!q.role||q.role===x.Role)&&(!q.kind||q.kind===(x.Role==='STUDENT'?'students':x.Role==='TEACHER'?'teachers':'employees'))&&(!q.department||q.department===x.Class_Or_Dept)&&(!q.unassigned||!x.Class_Or_Dept)&&(!q.userId||q.userId===x.UserID));
 const groups=new Map(),trend=new Map(),details=[],counts={students:0,teachers:0,employees:0,Present:0,Absent:0,Leave:0,'Half-Day':0,'Comp-off':0,Holiday:0,'Week Off':0,Pending:0,Conflict:0,late:0,hours:0};
 const count=()=>({Present:0,Absent:0,Leave:0,'Half-Day':0,'Comp-off':0,Holiday:0,'Week Off':0,Pending:0,Conflict:0,late:0,hours:0});
 for(const d of days)trend.set(d,{date:d,...count()});
 const breakdown={students:count(),teachers:count(),employees:count()},tvFlow=module==='tv_display'?{teachers:{open:0,closed:0,missing:0},employees:{open:0,closed:0,missing:0}}:null;
 for(const p of people){
  const kind=p.Role==='STUDENT'?'students':p.Role==='TEACHER'?'teachers':'employees',idx=kind==='students'?studentIndex:staffIndex;counts[kind]++;
  const key=kind+'|'+(p.Class_Or_Dept||'Unassigned'),group=groups.get(key)||{kind,name:p.Class_Or_Dept||'Unassigned',...count(),people:0};group.people++;groups.set(key,group);
  const personal={...insPerson_(p),...count()};
  for(const d of days){const r=idx.get(p.UserID+'|'+d),status=insState_(r,insOff_(d,hol)),late=timedHalf318_(r)||status==='Present'&&String(r?.Remarks||'').includes('(Late)'),hours=insHours_(r)||0;
   for(const item of [counts,group,trend.get(d),personal,breakdown[kind]]){item[status]=(item[status]||0)+1;if(late)item.late++;item.hours+=hours;}
   if(tvFlow&&kind!=='students'&&(status==='Present'||timedHalf318_(r))){const f=tvFlow[kind];if(!r?.['In Time'])f.missing++;else if(r['Out Time'])f.closed++;else f.open++;}
  }
  if(q.detail===true)details.push({...personal,...(days.length===1?{status:insState_(idx.get(p.UserID+'|'+days[0]),insOff_(days[0],hol)),in:idx.get(p.UserID+'|'+days[0])?.['In Time']||'',out:idx.get(p.UserID+'|'+days[0])?.['Out Time']||''}:{})});
 }
 const filterOptions=[...new Set(users().filter(x=>x.Active==='TRUE'&&insScope_(actor,module,x)&&x.Class_Or_Dept).map(x=>x.Class_Or_Dept))].sort();
 return {date:fmt('yyyy-MM-dd'),time:fmt('hh:mm a'),start:days[0],end:days[days.length-1],counts,breakdown,groups:[...groups.values()],trend:[...trend.values()],filterOptions,total:people.length,...(tvFlow?{tvFlow}:{}),details:q.detail===true?details.slice(Math.max(0,Number(q.offset)||0),Math.max(0,Number(q.offset)||0)+50):[],note:'Historical attendance aggregates use the current active authorized roster; missing records remain pending.'};
}
// A dedicated TV request has no filter, arbitrary period, person record or export data.
function insTvSummary_(u){
 const d=insAttendance_(u,{},'tv_display');
 const project=v=>Object.fromEntries(['Present','Absent','Leave','Half-Day','Comp-off','Holiday','Week Off','Pending','Conflict','late'].map(k=>[k,Number(v[k])||0]));
 const scope=u.Role==='ADMIN'?'institution':insGrant_(u).tv_display?.scope,whole=scope==='institution';
 const groups=new Map(d.groups.filter(g=>g.kind==='students').map(g=>[g.name,{name:g.name,people:g.people,...project(g)}]));
 // Only institution-wide grants may enumerate all active classes (including
 // classes with zero students); assigned grants may enumerate assigned classes.
 // Selected-user, own and department scopes never expose other class names.
 if(whole||scope==='assigned'){
  const permitted=whole?null:new Set(classes(u));
  for(const row of rows('Classes|Class_Master',CLASS_HEAD)){
   const name=String(row.Name||'').trim();
   if(row.Active==='TRUE'&&name&&(!permitted||permitted.has(name))&&!groups.has(name))groups.set(name,{name,people:0,...project({})});
  }
 }
 // Recognition is an optional aggregate; a damaged award record must not
 // prevent the live attendance wallboard from loading.
 let awards=[];if(whole&&insAvailable_(u,'performance'))try{awards=insRows_('Employee_Awards').filter(a=>a.category==='Best Employee of the Month'&&a.cohort==='common-staff-v1'&&a.status==='FINALIZED'&&a.month===insPrevMonth_(fmt('yyyy-MM'))&&Number.isFinite(a.score)&&a.score>=0&&a.score<=100);}catch(_){}

 const recognition=awards.length?{month:awards[0].month,score:Math.max(...awards.map(a=>a.score)),winnerCount:awards.length}:null;
 return {date:d.date,time:d.time,school:config().ORG_TITLE,branding:publicBrand_(),scope:whole?'institution':'restricted',recognition,
  counts:{students:d.counts.students,teachers:d.counts.teachers,employees:d.counts.employees,...project(d.counts)},
  breakdown:Object.fromEntries(Object.entries(d.breakdown).map(([k,v])=>[k,project(v)])),
  staffFlow:d.tvFlow,groups:[...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}))};
}

function insPolicySave_(u,q){
 insNeedAdmin_(u);insRequire_(u,'payroll','settings');
 if(!['working','calendar','fixed','daily'].includes(q.method))throw Error('Select a calculation method');
 const p={id:Utilities.getUuid(),name:insText_(q.name,'policy name',80),method:q.method,effective:insDate_(q.effective,'effective date'),fixedDays:q.method==='fixed'?insNum_(q.fixedDays,'fixed days',1,31):null,leavePaid:q.leavePaid===true,compPaid:q.compPaid===true,offPaid:q.offPaid===true,halfFraction:insNum_(q.halfFraction,'half day fraction',0,1),lateDeduction:insNum_(q.lateDeduction,'late deduction',0,100000),overtimeRate:insNum_(q.overtimeRate,'overtime hourly rate',0,100000),requiredHours:insNum_(q.requiredHours,'working hours',1,24),active:true};
 insWrite_('Payroll_Policies',p);audit(u,'PAYROLL_POLICY',p.id);return p;
}
function insStructureSave_(u,q){
 insNeedAdmin_(u);insRequire_(u,'payroll','settings');
 const person=insTarget_(u,'payroll',q.userId,true,'settings'),policy=insGet_('Payroll_Policies',q.policyId),effective=insDate_(q.effective,'effective date');if(!policy||policy.effective>effective)throw Error('Choose an effective payroll policy');
 const old=insRows_('Salary_Structures').filter(x=>x.userId===person.UserID);
 if(old.some(x=>x.effective===effective))throw Error('A structure is already effective on this date');
 if(insRows_('Payroll_Records').some(x=>x.userId===person.UserID&&x.month>=effective.slice(0,7)))throw Error('Effective date conflicts with finalized payroll. Use a future effective date.');
 const r={id:Utilities.getUuid(),userId:person.UserID,effective,policyId:policy.id,basic:insNum_(q.basic,'monthly basic salary'),allowance:insNum_(q.allowance,'monthly allowance'),fixedDeduction:insNum_(q.fixedDeduction,'monthly deduction'),active:true};
 insWrite_('Salary_Structures',r);audit(u,'SALARY_STRUCTURE',person.UserID+' '+r.id);return r;
}
function insPayCalc_(person,month,asOf,context={}){
 const m=insMonth_(month),end=asOf||[m.end,fmt('yyyy-MM-dd')].sort()[0];if(end<m.start||end>m.end||end>fmt('yyyy-MM-dd'))throw Error('Select a date in the salary month, not in the future');
 const cutoff=insDayList_(m.start,end),allDays=Array.from({length:m.days},(_,i)=>month+'-'+String(i+1).padStart(2,'0')),hol=context.hol||new Map(rows('Holidays').map(x=>[x.Date,x.Type])),index=context.index||insAttendanceIndex_(cutoff,'Staff');
 const structures=(context.structures||insRows_('Salary_Structures')).filter(x=>x.userId===person.UserID&&x.active).sort((a,b)=>b.effective.localeCompare(a.effective));
 const policies=new Map((context.policies||insRows_('Payroll_Policies')).map(x=>[x.id,x]));
 const workDays=allDays.filter(d=>!insOff_(d,hol)).length;
 let canEstimate=true;const result={userId:person.UserID,month,asOf:end,status:'PROVISIONAL',present:0,absent:0,leave:0,half:0,off:0,pending:0,payableDays:0,workingHours:0,overtimeHours:0,gross:0,attendanceDeductions:0,fixedDeductions:0,lateDeductions:0,overtime:0,earned:0,estimated:0,monthlySalary:null,missing:[],dayDetails:[],calculationVersion:1};
 for(const day of allDays){
  const s=structures.find(x=>x.effective<=day),p=s&&policies.get(s.policyId),off=insOff_(day,hol);
  if(!s||!p){canEstimate=false;if(day<=end){result.pending++;result.missing.push({date:day,reason:'No effective salary structure/policy'});}continue;}
  const daily=p.method==='daily',divisor=daily?1:p.method==='calendar'?m.days:p.method==='working'?workDays:p.fixedDays;
  if(!divisor)throw Error('Payroll policy has no payable days');
  if(day===end){result.monthlySalary=daily?null:s.basic+s.allowance;result.dailyRate=daily?s.basic+s.allowance:null;}
  if(p.method==='working'&&off) {if(day<=end)result.off++;continue;}
  if(p.method==='fixed'&&off&&!p.offPaid){if(day<=end)result.off++;continue;}
  const rate=(s.basic+s.allowance)/divisor,fd=s.fixedDeduction/divisor;
  const r=index.get(person.UserID+'|'+day),status=insState_(r,off),hours=insHours_(r);
  if(day>end){if(!daily||!off||p.offPaid)result.estimated+=rate-fd;continue;}
  result.gross+=rate;if(!daily)result.fixedDeductions+=fd;
  let fraction=0,reason='';
  if(status==='Present'){
   result.present++;fraction=1;
   if(hours===null){reason='Working hours/check-out not verified';}
   else{result.workingHours+=hours;if(p.overtimeRate>0){const extra=Math.max(0,hours-p.requiredHours);result.overtimeHours+=extra;result.overtime+=extra*p.overtimeRate;}}
   if((!daily||!reason)&&String(r?.Remarks||'').includes('(Late)'))result.lateDeductions+=p.lateDeduction;
  }else if(status==='Absent'){result.absent++;}
  else if(status==='Leave'||status==='Comp-off'){result.leave++;fraction=(status==='Leave'?p.leavePaid:p.compPaid)?1:0;}
  else if(status==='Half-Day'){result.half++;fraction=p.halfFraction;
   if(timedHalf318_(r)){
    fraction=0.5;
    if(hours===null)reason='Half-day check-out not verified';else result.workingHours+=hours;
   }}
  else if(status==='Holiday'||status==='Week Off'){result.off++;fraction=p.offPaid?1:0;}
  else reason=status==='Conflict'?'Duplicate attendance rows':'Attendance not marked';
  if(reason){result.pending++;result.missing.push({date:day,reason});}
  // Missing attendance is unresolved; do not label it an unpaid absence. It is excluded from verified earnings until resolved.
  const missing=status==='Pending'||status==='Conflict'||((daily||timedHalf318_(r))&&!!reason);if(missing)result.estimated+=timedHalf318_(r)?rate*0.5-fd*(daily?0.5:1):rate-fd;else{if(daily)result.fixedDeductions+=fd*fraction;result.payableDays+=fraction;result.attendanceDeductions+=rate*(1-fraction);result.earned+=rate*fraction-fd*(daily?fraction:1);}
  result.dayDetails.push({date:day,status,rate:insRound_(rate),fraction:missing?null:fraction,hours,reason});
 }
 result.earned+=result.overtime-result.lateDeductions;result.estimated+=result.earned;
 for(const k of ['gross','attendanceDeductions','fixedDeductions','lateDeductions','overtime','earned','estimated','workingHours','overtimeHours','payableDays'])result[k]=insRound_(result[k]);
 if(!canEstimate)result.estimated=null;return result;
}
function insPayrollContext_(month){
 const m=insMonth_(month),days=insDayList_(m.start,[m.end,fmt('yyyy-MM-dd')].sort()[0]);
 return {structures:insRows_('Salary_Structures'),policies:insRows_('Payroll_Policies'),hol:new Map(rows('Holidays').map(x=>[x.Date,x.Type])),index:insAttendanceIndex_(days,'Staff')};
}
function insPayrollCurrent_(person,month){return insRows_('Payroll_Records').filter(x=>x.userId===person.UserID&&x.month===month).sort((a,b)=>b.version-a.version)[0]||null;}
function insSalary_(u,q,module='salary',action='view'){
 if(action==='print'&&u.Role!=='ADMIN'){insRequire_(u,'payslip','print');if(q.userId&&q.userId!==u.UserID)throw Error('Own payslip only');}
 const target=insTarget_(u,module,q.userId,true,action),month=q.month||fmt('yyyy-MM'),m=insMonth_(month),final=q.version?insRows_('Payroll_Records').find(x=>x.userId===target.UserID&&x.month===month&&x.version===Number(q.version)):insPayrollCurrent_(target,month);if(q.version&&!final)throw Error('Finalized payroll version not found');
 if(action==='print'&&!final)throw Error('Only finalized salary slips can be printed');
 if(final&&u.Role!=='ADMIN'&&!insAllowed_(u,'payslip')){
  // Salary View permits a monthly total. The itemized document requires a separate grant.
  if(module!=='salary'||action!=='view'||target.UserID!==u.UserID||q.version)throw Error('Payslip access required');
  return {month,summaryOnly:true,net:final.net,paid:final.paid,paymentDate:final.paymentDate||''};
 }
 if(!final&&!insAvailable_(u,'attendance'))throw Error('Attendance module is not released; provisional calculation unavailable');
 const calc=final?null:insPayCalc_(target,month,q.asOf);
 const history=insRows_('Payroll_Records').filter(x=>x.userId===target.UserID&&x.status==='FINALIZED').sort((a,b)=>b.month.localeCompare(a.month)||b.version-a.version).slice(0,36).map(x=>({month:x.month,net:x.net,paid:x.paid,version:x.version,status:'FINALIZED',paymentDate:x.paymentDate||''}));
 return {person:final?.person||insPerson_(target),school:final?.school||schoolInfo_(),month,calculation:calc,final:insPublic_(final),previous:history.find(x=>x.month===insPrevMonth_(month))||null,history};
}
function insPayrollOverview_(u,q){
 insNeedAdmin_(u);insRequire_(u,'payroll');if(!insAvailable_(u,'attendance'))throw Error('Attendance module is not released');const month=q.month||fmt('yyyy-MM'),ctx=insPayrollContext_(month),finals=insRows_('Payroll_Records').filter(r=>r.month===month),active=users().filter(x=>insStaff_(x)&&x.Active==='TRUE'),offset=Math.max(0,Math.floor(Number(q.offset)||0));
 const data=active.slice(offset,offset+30).map(p=>{const f=finals.filter(x=>x.userId===p.UserID).sort((a,b)=>b.version-a.version)[0];if(f)return {person:insPerson_(p),status:'FINALIZED',net:f.net,paid:f.paid,pending:0};const c=insPayCalc_(p,month,undefined,ctx);return {person:insPerson_(p),status:'PROVISIONAL',net:c.earned,paid:null,pending:c.pending};});
 return {month,total:active.length,offset,data};
}
function insFinalize_(u,q){
 insNeedAdmin_(u);insRequire_(u,'payroll','finalize');if(!insAvailable_(u,'attendance'))throw Error('Attendance module is not released');const person=insTarget_(u,'payroll',q.userId,true,'finalize'),month=q.month,m=insMonth_(month);
 if(m.end>=fmt('yyyy-MM-dd'))throw Error('Payroll can only be finalized after the month closes');
 if(q.confirm!==true)throw Error('Confirm payroll finalization');
 const previous=insPayrollCurrent_(person,month),reason=insText_(q.reason,'reason',200);
 if(previous&&q.revise!==true)throw Error('Payroll already finalized; use explicit revision');
 if(!previous&&q.revise===true)throw Error('No finalized payroll to revise');
 if(q.expectedVersion!== (previous?.version||0))throw Error('Payroll has changed; reload before finalizing');
 const c=insPayCalc_(person,month,m.end);if(c.pending)throw Error('Resolve '+c.pending+' pending attendance or salary structure days first');
 const bonus=insNum_(q.bonus??0,'bonus'),arrears=insNum_(q.arrears??0,'arrears'),advance=insNum_(q.advance??0,'advance adjustment'),extraDeduction=insNum_(q.extraDeduction??0,'authorized deduction');
 const net=insRound_(c.earned+bonus+arrears-advance-extraDeduction),paid=previous?.paid||0;if(net<0||net<paid)throw Error('Net salary cannot be negative or below recorded payments');
 const {dayDetails,...summary}=c,version=(previous?.version||0)+1,id=JSON.stringify([person.UserID,month,version]);
 const r={id,userId:person.UserID,month,version,status:'FINALIZED',net,paid,bonus,arrears,advance,extraDeduction,summary,person:insPerson_(person),school:schoolInfo_(),finalizedBy:u.UserID,finalizedAt:insNow_(),reason,paymentDate:previous?.paymentDate||'',payments:previous?.payments||[]};
 insWrite_('Payroll_Records',r);audit(u,previous?'PAYROLL_REVISION':'PAYROLL_FINALIZE',person.UserID+' '+month+' version '+version);return r;
}
function insPayment_(u,q){
 insNeedAdmin_(u);insRequire_(u,'payroll','finalize');const p=insTarget_(u,'payroll',q.userId,true,'finalize'),r=insPayrollCurrent_(p,q.month);
 if(!r||r.version!==q.expectedVersion)throw Error('Load the current finalized payroll version');
 const receipt=insText_(q.receipt,'payment reference',80),amount=insNum_(q.amount,'payment amount',0.01),date=insDate_(q.date,'payment date');
 if(date>fmt('yyyy-MM-dd')||q.confirm!==true)throw Error('Confirm a valid recorded payment');
 const old=r.payments.find(x=>x.receipt===receipt);if(old){if(old.amount===amount&&old.date===date)return insPublic_(r);throw Error('Payment reference already used');}
 if(r.paid+amount>r.net+0.0001)throw Error('Payment exceeds outstanding balance');
 const next={...r,paid:insRound_(r.paid+amount),paymentDate:date,payments:[...r.payments,{receipt,amount,date,actor:u.UserID}]};insWrite_('Payroll_Records',next);audit(u,'PAYROLL_PAYMENT',p.UserID+' '+r.month+' '+receipt);return insPublic_(next);
}
function insTasks_(u,q){
 insRequire_(u,'tasks');const all=users(),byId=new Map(all.map(x=>[x.UserID,x]));
 return insRows_('Responsibilities').filter(r=>insScope_(u,'tasks',byId.get(r.userId))).filter(r=>!q.userId||r.userId===q.userId).sort((a,b)=>b.due.localeCompare(a.due)).slice(0,150).map(insPublic_);
}
function insTaskSave_(u,q){
 insNeedAdmin_(u);insRequire_(u,'tasks','create');const p=insTarget_(u,'tasks',q.userId,true,'create'),due=insDate_(q.due,'due date'),title=insText_(q.title,'responsibility',150);
 if(!['work','data','accuracy','role'].includes(q.category))throw Error('Choose responsibility category');
 if(due<fmt('yyyy-MM-dd'))throw Error('Cannot assign retroactive responsibilities');
 const old=insRows_('Responsibilities').find(r=>r.userId===p.UserID&&r.due===due&&r.title===title&&r.category===q.category);if(old)return insPublic_(old);
 const r={id:Utilities.getUuid(),userId:p.UserID,title,category:q.category,due,assignedAt:insNow_(),state:'OPEN',assignedBy:u.UserID};insWrite_('Responsibilities',r);audit(u,'TASK_ASSIGN',r.id);return r;
}
function insTaskUpdate_(u,q){
 const r=insGet_('Responsibilities',q.id);if(!r)throw Error('Responsibility not found');insTarget_(u,'tasks',r.userId,true,'update');
 if(q.op==='taskSubmit'){if(u.UserID!==r.userId||r.state!=='OPEN')throw Error('Only the assignee may submit open work');const next={...r,state:'SUBMITTED',evidence:insText_(q.evidence,'completion evidence',500),submitted:fmt('yyyy-MM-dd')};insWrite_('Responsibilities',next);audit(u,'TASK_SUBMITTED',r.id);return insPublic_(next);}
 insNeedAdmin_(u);if(r.state!=='SUBMITTED'||q.confirm!==true)throw Error('Review submitted evidence first');const next={...r,state:q.accept===true?'VERIFIED':'OPEN',verifiedBy:u.UserID,verifiedAt:insNow_(),review:insText_(q.reason,'review note',200)};insWrite_('Responsibilities',next);audit(u,'TASK_REVIEW',r.id+' '+next.state);return insPublic_(next);
}
const INS_WEIGHTS={attendance:15,punctuality:10,hours:10,work:20,data:15,accuracy:10,role:10,improvement:10};
function insScoreRule_(role,month){
 const current=insRows_('Performance_Rules').filter(x=>x.role===role&&x.effective<=month+'-01').sort((a,b)=>b.effective.localeCompare(a.effective))[0];
 return current||{id:'default-v1',weights:INS_WEIGHTS,requiredHours:8.5,minCoverage:70};
}
function insRuleSave_(u,q){
 insNeedAdmin_(u);insRequire_(u,'performance','settings');if(!ROLES.includes(q.role)||['ADMIN','STUDENT','PARENT'].includes(q.role))throw Error('Choose staff role');
 const effective=insDate_(q.effective,'effective date');if(!effective.endsWith('-01')||effective<fmt('yyyy-MM')+'-01')throw Error('Choose a current/future month start');
 const weights=Object.fromEntries(Object.keys(INS_WEIGHTS).map(k=>[k,insNum_(q.weights?.[k],k+' points',0,100)]));
 if(Object.values(weights).reduce((a,b)=>a+b,0)!==100)throw Error('Weights must total 100');
 if(insRows_('Performance_Rules').some(x=>x.role===q.role&&x.effective===effective))throw Error('A policy already starts on this date');
 const r={id:Utilities.getUuid(),role:q.role,effective,weights,requiredHours:insNum_(q.requiredHours,'required hours',1,24),minCoverage:insNum_(q.minCoverage,'minimum coverage',50,100)};
 insWrite_('Performance_Rules',r);audit(u,'PERFORMANCE_RULE',r.id);return r;
}
function insScore_(person,month,ctx,history){
 const rule=insScoreRule_(person.Role,month),metrics={},w=rule.weights;
 const put=(key,achieved,target)=>metrics[key]={achieved,target,maximum:w[key],points:target>0&&w[key]>0?insRound_(Math.min(1,Math.max(0,achieved/target))*w[key]):null};
 let eligible=0,complete=0,present=0,punctual=0,checkins=0,working=0,required=0,unresolved=0;
 for(const day of ctx.days){const off=insOff_(day,ctx.hol);if(off)continue;const r=ctx.index.get(person.UserID+'|'+day),st=insState_(r,'');
  // Approved/recorded leave and compensatory off not counted against attendance.
  if(['Leave','Comp-off','Half-Day'].includes(st)&&!timedHalf318_(r))continue;eligible++;
  if(st==='Pending'||st==='Conflict'){unresolved++;continue;}complete++;
  if(timedHalf318_(r)){
   present+=0.5;checkins++;const h=insHours_(r);
   if(h===null)unresolved++;else{required+=rule.requiredHours;working+=Math.min(h,rule.requiredHours);}
  }else if(st==='Present'){present++;if(/^(?:0?[1-9]|1[0-2]):[0-5]\d (?:AM|PM)$/.test(String(r?.['In Time']||''))&&/^Present(?: \(Late\))?$/.test(String(r?.Remarks||''))){checkins++;if(r.Remarks==='Present')punctual++;}const h=insHours_(r);if(h!==null){required+=rule.requiredHours;working+=Math.min(h,rule.requiredHours);}else unresolved++;}
 }
 put('attendance',present,complete);put('punctuality',punctual,checkins);put('hours',working,required);
 const tasks=ctx.tasks.filter(t=>t.userId===person.UserID&&t.due>=month+'-01'&&t.due<=ctx.days[ctx.days.length-1]);
 for(const key of ['work','data','accuracy','role']){const list=tasks.filter(t=>t.category===key),achieved=list.filter(t=>t.state==='VERIFIED'&&(key!=='data'||t.submitted<=t.due)).length;put(key,achieved,list.length);}
 // Compare the same available metric set, role and rule. Sustained excellent scores receive credit.
 const prior=history.find(x=>x.userId===person.UserID&&x.month===insPrevMonth_(month)&&x.ruleId===rule.id&&x.role===person.Role);
 const baseKeys=Object.keys(metrics).filter(k=>metrics[k].points!==null),baseMax=baseKeys.reduce((n,k)=>n+w[k],0),base=baseMax?100*baseKeys.reduce((n,k)=>n+metrics[k].points,0)/baseMax:null;
 const comparable=prior&&prior.baseMask===baseKeys.join('|')&&prior.baseScore!==null&&unresolved===0;
 put('improvement',comparable?(base>=90?1:Math.max(0,Math.min(1,(base-prior.baseScore+10)/20))):0,comparable?1:0);
 const keys=Object.keys(metrics).filter(k=>metrics[k].points!==null),coverage=keys.reduce((n,k)=>n+w[k],0),applicable=Object.keys(metrics).filter(k=>metrics[k].target>0||eligible>0&&['attendance','punctuality','hours'].includes(k)).reduce((n,k)=>n+w[k],0),completeness=applicable?insRound_(100*coverage/applicable):0,total=coverage?insRound_(100*keys.reduce((n,k)=>n+metrics[k].points,0)/coverage):null;
 return {id:JSON.stringify([person.UserID,month]),userId:person.UserID,month,role:person.Role,ruleId:rule.id,metrics,baseMask:baseKeys.join('|'),baseScore:base===null?null:insRound_(base),mask:keys.join('|'),score:total,coverage,completeness,unresolved,eligible:completeness>=rule.minCoverage&&unresolved===0&&eligible>=1&&total!==null,previous:comparable?prior.baseScore:null,improvement:comparable&&prior.baseScore!==null&&base!==null?insRound_(base-prior.baseScore):null,status:'PROVISIONAL'};
}
function insScoreContext_(month,actor=null){
 const m=insMonth_(month),days=insDayList_(m.start,[m.end,fmt('yyyy-MM-dd')].sort()[0]);
 return {days,hol:new Map(rows('Holidays').map(x=>[x.Date,x.Type])),index:insAttendanceIndex_(days,'Staff'),tasks:(actor?insAvailable_(actor,'tasks'):insRelease_().tasks)?insRows_('Responsibilities'):[]};
}
function insRank_(scores){
 const eligible=scores.filter(x=>x.eligible).sort((a,b)=>b.score-a.score||a.userId.localeCompare(b.userId)),counts=new Map(),ranked=[];
 // Separate roles, policy versions, and available metric masks; ties share rank.
 for(const r of eligible){const key=[r.role,r.ruleId,r.mask].join('|'),old=counts.get(key)||{count:0,last:null,rank:0};old.count++;if(old.last!==r.score){old.rank=old.count;old.last=r.score;}counts.set(key,old);ranked.push({...r,rank:old.rank,cohort:key});}
 return ranked;
}
// Common staff comparison deliberately does not reuse incompatible role-policy
// point totals. Ratios share the same weights and are based on verified records.
const INS_COMMON_STAFF_WEIGHTS={attendance:50,punctuality:25,hours:25};
function insRankComparable_(records){
 const eligible=records.filter(r=>r.eligible&&Number.isFinite(r.score)).sort((a,b)=>b.score-a.score||String(a.userId).localeCompare(String(b.userId))),ranks=new Map();let last=null,rank=0;
 eligible.forEach((r,i)=>{if(last===null||r.score!==last){rank=i+1;last=r.score;}ranks.set(r.userId,rank);});
 return records.map(r=>({...r,rank:ranks.get(r.userId)??null})).sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity)||String(a.userId).localeCompare(String(b.userId)));
}
function insCommonStaff_(scores){
 return insRankComparable_(scores.filter(r=>!['ADMIN','DEVELOPER','STUDENT','PARENT'].includes(r.role)).map(r=>{
  const metrics={},ratios={};let eligible=r.unresolved===0;
  for(const [key,weight] of Object.entries(INS_COMMON_STAFF_WEIGHTS)){
   const m=r.metrics?.[key],valid=!!m&&Number.isFinite(m.achieved)&&Number.isFinite(m.target)&&m.target>0&&m.achieved>=0&&m.target>=m.achieved;
   if(!valid)eligible=false;
   const ratio=valid?Math.min(1,m.achieved/m.target):null;ratios[key]=ratio;
   metrics[key]={percentage:ratio===null?null:insRound_(100*ratio),weight};
  }
  // A present record without a verified punctuality observation is incomplete.
  if(r.metrics?.punctuality?.target!==r.metrics?.attendance?.achieved)eligible=false;
  return {userId:r.userId,role:r.role,eligible,score:eligible?insRound_(Object.keys(ratios).reduce((n,k)=>n+ratios[k]*INS_COMMON_STAFF_WEIGHTS[k],0)):null,metrics,reason:eligible?'':'Incomplete or non-comparable attendance / work hours'};
 }));
}
function insRankingStaff_(x){return insStaff_(x)&&x.Active==='TRUE'&&!insDisplayOnly_(x);}
function insStaffComparison_(scores,population,whole){
 const ranked=insCommonStaff_(scores),eligible=ranked.filter(r=>r.rank!==null),leaders=eligible.filter(r=>r.rank===1);
 return {scope:whole?'Institution':'Authorized staff only',total:ranked.length,eligible:eligible.length,leaderCount:leaders.length,complete:ranked.length>0&&ranked.length===eligible.length,weights:INS_COMMON_STAFF_WEIGHTS,data:ranked.slice(0,100).map(r=>({...r,person:insPerson_(population.get(r.userId))})),leaders:leaders.slice(0,20).map(r=>({...r,person:insPerson_(population.get(r.userId))}))};
}
// Student rank tables are isolated by current class and authorized roster. An
// attendance rank is never inferred from missing roll calls. Combined ranks
// require a single published exam and comparable subject maxima.
function insStudentRanks_(u,q){
 insRequire_(u,'analytics');if(!insAvailable_(u,'attendance'))throw Error('Attendance module is not released');
 const days=insPeriod_(q),name=insText_(q.className,'class',80),mode=q.mode||'attendance';
 if(!['attendance','combined'].includes(mode))throw Error('Invalid ranking mode');
 const all=users().filter(p=>p.Role==='STUDENT'&&p.Active==='TRUE'&&p.Class_Or_Dept===name),people=all.filter(p=>insScope_(u,'analytics',p));
 if(!people.length)throw Error('No authorized students in this class');
 const classRow=rows('Classes|Class_Master',CLASS_HEAD).find(r=>r.Name===name&&r.Active==='TRUE');
 const ids=new Set(people.map(p=>p.UserID)),admissions=new Map();
 for(const r of rows('Directory|Student_Admission',ADMISSION_FIELDS)){const id=admissionStudentId(r);if(ids.has(id)&&(/^20\d{2}-\d{2}-\d{2}$/.test(r.EnrollmentDate||''))){const prev=admissions.get(id);if(!prev||r.EnrollmentDate<prev)admissions.set(id,r.EnrollmentDate);}}
 const index=insAttendanceIndex_(days,'Students'),hol=new Map(rows('Holidays').map(r=>[r.Date,r.Type])),published=new Map(),signatures=new Set();
 let exam=null;
 if(mode==='combined'){
  if(!insAvailable_(u,'exam')||!insAvailable_(u,'marks')||!insAllowed_(u,'exam_results')||!classRow||!insAllowed_(u,'marks'))throw Error('Published results are not available for this class');
  exam=ex3Read_('Exams').find(e=>e.id===q.examId&&Array.isArray(e.classIds)&&e.classIds.includes(classRow.ClassID)&&e.end<=fmt('yyyy-MM-dd'));
  if(!exam||!ex3Can_(u,'result.view',{sessionId:exam.sessionId,examId:exam.id,classId:classRow.ClassID}))throw Error('Choose an authorized examination for this class');
  const allowedPeople=new Map(people.map(p=>[p.UserID,p]));
  for(const pub of ex3Read_('Publications')){
   if(pub.status!=='PUBLISHED'||pub.examId!==exam.id||pub.classId!==classRow.ClassID||!ids.has(pub.studentId)||!ex3Can_(u,'result.view',ex3Ctx_(pub)))continue;
   if(u.Role!=='ADMIN'&&insGrant_(u).marks&&!insScope_(u,'marks',allowedPeople.get(pub.studentId)))continue;
   const components=ex3Components_(pub.examId,pub.classId,pub.section);
   if(!components.length||!components.every(c=>ex3Can_(u,'result.view',{...ex3Ctx_(pub),subjectId:c.subjectId})))continue;
   const snap=pub.snapshot;
   if(!snap?.complete||!['PASS','FAIL'].includes(snap.status)||!Number.isFinite(snap.percentage)||snap.percentage<0||snap.percentage>100||!Number.isFinite(snap.max)||snap.max<=0||!Array.isArray(snap.subjects)||!snap.subjects.length)continue;
   const signature=JSON.stringify([snap.max,snap.subjects.map(x=>[x.subjectId,x.max]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])))]);
   if(published.has(pub.studentId)){published.set(pub.studentId,null);continue;}
   published.set(pub.studentId,{percentage:snap.percentage,signature});signatures.add(signature);
  }
 }
 const comparable=signatures.size<=1;
 const results=people.map(p=>{
  let present=0,absent=0,half=0,excluded=0,pending=0,conflict=0;
  for(const day of days){if(insOff_(day,hol)||admissions.get(p.UserID)>day){excluded++;continue;}
   const r=index.get(p.UserID+'|'+day),st=r?.Class&&r.Class!==name?'Conflict':insState_(r,'');
   if(st==='Present')present++;else if(st==='Absent')absent++;else if(st==='Half-Day')half++;else if(['Leave','Comp-off'].includes(st))excluded++;else if(st==='Conflict')conflict++;else pending++;
  }
  const observed=present+absent+half,attendance=observed?100*(present+half/2)/observed:null,academic=published.get(p.UserID)?.percentage??null;
  const eligible=attendance!==null&&!pending&&!conflict&&(mode==='attendance'||comparable&&academic!==null);
  const score=eligible?insRound_(mode==='attendance'?attendance:0.4*attendance+0.6*academic):null;
  return {userId:p.UserID,person:insPerson_(p),present,absent,half,excluded,pending,conflict,attendance:attendance===null?null:insRound_(attendance),academic:academic===null?null:insRound_(academic),eligible,score,reason:eligible?'':pending||conflict?'Attendance incomplete or conflicting':attendance===null?'No comparable attendance':!comparable?'Exam subject maxima differ across students':'No authorized complete published result'};
 });
 const ranked=insRankComparable_(results),offset=Math.max(0,Math.min(ranked.length,Math.trunc(Number(q.offset)||0))),total=ranked.length;
 return {className:name,mode,start:days[0],end:days[days.length-1],exam:exam?{id:exam.id,name:exam.name}:null,weights:mode==='combined'?{attendance:40,academic:60}:{attendance:100},total,eligible:ranked.filter(r=>r.eligible).length,scope:people.length===all.length?'Entire current class':'Authorized students in this class only',offset,data:ranked.slice(offset,offset+100),note:'Provisional ranks among eligible current-class students only; ties share rank. Half-days count as 0.5. Holidays, recorded leave and pre-admission dates are excluded; incomplete or conflicting records are not ranked. Combined ranking requires comparable published results.'};
}
function insPerformance_(u,q){
 insRequire_(u,'performance');if(!insAvailable_(u,'attendance'))throw Error('Attendance data is not released');const month=q.month||fmt('yyyy-MM'),ctx=insScoreContext_(month,u),history=insRows_('Performance_Scores'),people=users().filter(x=>insRankingStaff_(x)&&insScope_(u,'performance',x)),byId=new Map(people.map(x=>[x.UserID,x]));
 const scores=people.map(p=>{const old=history.find(r=>r.userId===p.UserID&&r.month===month&&r.status==='FINALIZED');return old||insScore_(p,month,ctx,history);}),ranks=new Map(insRank_(scores).map(x=>[x.userId,x]));
 const data=scores.map(x=>({...insPublic_(x),...ranks.has(x.userId)?{rank:ranks.get(x.userId).rank,cohort:ranks.get(x.userId).cohort}:{rank:null},person:insPerson_(byId.get(x.userId))})).sort((a,b)=>(b.score??-1)-(a.score??-1));
 const awards=insRows_('Employee_Awards').filter(r=>r.month===month&&byId.has(r.userId)).map(insPublic_);
 return {month,scope:u.Role==='ADMIN'?'Institution':'Authorized scope — ranks within this scope',data:data.slice(0,100),total:data.length,awards,comparison:insStaffComparison_(scores,byId,u.Role==='ADMIN'||insGrant_(u).performance?.scope==='institution')};
}
function insAnalyticsOptions_(u){
 insRequire_(u,'analytics');const people=users().filter(x=>x.Active==='TRUE'&&insScope_(u,'analytics',x)&&(x.Role==='STUDENT'||insStaff_(x))).map(insPerson_);
 if(!insAllowed_(u,'exam_marks')||!ex3Grant_(u).actions.includes('marks.view'))return {people,academicAvailable:false,subjects:[],exams:[],rankExams:[],sections:[]};
 const subjects=ex3Read_('Subjects').filter(x=>ex3Can_(u,'marks.view',{subjectId:x.id})).map(x=>({id:x.id,name:x.name}));
 const exams=ex3Read_('Exams').filter(x=>ex3Can_(u,'marks.view',{sessionId:x.sessionId,examId:x.id})).map(x=>({id:x.id,name:x.name}));
 const personIds=new Set(people.map(p=>p.id));
 const sections=[...new Set(ex3Read_('Enrollments').filter(x=>personIds.has(x.studentId)&&ex3Can_(u,'marks.view',ex3Ctx_(x))).map(x=>x.section).filter(Boolean))];
 const rankExams=insAllowed_(u,'exam_results')?ex3Read_('Exams').filter(x=>ex3Can_(u,'result.view',{sessionId:x.sessionId,examId:x.id})).map(x=>({id:x.id,name:x.name})):[];
 return {people,academicAvailable:true,subjects,exams,rankExams,sections};
}
function insAcademic_(u,q){
 insRequire_(u,'analytics');if(!insAllowed_(u,'exam_marks')||!ex3Grant_(u).actions.includes('marks.view'))return {available:false,reason:'Academic comparisons unavailable'};
 const byId=new Map(users().map(x=>[x.UserID,x])),components=new Map(ex3Read_('Components').map(x=>[x.id,x])),exams=new Map(ex3Read_('Exams').map(x=>[x.id,x])),subjects=new Map(ex3Read_('Subjects').map(x=>[x.id,x])),classesMap=new Map(classRecords().map(x=>[x.ClassID,x.Name])),groups=new Map();
 if(q.start||q.end)insPeriod_(q);const filter=q.group||'subject';if(!['subject','class','exam','student','section'].includes(filter))throw Error('Invalid academic grouping');
 let absent=0,exempt=0,observed=0;
 for(const mark of ex3Read_('Marks')){
  const c=components.get(mark.componentId),person=byId.get(mark.studentId),exam=exams.get(mark.examId);
  if(q.role&&q.role!=='STUDENT'||q.section&&q.section!==mark.section||!c||!person||!exam||mark.deleted||!insScope_(u,'analytics',person)||q.examId&&q.examId!==mark.examId||q.subjectId&&q.subjectId!==mark.subjectId||q.start&&exam.end<q.start||q.end&&exam.start>q.end||q.department&&person.Class_Or_Dept!==q.department||q.userId&&person.UserID!==q.userId)continue;
  if(!ex3Can_(u,'marks.view',ex3Ctx_(mark)))continue;
  if(mark.status==='ABSENT'){absent++;continue;}if(mark.status==='EXEMPT'){exempt++;continue;}
  if(mark.status!=='PRESENT'||!Number.isFinite(mark.obtained)||c.max<=0||mark.obtained<0||mark.obtained>c.max)continue;
  const id=filter==='subject'?mark.subjectId:filter==='class'?mark.classId:filter==='exam'?mark.examId:filter==='section'?mark.classId+'|'+(mark.section||''):mark.studentId;
  const name=filter==='subject'?subjects.get(id)?.name:filter==='class'?classesMap.get(id):filter==='exam'?exam.name:filter==='section'?(classesMap.get(mark.classId)||mark.classId)+' '+(mark.section||''):person.FullName;
  const group=groups.get(id)||{id,name:name||id,obtained:0,maximum:0,records:0,min:100,max:0};const pct=mark.obtained/c.max*100;group.obtained+=mark.obtained;group.maximum+=c.max;group.records++;group.min=Math.min(group.min,pct);group.max=Math.max(group.max,pct);groups.set(id,group);observed++;
 }
 const grades={},published={count:0,pass:0,fail:0,percent:null};
 if(insAllowed_(u,'exam_results')&&!q.subjectId&&(!q.role||q.role==='STUDENT'))for(const pub of ex3Read_('Publications')){
  const person=byId.get(pub.studentId),e=exams.get(pub.examId);
  if(pub.status!=='PUBLISHED'||!person||!e||!insScope_(u,'analytics',person)||q.examId&&pub.examId!==q.examId||q.start&&e.end<q.start||q.end&&e.start>q.end||q.section&&pub.section!==q.section||q.department&&person.Class_Or_Dept!==q.department||q.userId&&pub.studentId!==q.userId)continue;
  if(!ex3Can_(u,'result.view',ex3Ctx_(pub))||!ex3Components_(pub.examId,pub.classId,pub.section).every(c=>ex3Can_(u,'result.view',{...ex3Ctx_(pub),subjectId:c.subjectId})))continue;
  const r=pub.snapshot;if(!r?.complete||!['PASS','FAIL'].includes(r.status))continue;published.count++;if(r.status==='PASS')published.pass++;else published.fail++;if(r.grade)grades[r.grade]=(grades[r.grade]||0)+1;
 }
 published.percent=published.count?insRound_(100*published.pass/published.count):null;
 return {available:true,group:filter,observed,absent,exempt,published,grades,groups:[...groups.values()].map(g=>({...g,percentage:insRound_(g.obtained/g.maximum*100)})).slice(0,150),note:'Observed present components only; missing/absent/exempt are not treated as zero; not a final result or official pass rate.'};
}
function insAlerts_(u,q){
 insRequire_(u,'analytics');const a=insAttendance_(u,{...q,detail:true,offset:0}),alerts=[];
 for(const g of a.groups)if(g.Pending||g.Conflict)alerts.push({category:'Attendance completeness',entity:g.name,reason:g.Pending+' unmarked, '+g.Conflict+' conflicting records',value:g.Pending+g.Conflict,threshold:0,severity:'Attention',recommendation:'Review authorized roll call / attendance correction',period:a.start+' – '+a.end,status:'Open'});
 for(const g of a.groups){const denom=g.Present+g.Absent;if(denom>=5&&g.Absent/denom>0.2)alerts.push({category:'Observed absence rate',entity:g.name,reason:'Explicit absent records exceed 20% of marked present/absent records',value:insRound_(100*g.Absent/denom),threshold:20,severity:'Attention',recommendation:'Review recorded attendance and approved exceptions',period:a.start+' – '+a.end,status:'Open'});}
 if(insAllowed_(u,'tasks'))for(const t of insTasks_(u,{}).filter(r=>r.state!=='VERIFIED'&&r.due<fmt('yyyy-MM-dd')))alerts.push({category:'Responsibility overdue',entity:t.userId,reason:t.title,value:1,threshold:0,severity:'Attention',recommendation:'Review completion evidence',period:t.due,status:'Open'});
 return {alerts,generated:insNow_()};
}
function institutionalDailyJob(){
 const lock=LockService.getScriptLock();lock.waitLock(30000);requestRows=new Map();
 try{
  if(!insRelease_().performance||!insRelease_().attendance)return;
  const month=insPrevMonth_(fmt('yyyy-MM')),jobId='performance:'+month,oldJob=insGet_('Institution_Job_Log',jobId);const bestJobId='staff-best-v1:'+month,bestJob=insGet_('Institution_Job_Log',bestJobId);if(oldJob?.status==='COMPLETE'&&bestJob?.status==='COMPLETE')return;
  const ctx=insScoreContext_(month),history=insRows_('Performance_Scores'),people=users().filter(insRankingStaff_);
  const scores=people.map(p=>history.find(r=>r.userId===p.UserID&&r.month===month&&r.status==='FINALIZED')||insScore_(p,month,ctx,history)),ranked=insRank_(scores);
  const combined=insCommonStaff_(scores);
  if(bestJob?.status!=='COMPLETE'){
   if(combined.length&&combined.every(r=>r.eligible)){
    for(const r of combined.filter(x=>x.rank===1)){
     const id=JSON.stringify([r.userId,month,'common-staff-v1','Best Employee of the Month']);
     if(!insGet_('Employee_Awards',id))insWrite_('Employee_Awards',{id,userId:r.userId,month,category:'Best Employee of the Month',score:r.score,rank:1,coverage:100,cohort:'common-staff-v1',status:'FINALIZED',generated:insNow_()});
    }
    insWrite_('Institution_Job_Log',{...bestJob,id:bestJobId,status:'COMPLETE',count:combined.length});audit({UserID:'SYSTEM',Role:'ADMIN'},'STAFF_BEST_RECONCILE',month);
   }else insWrite_('Institution_Job_Log',{...bestJob,id:bestJobId,status:'PENDING_DATA',count:combined.length});
  }
  if(oldJob?.status==='COMPLETE')return;
  // When eligible cohorts contain comparable measured metrics only. Do not finalize if any current staff has unresolved records.
  if(!scores.length||scores.some(s=>s.unresolved||!s.eligible)){insWrite_('Institution_Job_Log',{...oldJob,id:jobId,status:'PENDING_DATA',count:scores.length});return;}
  for(const s of scores){const old=history.find(x=>x.id===s.id);if(!old||old.status!=='FINALIZED')insWrite_('Performance_Scores',{...s,_row:old?._row,status:'FINALIZED'});}
  const putAward=(s,category)=>{const aid=JSON.stringify([s.userId,month,s.cohort,category]);if(!insGet_('Employee_Awards',aid))insWrite_('Employee_Awards',{id:aid,userId:s.userId,month,category,score:s.score,rank:s.rank,coverage:s.coverage,cohort:s.cohort,status:'FINALIZED',generated:insNow_()});};
  for(const s of ranked){
   if(s.rank===1)putAward(s,s.role==='TEACHER'?'Teacher of the Month':s.role+' Excellence of the Month');
   if(s.rank<=5)putAward(s,'Top 5 – '+s.role);if(s.rank<=10)putAward(s,'Top 10 – '+s.role);
   for(const [key,label] of [['attendance','Attendance Excellence'],['punctuality','Punctuality Excellence'],['data','Data Management Excellence'],['work','Task Completion Excellence']]){
    const metric=s.metrics[key];if(metric?.target>0&&metric.maximum>0&&Math.abs(metric.points-metric.maximum)<0.001)putAward(s,label);
   }
   if(s.baseScore>=90&&s.previous>=90)putAward(s,'Consistent Performer');
   if(s.improvement>0&&s.improvement===Math.max(...ranked.filter(x=>x.cohort===s.cohort&&x.improvement!==null).map(x=>x.improvement)))putAward(s,'Most Improved – '+s.role);
  }
  insWrite_('Institution_Job_Log',{...oldJob,id:jobId,status:'COMPLETE',count:scores.length});audit({UserID:'SYSTEM',Role:'ADMIN'},'PERFORMANCE_RECONCILE',month);
 }finally{requestRows=null;lock.releaseLock();}
}
function installInstitutionalAutomation(){if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='institutionalDailyJob'))ScriptApp.newTrigger('institutionalDailyJob').timeBased().everyDays(1).atHour(4).create();return 'Institutional daily reconciliation installed';}
function insProtection_(){
 const cache=insCache_();if(cache?.has(':protection'))return cache.get(':protection');
 const raw=props().getProperty('GURUKUL_PROTECTION_V1'),p=raw?JSON.parse(raw):{};
 const result={screen:p.screen!==false,inspect:p.inspect!==false,privacy:p.privacy===true};
 cache?.set(':protection',result);return result;
}
function insRoute_(u,q){
 if(['arrivalList','arrivalSave','arrivalStop','reviewItems','reviewSave'].includes(q.op))return workRoute318_(u,q);
 if(q.op==='protectionSave'){
  if(!insIsDeveloper_(u))throw Error('Developer only');
  if(q.confirm!==true||['screen','inspect','privacy'].some(k=>typeof q[k]!=='boolean'))throw Error('Confirm protection settings');
  const next={screen:q.screen,inspect:q.inspect,privacy:q.privacy},old=insProtection_();
  props().setProperty('GURUKUL_PROTECTION_V1',JSON.stringify(next));insCache_()?.delete(':access');insCache_()?.delete(':protection');audit(u,'SECURITY_SETTINGS',JSON.stringify({old,next}));return next;
 }
 if(['desk','postNotice','closeNotice','approveApplication','applicationDetail','mySlips','mySlip'].includes(q.op))return deskRoute_(u,q);
 if(q.op==='liveOpen'){insRequire_(u,'live','view');return {url:'https://rahul-maskare.github.io/live/#admin'};}

 const op=q.op;
 if(op==='brandingGet'||op==='brandingSave'){if(!insIsDeveloper_(u))throw Error('Developer only');return op==='brandingGet'?publicBrand_():saveBrand_(u,q);}
 if(op==='access')return insAccess_(u);
 if(op==='tvSummary')return insTvSummary_(u);
 if(insDisplayOnly_(u))throw Error('Display-only account: operation not permitted');
 if(['mailInfo','mailContacts','mailSend','mailHistory','mailDraft'].includes(op))return mailRoute_(u,q);
 if(['releasePlan','releaseApply','developerOverview','developerPreview','grantBatchPlan','grantBatchApply','operationsOverview'].includes(op))return insWorkflowRoute_(u,q);
 if(['releaseList','releaseSave','releaseBulk'].includes(op)){
  if(!insIsDeveloper_(u))throw Error('Developer only');const release=insRelease_();
  if(op==='releaseList')return insReleaseCatalog_();
  if(typeof q.enabled!=='boolean'||q.confirm!==true)throw Error('Confirm valid module release change');
  if(op==='releaseBulk'){
   // A single contiguous write preserves existing registry rows and avoids per-module calls.
   const existing=insRows_('Module_Registry'),byId=new Map(existing.map(r=>[r.id,r])),stamp=insNow_();
   const all=[...existing.filter(r=>!Object.prototype.hasOwnProperty.call(INS_MODULES,r.id)),...Object.keys(INS_MODULES).map(id=>({...byId.get(id),id,enabled:q.enabled,actor:u.UserID,updatedAt:stamp}))];
   const matrix=all.map(r=>{const {_row,...data}=r;return [data.id,data.updatedAt,JSON.stringify(data)];});
   const sh=sheet('Module_Registry',INS_HEAD);if(sh.getRange(1,1,1,3).getDisplayValues()[0].join('|')!==INS_HEAD.join('|'))throw Error('Existing sheet header conflict');
   if(matrix.length+1>sh.getMaxRows())sh.insertRowsAfter(sh.getMaxRows(),matrix.length+1-sh.getMaxRows());
   sh.getRange(2,1,matrix.length,3).setNumberFormat('@').setValues(matrix);
   if(requestRows){requestRows.delete('Module_Registry');insCache_()?.delete('Module_Registry');insCache_()?.delete(':release');insCache_()?.delete(':access');}
   audit(u,'DEVELOPER_RELEASE_BULK',(q.enabled?'Publish':'Unpublish')+' all '+Object.keys(INS_MODULES).length+' modules');
   return insAccess_(u);
  }
  if(!Object.prototype.hasOwnProperty.call(INS_MODULES,q.module))throw Error('Unknown module');
  const old=insGet_('Module_Registry',q.module);insWrite_('Module_Registry',{...old,id:q.module,enabled:q.enabled,actor:u.UserID});audit(u,'DEVELOPER_RELEASE',q.module+' '+(old?.enabled===true)+' -> '+q.enabled);return insAccess_(u);
 }
 switch(op){
  case 'grantUsers':insNeedAdmin_(u);insRequire_(u,'permissions');return {reportClasses:insAllowed_(u,'reports')?activeClasses():[],users:users().filter(x=>insStaff_(x)||insIsDeveloper_(u)&&x.Role==='ADMIN').map(x=>({...insPerson_(x),active:x.Active==='TRUE'})),targets:users().filter(x=>x.Role==='STUDENT'||insStaff_(x)).map(x=>({...insPerson_(x),active:x.Active==='TRUE'})),modules:Object.entries(INS_MODULES).filter(([id])=>insAllowed_(u,id,'view')).map(([id,name])=>({id,name,released:insRelease_()[id]===true,isNew:INS_NEW.includes(id),category:insModuleCategory_(id),level:id.startsWith('exam_')||['marks','timetable','payslip','admission_call','public_results'].includes(id)?'sub':'main',adminOnly:[...Object.keys(WORK318),'mail','operations','notices','public_results'].includes(id),parents:insParents_(id,true).filter(p=>insAllowed_(u,p,'view')).map(p=>({id:p,name:INS_MODULES[p]})),actions:INS_ACTIONS.filter(a=>insAllowed_(u,id,a))}))};
  case 'grantGet':insNeedAdmin_(u);insRequire_(u,'permissions');{const p=users().find(x=>x.UserID===q.userId&&(insStaff_(x)||insIsDeveloper_(u)&&x.Role==='ADMIN'));if(!p)throw Error('Select authorized account');return insVisibleGrants_(u,p);}
  case 'grantSave':return insSaveGrant_(u,q);
  case 'payrollConfig':insNeedAdmin_(u);insRequire_(u,'payroll','settings');return {people:users().filter(x=>insStaff_(x)&&x.Active==='TRUE').map(insPerson_),policies:insRows_('Payroll_Policies').map(insPublic_),structures:q.userId?insRows_('Salary_Structures').filter(x=>x.userId===q.userId).map(insPublic_):[]};
  case 'policySave':return insPolicySave_(u,q);
  case 'structureSave':return insStructureSave_(u,q);
  case 'salaryTargets':case 'payrollTargets':{const module=op==='salaryTargets'?'salary':'payroll';insRequire_(u,module);return users().filter(x=>insStaff_(x)&&insScope_(u,module,x)).map(insPerson_);}
  case 'salary':case 'salaryPrint':return insSalary_(u,q,'salary',op==='salaryPrint'?'print':'view');
  case 'payrollDetail':case 'payrollPrint':return insSalary_(u,q,'payroll',op==='payrollPrint'?'print':'view');
  case 'payrollOverview':return insPayrollOverview_(u,q);
  case 'payrollFinalize':return insFinalize_(u,q);
  case 'payment':return insPayment_(u,q);
  case 'resignation':case 'resignationPrint':insRequire_(u,'resignation',op==='resignationPrint'?'print':'view');if(!insStaff_(u))throw Error('Staff only');return {person:insPerson_(u),school:schoolInfo_(),today:fmt('yyyy-MM-dd')};
  case 'attendanceAnalytics':return insAttendance_(u,q);
  case 'analyticsOptions':return insAnalyticsOptions_(u);
  case 'academicAnalytics':return insAcademic_(u,q);
  case 'analyticsAlerts':return insAlerts_(u,q);
  case 'analyticsPrint':insRequire_(u,'analytics','print');return insAttendance_(u,q);
  case 'analyticsExport':insRequire_(u,'analytics','export');return insAttendance_(u,q);
  case 'taskOptions':insNeedAdmin_(u);insRequire_(u,'tasks');return users().filter(x=>insStaff_(x)&&x.Active==='TRUE').map(insPerson_);
  case 'tasks':return insTasks_(u,q);
  case 'taskSave':return insTaskSave_(u,q);
  case 'taskSubmit':case 'taskReview':return insTaskUpdate_(u,q);
  case 'performance':return insPerformance_(u,q);
  case 'studentRanks':return insStudentRanks_(u,q);
  case 'performancePolicy':return insRuleSave_(u,q);
  case 'awardPrint':insRequire_(u,'performance','print');{const award=insGet_('Employee_Awards',q.id);if(!award||award.status!=='FINALIZED')throw Error('Finalized award not found');const p=insTarget_(u,'performance',award.userId,true,'print');return {award:insPublic_(award),person:insPerson_(p),school:schoolInfo_()};}
  default:throw Error('Unsupported institutional operation. Update the Apps Script backend and web/APK to the same release.');
 }
}
function insExamOperationGate_(u,q){
 const op=q.op,choices={
 sessionSave:['sessions'],sessionCopy:['sessions'],currentRoster:['classes'],enroll:['classes'],subjectSave:['subjects'],assignSubject:['classes'],gradeSave:['grading'],examSave:['exams','supplementary'],componentSave:['exams'],roster:['marks'],marksSave:['marks'],markCorrect:['marks'],results:['results','merit','supplementary'],reportResults:['reports'],publish:['results'],withdraw:['results'],annualSave:['annual'],annualRules:['annual','marksheet'],annual:['annual'],roomSave:['timetable','seating'],timetableSave:['timetable','invigilation'],timetableGenerate:['timetable','invigilation'],timetableList:['timetable','invigilation'],substituteOptions:['timetable','invigilation'],timetablePublishList:['timetable','invigilation'],timetablePrint:['timetable','invigilation'],timetablePublish:['timetable','invigilation'],grantList:['permissions'],grantSave:['permissions'],syllabusGet:['syllabus'],syllabusSave:['syllabus'],paperGet:['syllabus'],paperSave:['syllabus'],attendanceList:['attendance'],attendanceSave:['attendance'],categories:['assessments'],categoriesSave:['assessments'],assessmentList:['assessments'],assessmentSave:['assessments'],seatingList:['seating'],seatingSave:['seating'],printRoster:['admit','marksheet'],markPrint:['marksheet'],markPrintBatch:['marksheet'],annualPrint:['marksheet','annual'],templatePrint:['marksheet'],admitPrint:['admit'],dashboard:['dashboard','intelligence'],settingsGet:['automation'],settingsSave:['automation'],history:['history']};
 // Administrator grants can be restricted by the authenticated developer;
 // configuration handlers that previously required only ADMIN must respect
 // the assigned operation as well as the released section.
 const adminActions={sessionSave:'create',sessionCopy:'create',enroll:'update',subjectSave:'create',assignSubject:'update',gradeSave:'create',examSave:'create',componentSave:'update',marksSave:'create',markCorrect:'update',reportResults:q.format==='csv'?'export':'print',publish:'finalize',withdraw:'finalize',annualSave:'update',roomSave:'update',timetableSave:'update',timetableGenerate:'update',timetablePrint:'print',timetablePublish:'finalize',grantSave:'settings',syllabusSave:'update',paperSave:'update',attendanceSave:'update',categoriesSave:'update',assessmentSave:'update',seatingSave:'update',markPrint:'print',markPrintBatch:'print',annualPrint:'print',templatePrint:'print',admitPrint:'print',settingsSave:'settings'};
 const action=u.Role==='ADMIN'?(adminActions[op]||'view'):'view';
 if(choices[op]&&!choices[op].some(k=>insAllowed_(u,'exam_'+k,action)))throw Error('Examination section not released or permission denied');
 const marks=['roster','marksSave','markCorrect','results','reportResults','publish','withdraw','annualSave','annualRules','annual','categories','categoriesSave','assessmentList','assessmentSave','markPrint','markPrintBatch','annualPrint','templatePrint','dashboard'],timetable=['roomSave','timetableSave','timetableGenerate','timetableList','substituteOptions','timetablePublishList','timetablePrint','timetablePublish','seatingList','seatingSave'];
 if(marks.includes(op))insRequire_(u,'marks',op.includes('Print')?'print':op==='marksSave'?'create':op==='markCorrect'?'update':['publish','withdraw'].includes(op)?'finalize':'view');
 if(timetable.includes(op))insRequire_(u,'timetable',op==='timetablePrint'?'print':op==='timetablePublish'?'finalize':['roomSave','timetableSave','timetableGenerate','seatingSave'].includes(op)?'update':'view');
 if(['grantList','grantSave'].includes(op))insRequire_(u,'permissions',op==='grantSave'?'settings':'view');
 if(op==='reportResults')insRequire_(u,'reports',q.format==='csv'?'export':'print');
}

// 3.14 dependency-aware release and assignment workflows. Preview is read-only;
// commit recomputes the plan under the existing authenticated request lock.
function insReleaseCatalog_(){
 const stored=insStoredRelease_(),effective=insResolveRelease_(stored);
 return Object.entries(INS_MODULES).map(([id,name])=>({id,name,category:insModuleCategory_(id),level:id.startsWith('exam_')||['marks','timetable','payslip','admission_call','public_results'].includes(id)?'sub':'main',enabled:effective[id],stored:stored[id],parents:insParents_(id).map(p=>({id:p,name:INS_MODULES[p],enabled:effective[p]}))}));
}
function insSelection_(q){
 if(typeof q.enabled!=='boolean'||!Array.isArray(q.ids)||!q.ids.length||q.ids.length>Object.keys(INS_MODULES).length||q.ids.some(id=>typeof id!=='string'||!Object.prototype.hasOwnProperty.call(INS_MODULES,id)))throw Error('Select valid modules and an action');
 return [...new Set(q.ids)].sort();
}
function insReleasePlan_(u,q){
 if(!insIsDeveloper_(u))throw Error('Developer only');
 const ids=insSelection_(q),before=insStoredRelease_(),after={...before},selected=new Set(ids),related=new Set();
 function enable(id){for(const p of insParents_(id)){if(!selected.has(p))related.add(p);enable(p);}after[id]=true;}
 if(q.enabled)ids.forEach(enable);else{
  ids.forEach(id=>after[id]=false);
  // Cascade through every ancestor, including an intermediate parent which
  // was already disabled, so no hidden stored descendant is left pending.
  const affected=new Set(ids);let changed=true;while(changed){changed=false;for(const id of Object.keys(after))if(!affected.has(id)&&insParents_(id).some(p=>affected.has(p))){affected.add(id);changed=true;}}
  for(const id of affected)if(!selected.has(id)&&after[id]){related.add(id);after[id]=false;}
 }
 const oldEffective=insResolveRelease_(before),newEffective=insResolveRelease_(after);
 const describe=id=>({id,name:INS_MODULES[id],category:insModuleCategory_(id),storedBefore:before[id],storedAfter:after[id],before:oldEffective[id],after:newEffective[id],parents:insParents_(id).map(p=>({id:p,name:INS_MODULES[p]}))});
 return {enabled:q.enabled,ids,selected:ids.map(describe),related:[...related].filter(id=>!selected.has(id)).map(describe),changes:Object.keys(before).filter(id=>before[id]!==after[id]||oldEffective[id]!==newEffective[id]).map(describe),revision:hmac(JSON.stringify([u.UserID,ids,q.enabled,before])),after};
}
function insAuditSelection_(u,action,target,enabled,ids){
 const correlation=Utilities.getUuid(),base=correlation+' '+(enabled?'enable':'disable')+(target?' '+String(target).slice(0,70):'');
 // Audit_Log Details is bounded to 300 characters. Chunk the IDs so none
 // are silently lost to the existing safe-cell length limit.
 let chunk=[];for(const id of ids){if((base+' '+[...chunk,id].join(',')).length>280){audit(u,action,base+' '+chunk.join(','));chunk=[];}chunk.push(id);}
 if(chunk.length||!ids.length)audit(u,action,base+' '+(chunk.join(',')||'(no stored change)'));
}
function insCommitRelease_(u,plan){
 const existing=insRows_('Module_Registry'),map=new Map(existing.map(r=>[r.id,r])),stamp=insNow_();
 for(const c of plan.changes)if(c.storedBefore!==c.storedAfter)map.set(c.id,{...map.get(c.id),id:c.id,enabled:c.storedAfter,updatedAt:stamp,actor:u.UserID});
 const matrix=[...map.values()].map(({_row,...r})=>[r.id,r.updatedAt||stamp,JSON.stringify(r)]);
 if(matrix.length){const sh=sheet('Module_Registry',INS_HEAD);if(sh.getRange(1,1,1,3).getDisplayValues()[0].join('|')!==INS_HEAD.join('|'))throw Error('Existing sheet header conflict');if(matrix.length+1>sh.getMaxRows())sh.insertRowsAfter(sh.getMaxRows(),matrix.length+1-sh.getMaxRows());sh.getRange(2,1,matrix.length,3).setNumberFormat('@').setValues(matrix);}
 if(requestRows){requestRows.delete('Module_Registry');insCache_()?.delete('Module_Registry');insCache_()?.delete(':release');insCache_()?.delete(':access');}
 insAuditSelection_(u,'DEVELOPER_RELEASE_SELECTION','',plan.enabled,plan.changes.map(x=>x.id));
 return {catalog:insReleaseCatalog_(),changed:plan.changes.length};
}
function insGrantBatchPlan_(u,q){
 insNeedAdmin_(u);insRequire_(u,'permissions','settings');
 const target=users().find(x=>x.UserID===q.userId&&(insStaff_(x)||insIsDeveloper_(u)&&x.Role==='ADMIN'));if(!target)throw Error('Select an authorized account');
 if(insDisplayOnly_(target))throw Error('Dedicated TV accounts must be configured in individual permissions');
 const ids=insSelection_(q),old=insGet_('User_Module_Permissions',target.UserID),before=old?.modules||{},next=JSON.parse(JSON.stringify(before)),targetAdmin=target.Role==='ADMIN',selected=new Set(ids),added=new Set();
 function validate(id){if(id==='tv_display'||!targetAdmin&&[...Object.keys(WORK318),'mail','operations','notices','public_results'].includes(id)||!insAllowed_(u,id,'view')||!insRelease_()[id])throw Error('Not available for quick assignment: '+INS_MODULES[id]);}
 function enable(id){
  validate(id);for(const p of insParents_(id,true)){if(!selected.has(p))added.add(p);enable(p);}
  // Existing enabled permissions and richer scopes are never overwritten.
  // An unrestricted administrator already has the published module.
  if(next[id]?.enabled===true&&next[id].actions?.includes('view')||targetAdmin&&!next[id])return;
  next[id]={...(next[id]||{scope:targetAdmin?'institution':INS_NEW.includes(id)?'own':'assigned',selected:[]}),enabled:true,actions:['view']};
 }
 ids.forEach(id=>{validate(id);if(q.enabled)enable(id);else next[id]={...(next[id]||{actions:['view'],scope:targetAdmin?'institution':INS_NEW.includes(id)?'own':'assigned',selected:[]}),enabled:false};});
 const changed=Object.keys(next).filter(id=>JSON.stringify(before[id])!==JSON.stringify(next[id]));
 return {target:insPerson_(target),enabled:q.enabled,ids,related:[...added].map(id=>({id,name:INS_MODULES[id]})),changes:changed.map(id=>({id,name:INS_MODULES[id],enabled:next[id].enabled,actions:next[id].actions,scope:next[id].scope})),revision:hmac(JSON.stringify([u.UserID,target.UserID,ids,q.enabled,before,perms(target).deny_report===true,insRelease_(),insAccess_(u).capabilities])),next,old};
}
function insObserveActivity_(u){
 // Ephemeral, throttled observation of authenticated session activity only.
 // Never claim this is a live connection or a session/token inventory.
 try{const c=CacheService.getScriptCache(),key='ins_seen_'+hmac(u.UserID).slice(0,32),previous=c.get(key),now=Date.now();if(!previous||now-Number(previous)>60000)c.put(key,String(now),600);}catch(_){}
}
function insRecentActivity_(p){try{const v=Number(CacheService.getScriptCache().get('ins_seen_'+hmac(p.UserID).slice(0,32))||0);return v&&Date.now()-v<=600000?new Date(v).toISOString():null;}catch(_){return null;}}
function insLogTail_(name,head,max=100){
 const sh=sheet(name,head),n=Math.min(Math.max(0,sh.getLastRow()-1),max);
 return n?sh.getRange(sh.getLastRow()-n+1,1,n,head.length).getDisplayValues().map(row=>Object.fromEntries(head.map((k,i)=>[k,row[i]]))):[];
}
function insDeveloperOverview_(u){
 if(!insIsDeveloper_(u))throw Error('Developer only');
 const accounts=users().filter(p=>p.Role==='ADMIN'||insStaff_(p)).map(p=>({...insPerson_(p),active:p.Active==='TRUE'}));
 const log=insLogTail_('Login_Log',LOGH),errors=insLogTail_('Error_Log',ERRH),release=insReleaseCatalog_();
 return {accounts,published:release.filter(x=>x.enabled).length,total:release.length,blocked:release.filter(x=>x.stored&&!x.enabled).length,loginFailures:log.filter(x=>x.Result==='FAIL').length,errors:errors.length,lastBackup:props().getProperty('LAST_BACKUP')||null,recentLogins:log.filter(x=>x.Result==='OK'&&accounts.some(p=>p.id===x.UserID)).slice(-12).reverse().map(x=>({id:x.UserID,time:x.Timestamp})),serverTime:insNow_()};
}
function insDeveloperPreview_(u,q){
 if(!insIsDeveloper_(u))throw Error('Developer only');
 const p=users().find(x=>x.UserID===q.userId&&(x.Role==='ADMIN'||insStaff_(x)));if(!p)throw Error('Choose a registered administrator, teacher or employee');
 const a=insAccess_(p),enabled=p.Active==='TRUE',modules=Object.keys(INS_MODULES).filter(id=>enabled&&a.modules[id]).map(id=>({id,name:INS_MODULES[id],category:insModuleCategory_(id),actions:a.capabilities[id],scope:insGrant_(p)[id]?.scope||(p.Role==='ADMIN'?'institution':'assigned')}));
 const raw=enabled?insClientPerms_(p):{},navigationInputs={institution:a,can_mark_student_attendance:raw.can_mark_student_attendance===true,deny_mark:raw.deny_mark===true,deny_roster:raw.deny_roster===true,deny_report:raw.deny_report===true,deny_exam:raw.deny_exam===true,...(raw.examGrant?{examGrant:{enabled:raw.examGrant.enabled===true,actions:raw.examGrant.actions||[],from:raw.examGrant.from||'',until:raw.examGrant.until||''}}:{})};
 return {person:{...insPerson_(p),active:enabled},displayOnly:a.displayOnly,modules,navigationInputs,recentActivity:insRecentActivity_(p),lastLogin:insLogTail_('Login_Log',LOGH).filter(x=>x.UserID===p.UserID&&x.Result==='OK').pop()?.Timestamp||null,serverTime:insNow_()};
}
function insOperationsOverview_(u){
 insNeedAdmin_(u);insRequire_(u,'operations');
 const counts=[],issues=[],all=users().filter(x=>x.Active==='TRUE'),today=fmt('yyyy-MM-dd');
 const add=(key,label,value,detail)=>issues.push({key,label,value,detail});
 if(insAllowed_(u,'users')){counts.push({label:'Active staff',value:all.filter(insStaff_).length});add('office','Staff without email',all.filter(x=>insStaff_(x)&&!String(x.Email||'').trim()).length,'Review existing staff contact information');}
 if(insAllowed_(u,'students')){counts.push({label:'Active students',value:all.filter(x=>x.Role==='STUDENT').length});add('office','Students without class',all.filter(x=>x.Role==='STUDENT'&&!x.Class_Or_Dept).length,'Review current enrollment');}
 if(insAllowed_(u,'attendance')){const hol=new Map(rows('Holidays').map(x=>[x.Date,x.Type])),off=insOff_(today,hol);for(const kind of ['Staff','Students']){const ix=insAttendanceIndex_([today],kind),people=all.filter(x=>kind==='Staff'?insStaff_(x):x.Role==='STUDENT');let pending=0,conflict=0;for(const p of people){const st=insState_(ix.get(p.UserID+'|'+today),off);if(st==='Pending')pending++;if(st==='Conflict')conflict++;}add(kind==='Staff'?'office':'class',kind+' attendance not marked',pending,off||'Today · verify before any correction');add(kind==='Staff'?'office':'class',kind+' attendance conflicts',conflict,'Review source records');}}
 if(insAllowed_(u,'tasks'))add('employee','Overdue responsibilities',insRows_('Responsibilities').filter(r=>r.due&&r.due<today&&r.state!=='VERIFIED'&&r.state!=='CANCELLED').length,'Review assigned responsibility status');
 return {today,counts,issues,updatedAt:insNow_(),tools:Object.keys(WORK318).filter(k=>insAllowed_(u,k)).map(k=>[k,WORK318[k][0]])};
}
function insWorkflowRoute_(u,q){
 switch(q.op){
 case 'releasePlan':{const {after,...plan}=insReleasePlan_(u,q);return plan;}
 case 'releaseApply':{const plan=insReleasePlan_(u,q);if(q.confirm!==true||q.revision!==plan.revision)throw Error('Publication changed. Review the updated plan before applying.');return insCommitRelease_(u,plan);}
 case 'grantBatchPlan':{const {next,old,...plan}=insGrantBatchPlan_(u,q);return plan;}
 case 'grantBatchApply':{const plan=insGrantBatchPlan_(u,q);if(q.confirm!==true||q.revision!==plan.revision)throw Error('Permissions changed. Review again.');if(plan.changes.length){insWrite_('User_Module_Permissions',{...plan.old,id:plan.target.id,modules:plan.next,actor:u.UserID});insAuditSelection_(u,'MODULE_GRANT_SELECTION',plan.target.id,q.enabled,plan.changes.map(x=>x.id));}if(q.enabled&&plan.ids.includes('reports')){const target=users().find(p=>p.UserID===plan.target.id);if(target)insEnableReportLegacy_(u,target);}return {saved:true,changed:plan.changes.length,grants:Object.fromEntries(Object.entries(plan.next).filter(([id])=>insAllowed_(u,id,'view')))};}
 case 'developerOverview':return insDeveloperOverview_(u);
 case 'developerPreview':return insDeveloperPreview_(u,q);
 case 'operationsOverview':return insOperationsOverview_(u);
 }
 throw Error('Unknown workflow operation');
}

// Public school desk. Only active notices leave the authenticated area.
const DESK_TYPES_=['notices','admission_call','public_results'];
function deskActive_(n){
 const today=fmt('yyyy-MM-dd');
 return DESK_TYPES_.includes(n.kind)&&!n.closed&&n.start<=today&&today<=n.end&&insRelease_()[n.kind]===true;
}
function deskFeed_(){
 if(!DESK_TYPES_.some(k=>insRelease_()[k]))return [];
 return insRows_('School_Notices').filter(deskActive_).map(({id,kind,title,message,end,placement})=>({id,kind,title,message,end,placement}));
}
function deskSchool_(){
 const b=schoolInfo_(),p=props();
 return {name:b.name,location:b.address||b.branch,email:b.email,phone:b.phone,logoUrl:b.logoUrl,udiseCode:b.dise,
 recognitionCode:p.getProperty('RECOGNITION_CODE')||'',registrationNo:p.getProperty('REGISTRATION_NO')||'',schoolCode:p.getProperty('SCHOOL_CODE')||''};
}
function deskOptions_(n){
 if(n.kind==='admission_call')return activeClasses().filter(x=>!n.classes||n.classes.includes(x));
 if(n.kind!=='public_results')return [];
 const pub=ex3Read_('Publications').filter(x=>x.status==='PUBLISHED'),classes=new Map(classRecords().map(x=>[x.ClassID,x.Name])),out=[];
 const exams=new Map(ex3Read_('Exams').map(x=>[x.id,x.name]));
 for(const p of pub){
  if(!classes.has(p.classId)||!exams.has(p.examId))continue;
  const key=JSON.stringify([p.examId,p.classId,p.section]);
  if(!out.some(x=>x.key===key))out.push({key,className:classes.get(p.classId),label:exams.get(p.examId)+' '+p.section,examId:p.examId,classId:p.classId,section:p.section});
 }
 for(const rule of ex3Read_('Annual_Rules').filter(x=>x.mode==='COMBINED'&&x.exams.length===3)){
  for(const section of new Set(pub.filter(x=>x.classId===rule.classId).map(x=>x.section))){
   if(rule.exams.every(t=>pub.some(x=>x.examId===t.id&&x.classId===rule.classId&&x.section===section)))out.push({key:JSON.stringify(['annual',rule.id,section]),className:classes.get(rule.classId),label:rule.name+' · Original annual format '+section,ruleId:rule.id,classId:rule.classId,section});
  }
 }
 return n.keys?out.filter(o=>n.keys.includes(o.key)):out;
}
function deskLimit_(op,id){
 const cache=CacheService.getScriptCache();
 for(const [key,max,seconds] of [['desk:'+op,100,60],['desk:'+op+':'+hmac('public:'+id),8,600]]){
  const count=Number(cache.get(key)||0);if(count>=max)throw Error('Too many requests. Try again later.');cache.put(key,String(count+1),seconds);
 }
}
function schoolPublic_(q){
 if(q.op==='feed')return deskFeed_();
 const n=insGet_('School_Notices',q.id);
 if(!n||!deskActive_(n))throw Error('This notice has closed.');
 if(q.op==='options')return {choices:deskOptions_(n),schoolInfo:deskSchool_(),session:currentSession(),date:fmt('yyyy-MM-dd')};
 const id=admissionIdentity_({sssm:q.samagra});
 if(q.op==='result'&&n.kind==='public_results'){
  deskLimit_('result',id);
  const option=deskOptions_(n).find(x=>x.key===q.key);
  const profiles=rows('Directory|Student_Admission',ADMISSION_FIELDS).filter(x=>x.Samagra===id);
  const sid=profiles.length?admissionStudentId(profiles[0]):'';
  const publisher=n.actor==='DEVELOPER'?insEffectiveActor_(insDeveloper_()):users().find(x=>x.UserID===n.actor&&x.Active==='TRUE'&&x.Role==='ADMIN');
  try{
   if(!option||!publisher||!insAllowed_(publisher,'public_results','finalize')||!sid||!q.dob||studentAdmission(sid,currentSession()).DOB!==q.dob)throw Error();
   const query={...option,studentId:sid};
   const d=option.ruleId?ex3TemplatePrint_(publisher,query):ex3StudentPrint_(publisher,query,'marksheet.print');
   if(d.publication.status!=='PUBLISHED')throw Error();
   const s=d.student;
   d.student={name:s.name,id,roll:s.roll,className:s.className,section:s.section,session:s.session,admissionNo:s.admissionNo};
   d.result.subjects=d.result.subjects.map(({name,obtained,max,percentage,grade,passing})=>({name,obtained,max,percentage,grade,passing}));
   delete d.result.assessments;d.assessments=[];delete d.result.remarks;
   return d;
  }catch(_){throw Error('Check class, exam, Samagra ID and date of birth, or contact the school for the published result.');}
 }
 if(q.op!=='apply'||n.kind!=='admission_call')throw Error('Unavailable');
 deskLimit_('apply',id);
 if(!deskOptions_(n).includes(q.cls)||q.session!==currentSession()||q.consent!==true)throw Error('Check class, session and guardian confirmation');
 const existing=insGet_('Admission_Requests',id),request=insText_(q.request,'submission reference',64);
 const fingerprint=hmac(JSON.stringify([n.id,q.cls,q.session,id,q.student,q.photo||'']));
 if(existing&&existing.request===request&&existing.status==='PENDING'&&existing.fingerprint===fingerprint)return {applicationNo:existing.number,date:existing.date};
 if(existing||users().some(x=>x.UserID===id)||rows('Directory|Student_Admission',ADMISSION_FIELDS).some(x=>x.Samagra===id))throw Error('Cannot register twice. Contact the school.');
 const input=q.student||{},data={classes:q.cls,sssm:id},extra={};
 const map={name:'name',fatherName:'father',motherName:'mother',dob:'dob',mobile:'phone',category:'category',caste:'caste',aadhaarNo:'aadhaar',ifscCode:'ifsc',bankAccountNo:'bank',apaarId:'apaar',studentPenId:'pen'};
 for(const [key,dest] of Object.entries(map))data[dest]=insText_(input[key],key,100,['name','fatherName','motherName','dob','mobile'].includes(key));
 for(const key of 'grandfatherName occupation annualFamilyIncome dobInWords motherTongue birthPlace birthState nationality familyId whatsappNo bplAplCardNo bankName'.split(' '))extra[key]=insText_(input[key],key,100,false);
 for(const key of ['permanentAddress','currentAddress','previousExam']){
  extra[key]={};for(const field of key==='previousExam'?['marksObtained','percentage','schoolName']:['villageCity','post','houseNoLocality','tehsil','district'])extra[key][field]=insText_(input[key]?.[field],field,80,false);
 }
 if(extra.whatsappNo&&!/^\d{10}$/.test(extra.whatsappNo)||data.apaar&&!/^\d{12}$/.test(data.apaar))throw Error('Check WhatsApp and APAAR numbers');
 if(extra.previousExam.percentage)ex3Num_(extra.previousExam.percentage,'percentage',0,100);
 const date=fmt('yyyy-MM-dd');admissionValues(data,{},date);
 const number='APP-'+date.slice(0,4)+'-'+Utilities.getUuid().slice(0,12);
 if(q.photo&&!/^data:image\/(jpeg;base64,\/9j\/|png;base64,iVBORw0KGgo)/.test(q.photo))throw Error('Use a JPEG or PNG photo');
 const photo=q.photo?privateStudentPhoto(id,q.photo):'';
 insWrite_('Admission_Requests',{id,number,date,request,fingerprint,cls:q.cls,session:q.session,notice:n.id,status:'PENDING',data,extra,photo});
 return {applicationNo:number,date};
}
function deskReviewers_(cls){
 return users().filter(t=>t.Active==='TRUE'&&t.Role==='TEACHER'&&classes(t).includes(cls)&&insAllowed_(t,'admission_call','finalize')&&insAllowed_(t,'admission','create')&&perms(t).can_admit_students===true&&!perms(t).deny_admitStudent);
}
function deskRoute_(u,q){
 const admin=u.Role==='ADMIN';
 if(q.op==='mySlips'||q.op==='mySlip'){
  insRequire_(u,'payslip',q.print===true?'print':'view');insRequire_(u,'salary');
  if(!insStaff_(u)||!insScope_(u,'salary',u))throw Error('Own salary only');
  if(q.op==='mySlips')return [...new Set(insRows_('Payroll_Records').filter(x=>x.userId===u.UserID&&x.status==='FINALIZED').map(x=>x.month))].sort().reverse();
  const f=insPayrollCurrent_(u,q.month);if(!f||f.status!=='FINALIZED')throw Error('Finalized slip unavailable');
  return {person:f.person,month:f.month,school:f.school,final:insPublic_(f)};
 }
 const kinds=DESK_TYPES_.filter(k=>insAllowed_(u,k));
 if(!kinds.length)throw Error('School desk unavailable');
 const reviews=new Map();
 function mine(r){
  if(!kinds.includes('admission_call')||!insAllowed_(u,'admission_call','finalize')||!insAllowed_(u,'admission','create'))return false;
  if(!reviews.has(r.cls))reviews.set(r.cls,deskReviewers_(r.cls));
  const list=reviews.get(r.cls);return list.length?list.some(t=>t.UserID===u.UserID):admin;
 }
 if(q.op==='desk'){
  const publish=admin?kinds.filter(k=>insAllowed_(u,k,'finalize')):[];
  const requests=kinds.includes('admission_call')?insRows_('Admission_Requests').filter(r=>r.status==='PENDING'&&mine(r)).map(r=>({id:r.id,number:r.number,name:r.data.name,cls:r.cls,date:r.date})):[];
  return {publish,requests,classes:publish.includes('admission_call')?activeClasses():[],results:publish.includes('public_results')?deskOptions_({kind:'public_results'}):[],notices:admin?insRows_('School_Notices').filter(n=>publish.includes(n.kind)&&!n.closed).map(({id,title,start,end})=>({id,title,start,end})):[]};
 }
 if(q.op==='postNotice'){
  insNeedAdmin_(u);if(!DESK_TYPES_.includes(q.kind)||!['banner','popup','both'].includes(q.placement))throw Error('Choose notice type and placement');
  insRequire_(u,q.kind,'finalize');
  const n={id:Utilities.getUuid(),actor:u.UserID,kind:q.kind,title:insText_(q.title,'title',100),message:insText_(q.message,'message',800,false),start:insDate_(q.start,'start'),end:insDate_(q.end,'end'),placement:q.placement};
  if(n.end<n.start||n.end<fmt('yyyy-MM-dd'))throw Error('Choose valid display dates');
  if(n.kind!=='notices'){
   const key=n.kind==='admission_call'?'classes':'keys',valid=deskOptions_(n).map(x=>x.key||x);
   if(!Array.isArray(q.choices)||!q.choices.length||!q.choices.every(x=>valid.includes(x)))throw Error('Choose valid classes or results');
   n[key]=[...new Set(q.choices)];
  }
  insWrite_('School_Notices',n);audit(u,'NOTICE_PUBLISHED',n.id);return true;
 }
 if(q.op==='closeNotice'){
  insNeedAdmin_(u);const n=insGet_('School_Notices',q.id);if(!n)throw Error('Unknown notice');insRequire_(u,n.kind,'finalize');insWrite_('School_Notices',{...n,closed:true});audit(u,'NOTICE_CLOSED',n.id);return true;
 }
 const r=insGet_('Admission_Requests',q.id);
 if(!r||r.status!=='PENDING'||!mine(r))throw Error('No assigned application');
 if(q.op==='applicationDetail'){
  const {name,father,mother,dob,phone}=r.data;return {name,father,mother,dob,phone,cls:r.cls,number:r.number,session:r.session};
 }
 if(q.op!=='approveApplication'||q.confirm!==true||r.session!==currentSession())throw Error('Check session and confirm approval');
 const enrollment='ADM-'+r.number.slice(4),prior=studentAdmission(r.id,r.session);
 if(!users().some(x=>x.UserID===r.id)){
  const addr=r.extra.currentAddress;
  admitStudent(u,{...r.data,address:Object.values(addr).filter(Boolean).join(', ').slice(0,300),enrollment,enrollmentDate:fmt('yyyy-MM-dd')},r);
 }else if(prior.Enrollment!==enrollment)throw Error('Student already registered');
 const saved=studentAdmission(r.id,r.session);
 if(saved.Enrollment!==enrollment||!saved.Roll)throw Error('Enrollment not confirmed. Retry review.');
 // Never guess a section or change a locked academic session.
 let roster='Use Exam Management to assign an academic section';
 if(insRelease_().exam){
  const sessions=ex3Read_('Sessions').filter(x=>x.name===r.session&&x.status==='ACTIVE');
  const cl=classRecords().find(x=>x.Name===r.cls&&x.Active==='TRUE');
  if(sessions.length===1&&cl){
   const sid=sessions[0].id,en=ex3Read_('Enrollments').filter(x=>x.sessionId===sid);
   if(en.some(x=>x.studentId===r.id))roster='Already on exam roster';
   else if(!en.some(x=>x.classId===cl.ClassID&&x.section)&&!ex3Read_('Components').some(x=>x.classId===cl.ClassID&&x.section)){
    ex3Append_('Enrollments',[{id:JSON.stringify([sid,r.id]),sessionId:sid,classId:cl.ClassID,section:'',studentId:r.id,roll:saved.Roll,classLabel:r.cls,updatedAt:ex3Now_()}]);
    roster='Enrolled in the active academic session';
   }
  }
 }
 insWrite_('Admission_Requests',{id:r.id,_row:r._row,number:r.number,status:'ENROLLED',cls:r.cls,session:r.session,approvedBy:u.UserID,date:r.date});
 audit(u,'APPLICATION_ENROLLED',r.number);
 return {school:schoolInfo_(),number:r.number,session:r.session,student:r.data.name,cls:r.cls,enrollment,roster,roll:saved.Roll,date:fmt('yyyy-MM-dd')};
}

// Attendance decisions are captured at entry. Later release changes never reprice saved days.
function minute318_(v){
 if(typeof v!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))throw Error('Use a valid 24-hour time');
 return Number(v.slice(0,2))*60+Number(v.slice(3));
}
function timedHalf318_(r){return !!r?.['In Time']&&r.Mode==='Half-Day'&&String(r.Remarks).startsWith('Arrival cutoff ');}
function arrival318_(who,date){
 if(!insRelease_().arrival_rules)return null;
 const cache=insCache_(),key='rules:'+date;let rules=cache?.get(key);
 if(!rules){
  rules=new Map();
  for(const r of insRows_('Arrival_Rules'))if(!r.stopped&&r.start<=date&&(!r.end||date<=r.end))rules.set(r.kind+'|'+r.target,r);
  cache?.set(key,rules);
 }
 return who.Role==='STUDENT'?rules.get('student|'+who.UserID)||rules.get('class|'+who.Class_Or_Dept):rules.get('staff|'+who.UserID);
}
function workRoute318_(u,q){
 insNeedAdmin_(u);insRequire_(u,'operations');
 if(q.op.startsWith('review'))return review318_(u,q);
 insRequire_(u,'arrival_rules',q.op==='arrivalList'?'view':'settings');
 const today=fmt('yyyy-MM-dd'),rules=insRows_('Arrival_Rules');
 const people=users().filter(x=>x.Active==='TRUE'),targets={
  staff:people.filter(insStaff_).map(x=>[x.UserID,x.FullName+' · '+x.UserID]),
  student:people.filter(x=>x.Role==='STUDENT').map(x=>[x.UserID,x.FullName+' · '+x.Class_Or_Dept+' · '+x.UserID]),
  class:activeClasses().map(x=>[x,x])
 };
 if(q.op==='arrivalList')return {today,targets,rules:rules.filter(r=>!r.stopped&&(!r.end||r.end>=today)).map(insPublic_)};
 if(q.confirm!==true)throw Error('Confirm rule changes');
 if(q.op==='arrivalStop'){
  const rule=rules.find(x=>x.id===q.id&&!x.stopped);if(!rule)throw Error('Rule already stopped or missing');
  insWrite_('Arrival_Rules',{...rule,stopped:true,stoppedBy:u.UserID});audit(u,'ARRIVAL_STOP',rule.id);return true;
 }
 const {kind,target,cutoff}=q,start=insDate_(q.start,'start'),end=q.end?insDate_(q.end,'end'):'';
 if(!['class','student','staff'].includes(kind)||!targets[kind].some(x=>x[0]===target))throw Error('Select an active target');
 minute318_(cutoff);
 if(start<today||end&&end<start)throw Error('Choose today or later and a valid end date');
 if(rules.some(x=>!x.stopped&&x.target===target&&x.kind===kind&&(!end||x.start<=end)&&(!x.end||x.end>=start)))throw Error('Overlapping rule. Stop the existing rule or change dates.');
 const id=Utilities.getUuid();insWrite_('Arrival_Rules',{id,kind,target,cutoff,start,end,actor:u.UserID});
 audit(u,'ARRIVAL_SET',id+' '+kind+' '+target+' '+cutoff);return true;
}
function review318_(u,q){
 const k=q.module;
 if(!Object.prototype.hasOwnProperty.call(WORK318,k)||k==='arrival_rules')throw Error('Unknown review');
 insRequire_(u,k,q.op==='reviewSave'?'update':'view');
 const today=fmt('yyyy-MM-dd'),all=users().filter(x=>x.Active==='TRUE'),names=new Map(all.map(x=>[x.UserID,x.FullName])),items=[];
 const secret=props().getProperty('TOKEN_SECRET');
 function add(key,label,issue,tab,detail=''){
  const id=hex(Utilities.computeHmacSha256Signature(JSON.stringify([k,key,issue,detail]),secret));
  items.push({id,label,issue,tab});
 }
 if(['clock_review','roll_review','absence_review'].includes(k)){
  const day=insDate_(q.date||today,'date');if(day>today)throw Error('Select today or earlier');
  const staff=k==='clock_review',ix=insAttendanceIndex_([day],staff?'Staff':'Students'),off=insOff_(day,new Map(rows('Holidays').map(x=>[x.Date,x.Type]))),pending=new Map();
  for(const p of all){
   if(staff?!insStaff_(p):p.Role!=='STUDENT')continue;
   const key=p.UserID+'|'+day,r=ix.get(key),st=insState_(r,off),label=p.FullName+' · '+p.UserID;
   if(staff){
    const issue=st==='Pending'?'Unmarked':st==='Conflict'?'Duplicate entries':r?.['In Time']&&insHours_(r)===null?'Check-out pending':timedHalf318_(r)?'Timed half-day':'';
    if(issue)add(key,label,issue+' · '+(r?.['In Time']||day),'office',r?.['Out Time']);
   }else if(k==='roll_review'&&['Pending','Conflict'].includes(st)){
    const cls=p.Class_Or_Dept||'Unassigned',list=pending.get(cls)||[];list.push(p.UserID+' '+st);pending.set(cls,list);
   }else if(k==='absence_review'&&['Absent','Half-Day'].includes(st))add(key,label+' · '+p.Class_Or_Dept,st,day===today?'class':'office');
  }
  for(const [cls,list] of pending)add([cls,day],cls,list.length+' unresolved · '+list.slice(0,8).join(', ')+(list.length>8?' …':''),day===today?'class':'office',list.sort());
 }else if(k==='routing_review'){
  const byClass=new Map(),session=currentSession();
  for(const r of insRows_('Admission_Requests').filter(r=>r.status==='PENDING')){
   if(!byClass.has(r.cls))byClass.set(r.cls,deskReviewers_(r.cls).map(t=>t.FullName+' · '+t.UserID));
   const reviewers=byClass.get(r.cls);
   add(r.number,r.number+' · '+r.cls, r.session!==session?'Check session':reviewers.length?'Assigned to '+reviewers.join(', '):'Admin fallback · no eligible teacher','desk');
  }
 }else if(k==='records_review'){
  const profiles=new Map(),session=currentSession();
  for(const r of rows('Directory|Student_Admission',ADMISSION_FIELDS)){
   const id=admissionStudentId(r);
   if(r.AcademicSession===session||!r.AcademicSession&&!profiles.has(id))profiles.set(id,r);
  }
  for(const p of all.filter(x=>x.Role==='STUDENT')){
   const r=profiles.get(p.UserID),missing=[!p.Class_Or_Dept&&'class',!p.Phone&&'phone',!r?.DOB&&'DOB',!r?.Roll&&'roll',!r?.Samagra&&'Samagra',!r?.PrivatePhotoID&&!p.PhotoUrl&&'photo'].filter(Boolean);
   if(missing.length)add([session,p.UserID],p.FullName+' · '+p.UserID,'Check '+missing.join(', '),'office');
  }
 }else if(k==='duty_review'){
  for(const r of insRows_('Responsibilities'))if(r.due<=today&&!['VERIFIED','CANCELLED'].includes(r.state))add(r.id,(names.get(r.userId)||r.userId)+' · '+r.title,(r.due===today?'Due today':'Overdue')+' · '+r.due+' · '+r.state,'employee');
 }else if(k==='balance_review'){
  insMonth_(q.month);const latest=new Map();
  for(const r of insRows_('Payroll_Records'))if(r.month===q.month&&r.version>(latest.get(r.userId)?.version||0))latest.set(r.userId,r);
  for(const r of latest.values())if(r.status==='FINALIZED'&&r.net>r.paid)add(r.id,names.get(r.userId)||r.userId,'Outstanding ₹'+insRound_(r.net-r.paid)+' · '+r.month,'employee',r.paid);
 }
 const log=new Map(insRows_('Review_Log').map(x=>[x.id,x]));
 if(q.op==='reviewSave'){
  const item=items.find(i=>i.id===q.id),prior=log.get(q.id);
  if(!item||typeof q.reviewed!=='boolean'||(prior?.updatedAt||'')!==q.version)throw Error('Records changed. Refresh this list.');
  insWrite_('Review_Log',{id:item.id,_row:prior?._row,module:k,reviewed:q.reviewed,actor:u.UserID});
  audit(u,q.reviewed?'REVIEW_CHECKED':'REVIEW_REOPENED',k+' '+item.id);return true;
 }
 const match=String(q.search||'').trim().toLowerCase().slice(0,80);
 const filtered=items.filter(i=>!!log.get(i.id)?.reviewed===(q.reviewed===true)&&(i.label+' '+i.issue).toLowerCase().includes(match));
 const start=Math.max(0,Math.floor(Number(q.offset)||0));
 return {total:filtered.length,open:items.filter(i=>!log.get(i.id)?.reviewed).length,items:filtered.slice(start,start+30).map(i=>({...i,version:log.get(i.id)?.updatedAt||'',actor:log.get(i.id)?.actor||''}))};
}
