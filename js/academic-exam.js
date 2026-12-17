import {api,withBusy} from './api.js?v=3.0';
import {platformCall} from './web.js?v=3.0';
import {parseDelimited,readWorkbook} from './spreadsheet.js?v=3.0';

const $=id=>document.getElementById(id),root=$('examContent'),menu=$('examMenu'),message=$('examMessage');
const LABEL={dashboard:'Examination Dashboard',sessions:'Academic Sessions',subjects:'Subject Management',classes:'Class-wise Subjects',exams:'Examination Management',syllabus:'Examination Syllabus',timetable:'Timetable Management',attendance:'Examination Attendance',marks:'Marks Management',grading:'Grading System',assessments:'Co-Scholastic Assessment',results:'Result Management',annual:'Annual Result Management',supplementary:'Supplementary Examination',merit:'Merit List and Ranking',admit:'Admit Card Generation',seating:'Seating Arrangement',invigilation:'Invigilation Management',marksheet:'Marksheet Generation',reports:'Printing and Reports',intelligence:'Academic Intelligence',permissions:'Teacher and Employee Permissions',automation:'Automation Settings',history:'Examination History'};
let meta=null,active='',dirty=false,loadSeq=0,loading=null,selected={sessionId:'',examId:'',classId:'',section:''};
const can=a=>meta?.actions.includes(a),admin=()=>can('permission.manage');
function h(tag,txt='',attrs={}){const e=document.createElement(tag);if(txt!==''&&txt!=null)e.textContent=String(txt);for(const [k,v] of Object.entries(attrs)){if(k==='class')e.className=v;else if(k==='type')e.type=v;else e.setAttribute(k,v);}return e;}
const button=(text,fn,secondary=false)=>{const b=h('button',text,{type:'button',class:secondary?'secondary':''});b.onclick=()=>run(fn);return b;};
const say=(s,error=false)=>{message.textContent=s||'';message.classList.toggle('error',error);const d=[...document.querySelectorAll('.exam-dialog[open]')].pop();const m=d?.querySelector('.exam-dialog-message');if(m){m.textContent=s||'';m.classList.toggle('error',error);}};
async function run(fn){try{say('');await fn();}catch(e){say(e.message||String(e),true);}}
const call=(op,body={})=>api('exam',{op,...body},{fresh:true});
const uuid=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
const ctx=()=>({...selected});
const req=(kind)=>{if(!selected[kind])throw Error('Select '+({'sessionId':'academic session','examId':'examination','classId':'class'}[kind]||kind));};
const name=(kind,id)=>meta?.[kind]?.find(x=>x.id===id)?.name||id||'—';
const choices=(arr,key='name')=>arr.map(x=>({value:x.id,label:x[key]||x.id}));
const opts=(select,items,value,placeholder='Select…')=>{select.replaceChildren(new Option(placeholder,''),...items.map(x=>new Option(x.label,x.value)));if(items.some(x=>x.value===value))select.value=value;else select.value='';};
function group(text){const s=h('section','',{class:'exam-box'});s.append(h('h3',text));root.append(s);return s;}
function p(container,text){container.append(h('p',text,{class:'exam-note'}));}
function table(container,columns,rows){const box=h('div','',{class:'exam-table-scroll'}),t=h('table','',{class:'exam-table'}),head=h('thead'),hr=h('tr');columns.forEach(c=>hr.append(h('th',c)));head.append(hr);t.append(head);const body=h('tbody');rows.forEach(row=>{const tr=h('tr');row.forEach(v=>{const td=h('td');if(v instanceof Node)td.append(v);else td.textContent=v===null||v===undefined?'—':String(v);tr.append(td);});body.append(tr);});t.append(body);box.append(t);container.append(box);if(!rows.length)p(container,'No records yet.');return t;}
const fmt=v=>v===null||v===undefined?'—':typeof v==='number'?String(Math.round(v*100)/100):String(v);
const f=(key,label,type='text',value='',options=[],extra={})=>({key,label,type,value,options,...extra});
const sel=(k,l,list,v='',extra={})=>f(k,l,'select',v,list,extra);
const chk=(k,l,v=false)=>f(k,l,'checkbox',v);
const dt=(k,l,v='')=>f(k,l,'datetime-local',v);
const txt=(k,l,v='',extra={})=>f(k,l,'textarea',v,[],extra);
function form(container,fields,onSave,title='Save'){
 const form=h('form','',{class:'exam-form'}),controls={};
 for(const field of fields){const label=h('label',field.label),input=field.type==='select'||field.type==='multi'?h('select'):field.type==='textarea'?h('textarea'):h('input','',{type:field.type});
  if(field.type==='select'||field.type==='multi'){if(field.type==='multi'){input.multiple=true;input.size=Math.min(6,Math.max(2,field.options.length));input.replaceChildren(...field.options.map(o=>new Option(o.label,o.value)));const v=Array.isArray(field.value)?field.value:[];[...input.options].forEach(o=>o.selected=v.includes(o.value));}else opts(input,field.options,field.value);}
  else if(field.type==='checkbox')input.checked=!!field.value;else input.value=field.value??'';
  if(field.required!==false&&field.type!=='checkbox')input.required=true;
  if(field.type==='number'){input.step=field.step||'any';if(field.min!==undefined)input.min=field.min;if(field.max!==undefined)input.max=field.max;}
  if(field.type==='textarea')input.rows=field.rows||3;
  label.append(input);controls[field.key]=input;form.append(label);
 }
 const save=h('button',title,{type:'submit'});form.append(save);
 form.onsubmit=e=>{e.preventDefault();if(save.disabled)return;run(async()=>{save.disabled=true;try{const o={};for(const field of fields){const c=controls[field.key];o[field.key]=field.type==='checkbox'?c.checked:field.type==='multi'?[...c.selectedOptions].map(x=>x.value):c.value;}await onSave(o,form,controls);}finally{save.disabled=false;}});};
 container.append(form);return {form,controls};
}
function notify(text){say(text);}
function confirmMsg(text){return window.confirm(text);}
function iso(v){return v?new Date(v).toISOString():'';}
function fromIso(v){if(!v)return '';const d=new Date(v),local=new Date(d.getTime()-d.getTimezoneOffset()*60000);return local.toISOString().slice(0,16);}
function confirmReason(o,text){if(!o.reason?.trim())throw Error('Enter a reason');if(!confirmMsg(text))throw Error('Cancelled');return {...o,confirm:true};}
function makeDialog(title,build){const d=h('dialog','',{class:'exam-dialog'}),head=h('div','',{class:'exam-dialog-head'});head.append(h('h3',title),button('Close',()=>d.close(),true));d.append(head,h('p','',{class:'exam-dialog-message','role':'status'}));document.body.append(d);d.onclose=()=>d.remove();build(d);d.showModal();}
async function refreshMeta(){meta=await call('meta');if(!meta.tabs.length){menu.replaceChildren();root.replaceChildren();say('No authorized exam features.');return;}refreshFilters();renderMenu();}
function refreshFilters(){
 const session=$('examSession'),exam=$('examExam'),cls=$('examClass'),section=$('examSection');
 opts(session,choices(meta.sessions),selected.sessionId,'Academic session');
 if(!session.value&&meta.sessions.length===1)session.value=meta.sessions[0].id;selected.sessionId=session.value;
 const exams=meta.exams.filter(e=>!selected.sessionId||e.sessionId===selected.sessionId);
 opts(exam,choices(exams),selected.examId,'Examination');selected.examId=exam.value;
 const ex=exams.find(e=>e.id===selected.examId),classes=meta.classes.filter(c=>!ex||ex.classIds.includes(c.id));
 opts(cls,choices(classes),selected.classId,'Class');selected.classId=cls.value;
 section.replaceChildren(new Option('No section',''),...meta.sections.filter(Boolean).map(s=>new Option(s,s)));section.value=meta.sections.includes(selected.section)?selected.section:'';selected.section=section.value;
}
for(const [key,id] of Object.entries({sessionId:'examSession',examId:'examExam',classId:'examClass',section:'examSection'})){
 $(id).onchange=()=>{if(dirty&&!confirmMsg('Discard unsaved marks?')){$(id).value=selected[key];return;}dirty=false;selected[key]=$(id).value;if(key==='sessionId'){selected.examId='';selected.classId='';}if(key==='examId')selected.classId='';refreshFilters();run(renderTab);};
}
function renderMenu(){menu.replaceChildren(...meta.tabs.map(k=>{const b=button(LABEL[k]||k,()=>selectTab(k),true);b.setAttribute('aria-pressed',String(k===active));return b;}));}
async function selectTab(k){if(dirty&&!confirmMsg('Discard unsaved marks?'))return;dirty=false;active=k;renderMenu();await renderTab();}
async function reloadAfter(text){await refreshMeta();await renderTab();notify(text);}
async function open(){if(loading)return loading;loading=run(async()=>{await refreshMeta();if(!meta.tabs.length)return;if(!meta.tabs.includes(active))active=meta.tabs[0];renderMenu();await renderTab();}).finally(()=>loading=null);return loading;}
$('examRefresh').onclick=()=>{if(dirty&&!confirmMsg('Discard unsaved marks?'))return;dirty=false;open();};
document.addEventListener('click',e=>{if(dirty&&!$('examPanel').hidden&&(e.target.closest?.('[data-tab]:not([data-tab="exam"])')||e.target.closest?.('#backPage'))){if(!confirmMsg('Discard unsaved marks?')){e.preventDefault();e.stopImmediatePropagation();return;}dirty=false;}},true);
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-tab="exam"]');if(b&&!b.hidden)queueMicrotask(open);});
addEventListener('portalnavigate',e=>{if(e.detail==='exam')queueMicrotask(open);});
addEventListener('navigationaccess',e=>{if(!e.detail.exam){meta=null;root.replaceChildren();menu.replaceChildren();dirty=false;}else if(!meta&&!$('examPanel').hidden)open();});
let previousGrant=null;addEventListener('snapshotrefresh',e=>{if(e.detail.role==='ADMIN')return;const grant=e.detail.permissions?.examGrant,signature=JSON.stringify(grant||null);if(!grant?.enabled){meta=null;root.replaceChildren();menu.replaceChildren();dirty=false;}else if(previousGrant!==null&&previousGrant!==signature){meta=null;root.replaceChildren();menu.replaceChildren();dirty=false;say('Examination permissions changed. Reload the authorized workspace.');if(!$('examPanel').hidden)open();}previousGrant=signature;});
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
function sessionFields(old={}){return [f('name','Academic session','text',old.name||''),f('start','Start date','date',old.start||''),f('end','End date','date',old.end||''),sel('status','Status',['ACTIVE','CLOSED','ARCHIVED'].map(x=>({value:x,label:x})),old.status||'ACTIVE'),txt('reason','Reason for changing existing session','',{required:false})];}
function subjectFields(old={}){return [f('code','Subject code','text',old.code||''),f('name','Subject name','text',old.name||''),f('hindi','Hindi name','text',old.hindi||'',[],{required:false}),f('category','Category','text',old.category||'General'),f('order','Display order','number',old.order??0),sel('templateSlot','Official report subject slot',['hindi','english','sanskrit','mathematics','science','socialScience','computer','reading'].map(x=>({value:x,label:x})),old.templateSlot||'',{required:false}),chk('active','Active',old.active!==false)];}
function examFields(old={}){return [f('name','Exam name','text',old.name||''),f('type','Examination type','text',old.type||''),f('classIds','Applicable classes','multi',old.classIds||[],choices(meta.classes.filter(x=>x.active))),sel('gradeId','Grading rule version',choices(meta.grades.filter(g=>g.sessionId===selected.sessionId)),old.gradeId||''),f('start','Exam start','date',old.start||''),f('end','Exam end','date',old.end||''),dt('open','Marks entry opens',fromIso(old.open)),dt('close','Marks entry closes',fromIso(old.close)),f('overallPass','Minimum overall percentage','number',old.overallPass??0,[],{min:0,max:100}),sel('absentPolicy','Absent calculation',[{value:'FAIL',label:'Count as zero and fail compulsory component'},{value:'EXCLUDE',label:'Exclude from total'}],old.absentPolicy||'FAIL'),chk('allowExempt','Allow exempt status',!!old.allowExempt),sel('templateSlot','Official marksheet term',['quarterly','halfYearly','annual','supplementary'].map(x=>({value:x,label:x})),old.templateSlot||'',{required:false}),txt('instructions','Instructions',old.instructions||'',{required:false}),sel('status','Status',['ACTIVE','CANCELLED','ARCHIVED'].map(x=>({value:x,label:x})),old.status||'ACTIVE'),txt('reason','Reason if cancelling or archiving','',{required:false})];}
function editSession(old={}){makeDialog(old.id?'Update session':'New session',d=>form(d,sessionFields(old),async o=>{if(old.id&&!confirmMsg('Confirm session update?'))return;await call('sessionSave',{...o,id:old.id,confirm:!!old.id});d.close();await reloadAfter('Academic session saved.');}));}
function editSubject(old={}){makeDialog(old.id?'Update subject':'Add subject',d=>form(d,subjectFields(old),async o=>{await call('subjectSave',{...o,id:old.id});d.close();await reloadAfter('Subject saved.');}));}
function editExam(old={}){req('sessionId');let fields=examFields(old);
 if(!admin()){fields=fields.filter(f=>!['gradeId','overallPass','absentPolicy','allowExempt','templateSlot','status'].includes(f.key));
  if(old.id)fields=fields.filter(f=>!['open','close','type','classIds'].includes(f.key)).map(f=>f.key==='reason'?txt('reason','Reason for schedule revision',''):f);
  else{fields=fields.filter(f=>f.key!=='reason');fields.unshift(sel('ruleSourceId','Use administrator exam policy',choices(meta.exams.filter(e=>e.sessionId===selected.sessionId&&e.policyOwner==='ADMIN'))));}
 }
 makeDialog(old.id?'Update examination':'Create examination',d=>form(d,fields,async o=>{if(!admin()&&old.id){o=confirmReason(o,'Confirm examination revision?');o.classIds=old.classIds;}else if(o.status&&o.status!=='ACTIVE'||admin()&&old.id&&o.reason?.trim())o=confirmReason(o,'Confirm examination change?');await call('examSave',{...o,id:old.id,sessionId:selected.sessionId,open:iso(o.open),close:iso(o.close)});d.close();await reloadAfter('Examination saved.');}));}
function editComponent(old={}){req('examId');req('classId');const assignments=meta.classSubjects.filter(x=>x.active&&x.classId===selected.classId&&x.sessionId===selected.sessionId&&(!x.section||x.section===selected.section));makeDialog('Marking component',d=>form(d,[sel('subjectId','Assigned subject',choices(meta.subjects.filter(s=>assignments.some(a=>a.subjectId===s.id))),old.subjectId||''),f('name','Component name','text',old.name||''),f('max','Maximum marks','number',old.max??100,[],{min:.01}),f('pass','Passing marks','number',old.pass??33,[],{min:0}),f('decimals','Allowed decimal places','number',old.decimals??0,[],{min:0,max:3,step:'1'}),chk('includeTotal','Include in overall total',old.includeTotal!==false)],async o=>{await call('componentSave',{...o,id:old.id,examId:selected.examId,classId:selected.classId,section:selected.section});d.close();await reloadAfter('Marking component saved.');}));}
function rosterFields(container,filter,fn){req('examId');req('classId');const comps=meta.components.filter(c=>c.examId===selected.examId&&c.classId===selected.classId&&(!c.section||c.section===selected.section)&&filter(c));const choicesC=comps.map(c=>({value:c.id,label:name('subjects',c.subjectId)+' — '+c.name+' ('+c.max+')'}));form(container,[sel('componentId','Subject and component',choicesC)],o=>fn(o.componentId), 'Load students');}
function contextSubjects(){return [...new Set(meta.components.filter(c=>c.examId===selected.examId&&c.classId===selected.classId&&(!c.section||c.section===selected.section)).map(c=>c.subjectId))].map(id=>({value:id,label:name('subjects',id)}));}
function download(text,filename){const blob=new Blob([text],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=h('a','');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
const csvCell=v=>'"'+String(v??'').replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';
function downloadRows(headers,rows,filename){download([headers,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n'),filename);}
async function marksPanel(box,componentId){
 const d=await call('roster',{componentId,section:selected.section});box.querySelector('.exam-mark-area')?.remove();const area=h('div','',{class:'exam-mark-area'});box.append(area);
 p(area,d.exam.name+' · '+name('subjects',d.component.subjectId)+' / '+d.component.name+' · Maximum '+d.component.max+' · Passing '+d.component.pass);
 if(!d.canEnter)p(area,'Entry is read-only or outside the configured window.');
 const search=h('input','',{type:'search',placeholder:'Search student'}),only=h('label','Pending only'),check=h('input','',{type:'checkbox'});check.checked=true;only.append(check);area.append(search,only);
 const rowEls=[],state=new Map(),pending=d.students.filter(s=>!s.locked),savedRows=d.students.filter(s=>s.locked);let submissionId=uuid();
 const grade=p=>[...d.grades].reverse().find(b=>p>=b.min)?.grade||'';
 const tRows=d.students.map(s=>{
  if(s.locked)return [s.roll,s.name,s.deleted?'Correction required':s.mark?.status||'Locked',s.mark?.obtained,'—','—','Permanently locked'];
  if(!d.canEnter)return [s.roll,s.name,'Pending','—','—','—','Read only'];
  const status=h('select');status.replaceChildren(new Option('Present','PRESENT'),new Option('Absent','ABSENT'),...(d.exam.allowExempt?[new Option('Exempt','EXEMPT')]:[]));
  const input=h('input','',{type:'number',min:'0',max:String(d.component.max),step:String(10**-d.component.decimals),'aria-label':'Marks for '+s.name});input.inputMode='decimal';
  const pct=h('span','—'),g=h('span','—'),badge=h('span','Pending',{class:'exam-badge'});
  function update(){if(status.value!=='PRESENT'){input.value='';input.disabled=true;pct.textContent=g.textContent='—';badge.textContent=status.value;}else{input.disabled=false;const n=input.value===''?NaN:Number(input.value);pct.textContent=Number.isFinite(n)&&n>=0&&n<=d.component.max?fmt(n/d.component.max*100)+'%':'—';g.textContent=pct.textContent==='—'?'—':grade(n/d.component.max*100);badge.textContent=Number.isFinite(n)?n>=d.component.pass?'Draft pass':'Draft fail':'Pending';}state.set(s.id,{studentId:s.id,marks:input.value===''?null:Number(input.value),status:status.value});dirty=true;submissionId=uuid();}
  input.oninput=update;status.onchange=update;rowEls.push({s,input,status,update});return [s.roll,s.name,status,input,pct,g,badge];
 });
 const t=table(area,['Roll','Student','Status','Obtained','Percentage','Grade','Record'],tRows);
 function filter(){const q=search.value.toLowerCase();[...t.tBodies[0].rows].forEach((r,i)=>{const s=d.students[i];r.hidden=(!s.name.toLowerCase().includes(q)&&!String(s.roll).includes(q))||(check.checked&&s.locked);});}search.oninput=check.onchange=filter;filter();
 for(let i=0;i<rowEls.length;i++)rowEls[i].input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();rowEls.slice(i+1).find(r=>!r.input.disabled)?.input.focus();}});
 if(d.canEnter&&pending.length){
  const actions=h('div','',{class:'exam-actions'}),upload=h('input','',{type:'file',accept:'.csv,.tsv,.xlsx'});upload.hidden=true;
  actions.append(button('Download CSV template',()=>downloadRows(['StudentID','ObtainedMarks','Status'],pending.map(s=>[s.id,'','PRESENT']),'marks-template.csv'),true),button('Import CSV / Excel',()=>upload.click(),true),upload);
  upload.onchange=()=>run(async()=>{const file=upload.files[0];if(!file)return;try{const rows=/\.xlsx$/i.test(file.name)?await readWorkbook(file):parseDelimited(await file.text());const seen=new Set(),changes=[];
   for(const r of rows){const id=String(r.StudentID??r.studentId??'').trim(),row=rowEls.find(x=>x.s.id===id),status=String(r.Status||'PRESENT').toUpperCase(),raw=r.ObtainedMarks??r.marks??'';
    if(!row||seen.has(id)||!['PRESENT','ABSENT','EXEMPT'].includes(status)||status==='EXEMPT'&&!d.exam.allowExempt)throw Error('Invalid, duplicate, unauthorized or locked student in import: '+id);
    if(status==='PRESENT'&&(raw===''||!Number.isFinite(Number(raw))||Number(raw)<0||Number(raw)>d.component.max))throw Error('Invalid obtained marks for '+id);if(status!=='PRESENT'&&raw!=='')throw Error('Absent/exempt record contains marks');seen.add(id);changes.push({row,status,raw});}
   for(const {row,status,raw} of changes){row.status.value=status;row.input.value=raw;row.update();}notify(changes.length+' draft rows imported. Review before finalizing.');}finally{upload.value='';}});
  actions.append(button('Preview and final submit',async()=>{const batch=[...state.values()].filter(m=>m.status!=='PRESENT'||m.marks!==null);if(!batch.length)throw Error('Enter marks first');for(const m of batch){const row=rowEls.find(r=>r.s.id===m.studentId);if(m.status==='PRESENT'&&(!row.input.checkValidity()||m.marks===null))throw Error('Invalid marks: '+row.s.name);}
   makeDialog('Review final marks',dialog=>{p(dialog,'Once submitted, records are permanently locked. Only an administrator can correct or delete them. No approval is required.');table(dialog,['Student','Status','Obtained'],batch.map(m=>[rowEls.find(r=>r.s.id===m.studentId).s.name,m.status,fmt(m.marks)]));const b=button('Confirm and permanently lock',async()=>{b.disabled=true;try{const result=await call('marksSave',{componentId,section:selected.section,submissionId,marks:batch,confirm:true});dirty=false;dialog.close();notify(result.saved+' marks permanently locked.');await marksPanel(box,componentId);}finally{b.disabled=false;}});dialog.append(b);});}));
  area.append(actions);
 }
 p(area,savedRows.length+' locked · '+pending.length+' pending');dirty=false;
}
async function resultsPanel(box,mode='results'){
 req('examId');req('classId');const op=mode==='reports'?'reportResults':'results',d=await call(op,{...ctx(),...(mode==='reports'?{format:can('report.export')?'csv':'print'}:{})});
 const list=d.results,tableRows=list.map(r=>{
  const action=h('div','',{class:'exam-small-actions'});
  if(mode!=='merit'&&can('result.view'))action.append(button('Details',()=>makeDialog(r.name,dialog=>{table(dialog,['Subject','Obtained / Max','%','Grade','Status'],r.subjects.map(s=>[s.name,fmt(s.obtained)+' / '+fmt(s.max),fmt(s.percentage),s.grade,s.passing]));if(admin())for(const s of r.subjects)for(const m of s.components){if(!m.markId)continue;dialog.append(button('Correct '+s.name+' · '+m.name,()=>correction(m,s.name,r.name,()=>{dialog.close();renderTab();}),true));}}),true));
  if(admin()&&r.publication)action.append(button('Withdraw',async()=>{const reason=prompt('Reason for withdrawal');if(!reason)return;await call('withdraw',{id:r.publication.id,reason,confirm:confirmMsg('Withdraw this published result?')});await renderTab();},true));
  if(can('marksheet.print')&&r.publication)action.append(button('Print marksheet',()=>printStudent(r.studentId,'markPrint'),true));
  return [r.roll,r.name,fmt(r.obtained),fmt(r.max),fmt(r.percentage),r.grade||'—',r.status,r.rank??'—',r.publication?'Published':'Unpublished',action];
 });
 table(box,['Roll','Student','Obtained','Maximum','%','Grade','Result','Rank','Publication','Actions'],tableRows);
 p(box,d.completeCount+' / '+list.length+' complete');
 if(mode==='results'&&can('result.publish'))box.append(button('Publish complete class',async()=>{if(!confirmMsg('Publish complete results for selected class/section?'))return;const r=await call('publish',{...ctx(),confirm:true});await renderTab();notify(r.published+' published; '+r.alreadyPublished+' already published.');}));
 if(mode==='reports'&&can('report.export'))box.append(button('Export authorized CSV',()=>downloadRows(['Roll','Student','Obtained','Maximum','Percentage','Grade','Status','Rank'],list.map(r=>[r.roll,r.name,r.obtained,r.max,r.percentage,r.grade,r.status,r.rank]),'exam-results.csv')));
 if(mode==='reports'&&can('report.print'))box.append(button('Print tabulation',async()=>{const data=await call('reportResults',{...ctx(),format:'print'});await printTable('Examination tabulation', ['Roll','Student','Obtained','Maximum','Percentage','Grade','Status','Rank'],data.results.map(r=>[r.roll,r.name,fmt(r.obtained),fmt(r.max),fmt(r.percentage),r.grade,r.status,r.rank]));}));
}
function correction(m,subject,student,done){makeDialog('Administrator correction',d=>{p(d,student+' · '+subject+' · Previous: '+fmt(m.obtained)+' / '+m.max+' · Version '+m.version);form(d,[sel('status','Status',['PRESENT','ABSENT','EXEMPT'].map(x=>({value:x,label:x})),m.status==='PENDING'?'PRESENT':m.status),f('marks','Corrected obtained marks','number',m.obtained??'',[],{required:false,min:0,max:m.max}),chk('remove','Audited soft deletion',false),txt('reason','Mandatory correction reason')],async o=>{o=confirmReason(o,'Confirm correction and withdraw affected published results?');await call('markCorrect',{...o,id:m.markId,version:m.version,marks:o.status==='PRESENT'&&o.marks!==''?Number(o.marks):null});d.close();await done();notify('Correction committed; affected results must be republished.');});});}
async function printStudent(studentId,op){const data=await call(op,{...ctx(),studentId});const mod=await import('./academic-exam-print.js?v=3.0');const html=op==='admitPrint'?mod.admitHTML(data):mod.marksheetHTML(data);await platformCall('print',[html,op==='admitPrint'?'exam-report':'marksheet'],120000);}
async function printTable(title,headers,rows){const mod=await import('./academic-exam-print.js?v=3.0');await platformCall('print',[mod.tableHTML(meta.school,title,headers,rows),'exam-report'],120000);}
function showTTForm(box,old={}){if(!selected.sessionId)throw Error('Choose session');const staff=choices(meta.staff),rooms=choices(meta.rooms.filter(r=>r.active));
 form(box,[sel('timetableType','Timetable type',['CLASS','EXAM','TEACHER','EMPLOYEE_DUTY','PRACTICAL','INVIGILATION','SUBSTITUTE','EXTRA_CLASS','SPECIAL_EVENT','CUSTOM'].map(x=>({value:x,label:x})),old.timetableType||'EXAM'),f('title','Title','text',old.title||''),sel('classId','Class',choices(meta.classes),old.classId||selected.classId,{required:false}),f('section','Section','text',old.section??selected.section,[],{required:false}),sel('subjectId','Subject',choices(meta.subjects),old.subjectId||'',{required:false}),sel('examId','Exam',choices(meta.exams.filter(e=>e.sessionId===selected.sessionId)),old.examId||selected.examId,{required:false}),f('date','Date','date',old.date||''),f('start','Start','time',old.start||''),f('end','End','time',old.end||''),sel('staffId','Staff',staff,old.staffId||'',{required:false}),sel('roomId','Room',rooms,old.roomId||'',{required:false}),f('originalId','Original schedule ID for substitute','text',old.originalId||'',[],{required:false}),txt('reason','Reason when rescheduling','',{required:!!old.id})],async o=>{if(old.id)o=confirmReason(o,'Reschedule this timetable entry?');await call('timetableSave',{...o,id:old.id,sessionId:selected.sessionId});await renderTab();notify('Timetable saved as draft.');},old.id?'Save revised schedule':'Save draft');}
async function timetablePanel(box){
 req('sessionId');if(can('timetable.view')||can('timetable.publish')){
  const list=await call(can('timetable.view')?'timetableList':'timetablePublishList',{sessionId:selected.sessionId,...(active==='invigilation'?{timetableType:'INVIGILATION'}:{})});
  table(box,['Date','Time','Title','Class','Staff','Room','Status','Actions'],list.map(r=>{const a=h('div','',{class:'exam-small-actions'});
   if(can('timetable.manage'))a.append(button('Revise',()=>makeDialog('Revise schedule',d=>showTTForm(d,r)),true));
   if(can('timetable.publish')&&r.status==='DRAFT')a.append(button('Publish',async()=>{if(!confirmMsg('Publish this schedule?'))return;await call('timetablePublish',{id:r.id,confirm:true});await renderTab();},true));
   return [r.date,r.start+'–'+r.end,r.title,name('classes',r.classId),name('staff',r.staffId),name('rooms',r.roomId),r.status,a];}));
  }
 if(can('timetable.print'))box.append(button('Print authorized timetable',async()=>{const r=await call('timetablePrint',{sessionId:selected.sessionId,...(active==='invigilation'?{timetableType:'INVIGILATION'}:{})});await printTable('Timetable',['Date','Time','Title','Class','Staff','Room','Status'],r.map(x=>[x.date,x.start+'–'+x.end,x.title,name('classes',x.classId),name('staff',x.staffId),name('rooms',x.roomId),x.status]));},true));
 if(can('timetable.manage')){
  box.append(button('New timetable entry',()=>makeDialog('Schedule entry',d=>showTTForm(d))));
  if(selected.examId&&selected.classId)box.append(button('Auto-generate exam timetable',()=>makeDialog('Generate timetable',d=>form(d,[f('start','First period','time','10:00'),f('end','Last period ends','time','16:00'),f('duration','Exam duration (minutes)','number',90),f('gap','Break between exams (minutes)','number',15),f('dailyLimit','Daily limit','number',3),f('days','Working weekdays','multi',['1','2','3','4','5','6'],['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((x,i)=>({value:String(i),label:x}))),sel('staffId','Staff',choices(meta.staff),'',{required:false}),sel('roomId','Room',choices(meta.rooms.filter(x=>x.active)),'',{required:false})],async o=>{const result=await call('timetableGenerate',{...ctx(),...o,confirm:false});const preview=h('div');d.append(preview);table(preview,['Date','Start','End','Subject'],result.planned.map(r=>[r.date,r.start,r.end,name('subjects',r.subjectId)]));if(result.unresolved.length){table(preview,['Unscheduled subject','Conflicts'],result.unresolved.map(x=>[x.name,x.reasons.join('; ')]));p(preview,'No partial schedule saved. Adjust rules and retry.');return;}preview.append(button('Confirm generated timetable',async()=>{if(!confirmMsg('Revalidate and save the conflict-free timetable?'))return;const saved=await call('timetableGenerate',{...ctx(),...o,confirm:true});if(saved.unresolved.length)throw Error('Conflict appeared; generate again');d.close();await renderTab();notify(saved.saved+' draft schedules saved');}));},'Preview generation'))));
  if(admin())box.append(button('Manage rooms',()=>makeDialog('Room management',d=>{table(d,['Room','Capacity','Type'],meta.rooms.map(r=>[r.name,r.capacity,r.type]));form(d,[f('name','Room name'),f('capacity','Capacity','number',30),f('type','Room type','text','Classroom'),chk('active','Active',true)],async o=>{await call('roomSave',o);d.close();await reloadAfter('Room saved.');});}),true));
 }
}
async function renderTab(){
 const seq=++loadSeq;root.replaceChildren();if(!meta||!meta.tabs.includes(active))return;
 const box=group(LABEL[active]);
 function still(){return seq===loadSeq&&box.isConnected;}
 switch(active){
  case 'dashboard':case 'intelligence':{
   req('sessionId');if(can('dashboard.view')){const d=await call('dashboard',{sessionId:selected.sessionId});if(!still())return;
    const grid=h('div','',{class:'exam-metrics'});for(const [k,l] of Object.entries({exams:'Examinations',upcoming:'Upcoming',conducted:'Conducted',students:'Enrolled students',expected:'Expected marks',saved:'Final marks',pending:'Pending marks',absent:'Absent entries',published:'Published results',passPercentage:'Published pass %'})){const card=h('div','',{class:'exam-metric'});card.append(h('strong',fmt(d[k])),h('span',l));grid.append(card);}box.append(grid);const progress=h('progress');progress.max=Math.max(1,d.expected);progress.value=Math.min(progress.max,d.saved);box.append(progress);p(box,d.saved+' / '+d.expected+' configured component marks locked.');
   }else if(can('result.view')){p(box,'Select examination and class for scoped academic performance.');await resultsPanel(box,'merit');}break;
  }
  case 'sessions':{
   box.append(button('New academic session',()=>editSession()));table(box,['Academic session','Start','End','Status','Action'],meta.sessions.map(s=>[s.name,s.start,s.end,s.status,button('Edit',()=>editSession(s),true)]));
   if(meta.sessions.length>1)form(box,[sel('from','Copy configuration from',choices(meta.sessions)),sel('to','Copy to empty active session',choices(meta.sessions))],async o=>{if(!confirmMsg('Copy subjects and versioned grading rules into target session?'))return;const r=await call('sessionCopy',{...o,confirm:true});await reloadAfter(r.assignments+' assignments and '+r.grades+' grading versions copied.');},'Copy configuration');
   break;
  }
  case 'subjects':box.append(button('Add subject',()=>editSubject()));table(box,['Code','Subject','Hindi','Template slot','Active','Action'],meta.subjects.map(s=>[s.code,s.name,s.hindi,s.templateSlot,s.active?'Yes':'No',button('Edit',()=>editSubject(s),true)]));break;
  case 'classes':{
   req('sessionId');req('classId');table(box,['Subject','Section','Compulsory','Active'],meta.classSubjects.filter(x=>x.sessionId===selected.sessionId&&x.classId===selected.classId).map(x=>[name('subjects',x.subjectId),x.section||'All',x.compulsory?'Yes':'No',x.active?'Yes':'No']));
   form(box,[sel('subjectId','Add subject to class',choices(meta.subjects.filter(s=>s.active))),f('section','Section (empty = all)','text',selected.section,[],{required:false}),chk('compulsory','Compulsory',true),chk('active','Active',true)],async o=>{await call('assignSubject',{...ctx(),...o});await reloadAfter('Class subject saved');});
   box.append(button('Capture current student enrollment',async()=>{const list=await call('currentRoster',{classId:selected.classId});makeDialog('Snapshot session enrollment',d=>{p(d,'Existing session enrollments are never overwritten. Choose the actual section and students.');form(d,[f('section','Section','text',selected.section,[],{required:false}),f('studentIds','Students','multi',list.map(x=>x.id),choices(list))],async o=>{if(!confirmMsg('Create historical enrollment snapshot for selected students?'))return;const r=await call('enroll',{sessionId:selected.sessionId,classId:selected.classId,...o});d.close();await reloadAfter(r.added+' enrollments created; existing records preserved.');},'Save enrollments');});}));break;
  }
  case 'exams':{
   if(can('exam.create'))box.append(button('Create examination',()=>editExam()));table(box,['Examination','Type','Start','End','Entry deadline','Status','Action'],meta.exams.filter(e=>!selected.sessionId||e.sessionId===selected.sessionId).map(e=>[e.name,e.type,e.start,e.end,new Date(e.close).toLocaleString(),e.status,(can('exam.manage')||can('exam.update'))?button('Edit',()=>{selected.sessionId=e.sessionId;refreshFilters();editExam(e);},true):'—']));
   if(admin()&&selected.examId&&selected.classId){box.append(h('h3','Marking components'),button('Add component',()=>editComponent()));table(box,['Subject','Component','Section','Max','Pass','Precision','Action'],meta.components.filter(c=>c.examId===selected.examId&&c.classId===selected.classId).map(c=>[name('subjects',c.subjectId),c.name,c.section||'All',c.max,c.pass,c.decimals,button('Edit',()=>editComponent(c),true)]));}break;
  }
  case 'grading':{
   req('sessionId');table(box,['Rule version','Name','Bands'],meta.grades.filter(g=>g.sessionId===selected.sessionId).map(g=>[g.id.slice(0,8),g.name,g.bands.map(b=>b.min+'%: '+b.grade).join(' · ')]));
   form(box,[f('name','Grading rule name'),txt('bands','One band per line: minimum,grade,description,division,points','0,E,Needs improvement,,0\n33,D,Satisfactory,,1\n45,C,Good,,2\n60,B,Very good,,3\n75,A,Excellent,,4',{rows:7})],async o=>{const bands=o.bands.trim().split(/\r?\n/).filter(Boolean).map(line=>{const [min,grade,description='',division='',points='']=line.split(',').map(s=>s.trim());return {min,grade,description,division,points:points===''?null:Number(points)};});await call('gradeSave',{sessionId:selected.sessionId,name:o.name,bands});await reloadAfter('New immutable grading version saved.');},'Create grade version');
   break;
  }
  case 'marks':rosterFields(box,()=>true,id=>marksPanel(box,id));break;
  case 'results':case 'merit':case 'supplementary':case 'reports':{
   if(active==='results'&&!can('result.view')&&can('result.publish')){req('examId');req('classId');box.append(button('Publish complete selected class',async()=>{if(confirmMsg('Publish only if all required marks are complete?')){const r=await call('publish',{...ctx(),confirm:true});notify(r.published+' published');}}));break;}
   if(active==='supplementary'){p(box,'Failed required subjects identify supplementary candidates. Create a separate examination to configure supplementary marks.');if(can('exam.create'))box.append(button('Create supplementary examination',()=>editExam({type:'Supplementary',templateSlot:'supplementary'})));}
   if(active==='reports'||can('result.view'))await resultsPanel(box,active);
   break;
  }
  case 'annual':{
   req('sessionId');if(can('annual.manage'))form(box,[f('name','Annual rule name'),sel('mode','Calculation method',['COMBINED','WEIGHTED','BEST','FINAL'].map(x=>({value:x,label:x})),'COMBINED'),f('exams','Included examinations','multi',[],choices(meta.exams.filter(e=>e.sessionId===selected.sessionId))),txt('weights','For weighted mode: comma-separated weights in selected exam order','',{required:false}),f('best','Best-of count','number',1),sel('gradeId','Annual grade version',choices(meta.grades.filter(g=>g.sessionId===selected.sessionId))),f('overallPass','Minimum overall %','number',0)],async o=>{req('classId');const weights=o.weights.split(',').map(Number);await call('annualSave',{...o,sessionId:selected.sessionId,classId:selected.classId,exams:o.exams.map((id,i)=>({id,weight:weights[i]||0}))});await renderTab();notify('Annual rule version created.');});
   if(can('annual.view')){const rules=await call('annualRules',{sessionId:selected.sessionId});if(!still())return;form(box,[sel('ruleId','Annual calculation rule',choices(rules.filter(r=>!selected.classId||r.classId===selected.classId)))],async o=>{const r=await call('annual',{...o,section:selected.section});box.querySelector('.annual-result')?.remove();const panel=h('div','',{class:'annual-result'});box.append(panel);table(panel,['Roll','Student','Obtained','Maximum','%','Grade','Status','Rank'],r.results.map(x=>[x.roll,x.name,fmt(x.obtained),fmt(x.max),fmt(x.percentage),x.grade,x.status,x.rank]));p(panel,'Promotion eligibility: passing result is advisory only; promotion remains administrator-controlled.');if(can('marksheet.print'))form(panel,[sel('studentId','Student annual marksheet',choices(r.results.filter(x=>x.complete).map(x=>({id:x.studentId,name:x.name})))),sel('format','Print format',[{value:'dynamic',label:'Dynamic annual progress report'},{value:'original',label:'Original Hindi template (compatible configuration only)'}],'dynamic')],async s=>{const data=await call(s.format==='original'?'templatePrint':'annualPrint',{ruleId:o.ruleId,studentId:s.studentId,section:selected.section});const mod=await import('./academic-exam-print.js?v=3.0');await platformCall('print',[s.format==='original'?await mod.templateHTML(data):mod.annualHTML(data),s.format==='original'?'marksheet-landscape':'marksheet'],120000);},'Print annual marksheet');},'Calculate annual results');}break;
  }
  case 'timetable':case 'invigilation':await timetablePanel(box);break;
  case 'syllabus':{
   req('examId');req('classId');form(box,[sel('subjectId','Subject',contextSubjects())],async o=>{box.querySelector('.syllabus-details')?.remove();const d=h('div','',{class:'syllabus-details'});box.append(d);if(can('syllabus.view')){const r=await call('syllabusGet',{...ctx(),...o});p(d,r?.text||'No syllabus entered.');}
    if(can('syllabus.manage'))form(d,[txt('text','Syllabus and examination instructions','',{rows:5})],async v=>{await call('syllabusSave',{...ctx(),...o,...v});notify('Syllabus saved.');});
    if(can('paper.view'))d.append(button('View private question paper',async()=>{const r=await call('paperGet',{...ctx(),...o});makeDialog('Private question paper',pnl=>{p(pnl,r?.text||'No question paper');});},true));
    if(can('paper.manage'))form(d,[txt('text','Private question paper / question bank text','',{rows:6}),dt('releaseAt','Release date/time for permitted viewers')],async v=>{await call('paperSave',{...ctx(),...o,...v,releaseAt:iso(v.releaseAt)});notify('Private question paper saved.');});},'Open subject');break;
  }
  case 'attendance':{
   req('examId');req('classId');form(box,[sel('subjectId','Subject',contextSubjects())],async o=>{
    const records=await call('attendanceList',{...ctx(),...o});box.querySelector('.exam-attendance-list')?.remove();const area=h('div','',{class:'exam-attendance-list'});box.append(area);const controls=[];
    table(area,['Roll','Student','Examination attendance'],records.map(r=>{if(r.status||!can('examAttendance.enter'))return [r.roll,r.name,r.status||'Pending'];const s=h('select');opts(s,['PRESENT','ABSENT','EXEMPT'].map(x=>({value:x,label:x})),null,'Pending');controls.push({id:r.id,s});return [r.roll,r.name,s];}));
    if(can('examAttendance.enter'))area.append(button('Save final attendance',async()=>{const entries=controls.filter(x=>x.s.value).map(x=>({id:x.id,status:x.s.value}));if(!entries.length)throw Error('Select attendance');if(!confirmMsg('Save selected examination attendance records?'))return;const r=await call('attendanceSave',{...ctx(),...o,entries,confirm:true});await renderTab();notify(r.saved+' attendance records saved.');}));
   },'Load attendance');break;
  }
  case 'assessments':{
   req('sessionId');if(admin())form(box,[txt('categories','Assessment category names — one per line','regularity\npunctuality\ncleanliness\ndiscipline\ncooperation\nenvironmentSensitivity\nleadership\ntruthfulness\nhonesty\nattitude\nliterary\ncultural\nscientific\ncreative\nsportsYogaRedCross',{rows:6})],async o=>{await call('categoriesSave',{sessionId:selected.sessionId,categories:o.categories.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)});await renderTab();notify('Categories saved.');});
   if(selected.examId&&selected.classId){const cats=await call('categories',{sessionId:selected.sessionId});
    form(box,[sel('category','Assessment category',cats.map(x=>({value:x,label:x})))],async o=>{const records=await call('assessmentList',{...ctx(),...o});const area=group('Assessment roster'),controls=[];table(area,['Student','Grade','Remarks'],records.map(r=>{if(r.locked||!can('assessment.enter'))return [r.name,r.value||'Locked / pending',r.remarks];const grade=h('input','',{placeholder:'Grade',maxlength:'12'}),remark=h('input','',{placeholder:'Optional remarks',maxlength:'200'});controls.push({id:r.id,grade,remark});return [r.name,grade,remark];}));if(can('assessment.enter'))area.append(button('Finalize assessments',async()=>{const entries=controls.filter(x=>x.grade.value.trim()).map(x=>({id:x.id,value:x.grade.value.trim(),remarks:x.remark.value}));if(!entries.length)throw Error('Enter grades');if(!confirmMsg('Permanently lock these assessments?'))return;const r=await call('assessmentSave',{...ctx(),...o,entries,confirm:true});await renderTab();notify(r.saved+' assessments saved.');}));},'Load assessment');}break;
  }
  case 'seating':{
   req('examId');req('classId');if(can('seating.view'))form(box,[sel('subjectId','Subject',contextSubjects())],async o=>{const list=await call('seatingList',{...ctx(),...o});const area=group('Seat register');table(area,['Student','Room','Seat'],list.map(r=>[r.name,name('rooms',r.roomId),r.seat]));},'View seats');
   if(can('seating.manage'))form(box,[sel('subjectId','Subject',contextSubjects()),sel('roomId','Room',choices(meta.rooms.filter(r=>r.active)))],async o=>{if(!confirmMsg('Allocate sequential unique seats?'))return;const r=await call('seatingSave',{...ctx(),...o,confirm:true});notify(r.saved+' seats allocated.');},'Generate seating');break;
  }
  case 'marksheet':case 'admit':{
   req('examId');req('classId');const isAdmit=active==='admit',list=await call('printRoster',{...ctx(),kind:isAdmit?'admit':'mark'});if(!still())return;
   form(box,[sel('studentId','Student',list.map(x=>({value:x.id,label:x.roll+' • '+x.name})))],o=>printStudent(o.studentId,isAdmit?'admitPrint':'markPrint'),isAdmit?'Print admit card':'Print published marksheet');
   if(!isAdmit&&list.length)form(box,[f('studentIds','Select up to 10 published students','multi',[],choices(list))],async o=>{if(!o.studentIds.length||o.studentIds.length>10)throw Error('Choose one to ten students per print batch');const data=await call('markPrintBatch',{...ctx(),studentIds:o.studentIds});const mod=await import('./academic-exam-print.js?v=3.0');await platformCall('print',[mod.batchHTML(data),'marksheet'],120000);},'Print selected marksheets');
   if(!list.length)p(box,isAdmit?'Enroll students in this session first.':'No published results in the selected class.');break;
  }
  case 'permissions':{
   const staff=await call('grantList');if(!still())return;
   const roleMap=new Map(staff.map(x=>[x.id,x]));table(box,['Staff','Role','Granted actions','Active'],staff.map(x=>[x.name,x.role,x.grant?.actions?.join(', ')||'None',x.grant?.enabled?'Yes':'No']));
   const actions=Object.entries({dashboard:['dashboard.view'],exam:['exam.view','exam.create','exam.update'],syllabus:['syllabus.view','syllabus.manage','paper.view','paper.manage'],timetable:['timetable.view','timetable.manage','timetable.publish','timetable.print'],attendance:['examAttendance.view','examAttendance.enter'],marks:['marks.view','marks.enter'],assessment:['assessment.view','assessment.enter'],result:['result.view','result.publish','annual.view'],print:['marksheet.print','admit.print','report.export','report.print'],seating:['seating.view','seating.manage']}).flatMap(([,a])=>a.map(v=>({value:v,label:v})));
   const all=(a)=>[{value:'*',label:'All (explicit grant)'},...a];
   const fields=[f('userIds','Select staff (one or bulk)','multi',[],choices(staff)),chk('enabled','Enable exam access',true),f('actions','Allowed actions','multi',[],actions),f('sessionId','Academic sessions','multi',[],all(choices(meta.sessions))),f('examId','Examinations','multi',[],all(choices(meta.exams))),f('classId','Classes','multi',[],all(choices(meta.classes))),f('section','Sections','multi',[],all([{value:'',label:'No section'},...meta.sections.filter(Boolean).map(x=>({value:x,label:x}))])),f('subjectId','Subjects','multi',[],all(choices(meta.subjects))),f('department','Departments','multi',[],all([...new Set(staff.map(x=>x.department||''))].map(x=>({value:x,label:x||'No department'})))),f('timetableType','Timetable types','multi',[],all(['CLASS','EXAM','TEACHER','EMPLOYEE_DUTY','PRACTICAL','INVIGILATION','SUBSTITUTE','EXTRA_CLASS','SPECIAL_EVENT','CUSTOM'].map(x=>({value:x,label:x})))),dt('from','Valid from (optional)'),dt('until','Valid until (optional)'),txt('reason','Mandatory reason')];fields.forEach(x=>{if(['multi','datetime-local'].includes(x.type))x.required=false;});
   box.append(button('Configure exam permissions',()=>makeDialog('Grant or revoke exam access',d=>{p(d,'Select explicit actions and record scopes. Empty scopes deny access. Teachers cannot correct marks; employees cannot receive academic marks privileges.');
    const {controls}=form(d,fields,async o=>{const scope={};for(const k of ['sessionId','examId','classId','section','subjectId','department','timetableType'])scope[k]=o[k];const body=confirmReason({userIds:o.userIds,enabled:o.enabled,actions:o.actions,scope,from:iso(o.from),until:iso(o.until),reason:o.reason},'Apply selected permissions?');await call('grantSave',body);d.close();await renderTab();notify('Exam permissions updated.');},'Save permissions');
    const template=h('select');opts(template,choices(staff.filter(x=>x.grant)),null,'Load existing staff grant/template');d.prepend(template);template.onchange=()=>{const g=roleMap.get(template.value)?.grant;if(!g)return;controls.enabled.checked=g.enabled;for(const k of ['actions','sessionId','examId','classId','section','subjectId','department','timetableType']){const a=k==='actions'?g.actions:g.scope?.[k]||[];[...controls[k].options].forEach(x=>x.selected=a.includes(x.value));}controls.from.value=fromIso(g.from);controls.until.value=fromIso(g.until);};})));
   break;
  }
  case 'automation':{
   req('sessionId');const r=await call('settingsGet',{sessionId:selected.sessionId});if(!still())return;
   form(box,[chk('autoPublish','Automatically publish fully complete class results after deadline',r.autoPublish===true),chk('deadlineAlerts','Create administrator deadline alerts',r.deadlineAlerts===true),f('deadlineHours','Hours before deadline','number',r.deadlineHours||48,[],{min:1,max:168}),txt('reason','Reason for automation configuration')],async o=>{await call('settingsSave',{sessionId:selected.sessionId,...confirmReason(o,'Save automated academic actions?')});notify('Automation settings saved. Install the hourly trigger in Apps Script.');});
   p(box,'Mark calculations and entry windows are enforced on each request. Automatic publication is off by default; automatic promotion is not supported.');break;
  }
  case 'history':{const records=await call('history');if(!still())return;table(box,['Time','Actor','Action','Target','Reason','Details'],records.map(r=>[r.at,r.actor,r.action,r.target,r.reason||'',button('View',()=>makeDialog('Audit event',d=>{const pre=h('pre',JSON.stringify(r,null,2));d.append(pre);}),true)]));break;}
 }
}
