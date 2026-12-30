import {examGroups,matchesText} from './organization.js?v=2026.12.22';
import {api,withBusy} from './api.js?v=2026.12.27r5';
import {platformCall} from './web.js?v=2026.12.22';
import {parseDelimited,readWorkbook} from './spreadsheet.js?v=2026.12.22';
import {options,range,TT_TYPES,EXAM_TYPES,COMPONENT_NAMES,ASSESSMENT_NAMES,GRADE_NAMES,REMARKS,REASONS,ACTION_GROUPS,ACTION_LABELS,allowedActions,scopedSections,markOptions,validateAnnual,validateBands,createMetaLoader} from './academic-controls.js?v=2026.12.22';

const $=id=>document.getElementById(id),root=$('examContent'),menu=$('examMenu'),message=$('examMessage');
const LABEL={dashboard:'Examination Dashboard',sessions:'Academic Sessions',subjects:'Subject Management',classes:'Class-wise Subjects',exams:'Examination Management',syllabus:'Examination Syllabus',timetable:'Timetable Management',attendance:'Examination Attendance',marks:'Marks Management',grading:'Grading System',assessments:'Co-Scholastic Assessment',results:'Result Management',annual:'Annual Result Management',supplementary:'Supplementary Examination',merit:'Merit List and Ranking',admit:'Admit Card Generation',seating:'Seating Arrangement',invigilation:'Invigilation Management',marksheet:'Marksheet Generation',reports:'Printing and Reports',intelligence:'Academic Intelligence',permissions:'Teacher and Employee Permissions',automation:'Automation Settings',history:'Examination History'};
let meta=null,active='',dirty=false,loadSeq=0,loading=null,selected={sessionId:'',examId:'',classId:'',section:''};
const can=a=>meta?.actions.includes(a),admin=()=>can('permission.manage');
const tr=globalThis.GurukulI18n;const uiOption=(t,v)=>tr?tr.option(t,v):new Option(t,v);
function h(tag,txt='',attrs={}){const e=document.createElement(tag);if(txt!==''&&txt!=null){if(tr&&['h1','h2','h3','h4','button','label','th','summary'].includes(tag))tr.text(e,txt);else e.textContent=String(txt);}for(const [k,v] of Object.entries(attrs)){if(k==='class')e.className=v;else if(k==='type')e.type=v;else {e.setAttribute(k,v);if(['placeholder','aria-label','title','label'].includes(k))tr?.attr(e,k,v);}}return e;}
const button=(text,fn,secondary=false)=>{const b=h('button',text,{type:'button',class:secondary?'secondary':''});b.onclick=()=>run(fn);return b;};
const say=(s,error=false)=>{message.textContent=s||'';message.classList.toggle('error',error);const d=[...document.querySelectorAll('.exam-dialog[open]')].pop();const m=d?.querySelector('.exam-dialog-message');if(m){m.textContent=s||'';m.classList.toggle('error',error);}};
async function run(fn){try{say('');await fn();}catch(e){say(e.message||String(e),true);}}
const rawCall=(op,body={})=>api('exam',{op,...body},{fresh:true});
const metaLoader=createMetaLoader(()=>rawCall('meta'));
const metaWrites=new Set(['sessionSave','sessionCopy','enroll','subjectSave','assignSubject','gradeSave','examSave','componentSave','roomSave','grantSave']);
async function call(op,body={}){
 if(metaWrites.has(op))metaLoader.invalidate();
 return rawCall(op,body);
}
const uuid=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
const ctx=()=>({...selected});
const req=(kind)=>{if(!selected[kind])throw Error('Select '+({'sessionId':'academic session','examId':'examination','classId':'class'}[kind]||kind));};
const name=(kind,id)=>meta?.[kind]?.find(x=>x.id===id)?.name||id||'—';
const choices=(arr,key='name')=>(arr||[]).map(x=>({value:String(x.id),label:x[key]||x.id}));
const opts=(select,items,value,placeholder='Select…')=>{select.replaceChildren(uiOption(placeholder,''),...items.filter(x=>x.value!=='').map(x=>new Option(x.label,x.value)));if(items.some(x=>String(x.value)===String(value)))select.value=String(value);else select.value='';};
const choose=(k,l,values,v='',extra={})=>f(k,l,'choice',v,options(values),extra);
const numberChoice=(k,l,values,v='',extra={})=>choose(k,l,values,v,{customType:'number',...extra});
const reason=(l='Reason',required=true)=>choose('reason',l,REASONS,'',{required});
const known=(key,field)=>[...new Set((meta?.[key]||[]).map(x=>x[field]).filter(Boolean))];
const sectionField=(label='Section',v=selected.section,sessionId=selected.sessionId,classId=selected.classId)=>choose('section',label,[...scopedSections(meta,sessionId,classId).filter(Boolean),...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter((x,i,a)=>a.indexOf(x)===i),v,{required:false,placeholder:'No section / all sections'});
const clockChoices=range(0,1435,5).map(x=>String(Math.floor(Number(x)/60)).padStart(2,'0')+':'+String(Number(x)%60).padStart(2,'0'));
const timeChoice=(k,label,v)=>choose(k,label,clockChoices,v,{customType:'time'});
const selectedValues=c=>[...c.selectedOptions].map(x=>x.value);
function setMulti(control,values){const chosen=new Set(values.map(String));for(const o of control.options)o.selected=chosen.has(o.value);control.sync?.();}
function checkedDropdown(label,items,initial=[],extra={}){
 const wrap=h('div','',{class:'exam-multi'}),native=h('select');native.multiple=true;native.hidden=true;native.setAttribute('aria-hidden','true');
 const details=h('details','',{class:'exam-picker'}),summary=h('summary','Select…'),panel=h('div','',{class:'exam-picker-body'}),tools=h('div','',{class:'exam-picker-tools'}),search=h('input','',{type:'search',placeholder:'Find options','aria-label':'Find '+label}),all=h('button','Select visible',{type:'button',class:'secondary'}),none=h('button','Clear',{type:'button',class:'secondary'}),list=h('div','',{class:'exam-picker-list'});
 details.append(summary,panel);tools.append(all,none);panel.append(search,tools,list);wrap.append(native,details);
 let checks=[],groups=[];
 function sync(){for(const x of checks)x.box.checked=x.option.selected;const chosen=selectedValues(native);summary.textContent=chosen.length?chosen.includes('*')?'All (explicit grant)':chosen.length===1?native.selectedOptions[0].text:chosen.length+' selected':'Select…';}
 function filter(){const q=search.value.trim().toLowerCase();for(const x of checks)x.row.hidden=!x.label.toLowerCase().includes(q);for(const g of groups)g.node.hidden=!g.rows.some(x=>!x.row.hidden);}
 native.sync=sync;
 native.replaceChoices=(items,keep=selectedValues(native))=>{
  native.replaceChildren(...items.map(o=>new Option(o.label,String(o.value))));list.replaceChildren();checks=[];groups=[];
  const containers=new Map();items.forEach((item,i)=>{const row=h('label','',{class:'exam-check-row'}),box=h('input','',{type:'checkbox'}),opt=native.options[i];row.append(box,h('span',item.label));let parent=list;
   if(item.group){if(!containers.has(item.group)){const g=h('div','',{class:'exam-option-group'});g.append(h('strong',item.group));list.append(g);const v={node:g,rows:[]};containers.set(item.group,v);groups.push(v);}const g=containers.get(item.group);parent=g.node;}
   parent.append(row);const x={row,box,option:opt,label:item.label};checks.push(x);if(item.group)containers.get(item.group).rows.push(x);
   box.onchange=()=>{opt.selected=box.checked;if(box.checked&&extra.exclusiveAll){if(opt.value==='*')for(const z of native.options)z.selected=z.value==='*';else for(const z of native.options)if(z.value==='*')z.selected=false;}if(extra.max&&selectedValues(native).length>extra.max)opt.selected=false;sync();native.dispatchEvent(new Event('change',{bubbles:true}));};
  });setMulti(native,keep);filter();
 };
 all.onclick=()=>{const visible=checks.filter(x=>!x.row.hidden&&x.option.value!=='*');if(extra.exclusiveAll)for(const o of native.options)if(o.value==='*')o.selected=false;for(const x of visible){if(extra.max&&selectedValues(native).length>=extra.max)break;x.option.selected=true;}sync();native.dispatchEvent(new Event('change',{bubbles:true}));};
 none.onclick=()=>{setMulti(native,[]);native.dispatchEvent(new Event('change',{bubbles:true}));};search.oninput=filter;
 native.replaceChoices(items,initial);return {wrap,native};
}
function choiceControl(field){
 const wrap=h('div','',{class:'exam-choice'}),select=h('select'),custom=h('input','',{type:field.customType||'text','aria-label':'Custom '+field.label,placeholder:'Enter custom value'}),sentinel='__gurukul_custom_value__';
 const items=field.options.map(o=>({...o,value:String(o.value)})),value=String(field.value??'');
 if(value&&!items.some(x=>x.value===value))items.unshift({value,label:value});
 if(field.custom!==false)items.push({value:sentinel,label:'Other / custom…'});
 opts(select,items,value,field.placeholder||'Select…');if(value==='')select.value='';
 if(field.customType==='number'){custom.step=field.step||'any';if(field.min!==undefined)custom.min=field.min;if(field.max!==undefined)custom.max=field.max;}
 function sync(){custom.hidden=select.value!==sentinel;custom.disabled=custom.hidden;custom.required=!custom.hidden&&field.required!==false;}
 select.onchange=sync;select.read=()=>select.value===sentinel?custom.value.trim():select.value;select.write=v=>{v=String(v??'');if([...select.options].some(o=>o.value===v)){select.value=v;custom.value='';}else{select.value=sentinel;custom.value=v;}sync();};
 wrap.append(select,custom);sync();return {wrap,select};
}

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
 for(const field of fields){
  let label=h(field.type==='multi'?'div':'label',field.label,{class:'exam-field'}),input,element;
  if(field.type==='multi'){const c=checkedDropdown(field.label,field.options,field.value||[],field);input=c.native;element=c.wrap;}
  else if(field.type==='choice'){const c=choiceControl(field);input=c.select;element=c.wrap;}
  else{input=field.type==='select'?h('select'):field.type==='textarea'?h('textarea'):h('input','',{type:field.type});element=input;
   if(field.type==='select'){opts(input,field.options,field.value,field.placeholder||'Select…');if(field.required!==false&&!input.value&&field.options.length===1)input.value=String(field.options[0].value);}
   else if(field.type==='checkbox')input.checked=!!field.value;else input.value=field.value??'';
  }
  if(field.required!==false&&!['checkbox','multi'].includes(field.type))input.required=true;
  if(field.type==='number'){input.step=field.step||'any';if(field.min!==undefined)input.min=field.min;if(field.max!==undefined)input.max=field.max;}
  if(field.type==='textarea')input.rows=field.rows||3;
  if(['date','time','datetime-local'].includes(field.type))input.addEventListener('click',()=>{try{input.showPicker?.();}catch{}});
  label.append(element);controls[field.key]=input;form.append(label);
  if(field.type==='multi'||field.type==='choice')label.classList.add('exam-select-field');
 }
 const save=h('button',title,{type:'submit'});form.append(save);
 form.onsubmit=e=>{e.preventDefault();if(save.disabled)return;run(async()=>{save.disabled=true;try{const o={};for(const field of fields){const c=controls[field.key];o[field.key]=field.type==='checkbox'?c.checked:field.type==='multi'?selectedValues(c):field.type==='choice'?c.read():c.value;if(field.required!==false&&field.type==='multi'&&!o[field.key].length)throw Error('Select '+field.label.toLowerCase());if(field.required!==false&&field.type==='choice'&&!o[field.key])throw Error('Select '+field.label.toLowerCase());}await onSave(o,form,controls);}finally{save.disabled=false;}});};
 container.append(form);return {form,controls,save};
}
function notify(text){say(text);}
function confirmMsg(text){return window.confirm(text);}
function iso(v){return v?new Date(v).toISOString():'';}
function fromIso(v){if(!v)return '';const d=new Date(v),local=new Date(d.getTime()-d.getTimezoneOffset()*60000);return local.toISOString().slice(0,16);}
function confirmReason(o,text){if(!o.reason?.trim())throw Error('Enter a reason');if(!confirmMsg(text))throw Error('Cancelled');return {...o,confirm:true};}
function makeDialog(title,build){const d=h('dialog','',{class:'exam-dialog'}),head=h('div','',{class:'exam-dialog-head'});head.append(h('h3',title),button('Close',()=>d.close(),true));d.append(head,h('p','',{class:'exam-dialog-message','role':'status'}));document.body.append(d);d.onclose=()=>d.remove();d.showModal();try{const work=build(d);if(work?.then)work.catch(e=>say(e.message||String(e),true));}catch(e){say(e.message||String(e),true);}}
async function refreshMeta(force=false){meta=await metaLoader.load(force);if(!meta.tabs.length){menu.replaceChildren();root.replaceChildren();say('No authorized exam features.');return;}refreshFilters();renderMenu();}
function schoolDay317(){return new Date(Date.now()+19800000).toISOString().slice(0,10);}
function refreshFilters(){
 const session=$('examSession'),exam=$('examExam'),cls=$('examClass'),section=$('examSection');
 opts(session,choices(meta.sessions),selected.sessionId,'Academic session');
 if(!session.value){const current=meta.sessions.find(s=>s.name===meta.currentSession&&s.status==='ACTIVE')|| (meta.sessions.length===1?meta.sessions[0]:null);if(current)session.value=current.id;}selected.sessionId=session.value;
 const exams=meta.exams.filter(e=>!selected.sessionId||e.sessionId===selected.sessionId);
 opts(exam,choices(exams),selected.examId,'Examination');if(!exam.value){
   const running=exams.filter(e=>e.status==='ACTIVE'&&e.start<=schoolDay317()&&e.end>=schoolDay317());
   if(exams.length===1)exam.value=exams[0].id;else if(running.length===1)exam.value=running[0].id;
 }selected.examId=exam.value;
 const ex=exams.find(e=>e.id===selected.examId),classes=meta.classes.filter(c=>!ex||['classes','annual','intelligence'].includes(active)||ex.classIds.includes(c.id));
 opts(cls,choices(classes),selected.classId,'Class');if(!cls.value&&classes.length===1)cls.value=classes[0].id;selected.classId=cls.value;
 const available=scopedSections(meta,selected.sessionId,selected.classId);section.replaceChildren(uiOption('No section',''),...available.filter(Boolean).map(s=>new Option(s,s)));section.value=available.includes(selected.section)?selected.section:available.length===1?available[0]:'';if(!section.value&&available.length===1&&available[0])section.value=available[0];selected.section=section.value;
}
for(const [key,id] of Object.entries({sessionId:'examSession',examId:'examExam',classId:'examClass',section:'examSection'})){
 $(id).onchange=()=>{if(dirty&&!confirmMsg('Discard unsaved marks?')){$(id).value=selected[key];return;}dirty=false;selected[key]=$(id).value;if(key==='sessionId'){selected.examId='';selected.classId='';selected.section='';}if(key==='examId'){selected.classId='';selected.section='';}if(key==='classId')selected.section='';refreshFilters();run(renderTab);};
}
function renderMenu(){
 const label=h('label','Exam management feature',{class:'exam-menu-label'}),select=h('select','',{'aria-label':'Exam management feature'}),search=h('input','',{type:'search',class:'exam-menu-search',placeholder:'Search exam features','aria-label':'Search exam features'});
 function fill(){const groups=examGroups(meta.tabs,LABEL).map(g=>({...g,items:g.items.filter(x=>matchesText(search.value,x.label,x.id,g.group,tr?.t(x.label),tr?.t(g.group)))})).filter(g=>g.items.length),nodes=groups.map(g=>{const opt=h('optgroup','',{label:g.group});opt.append(...g.items.map(x=>uiOption(x.label,x.id)));return opt;});
 select.replaceChildren(uiOption(groups.length?'Choose a feature':'No matching feature',''),...nodes);select.value=groups.some(g=>g.items.some(x=>x.id===active))?active:'';select.disabled=!groups.length;}
 let timer;search.oninput=()=>{clearTimeout(timer);timer=setTimeout(fill,120);};fill();select.onchange=()=>{if(select.value)run(async()=>{await selectTab(select.value);if(select.isConnected)select.value=active;});};
 label.append(select);menu.replaceChildren(search,label);hideFilters();
}
const NEED_EXAM=new Set(['marks','results','merit','supplementary','reports','syllabus','attendance','assessments','seating','marksheet','admit','exams','timetable','invigilation']);
const NEED_CLASS=new Set(['marks','results','merit','supplementary','reports','syllabus','attendance','assessments','seating','marksheet','admit','exams','classes','annual','timetable','invigilation','intelligence']);
function hideFilters(){const scope=['subjects','permissions','history','sessions'].includes(active);$('examSession').closest('label').hidden=scope;$('examExam').closest('label').hidden=!NEED_EXAM.has(active);$('examClass').closest('label').hidden=!NEED_CLASS.has(active);$('examSection').closest('label').hidden=!NEED_CLASS.has(active);document.querySelector('.exam-filters').hidden=scope;}

async function selectTab(k){if(dirty&&!confirmMsg('Discard unsaved marks?'))return;dirty=false;active=k;refreshFilters();renderMenu();await renderTab();}
async function reloadAfter(text){await refreshMeta();await renderTab();notify(text);}
async function open(force=false){if(loading)return loading;loading=run(async()=>{await refreshMeta(force);if(!meta.tabs.length)return;if(!meta.tabs.includes(active))active=meta.tabs[0];refreshFilters();renderMenu();await renderTab();}).finally(()=>loading=null);return loading;}
$('examRefresh').onclick=()=>{if(dirty&&!confirmMsg('Discard unsaved marks?'))return;dirty=false;metaLoader.invalidate();open(true);};
document.addEventListener('click',e=>{if(dirty&&!$('examPanel').hidden&&(e.target.closest?.('[data-tab]:not([data-tab="exam"])')||e.target.closest?.('#backPage'))){if(!confirmMsg('Discard unsaved marks?')){e.preventDefault();e.stopImmediatePropagation();return;}dirty=false;}},true);
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-tab="exam"]');if(b&&!b.hidden)queueMicrotask(open);});
addEventListener('portalnavigate',e=>{if(e.detail==='exam')queueMicrotask(open);});
addEventListener('navigationaccess',e=>{if(!e.detail.exam){metaLoader.invalidate();meta=null;root.replaceChildren();menu.replaceChildren();dirty=false;}else if(!meta&&!$('examPanel').hidden)open();});
let previousGrant=null;addEventListener('snapshotrefresh',e=>{if(e.detail.role==='ADMIN')return;const grant=e.detail.permissions?.examGrant,signature=JSON.stringify(grant||null);if(!grant?.enabled){metaLoader.invalidate();meta=null;root.replaceChildren();menu.replaceChildren();dirty=false;}else if(previousGrant!==null&&previousGrant!==signature){metaLoader.invalidate();meta=null;root.replaceChildren();menu.replaceChildren();dirty=false;say('Examination permissions changed. Reload the authorized workspace.');if(!$('examPanel').hidden)open();}previousGrant=signature;});
let examAccessSignature=null;
let waExam=false
async function examDelivery(studentId,kind,email22=false){
 const {examId,classId,section}=ctx()
 const text=kind==='MARKSHEET'?'Published marksheet':'Examination admit card'
 const data={email22,op:'communication',mode:'reports',part:'docs',ids:['U.'+studentId],kind,examId,classId,section,request:crypto.randomUUID(),month:new Date().toISOString().slice(0,7),text}
 const result=await api('institution',{...data,direct:true},{fresh:true})
 notify(result?.duplicate?'Already requested · '+result.status:'Message queued')
}
addEventListener('institutionaccess',e=>{
 waExam=e.detail.permissions?.modules?.communication&&e.detail.permissions?.capabilities?.wa_docs?.includes('create')

 const p=e.detail.permissions,signature=JSON.stringify([e.detail.userId,Object.entries(p?.modules||{}).filter(([k])=>['exam','marks','timetable','permissions','reports'].includes(k)||k.startsWith('exam_')),Object.entries(p?.capabilities||{}).filter(([k])=>['exam','marks','timetable','permissions','reports'].includes(k)||k.startsWith('exam_'))]);
 const changed=examAccessSignature!==null&&examAccessSignature!==signature;examAccessSignature=signature;
 if(changed){metaLoader.invalidate();meta=null;loadSeq++;root.replaceChildren();menu.replaceChildren();dirty=false;if(!$('examPanel').hidden){if(loading)loading.finally(()=>{if(!$('examPanel').hidden&&!meta)open(true);});else open(true);}}
});
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
function sessionFields(old={}){const y=new Date().getFullYear(),suggest=range(y-2,y+5).map(v=>v+'-'+String(Number(v)+1).slice(-2));return [choose('name','Academic session',[...suggest,...known('sessions','name')],old.name||(!known('sessions','name').includes(meta.currentSession)?meta.currentSession:'')||suggest.find(v=>Number(v.slice(0,4))>=y&&!known('sessions','name').includes(v))||suggest[2]),f('start','Start date','date',old.start||''),f('end','End date','date',old.end||''),sel('status','Status',['ACTIVE','CLOSED','ARCHIVED'].map(x=>({value:x,label:x})),old.status||'ACTIVE'),reason('Reason for changing existing session',false)];}
const SUBJECT_PRESETS=[['HI','Hindi','हिन्दी'],['EN','English','अंग्रेजी'],['SA','Sanskrit','संस्कृत'],['MA','Mathematics','गणित'],['SC','Science','विज्ञान'],['SS','Social Science','सामाजिक विज्ञान'],['CO','Computer','कम्प्यूटर'],['RE','Supplementary Reading','सहायक वाचन']];
function subjectFields(old={}){return [choose('name','Subject name',[...SUBJECT_PRESETS.map(x=>x[1]),...known('subjects','name')],old.name||''),choose('code','Subject code',[...SUBJECT_PRESETS.map(x=>x[0]),...known('subjects','code')],old.code||''),choose('hindi','Hindi name',[...SUBJECT_PRESETS.map(x=>x[2]),...known('subjects','hindi')],old.hindi||'',{required:false}),choose('category','Category',['General','Language','Mathematics','Science','Social Science','Computer','Optional','Co-curricular',...known('subjects','category')],old.category||'General'),numberChoice('order','Display order',range(0,30),old.order??0,{min:0,max:999}),sel('templateSlot','Official report subject slot',['hindi','english','sanskrit','mathematics','science','socialScience','computer','reading'].map(x=>({value:x,label:x})),old.templateSlot||'',{required:false}),chk('active','Active',old.active!==false)];}
function examFields(old={}){return [choose('name','Examination name',[...EXAM_TYPES.map(x=>x+' Examination'),...known('exams','name')],old.name||''),choose('type','Examination type',[...EXAM_TYPES,...known('exams','type')],old.type||''),f('classIds','Applicable classes','multi',old.classIds||[],choices(meta.classes.filter(x=>x.active))),sel('gradeId','Grading rule version',choices(meta.grades.filter(g=>g.sessionId===selected.sessionId)),old.gradeId||''),f('start','Exam start','date',old.start||''),f('end','Exam end','date',old.end||''),dt('open','Marks entry opens',fromIso(old.open)),dt('close','Marks entry closes',fromIso(old.close)),numberChoice('overallPass','Minimum overall percentage',range(0,100),old.overallPass??0,{min:0,max:100}),sel('absentPolicy','Absent calculation',[{value:'FAIL',label:'Count as zero and fail compulsory component'},{value:'EXCLUDE',label:'Exclude from total'}],old.absentPolicy||'FAIL'),chk('allowExempt','Allow exempt status',!!old.allowExempt),sel('templateSlot','Official marksheet term',['quarterly','halfYearly','annual','supplementary'].map(x=>({value:x,label:x})),old.templateSlot||'',{required:false}),txt('instructions','Instructions',old.instructions||'',{required:false}),sel('status','Status',['ACTIVE','CANCELLED','ARCHIVED'].map(x=>({value:x,label:x})),old.status||'ACTIVE'),reason('Reason for examination change',false)];}
function editSession(old={}){makeDialog(old.id?'Update session':'New session',d=>{const {controls:c}=form(d,sessionFields(old),async o=>{if(old.id&&!confirmMsg('Confirm session update?'))return;await call('sessionSave',{...o,id:old.id,confirm:!!old.id});d.close();await reloadAfter('Academic session saved.');});const fill=()=>{const y=c.name.read().match(/^(\d{4})-\d{2,4}$/);if(y&&!old.id){if(!c.start.value)c.start.value=y[1]+'-04-01';if(!c.end.value)c.end.value=(Number(y[1])+1)+'-03-31';}};c.name.addEventListener('change',fill);fill();});}
function editSubject(old={}){makeDialog(old.id?'Update subject':'Add subject',d=>{const {controls:c}=form(d,subjectFields(old),async o=>{await call('subjectSave',{...o,id:old.id});d.close();await reloadAfter('Subject saved.');});if(!old.id)c.name.addEventListener('change',()=>{const v=SUBJECT_PRESETS.find(x=>x[1]===c.name.read());if(v){c.code.write(v[0]);c.hindi.write(v[2]);const slot={HI:'hindi',EN:'english',SA:'sanskrit',MA:'mathematics',SC:'science',SS:'socialScience',CO:'computer',RE:'reading'}[v[0]];if(slot)c.templateSlot.value=slot;}});});}
function editExam(old={}){req('sessionId');let fields=examFields(old);
 if(!admin()){fields=fields.filter(f=>!['gradeId','overallPass','absentPolicy','allowExempt','templateSlot','status'].includes(f.key));
  if(old.id)fields=fields.filter(f=>!['open','close','type','classIds'].includes(f.key)).map(f=>f.key==='reason'?reason('Reason for schedule revision'):f);
  else{fields=fields.filter(f=>f.key!=='reason');fields.unshift(sel('ruleSourceId','Use administrator exam policy',choices(meta.exams.filter(e=>e.sessionId===selected.sessionId&&e.policyOwner==='ADMIN'))));}
 }
 makeDialog(old.id?'Update examination':'Create examination',d=>{const {controls:c}=form(d,fields,async o=>{if(!admin()&&old.id){o=confirmReason(o,'Confirm examination revision?');o.classIds=old.classIds;}else if(o.status&&o.status!=='ACTIVE'||admin()&&old.id&&o.reason?.trim())o=confirmReason(o,'Confirm examination change?');await call('examSave',{...o,id:old.id,sessionId:selected.sessionId,open:iso(o.open),close:iso(o.close)});d.close();await reloadAfter('Examination saved.');});if(!old.id){
 const ses=meta.sessions.find(x=>x.id===selected.sessionId);
 for(const k of ['start','end'])if(ses){c[k].min=ses.start;c[k].max=ses.end;}
 c.type?.addEventListener('change',()=>{const type=c.type.read();if(type&&!c.name.read())c.name.write(type+' Examination');const slot={Quarterly:'quarterly','Half Yearly':'halfYearly',Annual:'annual',Supplementary:'supplementary'}[type];if(slot&&c.templateSlot&&!c.templateSlot.value)c.templateSlot.value=slot;});
 const dates=()=>{if(c.start.value&&!c.end.value)c.end.value=c.start.value;if(c.end.value){if(!c.open.value)c.open.value=c.end.value+'T16:00';if(!c.close.value){const date=new Date(c.end.value+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+7);c.close.value=date.toISOString().slice(0,10)+'T18:00';}}};c.start.addEventListener('change',dates);c.end.addEventListener('change',dates);
 }});}
function editComponent(old={}){req('examId');req('classId');const section=old.id?old.section:selected.section;const assignments=meta.classSubjects.filter(x=>x.active&&x.classId===selected.classId&&x.sessionId===selected.sessionId&&(!x.section||x.section===section));makeDialog('Marking component',d=>form(d,[sel('subjectId','Assigned subject',choices(meta.subjects.filter(s=>assignments.some(a=>a.subjectId===s.id))),old.subjectId||''),choose('name','Component name',[...COMPONENT_NAMES,...known('components','name')],old.name||'Written'),numberChoice('max','Maximum marks',['10','20','25','30','40','50','60','70','75','80','90','100','150','200'],old.max??100,{min:.01,max:100000}),numberChoice('pass','Passing marks',range(0,100),old.pass??33,{min:0,max:100000}),sel('decimals','Allowed decimal places',options(range(0,3)),String(old.decimals??0)),chk('includeTotal','Include in overall total',old.includeTotal!==false)],async o=>{await call('componentSave',{...o,id:old.id,examId:selected.examId,classId:selected.classId,section});d.close();await reloadAfter('Marking component saved.');}));}
function rosterFields(container,filter,fn){req('examId');req('classId');const comps=meta.components.filter(c=>c.examId===selected.examId&&c.classId===selected.classId&&(!c.section||c.section===selected.section)&&filter(c));const choicesC=comps.map(c=>({value:c.id,label:name('subjects',c.subjectId)+' — '+c.name+' ('+c.max+')'}));form(container,[sel('componentId','Subject and component',choicesC)],o=>fn(o.componentId), 'Load students');}
function contextSubjects(){return [...new Set(meta.components.filter(c=>c.examId===selected.examId&&c.classId===selected.classId&&(!c.section||c.section===selected.section)).map(c=>c.subjectId))].map(id=>({value:id,label:name('subjects',id)}));}
function download(text,filename){const blob=new Blob([text],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=h('a','');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
const csvCell=v=>'"'+String(v??'').replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';
function downloadRows(headers,rows,filename){download([headers,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n'),filename);}
function marksControl(component,student){
 const max=component.max,precision=component.decimals,pick=markOptions(max,precision),label='Marks for '+student.name;
 if(pick){const e=h('select','',{'aria-label':label});opts(e,options(pick),'','Choose marks');return {element:e,input:e,get:()=>e.value,set:v=>{e.value=v===''?'':String(Number(v));},disable:v=>e.disabled=v,valid:()=>e.value!==''&&e.checkValidity(),focus:()=>e.focus(),on:fn=>e.addEventListener('change',fn),disabled:()=>e.disabled};}
 if(max<=200&&precision>0){
  // Split decimal digits rather than materializing hundreds/thousands of options per student.
  const wrap=h('div','',{class:'exam-decimal-marks'}),whole=h('select','',{'aria-label':label}),digits=Array.from({length:precision},(_,i)=>h('select','',{'aria-label':'Decimal digit '+(i+1)+' for '+student.name}));
  opts(whole,options(range(0,Math.floor(max))),'','Whole');wrap.append(whole,h('span','.'));
  for(const d of digits){d.replaceChildren(...range(0,9).map(x=>new Option(x,x)));d.value='0';wrap.append(d);}
  const get=()=>whole.value===''?'':whole.value+'.'+digits.map(d=>d.value).join('');
  return {element:wrap,input:whole,get,set:v=>{if(v===''){whole.value='';digits.forEach(d=>d.value='0');return;}const [w,fraction='']=Number(v).toFixed(precision).split('.');whole.value=w;digits.forEach((d,i)=>d.value=fraction[i]||'0');},disable:v=>{whole.disabled=v;digits.forEach(d=>d.disabled=v);},valid:()=>get()!==''&&Number(get())<=max,focus:()=>whole.focus(),on:fn=>[whole,...digits].forEach(e=>e.addEventListener('change',fn)),disabled:()=>whole.disabled};
 }
 // Exceptional large maxima use the numeric keypad rather than tens of thousands of choices.
 const e=h('input','',{type:'number',min:'0',max:String(max),step:String(10**-precision),'aria-label':label});e.inputMode='decimal';return {element:e,input:e,get:()=>e.value,set:v=>e.value=v,disable:v=>e.disabled=v,valid:()=>e.value!==''&&e.checkValidity(),focus:()=>e.focus(),on:fn=>e.addEventListener('input',fn),disabled:()=>e.disabled};
}
async function marksPanel(box,componentId){
 const d=await call('roster',{componentId,section:selected.section});box.querySelector('.exam-mark-area')?.remove();const area=h('div','',{class:'exam-mark-area'});box.append(area);
 p(area,d.exam.name+' · '+name('subjects',d.component.subjectId)+' / '+d.component.name+' · Maximum '+d.component.max+' · Passing '+d.component.pass);
 if(!d.canEnter)p(area,'Entry is read-only or outside the configured window.');
 const search=h('input','',{type:'search',placeholder:'Search student'}),studentPick=h('select','',{'aria-label':'Filter by student'}),only=h('label','Pending only'),check=h('input','',{type:'checkbox'});opts(studentPick,d.students.map(s=>({value:s.id,label:(s.roll?s.roll+' · ':'')+s.name})),null,'All students');check.checked=true;only.append(check);area.append(studentPick,search,only);
 const rowEls=[],state=new Map(),pending=d.students.filter(s=>!s.locked),savedRows=d.students.filter(s=>s.locked);let submissionId=uuid();
 const grade=p=>[...d.grades].reverse().find(b=>p>=b.min)?.grade||'';
 const tRows=d.students.map(s=>{
  if(s.locked)return [s.roll,s.name,s.deleted?'Correction required':s.mark?.status||'Locked',s.mark?.obtained,'—','—','Permanently locked'];
  if(!d.canEnter)return [s.roll,s.name,'Pending','—','—','—','Read only'];
  const status=h('select');status.replaceChildren(new Option('Present','PRESENT'),new Option('Absent','ABSENT'),...(d.exam.allowExempt?[new Option('Exempt','EXEMPT')]:[]));
  const control=marksControl(d.component,s),input=control.input;
  const pct=h('span','—'),g=h('span','—'),badge=h('span','Pending',{class:'exam-badge'});
  function update(){if(status.value!=='PRESENT'){control.set('');control.disable(true);pct.textContent=g.textContent='—';badge.textContent=status.value;}else{control.disable(false);const n=control.get()===''?NaN:Number(control.get());pct.textContent=Number.isFinite(n)&&n>=0&&n<=d.component.max?fmt(n/d.component.max*100)+'%':'—';g.textContent=pct.textContent==='—'?'—':grade(n/d.component.max*100);badge.textContent=control.get()===''?'Pending':!control.valid()?'Invalid mark':n>=d.component.pass?'Draft pass':'Draft fail';}state.set(s.id,{studentId:s.id,marks:control.get()===''?null:Number(control.get()),status:status.value});dirty=true;submissionId=uuid();}
  control.on(update);status.onchange=update;rowEls.push({s,input,control,status,update});return [s.roll,s.name,status,control.element,pct,g,badge];
 });
 const t=table(area,['Roll','Student','Status','Obtained','Percentage','Grade','Record'],tRows);
 const progress=h('p');progress.setAttribute('aria-live','polite');area.insertBefore(progress,area.firstChild);
 function tally(){
  const left=rowEls.filter(x=>x.status.value==='PRESENT'&&(x.control.get()===''||!Number.isFinite(Number(x.control.get()))||Number(x.control.get())<0||Number(x.control.get())>d.component.max));
  progress.textContent=!d.canEnter?savedRows.length+' locked · '+pending.length+' pending':savedRows.length+' locked · '+(pending.length-left.length)+' entered · '+left.length+' to check';
  return left;
 }
 area.addEventListener('input',tally);area.addEventListener('change',tally);tally();
 if(d.canEnter&&pending.length)area.append(button('Next missing mark',()=>{const next=tally()[0];if(!next){notify('All pending rows have entries. Review before locking.');return;}studentPick.value='';search.value='';filter();next.control.focus();},true));
 else if(meta.tabs.includes('results')&&can('result.view'))area.append(button('View class results',()=>selectTab('results')));
 function filter(){const q=search.value.toLowerCase();[...t.tBodies[0].rows].forEach((r,i)=>{const s=d.students[i];r.hidden=!!(studentPick.value&&studentPick.value!==s.id)||(!s.name.toLowerCase().includes(q)&&!String(s.roll).includes(q))||(check.checked&&s.locked);});}search.oninput=check.onchange=filter;studentPick.onchange=()=>{if(studentPick.value&&d.students.find(s=>s.id===studentPick.value)?.locked)check.checked=false;filter();};filter();
 for(let i=0;i<rowEls.length;i++)rowEls[i].input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();rowEls.slice(i+1).find(r=>!r.control.disabled()&&!r.input.closest('tr')?.hidden)?.control.focus();}});
 if(d.canEnter&&pending.length){
  const actions=h('div','',{class:'exam-actions'}),upload=h('input','',{type:'file',accept:'.csv,.tsv,.xlsx'});upload.hidden=true;
  actions.append(button('Download CSV template',()=>downloadRows(['StudentID','ObtainedMarks','Status'],pending.map(s=>[s.id,'','PRESENT']),'marks-template.csv'),true),button('Import CSV / Excel',()=>upload.click(),true),upload);
  upload.onchange=()=>run(async()=>{const file=upload.files[0];if(!file)return;try{const rows=/\.xlsx$/i.test(file.name)?await readWorkbook(file):parseDelimited(await file.text());const seen=new Set(),changes=[];
   for(const r of rows){const id=String(r.StudentID??r.studentId??'').trim(),row=rowEls.find(x=>x.s.id===id),status=String(r.Status||'PRESENT').toUpperCase(),raw=r.ObtainedMarks??r.marks??'';
    if(!row||seen.has(id)||!['PRESENT','ABSENT','EXEMPT'].includes(status)||status==='EXEMPT'&&!d.exam.allowExempt)throw Error('Invalid, duplicate, unauthorized or locked student in import: '+id);
    if(status==='PRESENT'&&(raw===''||!Number.isFinite(Number(raw))||Number(raw)<0||Number(raw)>d.component.max||Math.abs(Number(raw)*10**d.component.decimals-Math.round(Number(raw)*10**d.component.decimals))>1e-7))throw Error('Invalid obtained marks for '+id);if(status!=='PRESENT'&&raw!=='')throw Error('Absent/exempt record contains marks');seen.add(id);changes.push({row,status,raw});}
   for(const {row,status,raw} of changes){row.status.value=status;row.control.set(raw);row.update();}tally();notify(changes.length+' draft rows imported. Review before finalizing.');}finally{upload.value='';}});
  actions.append(button('Preview and final submit',async()=>{const batch=[...state.values()].filter(m=>m.status!=='PRESENT'||m.marks!==null);if(!batch.length)throw Error('Enter marks first');for(const m of batch){const row=rowEls.find(r=>r.s.id===m.studentId);if(m.status==='PRESENT'&&(!row.control.valid()||m.marks===null))throw Error('Invalid marks: '+row.s.name);}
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
  if(admin()&&r.publication)action.append(button('Withdraw',async()=>{makeDialog('Withdraw published result',d=>form(d,[reason('Reason for withdrawal')],async o=>{await call('withdraw',{id:r.publication.id,...confirmReason(o,'Withdraw this published result?')});d.close();await renderTab();}));},true));
  if(can('marksheet.print')&&r.publication)action.append(button('Print marksheet',()=>printStudent(r.studentId,'markPrint'),true));
  if(waExam&&can('marksheet.print')&&r.publication)action.append(button('Get on WhatsApp',()=>examDelivery(r.studentId,'MARKSHEET'),true),button('Email marksheet',()=>examDelivery(r.studentId,'MARKSHEET',true),true));
  return [r.roll,r.name,fmt(r.obtained),fmt(r.max),fmt(r.percentage),r.grade||'—',r.status,r.rank??'—',r.publication?'Published':'Unpublished',action];
 });
 table(box,['Roll','Student','Obtained','Maximum','%','Grade','Result','Rank','Publication','Actions'],tableRows);
 p(box,d.completeCount+' / '+list.length+' complete');
 if(mode==='results'&&can('result.publish'))box.append(button('Publish complete class',async()=>{if(!confirmMsg('Publish complete results for selected class/section?'))return;const r=await call('publish',{...ctx(),confirm:true});await renderTab();notify(r.published+' published; '+r.alreadyPublished+' already published.');}));
 if(mode==='reports'&&can('report.export'))box.append(button('Export authorized CSV',()=>downloadRows(['Roll','Student','Obtained','Maximum','Percentage','Grade','Status','Rank'],list.map(r=>[r.roll,r.name,r.obtained,r.max,r.percentage,r.grade,r.status,r.rank]),'exam-results.csv')));
 if(mode==='reports'&&can('report.print'))box.append(button('Print tabulation',async()=>{const data=await call('reportResults',{...ctx(),format:'print'});await printTable('Examination tabulation', ['Roll','Student','Obtained','Maximum','Percentage','Grade','Status','Rank'],data.results.map(r=>[r.roll,r.name,fmt(r.obtained),fmt(r.max),fmt(r.percentage),r.grade,r.status,r.rank]));}));
}
function correction(m,subject,student,done){makeDialog('Administrator correction',d=>{p(d,student+' · '+subject+' · Previous: '+fmt(m.obtained)+' / '+m.max+' · Version '+m.version);form(d,[sel('status','Status',['PRESENT','ABSENT',...(meta.exams.find(e=>e.id===selected.examId)?.allowExempt||m.status==='EXEMPT'?['EXEMPT']:[])].map(x=>({value:x,label:x})),m.status==='PENDING'?'PRESENT':m.status),numberChoice('marks','Corrected obtained marks',range(0,Math.min(200,Math.floor(m.max))),m.obtained??'',{required:false,min:0,max:m.max}),chk('remove','Audited soft deletion',false),reason('Mandatory correction reason')],async o=>{o=confirmReason(o,'Confirm correction and withdraw affected published results?');await call('markCorrect',{...o,id:m.markId,version:m.version,marks:o.status==='PRESENT'&&o.marks!==''?Number(o.marks):null});d.close();await done();notify('Correction committed; affected results must be republished.');});});}
async function printStudent(studentId,op){const data=await call(op,{...ctx(),studentId});const mod=await import('./academic-exam-print.js?v=2026.12.22');const html=op==='admitPrint'?mod.admitHTML(data):mod.marksheetHTML(data);await platformCall('print',[html,op==='admitPrint'?'exam-report':'marksheet'],120000);}
async function printTable(title,headers,rows){const mod=await import('./academic-exam-print.js?v=2026.12.22');await platformCall('print',[mod.tableHTML(meta.school,title,headers,rows),'exam-report'],120000);}
async function showTTForm(box,old={}){
 if(!selected.sessionId)throw Error('Choose session');const staff=choices(meta.staff),rooms=choices(meta.rooms.filter(r=>r.active)),sessionId=selected.sessionId;
 const original=await call('substituteOptions',{sessionId});
 const {controls:c}=form(box,[sel('timetableType','Timetable type',options(TT_TYPES),old.timetableType||(active==='invigilation'?'INVIGILATION':'EXAM')),choose('title','Title',['Examination','Class period','Practical examination','Invigilation','Staff duty','Substitute period','Extra class','School event',...original.map(r=>r.title)],old.title||'Examination'),sel('examId','Exam',choices(meta.exams.filter(e=>e.sessionId===sessionId)),old.examId||selected.examId,{required:false}),sel('classId','Class',choices(meta.classes),old.classId||selected.classId,{required:false}),sectionField('Section',old.section??selected.section,sessionId,old.classId||selected.classId),sel('subjectId','Subject',choices(meta.subjects),old.subjectId||'',{required:false}),f('date','Date','date',old.date||''),timeChoice('start','Start',old.start||'10:00'),timeChoice('end','End',old.end||'11:30'),sel('staffId','Staff',staff,old.staffId||'',{required:false}),sel('roomId','Room',rooms,old.roomId||'',{required:false}),sel('originalId','Original schedule for substitute',original.map(r=>({value:r.id,label:r.date+' · '+r.start+' · '+r.title})),old.originalId||'',{required:false}),reason('Reason when rescheduling',!!old.id)],async o=>{if(old.id)o=confirmReason(o,'Reschedule this timetable entry?');await call('timetableSave',{...o,id:old.id,sessionId});box.closest('.exam-dialog')?.close();await renderTab();notify('Timetable saved as draft.');},old.id?'Save revised schedule':'Save draft');
 function sync(){
  const kind=c.timetableType.value,ex=meta.exams.find(e=>e.id===c.examId.value),classes=meta.classes.filter(x=>!ex||ex.classIds.includes(x.id));
  opts(c.classId,choices(classes),c.classId.value,'Select class');if(classes.length===1&&!c.classId.value)c.classId.value=classes[0].id;
  const ids=new Set((ex?meta.components.filter(r=>r.examId===ex.id&&(!c.classId.value||r.classId===c.classId.value)&&(!r.section||r.section===c.section.read())):meta.classSubjects.filter(r=>r.sessionId===sessionId&&(!c.classId.value||r.classId===c.classId.value)&&(!r.section||r.section===c.section.read())&&r.active)).map(x=>x.subjectId));
  const list=meta.subjects.filter(r=>ids.has(r.id)||!ex&&!c.classId.value);
  opts(c.subjectId,choices(list),c.subjectId.value,'Select subject');if(list.length===1&&!c.subjectId.value)c.subjectId.value=list[0].id;
  c.examId.required=['EXAM','PRACTICAL','INVIGILATION'].includes(kind);c.classId.required=c.subjectId.required=kind==='EXAM';c.originalId.required=kind==='SUBSTITUTE';c.originalId.closest('label').hidden=kind!=='SUBSTITUTE';if(kind!=='SUBSTITUTE')c.originalId.value='';
  if(ex){c.date.min=ex.start;c.date.max=ex.end;if(!c.date.value)c.date.value=ex.start;}else{const ses=meta.sessions.find(s=>s.id===sessionId);c.date.min=ses?.start||'';c.date.max=ses?.end||'';}
 }
 for(const k of ['examId','classId','section','timetableType'])c[k].addEventListener('change',sync);
 c.originalId.onchange=()=>{const r=original.find(x=>x.id===c.originalId.value);if(!r)return;c.examId.value=r.examId||'';c.classId.value=r.classId||'';c.section.write(r.section||'');c.date.value=r.date;c.start.write(r.start);c.end.write(r.end);c.roomId.value=r.roomId||'';sync();c.subjectId.value=r.subjectId||'';};
 sync();
}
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
  if(selected.examId&&selected.classId)box.append(button('Auto-generate exam timetable',()=>makeDialog('Generate timetable',d=>form(d,[timeChoice('start','First period','10:00'),timeChoice('end','Last period ends','16:00'),numberChoice('duration','Exam duration (minutes)',['30','45','60','75','90','120','150','180'],90,{min:1}),numberChoice('gap','Break between exams (minutes)',range(0,60,5),15,{min:0}),numberChoice('dailyLimit','Daily limit',range(1,10),3,{min:1}),f('days','Working weekdays','multi',['1','2','3','4','5','6'],['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((x,i)=>({value:String(i),label:x}))),sel('staffId','Staff',choices(meta.staff),'',{required:false}),sel('roomId','Room',choices(meta.rooms.filter(x=>x.active)),'',{required:false})],async o=>{const result=await call('timetableGenerate',{...ctx(),...o,confirm:false});d.querySelector('.generated-preview')?.remove();const preview=h('div','',{class:'generated-preview'});d.append(preview);table(preview,['Date','Start','End','Subject'],result.planned.map(r=>[r.date,r.start,r.end,name('subjects',r.subjectId)]));if(result.unresolved.length){table(preview,['Unscheduled subject','Conflicts'],result.unresolved.map(x=>[x.name,x.reasons.join('; ')]));p(preview,'No partial schedule saved. Adjust rules and retry.');return;}preview.append(button('Confirm generated timetable',async()=>{if(!confirmMsg('Revalidate and save the conflict-free timetable?'))return;const saved=await call('timetableGenerate',{...ctx(),...o,confirm:true});if(saved.unresolved.length)throw Error('Conflict appeared; generate again');d.close();await renderTab();notify(saved.saved+' draft schedules saved');}));},'Preview generation'))));
  if(admin())box.append(button('Manage rooms',()=>makeDialog('Room management',d=>{table(d,['Room','Capacity','Type'],meta.rooms.map(r=>[r.name,r.capacity,r.type]));form(d,[choose('name','Room name',['Classroom 1','Classroom 2','Classroom 3','Exam Hall','Computer Lab','Science Lab','Library',...known('rooms','name')]),numberChoice('capacity','Capacity',range(10,100,5),30,{min:1,max:10000}),choose('type','Room type',['Classroom','Exam Hall','Laboratory','Library','Other',...known('rooms','type')],'Classroom'),chk('active','Active',true)],async o=>{await call('roomSave',o);d.close();await reloadAfter('Room saved.');});}),true));
 }
}
function gradingEditor(box){
 const template=[{min:0,grade:'E',description:'Needs improvement',points:0},{min:33,grade:'D',description:'Satisfactory',points:1},{min:45,grade:'C',description:'Good',points:2},{min:60,grade:'B',description:'Very good',points:3},{min:75,grade:'A',description:'Excellent',points:4}];
 box.append(button('Create grading version',()=>makeDialog('Configure grade bands',d=>{
  const header=h('div','',{class:'exam-rubric-header'}),title=choiceControl(choose('name','Grading rule name',['Standard A–E','Standard A+–E','School grading','Examination grading',...known('grades','name')],'Standard A–E')),label=h('label','Rule name');label.append(title.wrap);header.append(label);d.append(header);
  const copy=h('select');opts(copy,choices(meta.grades.filter(g=>g.sessionId===selected.sessionId)),null,'Copy existing grade version (optional)');header.append(copy);
  const rows=h('div','',{class:'exam-rubric-rows'});d.append(rows);let state=[];
  function add(b={}){
   const row=h('div','',{class:'exam-rubric-row'}),fields={min:numberChoice('min','Minimum %',range(0,100),b.min??'',{min:0,max:100}),grade:choose('grade','Grade',GRADE_NAMES,b.grade||''),description:choose('description','Description',REMARKS,b.description||'',{required:false}),division:choose('division','Division',['First','Second','Third','Distinction','Pass','Fail'],b.division||'',{required:false}),points:numberChoice('points','Grade points',range(0,10),b.points??'',{min:0,max:100,required:false})};
   const ctr={};for(const [key,fld] of Object.entries(fields)){const c=choiceControl(fld),label=h('label',fld.label);label.append(c.wrap);row.append(label);ctr[key]=c.select;}const entry={row,ctr};state.push(entry);row.append(button('Remove',()=>{state=state.filter(x=>x!==entry);row.remove();},true));rows.append(row);
  }
  function reset(data){rows.replaceChildren();state=[];for(const b of data)add(b);}
  copy.onchange=()=>{const g=meta.grades.find(x=>x.id===copy.value);reset(g?g.bands:template);};reset(template);
  d.append(button('Add grade band',()=>{if(state.length>=30)throw Error('Maximum 30 grade bands');add();},true),button('Save new immutable grading version',async()=>{const bands=validateBands(state.map(({ctr:c})=>({min:c.min.read(),grade:c.grade.read(),description:c.description.read(),division:c.division.read(),points:c.points.read()===''?null:Number(c.points.read())})));if(!title.select.read())throw Error('Select grading rule name');await call('gradeSave',{sessionId:selected.sessionId,name:title.select.read(),bands});d.close();await reloadAfter('New immutable grading version saved.');}));
 })));
}
function annualEditor(box){
 if(!selected.classId){p(box,'Select a class to configure the annual calculation.');return;}
 const exams=meta.exams.filter(e=>e.sessionId===selected.sessionId&&e.classIds.includes(selected.classId));
 const weights=h('div','',{class:'exam-weight-grid'}),weightFields=new Map();let bestControl;
 const {controls:c,form:frm,save}=form(box,[choose('name','Annual rule name',['Annual Progress Report','Annual Combined Result','Weighted Annual Result','Final Examination Result'],'Annual Progress Report'),sel('mode','Calculation method',options(['COMBINED','WEIGHTED','BEST','FINAL']),'COMBINED'),f('exams','Included examinations','multi',[],choices(exams),{max:30}),sel('best','Best-of count',options(['1']),'1',{required:false}),sel('gradeId','Annual grade version',choices(meta.grades.filter(g=>g.sessionId===selected.sessionId))),numberChoice('overallPass','Minimum overall %',range(0,100),0,{min:0,max:100})],async o=>{const map=Object.fromEntries([...weightFields].map(([id,el])=>[id,el.read()]));const items=validateAnnual(o.mode,o.exams,map,o.best);await call('annualSave',{...o,sessionId:selected.sessionId,classId:selected.classId,exams:items});await renderTab();notify('Annual rule version created.');});
 frm.insertBefore(weights,save);
 function sync(){
  const current=Object.fromEntries([...weightFields].map(([id,el])=>[id,el.read()])),ids=selectedValues(c.exams),mode=c.mode.value;weights.replaceChildren();weightFields.clear();weights.hidden=mode!=='WEIGHTED';c.best.closest('label').hidden=mode!=='BEST';
  opts(c.best,options(range(1,Math.max(1,ids.length))),c.best.value||'1');if(!c.best.value)c.best.value='1';
  if(mode==='WEIGHTED'){for(const id of ids){const label=h('label',name('exams',id)+' weight (%)'),v=choiceControl(numberChoice('weight','Weight',range(1,100),current[id]||'',{min:.01,max:100}));label.append(v.wrap);weights.append(label);weightFields.set(id,v.select);}}
 }
 c.exams.onchange=c.mode.onchange=sync;sync();
}
function categoryEditor(box,cats){
 const available=[...new Set([...ASSESSMENT_NAMES,...cats])],extra=new Set();
 const {controls:c,form:frm,save}=form(box,[f('categories','Assessment categories','multi',cats.length?cats:ASSESSMENT_NAMES,options(available)),choose('additional','Add custom category',[],'',{required:false})],async o=>{const selectedCats=[...new Set(o.categories)];if(!selectedCats.length)throw Error('Select assessment categories');await call('categoriesSave',{sessionId:selected.sessionId,categories:selectedCats});await renderTab();notify('Categories saved.');},'Save categories');
 frm.insertBefore(button('Add custom category to selection',()=>{const name=c.additional.read().trim();if(!name)return;extra.add(name);c.categories.replaceChoices(options([...available,...extra]),[...selectedValues(c.categories),name]);c.additional.write('');},true),save);
}
function permissionEditor(box,staff){
 const staffById=new Map(staff.map(x=>[x.id,x])),all=a=>[{value:'*',label:'All (explicit grant)'},...a],scopeKeys=['sessionId','examId','classId','section','subjectId','department','timetableType'];
 const roles=['TEACHER','EMPLOYEE'];
 table(box,['Staff','Role','Permissions','Status','Action'],staff.map(x=>[x.name,x.role,(x.grant?.actions?.length||0)+' granted',x.grant?.enabled?'Enabled':'Restricted',button('Configure',()=>edit(x.id),true)]));
 box.append(button('Configure exam permissions',()=>edit()));
 function edit(initialId=''){
  const initial=staffById.get(initialId),initialRole=initial?.role||'TEACHER';
  makeDialog('Teacher and employee exam permissions',d=>{
   p(d,'Choose a role, staff and permitted features. Checked means grant. Empty scopes deny applicable requests. Backend restrictions always apply.');
   const grantSummary=h('p','',{class:'exam-permission-summary','role':'status'});d.append(grantSummary);
   const presets={none:[],marks:['marks.enter','marks.view'],classReview:['marks.view','assessment.view','assessment.enter','result.view','annual.view','marksheet.print'],timetable:['timetable.view','timetable.manage','timetable.publish','timetable.print'],examAttendance:['examAttendance.view','examAttendance.enter'],reports:['report.export','report.print','admit.print']};
   const {controls:c,form:formEl,save}=form(d,[
    sel('role','Staff role',roles.map(value=>({value,label:value==='TEACHER'?'Teacher':'Employee'})),initialRole),
    f('userIds','Select staff','multi',initialId?[initialId]:[],choices(staff.filter(x=>x.role===initialRole)),{max:100}),
    sel('enabled','Exam access',[{value:'GRANT',label:'Grant selected permissions'},{value:'RESTRICT',label:'Restrict exam access'}],initial?.grant?.enabled===false?'RESTRICT':'GRANT'),
    sel('template','Permission template',[{value:'none',label:'Build custom permission set'},{value:'marks',label:'Subject teacher — marks entry'},{value:'classReview',label:'Class teacher — results and assessments'},{value:'timetable',label:'Timetable and duties'},{value:'examAttendance',label:'Examination attendance'},{value:'reports',label:'Reports and admit cards'},...staff.filter(x=>x.grant).map(x=>({value:'staff:'+x.id,label:'Copy '+x.name+' ('+x.role.toLowerCase()+')'}))],'none'),
    f('actions','Allowed features','multi',[],[],{required:false}),
    f('sessionId','Academic sessions','multi',[],all(choices(meta.sessions)),{required:false,exclusiveAll:true}),
    f('examId','Examinations','multi',[],all(choices(meta.exams)),{required:false,exclusiveAll:true}),
    f('classId','Classes','multi',[],all(choices(meta.classes)),{required:false,exclusiveAll:true}),
    f('section','Sections','multi',[],all([{value:'',label:'No section'},...options(meta.sections.filter(Boolean))]),{required:false,exclusiveAll:true}),
    f('subjectId','Subjects','multi',[],all(choices(meta.subjects)),{required:false,exclusiveAll:true}),
    f('department','Departments / staff assignments','multi',[],all(options(staff.map(x=>x.department||'')).map(o=>({...o,label:o.label||'No department'}))),{required:false,exclusiveAll:true}),
    f('timetableType','Timetable types','multi',[],all(options(TT_TYPES)),{required:false,exclusiveAll:true}),
    dt('from','Valid from (optional)'),dt('until','Valid until (optional)'),reason('Mandatory reason')
   ].map(x=>x.type==='datetime-local'?{...x,required:false}:x),async o=>{
    const active=o.enabled==='GRANT';if(!o.userIds.length)throw Error('Select staff');if(active&&!o.actions.length)throw Error('Select at least one permitted feature');
    if(active&&scopeKeys.every(k=>!o[k].length))throw Error('Select the required record scopes; no scope is granted automatically.');
    const scope=Object.fromEntries(scopeKeys.map(k=>[k,o[k].includes('*')?['*']:o[k]]));
    const body=confirmReason({userIds:o.userIds,enabled:active,actions:o.actions,scope,from:iso(o.from),until:iso(o.until),reason:o.reason},'Apply selected permissions to '+o.userIds.length+' staff account(s)?');
    await call('grantSave',body);d.close();await renderTab();notify('Exam permissions updated.');
   },'Save permissions');
   function templateOptions(){const allPresets=[{value:'none',label:'Build custom permission set'},{value:'marks',label:'Subject teacher — marks entry'},{value:'classReview',label:'Class teacher — results and assessments'},{value:'timetable',label:'Timetable and duties'},{value:'examAttendance',label:'Examination attendance'},{value:'reports',label:'Reports and admit cards'}];const allowed=new Set(allowedActions([c.role.value],meta.permissionActions));opts(c.template,[...allPresets.filter(p=>p.value==='none'||(presets[p.value]||[]).some(a=>allowed.has(a))),...staff.filter(x=>x.grant&&x.role===c.role.value).map(x=>({value:'staff:'+x.id,label:'Copy '+x.name+' ('+x.role.toLowerCase()+')'}))],c.template.value||'none');if(!c.template.value)c.template.value='none';}
   function actionItems(){const allowed=new Set(allowedActions([c.role.value],meta.permissionActions));return Object.entries(ACTION_GROUPS).flatMap(([group,arr])=>arr.filter(a=>allowed.has(a)).map(value=>({value,label:ACTION_LABELS[value]||value,group})));}
   function include(ids,id){return !ids.length||ids.includes('*')||ids.includes(id);}
   function filtered(control,items,keep=selectedValues(control)){
    // Preserve existing explicit scope IDs even when the current dependent
    // filter excludes them; show them as saved choices rather than silently revoking.
    const valid=new Set(items.map(x=>x.value));const previous=[...control.options].filter(o=>keep.includes(o.value)&&!valid.has(o.value)).map(o=>({value:o.value,label:o.text+' (saved scope)'}));control.replaceChoices([...items,...previous],keep);
   }
   function scopeChoices(){
    const sessions=selectedValues(c.sessionId),chosenExams=selectedValues(c.examId),classes=selectedValues(c.classId);
    const exams=meta.exams.filter(e=>include(sessions,e.sessionId));filtered(c.examId,all(choices(exams)));
    const classIds=new Set(exams.filter(e=>include(chosenExams,e.id)).flatMap(e=>e.classIds));filtered(c.classId,all(choices(meta.classes.filter(x=>!chosenExams.length||chosenExams.includes('*')||classIds.has(x.id)))));
    const sections=meta.sectionOptions?meta.sectionOptions.filter(x=>include(sessions,x.sessionId)&&include(classes,x.classId)).map(x=>x.section):meta.sections;
    filtered(c.section,all([{value:'',label:'No section'},...options(sections.filter(Boolean))]));
    const subjects=new Set([...meta.components.filter(x=>include(sessions,x.sessionId)&&include(chosenExams,x.examId)&&include(classes,x.classId)),...meta.classSubjects.filter(x=>include(sessions,x.sessionId)&&include(classes,x.classId))].map(x=>x.subjectId));
    filtered(c.subjectId,all(choices(meta.subjects.filter(x=>!subjects.size||subjects.has(x.id)))));
   }
   function updateSummary(){
    const count=selectedValues(c.userIds).length,actions=selectedValues(c.actions).length,active=c.enabled.value==='GRANT',empty=scopeKeys.filter(k=>!selectedValues(c[k]).length).length;
    grantSummary.textContent=count+' staff · '+actions+' features selected · '+(active?(empty?empty+' scope group(s) empty; applicable access denied':'All scope groups configured'):'Exam access will be revoked');
    save.disabled=!count||active&&!actions;
   }
   function apply(g){
    c.actions.replaceChoices(actionItems(),g?.actions||[]);c.enabled.value=g&&g.enabled===false?'RESTRICT':'GRANT';
    // Restore full options before loading a grant to avoid losing existing scope.
    for(const k of scopeKeys){const vals=g?.scope?.[k]||[];const existing=[...c[k].options].map(o=>({value:o.value,label:o.text})),have=new Set(existing.map(o=>o.value));c[k].replaceChoices([...existing,...vals.filter(v=>!have.has(v)).map(value=>({value,label:value===''?'No section':value}))],vals.includes('*')?['*']:vals);}
    c.from.value=fromIso(g?.from);c.until.value=fromIso(g?.until);scopeChoices();updateSummary();
   }
   c.role.onchange=()=>{c.userIds.replaceChoices(choices(staff.filter(x=>x.role===c.role.value)),[]);c.template.value='none';templateOptions();apply(null);};
   c.userIds.onchange=()=>{const ids=selectedValues(c.userIds);if(ids.length===1){c.template.value='none';apply(staffById.get(ids[0])?.grant||null);}updateSummary();};
   c.template.onchange=()=>{const key=c.template.value;if(key.startsWith('staff:'))apply(staffById.get(key.slice(6))?.grant||null);else{const allowed=new Set(allowedActions([c.role.value],meta.permissionActions));setMulti(c.actions,(presets[key]||[]).filter(a=>allowed.has(a)));updateSummary();}};
   for(const k of ['sessionId','examId','classId'])c[k].onchange=()=>{scopeChoices();updateSummary();};
   for(const k of ['actions','section','subjectId','department','timetableType','enabled'])c[k].onchange=updateSummary;
   templateOptions();apply(initial?.grant||null);
  });
 }
}
function examWorkflow(box){
 // Derived from already-authorized metadata. Never creates a session, enrollment,
 // grade policy or exam automatically; an authorized user confirms each change.
 const available=k=>meta.tabs.includes(k),session=meta.sessions.find(x=>x.id===selected.sessionId),exam=meta.exams.find(x=>x.id===selected.examId);
 const hints=[];
 function step(tab,missing,text){if(available(tab)&&missing)hints.push({tab,text});}
 step('sessions',!meta.sessions.some(x=>x.status==='ACTIVE'),'Create an active academic session');
 if(session){
  step('subjects',!meta.subjects.some(x=>x.active),'Configure active subjects');
  if(meta.subjects.some(x=>x.active)){
   step('classes',selected.classId?!meta.classSubjects.some(x=>x.sessionId===session.id&&x.classId===selected.classId&&x.active):!meta.classSubjects.some(x=>x.sessionId===session.id&&x.active),'Configure class-wise subjects and enrollment');
  }
  step('grading',!meta.grades.some(x=>x.sessionId===session.id),'Configure grading rules for this session');
  step('exams',!meta.exams.some(x=>x.sessionId===session.id&&x.status==='ACTIVE'),'Create an examination');
  if(exam&&selected.classId)step('exams',!meta.components.some(x=>x.examId===exam.id&&x.classId===selected.classId),'Set maximum marks and assessment components for the selected class');
 }
 const next=hints.find(x=>x.tab!==active);
 if(next){const row=h('div','',{class:'exam-workflow-hint'});row.append(h('strong','Suggested next step'),h('p',next.text),button('Open '+LABEL[next.tab],()=>selectTab(next.tab),true));box.append(row);}
}
async function renderTab(){
 const seq=++loadSeq;root.replaceChildren();if(!meta||!meta.tabs.includes(active))return;
 const box=group(LABEL[active]);
 if(['dashboard','intelligence'].includes(active)||!selected.sessionId||!selected.examId||active==='marks'&&!meta.components.some(x=>x.examId===selected.examId&&x.classId===selected.classId))examWorkflow(box);
 const needsSession=!['sessions','subjects','permissions','history'].includes(active);if(needsSession&&!selected.sessionId){p(box,'Select an academic session to continue.');return;}const examRequired=['marks','results','merit','supplementary','reports','syllabus','attendance','seating','marksheet','admit'].includes(active);if(examRequired&&(!selected.examId||!selected.classId)){p(box,'Select the examination and class above to continue.');return;}if(examRequired&&scopedSections(meta,selected.sessionId,selected.classId).length>1&&!selected.section&&!scopedSections(meta,selected.sessionId,selected.classId).includes('')){p(box,'Select the applicable section to continue.');return;}if(active==='classes'&&!selected.classId){p(box,'Select class to configure subjects and enrollments.');return;}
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
   form(box,[sel('subjectId','Add subject to class',choices(meta.subjects.filter(s=>s.active))),sectionField('Section (empty = all)'),chk('compulsory','Compulsory',true),chk('active','Active',true)],async o=>{await call('assignSubject',{...ctx(),...o});await reloadAfter('Class subject saved');});
   box.append(button('Capture current student enrollment',async()=>{const list=await call('currentRoster',{classId:selected.classId});makeDialog('Snapshot session enrollment',d=>{p(d,'Existing session enrollments are never overwritten. Choose the actual section and students.');form(d,[sectionField(),f('studentIds','Students','multi',list.map(x=>x.id),choices(list))],async o=>{if(!confirmMsg('Create historical enrollment snapshot for selected students?'))return;const r=await call('enroll',{sessionId:selected.sessionId,classId:selected.classId,...o});d.close();await reloadAfter(r.added+' enrollments created; existing records preserved.');},'Save enrollments');});}));break;
  }
  case 'exams':{
   if(can('exam.create'))box.append(button('Create examination',()=>editExam()));table(box,['Examination','Type','Start','End','Entry deadline','Status','Action'],meta.exams.filter(e=>!selected.sessionId||e.sessionId===selected.sessionId).map(e=>[e.name,e.type,e.start,e.end,new Date(e.close).toLocaleString(),e.status,(can('exam.manage')||can('exam.update'))?button('Edit',()=>{selected.sessionId=e.sessionId;refreshFilters();editExam(e);},true):'—']));
   if(admin()&&selected.examId&&selected.classId){box.append(h('h3','Marking components'),button('Add component',()=>editComponent()));table(box,['Subject','Component','Section','Max','Pass','Precision','Action'],meta.components.filter(c=>c.examId===selected.examId&&c.classId===selected.classId).map(c=>[name('subjects',c.subjectId),c.name,c.section||'All',c.max,c.pass,c.decimals,button('Edit',()=>editComponent(c),true)]));}break;
  }
  case 'grading':{
   req('sessionId');table(box,['Rule version','Name','Bands'],meta.grades.filter(g=>g.sessionId===selected.sessionId).map(g=>[g.id.slice(0,8),g.name,g.bands.map(b=>b.min+'%: '+b.grade).join(' · ')]));
   gradingEditor(box);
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
   req('sessionId');if(can('annual.manage'))annualEditor(box);
   if(can('annual.view')){const rules=await call('annualRules',{sessionId:selected.sessionId});if(!still())return;form(box,[sel('ruleId','Annual calculation rule',choices(rules.filter(r=>!selected.classId||r.classId===selected.classId)))],async o=>{const r=await call('annual',{...o,section:selected.section});box.querySelector('.annual-result')?.remove();const panel=h('div','',{class:'annual-result'});box.append(panel);table(panel,['Roll','Student','Obtained','Maximum','%','Grade','Status','Rank'],r.results.map(x=>[x.roll,x.name,fmt(x.obtained),fmt(x.max),fmt(x.percentage),x.grade,x.status,x.rank]));p(panel,'Promotion eligibility: passing result is advisory only; promotion remains administrator-controlled.');if(can('marksheet.print'))form(panel,[sel('studentId','Student annual marksheet',choices(r.results.filter(x=>x.complete).map(x=>({id:x.studentId,name:x.name})))),sel('format','Print format',[{value:'dynamic',label:'Dynamic annual progress report'},...(!meta.school?.custom?[{value:'original',label:'Original Hindi template (compatible configuration only)'}]:[])],'dynamic')],async s=>{const data=await call(s.format==='original'?'templatePrint':'annualPrint',{ruleId:o.ruleId,studentId:s.studentId,section:selected.section});const mod=await import('./academic-exam-print.js?v=2026.12.22');await platformCall('print',[s.format==='original'?await mod.templateHTML(data):mod.annualHTML(data),s.format==='original'?'marksheet-landscape':'marksheet'],120000);},'Print annual marksheet');},'Calculate annual results');}break;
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
    table(area,['Roll','Student','Examination attendance'],records.map(r=>{if(r.status||!can('examAttendance.enter'))return [r.roll,r.name,r.status||'Pending'];const s=h('select');opts(s,['PRESENT','ABSENT',...(meta.exams.find(e=>e.id===selected.examId)?.allowExempt?['EXEMPT']:[])].map(x=>({value:x,label:x})),null,'Pending');controls.push({id:r.id,s});return [r.roll,r.name,s];}));
    if(can('examAttendance.enter'))area.append(button('Save final attendance',async()=>{const entries=controls.filter(x=>x.s.value).map(x=>({id:x.id,status:x.s.value}));if(!entries.length)throw Error('Select attendance');if(!confirmMsg('Save selected examination attendance records?'))return;const r=await call('attendanceSave',{...ctx(),...o,entries,confirm:true});await renderTab();notify(r.saved+' attendance records saved.');}));
   },'Load attendance');break;
  }
  case 'assessments':{
   req('sessionId');const cats=await call('categories',{sessionId:selected.sessionId});if(!still())return;if(admin())categoryEditor(box,cats);
   if(selected.examId&&selected.classId){
    form(box,[sel('category','Assessment category',cats.map(x=>({value:x,label:x})))],async o=>{const records=await call('assessmentList',{...ctx(),...o});box.querySelector('.exam-assessment-roster')?.remove();const area=h('section','',{class:'exam-assessment-roster'}),controls=[];box.append(area);table(area,['Student','Grade','Remarks'],records.map(r=>{if(r.locked||!can('assessment.enter'))return [r.name,r.value||'Locked / pending',r.remarks];const grade=h('select'),bands=meta.assessmentGrades?.[selected.examId]||meta.grades.find(g=>g.id===meta.exams.find(e=>e.id===selected.examId)?.gradeId)?.bands||[];opts(grade,bands.map(b=>({value:b.grade,label:b.grade+(b.description?' · '+b.description:'')})),'','Select grade');const remark=choiceControl(choose('remarks','Remarks',REMARKS,'',{required:false}));controls.push({id:r.id,grade,remark:remark.select});return [r.name,grade,remark.wrap];}));if(can('assessment.enter'))area.append(button('Finalize assessments',async()=>{const entries=controls.filter(x=>x.grade.value.trim()).map(x=>({id:x.id,value:x.grade.value.trim(),remarks:x.remark.read()}));if(!entries.length)throw Error('Enter grades');if(!confirmMsg('Permanently lock these assessments?'))return;const r=await call('assessmentSave',{...ctx(),...o,entries,confirm:true});await renderTab();notify(r.saved+' assessments saved.');}));},'Load assessment');}break;
  }
  case 'seating':{
   req('examId');req('classId');if(can('seating.view'))form(box,[sel('subjectId','Subject',contextSubjects())],async o=>{const list=await call('seatingList',{...ctx(),...o});box.querySelector('.exam-seat-register')?.remove();const area=h('section','',{class:'exam-seat-register'});box.append(area);table(area,['Student','Room','Seat'],list.map(r=>[r.name,name('rooms',r.roomId),r.seat]));},'View seats');
   if(can('seating.manage'))form(box,[sel('subjectId','Subject',contextSubjects()),sel('roomId','Room',choices(meta.rooms.filter(r=>r.active)))],async o=>{if(!confirmMsg('Allocate sequential unique seats?'))return;const r=await call('seatingSave',{...ctx(),...o,confirm:true});notify(r.saved+' seats allocated.');},'Generate seating');break;
  }
  case 'marksheet':case 'admit':{
   req('examId');req('classId');const isAdmit=active==='admit',list=await call('printRoster',{...ctx(),kind:isAdmit?'admit':'mark'});if(!still())return;
   const printForm322=form(box,[sel('studentId','Student',list.map(x=>({value:x.id,label:x.roll+' • '+x.name})))],o=>printStudent(o.studentId,isAdmit?'admitPrint':'markPrint'),isAdmit?'Print admit card':'Print published marksheet');
   if(waExam)for(const email22 of [false,true])box.append(button(email22?'Email PDF':'Get on WhatsApp',()=>examDelivery(printForm322.controls.studentId.value,isAdmit?'EXAM_ADMIT':'MARKSHEET',email22),true));
   if(!isAdmit&&list.length)form(box,[f('studentIds','Select up to 10 published students','multi',[],choices(list))],async o=>{if(!o.studentIds.length||o.studentIds.length>10)throw Error('Choose one to ten students per print batch');const data=await call('markPrintBatch',{...ctx(),studentIds:o.studentIds});const mod=await import('./academic-exam-print.js?v=2026.12.22');await platformCall('print',[mod.batchHTML(data),'marksheet'],120000);},'Print selected marksheets');
   if(!list.length)p(box,isAdmit?'Enroll students in this session first.':'No published results in the selected class.');break;
  }
  case 'permissions':{
   const staff=await call('grantList');if(!still())return;
   permissionEditor(box,staff);
   break;
  }
  case 'automation':{
   req('sessionId');const r=await call('settingsGet',{sessionId:selected.sessionId});if(!still())return;
   form(box,[chk('autoPublish','Automatically publish fully complete class results after deadline',r.autoPublish===true),chk('deadlineAlerts','Create administrator deadline alerts',r.deadlineAlerts===true),numberChoice('deadlineHours','Hours before deadline',['1','6','12','24','36','48','72','96','120','168'],r.deadlineHours||48,{min:1,max:168}),reason('Reason for automation configuration')],async o=>{await call('settingsSave',{sessionId:selected.sessionId,...confirmReason(o,'Save automated academic actions?')});notify('Automation settings saved. Install the hourly trigger in Apps Script.');});
   p(box,'Mark calculations and entry windows are enforced on each request. Automatic publication is off by default; automatic promotion is not supported.');break;
  }
  case 'history':{const records=await call('history');if(!still())return;table(box,['Time','Actor','Action','Target','Reason','Details'],records.map(r=>[r.at,r.actor,r.action,r.target,r.reason||'',button('View',()=>makeDialog('Audit event',d=>{const pre=h('pre',JSON.stringify(r,null,2));d.append(pre);}),true)]));break;}
 }
}
