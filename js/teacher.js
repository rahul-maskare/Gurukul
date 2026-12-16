const renderResult = async (w,d) => (await import('./result.js')).renderResult(w,d);
import { api } from './api.js';
const $ = id => document.getElementById(id);
const say = t => $('msg').textContent = t;
let cls = '';
const el = (tag, props) => Object.assign(document.createElement(tag), props);

$('load').onsubmit = async e => {
  e.preventDefault();
  cls = new FormData($('load')).get('cls').trim();
  $('roll').hidden = true;
  say('Loading…');
  try {
    const list = await api('roster', { cls });
    $('list').replaceChildren(...list.map(s => {
      const row = el('div', { className: 'pupil' });
      row.dataset.id = s.id;
      if (s.photo) row.append(el('img', { src: s.photo, alt: '' }));
      const pick = el('select', { required: true });
      pick.append(...['', 'Present', 'Absent', 'Leave'].map(v => new Option(v || 'Choose', v)));
      pick.value = s.status;
      row.append(el('b', { textContent: `${s.name} (${s.id})` }), pick, el('input', { placeholder: 'Remarks', value: s.remarks }));
      return row;
    }));
    $('roll').hidden = !list.length;
    say(list.length ? '' : 'No students in this class');
  } catch (err) { say(err.message); }
};
$('all').onclick = () => $('list').querySelectorAll('select').forEach(s => s.value = 'Present');
$('load').oninput = () => $('roll').hidden = true;
$('roll').onsubmit = async e => {
  e.preventDefault();
  const marks = [...$('list').children].map(r => ({ id: r.dataset.id, status: r.querySelector('select').value, remarks: r.querySelector('input').value }));
  say('Saving…');
  try { say(await api('mark', { cls, marks })); } catch (err) { say(err.message); }
};

// Server must enforce assignments and atomic insert-only submission.
let assignments=[], context=null, students=[], busy=false, revision=0;
const form=$('marksContext'), field=n=>form.elements.namedItem(n), status=t=>$('marksStatus').textContent=t;
const options=(node,values,label)=>node.replaceChildren(new Option(label,''),...values.map(v=>new Option(v,v)));
const unique=a=>[...new Set(a)];
function reset(){revision++;context=null;$('marksWorkspace').hidden=true;}
function subjects(){reset();options(field('subject'),unique(assignments.filter(a=>a.cls===field('cls').value).map(a=>a.subject)),'Choose subject');exams();}
function exams(){reset();options(field('exam'),unique(assignments.filter(a=>a.cls===field('cls').value&&a.subject===field('subject').value).map(a=>a.exam)),'Choose exam');}
$('marksRefresh').onclick=async()=>{reset();assignments=[];options(field('cls'),[],'Choose class');subjects();try{const d=await api('marksAssignments');if(!Array.isArray(d))throw Error('Invalid assignments');assignments=d.filter(a=>a.canSubmit===true);options(field('cls'),unique(assignments.map(a=>a.cls)),'Choose assigned class');say(assignments.length?'Assignments loaded':'No writable subject assignments available');}catch(e){say(e.message);}};
field('cls').onchange=subjects;field('subject').onchange=exams;field('exam').onchange=reset;
form.onsubmit=async e=>{e.preventDefault();reset();const v=revision;const a=assignments.find(a=>a.cls===field('cls').value&&a.subject===field('subject').value&&a.exam===field('exam').value);if(!a)return;try{const d=await api('marksList',{assignmentId:a.id});if(v!==revision)return;if(!Array.isArray(d.students)||!Array.isArray(d.records))throw Error('Invalid marks response');context={assignmentId:a.id,maximum:Number(d.maximum),canSubmit:d.canSubmit===true};students=d.students;if(!Number.isFinite(context.maximum)||context.maximum<=0)throw Error('Invalid maximum marks');$('marksStudent').replaceChildren(new Option('Choose student',''),...students.map(s=>new Option(s.name+' ('+s.id+')',s.id)));$('marksRows').replaceChildren(...d.records.map(r=>{const tr=document.createElement('tr');for(const x of [r.name,r.subject,r.absent?'Absent':r.marks,r.status])tr.insertCell().textContent=x??'';return tr;}));$('marksWorkspace').hidden=false;pick();status('Submitted marks cannot be edited or deleted.');}catch(e){say(e.message);}};
function pick(){const s=students.find(s=>String(s.id)===$('marksStudent').value);const allowed=!!s&&s.submitted===false&&context?.canSubmit===true&&!busy;$('marksDetails').textContent=s?(s.submitted?'Locked: '+(s.absent?'Absent':s.marks):'Maximum marks: '+context.maximum):'Select student';$('marksValue').value=s?.draft&&!s.absent?s.marks??'':'';$('marksAbsent').checked=!!s?.draft&&s.absent;$('marksValue').max=context?.maximum??0;$('marksValue').disabled=$('marksAbsent').disabled=$('marksSave').disabled=!allowed;$('marksDraft').disabled=!allowed;$('marksValue').disabled=!allowed||$('marksAbsent').checked;$('marksValue').required=allowed&&!$('marksAbsent').checked;}
$('marksStudent').onchange=pick;$('marksAbsent').onchange=()=>{$('marksValue').disabled=$('marksAbsent').disabled||$('marksAbsent').checked;$('marksValue').required=!$('marksAbsent').checked;};
$('marksForm').onsubmit=async e=>{e.preventDefault();const s=students.find(s=>String(s.id)===$('marksStudent').value);if(busy||!context?.canSubmit||!s||s.submitted!==false)return;const absent=$('marksAbsent').checked,raw=$('marksValue').value,n=Number(raw);if(!absent&&(!raw||!Number.isFinite(n)||n<0||n>context.maximum))return status('Invalid marks');const draft=e.submitter?.id==='marksDraft';if(!draft&&!confirm('Submit permanently? You cannot edit or delete these marks afterward.'))return;const v=revision;busy=true;$('marksSave').disabled=true;try{await api('marksSave',{assignmentId:context.assignmentId,draft,marks:[{id:s.id,marks:absent?null:n,absent}]});if(v===revision){s.submitted=!draft;s.draft=draft;s.marks=n;s.absent=absent;pick();status(draft?'Draft saved. Verify and submit permanently.':'Submitted and locked.');const fresh=await api('marksList',{assignmentId:context.assignmentId});if(v===revision){students=fresh.students;$('marksRows').replaceChildren(...fresh.records.map(r=>{const tr=document.createElement('tr');for(const val of [r.name,r.subject,r.absent?'Absent':r.marks,r.status])tr.insertCell().textContent=val??'';return tr;}));}}}catch(e){if(v===revision){pick();status(e.message+' — reload students to verify before retrying.');}}finally{busy=false;if(v===revision)pick();}};

const detailKeys=['special','supplementary1','supplementary2',...Array.from({length:10},(_,i)=>'personalGrade'+(i+1)),...Array.from({length:5},(_,i)=>'activityGrade'+(i+1))];
const df=$('resultDetailsForm');for(const key of detailKeys){const label=el('label',{textContent:key+' '});label.append(el('input',{name:key}));df.append(label);}df.append(el('button',{textContent:'Save result details'}));
const printArgs=()=>{if(!context||!$('marksStudent').value)throw Error('Select a student first');return {assignmentId:context.assignmentId,studentId:$('marksStudent').value};};
$('resultDetails').ontoggle=async()=>{if(!$('resultDetails').open)return;try{const d=await api('resultPreview',printArgs());for(const k of detailKeys)df.elements.namedItem(k).value=d[k]??'';}catch(e){status(e.message);$('resultDetails').open=false;}};
df.onsubmit=async e=>{e.preventDefault();try{await api('resultDetailsSave',{...printArgs(),details:Object.fromEntries(new FormData(df))});status('Result details saved');}catch(e){status(e.message);}};
$('marksStudent').addEventListener('change',()=>{$('resultDetails').open=false;df.reset();});
$('resultPrint').onclick=async()=>{const w=window.open('','_blank');try{if(!w)throw Error('Allow popups');w.opener=null;const report=await api('resultPrint',printArgs());await renderResult(w,report);}catch(e){w?.close();status(e.message);}};
for(const [id,step] of [['resultReview','review'],['resultApprove','approve'],['resultPublish','publish']])$(id).onclick=async()=>{try{if(!confirm('Confirm '+step+'?'))return;status(await api('resultWorkflow',{...printArgs(),step}));}catch(e){status(e.message);}};

const rf=$('classResultDetails'), rm=t=>$('resultMessage').textContent=t;
for(const key of detailKeys){const label=el('label',{textContent:key+' '});label.append(el('input',{name:key,type:'text'}));rf.append(label);}rf.append(el('button',{textContent:'Save report details'}));
const ra=()=>{const cls=$('resultClass').value,studentId=$('resultStudent').value;if(!cls||!studentId)throw Error('Choose class and student');return {cls,studentId};};
let resultVersion=0, loadedResult=null;
function clearResult(){resultVersion++;loadedResult=null;rf.reset();$('resultSummary').replaceChildren();}
$('resultLoadClasses').onclick=async()=>{clearResult();options($('resultStudent'),[],'Choose student');try{options($('resultClass'),await api('resultClasses'),'Choose class');rm('Select class');}catch(e){rm(e.message);}};
$('resultClass').onchange=async()=>{clearResult();const v=resultVersion;options($('resultStudent'),[],'Choose student');try{if(!$('resultClass').value)return;const list=await api('resultStudents',{cls:$('resultClass').value});if(v!==resultVersion)return;$('resultStudent').replaceChildren(new Option('Choose student',''),...list.map(s=>new Option(s.name+' ('+s.id+') — '+s.status,s.id)));rm(list.length+' students');}catch(e){rm(e.message);}};
async function loadResult(){clearResult();const v=resultVersion,args=ra(),d=await api('resultClassPreview',args);if(v!==resultVersion)return;loadedResult=args;for(const k of detailKeys)rf.elements.namedItem(k).value=d[k]??'';const profile=el('p',{textContent:[d.student,d.class,d.father,d.mother,d.dob,d.admission,d.roll].filter(Boolean).join(' · ')});const table=el('table');for(const row of [['Subject','Quarterly','Half yearly','Annual','Combined','Supplementary'],...['hindi','english','sanskrit','math','science','social','computer','reading','total'].map(n=>[n,...['quarterly','halfYearly','annual','annualResult','supplementary'].map(e=>d[n+'.'+e+'.marks']??'Pending')])]){const tr=table.insertRow();row.forEach(x=>tr.insertCell().textContent=x);} $('resultSummary').replaceChildren(profile,table);rm('Result: '+d.workflowStatus);return d;}
$('resultStudent').onchange=()=>loadResult().catch(e=>rm(e.message));
rf.onsubmit=async e=>{e.preventDefault();try{const a=ra();if(!loadedResult||JSON.stringify(a)!==JSON.stringify(loadedResult))throw Error('Load student details first');await api('resultClassSave',{...a,details:Object.fromEntries(new FormData(rf))});await loadResult();rm('Details saved');}catch(e){rm(e.message);}};
for(const [id,action] of [['resultView','resultClassPreview'],['resultOfficial','resultClassPrint']])$(id).onclick=async()=>{const w=window.open('','_blank');try{if(!w)throw Error('Allow popups');w.opener=null;const d=await api(action,ra());if(action==='resultClassPreview'&&d.workflowStatus!=='Published')d.previewOnly=true;await renderResult(w,d);}catch(e){w?.close();rm(e.message);}};
for(const [id,step] of [['classReview','review'],['classApprove','approve'],['classPublish','publish']])$(id).onclick=async()=>{try{if(!confirm('Confirm '+step+'?'))return;await api('resultClassWorkflow',{...ra(),step});await loadResult();}catch(e){rm(e.message);}};
$('marksTile').addEventListener('click',()=>{$('marksRefresh').click();});
addEventListener('signedin',e=>{$('classPublish').hidden=e.detail!=='ADMIN';$('resultPublish').hidden=e.detail!=='ADMIN';if(e.detail==='TEACHER'){$('resultLoadClasses').click();}});

// Admin overview: filters run locally on a single class payload.
let amData=null, amRole='', amVersion=0;
const am=id=>document.getElementById(id);
const amSay=t=>am('amStatus').textContent=t;
function amRender(){
 const d=amData;am('amTable').replaceChildren();am('amCards').replaceChildren();am('amPrint').disabled=!d||!am('amStudent').value;if(!d)return;
 const sid=am('amStudent').value, sub=am('amSubject').value;
 const students=d.students.filter(s=>!sid||s.id===sid), subjects=d.subjects.filter(s=>!sub||s.id===sub);
 const lookup=new Map(d.marks.map(m=>[JSON.stringify([m.student,m.subject,m.exam]),m]));
 const get=(s,t,e)=>lookup.get(JSON.stringify([s,t,e]));
 const valid=m=>m&&m.status==='Submitted'&&!m.absent&&m.marks!==''&&m.marks!=null&&Number.isFinite(Number(m.marks));
 const selected=students.flatMap(s=>subjects.flatMap(t=>d.exams.map(e=>get(s.id,t.id,e.id))));
 const cards=[['Students',students.length],['Subjects',subjects.length],['Submitted',selected.filter(m=>m?.status==='Submitted').length],['Drafts',selected.filter(m=>m?.status==='Draft').length],['Pending',selected.filter(m=>!m).length]];
 for(const [label,value] of cards){const box=document.createElement('div');box.className='am-card';box.append(el('span',{textContent:label}),el('strong',{textContent:String(value)}));am('amCards').append(box);}
 const table=document.createElement('table');table.style.cssText='width:100%;border-collapse:collapse';
 const row=(values,head=false)=>{const tr=table.insertRow();for(const v of values){const c=document.createElement(head?'th':'td');c.textContent=v;c.style.cssText='padding:8px;border-bottom:1px solid #ccc;text-align:left;white-space:nowrap';tr.append(c);}};
 row(['Student','Subject',...d.exams.map(e=>e.name),'Combined Q+H+A'],true);
 for(const s of students){for(const t of subjects){const ms=['Q','H','A'].map(e=>get(s.id,t.id,e));row([s.name+' ('+s.id+')',t.name,...d.exams.map(e=>{const m=get(s.id,t.id,e.id);return !m?'Pending':(m.absent?'AB':m.marks+' / '+m.max)+(m.status==='Draft'?' (Draft)':'');}),ms.every(valid)?ms.reduce((a,m)=>a+Number(m.marks),0)+' / '+ms.reduce((a,m)=>a+m.max,0):'Pending']);}
 if(!sub){const main=subjects.filter(t=>t.main);const ms=main.flatMap(t=>['Q','H','A'].map(e=>get(s.id,t.id,e)));row([s.name,'Main subjects total',...d.exams.map(e=>{const a=main.map(t=>get(s.id,t.id,e.id));return a.length&&a.every(valid)?a.reduce((n,m)=>n+Number(m.marks),0)+' / '+a.reduce((n,m)=>n+m.max,0):'Pending';}),ms.length&&ms.every(valid)?ms.reduce((n,m)=>n+Number(m.marks),0)+' / '+ms.reduce((n,m)=>n+m.max,0):'Pending']);}}
 am('amTable').append(table);amSay(d.session+' · '+students.length+' students · Drafts excluded from totals');
}
async function amLoad(){const v=++amVersion,cls=am('amClass').value;amData=null;amRender();options(am('amStudent'),[],'All students');options(am('amSubject'),[],'All subjects / full total');if(!cls)return;try{const d=await api('adminMarksOverview',{cls});if(v!==amVersion)return;amData=d;am('amStudent').replaceChildren(new Option('All students',''),...d.students.map(s=>new Option(s.name+' ('+s.id+')',s.id)));am('amSubject').replaceChildren(new Option('All subjects / full total',''),...d.subjects.map(s=>new Option(s.name,s.id)));amRender();}catch(e){amSay(e.message);}}
async function amClasses(){try{const classes=await api('resultClasses');options(am('amClass'),classes,'Choose class');options(am('resultClass'),classes,'Choose class');}catch(e){amSay(e.message);}}
am('amTile').addEventListener('click',()=>{if(amRole==='ADMIN'&&!am('amClass').value)amClasses();});am('amClass').onchange=amLoad;am('amRefresh').onclick=()=>am('amClass').value?amLoad():amClasses();am('amStudent').onchange=amRender;am('amSubject').onchange=amRender;
am('amPrint').onclick=async()=>{const w=window.open('','_blank');try{if(!w)throw Error('Allow popups');w.opener=null;const d=await api('resultClassPreview',{cls:am('amClass').value,studentId:am('amStudent').value});d.previewOnly=d.workflowStatus!=='Published';await renderResult(w,d);}catch(e){w?.close();amSay(e.message);}};
addEventListener('signedin',e=>{amRole=e.detail;amVersion++;amData=null;am('amTile').hidden=am('adminMarksOverview').hidden=amRole!=='ADMIN';options(am('amClass'),[],'Choose class');amRender();});
