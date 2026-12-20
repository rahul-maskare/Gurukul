/**
 * Gurukul academic examination v3 — all calls enter the existing authenticated,
 * encrypted route. Existing doPost holds the ScriptLock for each request.
 * New versioned tabs do not alter legacy examination or student master data.
 */
const EX3_HEAD=['ID','SessionID','ExamID','ClassID','SubjectID','StudentID','UpdatedAt','Record_JSON'];
const EX3_TABLES=['Sessions','Enrollments','Subjects','Class_Subjects','Grades','Exams','Components','Marks','Publications','Annual_Rules','Schedules','Rooms','Syllabus','Papers','Attendance','Assessments','Seating','Settings','History'];
const EX3_TABS={
 dashboard:['dashboard.view'],sessions:['session.manage'],subjects:['subject.manage'],classes:['class.manage'],exams:['exam.manage','exam.view','exam.create','exam.update'],
 syllabus:['syllabus.view','syllabus.manage','paper.view','paper.manage'],timetable:['timetable.view','timetable.manage','timetable.publish','timetable.print'],
 attendance:['examAttendance.view','examAttendance.enter'],marks:['marks.enter','marks.view'],grading:['grade.manage'],
 assessments:['assessment.view','assessment.enter'],results:['result.view','result.publish'],annual:['annual.view','annual.manage'],
 supplementary:['result.view','exam.create','exam.manage'],merit:['result.view'],admit:['admit.print'],seating:['seating.view','seating.manage'],
 invigilation:['timetable.view','timetable.manage'],marksheet:['marksheet.print'],reports:['report.export','report.print'],intelligence:['dashboard.view','result.view'],
 permissions:['permission.manage'],automation:['automation.manage'],history:['history.view']
};
const EX3_ADMIN_ONLY=['session.manage','subject.manage','class.manage','grade.manage','annual.manage','permission.manage','automation.manage','history.view','exam.manage'];
const EX3_TEACHER_ONLY=['marks.enter','marks.view','assessment.enter','assessment.view','result.publish','result.view','marksheet.print','annual.view','paper.view','paper.manage'];
const EX3_ACTIONS=[...new Set(Object.values(EX3_TABS).flat())];
const ex3Tab_=n=>'Exams|Academic_V3_'+n;
const ex3Now_=()=>new Date().toISOString();
const ex3Id_=()=>Utilities.getUuid();
const ex3Fail_=msg=>{throw Error(msg);};
function ex3Text_(v,label,max=150,required=true){
 if(typeof v!=='string'&&typeof v!=='number') {if(!required&&(v==null))return '';ex3Fail_(label+' is required');}
 const s=String(v).trim(); if((required&&!s)||s.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s))ex3Fail_('Invalid '+label);return s;
}
function ex3Num_(v,label,min=0,max=100000){
 if(v===''||v===null||typeof v==='boolean'||v===undefined||!Number.isFinite(Number(v))||Number(v)<min||Number(v)>max)ex3Fail_('Invalid '+label);return Number(v);
}
function ex3Date_(v,label){const s=ex3Text_(v,label,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s+'T00:00:00Z'))||new Date(s+'T00:00:00Z').toISOString().slice(0,10)!==s)ex3Fail_('Invalid '+label);return s;}
function ex3Timestamp_(v,label){const s=ex3Text_(v,label,40);if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(s)||!Number.isFinite(Date.parse(s)))ex3Fail_('Invalid '+label);return new Date(s).toISOString();}
function ex3List_(v,label,limit=150){if(!Array.isArray(v)||v.length>limit)ex3Fail_('Invalid '+label);return [...new Set(v.map(x=>ex3Text_(x,label,100)))];}
function ex3Object_(o,keys){if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).some(k=>!keys.includes(k)))ex3Fail_('Invalid fields');return o;}
const EX3_PARSED_REQUESTS=new WeakMap();
function ex3Read_(n){
 if(!EX3_TABLES.includes(n))ex3Fail_('Invalid table');
 const key=ex3Tab_(n);let cache=null;if(requestRows){cache=EX3_PARSED_REQUESTS.get(requestRows);if(!cache){cache=new Map();EX3_PARSED_REQUESTS.set(requestRows,cache);}if(cache.has(key)&&requestRows.has(key))return cache.get(key).map(r=>({...r}));}
 const data=rows_(key,EX3_HEAD).filter(r=>r.ID).map(r=>{
  let o;try{o=JSON.parse(r.Record_JSON);}catch(e){ex3Fail_('Academic database record damaged; contact admin');}
  if(!o||o.id!==r.ID)ex3Fail_('Academic database record damaged; contact admin');return {...o,_row:r._row};
 });if(cache)cache.set(key,data);return data.map(r=>({...r}));
}
function ex3Line_(o){const clean={...o};delete clean._row;const j=JSON.stringify(clean);if(j.length>45000)ex3Fail_('Academic record too large');return [o.id,o.sessionId||'',o.examId||'',o.classId||'',o.subjectId||'',o.studentId||'',o.updatedAt||ex3Now_(),j].map((v,i)=>i===7?v:String(v).replace(/^([=+\-@])/, "'$1"));}
function ex3Write_(n,o){
 const key=ex3Tab_(n),s=sheet_(key,EX3_HEAD),row=o._row||s.getLastRow()+1;
 if(row>s.getMaxRows())s.insertRowsAfter(s.getMaxRows(),100);
 s.getRange(row,1,1,EX3_HEAD.length).setNumberFormat('@').setValues([ex3Line_(o)]);
 if(requestRows){requestRows.delete(key);EX3_PARSED_REQUESTS.get(requestRows)?.delete(key);}return {...o,_row:row};
}
function ex3Append_(n,batch){
 if(!batch.length)return;
 const key=ex3Tab_(n),matrix=batch.map(ex3Line_),s=sheet_(key,EX3_HEAD),row=s.getLastRow()+1,end=row+matrix.length-1;
 if(end>s.getMaxRows())s.insertRowsAfter(s.getMaxRows(),end-s.getMaxRows()+100);
 s.getRange(row,1,matrix.length,EX3_HEAD.length).setNumberFormat('@').setValues(matrix);
 if(requestRows){requestRows.delete(key);EX3_PARSED_REQUESTS.get(requestRows)?.delete(key);}
}
function ex3Get_(n,id){const r=ex3Read_(n).find(x=>x.id===id);if(!r)ex3Fail_('Record not found');return r;}
function ex3Public_(r){const d={...r};delete d._row;return d;}
function ex3Audit_(u,action,target,reason='',previous=null,updated=null){
 const id=ex3Id_(),at=ex3Now_(),record={id,at,actor:u.UserID,role:insActualRole_(u),action,target:String(target),reason,previous,updated,updatedAt:at};
 ex3Write_('History',record);audit_(u,'EXAM_'+action,id+' '+target);return id;
}
function ex3Admin_(u){if(u.Role!=='ADMIN')ex3Fail_('Administrator only');}
function ex3Grant_(u){
 if(u.Role==='ADMIN')return {actions:EX3_ACTIONS.filter(a=>insExamAllowed_(u,a)),scope:{}};
 if(!['TEACHER','EMPLOYEE'].includes(u.Role))return {actions:[],scope:{}};
 const p=perms_(u),g=p.examGrant;
 if(p.deny_exam===true||!g||g.enabled!==true||typeof g!=='object'||!Array.isArray(g.actions)||!g.scope||typeof g.scope!=='object')return {actions:[],scope:{}};
 const now=Date.now();
 if((g.from&&(!Number.isFinite(Date.parse(g.from))||now<Date.parse(g.from)))||(g.until&&(!Number.isFinite(Date.parse(g.until))||now>Date.parse(g.until))))return {actions:[],scope:{}};
 return {actions:g.actions.filter(a=>insExamAllowed_(u,a)&&EX3_ACTIONS.includes(a)&&!EX3_ADMIN_ONLY.includes(a)&&(u.Role==='TEACHER'||!EX3_TEACHER_ONLY.includes(a))),scope:g.scope};
}
const EX3_SCOPES=['sessionId','examId','classId','section','subjectId','department','timetableType'];
function ex3Scope_(u,ctx={}){
 if(u.Role==='ADMIN')return true;
 const s=ex3Grant_(u).scope;
 return EX3_SCOPES.every(k=>{
  if(ctx[k]===undefined||ctx[k]===null)return true;
  const allowed=s[k];return Array.isArray(allowed)&&(allowed.includes('*')||allowed.includes(String(ctx[k])));
 });
}
function ex3Can_(u,action,ctx={}){
 if(!EX3_ACTIONS.includes(action)||!insExamAllowed_(u,action))return false;
 if(u.Role==='ADMIN')return true;
 const g=ex3Grant_(u);return g.actions.includes(action)&&ex3Scope_(u,ctx);
}
function ex3Need_(u,action,ctx={}){if(!ex3Can_(u,action,ctx))ex3Fail_('Exam permission denied');}
function ex3Any_(u,actions,ctx={}){if(!actions.some(a=>ex3Can_(u,a,ctx)))ex3Fail_('Exam permission denied');}
function ex3Ctx_(r){return Object.fromEntries(EX3_SCOPES.filter(k=>r[k]!==undefined).map(k=>[k,r[k]]));}
function ex3OpenSession_(id,write=true){const s=ex3Get_('Sessions',id);if(write&&s.status!=='ACTIVE')ex3Fail_('Academic session is not active');return s;}
function ex3Class_(id){const c=classRecords_().find(x=>x.ClassID===id);if(!c)ex3Fail_('Unknown class');return c;}
function ex3Exam_(id,write=false){const e=ex3Get_('Exams',id);ex3OpenSession_(e.sessionId,write);if(write&&['CANCELLED','ARCHIVED'].includes(e.status))ex3Fail_('Examination is closed');return e;}
function ex3Components_(examId,classId,section){
 const exact=ex3Read_('Components').filter(x=>x.examId===examId&&x.classId===classId);
 // Section-specific configuration overrides a shared component of the same subject and name.
 const candidates=exact.filter(x=>x.section===''||x.section===section);
 const map=new Map();for(const c of candidates.sort((a,b)=>Number(!!a.section)-Number(!!b.section)))map.set(c.subjectId+'|'+c.name,c);
 return [...map.values()];
}
function ex3St_(id){const s=users_().find(x=>x.UserID===id&&x.Role==='STUDENT');if(!s)ex3Fail_('Student record not found');return s;}
function ex3Enrollments_(sessionId,classId,section){return ex3Read_('Enrollments').filter(x=>x.sessionId===sessionId&&x.classId===classId&&(section===undefined||x.section===section));}
function ex3Meta_(u){
 const g=ex3Grant_(u);if(!g.actions.length)return {actions:[],tabs:[],sessions:[],classes:[],subjects:[],exams:[],components:[],sectionOptions:[]};
 // One in-request index; avoid repeatedly reading/parsing the enrollment table
 // and repeatedly parsing a user's grant for every component.
 const inScope=ctx=>u.Role==='ADMIN'||EX3_SCOPES.every(k=>ctx[k]===undefined||ctx[k]===null||Array.isArray(g.scope[k])&&(g.scope[k].includes('*')||g.scope[k].includes(String(ctx[k]))));
 const enroll=ex3Read_('Enrollments'),byClass=new Map();
 for(const e of enroll){const k=JSON.stringify([e.sessionId,e.classId]);if(!byClass.has(k))byClass.set(k,new Set());byClass.get(k).add(e.section);}
 const allowed=r=>inScope(ex3Ctx_(r))||(r.section===''&&r.classId&&r.sessionId&&[...(byClass.get(JSON.stringify([r.sessionId,r.classId]))||[])].some(section=>inScope({...ex3Ctx_(r),section})));
 const sessions=ex3Read_('Sessions').filter(s=>inScope({sessionId:s.id})).map(ex3Public_);
 const classesList=classRecords_().filter(c=>inScope({classId:c.ClassID})).map(c=>({id:c.ClassID,name:c.Name,active:c.Active==='TRUE'}));
 const subjects=ex3Read_('Subjects').filter(s=>inScope({subjectId:s.id})).map(ex3Public_);
 const exams=ex3Read_('Exams').filter(e=>inScope({sessionId:e.sessionId,examId:e.id})&&e.classIds.some(classId=>inScope({classId}))).map(e=>({...ex3Public_(e),classIds:e.classIds.filter(classId=>inScope({classId}))}));
 const examIds=new Set(exams.map(e=>e.id)),components=ex3Read_('Components').filter(c=>examIds.has(c.examId)&&allowed(c)).map(ex3Public_),classSubjects=ex3Read_('Class_Subjects').filter(allowed).map(ex3Public_);
 // Scope-specific section choices, including configured but not yet enrolled sections.
 const sectionOptions=[],sectionSeen=new Set();
 for(const r of [...enroll,...components,...classSubjects]){
  if(!r.sessionId||!r.classId||r.section===undefined||!inScope({sessionId:r.sessionId,classId:r.classId,section:r.section}))continue;
  const enrolled=byClass.get(JSON.stringify([r.sessionId,r.classId]));if(r.section===''&&enrolled?.size&&!enrolled.has(''))continue;
  const k=JSON.stringify([r.sessionId,r.classId,r.section]);if(sectionSeen.has(k))continue;sectionSeen.add(k);sectionOptions.push({sessionId:r.sessionId,classId:r.classId,section:r.section});
 }
 const needsGrades=u.Role==='ADMIN'||g.actions.includes('exam.create')||g.actions.includes('assessment.enter')||g.actions.includes('assessment.view');
 const grades=needsGrades?ex3Read_('Grades').filter(allowed):[];
 const assessmentGrades={};if(g.actions.includes('assessment.enter')||g.actions.includes('assessment.view')){const byId=new Map(grades.map(r=>[r.id,r]));for(const e of exams){const rubric=byId.get(e.gradeId);if(rubric)assessmentGrades[e.id]=rubric.bands.map(b=>({grade:b.grade,description:b.description||''}));}}
 const configData=config_();
 return {actions:g.actions,tabs:Object.keys(EX3_TABS).filter(k=>insAllowed_(u,'exam_'+k,'view')&&EX3_TABS[k].some(a=>g.actions.includes(a))),sessions,classes:classesList,subjects,exams,components,classSubjects,
  grades:(u.Role==='ADMIN'||g.actions.includes('exam.create'))?grades.map(ex3Public_):[],assessmentGrades,sectionOptions,sections:[...new Set(sectionOptions.map(x=>x.section))],
  permissionActions:u.Role==='ADMIN'?{TEACHER:EX3_ACTIONS.filter(a=>!EX3_ADMIN_ONLY.includes(a)&&insExamAllowed_(u,a)),EMPLOYEE:EX3_ACTIONS.filter(a=>!EX3_ADMIN_ONLY.includes(a)&&!EX3_TEACHER_ONLY.includes(a)&&insExamAllowed_(u,a))}:undefined,
  rooms:(g.actions.some(a=>a.startsWith('timetable.')||a.startsWith('seating.'))?ex3Read_('Rooms').map(ex3Public_):[]),
  staff:(u.Role==='ADMIN'||g.actions.includes('timetable.manage')||g.actions.includes('seating.manage'))?users_().filter(x=>['TEACHER','EMPLOYEE'].includes(x.Role)&&x.Active==='TRUE'&&inScope({department:x.Class_Or_Dept||''})).map(x=>({id:x.UserID,name:x.FullName,role:x.Role,department:x.Class_Or_Dept})):[],
  school:schoolInfo_(configData),currentSession:currentSession_()};
}
function ex3Reason_(q){if(q.confirm!==true)ex3Fail_('Confirmation required');return ex3Text_(q.reason,'reason',500);}
function ex3SessionSave_(u,q){
 ex3Admin_(u);const name=ex3Text_(q.name,'session name',60),start=ex3Date_(q.start,'start date'),end=ex3Date_(q.end,'end date');if(start>end)ex3Fail_('Invalid session dates');
 const old=q.id?ex3Get_('Sessions',q.id):null,status=q.status||'ACTIVE';if(!['ACTIVE','CLOSED','ARCHIVED'].includes(status))ex3Fail_('Invalid session status');
 if(old&&(old.status!=='ACTIVE'||status!=='ACTIVE'||old.start!==start||old.end!==end||old.name!==name))ex3Reason_(q);
 if(ex3Read_('Sessions').some(r=>r.id!==old?.id&&r.name.toLowerCase()===name.toLowerCase()))ex3Fail_('Duplicate session');
 if(old&&ex3Read_('Exams').some(e=>e.sessionId===old.id)&&(start!==old.start||end!==old.end))ex3Fail_('Dates cannot change after examinations exist');
 const r={...old,id:old?.id||ex3Id_(),name,start,end,status,updatedAt:ex3Now_()};ex3Write_('Sessions',r);ex3Audit_(u,'SESSION_SAVE',r.id,q.reason||'',old&&ex3Public_(old),ex3Public_(r));return ex3Public_(r);
}
function ex3Enroll_(u,q){
 ex3Admin_(u);const s=ex3OpenSession_(q.sessionId),classId=ex3Text_(q.classId,'class ID',100),c=ex3Class_(classId);
 if(c.Active!=='TRUE')ex3Fail_('Class inactive');if(s.name!==currentSession_())ex3Fail_('Only the current school academic session can be imported from the current roster');
 const section=ex3Text_(q.section??'','section',40,false),old=ex3Read_('Enrollments').filter(x=>x.sessionId===s.id),existing=new Set(old.map(x=>x.studentId));
 const list=users_().filter(x=>x.Role==='STUDENT'&&x.Active==='TRUE'&&x.Class_Or_Dept===c.Name);
 const wanted=Array.isArray(q.studentIds)?ex3List_(q.studentIds,'student IDs',300):null;
 if(wanted&&wanted.some(id=>!list.some(x=>x.UserID===id)))ex3Fail_('Student is not in current class');
 const chosen=list.filter(x=>(!wanted||wanted.includes(x.UserID))&&!existing.has(x.UserID));
 if(chosen.length>500)ex3Fail_('Use smaller enrollment batches');
 const admissions=new Map(rows_('Directory|Student_Admission',ADMISSION_FIELDS).map(x=>[admissionStudentId_(x),x]));
 const added=chosen.map(x=>({id:JSON.stringify([s.id,x.UserID]),sessionId:s.id,classId,section,studentId:x.UserID,roll:String(admissions.get(x.UserID)?.Roll||''),classLabel:c.Name,updatedAt:ex3Now_()}));
 ex3Append_('Enrollments',added);ex3Audit_(u,'ENROLL_SNAPSHOT',s.id,'',null,{classId,section,count:added.length});return {added:added.length,existing:list.length-chosen.length,total:list.length};
}
function ex3SubjectSave_(u,q){
 ex3Admin_(u);const old=q.id?ex3Get_('Subjects',q.id):null;
 const code=ex3Text_(q.code,'subject code',40),name=ex3Text_(q.name,'subject name',100),hindi=ex3Text_(q.hindi||'','Hindi name',100,false),slot=ex3Text_(q.templateSlot||'','template slot',30,false);
 if(slot&&!['hindi','english','sanskrit','mathematics','science','socialScience','computer','reading'].includes(slot))ex3Fail_('Invalid report-template slot');
 if(ex3Read_('Subjects').some(x=>x.id!==old?.id&&x.code.toLowerCase()===code.toLowerCase()))ex3Fail_('Subject code already exists');
 if(old&&ex3Read_('Components').some(x=>x.subjectId===old.id)&&(old.code!==code||old.name!==name||old.hindi!==hindi||old.templateSlot!==slot))ex3Fail_('Referenced subject identity cannot be changed; create a new subject');
 const r={...old,id:old?.id||ex3Id_(),code,name,hindi,templateSlot:slot,category:ex3Text_(q.category||'General','category',50),active:q.active!==false,order:ex3Num_(q.order??0,'order',0,999),updatedAt:ex3Now_()};
 ex3Write_('Subjects',r);ex3Audit_(u,'SUBJECT_SAVE',r.id,'',old&&ex3Public_(old),ex3Public_(r));return ex3Public_(r);
}
function ex3Assign_(u,q){
 ex3Admin_(u);ex3OpenSession_(q.sessionId);ex3Class_(q.classId);const subject=ex3Get_('Subjects',q.subjectId);if(!subject.active)ex3Fail_('Subject inactive');
 const section=ex3Text_(q.section??'','section',40,false),id=JSON.stringify([q.sessionId,q.classId,section,q.subjectId]),old=ex3Read_('Class_Subjects').find(x=>x.id===id);
 if(old&&ex3Read_('Components').some(c=>c.sessionId===q.sessionId&&c.classId===q.classId&&c.subjectId===q.subjectId&&c.section===section))ex3Fail_('Assignment already used; preserve historical configuration');
 const r={...old,id,sessionId:q.sessionId,classId:q.classId,section,subjectId:q.subjectId,compulsory:q.compulsory!==false,active:q.active!==false,updatedAt:ex3Now_()};
 ex3Write_('Class_Subjects',r);ex3Audit_(u,'CLASS_SUBJECT',id,'',null,ex3Public_(r));return ex3Public_(r);
}
function ex3GradeSave_(u,q){
 ex3Admin_(u);ex3OpenSession_(q.sessionId);
 if(!Array.isArray(q.bands)||!q.bands.length||q.bands.length>30)ex3Fail_('Enter grade bands');
 const bands=q.bands.map(b=>({min:ex3Num_(b.min,'grade minimum',0,100),grade:ex3Text_(b.grade,'grade',12),description:ex3Text_(b.description||'','description',100,false),division:ex3Text_(b.division||'','division',40,false),points:b.points==null?null:ex3Num_(b.points,'grade points',0,100)})).sort((a,b)=>a.min-b.min);
 if(bands[0].min!==0||new Set(bands.map(b=>b.min)).size!==bands.length||new Set(bands.map(b=>b.grade)).size!==bands.length)ex3Fail_('Grade ranges must start at zero and have unique boundaries and labels');
 const r={id:ex3Id_(),sessionId:q.sessionId,name:ex3Text_(q.name,'grading name',80),bands,createdAt:ex3Now_(),updatedAt:ex3Now_()};ex3Write_('Grades',r);ex3Audit_(u,'GRADE_VERSION',r.id);return ex3Public_(r);
}
function ex3Grade_(bands,pct){if(pct===null)return {grade:'',description:'',division:''};return [...bands].reverse().find(b=>pct>=b.min)||{grade:'',description:'',division:''};}
function ex3ExamSave_(u,q){
 const old=q.id?ex3Exam_(q.id,true):null,sessionId=old?.sessionId||ex3Text_(q.sessionId,'session ID',100),s=ex3OpenSession_(sessionId);
 if(q.sessionId&&q.sessionId!==sessionId)ex3Fail_('Session cannot change');
 const classIds=ex3List_(q.classIds,'classes',50);if(!classIds.length)ex3Fail_('Select at least one class');classIds.forEach(ex3Class_);
 const action=old?(u.Role==='ADMIN'?'exam.manage':'exam.update'):'exam.create';
 if(!old&&u.Role!=='ADMIN'&&!ex3Grant_(u).scope.examId?.includes('*'))ex3Fail_('Creating a new exam requires explicit all-exams scope');
 const scopeClasses=[...new Set([...(old?.classIds||[]),...classIds])];scopeClasses.forEach(classId=>ex3Need_(u,action,{sessionId,classId,...(old?{examId:old.id}:{})}));
 if(u.Role!=='ADMIN'){
  if(old){if(old.status!=='ACTIVE'||old.start<fmt_('yyyy-MM-dd')||ex3Read_('Marks').some(m=>m.examId===old.id))ex3Fail_('Conducted or marked examination cannot be updated by staff');
   if(JSON.stringify([...old.classIds].sort())!==JSON.stringify([...classIds].sort()))ex3Fail_('Only admin may change participating classes on an existing exam');
   const reason=ex3Reason_(q);q={...q,gradeId:old.gradeId,overallPass:old.overallPass,absentPolicy:old.absentPolicy,allowExempt:old.allowExempt,open:old.open,close:old.close,type:old.type,templateSlot:old.templateSlot,status:old.status,reason};
  }else{
   const source=ex3Exam_(q.ruleSourceId);if(source.sessionId!==sessionId||source.policyOwner!=='ADMIN'||!classIds.every(id=>source.classIds.includes(id)))ex3Fail_('Choose an administrator-configured exam policy covering these classes');
   classIds.forEach(classId=>ex3Need_(u,'exam.create',{sessionId,examId:source.id,classId}));
   q={...q,gradeId:source.gradeId,overallPass:source.overallPass,absentPolicy:source.absentPolicy,allowExempt:source.allowExempt,templateSlot:'',status:'ACTIVE'};
  }
 }
 const grade=ex3Get_('Grades',q.gradeId);if(grade.sessionId!==sessionId)ex3Fail_('Grading rule belongs to another session');
 const start=ex3Date_(q.start,'exam start'),end=ex3Date_(q.end,'exam end'),open=ex3Timestamp_(q.open,'marks opening'),close=ex3Timestamp_(q.close,'marks deadline');
 if(start>end||start<s.start||end>s.end||open>close)ex3Fail_('Invalid examination or entry window');
 const type=ex3Text_(q.type,'examination type',60),slot=ex3Text_(q.templateSlot||'','template term',30,false);
 if(slot&&!['quarterly','halfYearly','annual','supplementary'].includes(slot))ex3Fail_('Invalid template term');
 const status=q.status||'ACTIVE';if(!['ACTIVE','CANCELLED','ARCHIVED'].includes(status))ex3Fail_('Invalid examination status');
 if(old&&status!=='ACTIVE')ex3Reason_(q);
 if(old&&ex3Read_('Marks').some(m=>m.examId===old.id)){
  if(open!==old.open||close!==old.close)ex3Reason_(q);
  // A recorded assessment freezes the rules and participating classes.
  if(JSON.stringify([...classIds].sort())!==JSON.stringify([...old.classIds].sort())||q.gradeId!==old.gradeId||ex3Num_(q.overallPass??0,'overall pass',0,100)!==old.overallPass||type!==old.type||start!==old.start||end!==old.end||slot!==old.templateSlot||status!==old.status||q.absentPolicy!==old.absentPolicy||Boolean(q.allowExempt)!==old.allowExempt)ex3Fail_('Recorded examination rules are immutable');
 }
 
 const absentPolicy=q.absentPolicy||'FAIL';if(!['FAIL','EXCLUDE'].includes(absentPolicy))ex3Fail_('Invalid absence policy');
 const r={...old,id:old?.id||ex3Id_(),sessionId,classIds,policyOwner:u.Role==='ADMIN'?'ADMIN':old?.policyOwner||'STAFF',name:ex3Text_(q.name,'exam name',100),type,templateSlot:slot,start,end,open,close,gradeId:grade.id,overallPass:ex3Num_(q.overallPass??0,'overall pass',0,100),absentPolicy,allowExempt:q.allowExempt===true,status,instructions:ex3Text_(q.instructions||'','instructions',1000,false),updatedAt:ex3Now_()};
 ex3Write_('Exams',r);ex3Audit_(u,'EXAM_SAVE',r.id,q.reason||'',old&&ex3Public_(old),ex3Public_(r));return ex3Public_(r);
}
function ex3ComponentSave_(u,q){
 ex3Admin_(u);const e=ex3Exam_(q.examId,true);if(!e.classIds.includes(q.classId))ex3Fail_('Class not in exam');
 const section=ex3Text_(q.section??'','section',40,false),subject=ex3Get_('Subjects',q.subjectId),name=ex3Text_(q.name,'component name',50),max=ex3Num_(q.max,'maximum marks',0.01,100000),pass=ex3Num_(q.pass,'passing marks',0,max);
 if(!subject.active||!ex3Read_('Class_Subjects').some(x=>x.active&&x.sessionId===e.sessionId&&x.classId===q.classId&&x.subjectId===subject.id&&(x.section===section||x.section==='')))ex3Fail_('Assign subject to class before configuring marks');
 const old=q.id?ex3Get_('Components',q.id):null,all=ex3Read_('Components');
 if(ex3Read_('Marks').some(m=>m.examId===e.id&&m.classId===q.classId))ex3Fail_('Class marking configuration is locked after first final mark');
 if(old&&(old.examId!==e.id||old.classId!==q.classId))ex3Fail_('Component relationship cannot change');
 if(all.some(x=>x.id!==old?.id&&x.examId===e.id&&x.classId===q.classId&&x.section===section&&x.subjectId===subject.id&&x.name.toLowerCase()===name.toLowerCase()))ex3Fail_('Duplicate component');
 const assignment=ex3Read_('Class_Subjects').find(x=>x.active&&x.sessionId===e.sessionId&&x.classId===q.classId&&x.subjectId===subject.id&&x.section===section)||ex3Read_('Class_Subjects').find(x=>x.active&&x.sessionId===e.sessionId&&x.classId===q.classId&&x.subjectId===subject.id&&x.section==='');
 const decimals=ex3Num_(q.decimals??0,'decimal precision',0,3);if(!Number.isInteger(decimals))ex3Fail_('Invalid decimal precision');
 const r={...old,id:old?.id||ex3Id_(),sessionId:e.sessionId,examId:e.id,classId:q.classId,section,subjectId:subject.id,name,max,pass,decimals,compulsory:assignment.compulsory,includeTotal:q.includeTotal!==false,updatedAt:ex3Now_()};ex3Write_('Components',r);ex3Audit_(u,'COMPONENT_SAVE',r.id);return ex3Public_(r);
}
function ex3MarkContext_(u,q,action,write=false){
 const c=ex3Get_('Components',q.componentId),e=ex3Exam_(c.examId,write),section=ex3Text_(q.section??c.section,'section',40,false);
 if(c.section&&c.section!==section)ex3Fail_('Section not permitted');
 if(!ex3Components_(e.id,c.classId,section).some(x=>x.id===c.id))ex3Fail_('Component not valid for section');
 ex3Need_(u,action,{...ex3Ctx_(c),section});return {c,e,section};
}
function ex3MarkKey_(c,id){return JSON.stringify([c.sessionId,c.examId,id,c.subjectId,c.id]);}
function ex3MarkValue_(e,c,m){
 const status=m.status||'PRESENT';if(!['PRESENT','ABSENT','EXEMPT'].includes(status)||(status==='EXEMPT'&&!e.allowExempt))ex3Fail_('Invalid exam attendance status');
 if(status!=='PRESENT'){if(m.marks!==''&&m.marks!==null&&m.marks!==undefined)ex3Fail_('Absent/exempt cannot have marks');return {status,obtained:null};}
 const n=ex3Num_(m.marks,'obtained marks',0,c.max);const factor=10**c.decimals;if(Math.abs(n*factor-Math.round(n*factor))>1e-7)ex3Fail_('Invalid decimal precision');
 return {status,obtained:n};
}
function ex3Roster_(u,q){
 let context;try{context=ex3MarkContext_(u,q,'marks.view');}catch(e){context=ex3MarkContext_(u,q,'marks.enter');}
 const {c,e,section}=context,marks=new Map(ex3Read_('Marks').filter(m=>m.componentId===c.id).map(m=>[m.studentId,m])),people=new Map(users_().filter(s=>s.Role==='STUDENT').map(s=>[s.UserID,s]));
 const list=ex3Enrollments_(c.sessionId,c.classId,section).map(x=>{const m=marks.get(x.studentId),s=people.get(x.studentId);return {id:x.studentId,name:s?.FullName||'Unknown student',roll:x.roll,locked:!!m,mark:m&&!m.deleted&&ex3Can_(u,'marks.view',{...ex3Ctx_(c),section})?{obtained:m.obtained,status:m.status,version:m.version}:null,deleted:!!m?.deleted};});
 return {component:ex3Public_(c),exam:{id:e.id,name:e.name,open:e.open,close:e.close,allowExempt:e.allowExempt,status:e.status},grades:ex3Get_('Grades',e.gradeId).bands,canEnter:ex3Can_(u,'marks.enter',{...ex3Ctx_(c),section})&&e.status==='ACTIVE'&&ex3OpenSession_(e.sessionId,false).status==='ACTIVE'&&Date.now()>=Date.parse(e.open)&&Date.now()<=Date.parse(e.close),students:list};
}
function ex3SaveMarks_(u,q){
 if(!['ADMIN','TEACHER'].includes(u.Role))ex3Fail_('Marks entry restricted to teachers and admin');
 const {c,e,section}=ex3MarkContext_(u,q,'marks.enter',true);
 if(Date.now()<Date.parse(e.open)||Date.now()>Date.parse(e.close))ex3Fail_('Marks entry is outside the configured window');
 if(q.confirm!==true)ex3Fail_('Final submission requires confirmation');
 const submission=ex3Text_(q.submissionId,'submission ID',60);if(!/^[a-zA-Z0-9_-]{12,60}$/.test(submission))ex3Fail_('Invalid submission ID');
 if(!Array.isArray(q.marks)||!q.marks.length||q.marks.length>300)ex3Fail_('Invalid marks batch');
 const roster=new Set(ex3Enrollments_(c.sessionId,c.classId,section).map(x=>x.studentId)),existing=new Map(ex3Read_('Marks').map(x=>[x.id,x]));
 const seen=new Set(),batch=q.marks.map(m=>{
  ex3Object_(m,['studentId','marks','status']);const studentId=ex3Text_(m.studentId,'student ID',100);if(!roster.has(studentId)||seen.has(studentId))ex3Fail_('Student outside roster or duplicate student');seen.add(studentId);
  const value=ex3MarkValue_(e,c,m),id=ex3MarkKey_(c,studentId);
  return {id,sessionId:c.sessionId,examId:c.examId,classId:c.classId,section,subjectId:c.subjectId,componentId:c.id,studentId,...value,locked:true,deleted:false,version:1,submissionId:submission,actor:u.UserID,createdAt:ex3Now_(),updatedAt:ex3Now_()};
 });
 const known=batch.map(r=>existing.get(r.id));
 if(known.every((x,i)=>x&&x.submissionId===submission&&x.actor===u.UserID&&x.obtained===batch[i].obtained&&x.status===batch[i].status&&!x.deleted&&x.version===1)){
  if(!ex3Read_('History').some(h=>h.action==='MARKS_FINAL'&&h.target===submission))ex3Audit_(u,'MARKS_FINAL',submission,'Recovered receipt',null,{examId:e.id,componentId:c.id,classId:c.classId,section,count:batch.length});
  return {saved:batch.length,replayed:true,locked:true};
 }
 if(known.some(Boolean))ex3Fail_('Final marks already exist. Only admin can correct; no records were overwritten');
 if([...existing.values()].some(m=>m.submissionId===submission))ex3Fail_('Submission ID already used');
 // Existing doPost script lock serializes all writes; one batch range write.
 ex3Invalidate_(u,e.id,c.classId,'Additional finalized marks; republish complete result');ex3Append_('Marks',batch);ex3Audit_(u,'MARKS_FINAL',submission,'',null,{examId:e.id,componentId:c.id,classId:c.classId,section,count:batch.length});return {saved:batch.length,locked:true};
}
function ex3Invalidate_(u,examId,classId,reason){
 const pubs=ex3Read_('Publications').filter(r=>r.examId===examId&&r.classId===classId&&r.status==='PUBLISHED');
 pubs.forEach(r=>ex3Write_('Publications',{...r,status:'WITHDRAWN',withdrawReason:reason,withdrawnBy:u.UserID,updatedAt:ex3Now_()}));
}
function ex3Correct_(u,q){
 ex3Admin_(u);const reason=ex3Reason_(q),old=ex3Get_('Marks',q.id),c=ex3Get_('Components',old.componentId),e=ex3Exam_(old.examId,false);
 if(q.version!==old.version)ex3Fail_('Mark version changed. Reload the record');
 const value=q.remove===true?{status:old.status,obtained:old.obtained}:ex3MarkValue_(e,c,q);
 const next={...old,...value,deleted:q.remove===true,locked:true,version:old.version+1,correctedBy:u.UserID,correctionReason:reason,updatedAt:ex3Now_()};
 // Preserve the old value first. Withdraw affected publications before changing marks.
 ex3Audit_(u,'MARK_CORRECTION_REQUEST',old.id,reason,ex3Public_(old),ex3Public_(next));
 ex3Invalidate_(u,old.examId,old.classId,'Marks corrected; republish revised results');
 ex3Write_('Marks',next);ex3Audit_(u,'MARK_CORRECTION_DONE',old.id,reason,null,{version:next.version,deleted:next.deleted});
 return {id:next.id,version:next.version,locked:true};
}
function ex3Calc_(e,grade,components,marks,studentId){
 const by=new Map(marks.filter(m=>m.studentId===studentId).map(m=>[m.componentId,m]));
 const groups=new Map(),missing=[];let obtained=0,max=0,failed=false,absent=0,exempt=0,missingRequired=0;
 for(const c of components){const m=by.get(c.id),g=groups.get(c.subjectId)||{subjectId:c.subjectId,obtained:0,max:0,complete:true,failed:false,absent:false,exempt:false,components:[]};groups.set(c.subjectId,g);
  if(!m||m.deleted){missing.push(c.id);if(c.compulsory){g.complete=false;missingRequired++;}g.components.push({id:c.id,name:c.name,status:'PENDING',max:c.max,...(m?{markId:m.id,version:m.version,deleted:true}: {})});continue;}
  let include=true,mark=m.obtained;
  if(m.status==='ABSENT'){absent++;g.absent=true;if(e.absentPolicy==='EXCLUDE')include=false;else{mark=0;if(c.compulsory){failed=true;g.failed=true;}}}
  if(m.status==='EXEMPT'){exempt++;g.exempt=true;include=false;}
  if(include){if(!Number.isFinite(mark)||mark<0||mark>c.max)ex3Fail_('Invalid stored marks');g.obtained+=mark;g.max+=c.max;
   if(c.includeTotal){obtained+=mark;max+=c.max;}if(mark<c.pass&&c.compulsory){failed=true;g.failed=true;}}
  g.components.push({id:c.id,name:c.name,status:m.status,obtained:m.obtained,max:c.max,pass:c.pass,version:m.version,markId:m.id});
 }
 const complete=components.length>0&&missingRequired===0&&max>0,pct=complete?obtained/max*100:null;
 if(complete&&pct<e.overallPass)failed=true;
 const subjects=[...groups.values()].map(g=>{const p=g.complete&&g.max>0?g.obtained/g.max*100:null,b=ex3Grade_(grade,p);return {...g,percentage:p,grade:b.grade,passing:g.complete?(g.failed?'FAIL':g.max>0?'PASS':'EXCLUDED'):'PENDING'};});
 const b=ex3Grade_(grade,pct);return {studentId,complete,missing:missing.length,missingRequired,obtained:complete?obtained:null,max:complete?max:null,percentage:pct,grade:b.grade,division:b.division,remarks:b.description,status:complete?(failed?'FAIL':'PASS'):'PENDING',subjects,absent,exempt,rank:null};
}
function ex3Results_(u,q,action='result.view'){
 const e=ex3Exam_(q.examId),classId=ex3Text_(q.classId,'class ID',100),section=ex3Text_(q.section??'','section',40,false);
 if(!e.classIds.includes(classId))ex3Fail_('Class not in exam');
 const ctx={sessionId:e.sessionId,examId:e.id,classId,section};ex3Need_(u,action,ctx);
 const components=ex3Components_(e.id,classId,section);components.forEach(c=>ex3Need_(u,action,{...ctx,subjectId:c.subjectId}));
 const roster=ex3Enrollments_(e.sessionId,classId,section),marks=ex3Read_('Marks').filter(m=>m.examId===e.id&&m.classId===classId&&m.section===section),bands=ex3Get_('Grades',e.gradeId).bands;
 const people=new Map(users_().filter(x=>x.Role==='STUDENT').map(x=>[x.UserID,x.FullName])),subjectNames=new Map(ex3Read_('Subjects').map(x=>[x.id,x.name]));
 const marksByStudent=new Map();for(const mark of marks){if(!marksByStudent.has(mark.studentId))marksByStudent.set(mark.studentId,[]);marksByStudent.get(mark.studentId).push(mark);}
 const results=roster.map(r=>({...ex3Calc_(e,bands,components,marksByStudent.get(r.studentId)||[],r.studentId),name:people.get(r.studentId)||'Unknown student',roll:r.roll}));
 if(results.length&&results.every(x=>x.complete)){
  const sorted=results.filter(x=>x.status==='PASS').sort((a,b)=>b.percentage-a.percentage);let previous=null,rank=0;
  sorted.forEach((r,i)=>{if(previous===null||Math.abs(previous-r.percentage)>1e-9)rank=i+1;r.rank=rank;previous=r.percentage;});
 }
 results.forEach(r=>r.subjects.forEach(s=>s.name=subjectNames.get(s.subjectId)||'Subject'));
 const publications=ex3Read_('Publications').filter(p=>p.examId===e.id&&p.classId===classId&&p.section===section&&p.status==='PUBLISHED'),pubBy=new Map(publications.map(p=>[p.studentId,p]));
 results.forEach(r=>{const p=pubBy.get(r.studentId);r.publication=p?{id:p.id,version:p.version}:null;});
 return {exam:{id:e.id,name:e.name,sessionId:e.sessionId},classId,section,results,completeCount:results.filter(r=>r.complete).length,canPublish:ex3Can_(u,'result.publish',ctx)};
}
function ex3Publish_(u,q){
 if(q.confirm!==true)ex3Fail_('Confirm publication');
 ex3Exam_(q.examId,true);
 const data=ex3Results_(u,q,'result.publish');if(!data.results.length||data.results.some(r=>!r.complete))ex3Fail_('All required class/section marks must be complete before publication');
 const chosen=q.studentId?data.results.filter(r=>r.studentId===q.studentId):data.results;
 if(!chosen.length)ex3Fail_('Student outside class');
 const all=ex3Read_('Publications'),batch=[];
 for(const r of chosen){
  const old=all.filter(p=>p.examId===data.exam.id&&p.studentId===r.studentId);
  if(old.some(p=>p.status==='PUBLISHED'))continue;
  // Store the derived grades, calculated values, and IDs only. Master names are resolved on print.
  const snapshot=JSON.parse(JSON.stringify(r));delete snapshot.name;delete snapshot.publication;snapshot.subjects.forEach(s=>delete s.name);snapshot.assessments=ex3Read_('Assessments').filter(x=>x.examId===data.exam.id&&x.studentId===r.studentId).map(x=>({category:x.category,value:x.value,remarks:x.remarks}));
  batch.push({id:ex3Id_(),sessionId:data.exam.sessionId,examId:data.exam.id,classId:data.classId,section:data.section,studentId:r.studentId,version:Math.max(0,...old.map(p=>p.version))+1,status:'PUBLISHED',snapshot,actor:u.UserID,publishedAt:ex3Now_(),updatedAt:ex3Now_()});
 }
 ex3Append_('Publications',batch);if(batch.length)ex3Audit_(u,'RESULT_PUBLISH',data.exam.id,q.reason||'',null,{classId:data.classId,section:data.section,count:batch.length});return {published:batch.length,alreadyPublished:chosen.length-batch.length};
}
function ex3Withdraw_(u,q){ex3Admin_(u);const reason=ex3Reason_(q),p=ex3Get_('Publications',q.id);if(p.status!=='PUBLISHED')ex3Fail_('Result is not currently published');ex3Write_('Publications',{...p,status:'WITHDRAWN',withdrawReason:reason,withdrawnBy:u.UserID,updatedAt:ex3Now_()});ex3Audit_(u,'RESULT_WITHDRAW',p.id,reason);return {withdrawn:true};}
function ex3AnnualSave_(u,q){ex3Admin_(u);ex3OpenSession_(q.sessionId);ex3Class_(q.classId);if(!Array.isArray(q.exams)||!q.exams.length||q.exams.length>30)ex3Fail_('Select exams');const mode=q.mode;if(!['COMBINED','WEIGHTED','BEST','FINAL'].includes(mode))ex3Fail_('Invalid annual calculation method');
 const exams=q.exams.map(x=>{const e=ex3Exam_(x.id);if(e.sessionId!==q.sessionId||!e.classIds.includes(q.classId))ex3Fail_('Exam outside annual scope');return {id:e.id,weight:mode==='WEIGHTED'?ex3Num_(x.weight,'weight',0.01,100):0};});
 if(new Set(exams.map(x=>x.id)).size!==exams.length||mode==='WEIGHTED'&&Math.abs(exams.reduce((a,x)=>a+x.weight,0)-100)>1e-7||mode==='FINAL'&&exams.length!==1)ex3Fail_('Invalid exam selection or annual weights must total 100%');
 const grade=ex3Get_('Grades',q.gradeId);if(grade.sessionId!==q.sessionId)ex3Fail_('Grade rule outside session');
 const best=mode==='BEST'?ex3Num_(q.best,'best count',1,exams.length):0;if(!Number.isInteger(best))ex3Fail_('Invalid best count');
 const r={id:ex3Id_(),sessionId:q.sessionId,classId:q.classId,mode,exams,best,gradeId:grade.id,name:ex3Text_(q.name,'annual rule name',100),overallPass:ex3Num_(q.overallPass??0,'overall pass',0,100),updatedAt:ex3Now_()};ex3Write_('Annual_Rules',r);ex3Audit_(u,'ANNUAL_RULE',r.id);return ex3Public_(r);}
function ex3Annual_(u,q){
 const rule=ex3Get_('Annual_Rules',q.ruleId),section=ex3Text_(q.section??'','section',40,false);ex3Need_(u,'annual.view',{sessionId:rule.sessionId,classId:rule.classId,section});
 const data=rule.exams.map(x=>ex3Results_(u,{examId:x.id,classId:rule.classId,section},'annual.view')),bands=ex3Get_('Grades',rule.gradeId).bands,maps=data.map(d=>new Map(d.results.map(r=>[r.studentId,r]))),roster=ex3Enrollments_(rule.sessionId,rule.classId,section),names=new Map(users_().map(x=>[x.UserID,x.FullName]));
 const results=roster.map(r=>{let terms=maps.map(m=>m.get(r.studentId));if(terms.some(t=>!t||!t.complete))return {studentId:r.studentId,name:names.get(r.studentId),roll:r.roll,status:'PENDING',complete:false,percentage:null,rank:null};
  if(rule.mode==='BEST')terms=terms.sort((a,b)=>b.percentage-a.percentage).slice(0,rule.best);
  const obtained=terms.reduce((n,t)=>n+t.obtained,0),max=terms.reduce((n,t)=>n+t.max,0),pct=rule.mode==='WEIGHTED'?terms.reduce((n,t,i)=>n+t.percentage*rule.exams[i].weight/100,0):obtained/max*100,b=ex3Grade_(bands,pct);
  return {studentId:r.studentId,name:names.get(r.studentId),roll:r.roll,complete:true,obtained,max,percentage:pct,grade:b.grade,division:b.division,remarks:b.description,status:terms.some(t=>t.status==='FAIL')||pct<rule.overallPass?'FAIL':'PASS',rank:null,terms:terms.map(t=>({percentage:t.percentage,status:t.status}))};});
 if(results.length&&results.every(r=>r.complete)){let prev=null,rank=0;results.filter(r=>r.status==='PASS').sort((a,b)=>b.percentage-a.percentage).forEach((r,i)=>{if(prev===null||Math.abs(prev-r.percentage)>1e-9)rank=i+1;r.rank=rank;prev=r.percentage;});}return {rule:ex3Public_(rule),section,results};
}
// Timetable, preparatory workflows, reporting, permission configuration.
const EX3_KINDS=['CLASS','EXAM','TEACHER','EMPLOYEE_DUTY','PRACTICAL','INVIGILATION','SUBSTITUTE','EXTRA_CLASS','SPECIAL_EVENT','CUSTOM'];
function ex3Clock_(s){if(typeof s!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))ex3Fail_('Use a valid HH:mm time');const [h,m]=s.split(':').map(Number);return h*60+m;}
function ex3Time_(m){return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
function ex3RoomSave_(u,q){ex3Admin_(u);const old=q.id?ex3Get_('Rooms',q.id):null,name=ex3Text_(q.name,'room name',80);if(ex3Read_('Rooms').some(r=>r.id!==old?.id&&r.name.toLowerCase()===name.toLowerCase()))ex3Fail_('Duplicate room');
 const capacity=ex3Num_(q.capacity,'capacity',1,10000);if(!Number.isInteger(capacity))ex3Fail_('Capacity must be whole number');const r={...old,id:old?.id||ex3Id_(),name,capacity,type:ex3Text_(q.type||'Classroom','room type',50),active:q.active!==false,updatedAt:ex3Now_()};ex3Write_('Rooms',r);ex3Audit_(u,'ROOM_SAVE',r.id);return ex3Public_(r);}
function ex3TTRow_(u,q,old=null){
 const sessionId=ex3Text_(q.sessionId,'session',100),s=ex3OpenSession_(sessionId),kind=ex3Text_(q.timetableType,'timetable type',30),date=ex3Date_(q.date,'schedule date'),start=ex3Text_(q.start,'start time',5),end=ex3Text_(q.end,'end time',5);
 if(!EX3_KINDS.includes(kind)||date<s.start||date>s.end||ex3Clock_(start)>=ex3Clock_(end))ex3Fail_('Invalid timetable date or time');
 const cls=ex3Text_(q.classId||'','class ID',100,false),section=ex3Text_(q.section??'','section',40,false),subjectId=ex3Text_(q.subjectId||'','subject ID',100,false),examId=ex3Text_(q.examId||'','exam ID',100,false),staffId=ex3Text_(q.staffId||'','staff ID',100,false),roomId=ex3Text_(q.roomId||'','room ID',100,false);
 if(cls)ex3Class_(cls);if(subjectId)ex3Get_('Subjects',subjectId);
 if(['EXAM','PRACTICAL','INVIGILATION'].includes(kind)&&!examId)ex3Fail_('Select examination');
 if(kind==='EXAM'&&(!cls||!subjectId))ex3Fail_('Exam schedule requires class and subject');
 if(kind==='SUBSTITUTE'&&!q.originalId)ex3Fail_('Select original schedule for temporary substitution');
 if(examId){const e=ex3Exam_(examId,true);if(e.sessionId!==sessionId||date<e.start||date>e.end||(cls&&!e.classIds.includes(cls)))ex3Fail_('Schedule exceeds exam scope');
  if(u.Role!=='ADMIN'&&(date<fmt_('yyyy-MM-dd')||ex3Read_('Marks').some(m=>m.examId===examId)))ex3Fail_('Conducted examination cannot be rescheduled by staff');
  if(old&&ex3Read_('Marks').some(m=>m.examId===examId))ex3Fail_('Schedule locked after marks entry');
  if(kind==='EXAM'&&!ex3Components_(examId,cls,section).some(c=>c.subjectId===subjectId))ex3Fail_('Subject not configured for exam');}
 if(date<fmt_('yyyy-MM-dd'))ex3Fail_('Historical schedules cannot be changed here');
 const staff=staffId?users_().find(x=>x.UserID===staffId&&x.Active==='TRUE'&&['TEACHER','EMPLOYEE'].includes(x.Role)):null;
 if(staffId&&!staff)ex3Fail_('Staff unavailable');if(roomId&&!ex3Get_('Rooms',roomId).active)ex3Fail_('Room inactive');
 if(!cls&&!staffId&&!roomId)ex3Fail_('Select a class, staff member or room');
 const ctx={sessionId,timetableType:kind,section,...(cls?{classId:cls}:{}),...(subjectId?{subjectId}:{}),...(examId?{examId}:{}),...(staff?{department:staff.Class_Or_Dept||''}:{})};
 ex3Need_(u,'timetable.manage',ctx);
 if(old){ex3Need_(u,'timetable.manage',ex3Ctx_(old));if(old.staffId){const former=users_().find(x=>x.UserID===old.staffId);ex3Need_(u,'timetable.manage',{department:former?.Class_Or_Dept||''});}
  if(old.sessionId!==sessionId||old.date<fmt_('yyyy-MM-dd')||old.examId&&ex3Read_('Marks').some(m=>m.examId===old.examId))ex3Fail_('Conducted schedule is locked');ex3Reason_(q);}
 const holidays=rows_('Holidays',HEAD.Holidays);if(holidays.some(h=>h.Date===date))ex3Fail_('School holiday conflicts with timetable');
 const cfg=config_(),startSchool=cfg.SCHOOL_START||cfg.SHIFT_START||'00:00',endSchool=cfg.SCHOOL_END||cfg.SHIFT_END||'23:59';
 if(ex3Clock_(start)<ex3Clock_(startSchool)||ex3Clock_(end)>ex3Clock_(endSchool))ex3Fail_('Outside configured school hours');
 if(staffId){const d=new Date(date+'T12:00:00+05:30'),leave=ex3AttendanceRows_('Staff',d,STAFF).find(r=>r.Date===date&&r.UserID===staffId);
  if(leave&&['Absent','Comp-off','Leave','Half-Day'].includes(leave.Mode))ex3Fail_('Staff is on leave; choose a substitute');}
 const originalId=q.originalId||'';if(kind==='SUBSTITUTE'){const original=ex3Get_('Schedules',originalId);ex3Need_(u,'timetable.manage',ex3Ctx_(original));if(original.status!=='PUBLISHED'||original.date!==date||original.start!==start||original.end!==end||original.classId!==cls||original.section!==section||original.subjectId!==subjectId||!staffId||staffId===original.staffId)ex3Fail_('Substitute must match published original timing/class with a different staff member');}
 return {...old,id:old?.id||ex3Id_(),sessionId,timetableType:kind,date,start,end,classId:cls,section,subjectId,examId,staffId,department:staff?.Class_Or_Dept||'',roomId,originalId,title:ex3Text_(q.title||kind,'schedule title',120),status:'DRAFT',reason:q.reason||'',version:(old?.version||0)+1,updatedAt:ex3Now_()};
}
function ex3Conflicts_(r,list){
 const out=[];
 for(const o of list){if(o.id===r.id||o.status==='CANCELLED')continue;
  if(r.originalId===o.id||o.originalId===r.id)continue;
  const overlap=ex3Clock_(r.start)<ex3Clock_(o.end)&&ex3Clock_(o.start)<ex3Clock_(r.end),sameClass=r.classId&&r.classId===o.classId&&(!r.section||!o.section||r.section===o.section);
  if(o.date===r.date&&overlap){if(r.staffId&&r.staffId===o.staffId)out.push('Staff double booking');if(r.roomId&&r.roomId===o.roomId)out.push('Room double booking');if(sameClass&&r.timetableType!=='INVIGILATION'&&o.timetableType!=='INVIGILATION')out.push('Class/section overlap');}
  if(r.timetableType==='EXAM'&&o.timetableType==='EXAM'&&r.examId&&r.examId===o.examId&&sameClass&&r.subjectId===o.subjectId)out.push('Duplicate subject exam');
  if(o.date===r.date&&r.originalId&&r.originalId===o.originalId)out.push('Duplicate substitute');
 }
 return [...new Set(out)];
}
function ex3TTSave_(u,q){const old=q.id?ex3Get_('Schedules',q.id):null,r=ex3TTRow_(u,q,old),conflicts=ex3Conflicts_(r,ex3Read_('Schedules'));if(conflicts.length)ex3Fail_(conflicts.join('; '));ex3Write_('Schedules',r);ex3Audit_(u,old?'TIMETABLE_REVISE':'TIMETABLE_CREATE',r.id,q.reason||'',old&&ex3Public_(old),ex3Public_(r));return ex3Public_(r);}
function ex3TTList_(u,q,action='timetable.view'){ex3Need_(u,action,{sessionId:q.sessionId});return ex3Read_('Schedules').filter(r=>r.sessionId===q.sessionId&&(!q.examId||r.examId===q.examId)&&(!q.classId||r.classId===q.classId)&&(!q.timetableType||r.timetableType===q.timetableType)&&ex3Can_(u,action,ex3Ctx_(r))).map(ex3Public_);}
function ex3TTPublish_(u,q){if(q.confirm!==true)ex3Fail_('Confirm publication');const r=ex3Get_('Schedules',q.id);ex3Need_(u,'timetable.publish',ex3Ctx_(r));ex3OpenSession_(r.sessionId);if(r.status==='PUBLISHED')return {published:true};if(r.status!=='DRAFT')ex3Fail_('Schedule not publishable');
 if(r.date<fmt_('yyyy-MM-dd')||rows_('Holidays',HEAD.Holidays).some(h=>h.Date===r.date))ex3Fail_('Schedule is past or conflicts with a holiday');
 if(r.examId){ex3Exam_(r.examId,true);if(ex3Read_('Marks').some(m=>m.examId===r.examId))ex3Fail_('Schedule locked after marks entry');}
 if(r.roomId&&!ex3Get_('Rooms',r.roomId).active)ex3Fail_('Room inactive');
 if(r.staffId){const staff=users_().find(x=>x.UserID===r.staffId&&x.Active==='TRUE');if(!staff)ex3Fail_('Staff unavailable');ex3Need_(u,'timetable.publish',{department:staff.Class_Or_Dept||''});const leave=ex3AttendanceRows_('Staff',new Date(r.date+'T12:00:00+05:30'),STAFF).find(x=>x.Date===r.date&&x.UserID===r.staffId);if(leave&&['Absent','Comp-off','Leave','Half-Day'].includes(leave.Mode))ex3Fail_('Staff is on leave');}
 const cfg=config_();if(ex3Clock_(r.start)<ex3Clock_(cfg.SCHOOL_START||cfg.SHIFT_START||'00:00')||ex3Clock_(r.end)>ex3Clock_(cfg.SCHOOL_END||cfg.SHIFT_END||'23:59'))ex3Fail_('Outside configured school hours');
 const conflicts=ex3Conflicts_(r,ex3Read_('Schedules'));if(conflicts.length)ex3Fail_(conflicts.join('; '));ex3Write_('Schedules',{...r,status:'PUBLISHED',publishedAt:ex3Now_(),updatedAt:ex3Now_()});ex3Audit_(u,'TIMETABLE_PUBLISH',r.id);return {published:true};}
function ex3TTGenerate_(u,q){
 const e=ex3Exam_(q.examId,true),cls=ex3Text_(q.classId,'class ID',100),section=ex3Text_(q.section??'','section',40,false);
 ex3Need_(u,'timetable.manage',{sessionId:e.sessionId,examId:e.id,classId:cls,section,timetableType:'EXAM'});
 if(!e.classIds.includes(cls))ex3Fail_('Class outside exam');const start=ex3Clock_(q.start),end=ex3Clock_(q.end),duration=ex3Num_(q.duration,'duration minutes',10,720),gap=ex3Num_(q.gap??0,'gap',0,120),limit=ex3Num_(q.dailyLimit??4,'daily limit',1,20);
 if(![duration,gap,limit].every(Number.isInteger)||start+duration>end)ex3Fail_('Invalid timetable rules');
 const allowedDays=Array.isArray(q.days)?q.days.map(Number):[1,2,3,4,5,6];if(!allowedDays.length||allowedDays.some(x=>!Number.isInteger(x)||x<0||x>6))ex3Fail_('Invalid working days');
 const existing=ex3Read_('Schedules'),subjects=[...new Set(ex3Components_(e.id,cls,section).map(x=>x.subjectId))],names=new Map(ex3Read_('Subjects').map(x=>[x.id,x.name]));
 if(!subjects.length)ex3Fail_('Configure examination subjects first');const tasks=subjects.filter(id=>!existing.some(r=>r.status!=='CANCELLED'&&r.examId===e.id&&r.classId===cls&&r.section===section&&r.subjectId===id&&r.timetableType==='EXAM'));
 const planned=[],unresolved=[],counts={};for(const r of existing)if(r.status!=='CANCELLED'&&r.examId===e.id&&r.classId===cls&&r.section===section&&r.timetableType==='EXAM')counts[r.date]=(counts[r.date]||0)+1;const from=Math.max(Date.parse(e.start+'T00:00:00Z'),Date.parse(fmt_('yyyy-MM-dd')+'T00:00:00Z')),to=Date.parse(e.end+'T00:00:00Z');
 if((to-from)/86400000>90)ex3Fail_('Limit automatic scheduling to 90 days');
 for(const subjectId of tasks){
  let placed=false;const problems=new Set();
  outer:for(let d=from;d<=to;d+=86400000){const time=new Date(d),date=time.toISOString().slice(0,10);if(!allowedDays.includes(time.getUTCDay())||(counts[date]||0)>=limit)continue;
   for(let m=start;m+duration<=end;m+=duration+gap){const row={sessionId:e.sessionId,examId:e.id,classId:cls,section,subjectId,timetableType:'EXAM',date,start:ex3Time_(m),end:ex3Time_(m+duration),staffId:q.staffId||'',roomId:q.roomId||'',title:names.get(subjectId)||'Examination'};
    try{const r=ex3TTRow_(u,row),conflicts=ex3Conflicts_(r,existing.concat(planned));if(conflicts.length){conflicts.forEach(x=>problems.add(x));continue;}planned.push(r);counts[date]=(counts[date]||0)+1;placed=true;break outer;}catch(err){problems.add(err.message);}
   }
  }
  if(!placed)unresolved.push({subjectId,name:names.get(subjectId),reasons:[...problems].slice(0,6)});
 }
 // Never persist a partial automatic timetable.
 if(q.confirm===true&&!unresolved.length){ex3Append_('Schedules',planned);if(planned.length)ex3Audit_(u,'TIMETABLE_GENERATE',e.id,'',null,{classId:cls,section,count:planned.length});}
 return {planned:planned.map(ex3Public_),unresolved,saved:q.confirm===true&&!unresolved.length?planned.length:0};
}
function ex3GrantSave_(u,q){
 ex3Admin_(u);const reason=ex3Reason_(q),ids=ex3List_(q.userIds,'staff users',100);if(!ids.length)ex3Fail_('Select staff');const targets=users_().filter(x=>ids.includes(x.UserID)&&['TEACHER','EMPLOYEE'].includes(x.Role)&&x.Active==='TRUE');if(targets.length!==ids.length)ex3Fail_('Invalid staff selection');
 const actions=ex3List_(q.actions,'permissions',100);if(actions.some(x=>!EX3_ACTIONS.includes(x)||EX3_ADMIN_ONLY.includes(x)||!insExamAllowed_(u,x)))ex3Fail_('Administrator privileges cannot be granted');if(targets.some(t=>t.Role==='EMPLOYEE')&&actions.some(a=>EX3_TEACHER_ONLY.includes(a)))ex3Fail_('Employees cannot receive academic marks or private results permissions');
 const scope={};for(const key of EX3_SCOPES){const v=q.scope?.[key];scope[key]=Array.isArray(v)?[...new Set(v.map(x=>ex3Text_(x,key,100,false)))]:[];}
 const from=q.from?ex3Timestamp_(q.from,'permission start'):'',until=q.until?ex3Timestamp_(q.until,'permission end'):'';if(from&&until&&from>=until)ex3Fail_('Invalid permission validity');
 const g={enabled:q.enabled===true,actions,scope,from,until};
 if(JSON.stringify(g).length>18000)ex3Fail_('Permission scope too large');
 targets.forEach(t=>{const p=perms_(t),previous=p.examGrant||null;const preserved=(previous?.actions||[]).filter(action=>!insExamAllowed_(u,action));p.examGrant={...g,actions:[...new Set([...g.actions,...preserved])]};t.Permissions_JSON=JSON.stringify(p);save_(USERS,HEAD[USERS],t);ex3Audit_(u,'PERMISSION_CHANGE',t.UserID,reason,previous,g);});return {updated:targets.length};
}
function ex3GrantList_(u){ex3Admin_(u);return users_().filter(x=>['TEACHER','EMPLOYEE'].includes(x.Role)&&x.Active==='TRUE').map(x=>({id:x.UserID,name:x.FullName,role:x.Role,department:x.Class_Or_Dept,grant:perms_(x).examGrant?{...perms_(x).examGrant,actions:(perms_(x).examGrant.actions||[]).filter(a=>insExamAllowed_(u,a))}:null}));}
function ex3Syllabus_(u,q,write=false){
 const e=ex3Exam_(q.examId,write),ctx={sessionId:e.sessionId,examId:e.id,classId:q.classId,subjectId:q.subjectId,section:q.section||''};if(!e.classIds.includes(ctx.classId)||!ex3Components_(e.id,ctx.classId,ctx.section).some(c=>c.subjectId===ctx.subjectId))ex3Fail_('Subject outside examination');
 ex3Need_(u,write?'syllabus.manage':'syllabus.view',ctx);
 const id=JSON.stringify([e.id,ctx.classId,ctx.section,ctx.subjectId]),old=ex3Read_('Syllabus').find(x=>x.id===id);
 if(!write)return old?ex3Public_(old):null;const r={...old,id,...ctx,text:ex3Text_(q.text,'syllabus',8000),updatedAt:ex3Now_()};ex3Write_('Syllabus',r);ex3Audit_(u,'SYLLABUS_SAVE',r.id);return ex3Public_(r);
}
function ex3Attendance_(u,q,write=false){
 const e=ex3Exam_(q.examId,write),section=ex3Text_(q.section??'','section',40,false),ctx={sessionId:e.sessionId,examId:e.id,classId:q.classId,section,subjectId:q.subjectId};if(!e.classIds.includes(q.classId)||!ex3Components_(e.id,q.classId,section).some(c=>c.subjectId===q.subjectId))ex3Fail_('Subject outside exam');if(write)ex3Need_(u,'examAttendance.enter',ctx);else ex3Any_(u,['examAttendance.enter','examAttendance.view'],ctx);
 const list=ex3Enrollments_(e.sessionId,q.classId,section),existing=ex3Read_('Attendance').filter(x=>x.examId===e.id&&x.classId===q.classId&&x.section===section&&x.subjectId===q.subjectId),map=new Map(existing.map(x=>[x.studentId,x])),names=new Map(users_().map(x=>[x.UserID,x.FullName]));
 if(!write)return list.map(x=>({id:x.studentId,name:names.get(x.studentId),roll:x.roll,status:map.get(x.studentId)?.status||''}));
 if(q.confirm!==true||!Array.isArray(q.entries)||!q.entries.length||q.entries.length>300)ex3Fail_('Confirm examination attendance batch');
 if(new Set(q.entries.map(x=>x.id)).size!==q.entries.length||q.entries.some(x=>!list.some(r=>r.studentId===x.id)||!['PRESENT','ABSENT','EXEMPT'].includes(x.status)||x.status==='EXEMPT'&&!e.allowExempt||map.has(x.id)))ex3Fail_('Invalid, duplicate or already recorded attendance');
 ex3Append_('Attendance',q.entries.map(x=>({id:JSON.stringify([e.id,q.subjectId,x.id]),...ctx,studentId:x.id,status:x.status,actor:u.UserID,updatedAt:ex3Now_()})));ex3Audit_(u,'EXAM_ATTENDANCE',e.id,'',null,{classId:q.classId,count:q.entries.length});return {saved:q.entries.length};
}
function ex3Assessment_(u,q,write=false){
 const e=ex3Exam_(q.examId,write),section=ex3Text_(q.section??'','section',40,false),category=ex3Text_(q.category,'assessment category',80),ctx={sessionId:e.sessionId,examId:e.id,classId:q.classId,section};
 if(!e.classIds.includes(ctx.classId))ex3Fail_('Class outside exam');if(write)ex3Need_(u,'assessment.enter',ctx);else ex3Any_(u,['assessment.enter','assessment.view'],ctx);
 const set=ex3Read_('Settings').find(x=>x.id==='assessment:'+e.sessionId),categories=set?.categories||[];if(!categories.includes(category))ex3Fail_('Assessment category not configured');
 const roster=ex3Enrollments_(e.sessionId,q.classId,section),names=new Map(users_().map(x=>[x.UserID,x.FullName])),records=ex3Read_('Assessments').filter(x=>x.examId===e.id&&x.classId===q.classId&&x.section===section&&x.category===category),old=new Map(records.map(x=>[x.studentId,x]));
 if(!write)return roster.map(x=>({id:x.studentId,name:names.get(x.studentId),roll:x.roll,value:ex3Can_(u,'assessment.view',ctx)?old.get(x.studentId)?.value||'':'',remarks:ex3Can_(u,'assessment.view',ctx)?old.get(x.studentId)?.remarks||'':'',locked:old.has(x.studentId)}));
 if(!['ADMIN','TEACHER'].includes(u.Role)||q.confirm!==true||!Array.isArray(q.entries)||!q.entries.length||q.entries.length>300)ex3Fail_('Confirm assessment submission');
 const bands=ex3Get_('Grades',e.gradeId).bands,seen=new Set();const batch=q.entries.map(x=>{if(seen.has(x.id)||old.has(x.id)||!roster.some(r=>r.studentId===x.id))ex3Fail_('Invalid or already finalized assessment');seen.add(x.id);
  const value=ex3Text_(x.value,'assessment grade',12);if(!bands.some(b=>b.grade===value))ex3Fail_('Grade not in exam rubric');return {id:JSON.stringify([e.id,category,x.id]),...ctx,category,studentId:x.id,value,remarks:ex3Text_(x.remarks||'','remarks',200,false),locked:true,actor:u.UserID,updatedAt:ex3Now_()};});
 ex3Invalidate_(u,e.id,q.classId,'Additional finalized assessment; republish complete result');ex3Append_('Assessments',batch);ex3Audit_(u,'ASSESSMENT_FINAL',e.id,'',null,{category,count:batch.length});return {saved:batch.length};
}
function ex3Categories_(u,q,write=false){ex3OpenSession_(q.sessionId,write);const id='assessment:'+q.sessionId,old=ex3Read_('Settings').find(x=>x.id===id);
 if(!write){ex3Any_(u,['assessment.view','assessment.enter','marksheet.print'],{sessionId:q.sessionId});return old?.categories||[];}
 ex3Admin_(u);const categories=ex3List_(q.categories,'categories',50);if(old&&ex3Read_('Assessments').some(x=>x.sessionId===q.sessionId&&!categories.includes(x.category)))ex3Fail_('Cannot remove a historical assessment category');ex3Write_('Settings',{...old,id,sessionId:q.sessionId,categories,updatedAt:ex3Now_()});ex3Audit_(u,'ASSESSMENT_CATEGORIES',q.sessionId);return categories;}
function ex3Seating_(u,q,write=false){
 const e=ex3Exam_(q.examId,write),section=ex3Text_(q.section??'','section',40,false),ctx={sessionId:e.sessionId,examId:e.id,classId:q.classId,section,subjectId:q.subjectId};
 if(!e.classIds.includes(q.classId)||!ex3Components_(e.id,q.classId,section).some(c=>c.subjectId===q.subjectId))ex3Fail_('Invalid seating context');
 ex3Need_(u,write?'seating.manage':'seating.view',ctx);const roster=ex3Enrollments_(e.sessionId,q.classId,section),names=new Map(users_().map(x=>[x.UserID,x.FullName]));
 const existing=ex3Read_('Seating').filter(x=>x.examId===e.id&&x.subjectId===q.subjectId);
 if(!write)return existing.filter(r=>r.classId===q.classId&&r.section===section).map(r=>({...ex3Public_(r),name:names.get(r.studentId)}));
 const room=ex3Get_('Rooms',q.roomId);if(!room.active||q.confirm!==true||!roster.length)ex3Fail_('Select active room, roster and confirm');if(existing.some(r=>r.classId===q.classId&&r.section===section))ex3Fail_('Seating arrangement already exists');
 const used=new Set(existing.filter(x=>x.roomId===room.id).map(x=>x.seat));let seat=1;const batch=[];
 for(const student of roster){while(used.has(seat))seat++;if(seat>room.capacity)ex3Fail_('Room capacity exceeded; no seats saved');used.add(seat);batch.push({id:JSON.stringify([e.id,q.subjectId,student.studentId]),...ctx,studentId:student.studentId,roomId:room.id,seat:seat++,updatedAt:ex3Now_()});}
 ex3Append_('Seating',batch);ex3Audit_(u,'SEATING_ASSIGN',e.id,'',null,{roomId:room.id,count:batch.length});return {saved:batch.length};
}
function ex3AttendanceRows_(kind,d,head){
 const year=fmt_('yyyy',d),tab=fmt_('MMMM',d);
 if(!props_().getProperty('DB_'+kind+'_'+year))return [];
 if(!openDb_(kind,year).getSheetByName(tab))return [];
 return rows_(monthTab_(kind,d),head);
}
function ex3StudentPrint_(u,q,kind){
 const e=ex3Exam_(q.examId),section=ex3Text_(q.section??'','section',40,false),ctx={sessionId:e.sessionId,examId:e.id,classId:q.classId,section};
 if(!e.classIds.includes(q.classId))ex3Fail_('Class outside exam');ex3Need_(u,kind,ctx);ex3Components_(e.id,q.classId,section).forEach(c=>ex3Need_(u,kind,{...ctx,subjectId:c.subjectId}));
 const en=ex3Enrollments_(e.sessionId,q.classId,section).find(x=>x.studentId===q.studentId);if(!en)ex3Fail_('Student outside class');
 const stu=ex3St_(en.studentId),a=studentAdmission_(stu.UserID,e.sessionId),session=ex3Get_('Sessions',e.sessionId),subjects=new Map(ex3Read_('Subjects').map(x=>[x.id,x.name]));
 const profile={id:stu.UserID,name:stu.FullName,roll:en.roll,admissionNo:a.Enrollment||stu.UserID,mother:a.Mother||'',father:a.Father||'',dob:a.DOB||'',className:en.classLabel||ex3Class_(en.classId).Name,section,session:session.name};
 if(kind==='marksheet.print')try{profile.photo=centralStudentPhoto_(stu,a)||'';}catch(_){profile.photo='';}
 const out={student:profile,school:schoolInfo_(),exam:{id:e.id,name:e.name,type:e.type,start:e.start,end:e.end,instructions:e.instructions}};
 if(kind==='admit.print'){out.schedule=ex3Read_('Schedules').filter(x=>x.examId===e.id&&x.classId===en.classId&&(x.section===''||x.section===section)&&x.status==='PUBLISHED'&&x.timetableType==='EXAM').map(x=>({date:x.date,start:x.start,end:x.end,subject:subjects.get(x.subjectId)||'Subject'}));return out;}
 const all=ex3Read_('Publications').filter(p=>p.examId===e.id&&p.studentId===en.studentId&&p.classId===en.classId&&p.section===section),p=q.publicationId?all.find(x=>x.id===q.publicationId&&(u.Role==='ADMIN'||x.status==='PUBLISHED')):all.find(x=>x.status==='PUBLISHED');
 if(!p)ex3Fail_('Published result required');out.publication={id:p.id,version:p.version,status:p.status,at:p.publishedAt};out.result=JSON.parse(JSON.stringify(p.snapshot));out.result.subjects.forEach(x=>x.name=subjects.get(x.subjectId)||'Subject');
 out.assessments=out.result.assessments||[];
 // Attendance derives from recorded daily attendance, not a duplicated profile or invented school days.
 const counts={marked:0,present:0};let d=new Date(session.start+'T12:00:00+05:30'),last=new Date(Math.min(Date.parse(session.end+'T12:00:00+05:30'),Date.now()));
 if((last-d)/86400000<=370&&last>=d){d.setUTCDate(1);for(let guard=0;d<=last&&guard<14;guard++){const list=ex3AttendanceRows_('Students',d,STUDENT).filter(r=>r.StudentID===stu.UserID&&r.Date>=session.start&&r.Date<=session.end&&r.Date<=fmt_('yyyy-MM-dd'));counts.marked+=list.length;counts.present+=list.reduce((sum,r)=>sum+(r.Status==='Present'?1:r.Status==='Half-Day'?0.5:0),0);d.setUTCMonth(d.getUTCMonth()+1);}}
 out.attendance=counts;return out;
}
function ex3Dashboard_(u,q){
 ex3Need_(u,'dashboard.view',{sessionId:q.sessionId});const e=ex3Read_('Exams').filter(x=>x.sessionId===q.sessionId&&ex3Scope_(u,{sessionId:x.sessionId,examId:x.id})&&x.classIds.some(classId=>ex3Scope_(u,{classId}))),ids=new Set(e.map(x=>x.id)),enroll=ex3Read_('Enrollments').filter(x=>x.sessionId===q.sessionId&&ex3Scope_(u,ex3Ctx_(x))),marks=ex3Read_('Marks').filter(m=>ids.has(m.examId)&&ex3Scope_(u,ex3Ctx_(m))&&!m.deleted),pubs=ex3Read_('Publications').filter(p=>ids.has(p.examId)&&p.status==='PUBLISHED'&&ex3Scope_(u,ex3Ctx_(p)));
 // Count each effective component once per class/section, not once per
 // student/component pair. Section-specific overrides still win.
 const groups=new Map(),effective=new Map();
 for(const r of enroll){const key=JSON.stringify([r.classId,r.section]);const g=groups.get(key)||{classId:r.classId,section:r.section,count:0};g.count++;groups.set(key,g);}
 function effectiveComponents(examId,classId,section){const key=JSON.stringify([examId,classId,section]);if(!effective.has(key))effective.set(key,ex3Components_(examId,classId,section));return effective.get(key);}
 let total=0;for(const exam of e)for(const group of groups.values()){if(!exam.classIds.includes(group.classId))continue;const ctx={sessionId:exam.sessionId,examId:exam.id,classId:group.classId,section:group.section};if(!ex3Scope_(u,ctx))continue;total+=group.count*effectiveComponents(exam.id,group.classId,group.section).filter(c=>ex3Scope_(u,{...ctx,subjectId:c.subjectId})).length;}
 const today=fmt_('yyyy-MM-dd');
 // Publication counts require all subject permissions because the snapshot covers the whole result.
 const scopedPubs=pubs.filter(p=>effectiveComponents(p.examId,p.classId,p.section).every(c=>ex3Scope_(u,{subjectId:c.subjectId})));
 return {exams:e.length,upcoming:e.filter(x=>x.start>today&&x.status==='ACTIVE').length,conducted:e.filter(x=>x.end<today&&x.status==='ACTIVE').length,students:enroll.length,expected:total,saved:marks.length,pending:Math.max(0,total-marks.length),absent:marks.filter(m=>m.status==='ABSENT').length,published:scopedPubs.length,passPercentage:scopedPubs.length?scopedPubs.filter(p=>p.snapshot.status==='PASS').length/scopedPubs.length*100:null};
}
function ex3Settings_(u,q,write=false){ex3Admin_(u);const id='automation:'+q.sessionId;ex3OpenSession_(q.sessionId,write);const old=ex3Read_('Settings').find(x=>x.id===id);if(!write)return old?ex3Public_(old):{autoPublish:false,deadlineAlerts:false,deadlineHours:48};
 const reason=ex3Reason_(q),r={...old,id,sessionId:q.sessionId,autoPublish:q.autoPublish===true,deadlineAlerts:q.deadlineAlerts===true,deadlineHours:ex3Num_(q.deadlineHours??48,'deadline hours',1,168),updatedAt:ex3Now_()};ex3Write_('Settings',r);ex3Audit_(u,'AUTOMATION_SETTINGS',id,reason);return ex3Public_(r);}
function academicExamAutomationJob_(){
 const lock=LockService.getScriptLock();lock.waitLock(30000);requestRows=new Map();
 try{
  if(planReadOnly319_()||!insRelease_().exam_automation||!insRelease_().marks||!insRelease_().exam_results)return;
  const sys={UserID:'SYSTEM',Role:'ADMIN',Permissions_JSON:'{}'},settings=ex3Read_('Settings').filter(x=>x.id.startsWith('automation:'));
  for(const cfg of settings){const session=ex3OpenSession_(cfg.sessionId,false);if(session.status!=='ACTIVE')continue;
   const exams=ex3Read_('Exams').filter(x=>x.sessionId===cfg.sessionId&&x.status==='ACTIVE');
   for(const e of exams){const now=Date.now(),since=Date.parse(e.close)-now;
    if(cfg.deadlineAlerts&&since>0&&since<=cfg.deadlineHours*3600000){const alertId='deadline:'+e.id+':'+e.close,history=ex3Read_('History');if(!history.some(x=>x.id===alertId)){
      // Store the deterministic event before append; repeat runs do not duplicate notifications.
      ex3Write_('History',{id:alertId,action:'DEADLINE_ALERT',actor:'SYSTEM',target:e.id,at:ex3Now_(),updatedAt:ex3Now_()});sheet_('Intelligence_Alerts',HEAD.Intelligence_Alerts).appendRow([new Date(),'ADMIN','EXAM_DEADLINE','INFO',safe_(e.name+' marks deadline approaching'),'FALSE']);}}
    if(cfg.autoPublish&&now>Date.parse(e.close)){
     for(const classId of e.classIds){const sections=[...new Set(ex3Enrollments_(e.sessionId,classId).map(x=>x.section))];
      for(const section of sections){const result=ex3Results_(sys,{examId:e.id,classId,section},'result.publish');if(result.results.length&&result.results.every(r=>r.complete)&&!result.results.every(r=>r.publication)){
       // Never auto-republish a withdrawn/corrected previous version.
       if(!ex3Read_('Publications').some(p=>p.examId===e.id&&p.classId===classId&&p.section===section&&p.status==='WITHDRAWN'))ex3Publish_(sys,{examId:e.id,classId,section,confirm:true,reason:'Configured automation'});
      }}
     }
    }
   }
  }
 }finally{requestRows=null;lock.releaseLock();}
}
function installAcademicExamAutomation_(){const found=ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='academicExamAutomationJob_');if(!found)ScriptApp.newTrigger('academicExamAutomationJob_').timeBased().everyHours(1).create();return 'Academic automation trigger ready';}
// Deliberate migration: initialize additive structures and verify headers. No sample
// subjects, fake student data, passwords or fixed exam configuration are inserted.
function initializeAcademicExamV3_(){
 const lock=LockService.getScriptLock();lock.waitLock(30000);try{EX3_TABLES.forEach(n=>{const s=sheet_(ex3Tab_(n),EX3_HEAD);const actual=s.getRange(1,1,1,EX3_HEAD.length).getDisplayValues()[0];if(actual.join('|')!==EX3_HEAD.join('|'))ex3Fail_('Academic table header conflict: '+n);});return 'Academic exam data structures ready; legacy records untouched';}finally{lock.releaseLock();}
}
function ex3Route_(u,q){
 if(!['ADMIN','TEACHER','EMPLOYEE'].includes(u.Role))ex3Fail_('Staff examination access only');
 const op=String(q.op||'');insExamOperationGate_(u,q);if(op==='meta')return ex3Meta_(u);
 if(!ex3Grant_(u).actions.length)ex3Fail_('Exam Management permission required');
 // Bound sensitive request frequency for authenticated actors. The underlying
 // CacheService is advisory; authorization and record locking never depend on it.
 if(['marksSave','markCorrect','publish','withdraw','grantSave','timetableSave','timetablePublish','timetableGenerate','assessmentSave','paperSave','settingsSave'].includes(op)){
  const key='academic-write:'+u.UserID+':'+Math.floor(Date.now()/60000),cache=CacheService.getScriptCache(),count=Number(cache.get(key)||0);
  if(count>=60)ex3Fail_('Too many examination submissions. Wait one minute.');cache.put(key,String(count+1),90);
 }
 // Separate operation names; identity and role are never read from the request.
 switch(op){
  case 'sessionSave':return ex3SessionSave_(u,q);
  case 'sessionCopy':return ex3SessionCopy_(u,q);
  case 'enroll':return ex3Enroll_(u,q);
  case 'currentRoster':ex3Admin_(u);{const c=ex3Class_(q.classId);return users_().filter(x=>x.Role==='STUDENT'&&x.Active==='TRUE'&&x.Class_Or_Dept===c.Name).map(x=>({id:x.UserID,name:x.FullName}));}
  case 'subjectSave':return ex3SubjectSave_(u,q);
  case 'assignSubject':return ex3Assign_(u,q);
  case 'gradeSave':return ex3GradeSave_(u,q);
  case 'examSave':return ex3ExamSave_(u,q);
  case 'componentSave':return ex3ComponentSave_(u,q);
  case 'roster':return ex3Roster_(u,q);
  case 'marksSave':return ex3SaveMarks_(u,q);
  case 'markCorrect':return ex3Correct_(u,q);
  case 'results':return ex3Results_(u,q);
  case 'reportResults':return ex3Results_(u,q,q.format==='csv'?'report.export':'report.print');
  case 'publish':return ex3Publish_(u,q);
  case 'withdraw':return ex3Withdraw_(u,q);
  case 'annualSave':return ex3AnnualSave_(u,q);
  case 'annualRules':ex3Need_(u,'annual.view',{sessionId:q.sessionId});return ex3Read_('Annual_Rules').filter(x=>x.sessionId===q.sessionId&&ex3Scope_(u,ex3Ctx_(x))).map(ex3Public_);
  case 'annual':return ex3Annual_(u,q);
  case 'roomSave':return ex3RoomSave_(u,q);
  case 'timetableSave':return ex3TTSave_(u,q);
  case 'timetableGenerate':return ex3TTGenerate_(u,q);
  case 'timetableList':return ex3TTList_(u,q);
  case 'substituteOptions':{ex3Need_(u,'timetable.manage',{sessionId:q.sessionId});return ex3Read_('Schedules').filter(r=>r.sessionId===q.sessionId&&r.timetableType!=='SUBSTITUTE'&&r.status==='PUBLISHED'&&ex3Can_(u,'timetable.manage',ex3Ctx_(r))).map(r=>({id:r.id,title:r.title,date:r.date,start:r.start,end:r.end,classId:r.classId,section:r.section,examId:r.examId,subjectId:r.subjectId,roomId:r.roomId}));}
  case 'timetablePublishList':return ex3TTList_(u,q,'timetable.publish');
  case 'timetablePrint':return ex3TTList_(u,q,'timetable.print');
  case 'timetablePublish':return ex3TTPublish_(u,q);
  case 'grantList':return ex3GrantList_(u);
  case 'grantSave':return ex3GrantSave_(u,q);
  case 'syllabusGet':return ex3Syllabus_(u,q);
  case 'syllabusSave':return ex3Syllabus_(u,q,true);
  case 'paperGet':return ex3Paper_(u,q,false);
  case 'paperSave':return ex3Paper_(u,q,true);
  case 'attendanceList':return ex3Attendance_(u,q);
  case 'attendanceSave':return ex3Attendance_(u,q,true);
  case 'categories':return ex3Categories_(u,q);
  case 'categoriesSave':return ex3Categories_(u,q,true);
  case 'assessmentList':return ex3Assessment_(u,q);
  case 'assessmentSave':return ex3Assessment_(u,q,true);
  case 'seatingList':return ex3Seating_(u,q);
  case 'seatingSave':return ex3Seating_(u,q,true);
  case 'printRoster':return ex3PrintRoster_(u,q);
  case 'markPrint':return ex3StudentPrint_(u,q,'marksheet.print');
  case 'markPrintBatch':{const ids=ex3List_(q.studentIds,'student IDs',10);if(!ids.length)ex3Fail_('Select up to ten students');const data=ids.map(studentId=>ex3StudentPrint_(u,{...q,studentId},'marksheet.print'));if(JSON.stringify(data).length>1500000)ex3Fail_('This batch is too large. Print fewer students.');return data;}
  case 'annualPrint':return ex3AnnualPrint_(u,q);
  case 'templatePrint':return ex3TemplatePrint_(u,q);
  case 'admitPrint':return ex3StudentPrint_(u,q,'admit.print');
  case 'dashboard':return ex3Dashboard_(u,q);
  case 'settingsGet':return ex3Settings_(u,q);
  case 'settingsSave':return ex3Settings_(u,q,true);
  case 'history':ex3Admin_(u);return ex3Read_('History').slice(-100).reverse().map(ex3Public_);
  default:ex3Fail_('Unknown examination operation');
 }
}
// Exact supplied progress-report layout is allowed only for configurations that
// actually match its printed term maxima and fixed subject headings. All other
// configurations use the dynamic marksheet. No client-side recalculation.
function ex3TemplatePrint_(u,q){
 const rule=ex3Get_('Annual_Rules',q.ruleId),section=ex3Text_(q.section??'','section',40,false);
 if(rule.mode!=='COMBINED'||rule.exams.length!==3)ex3Fail_('Original template requires a combined three-term annual rule');
 const exams=rule.exams.map(x=>ex3Exam_(x.id)),termMap=new Map(exams.map(e=>[e.templateSlot,e]));
 // The original printed artwork contains a fixed grade legend and DISE code.
 // Never print a contradictory grading scheme on that artwork.
 const requiredLegend=[[0,'E'],[33,'D'],[45,'C'],[60,'B'],[75,'A']];
 const compatible=id=>JSON.stringify(ex3Get_('Grades',id).bands.map(b=>[b.min,b.grade.toUpperCase()]))===JSON.stringify(requiredLegend);
 if(!compatible(rule.gradeId)||exams.some(e=>!compatible(e.gradeId)))ex3Fail_('The original artwork requires the printed A–E grade boundaries; use the dynamic marksheet');
 if(config_().BRAND_PROFILE.custom)ex3Fail_('Original artwork is reserved for the original Gurukul branding; use the dynamic marksheet');
 if(config_().DISE_CODE&&String(config_().DISE_CODE)!=='23450120615')ex3Fail_('DISE differs from original artwork; use the dynamic marksheet');

 if(!['quarterly','halfYearly','annual'].every(t=>termMap.has(t)))ex3Fail_('Map the three examinations to quarterly, half-yearly and annual template slots');
 const sets=['quarterly','halfYearly','annual'].map(term=>ex3StudentPrint_(u,{examId:termMap.get(term).id,classId:rule.classId,section,studentId:q.studentId},'marksheet.print'));
 const subjects=new Map(ex3Read_('Subjects').map(s=>[s.id,s])),slots=['hindi','english','sanskrit','mathematics','science','socialScience','computer','reading'],bands=ex3Get_('Grades',rule.gradeId).bands,terms=['quarterly','halfYearly','annual'],maxima=[50,50,100],rowsOut={};
 function stat(obtained,max){const percentage=obtained/max*100;return {obtained,percentage,grade:ex3Grade_(bands,percentage).grade};}
 for(let i=0;i<3;i++){
  const r=sets[i].result;if(!r.complete||r.absent||r.exempt)ex3Fail_('Original report cannot represent absent/exempt or incomplete results; use dynamic marksheet');
  const seen=new Set();
  for(const sub of r.subjects){const slot=subjects.get(sub.subjectId)?.templateSlot;if(!slot||seen.has(slot)||sub.max!==maxima[i]||!sub.complete||sub.percentage===null)ex3Fail_('Original report subject mapping/maxima do not match; use dynamic marksheet');
   seen.add(slot);(rowsOut[slot]||(rowsOut[slot]={}))[terms[i]]={obtained:sub.obtained,max:sub.max,percentage:sub.percentage,grade:sub.grade};
  }
  if(slots.slice(0,6).some(slot=>!seen.has(slot))||r.max!==maxima[i]*6||Math.abs(r.obtained-slots.slice(0,6).reduce((a,k)=>a+rowsOut[k][terms[i]].obtained,0))>1e-9)ex3Fail_('Original report requires six included core subjects and matching totals');
 }
 const totals={};
 for(const slot of Object.keys(rowsOut)){const d=rowsOut[slot];if(terms.every(t=>d[t]))d.annualResult=stat(terms.reduce((a,t)=>a+d[t].obtained,0),200);}
 for(let i=0;i<3;i++){const r=sets[i].result;totals[terms[i]]={obtained:r.obtained,percentage:r.percentage,grade:r.grade};}
 totals.annualResult=stat(sets.reduce((a,s)=>a+s.result.obtained,0),1200);
 const annual=ex3Annual_(u,{ruleId:rule.id,section}),summary=annual.results.find(r=>r.studentId===q.studentId);if(!summary?.complete)ex3Fail_('Annual result incomplete');
 return {...sets[2],templateRows:rowsOut,templateTotals:totals,annualSummary:{status:summary.status,grade:summary.grade,division:summary.division,rank:summary.rank,percentage:summary.percentage},publicationIds:sets.map(x=>x.publication.id)};
}
function ex3SessionCopy_(u,q){ex3Admin_(u);const source=ex3OpenSession_(q.from,false),target=ex3OpenSession_(q.to);if(source.id===target.id||q.confirm!==true)ex3Fail_('Select different sessions and confirm');
 if(ex3Read_('Exams').some(e=>e.sessionId===target.id)||ex3Read_('Class_Subjects').some(c=>c.sessionId===target.id)||ex3Read_('Grades').some(g=>g.sessionId===target.id))ex3Fail_('Target session already has configuration');
 const assignments=ex3Read_('Class_Subjects').filter(c=>c.sessionId===source.id&&c.active).map(c=>({...ex3Public_(c),id:JSON.stringify([target.id,c.classId,c.section,c.subjectId]),sessionId:target.id,updatedAt:ex3Now_()}));
 const grades=ex3Read_('Grades').filter(g=>g.sessionId===source.id).map(g=>({...ex3Public_(g),id:ex3Id_(),sessionId:target.id,createdAt:ex3Now_(),updatedAt:ex3Now_()}));
 ex3Append_('Class_Subjects',assignments);ex3Append_('Grades',grades);ex3Audit_(u,'SESSION_COPY',target.id,'',null,{from:source.id,assignments:assignments.length,grades:grades.length});return {assignments:assignments.length,grades:grades.length};
}
function ex3Paper_(u,q,write=false){
 const e=ex3Exam_(q.examId,write),ctx={sessionId:e.sessionId,examId:e.id,classId:q.classId,section:q.section||'',subjectId:q.subjectId};if(!e.classIds.includes(ctx.classId)||!ex3Components_(e.id,ctx.classId,ctx.section).some(c=>c.subjectId===ctx.subjectId))ex3Fail_('Subject outside examination');
 ex3Need_(u,write?'paper.manage':'paper.view',ctx);const id=JSON.stringify([e.id,q.classId,ctx.section,q.subjectId]),old=ex3Read_('Papers').find(x=>x.id===id);
 if(!write){if(!old)return null;if(u.Role!=='ADMIN'&&!ex3Can_(u,'paper.manage',ctx)&&Date.now()<Date.parse(old.releaseAt))ex3Fail_('Question paper is not released');return ex3Public_(old);}
 if(old&&ex3Read_('Marks').some(m=>m.examId===e.id&&m.classId===ctx.classId&&m.subjectId===ctx.subjectId))ex3Fail_('Preserve historical question paper after examination');
 const r={...old,id,...ctx,text:ex3Text_(q.text,'private question paper',20000),releaseAt:ex3Timestamp_(q.releaseAt,'release time'),updatedAt:ex3Now_(),actor:u.UserID};ex3Write_('Papers',r);ex3Audit_(u,'PAPER_SAVE',r.id);return {saved:true};
}
function ex3PrintRoster_(u,q){const e=ex3Exam_(q.examId),section=ex3Text_(q.section??'','section',40,false),action=q.kind==='admit'?'admit.print':'marksheet.print';
 const ctx={sessionId:e.sessionId,examId:e.id,classId:q.classId,section};if(!e.classIds.includes(q.classId))ex3Fail_('Class outside exam');ex3Need_(u,action,ctx);ex3Components_(e.id,q.classId,section).forEach(c=>ex3Need_(u,action,{...ctx,subjectId:c.subjectId}));
 const names=new Map(users_().map(x=>[x.UserID,x.FullName])),pubs=new Set(ex3Read_('Publications').filter(x=>x.examId===e.id&&x.classId===q.classId&&x.section===section&&x.status==='PUBLISHED').map(x=>x.studentId));
 return ex3Enrollments_(e.sessionId,q.classId,section).filter(r=>action==='admit.print'||pubs.has(r.studentId)).map(r=>({id:r.studentId,name:names.get(r.studentId)||'Student',roll:r.roll}));
}

function ex3AnnualPrint_(u,q){
 const rule=ex3Get_('Annual_Rules',q.ruleId),section=ex3Text_(q.section??'','section',40,false);
 const all=ex3Annual_(u,{ruleId:rule.id,section}),summary=all.results.find(x=>x.studentId===q.studentId);
 if(!summary?.complete)ex3Fail_('Annual result is incomplete');
 const terms=rule.exams.map(x=>ex3StudentPrint_(u,{examId:x.id,classId:rule.classId,section,studentId:q.studentId},'marksheet.print'));
 const last=terms[terms.length-1];return {student:last.student,school:last.school,rule:{id:rule.id,name:rule.name,mode:rule.mode},summary,terms:terms.map((t,i)=>({name:t.exam.name,obtained:t.result.obtained,max:t.result.max,percentage:t.result.percentage,grade:t.result.grade,status:t.result.status,publication:t.publication,weight:rule.exams[i].weight})),assessments:last.assessments,attendance:last.attendance};
}
