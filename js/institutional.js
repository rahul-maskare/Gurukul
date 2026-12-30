import {cmsShortcut} from './bento/UI.js?v=28u7'
import {allowedTabs,TAB_LABELS} from './navigation.js?v=2026.12.22';
import {getBrand,applyBrand,logoFor,logoFromFile,safeLogo} from './branding.js?v=2026.12.22';
import {api} from './api.js?v=2026.12.27r5';
import {platformCall} from './web.js?v=2026.12.22';
import {schoolDate} from './intelligence.js?v=2026.12.22';
import {matchesText} from './organization.js?v=2026.12.22';
const tr=globalThis.GurukulI18n;const uiOption=(t,v)=>tr?tr.option(t,v):new Option(t,v);
const $=id=>document.getElementById(id),N=(tag,text='',cls='')=>{const e=document.createElement(tag);if(text!==''&&text!=null){if(tr&&['h1','h2','h3','h4','button','label','th','small'].includes(tag))tr.text(e,text);else e.textContent=String(text);}if(cls)e.className=cls;return e;};
const monthNow=()=>schoolDate().slice(0,7),money=x=>x==null?'Not available':new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(x),val=x=>x==null?'Not available':String(x);
let access={},role='',uid='',active='home',loaded=new Set(),opening=new Set(),recognitionLoaded=false,accessEpoch=0,recognitionTimer=null,recognitionLoader=null,syncReady=false;
const allowed=k=>access.modules?.[k]===true,can=(k,a)=>allowed(k)&&(access.capabilities?.[k]||[]).includes(a),admin=()=>role==='ADMIN',call=(op,body={})=>api('institution',{op,...body},{fresh:true,silent:['pendingCount','guide','findRecords','grantGet','grantBatchPlan','releasePlan'].includes(op)});
const panel=k=>$('ins-'+k),host=k=>panel(k).querySelector('.ins-content'),status=(k,t,error=false)=>{const e=panel(k).querySelector('.ins-status');e.textContent=t;e.classList.toggle('error',error);};
// One transient status per staff window, including inside native dialogs.
let noticeTimer20
function reportFeedback20(result,error=false){
 clearTimeout(noticeTimer20)
 const old=document.getElementById('waNotice20')
 if(old)old.remove()
 const n=document.createElement('div')
 n.id='waNotice20'
 n.setAttribute('role',error?'alert':'status')
 n.dataset.error=String(error)
 const status=result?.status||''
 n.textContent=error?String(result):result?.duplicate?'Already requested · '+status:
 status&&!['QUEUED','WAITING_FOR_DOCUMENT'].includes(status)?status:'Delivery requested'
 const host=document.querySelector('dialog[open]')||document.body
 host.append(n)
 noticeTimer20=setTimeout(()=>n.remove(),error?4800:1500)
}
globalThis.gReportFeedback20=reportFeedback20
function installReportCSS20(){
 if(document.getElementById('waStyle20'))return
 const style=document.createElement('style')
 style.id='waStyle20'
 style.textContent=`
 #waNotice20{position:fixed!important;inset:auto auto calc(5.5rem + env(safe-area-inset-bottom,0px)) 50%!important;transform:translateX(-50%);z-index:2147483647;max-width:min(88vw,32rem);width:max-content;box-sizing:border-box;padding:.78rem 1.15rem;border-radius:1.25rem;background:#145746!important;color:#fff!important;line-height:1.4;font:600 15px/1.4 system-ui;box-shadow:0 5px 24px #0003;pointer-events:none;text-align:center;overflow-wrap:anywhere}
 #waNotice20[data-error=true]{background:#942835!important}
 #insReportLinks:not([hidden]){display:flex;flex-wrap:wrap;gap:10px;align-items:stretch;min-width:0;max-width:100%}
 #insReportLinks>button{box-sizing:border-box;min-width:0;max-width:100%;min-height:44px;height:auto;white-space:normal!important;overflow-wrap:anywhere;line-height:1.35;margin:0}
 @media(max-width:580px){#insReportLinks>button{flex:1 1 100%}}
 @media(prefers-reduced-motion:no-preference){#waNotice20{animation:waEnter20 .15s ease-out}@keyframes waEnter20{from{opacity:0;transform:translate(-50%,6px)}}}
 @media print{#waNotice20{display:none!important}}`
 document.head.append(style)
}
const btn=(text,fn,cls='')=>{const b=N('button',text,cls);b.type='button';b.onclick=async()=>{if(b.disabled)return;b.disabled=true;const done=globalThis.gActivity?.();try{await fn();}catch(e){if(panel(active))status(active,e.message,true);else $('msg').textContent=e.message;}finally{done?.();b.disabled=false;}};return b;};
function field(name,type='text',value='',options=[]){
 const l=N('label',name),e=N(type==='select'?'select':type==='textarea'?'textarea':'input');
 if(type==='select'){e.replaceChildren(...options.map(o=>Array.isArray(o)?new Option(o[1],o[0]):uiOption(o,o)));if(['Ranking basis','Compare by','Status','Role'].includes(name)&&options.length>=2&&options.length<=6)e.dataset.liquidSegment='';}
 else if(type!=='textarea')e.type=type;
 if(type==='checkbox')e.checked=!!value;else e.value=value;if(type==='number'){e.min='0';e.step='0.01';}
 l.append(e);return {l,e,v:()=>type==='checkbox'?e.checked:type==='number'?Number(e.value):e.value};
}
function fields(root,items){const g=N('div','','ins-fields');for(const f of items)g.append(f.l);root.append(g);return g;}
const personLabel=p=>p.name+' ('+p.id+')'+(p.role?' · '+p.role:'')+(p.active===false?' · Inactive':'');
const sortedPeople=list=>[...list].sort((a,b)=>String(a.name).localeCompare(String(b.name),'en-IN',{numeric:true,sensitivity:'base'})||String(a.id).localeCompare(String(b.id)));
function chooser(name,list,defaultValue=''){const ordered=sortedPeople(list),c=field(name,'select',defaultValue,[['','Choose '+name.toLowerCase()],...ordered.map(p=>[p.id,personLabel(p)])]);
 // The underlying select always submits a registered ID. Search is local and
 // retains the selected choice even when the other results are filtered.
 if(ordered.length>12){const find=field('Find '+name.toLowerCase(),'search'),outer=N('div','','ins-person-picker');let timer;
 find.e.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{const keep=c.v(),matches=ordered.filter(p=>p.id===keep||matchesText(find.v(),p.name,p.id,p.role,p.department));c.e.replaceChildren(uiOption('Choose '+name.toLowerCase(),''),...matches.map(p=>new Option(personLabel(p),p.id)));c.e.value=keep;},120);};outer.append(find.l,c.l);c.l=outer;}
 return c;}
function selectedUserChoices(list,label='selected users'){
 const all=sortedPeople(list),known=new Set(all.map(p=>p.id)),chosen=new Set(),wrap=N('div','','ins-scope-picker'),details=N('details','','ins-choice-dropdown'),summary=N('summary','Choose '+label),search=field('Find '+label,'search'),roleFilter=field('Role','select','',[['','All roles'],...new Set(all.map(p=>p.role).filter(Boolean))]),rows=N('div','','ins-choice-rows'),note=N('small'),clear=btn('Clear selection',()=>{chosen.clear();render();},'ghost');
 let locked=false,timer;function render(){summary.textContent='Choose '+label+' · '+chosen.size;const items=all.filter(p=>(!roleFilter.v()||p.role===roleFilter.v())&&matchesText(search.v(),p.name,p.id,p.role,p.department));const visible=items.slice(0,80);rows.replaceChildren();
 for(const p of visible){const l=N('label','','ins-choice-row'),box=N('input');box.type='checkbox';box.checked=chosen.has(p.id);box.disabled=locked;box.onchange=()=>{if(box.checked&&chosen.size>=100){box.checked=false;note.textContent='Maximum 100 selected users';return;}if(box.checked)chosen.add(p.id);else chosen.delete(p.id);summary.textContent='Choose '+label+' · '+chosen.size;};l.append(box,N('span',personLabel(p)));rows.append(l);}
 note.textContent=!items.length?'No matching users':items.length>80?'Showing 80 of '+items.length+' · narrow your search':items.length+' available';clear.disabled=locked;search.e.disabled=locked;roleFilter.e.disabled=locked;}
 search.e.oninput=()=>{clearTimeout(timer);timer=setTimeout(render,120);};roleFilter.e.onchange=render;details.append(summary,search.l,roleFilter.l,rows,note,clear);wrap.append(details);render();
 return {l:wrap,v:()=>[...chosen],set(values){chosen.clear();for(const id of values||[])if(known.has(id)&&chosen.size<100)chosen.add(id);render();},disable(value){if(locked===value)return;locked=value;render();}};
}
function section(title){const e=N('section','','ins-card');e.append(N('h3',title));return e;}
function table(headers,rows){const w=N('div','','ins-table-wrap'),t=N('table','','ins-table'),thead=N('thead'),tr=N('tr');headers.forEach(h=>tr.append(N('th',h)));thead.append(tr);t.append(thead);const body=N('tbody');for(const r of rows){const row=N('tr');for(const v of r){const td=N('td');if(v instanceof Node)td.append(v);else td.textContent=val(v);row.append(td);}body.append(row);}t.append(body);w.append(t);return w;}
function attendanceRing(c){const present=c.Present||0,absent=c.Absent||0,pending=c.Pending||0,leave=(c.Leave||0)+(c['Comp-off']||0)+(c['Half-Day']||0),total=present+absent+pending+leave;
 const root=section('Attendance status'),ring=N('div','','ins-ring'),inside=N('strong',total?Math.round(present/total*100)+'%':'—');
 ring.style.setProperty('--present',(total?100*present/total:0)+'%');ring.style.setProperty('--absent',(total?100*(present+absent)/total:0)+'%');ring.style.setProperty('--leave',(total?100*(present+absent+leave)/total:0)+'%');ring.append(inside);ring.setAttribute('aria-label',present+' present, '+absent+' absent, '+leave+' leave or half-day, '+pending+' pending');ring.setAttribute('role','img');
 const legend=N('div','','ins-ring-legend');for(const [name,x,cls] of [['Present',present,'present'],['Absent',absent,'absent'],['Leave / half-day',leave,'leave'],['Not marked',pending,'pending']]){const row=N('div');row.append(N('i','',cls),N('span',name),N('b',x));legend.append(row);}const layout=N('div','','ins-ring-layout');layout.append(ring,legend);root.append(layout,N('p','Share of these recorded or pending statuses; holidays and conflicting records excluded.','ins-note'));return root;}
function stats(data){const g=N('div','','ins-kpi-grid');for(const [label,value] of data){const c=N('article','','ins-kpi');c.append(N('small',label),N('strong',val(value)));g.append(c);}return g;}
function barChart(title,rows){const c=section(title);if(!rows.length){c.append(N('p','No data available'));return c;}for(const [label,value,max] of rows){const row=N('div','','ins-bar-row'),lab=N('span',label),rail=N('div','','ins-bar'),fill=N('div');fill.style.width=(max>0?Math.max(0,Math.min(100,100*value/max)):0)+'%';rail.append(fill);row.append(lab,rail,N('b',val(value)));c.append(row);}return c;}
function modal(title,content){const dialog=N('dialog','','ins-dialog');dialog.append(N('h3',title),btn('Close',()=>dialog.close(),'ghost'),content);dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();}
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function printDoc(title,school,rows,extra=''){
 let logo=logoFor(school||getBrand());if(logo&&!logo.startsWith('data:'))try{const res=await fetch(logo);if(res.ok){const blob=await res.blob();logo=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});}}catch{}
 const body=rows.map(([k,v])=>'<tr><th>'+escape(k)+'</th><td>'+escape(v)+'</td></tr>').join('');
 return platformCall('print',['<!doctype html><html><head><meta charset="utf-8"><style>@page{size:A4;margin:15mm}body{font:15px Arial;color:#222;margin:0}header{text-align:center;border-bottom:2px solid #123f39;padding:12px}h1{font-size:23px}table{border-collapse:collapse;width:100%;margin-top:18px}th,td{text-align:left;border:1px solid #aaa;padding:9px;white-space:pre-wrap}footer{margin-top:48px;text-align:right}</style></head><body><header>'+(logo?'<img alt="School logo" src="'+escape(logo)+'" width="65" height="65" style="object-fit:contain">':'')+'<h1>'+escape(school?.name||getBrand().name)+'</h1><p>'+escape([school?.branch,school?.address,school?.phone,school?.email].filter(Boolean).join(' · '))+'</p><h2>'+escape(title)+'</h2></header><table>'+body+'</table>'+extra+'</body></html>','institution'],30000);
}
const csvCell=v=>'"'+String(v??'').replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';
async function exportCsv(filename,rows){const text=rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));const a=N('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function choosePeriod(p,start,end){
 const now=schoolDate(),d=new Date(now+'T12:00:00Z'),iso=x=>x.toISOString().slice(0,10);let a=now,b=now;
 if(p==='Yesterday'){d.setUTCDate(d.getUTCDate()-1);a=b=iso(d);}
 if(p==='This Week'){d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));a=iso(d);}
 if(p==='This Month')a=now.slice(0,7)+'-01';
 if(p==='Previous Month'){d.setUTCDate(0);b=iso(d);a=b.slice(0,7)+'-01';}
 if(p==='This Quarter')a=now.slice(0,4)+'-'+String(Math.floor(d.getUTCMonth()/3)*3+1).padStart(2,'0')+'-01';
 if(p==='This Year')a=now.slice(0,4)+'-01';
 if(p==='Academic Year'){const y=d.getUTCMonth()>=3?d.getUTCFullYear():d.getUTCFullYear()-1;a=y+'-04-01';}
 if(p==='Custom Date Range')return;
 start.e.value=a;end.e.value=b;
}
function staffComparison(d,small=false){
 const c=section('Teachers & employees · combined ranking'),x=d.comparison;
 if(!x){c.append(N('p','Common staff ranking unavailable. Update the backend.'));return c;}
 c.append(N('p',x.scope+' · 50% attendance, 25% punctuality, 25% required working hours. Only comparable verified records are ranked.','ins-note'));
 const awards=d.awards.filter(a=>a.category==='Best Employee of the Month'&&a.cohort==='common-staff-v1'),winners=awards.length?awards.map(a=>({person:x.data.find(r=>r.userId===a.userId)?.person||{name:a.userId},score:a.score})):x.leaders;
 c.append(stats([['Eligible staff',x.eligible+' / '+x.total],['Highest comparable score',winners.length?winners[0].score+' / 100':'Not available']]));
 if(winners.length){const title=awards.length?'Best Employee of the Month · Finalized':x.scope==='Institution'?'Best Employee of the Month · Provisional':'Top staff in authorized scope · Provisional';c.append(N('h4',title));for(const r of winners.slice(0,small?5:20))c.append(N('p',r.person.name+(r.person.role?' · '+r.person.role:'')+' · '+r.score+' / 100'));if(!awards.length&&x.leaderCount>winners.slice(0,small?5:20).length)c.append(N('p','Additional staff share rank 1.'));}
 else c.append(N('p','More verified data is needed to identify a leader.'));
 if(!x.complete&&!awards.length)c.append(N('p','Some staff cannot yet be compared; no final overall award is implied.','ins-note'));
 const rows=x.data.filter(r=>!small||r.rank!==null&&r.rank<=5);
 c.append(barChart('Comparable staff score',rows.filter(r=>r.score!==null).slice(0,10).map(r=>[r.person.name+' · '+r.role,r.score,100])),table(['Rank','Staff member','Role','Attendance %','Punctuality %','Working hours %','Score / 100'],rows.map(r=>[r.rank??'Pending',r.person.name,r.role,r.metrics.attendance.percentage??'—',r.metrics.punctuality.percentage??'—',r.metrics.hours.percentage??'—',r.score??'—'])));
 if(x.total>x.data.length)c.append(N('p','Showing up to 100 staff records; ranks are calculated before the display limit.'));
 return c;
}
function studentRanking(options){
 const c=section('Class-wise student ranking'),names=[...new Set(options.people.filter(p=>p.role==='STUDENT'&&p.department).map(p=>p.department))].sort((a,b)=>a.localeCompare(b,'en-IN',{numeric:true})),cls=field('Class','select','',[['','Choose class'],...names]),month=field('Reporting month','month',monthNow()),mode=field('Ranking basis','select','attendance',[['attendance','Attendance only'],...(options.rankExams?.length?[['combined','Attendance + published exam']]:[])]),exam=chooser('Published examination',options.rankExams||[]),out=N('div');let generation=0;
 fields(c,[cls,month,mode,exam]);exam.l.hidden=true;
 function invalidate(){generation++;out.replaceChildren();exam.l.hidden=mode.v()!=='combined';}
 for(const f of [cls,month,mode,exam])f.e.onchange=invalidate;
 c.append(N('p',options.rankExams?.length?'Students are ranked only against their own class. Combined score: 40% attendance and 60% one comparable published exam. Missing records are not scored as zero.':'Students are ranked only against their own class. Missing records are not scored as zero.','ins-note'));
 async function page(offset=0){
  if(!cls.v()||!/^20\d{2}-\d{2}$/.test(month.v())||mode.v()==='combined'&&!exam.v())throw Error('Choose the class, reporting month and examination when required.');
  const current=++generation,m=month.v(),[y,n]=m.split('-').map(Number),last=m+'-'+String(new Date(Date.UTC(y,n,0)).getUTCDate()).padStart(2,'0'),end=[last,schoolDate()].sort()[0];
  out.replaceChildren(N('p','Calculating class ranks…'));
  try{
   const d=await call('studentRanks',{className:cls.v(),start:m+'-01',end,mode:mode.v(),examId:exam.v(),offset});if(current!==generation)return;
   out.replaceChildren(N('h4',d.className+' · '+d.scope),stats([['Ranked students',d.eligible+' / '+d.total],['Period',d.start+' – '+d.end]]),barChart('Top eligible student scores',d.data.filter(r=>r.rank!==null).slice(0,10).map(r=>[r.person.name,r.score,100])),table(['Rank','Student','Present','Absent','Excluded days','Pending / conflict','Attendance %',...(d.mode==='combined'?['Exam %']:[]),'Score / 100','Status'],d.data.map(r=>[r.rank??'Pending',r.person.name,r.present,r.absent,r.excluded,r.pending+r.conflict,r.attendance??'—',...(d.mode==='combined'?[r.academic??'—']:[]),r.score??'—',r.eligible?'Eligible':r.reason])),N('p',d.note,'ins-note'));
   if(d.offset>0)out.append(btn('Previous 100',()=>page(Math.max(0,d.offset-100)),'ghost'));if(d.offset+d.data.length<d.total)out.append(btn('Next 100',()=>page(d.offset+100),'ghost'));
  }catch(e){if(current===generation)out.replaceChildren(N('p',e.message));}
 }
 c.append(btn('Calculate class ranks',()=>page()),out);return c;
}
async function analytics(){
 const root=host('analytics');root.replaceChildren();const today12=schoolDate(),options=await call('analyticsOptions',{today12});let initial12=options.first12;delete options.first12;
 const clock=N('div','','ins-live-clock'),filters=section('Attendance overview'),period=field('Reporting period','select','Today',['Today','Yesterday','This Week','This Month','Previous Month','This Quarter','This Year','Academic Year','Custom Date Range']),start=field('From','date',schoolDate()),end=field('To','date',schoolDate()),kind=field('Role','select','',[['','All roles'],['STUDENT','Students'],['TEACHER','Teachers'],['EMPLOYEE','Employees'],...[...new Set(options.people.map(p=>p.role))].filter(r=>!['STUDENT','TEACHER','EMPLOYEE'].includes(r)).map(r=>[r,r])]),department=field('Class / department','select','',[['','All classes / departments']]),who=chooser('Person (optional)',options.people);
 fields(filters,[period,start,end,kind,department,who]);period.e.onchange=()=>choosePeriod(period.v(),start,end);
 const result=N('div','','ins-results'),academicResult=N('div'),alertResult=N('div');
 const params=()=>({start:start.v(),end:end.v(),role:kind.v(),department:department.v(),userId:who.v()});
 async function load(){
  status('analytics','Loading authorized attendance…');const cached=initial12;initial12=null;const d=(cached&&start.v()===today12&&end.v()===today12&&!who.v()&&!kind.v()&&!department.v())?cached:await call('attendanceAnalytics',params());
  const keep=department.v();department.e.replaceChildren(uiOption('All classes / departments',''),...d.filterOptions.map(x=>new Option(x,x)));department.e.value=keep;
  clock.textContent='Attendance last verified: '+d.date+' '+d.time+' IST';const c=d.counts;result.replaceChildren(stats([['Students',c.students],['Teachers',c.teachers],['Employees',c.employees],['Present',c.Present],['Absent',c.Absent],['Leave / Comp-off',c.Leave+c['Comp-off']],['Not marked',c.Pending],['Late arrivals',c.late],['Verified hours',Math.round(c.hours*100)/100]]));
  result.append(attendanceRing(c));const b=d.breakdown;result.append(table(['Category','Present','Absent','Leave','Pending','Late'],Object.entries(b).map(([k,v])=>[k,v.Present,v.Absent,v.Leave+v['Comp-off'],v.Pending,v.late])));
  const groupBars=items=>items.map(g=>[g.name+' · '+g.kind,g.Present,g.Present+g.Absent+g.Pending+g.Leave+g['Half-Day']]);
  result.append(barChart('Student class attendance',groupBars(d.groups.filter(g=>g.kind==='students'))),barChart('Teacher & employee attendance',groupBars(d.groups.filter(g=>g.kind!=='students'))));
  const groups=section('Compare & Analyze · attendance');const groupTable=items=>table(['Class / department','People','Present','Absent','Pending','View'],items.map(g=>[g.name+' · '+g.kind,g.people,g.Present,g.Absent,g.Pending,btn('Details',async()=>{const body=N('div'),base={...params(),department:g.name==='Unassigned'?'':g.name,unassigned:g.name==='Unassigned',kind:g.kind,detail:true};async function page(offset=0){const detail=await call('attendanceAnalytics',{...base,offset});body.replaceChildren(N('p',(detail.total?offset+1:0)+'–'+(offset+detail.details.length)+' of '+detail.total),table(['Name','Role','Present','Absent','Pending','Check in','Check out'],detail.details.map(p=>[p.name,p.role,p.Present,p.Absent,p.Pending,p.in,p.out])));if(offset>0)body.append(btn('Previous 50',()=>page(Math.max(0,offset-50)),'ghost'));if(offset+50<detail.total)body.append(btn('Next 50',()=>page(offset+50),'ghost'));}await page();modal('Attendance records',body);},'ghost')]));groups.append(N('h4','Students by class'),groupTable(d.groups.filter(g=>g.kind==='students')),N('h4','Teachers and employees'),groupTable(d.groups.filter(g=>g.kind!=='students')));
  result.append(groups,barChart('Attendance trend',d.trend.map(x=>[x.date,x.Present,x.Present+x.Absent+x.Pending+x.Leave])),N('p',d.note,'ins-note'));status('analytics','Last verified '+d.time+' · '+d.start+' to '+d.end);
 }
 filters.append(btn('Load / refresh analytics',load));if(can('analytics','print'))filters.append(btn('Print attendance summary',async()=>{const d=await call('analyticsPrint',params());await printDoc('Attendance analytics',getBrand(),[['Period',d.start+' – '+d.end],...Object.entries(d.counts)]);},'ghost'));
 if(can('analytics','export'))filters.append(btn('Export authorized CSV',async()=>{const d=await call('analyticsExport',params());await exportCsv('attendance-analytics.csv',[['Class / department','Category','Present','Absent','Leave','Pending'],...d.groups.map(g=>[g.name,g.kind,g.Present,g.Absent,g.Leave,g.Pending])]);},'ghost'));
 const ac=section('Academic comparisons'),exam=chooser('Examination (optional)',options.exams),subject=chooser('Subject (optional)',options.subjects),sectionChoice=field('Section','select','',[['','All sections'],...options.sections]),group=field('Compare by','select','subject',[['subject','Subject'],['class','Class'],['exam','Examination'],['student','Student'],['section','Section']]);fields(ac,[group,exam,subject,sectionChoice]);ac.append(btn('Analyze marks',async()=>{const data=await call('academicAnalytics',{...params(),group:group.v(),examId:exam.v(),subjectId:subject.v(),section:sectionChoice.v()});academicResult.replaceChildren(data.available?barChart('Observed percentage',data.groups.map(g=>[g.name,g.percentage,100])):N('p',data.reason));if(data.available)academicResult.append(stats([['Recorded components',data.observed],['Absent records',data.absent],['Exempt records',data.exempt],['Published results',data.published?.count],['Published pass rate',data.published?.percent==null?'Not available':data.published.percent+'%']]),barChart('Published grade distribution',Object.entries(data.grades||{}).map(([k,v])=>[k,v,data.published?.count||1])),table(['Group','Obtained','Maximum','Observed components','Percentage'],data.groups.map(g=>[g.name,g.obtained,g.maximum,g.records,g.percentage+'%'])),N('p',data.note));},'ghost'),academicResult);
 const alert=section('Intelligence alerts');alert.append(btn('Check current alerts',async()=>{const d=await call('analyticsAlerts',params());alertResult.replaceChildren(d.alerts.length?table(['Condition','Entity','Reason','Recommended action'],d.alerts.map(x=>[x.category,x.entity,x.reason,x.recommendation])):N('p','No matching unresolved conditions.'));}),alertResult);
 const local=N('p','','ins-live-clock');local.dataset.schoolClock='';root.append(local,clock,filters,result);if(allowed('performance')){const staff=section('Staff comparison'),m=field('Reporting month','month',monthNow()),output=N('div');fields(staff,[m]);staff.append(btn('Compare teachers & employees',async()=>{const d=await call('performance',{month:m.v()});output.replaceChildren(staffComparison(d));}),output);root.append(staff);}root.append(studentRanking(options));if(options.academicAvailable===true)root.append(ac);root.append(alert);tickSchoolClock();await load();
}
async function brandingPanel(){
 const original=await call('brandingGet'),card=section('Institution branding & delivery');
 card.append(N('p','Edit the current institution’s public identity, or prepare a separate school delivery profile without changing this live school. School records and permissions are not exported.'));
 const specs=[['name','Institution name',100],['shortName','Short name',40],['cardName','ID card name',80],['branch','Campus / branch',80],['dise','UDISE code (optional)',11],['motto','School motto',100],['address','Public address',200],['phone','Public phone',40],['email','Public email',120],['website','HTTPS website',200],['loginSubtitle','Login subtitle',150]];
 const f=Object.fromEntries(specs.map(([key,title,max])=>{const x=field(title,'text',original[key]||'');x.e.maxLength=max;return [key,x];}));
 fields(card,Object.values(f));
 let logo=original.logoUrl||'',working=false;
 const preview=N('img');preview.alt='School logo preview';preview.style.cssText='width:92px;height:92px;object-fit:contain;border-radius:14px;margin:8px';const initialLogo=logoFor(original);preview.hidden=!initialLogo;if(initialLogo)preview.src=initialLogo;
 const upload=field('Choose school logo','file');upload.e.accept='image/png,image/jpeg,image/webp';upload.e.onchange=async()=>{if(!upload.e.files?.[0])return;working=true;try{logo=await logoFromFile(upload.e.files[0]);preview.src=logo;preview.hidden=false;}catch(e){status('developer',e.message,true);}finally{working=false;upload.e.value='';}};
 const setLogo=value=>{logo=safeLogo(value);preview.hidden=!logo;if(logo)preview.src=logo;else preview.removeAttribute('src');};
 card.append(preview,upload.l,btn('Remove custom logo',()=>setLogo(''),'ghost'));
 const read=()=>{if(working)throw Error('Wait for the logo to finish preparing');return {custom:true,...Object.fromEntries(Object.entries(f).map(([key,x])=>[key,x.v().trim()])),logoUrl:logo};};
 const validate=b=>{if(!b.name||!b.shortName||!b.cardName||!b.branch)throw Error('Enter the institution, short name, ID card name and branch');if(b.dise&&!/^\d{11}$/.test(b.dise))throw Error('UDISE must contain 11 digits');return b;};
 card.append(btn('Save branding for this institution',async()=>{const b=validate(read());if(!confirm('Change the public branding for this connected school? Existing records stay unchanged.'))return;const updated=await call('brandingSave',{brand:b,confirm:true});applyBrand(updated);status('developer','Institution branding saved. Other devices update on sync.');await developer();}),
 btn('Restore installation default identity',async()=>{if(!confirm('Restore this installation’s default identity? School data will not be changed.'))return;applyBrand(await call('brandingSave',{useDefault:true,confirm:true}));await developer();},'ghost'));
 const delivery=section('Prepare another school');
 const endpoint=field('New school Apps Script /exec URL','url'),pkg=field('New Android application ID','text',''),app=field('Android launcher name','text','');
 fields(delivery,[endpoint,pkg,app]);
 const output=field('Delivery profile JSON','textarea','');output.e.rows=5;output.e.spellcheck=false;
 delivery.append(N('p','Use a fresh database and separate Apps Script deployment for each school. Enter the new institution details above without saving them to this school, then generate the delivery profile. Upload a logo to include a branded APK icon. The launcher name and package ID require a rebuild; the profile contains no passwords, tokens or school records.'));
 delivery.append(btn('Generate delivery profile',()=>{const b=validate(read());if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint.v()))throw Error('Enter the new school’s HTTPS Apps Script /exec URL');if(!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/.test(pkg.v())||pkg.v()==='com.gurukulschooldevtola.app')throw Error('Choose a distinct Android application ID');if(!app.v().trim()||app.v().trim().length>80)throw Error('Enter the launcher name');if(!b.logoUrl)throw Error('Choose a logo for the new institution');output.e.value=JSON.stringify({version:1,apiUrl:endpoint.v(),applicationId:pkg.v(),appName:app.v().trim(),brand:b},null,2);output.e.focus();output.e.select();status('developer','Profile prepared. Save the JSON and run the included delivery tool.');}),output.l);
 delivery.append(btn('Download delivery profile',()=>{if(!output.v())throw Error('Generate the profile first');const link=N('a');const url=URL.createObjectURL(new Blob([output.v()],{type:'application/json'}));link.href=url;link.download='institute-delivery.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);},'ghost'));
 const imp=field('Import school branding JSON','textarea');imp.e.rows=3;delivery.append(imp.l,btn('Load profile into branding form',()=>{const raw=JSON.parse(imp.v());const b=raw.brand||raw;if(!b||b.custom!==true)throw Error('Choose a custom school profile');for(const [key,x] of Object.entries(f))x.e.value=String(b[key]||'');setLogo(b.logoUrl);status('developer','Profile loaded for review. Save branding only in the intended institution.');},'ghost'));
 return [card,delivery];
}
function workflowPicker(items,{describe=()=>'',onChange=()=>{},filterPublication=false}={}){
 const wrap=N('div','','workflow-picker'),search=field('Find module','search'),category=field('Category','select','',[['','All categories']]),publication=field('Publication','select','',[['','All statuses'],['published','Published'],['unpublished','Unpublished / waiting']]),groups=N('div','','workflow-groups'),count=N('p','','ins-note'),chosen=new Set(),controls=N('div','','ins-actions');let rows=items,locked=false,timer,rowRefs=new Map();
 const filtered=()=>rows.filter(r=>(!category.v()||category.v()===(r.category||'Modules'))&&(!filterPublication||!publication.v()||(publication.v()==='published')===!!(r.schoolEnabled??r.enabled))&&matchesText(search.v(),r.name,r.category,r.id,...(r.parents||[]).map(p=>p.name)));
 function updateCount(){const parents=new Set(),byId=new Map(rows.map(r=>[r.id,r]));function visit(id){for(const p of byId.get(id)?.parents||[]){if(parents.has(p.id))continue;parents.add(p.id);visit(p.id);}}for(const id of chosen)visit(id);for(const [id,ref] of rowRefs){const required=parents.has(id);ref.label.classList.toggle('workflow-required',required);ref.badge.hidden=!required;}count.textContent=chosen.size+' selected · '+rows.length+' available';onChange([...chosen]);}
 function render(){const map=new Map();for(const r of filtered()){const k=r.category||'Modules';if(!map.has(k))map.set(k,[]);map.get(k).push(r);}groups.replaceChildren();rowRefs=new Map();
 for(const [name,list] of map){const d=N('details','','workflow-group');d.open=true;d.append(N('summary',name+' · '+list.length));for(const r of list){const label=N('label','','workflow-choice'),box=N('input');box.type='checkbox';box.checked=chosen.has(r.id);box.disabled=locked;box.onchange=()=>{if(box.checked)chosen.add(r.id);else chosen.delete(r.id);updateCount();};const copy=N('span');copy.append(N('b',r.name));const text=describe(r);if(text)copy.append(N('small',text));if(r.parents?.length){const missing=r.parents.filter(p=>p.enabled===false);copy.append(N('small','Main module'+(r.parents.length>1?'s':'')+': '+r.parents.map(p=>p.name).join(' → '),missing.length?'workflow-parent':''));if(missing.length)copy.append(N('small','Required before publication: '+missing.map(p=>p.name).join(', '),'workflow-parent'));}const badge=N('small','Main module required by selection','workflow-parent');badge.hidden=true;copy.append(badge);rowRefs.set(r.id,{label,badge});label.append(box,copy);d.append(label);}groups.append(d);}
 if(!map.size)groups.append(N('p','No matching modules.'));updateCount();}
 function setItems(next){rows=next;const ids=new Set(rows.map(x=>x.id));for(const id of chosen)if(!ids.has(id))chosen.delete(id);const keep=category.v();category.e.replaceChildren(uiOption('All categories',''),...[...new Set(rows.map(r=>r.category||'Modules'))].map(x=>uiOption(x,x)));category.e.value=keep;render();}
 const all=btn('Select shown',()=>{for(const r of filtered())chosen.add(r.id);render();},'ghost'),clear=btn('Clear selection',()=>{chosen.clear();render();},'ghost');controls.append(all,clear);fields(wrap,filterPublication?[search,category,publication]:[search,category]);wrap.append(count,controls,groups);
 search.e.oninput=()=>{clearTimeout(timer);timer=setTimeout(render,120);};category.e.onchange=publication.e.onchange=render;
 setItems(items);return {root:wrap,ids:()=>[...chosen],setItems,choose(ids){chosen.clear();const available=new Set(rows.map(r=>r.id));for(const id of ids)if(available.has(id))chosen.add(id);render();},clear(){chosen.clear();render();},lock(v){locked=v;all.disabled=clear.disabled=search.e.disabled=category.e.disabled=publication.e.disabled=v;render();}};
}
function planList(title,items,format,highlight=false){const box=N('div','','workflow-review');box.append(N('h4',title));if(!items.length){box.append(N('p','None'));return box;}const list=N('ul');for(const r of items)list.append(N('li',format(r),highlight?'workflow-parent':''));box.append(list);return box;}
const moduleLevel=r=>r.level||(r.id.startsWith('exam_')||['marks','timetable'].includes(r.id)?'sub':'main');
function publicationPanel(list){
 const card=section('Publish modules together'),note=N('p','','ins-note'),review=N('div'),controls=N('div','','ins-actions'),message=N('p','','ins-status'),level=field('Manage release','select','',[['','Choose a main module'],['*','All modules'],...list.filter(x=>!x.parents.length||list.some(m=>m.parents.some(p=>p.id===x.id))).map(x=>[x.id,x.name])]);let busy=false,reviewVersion=0;
 const visible=()=>{const id=level.v();if(!id)return [];if(id==='*')return list;
 const family=new Set([id]);for(let n=0;n<list.length;n++){const count=family.size;for(const r of list)if(r.parents.some(x=>family.has(x.id)))family.add(r.id);if(count===family.size)break;}
 return list.filter(x=>family.has(x.id));};
 let picker,publish,unpublish;picker=workflowPicker(visible(),{filterPublication:true,describe:r=>r.schoolEnabled===false&&r.stored?'Restricted':r.enabled?'Published':'Unpublished',onChange:()=>{reviewVersion++;review.replaceChildren();syncButtons();}});
 function syncButtons(){const n=picker?.ids().length||0;for(const b of [publish,unpublish])if(b)b.disabled=busy||!n;}
 function summary(){note.textContent=visible().filter(r=>r.schoolEnabled??r.enabled).length+' of '+visible().length+' released. Select the items you want. Required parents are included automatically.';}
 async function preview(enabled){const ids=picker.ids();if(!ids.length)return;busy=true;syncButtons();const version=++reviewVersion;review.replaceChildren(N('p','Checking module dependencies…'));try{
  const plan=await call('releasePlan',{ids,enabled});if(version!==reviewVersion)return;
  const box=N('div','','workflow-review');box.append(N('h3',enabled?'Review publication':'Review removal'),N('p',enabled?'Applies across all domains on this school database. Staff still need permission.':'These modules and their affected submodules will become unavailable. Records and user grants remain saved.'));
  box.append(planList('Selected modules',plan.selected,r=>r.name),planList(enabled?'Required main modules (included automatically)':'Dependent modules also disabled',plan.related,r=>r.name+(enabled&&r.before?' · already published':''),true),planList('Effective changes',plan.changes,r=>r.name+' · '+(r.after?'Published':'Unpublished')));
  const apply=btn(enabled?'Confirm and publish':'Confirm and unpublish',async()=>{if(busy||version!==reviewVersion)return;busy=true;syncButtons();try{const result=await call('publishChoice',{ids,enabled,revision:plan.revision,confirm:true});list=result;picker.clear();picker.setItems(visible());summary();message.textContent='Updated for all connected domains.';}catch(e){review.replaceChildren(N('p',e.message+' · review again.'));throw e;}finally{busy=false;syncButtons();}},enabled?'':'danger');box.append(apply);review.replaceChildren(box);
 }finally{busy=false;syncButtons();}}
 // Initialized before picker callbacks are used by a human.
 publish=btn('Review publish',()=>preview(true));unpublish=btn('Review unpublish',()=>preview(false),'danger');controls.append(publish,unpublish);level.e.onchange=()=>{picker.clear();picker.setItems(visible());summary();};picker.root.hidden=true;level.e.addEventListener('change',()=>picker.root.hidden=!level.v());card.append(level.l,note,picker.root,controls,review,message);summary();syncButtons();return card;
}
function groupedOptions(select,items,empty='Choose module'){
 // Native option labels remain searchable on desktop, and readable in native mobile pickers.
 const keep=select.value;select.replaceChildren(uiOption(empty,''),...items.slice().sort((a,b)=>(a.category||'').localeCompare(b.category||'')||a.name.localeCompare(b.name)).map(x=>new Option((x.category?x.category+' · ':'')+x.name+(access.developer&&!x.released?' · Unpublished':''),x.id)));select.value=items.some(x=>x.id===keep)?keep:'';
}
function quickPermissionPanel(data,selected,afterSave){
 const c=section('Quick multiple-module permissions'),review=N('div'),note=N('p','Choose a user above, then select modules. Quick grants add view access only, preserve existing enabled grants and include required exam parents. Configure advanced actions, data scope and TV accounts in the individual editor.','ins-note'),controls=N('div','','ins-actions');let busy=false,loaded='',revision=0,picker;
 const publish=btn('Review view grants',()=>preview(true)),remove=btn('Review revoke',()=>preview(false),'danger');
 function state(){publish.disabled=remove.disabled=busy||!loaded||!picker?.ids().length;}
 picker=workflowPicker([],{describe:r=>r.grantText||'',onChange:()=>{revision++;review.replaceChildren();state();}});
 async function preview(enabled){const userId=selected();if(!userId||userId!==loaded||busy)return;const ids=picker.ids();if(!ids.length)return;busy=true;state();const version=++revision;review.replaceChildren(N('p','Checking permissions…'));try{const plan=await call('grantBatchPlan',{userId,ids,enabled});if(version!==revision||selected()!==userId)return;
 const box=N('div','','workflow-review');box.append(N('h3','Review access · '+plan.target.name),planList('Required main modules',plan.related,r=>r.name,true),planList('Permission changes',plan.changes,r=>r.name+' · '+(r.enabled?r.actions.join(', ')+' · '+r.scope:'Disabled')));
 if(!plan.changes.length)box.append(N('p','No grant changes are needed. Existing permissions are preserved.'));if(enabled&&ids.includes('reports'))box.append(N('p','New Reports grants use assigned classes by default. Existing scopes are preserved. Set a specific scope in Individual User ID permissions.'));if(!enabled)box.append(N('p','Dependent examination features may also become inaccessible.'));
 box.append(btn('Confirm permissions',async()=>{if(busy||version!==revision||selected()!==userId)return;busy=true;state();try{const result=await call('grantBatchApply',{userId,ids,enabled,revision:plan.revision,confirm:true});picker.clear();await permissions();status('permissions','Permissions saved');}catch(e){review.replaceChildren(N('p',e.message+' · review again.'));throw e;}finally{busy=false;state();}}));review.replaceChildren(box);
 }finally{busy=false;state();}}
 controls.append(publish,remove);c.append(note,picker.root,controls,review);
 return {root:c,setUser(id,grants){loaded=id;picker.clear();const account=data.users.find(p=>p.id===id);const items=!id||grants?.tv_display?.displayOnly?[]:data.modules.filter(x=>x.released&&x.id!=='tv_display'&&(!x.adminOnly||account?.role==='ADMIN')).map(x=>({...x,grantText:grants?.[x.id]?.enabled?'Granted · '+(grants[x.id].actions||[]).join(', ')+' · '+grants[x.id].scope:account?.role==='ADMIN'&&!grants?.[x.id]?'Available to administrator':'Not granted'}));picker.setItems(items);note.textContent=grants?.tv_display?.displayOnly?'Dedicated TV account. Use the individual TV permission editor.':'Quick grants add view access only, preserve existing enabled grants and include required exam parents. Use the individual editor for further actions and scope.';state();}};
}
function developerHome(){
 const root=$('developerHome');if(!root)return;
 if(!access.developer){root.hidden=true;root.replaceChildren();return;}root.hidden=false;
 const view=N('div'),modes=N('div','','workflow-mode'),currentUid=uid;let overview=null,mode='developer',version=0;
 const alive=()=>access.developer&&uid===currentUid;
 const buttons={};for(const [key,label] of [['developer','Developer mode'],['admin','Admin mode'],['teacher','Teacher mode'],['employee','Employee mode']]){
  const b=btn(label,()=>choose(key),'ghost');buttons[key]=b;modes.append(b);
 }
 function setMode(key){mode=key;for(const [k,b] of Object.entries(buttons))b.setAttribute('aria-pressed',String(key===k));}
 function landing(){setMode('developer');view.replaceChildren(N('p','Control publication, branding, administrator access and institution delivery. Preview other accounts without changing your Developer session.'),btn('Open Developer Control',()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'developer'}))),btn('Review server & recent logins',()=>loadOverview(true),'ghost'));}
 async function loadOverview(show=false){if(!alive())return null;if(!overview||show){const d=await api('institution',{op:'developerOverview'},{fresh:true,silent:true});if(!alive())return null;overview=d;}if(show&&mode==='developer'){view.append(stats([['Published modules',overview.published+' / '+overview.total],['Waiting for main modules',overview.blocked],['Recent failed logins',overview.loginFailures],['Recent logged errors',overview.errors]]),N('p','Last backup: '+(overview.lastBackup||'Not recorded')+' · Server response: '+overview.serverTime),N('h4','Recent successful logins (not live sessions)'),table(['User ID','Login time'],overview.recentLogins.map(x=>[x.id,x.time])));}return overview;}
 async function choose(key){const nonce=++version;setMode(key);if(key==='developer'){landing();return;}view.replaceChildren(N('p','Loading registered accounts…'));try{const d=await loadOverview();if(!d||nonce!==version||!alive())return;const people=d.accounts.filter(p=>key==='admin'?p.role==='ADMIN':key==='teacher'?p.role==='TEACHER':!['ADMIN','TEACHER'].includes(p.role));const pick=chooser('Preview account',people),result=N('div');view.replaceChildren(N('p','Read-only access preview. No account switch, password or private student/salary records are loaded.'),pick.l,result);let request=0;
  pick.e.onchange=async()=>{const id=pick.v(),r=++request;result.replaceChildren();if(!id)return;result.append(N('p','Checking current permissions…'));try{const p=await api('institution',{op:'developerPreview',userId:id},{fresh:true,silent:true});if(r!==request||nonce!==version||!alive())return;result.replaceChildren(N('h4',p.person.name+' · '+p.person.role),N('p',(p.person.active?'Active account':'Inactive account')+' · '+(p.displayOnly?'Dedicated TV display':'Standard portal')),N('p','Last authenticated session activity: '+(p.recentActivity||'Not observed in the last 10 minutes')+' · Last recorded successful login: '+(p.lastLogin||'Not in recent log')));const tabs=p.person.active?Object.entries(allowedTabs(p.person.role,p.navigationInputs||{})).filter(([,v])=>v).map(([k])=>TAB_LABELS[k]):[];result.append(N('h4','Visible portal destinations'),N('p',tabs.join(' · ')||'No accessible destinations'));const group=new Map();for(const m of p.modules){if(!group.has(m.category))group.set(m.category,[]);group.get(m.category).push(m);}for(const [name,items] of group){result.append(N('h4',name),table(['Module','Permitted actions','Scope'],items.map(m=>[m.name,m.actions.join(', '),m.scope])));}if(!p.modules.length)result.append(N('p','No accessible published modules.'));result.append(btn('Manage permissions',()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'permissions'})),'ghost'));}catch(e){if(r===request)result.replaceChildren(N('p',e.message));}};
  }catch(e){if(nonce===version)view.replaceChildren(N('p',e.message),btn('Retry',()=>choose(key),'ghost'));}}
 const switchLogin=N('details'),profile=N('details'),name=field('Display name','text',$('drawerName').textContent),photo=field('Profile image','file')
 photo.e.accept='image/jpeg,image/png'
 profile.append(N('summary','My developer profile'),name.l,photo.l,btn('Save profile',async()=>{
  await call('devProfile323',{name:name.v(),photoData:photo.e.files[0]?await window.devPhoto323(photo.e.files[0]):''});location.reload()
 }))
 switchLogin.append(N('summary','Switch login · read-only support'),N('p','Requires an active school support window. Actions stay attributed to Developer.'))
 switchLogin.ontoggle=async()=>{
  if(!switchLogin.open||switchLogin.children.length>2)return
  try{
   const data=await call('developerOverview'),target=chooser('Staff account',data.accounts.filter(p=>p.active))
   switchLogin.append(target.l,btn('Open staff view',()=>{if(!target.v())throw Error('Select staff');sessionStorage.setItem('supportView323',target.v());location.reload()}))
  }catch(e){switchLogin.append(N('p',e.message))}
 }
 root.replaceChildren(N('h3','Developer workspace'),modes,view,switchLogin,profile);landing();
}
function workTools318(root,tools){
 if(!tools?.length)return;
 const c=section('School workflows'),picker=field('Choose workflow','select','',[['','Choose…'],...tools]),body=N('div');
 c.append(picker.l,body);root.append(c);
 let seq=0;
 async function open(){
  const k=picker.v(),ticket=++seq;body.replaceChildren();if(!k)return;
  const out=N('div');body.append(out);
  if(k==='arrival_rules'){
   out.textContent='Loading arrival rules…';
   const d=await call('arrivalList');if(ticket!==seq)return;out.replaceChildren();
   out.append(N('p','The cutoff minute counts as on time. Later staff check-ins earn ½ day after checkout. A student rule overrides a class rule. Existing days are unchanged.'));
   if(can(k,'settings')){
    const shiftBox=N('details','','ins-card')
    shiftBox.append(N('summary','Schedule a school shift'),N('p','Create a separate schedule for each group. Times are local to the school. A later shift can start after the previous schedule ends.'))
    const name=field('Shift name'),opens=field('Check-in opens','time','07:30'),begin=field('Starts at','time','08:00'),grace=field('Grace minutes','number',10),half=field('Full day through','time','08:10'),finish=field('Shift ends','time','14:00'),lock=field('Require checkout at or after shift end','checkbox'),since=field('Effective from','date',d.today),until=field('Last day (optional)','date'),find=field('Find staff','search')
    since.e.min=d.today;grace.e.max=180
    const auto=field('Use start plus grace for half-day cutoff','checkbox',true)
    const times=()=>{half.e.readOnly=auto.e.checked;if(auto.e.checked&&begin.v()){const [h,m]=begin.v().split(':').map(Number),n=h*60+m+Number(grace.v());half.e.value=n<1440?String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'):''}}
    begin.e.oninput=grace.e.oninput=auto.e.onchange=times;times()
    fields(shiftBox,[name,opens,begin,grace,auto,half,finish,lock,since,until,find])
    const roster=N('div','','shift-roster'),people=d.targets.staff.map(([id,label])=>{const box=field(label,'checkbox');roster.append(box.l);return {id,label,box}})
    find.e.oninput=()=>people.forEach(p=>p.box.l.hidden=!matchesText(find.v(),p.label,p.id))
    shiftBox.append(roster,btn('Assign shift',async()=>{
     const targets=people.filter(p=>p.box.v()).map(p=>p.id)
     if(!targets.length||!name.v().trim())throw Error('Name the shift and select staff')
     if(!confirm('Assign '+name.v()+' to '+targets.length+' staff? Check-ins after '+half.v()+' earn half-day credit.'))return
     await call('arrivalSave',{kind:'staff',target:targets[0],targets,shift:{name:name.v(),open:opens.v(),begin:begin.v(),finish:finish.v(),grace:grace.v(),lock:lock.v()},cutoff:half.v(),start:since.v(),end:until.v(),confirm:true});await open()
    }))
    out.append(shiftBox,N('h4','Individual or class cutoff'))
    const kind=field('Applies to','select','staff',[['staff','Teacher or employee'],['class','Whole class'],['student','Individual student']]),search=field('Find name, class or ID','search'),who=field('Choose target','select'),cutoff=field('Full day through','time','09:00'),start=field('Starts','date',d.today),end=field('Through (optional)','date');
    start.e.min=d.today;
    function populate(){
     const list=d.targets[kind.v()].filter(([id,label])=>matchesText(search.v(),id,label));
     who.e.replaceChildren(new Option('Choose…',''),...list.map(([id,label])=>new Option(label,id)));
    }
    kind.e.onchange=()=>{search.e.value='';populate();};let timer;search.e.oninput=()=>{clearTimeout(timer);who.e.replaceChildren();timer=setTimeout(populate,160);};populate();
    fields(out,[kind,search,who,cutoff,start,end]);
    out.append(btn('Save arrival rule',async()=>{
     if(!who.v()||!cutoff.v()||!start.v())throw Error('Select a target, cutoff and start date');
     if(!confirm('After '+cutoff.v()+' apply half-day attendance to '+who.e.selectedOptions[0].text+' from '+start.v()+'?'))return;
     await call('arrivalSave',{kind:kind.v(),target:who.v(),cutoff:cutoff.v(),start:start.v(),end:end.v(),confirm:true});await open();
    }));
   }
   out.append(N('h3','Active and upcoming'));
   if(!d.rules.length)out.append(N('p','No current rules.'));
   else out.append(table(['Target','Full day through','Dates','Action'],d.rules.map(r=>[(r.shift?r.shift.name+' · '+r.shift.open+' / '+r.shift.begin+'–'+r.shift.finish+' · '+r.shift.grace+' min grace'+(r.shift.lock?' · strict checkout':'')+' · ':'')+(r.targets||[r.target]).map(id=>d.targets[r.kind].find(a=>a[0]===id)?.[1]||id).join(', '),r.cutoff,r.start+' — '+(r.end||'ongoing'),can(k,'settings')?btn('Stop',async()=>{if(confirm('Stop for future entries? Saved attendance stays unchanged.')){await call('arrivalStop',{id:r.id,confirm:true});await open();}},'danger'):'Read only'])));
   return;
  }
  const date=field('Date','date',schoolDate()),month=field('Salary month','month',monthNow()),search=field('Filter results','search'),view=field('Review status','select','open',[['open','Needs review'],['checked','Reviewed']]),results=N('div');
  date.e.max=schoolDate();month.e.max=monthNow();
  const filters=[view,search];if(['clock_review','roll_review','absence_review'].includes(k))filters.unshift(date);if(k==='balance_review')filters.unshift(month);
  fields(out,filters);out.append(N('p','Reviewed items stay here until the source is corrected. Reviewing does not change attendance or payroll.'),btn('Refresh list',()=>load()),results);
  let generation=0;
  async function load(offset=0){
   const stamp=++generation,query={module:k,date:date.v(),month:month.v(),search:search.v(),reviewed:view.v()==='checked',offset};
   results.replaceChildren(N('p','Checking records…'));
   try{
    const page=await call('reviewItems',query);
    if(ticket!==seq||stamp!==generation)return;
    results.replaceChildren(N('p',page.open+' need review · '+page.total+' matching this filter'));
    if(!page.items.length)results.append(N('p','No matching records.'));
    else results.append(table(['Record','Check','Follow-up'],page.items.map(i=>{
     const controls=N('div');
     if(can(k,'update'))controls.append(btn(query.reviewed?'Reopen':'Mark reviewed',async()=>{
      await call('reviewSave',{...query,id:i.id,version:i.version,reviewed:!query.reviewed});await load(page.items.length===1?Math.max(0,offset-30):offset);
     }));
     controls.append(btn('Open '+TAB_LABELS[i.tab],()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:i.tab})),'ghost'));
     return [i.label,i.issue+(query.reviewed?' · Checked by '+i.actor:''),controls];
    })));
    if(offset)results.append(btn('Previous',()=>load(offset-30)));
    if(offset+30<page.total)results.append(btn('Next',()=>load(offset+30)));
   }catch(e){if(stamp===generation)results.textContent=e.message;}
  }
  for(const x of filters)x.e.onchange=()=>load();
  await load();
 }
 picker.e.onchange=()=>open().catch(e=>body.textContent=e.message);
}

async function operations(){
 const c=host('operations');c.replaceChildren();const d=await call('operationsOverview');workTools318(c,d.tools);c.append(stats(d.counts.map(x=>[x.label,x.value])),N('p','Today · '+d.today+' · Updated '+d.updatedAt),N('h3','Action checklist'));
 if(!d.issues.length)c.append(N('p','No checks are available within your published modules.'));
 const targets={office:'Open administration',class:'Open student attendance',employee:'Open responsibilities'};
 for(const x of d.issues){const card=section(x.label);card.append(N('strong',x.value),N('p',x.detail));if(x.value>0&&targets[x.key])card.append(btn(targets[x.key],()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:x.key})),'ghost'));c.append(card);}
 status('operations','Checks calculated from existing records. No records changed.');
}

async function studioTools(){
 const {studio319}=await import('./studio.js?v=28u7');
 return studio319({N,field,fields,btn,section,table,call,can,allowed,status,host,modal,printDoc,schoolDate,money,access,refresh:developer,uid,platformCall});
}
async function studio(){
 const root=host('studio'),epoch=accessEpoch;root.querySelector('[data-terminal]')?.dispatchEvent(new Event('dispose'));root.replaceChildren();
 const ui=await studioTools();if(epoch!==accessEpoch)return;
 await ui.mount(root);status('studio','');
}
async function developer(){
 const root=host('developer');root.replaceChildren(N('p','Publish modules here. School policy and individual permissions also apply.'));
 securityControls(root);
 const setup=N('details','','ins-card'),summaryBrand=N('summary','Institution branding & delivery'),identityHost=N('div');setup.append(summaryBrand,identityHost);root.append(setup);
 let identityLoaded=false,identityLoading=false;
 setup.addEventListener('toggle',async()=>{if(!setup.open||identityLoaded||identityLoading)return;identityLoading=true;identityHost.replaceChildren(N('p','Loading institution settings…'));try{identityHost.replaceChildren(...await brandingPanel());identityLoaded=true;}catch(e){identityHost.replaceChildren(N('p',e.message),btn('Retry loading branding',()=>{setup.open=false;setTimeout(()=>{setup.open=true;},0);},'ghost'));}finally{identityLoading=false;}});
 
 const list=await call('releaseList');if(!list.some(m=>m.id==='mail')||!list.some(m=>m.id==='operations'))root.append(N('p','Backend version mismatch: Bulk Email Studio or Operations & Setup is missing. Replace the Apps Script files and deploy a new version using the same /exec URL.','ins-note'));root.prepend(publicationPanel(list));await (await studioTools()).controls(root,list);
 const tools=section('Administrative controls');tools.append(btn('Manage administrator & staff permissions',()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'permissions'})),'ghost'),btn('Manage school administration',()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'office'})),'ghost'));if(allowed('users'))root.append(tools);status('developer','Modules loaded'+(access.apiVersion?' · Backend '+access.apiVersion:''));
}
function accessGrid26(data,person){
 const area=N('section','','access26'),extra=selectedUserChoices(data.users.filter(x=>x.active&&['TEACHER','EMPLOYEE'].includes(x.role)),'additional staff')
 const pane=N('div'),result=N('p'),show=N('div')
 result.setAttribute('role','status')
 let rev=0,busy=false
 const ids=()=>[...new Set([person.v(),...extra.v()])]
 area.append(extra.l,btn('Load selected staff',load,'ghost'),result,pane,show)
 async function load(){
  const id=person.v(),target=data.users.find(p=>p.id===id),request=++rev
  pane.replaceChildren();show.replaceChildren();result.textContent=''
  area.hidden=!target?.active||!['TEACHER','EMPLOYEE'].includes(target.role)
  if(area.hidden)return
  const chosen=ids()
  result.textContent='Checking current permissions…'
  try{
   const d=await call('matrix26',{ids:chosen})
   if(rev!==request||person.v()!==id)return
   result.textContent='Selected staff · '+chosen.length+' · '+(d.assigned.join(', ')||'No assigned classes')+' · '+(d.denied?'Exam access denied by legacy settings':d.exam.length?'Exam access · '+d.exam.join(', '):'No matching examination permissions')+(d.limited?' · Existing examination limits apply':'')
   const mode=field('Apply changes','select',chosen.length>1?'add':'replace',[['add','Add permissions'],['replace','Replace edited rows only']])
   const pc=field('Attendance method','select',d.workstation.method,[['phone','Personal smartphone GPS only'],['pc','Registered campus workstation only'],['both','Smartphone and school computer']])
   const computers=N('div'),registry=d.devices.map(x=>[x.id,field(x.name,'checkbox',d.workstation.devices.includes(x.id))])
   computers.append(N('p','Leave all unchecked to allow any registered school computer.'),...registry.map(([,f])=>f.l))
   let pcChanged=false
   pc.e.onchange=()=>{pcChanged=true;computers.hidden=pc.v()==='phone'}
   computers.onchange=()=>{pcChanged=true}
   computers.hidden=pc.v()==='phone'
   pane.append(mode.l)
   if(d.items.some(x=>x.id==='attendance'))pane.append(pc.l,computers)
   const rows=new Map(),groups=new Map(),changed=new Set(),find=field('Find a module','search'),bar=N('div','','ins-fields')
   pane.append(find.l,bar)
   const update=(r,a,on)=>{
    if(!r||!r.inputs.has(a))return
    const c=r.inputs.get(a);c.e.checked=on;changed.add(r.id)
    if(on){
     r.inputs.get('view').e.checked=true
     if(a!=='view')r.line.open=true
     for(const key of r.parents){
      const p=rows.get(key);if(!p)continue
      update(p,p.inputs.has(a)&&['marks','exam','timetable'].includes(key)?a:'view',true)
      p.line.open=true
     }
    }else if(a==='view'){
     for(const f of r.inputs.values())f.e.checked=false
     for(const child of rows.values())if(child.parents.includes(r.id))update(child,'view',false)
    }
    paint()
   }
   function paint(){
    for(const r of rows.values())r.line.dataset.granted=r.inputs.get('view').v()?'yes':'no'
    summary.textContent=changed.size+' edited modules · '+[...changed].filter(k=>!rows.get(k).inputs.get('view').v()).map(k=>rows.get(k).name).join(', ')
   }
   const summary=N('p');summary.setAttribute('role','status')
   for(const item of d.items){
    const group=groups.get(item.category)||N('details'),line=N('details'),g=d.current[item.id]
    if(!groups.has(item.category)){group.append(N('summary',item.category));groups.set(item.category,group);pane.append(group)}
    const label=N('summary'),select=field(item.name,'checkbox',!!g?.enabled),inputs=new Map([['view',select]]),actions=N('div','','ins-fields')
    const row={...item,line,inputs,group}
    label.append(select.l);line.append(label,actions);group.append(line);rows.set(item.id,row)
    select.e.onchange=()=>{update(row,'view',select.v());line.open=select.v();if(select.v())for(const sub of rows.values())if(sub.parents.includes(item.id)){sub.group.open=true;sub.line.open=true}}
    for(const a of item.actions.filter(a=>a!=='view')){
     const f=field(a==='create'&&item.id==='exam_marks'?'Enter marks':a[0].toUpperCase()+a.slice(1),'checkbox',!!g?.enabled&&g.actions.includes(a))
     f.e.onchange=()=>update(row,a,f.v());actions.append(f.l);inputs.set(a,f)
    }
    if(item.actions.length>1)actions.append(btn('Full access',()=>item.actions.forEach(a=>update(row,a,true)),'ghost'))
    else actions.append(N('small','View only'))
    if(item.id==='reports'){
     const scope=field('Report scope','select',['selected_classes','own'].includes(g?.scope)?g.scope:'assigned',[['own','Own only'],['assigned','All assigned classes'],['selected_classes','Selected assigned classes']])
     const classes=selectedUserChoices(data.reportClasses.map(id=>({id,name:id})),'classes')
     classes.set(g?.selectedClasses||[])
     scope.e.onchange=()=>{classes.l.hidden=scope.v()!=='selected_classes';changed.add(item.id);paint()}
     classes.l.addEventListener('change',()=>{changed.add(item.id);paint()})
     classes.l.hidden=scope.v()!=='selected_classes';line.append(scope.l,classes.l)
     row.scope=()=>({scope:scope.v(),selectedClasses:classes.v()})
    }
   }
   find.e.oninput=()=>{for(const r of rows.values()){r.line.hidden=!r.name.toLowerCase().includes(find.v().toLowerCase());if(!r.line.hidden&&find.v())r.group.open=true}}
   for(const action of ['update','print','export'])bar.append(btn('Add '+action+' to selected',()=>{for(const r of rows.values())if(r.inputs.get('view').v()&&!r.line.hidden)update(r,action,true)},'ghost'))
   paint()
   const save=btn('Save all permissions',async()=>{
    if(busy)return
    if(person.v()!==id||JSON.stringify(ids())!==JSON.stringify(chosen))throw Error('Load selected staff before saving')
    const patch=[...changed].map(k=>{const r=rows.get(k);return {id:k,actions:[...r.inputs].filter(([,f])=>f.v()).map(([a])=>a),...r.scope?.()}})
    if(!pcChanged&&!patch.length)throw Error('Choose a change first')
    if((chosen.length>1||mode.v()==='replace'&&patch.some(x=>!x.actions.length))&&!confirm('Apply '+mode.v()+' to '+chosen.length+' accounts? '+summary.textContent))return
    busy=true
    try{
     const data=await call('matrix26',{save:true,ids:chosen,revision:d.revision,patch,mode:mode.v(),pc:pcChanged?{method:pc.v(),devices:registry.filter(([,v])=>v.v()).map(([k])=>k)}:null})
     if(person.v()===id){await permissions();status('permissions','Saved · '+data.saved)}
    }finally{busy=false}
   })
   pane.append(summary,save)
  }catch(e){if(rev===request)result.textContent=e.message}
 }
 person.e.addEventListener('change',()=>{extra.set([]);load()})
 area.hidden=true
 return area
}

async function permissions(){
 const root=host('permissions');root.replaceChildren(N('p','Loading available accounts and modules…','ins-note'));const data=await call('grantUsers'),c=section('Individual User ID permissions');root.replaceChildren();
 const search=field('Find user','search'),roles=field('Role','select','',[['','All roles'],...new Set(data.users.map(p=>p.role))]),accountStatus=field('Status','select','',[['','All statuses'],['active','Active'],['inactive','Inactive']]),person=field('Selected user','select','',[['','Choose registered account']]),target=selectedUserChoices(data.targets),reportClass=selectedUserChoices((data.reportClasses||[]).map(id=>({id,name:id,role:'Class'})),'classes'),method=field('What do you want to do?','select','single',[['single','Configure one module'],['quick','Enable / revoke several modules']]),level=field('Module type','select','main',[['main','Main modules'],['sub','Submodules / examination features']]),module=field('Module','select','',[['','Choose module'],...data.modules.map(x=>[x.id,x.name+(access.developer&&!x.released?' · Unpublished':'')])]),enabled=field('Enable module','checkbox',false),scope=field('Data scope','select','own',[['own','Own data'],['assigned','Assigned classes / existing scope'],['selected_classes','Choose specific classes'],['all_classes','All student classes'],['department','Assigned department'],['selected','Selected users'],['institution','Institution-wide']]),dedicated=field('Display-only account','checkbox',true),advice=N('p','','ins-note');
 const filterBox=N('details','','ins-choice-dropdown');filterBox.append(N('summary','Find or filter accounts'));fields(filterBox,[search,roles,accountStatus]);
 c.append(person.l,filterBox);if(can("permissions","settings"))c.append(accessGrid26(data,person));
 if(can('permissions','settings')){
  const copy=N('details'),from=chooser('Give similar permissions to selected user from',data.users.filter(x=>['TEACHER','EMPLOYEE'].includes(x.role)&&x.active))
  copy.append(N('summary','Copy permissions from another employee'),from.l,N('p','Replaces editable module and action permissions, including report scopes. Keeps assignments, remote attendance, sensitive records, TV and WhatsApp access separate.'),btn('Save copied permissions',async()=>{
   const id=person.v();if(!id||!from.v()||id===from.v())throw Error('Choose a recipient first, then another staff member')
   if(!confirm('Replace permissions for '+id+' with permissions from '+from.v()+'?'))return
   await call('copy323',{userId:id,from:from.v(),confirm:true});await permissions();status('permissions','Permissions copied')
  }));c.append(copy)
 }
const methodBox=N('div','','permission-stage'),advanced=N('details');advanced.append(N('summary','Advanced module settings'),methodBox);methodBox.append(method.l);c.append(advanced);
 const singleBox=N('div','','permission-stage');fields(singleBox,[level,module]);advanced.append(singleBox);
 const optionsBox=N('div','','permission-stage');optionsBox.append(enabled.l,advice);fields(optionsBox,[scope,dedicated]);optionsBox.append(target.l,reportClass.l);
 const actionMode=field('Allowed actions','select','view',[['view','View only'],['print','View and print'],['custom','Choose actions']]);
 optionsBox.append(actionMode.l);const actions=['view','create','update','delete','print','export','finalize','settings'].map(x=>[x,field(x[0].toUpperCase()+x.slice(1),'checkbox',x==='view')]);const customActions=fields(optionsBox,actions.map(x=>x[1]));advanced.append(optionsBox);
 let grants={},loadedUser='',request=0,saving=false,quick=null;
 const ready=()=>!!person.v()&&loadedUser===person.v()&&method.v()==='single'&&!!module.v()&&!saving;
 const readOnly=['payroll','salary','resignation','performance','analytics'];
 const targetAdmin=()=>data.users.find(p=>p.id===person.v())?.role==='ADMIN';
 function syncControls(){
   const loaded=!!person.v()&&loadedUser===person.v();methodBox.hidden=!loaded;singleBox.hidden=!loaded||method.v()!=='single';optionsBox.hidden=singleBox.hidden||!module.v();if(quick)quick.root.hidden=!loaded||method.v()!=='quick';
   const m=data.modules.find(x=>x.id===module.v()),r=ready(),tv=m?.id==='tv_display',report=m?.id==='reports',configurable=report||m?.isNew&&m.id!=='live';
   for(const o of scope.e.options)if(['all_classes','selected_classes'].includes(o.value))o.hidden=o.disabled=!report;
   module.e.disabled=!loaded||saving;method.e.disabled=level.e.disabled=saving;enabled.e.disabled=!r;scope.l.hidden=!enabled.v()||targetAdmin()||!configurable;actionMode.l.hidden=!enabled.v()||tv||m?.id==='live';customActions.hidden=!enabled.v()||tv||actionMode.v()!=='custom';scope.e.disabled=!r||targetAdmin()||!configurable;dedicated.l.hidden=!tv||targetAdmin();dedicated.e.disabled=!r||targetAdmin();target.l.hidden=!enabled.v()||targetAdmin()||scope.v()!=='selected'||!configurable;target.disable(!r);reportClass.l.hidden=!enabled.v()||targetAdmin()||!report||scope.v()!=='selected_classes';reportClass.disable(!r);
   for(const [a,f] of actions)f.e.disabled=!r||!m?.actions?.includes(a)||tv&&a!=='view'||!targetAdmin()&&m?.isNew&&readOnly.includes(m.id)&&!['view','print','export'].includes(a);
   save.hidden=optionsBox.hidden||!can('permissions','settings');save.disabled=!can('permissions','settings')||!r||!access.developer&&!m?.released&&enabled.v();advice.textContent=m?.id==='admission_call'?'Teachers need Finalize, Admission Create, student admission permission and assigned classes. Otherwise an administrator reviews.':m?.id==='payslip'?'Enable My Salary with Own scope first. View opens finalized slips. Print is separate.':tv?'Display-only accounts open the TV dashboard automatically. Other school modules remain blocked, even if TV access is disabled. Clear Display-only account deliberately to restore ordinary permissions. New TV grants default to Institution-wide for all classes and attendance totals. Existing restricted scopes are preserved; choose Institution-wide for the full school.':m&&!m.released?'Unpublished. Grants are saved but users cannot use it until publication.':!r?'Choose a registered user and module.':m?.parents?.length?'Required main modules: '+m.parents.map(p=>p.name).join(', ')+'. Use quick view grants to include them.':report?'Reports only show authorized people and classes. View and Print are separate permissions.':'Checked actions are granted only within the chosen scope.';
 }
 function update(){
   groupedOptions(module.e,data.modules.filter(x=>(!x.adminOnly||targetAdmin())&&moduleLevel(x)===level.v()));
   const g=grants[module.v()],m=data.modules.find(x=>x.id===module.v()),tv=m?.id==='tv_display';enabled.e.checked=g?g.enabled:!!m;scope.e.value=targetAdmin()?'institution':g?.scope||(tv?'institution':m?.isNew?'own':'assigned');dedicated.e.checked=tv&&!targetAdmin()&&(g?.displayOnly??true);target.set(g?.selected||[]);reportClass.set(g?.selectedClasses||[]);
   for(const [a,f] of actions)f.e.checked=tv?a==='view':g?g.actions.includes(a):!!m&&(targetAdmin()?m.actions?.includes(a):a==='view');
   const selectedActions=actions.filter(([,f])=>f.e.checked).map(([a])=>a);actionMode.e.value=selectedActions.length===1&&selectedActions[0]==='view'?'view':selectedActions.length===2&&selectedActions.includes('view')&&selectedActions.includes('print')?'print':'custom';const printOption=[...actionMode.e.options].find(o=>o.value==='print');if(printOption)printOption.disabled=!m?.actions?.includes('print');
   syncControls();
 }
 function refreshPeople(){
   if(saving)return;const keep=person.v(),list=sortedPeople(data.users).filter(p=>(!roles.v()||p.role===roles.v())&&(!accountStatus.v()||(accountStatus.v()==='active')===p.active)&&matchesText(search.v(),p.id,p.name,p.role,p.department));
   person.e.replaceChildren(uiOption('Choose registered account',''),...list.map(p=>new Option(personLabel(p),p.id)));person.e.value=list.some(p=>p.id===keep)?keep:'';
   if(person.v()!==keep)loadUser();
 }
 async function loadUser(){
   const id=person.v(),version=++request;grants={};loadedUser='';module.e.value='';method.e.value='single';level.e.value='main';update();quick?.setUser('',{});if(!id)return;
   status('permissions','Loading permissions…');
   try{const result=await call('grantGet',{userId:id});if(version!==request||person.v()!==id)return;grants=result;loadedUser=id;update();quick?.setUser(id,grants);status('permissions','Choose a user and module');}
   catch(e){if(version===request){loadedUser='';update();status('permissions',e.message,true);}}
 }
 const save=btn('Save individual module permission',async()=>{
   if(!ready())throw Error('Choose a registered user and module');
   if(enabled.v()&&scope.v()==='selected'&&!target.v().length)throw Error('Choose at least one selected user');
   if(enabled.v()&&scope.v()==='selected_classes'&&!reportClass.v().length)throw Error('Choose at least one class');
   const tv=module.v()==='tv_display',body={userId:person.v(),module:module.v(),enabled:enabled.v(),scope:scope.v(),selected:scope.v()==='selected'?target.v():[],...(module.v()==='reports'?{selectedClasses:scope.v()==='selected_classes'?reportClass.v():[]}:{}),actions:actions.filter(([,f])=>f.v()&&!f.e.disabled).map(([k])=>k),...(tv?{displayOnly:dedicated.v()}:{})};
   if(tv&&body.displayOnly&&!confirm('Set this account to dedicated display-only access? All other module operations will be blocked.'))return;
   if(tv&&!body.displayOnly&&grants.tv_display?.displayOnly&&!confirm('Remove the dedicated display restriction? The account may regain its existing ordinary permissions.'))return;
   clearTimeout(timer);saving=true;person.e.disabled=roles.e.disabled=accountStatus.e.disabled=search.e.disabled=true;syncControls();
   try{const result=await call('grantSave',body);await permissions();status('permissions','Permission saved. Backend access applies immediately.');}
   finally{saving=false;person.e.disabled=roles.e.disabled=accountStatus.e.disabled=search.e.disabled=false;update();setTimeout(syncControls,0);}
 });
 let timer;search.e.oninput=()=>{clearTimeout(timer);timer=setTimeout(refreshPeople,120);};roles.e.onchange=accountStatus.e.onchange=refreshPeople;person.e.onchange=loadUser;module.e.onchange=update;level.e.onchange=()=>{module.e.value='';update();};method.e.onchange=syncControls;scope.e.onchange=syncControls;enabled.e.onchange=syncControls;actionMode.e.onchange=()=>{if(actionMode.v()!=='custom')for(const [a,f] of actions)f.e.checked=a==='view'||actionMode.v()==='print'&&a==='print'&&!f.e.disabled;syncControls();};refreshPeople();update();if(can('permissions','settings'))advanced.append(save);
 const original=N('details','','ins-card');original.append(N('summary','Advanced / legacy action permissions'));if(can('permissions','settings')&&['attendance','admission','students','cards','reports','classes'].some(allowed))original.append(btn('Configure available action permissions',()=>{$('m-perms').showModal();},'ghost'));if(allowed('exam')&&allowed('exam_permissions'))original.append(btn('Exam permission settings',()=>{dispatchEvent(new CustomEvent('portalnavigate',{detail:'exam'}));},'ghost'));root.append(c);if(can('permissions','settings')){quick=quickPermissionPanel(data,()=>loadedUser===person.v()?person.v():'',async(result,id)=>{if(id&&person.v()===id){grants=result?.grants||await call('grantGet',{userId:id});if(person.v()===id){update();quick.setUser(id,grants);status('permissions','Selected permissions updated.');}}});quick.root.hidden=true;root.append(quick.root);}if(original.querySelector('button'))root.append(original);status('permissions','Choose a user and module');
}
function salaryRows(d){const f=d.final,c=d.calculation;return [['Employee',d.person.name+' · '+d.person.id],['Salary month',d.month],['Status',f?'Finalized':'Provisional'],(f?.summary??c)?.dailyRate!=null?['Daily rate',money((f?.summary??c).dailyRate)]:['Assigned monthly salary',money(f?.summary?.monthlySalary??c?.monthlySalary)],['Verified earnings',money(f?.summary?.earned??c?.earned)],['Estimated month-end salary',f?'Finalized':money(c?.estimated)],['Half-days',f?.summary?.half??c?.half??'Unavailable'],['Payable days',f?.summary?.payableDays??c?.payableDays],['Attendance deductions',money(f?.summary?.attendanceDeductions??c?.attendanceDeductions)],['Fixed deductions',money(f?.summary?.fixedDeductions??c?.fixedDeductions)],['Overtime',money(f?.summary?.overtime??c?.overtime)],...(f?[['Bonus',money(f.bonus)],['Arrears',money(f.arrears)],['Advance adjustment',money(f.advance)],['Extra deduction',money(f.extraDeduction)]]:[]),['Net finalized',money(f?.net)],['Paid',money(f?.paid)],['Payment date',f?.paymentDate||'Not recorded'],['Payment status',f?(f.paid>=f.net?'Paid':f.paid>0?'Partially paid':'Unpaid'):'Not finalized'],['Balance',f?money(f.net-f.paid):'Not finalized'],...(Object.hasOwn(d,'previous')?[['Previous month finalized',money(d.previous?.net)],['Previous payment',money(d.previous?.paid)],['Previous balance',d.previous?money(d.previous.net-d.previous.paid):'Not finalized']]:[]),['Pending attendance / verification',c?.pending??0]];}
async function salaryView(root,mode,personList=[]){
 const c=section(mode==='payroll'?'Payroll overview & finalization':'My Salary & Salary History'),month=field('Salary month','month',monthNow()),date=field('Earned up to (optional)','date'),person=personList.length?chooser('Employee',personList):null,detail=N('div'),version=field('Finalized version (optional)','select','',[['','Latest version']]);if(person)person.e.value=personList.some(x=>x.id===uid)?uid:personList.length===1?personList[0].id:'';
 fields(c,person?[person,month,date,version]:[month,date,version]);month.e.onchange=()=>version.e.replaceChildren(uiOption('Latest version',''));if(person)person.e.onchange=()=>version.e.replaceChildren(uiOption('Latest version',''));
 let current=null;
 const load=async()=>{if(person&&!person.v())throw Error('Choose an authorized employee');detail.replaceChildren();const body={month:month.v(),asOf:date.v()||undefined,version:version.v()||undefined,...person?{userId:person.v()}:{}};current=await call(mode==='payroll'?'payrollDetail':'salary',body);if(current.summaryOnly){
  version.e.replaceChildren(uiOption('Latest version',''));
  detail.replaceChildren(table(['Finalized salary','Value'],[['Month',current.month],['Net',money(current.net)],['Paid',money(current.paid)],['Balance',money(current.net-current.paid)],['Payment date',current.paymentDate||'Not recorded']]));
  return;
 }const vkeep=version.v();version.e.replaceChildren(uiOption('Latest version',''),...current.history.filter(x=>x.month===month.v()).map(x=>new Option('Version '+x.version,String(x.version))));version.e.value=vkeep;detail.replaceChildren(table(['Salary details','Value'],salaryRows(current)));if(current.calculation?.half)detail.append(table(['Half-day','Rate','Payable day'],current.calculation.dayDetails.filter(x=>x.status==='Half-Day').map(x=>[x.date,money(x.rate),x.fraction??'Pending'])));if(current.calculation?.missing.length)detail.append(table(['Date','Pending verification'],current.calculation.missing.map(x=>[x.date,x.reason])));if(current.history.length)detail.append(table(['Month','Net','Paid','Version'],current.history.map(x=>[x.month,money(x.net),money(x.paid),x.version])));if(current.final&&(admin()||can('payslip','print'))&&can(mode==='payroll'?'payroll':'salary','print'))detail.append(btn('Print finalized salary slip',async()=>{const data=await call(mode==='payroll'?'payrollPrint':'salaryPrint',body);await printDoc('Salary slip',data.school,salaryRows(data));}));if(mode==='payroll'&&admin()&&can('payroll','finalize')&&!version.v())adminPayActions(detail,current,load);};
 c.append(btn('Load salary',load),btn('Previous month salary',async()=>{
  const prev=new Date(monthNow()+'-01T12:00:00Z');prev.setUTCMonth(prev.getUTCMonth()-1);
  month.e.value=prev.toISOString().slice(0,7);date.e.value='';month.e.onchange();detail.replaceChildren();await load();
 },'ghost'),detail);
 if(mode==='payroll'&&admin()){const list=N('div');c.append(btn('View monthly payroll list',async()=>{const d=await call('payrollOverview',{month:month.v()});list.replaceChildren(table(['Employee','Status','Net / estimate','Paid','Pending','Open'],d.data.map(x=>[x.person.name,x.status,money(x.net),money(x.paid),x.pending,btn('Open',async()=>{person.e.value=x.person.id;await load();},'ghost')])),N('p',d.data.length+' of '+d.total+' employees shown.'));}),list);}
 root.append(c);
 if(mode==='salary'&&!admin()&&(!person||person.v()===uid)){try{await load();}catch(e){detail.textContent=e.message;}}
}
function adminPayActions(root,d,reload){
 const f=d.final,c=section(f?'Finalized payroll · authorized revision / payment':'Finalize payroll'),reason=field('Reason','text'),bonus=field('Bonus','number',0),arrears=field('Arrears','number',0),advance=field('Advance adjustment','number',0),extra=field('Authorized extra deduction','number',0);fields(c,[reason,bonus,arrears,advance,extra]);
 c.append(btn(f?'Create new payroll revision':'Finalize closed month',async()=>{if(!confirm('Finalize payroll with verified source records and these adjustments?'))return;await call('payrollFinalize',{userId:d.person.id,month:d.month,reason:reason.v(),bonus:bonus.v(),arrears:arrears.v(),advance:advance.v(),extraDeduction:extra.v(),confirm:true,revise:!!f,expectedVersion:f?.version||0});await reload();status('employee','Payroll saved; finalized versions retained');}));
 if(f){const amount=field('Payment amount','number',0),ref=field('Unique payment reference','text'),date=field('Payment date','date',schoolDate());fields(c,[amount,ref,date]);c.append(btn('Record payment already made',async()=>{if(!confirm('Record payment? No money will be transferred.'))return;await call('payment',{userId:d.person.id,month:d.month,expectedVersion:f.version,amount:amount.v(),receipt:ref.v(),date:date.v(),confirm:true});await reload();status('employee','Payment recorded');}));}
 root.append(c);
}
async function payrollConfig(root,data){
 const c=section('Payroll policies'),name=field('Policy name'),method=field('Calculation method','select','working',['working','calendar','fixed',['daily','Daily rate per payable day']]),effective=field('Effective date','date',schoolDate().slice(0,7)+'-01'),fixed=field('Fixed payable days','number',30),half=field('Half-day payable fraction','number',0.5),hours=field('Required working hours','number',8.5),leave=field('Recorded Leave paid','checkbox',true),comp=field('Comp-off paid','checkbox',true),week=field('Weekly off paid','checkbox',true),campus=field('Campus Off paid','checkbox',true),off=field('Holiday paid','checkbox',true),late=field('Late deduction per day','number',0),ot=field('Overtime hourly rate','number',0);
 const weekdays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((d,i)=>field(d,'checkbox',i===0))
 half.e.readOnly=true
 method.e.onchange=()=>{for(const x of [week,off,campus])x.l.hidden=method.v()==='working';week.e.checked=campus.e.checked=off.e.checked=method.v()!=="daily";fixed.l.hidden=method.v()!=="fixed";};method.e.onchange();fields(c,[name,method,effective,fixed,half,hours,leave,comp,off,week,campus,late,ot]);c.append(N('h4','Recurring weekly off · payroll'));fields(c,weekdays);c.append(N('p','For a daily rate, enter the amount for one payable day in the salary structure. Check paid leave and days off before saving.'));c.append(btn('Save new policy version',async()=>{await call('policySave',{name:name.v(),method:method.v(),effective:effective.v(),fixedDays:fixed.v(),halfFraction:half.v(),requiredHours:hours.v(),leavePaid:leave.v(),compPaid:comp.v(),offPaid:off.v(),weekPaid:week.v(),campusPaid:campus.v(),weekdays:weekdays.flatMap((x,i)=>x.e.checked?[i]:[]),lateDeduction:late.v(),overtimeRate:ot.v()});await employee();}));
 const s=section('Effective-dated salary structure'),person=chooser('Employee',data.people),policy=field('Payroll policy','select','',[['','Choose payroll policy'],...data.policies.map(p=>[p.id,p.name+' · '+p.method+' · '+p.effective])]),date=field('Effective date','date',schoolDate().slice(0,7)+'-01'),basic=field('Monthly basic salary','number',0),allowance=field('Monthly allowances','number',0),deduction=field('Monthly fixed deductions','number',0);fields(s,[person,policy,date,basic,allowance,deduction]);policy.e.onchange=()=>{const daily=data.policies.find(x=>x.id===policy.v())?.method==='daily';[basic,allowance,deduction].forEach((f,i)=>{f.l.firstChild.textContent=(daily?'Daily ':'Monthly ')+['basic salary','allowances','deductions'][i];});};s.append(btn('Save salary structure',async()=>{await call('structureSave',{userId:person.v(),policyId:policy.v(),effective:date.v(),basic:basic.v(),allowance:allowance.v(),fixedDeduction:deduction.v()});status('employee','Effective-dated structure saved');}));root.append(c,s);
}
async function resignation(root){
 const c=section('Resignation Application'),date=field('Application date','date',schoolDate()),last=field('Proposed last working date','date',schoolDate()),why=field('Reason','textarea'),message=field('Additional message (optional)','textarea');fields(c,[date,last,why,message]);c.append(N('p','Private document only. It is not submitted to the school and does not change your employment status.','ins-note'),btn('Preview resignation',async()=>{if(!why.v().trim()||last.v()<date.v())throw Error('Enter reason and valid dates');const d=await call('resignation'),rows=[['Date',date.v()],['To','The Principal, '+d.school.name],['Subject','Resignation application'],['Employee',d.person.name+' ('+d.person.id+')'],['Designation / department',d.person.role+' / '+d.person.department],['Proposed last working date',last.v()],['Application','Respected Sir/Madam,\nI hereby submit my resignation for the following reason: '+why.v()+'\n'+message.v()+'\nKindly accept my resignation with effect from the proposed last working date.\nYours faithfully,\n'+d.person.name]];
 const p=N('div');p.append(table(['Field','Details'],rows),can('resignation','print')?btn('Print / Save PDF',async()=>{await call('resignationPrint');return printDoc('Resignation Application',d.school,rows);}):N('p','Printing is not permitted'));modal('Preview resignation application',p);}));
 root.append(c);
}
async function responsibilities(root){
 const c=section('Responsibilities and verified tasks'),list=N('div');
 const load=async()=>{const rows=await call('tasks');list.replaceChildren(table(['Assigned user','Responsibility','Due','Status','Action'],rows.map(r=>[r.userId,r.title,r.due,r.state,r.state==='OPEN'&&r.userId===uid&&can('tasks','update')?btn('Submit evidence',()=>{const f=field('Completion evidence','textarea'),body=N('div');body.append(f.l,btn('Submit',async()=>{await call('taskSubmit',{id:r.id,evidence:f.v()});body.closest('dialog').close();await load();}));modal('Submit work',body);}):r.state==='SUBMITTED'&&admin()&&can('tasks','update')?btn('Review',()=>{const body=N('div'),note=field('Review note','textarea');body.append(N('p',r.evidence),note.l,btn('Verify completion',async()=>{await call('taskReview',{id:r.id,accept:true,reason:note.v(),confirm:true});body.closest('dialog').close();await load();}),btn('Return to assignee',async()=>{await call('taskReview',{id:r.id,accept:false,reason:note.v(),confirm:true});body.closest('dialog').close();await load();}));modal('Review evidence',body);}):'—'])));};
 if(admin()&&can('tasks','create')){const list=await call('taskOptions'),person=chooser('Employee',list),title=field('Responsibility'),category=field('Category','select','work',[['work','Assigned work'],['data','Timely data update'],['accuracy','Data validation'],['role','Role-specific responsibility']]),due=field('Due date','date',schoolDate());fields(c,[person,title,category,due]);c.append(btn('Assign responsibility',async()=>{await call('taskSave',{userId:person.v(),title:title.v(),category:category.v(),due:due.v()});title.e.value='';await load();}));}
 c.append(btn('Load responsibilities',load,'ghost'),list);root.append(c);
}
function performanceTable(d,small=false){const rows=d.data.filter(x=>!small||x.rank!==null&&x.rank<=5);return table(['Employee','Role','Role score / 100','Coverage','Role rank','Change','Details'],rows.map(x=>[x.person.name,x.role,x.score,(x.completeness??x.coverage)+'% ('+x.coverage+' measured points)',x.rank,x.improvement,btn('Breakdown',()=>{const body=N('div');body.append(N('p','Unresolved attendance/hours: '+x.unresolved),table(['Metric','Achieved','Target','Points','Maximum'],Object.entries(x.metrics).map(([k,v])=>[k,v.achieved,v.target,v.points,v.maximum])));modal(x.person.name+' · '+x.status,body);},'ghost')]));}
async function performance(root){
 const c=section('Performance & Recognition'),month=field('Reporting month','month',monthNow()),list=N('div');fields(c,[month]);c.append(btn('Calculate from verified records',async()=>{const d=await call('performance',{month:month.v()});list.replaceChildren(staffComparison(d),N('h3','Role-specific evaluation'),N('p',d.scope+' · Role comparisons use matching policy and available metrics.'),performanceTable(d),N('h3','Finalized awards'),table(['User','Category','Score','Rank','Certificate'],d.awards.map(a=>[a.userId,a.category,a.score,a.rank,can('performance','print')?btn('Print certificate',async()=>{const x=await call('awardPrint',{id:a.id});await printDoc('Certificate of Appreciation',x.school,[['Award',x.award.category],['Presented to',x.person.name],['Designation',x.person.role],['Period',x.award.month],['Performance score',x.award.score+' / 100']]);}):'Not permitted'])));}),list);
 if(admin()&&can('performance','settings')){const p=section('Role-based evaluation policy'),roleField=field('Role','select','TEACHER',['TEACHER','EMPLOYEE','PRINCIPAL','VICE_PRINCIPAL','HR','ACCOUNTANT','LIBRARIAN','TRANSPORT','SECURITY','RECEPTIONIST','AUDITOR']),effective=field('Effective month start','date',monthNow()+'-01'),hours=field('Required hours','number',8.5),coverage=field('Minimum measured coverage (%)','number',70),weights=Object.entries({attendance:15,punctuality:10,hours:10,work:20,data:15,accuracy:10,role:10,improvement:10}).map(([k,v])=>[k,field(k+' points','number',v)]);fields(p,[roleField,effective,hours,coverage,...weights.map(x=>x[1])]);p.append(btn('Save scoring policy',async()=>{await call('performancePolicy',{role:roleField.v(),effective:effective.v(),requiredHours:hours.v(),minCoverage:coverage.v(),weights:Object.fromEntries(weights.map(([k,f])=>[k,f.v()]))});status('employee','Scoring policy saved. No individual points were entered.');}));c.append(p);}root.append(c);
}
async function employee(){
 const root=host('employee');root.replaceChildren();if(allowed('payslip')&&!admin())root.append(btn('My payslips',slipPicker));if(admin()&&can('payroll','settings')){const d=await call('payrollConfig');await salaryView(root,'payroll',d.people);await payrollConfig(root,d);}
 else if(allowed('payroll'))await salaryView(root,'payroll',await call('payrollTargets'));if(allowed('salary'))await salaryView(root,'salary',await call('salaryTargets'));if(!admin()&&allowed('resignation'))await resignation(root);if(allowed('tasks'))await responsibilities(root);if(allowed('performance'))await performance(root);
 status('employee','Choose an authorized employee service');
}
function tickSchoolClock(){if(document.hidden||active!=='analytics')return;const c=host('analytics').querySelector('[data-school-clock]');if(c)c.textContent='School time · '+new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date())+' IST (device clock)';}
setInterval(tickSchoolClock,15000);
async function mail(){const mod=await import('./email.js?v=2026.12.22');await mod.mountEmail(host('mail'),{call:(op,body={},silent=false)=>api('institution',{op,...body},{fresh:true,silent}),can:a=>can('mail',a),alive:()=>allowed('mail')&&admin(),user:()=>uid,status:t=>status('mail',t),platformCall});}
let stopLive12=()=>{},studioActive=()=>false
function live(){
 if(!allowed('live'))throw Error('Live stream permission required')
 stopLive12()
 const box=host('live'),controls=N('div'),screen=N('div'),settings=N('div')
 box.replaceChildren(controls,screen,settings);status('live','Checking the school broadcast…')
 let timer,closed=false,joining=false,room='',lease='',studio=false,busy=false,policy=''
 const current=()=>!closed&&active==='live'&&allowed('live')&&box.contains(screen)
 studioActive=()=>current()&&(joining||studio)
 const release=()=>{if(lease){const token=lease;lease='';api('institution',{op:'liveClose',lease:token},{silent:true}).catch(()=>{})}}
 stopLive12=()=>{studioActive=()=>false;closed=true;window.removeEventListener("message",message);clearTimeout(timer);release();box.replaceChildren();loaded.delete('live')}
 function frame(url,owner){
  const f=N('iframe')
  f.title=owner?'Gurukul Live studio':'School broadcast'
  f.allow=owner?'camera; microphone; fullscreen; autoplay; clipboard-write; display-capture':'autoplay; fullscreen'
  f.referrerPolicy='no-referrer'
  f.style.cssText='display:block;width:100%;height:76vh;height:76dvh;max-width:100%;border:0;border-radius:18px;background:#0b1323'
  f.src=new URL('live/?v=R24.1'+url,document.baseURI).href
  screen.replaceChildren(f)
  requestAnimationFrame(()=>f.scrollIntoView({block:'center',behavior:'instant'}))
 }
 const message=e=>{
  if(current()&&studio&&e.source===screen.querySelector('iframe')?.contentWindow&&e.origin===new URL(document.baseURI).origin&&e.data?.type==='studio12'&&/^[a-f0-9-]{36}$/.test(e.data.lease))lease=e.data.lease
 }
 window.addEventListener('message',message)
 async function start(public23=false){
  if(!current()||joining)return
  joining=true
  try{
   const data=await call('liveOpen',{embedded:true,public23:public23===true})
   if(!current())return
   studio=true;clearTimeout(timer);status('live',public23===true?'Public broadcast • '+new URL('watch/',document.baseURI).href:'Use Share for guests outside school.')
   frame('#host='+data.room,true)
   controls.replaceChildren(btn('Close live studio',()=>{stopLive12();live()},'ghost'))
  }finally{joining=false}
 }
 async function grants(){
  if(settings.childElementCount){settings.replaceChildren();return}
  const users=await call('liveHosts')
  if(!current())return
  const list=field('Staff member','select','',[['','Choose staff'],...users.map(x=>[x.id,x.name+' · '+x.id])])
  const flag=field('Allow hosting in Live','checkbox',false)
  const save=btn('Save hosting access',async()=>{
   const p=users.find(x=>x.id===list.v());if(!p)return
   const allow=flag.v()
   await call('liveGrant',{id:p.id,allow})
   p.host=allow;status('live','Hosting access saved. Live module access is also required.')
  })
  list.e.onchange=()=>{const p=users.find(x=>x.id===list.v());flag.e.checked=!!p?.host;save.disabled=flag.e.disabled=!p}
  list.e.onchange();fields(settings,[list,flag]);settings.append(save)
 }
 async function sync(){
  if(!current()||busy||studio)return
  clearTimeout(timer);busy=true
  try{
   if(document.hidden)return
   const d=await api('institution',{op:'liveStatus'},{silent:true})
   if(!current()||studio||joining)return
   const key=[d.admin,d.host,d.busy].join()
   if(policy!==key){
    policy=key;controls.replaceChildren()
    if(d.host&&!d.busy)controls.append(btn('Start live studio',()=>start(false)))
    if(d.admin){
     if(d.host&&!d.busy)controls.append(btn('Start public broadcast',()=>start(true)))
     const link=N('a','Public viewer link');link.href=new URL('watch/',document.baseURI).href;link.target='_blank';link.rel='noopener'
     controls.append(link,btn('Manage hosts',grants,'ghost'))
    }
    else settings.replaceChildren()
   }
   if(d.room!==room){
    room=d.room;screen.replaceChildren()
    if(room&&/^[a-f0-9-]{36}$/.test(room)){frame('#watch='+room,false)}
   }
   status('live',room?'Live now':d.busy?'The host is preparing the broadcast.':'Waiting for a broadcast…')
  }catch(e){
   if(current()&&!joining&&!studio){room=policy='';screen.replaceChildren();controls.replaceChildren();settings.replaceChildren();status('live','Live unavailable. Retrying…',true)}
  }finally{busy=false;if(current()&&!studio)timer=setTimeout(sync,room?30000:16000)}
 }
 sync()
}
addEventListener('sectionchange',e=>{if(e.detail!=='live')stopLive12()})
function securityControls(root){
 const v=access.security;if(!v)return;
 const box=section('Security & screen privacy'),screen=field('Block Android screen capture and discourage Print Screen on web','checkbox',v.screen),
 inspect=field('Restrict Android Developer Options and browser inspection shortcuts','checkbox',v.inspect),
 privacy=field('Conceal portal when tab is hidden','checkbox',v.privacy);
 fields(box,[screen,inspect,privacy]);
 box.append(N('p','Browser controls cannot block operating system screenshots or developer tools. Android WebView debugging stays off.'),
 btn('Save protections',async()=>{
  if(!confirm('Apply these protections to all accounts on next sync?'))return;
  access.security=await call('protectionSave',{screen:screen.v(),inspect:inspect.v(),privacy:privacy.v(),confirm:true});
  conceal();status('developer','Protection settings saved');
 }));root.append(box);
}
function conceal(){document.documentElement.classList.toggle('portal-concealed',!!access.security?.privacy&&document.hidden);}
document.addEventListener('visibilitychange',conceal);
document.addEventListener('contextmenu',e=>{if(access.security?.inspect&&!e.target.closest('input,textarea,[contenteditable]'))e.preventDefault();});
document.addEventListener('keydown',e=>{
 if(access.security?.screen&&e.key==='PrintScreen'){
  e.preventDefault();document.documentElement.classList.add('portal-concealed');setTimeout(conceal,900);
 }
 if(access.security?.inspect&&(e.key==='F12'||(e.ctrlKey||e.metaKey)&&((e.shiftKey||e.altKey)&&['i','c','j'].includes(e.key.toLowerCase())||e.key.toLowerCase()==='u')))e.preventDefault();});
let noticeDraft27=null
addEventListener('signedin',()=>noticeDraft27=null)
addEventListener('signedout',()=>noticeDraft27=null)
async function desk(){
 const d=await call('desk'),root=host('desk');root.replaceChildren();
 const titles={admission_call:'Admission call & student admission',public_results:'Published results',notices:'Announcement'};
 if(d.publish.length){
  const c=section('Publish on the school website'),kind=field('Type','select',d.publish[0],d.publish.map(k=>[k,titles[k]])),title=field('Title'),message=field('Message','textarea'),placement=field('Show as','select','banner',[['banner','Banner'],['popup','Popup'],['both','Both']]),from=field('From','date',schoolDate()),until=field('Through','date',schoolDate()),list=N('div');
  fields(c,[kind,title,message,placement,from,until]);let choices=[];
  function change(){
   list.replaceChildren();choices=[];if(kind.v()==='notices')return;
   const results=kind.v()==='public_results';
   if(!results)list.append(N('p','For website applications, enable Admissions and open the same classes in Public Website Manager. Choose a reviewer for each class or leave automatic routing on.'))
   const items=results?d.results.map(o=>[o.key,o.className+' · '+o.label]):d.classes.map(x=>[x,x]);
   if(!items.length){list.append(N('p',results?'Publish completed results under Exam Management first.':'Register a class first.'));return;}
   const all=field('Select all','checkbox');list.append(all.l);
   for(const [id,label] of items){
    const box=field(label,'checkbox'),people=(d.reviewers||[]).find(r=>r[0]===id)?.[1]||[]
    const owner=field('Reviewer · '+label,'select','',[['','Automatic assignment or Admin'],...people])
    choices.push({id,box,owner});list.append(box.l);owner.l.hidden=true
    if(!results)list.append(owner.l)
    box.e.onchange=()=>{owner.l.hidden=!box.v();all.e.checked=choices.every(x=>x.box.v())}
   }
   all.e.onchange=()=>choices.forEach(x=>{x.box.e.checked=all.v();x.owner.l.hidden=!all.v()});
  }
  const edits=[kind,title,message,placement,from,until]
  if(noticeDraft27&&d.publish.includes(noticeDraft27[0]))edits.forEach((field,i)=>field.e.value=noticeDraft27[i])
  c.addEventListener('input',()=>noticeDraft27=edits.map(x=>x.v()))
  kind.e.onchange=change;change();c.append(list,btn('Publish',async()=>{
   if(!title.v().trim()||!from.v()||!until.v()||until.v()<from.v())throw Error('Enter a notice title and valid dates');
   await call('postNotice',{kind:kind.v(),title:title.v(),message:message.v(),start:from.v(),end:until.v(),placement:placement.v(),reviewers:choices.filter(x=>x.box.v()).map(x=>[x.id,x.owner.v()]),choices:choices.filter(x=>x.box.v()).map(x=>x.id)});noticeDraft27=null;title.e.value='';message.e.value='';status('desk','Notice published');try{await desk()}catch{status('desk','Notice saved. Reopen to refresh the list.')} 
  }));root.append(c);
  if(d.notices.length)root.append(table(['Notice','From','Through','Action'],d.notices.map(n=>[n.title,n.start,n.end,btn('Close notice',async()=>{if(confirm('Remove this public notice?')){await call('closeNotice',{id:n.id});await desk();}},'ghost')])));
 }
 if(allowed('admission_call')){
  const c=section('Admission call & student admission');
  const reg=$('admissionTile');if(reg&&!reg.hidden&&allowed('admission'))c.append(btn('Submit admission',()=>reg.click(),'ghost'));
  if(!d.requests.length)c.append(N('p','No applications assigned to you.'));
  const filter=field('Search by application, name or class','search'),choices=[];
  if(d.requests.length)c.append(filter.l);
  filter.e.oninput=()=>{for(const b of choices)b.hidden=!matchesText(filter.v(),b.textContent);};
  for(const r of d.requests){const choice=btn(r.cls+' · '+r.name+' · '+r.number,async()=>{
   const {revision,...detail}=await call('applicationDetail',{id:r.id}),area=N('div'),feedback=N('p');
   area.classList.add('review13');area.append(table(['Application','Details'],Object.entries(detail)),feedback);
   if(detail.physical&&!detail.verified)area.append(btn('Verify original documents',async()=>{
    if(!confirm('Have you checked the original documents in person?'))return;
    try{await call('verifyPhysical',{id:r.id,revision,confirm:true});area.closest('dialog')?.close();await desk();}catch(e){feedback.textContent=e.message;}
   }));
   else area.append(btn('Approve & enroll',async()=>{
    if(!confirm('Enroll this student now and assign roll and enrollment numbers?'))return;
    let result;try{result=await call('approveApplication',{id:r.id,revision,confirm:true});}catch(e){feedback.textContent=e.message;return;}
    if(result.recommended){area.textContent="Recommended · awaiting administrator approval";await desk();return;}
    const {school,...record}=result,rows=Object.entries(record);
    area.replaceChildren(N('h3','Enrolled · Admission card'),table(['Field','Details'],rows),btn('Print admission card',()=>printDoc('Admission card',school,rows)));
    window.dispatchEvent(new CustomEvent('admissionapproved'));await desk();
   }));
   if(can('admission','update')){
    const edit=N('details');edit.append(N('summary','Correct applicant details'));
    const values=Object.entries({name:'Student',father:'Father',mother:'Mother',dob:'Date of birth',phone:'Contact'}).map(([k,label])=>[k,field(label,k==='dob'?'date':'text',detail[k])]);
    fields(edit,values.map(x=>x[1]));
    edit.append(btn('Save corrections',async()=>{
     if(!confirm('Save these details and reopen for verification?'))return;
     try{await call('applicationCorrect',{id:r.id,revision,confirm:true,changes:Object.fromEntries(values.map(([k,f])=>[k,f.v()]))});area.closest('dialog')?.close();await desk();}catch(e){feedback.textContent=e.message;}
    }));area.append(edit);
   }
   if(can('admission','print')&&(admin()||access.sensitiveAdmission))area.append(btn('Preview application',async()=>{
    try{
     const data=await call('applicationPrint',{id:r.id,revision}),form=await import('./admission-form.js?v=2026.12.22'),print=await import('./admission-print.js?v=2026.12.22');
     form.preview(form.sheet('Admission form'),print.admissionHTML({...data.school,logoUrl:data.school.logoUrl||logoFor()},data.meta,data.student,''));
    }catch(e){feedback.textContent=e.message;}
   },'ghost'));
   const reason=field('Reason if returning or closing this application');area.append(reason.l);
   for(const decision of ['INCOMPLETE','REJECTED','WITHDRAWN'])area.append(btn(decision,async()=>{
    if(!confirm('Mark '+r.number+' '+decision+'?'))return;
    try{await call('applicationDecision',{id:r.id,revision,reason:reason.v(),decision,confirm:true});area.closest('dialog')?.close();await desk();}catch(e){feedback.textContent=e.message;}
   },'ghost'));
   modal('Review admission',area);
  },'ghost');choices.push(choice);c.append(choice);}root.append(c);
 }
 badge319();
 for(const item of d.routing||[]){
  const box=section(item.number+' · '+item.cls+' · '+item.status);
  box.append(N('p',item.reason||''));
  if(item.status==='PENDING'){
   const owner=field('Reviewer','select',item.owner,[['','Administrator'],...item.teachers]),end=field('Assignment through','date',schoolDate());
   fields(box,[owner,end]);box.append(btn('Assign reviewer',async()=>{if(confirm('Change reviewer for '+item.number+'?')){await call('routeOwner',{number:item.number,owner:owner.v(),end:end.v(),confirm:true});await desk();}}));
  }else box.append(btn('Reopen for review',async()=>{if(confirm('Reopen '+item.number+'?')){await call('reopenRequest',{number:item.number,confirm:true});await desk();}}));
  root.append(box);
 }
 status('desk','Only active notices appear publicly.');
}
function slipPicker(){
 const box=N('div'),body=N('div');box.append(body);modal('My payslips',box);
 call('mySlips').then(months=>{
  if(!months.length){body.append(N('p','No finalized payslips yet.'));return;}
  const m=field('Salary month','select',months[0],months),result=N('div');body.append(m.l,result);let seq=0;
  async function load(){const ticket=++seq,month=m.v(),endLoad=globalThis.gActivity?.();result.replaceChildren();
   try{const d=await call('mySlip',{month});if(ticket!==seq||!allowed('payslip'))return;
    result.replaceChildren(table(['Salary details','Value'],salaryRows(d)));
    if(can('payslip','print')&&can('wa_docs','create')&&allowed('communication'))for(const email22 of [false,true])result.append(btn(email22?'Email payslip':'Get payslip on WhatsApp',async()=>{
      try{reportFeedback20(await call('communication',{email22,mode:'reports',part:'docs',kind:'PAYSLIP',request:crypto.randomUUID(),text:'Finalized payslip',month,ids:['U.'+uid],direct:true}))}
      catch(e){reportFeedback20(e.message,true)}
    },'ghost'))
    if(can('payslip','print'))result.append(btn('Print payslip',async()=>{try{const slip=await call('mySlip',{month,print:true});await printDoc('Salary slip',slip.school,salaryRows(slip));}catch(e){result.append(N('p',e.message));}}));
   }catch(e){if(seq===ticket)result.textContent=e.message;}finally{endLoad?.()}
  }m.e.onchange=load;load();
 }).catch(e=>body.textContent=e.message);
}

let badgeRequest=0;
async function badge319(evt){
 const b=$('pending319'),seq=++badgeRequest;if(!b)return;b.hidden=true;
 if(!can('admission_call','finalize')||!can('admission','create'))return;
 try{const n=evt?.detail?.pending323??await call('pendingCount');if(seq!==badgeRequest||!n)return;b.hidden=false;b.textContent=n+' admissions awaiting review';b.onclick=()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'desk'}));}catch{}
}
addEventListener('snapshotrefresh',badge319);addEventListener('applicationreceived',()=>{badge319();if(active==='desk')desk().catch(e=>status('desk',e.message,true));});
const routes={studio,desk,live,analytics,developer,permissions,employee,mail,operations};
async function open(tab,force=false){if(tab==='live'&&studioActive())return;if(!routes[tab]||!panel(tab)||panel(tab).hidden||opening.has(tab)||loaded.has(tab)&&!force)return;opening.add(tab);const epoch=accessEpoch;const done=tab==='live'?null:globalThis.gActivity?.();status(tab,'');try{await routes[tab]();if(epoch===accessEpoch)loaded.add(tab);}catch(e){if(epoch===accessEpoch)status(tab,e.message+' — use Refresh to retry.',true);}finally{done?.();opening.delete(tab);if(epoch!==accessEpoch&&!panel(tab).hidden)queueMicrotask(()=>open(tab));}}
addEventListener('institutionaccess',e=>{
 const old=JSON.stringify(access),previousUid=uid,previousMail=JSON.stringify(access.capabilities?.mail||[]);access=e.detail.permissions||{};conceal();role=e.detail.role;uid=e.detail.userId;if(previousUid!==uid||!can('admission_call','finalize')){badgeRequest++;if($('pending319'))$('pending319').hidden=true;}if(old!==JSON.stringify(access)||previousUid!==uid){document.querySelectorAll?.('dialog.ins-dialog').forEach(x=>x.close?.());accessEpoch++;for(const k of Object.keys(routes)){if(k==='mail'&&previousUid===uid&&allowed('mail')&&previousMail===JSON.stringify(access.capabilities?.mail||[]))continue;loaded.delete(k);const content=host(k);if(content.replaceWith)content.replaceWith(N('div','','ins-content'));else content.replaceChildren();}recognitionLoaded=false;recognitionLoader=null;clearTimeout(recognitionTimer);developerHome();queueMicrotask(()=>open(active));}
 if(typeof location!=='undefined'&&document.body.hasAttribute('data-staff321')){
  document.getElementById('websiteManager320')?.remove();
  document.getElementById('waCenter')?.remove()
  if(allowed('communication')){
   const link=btn('Communication Center',()=>import('./communication.js?v=r24').then(m=>m.openCenter(body=>call('communication',body))),'tile action-row')
   link.className='nav-icon';link.id='waCenter';link.title='Communication Center';link.setAttribute('aria-label',link.title)
   link.textContent=''
   const ico=document.createElementNS('http://www.w3.org/2000/svg','svg')
   ico.setAttribute('aria-hidden','true');ico.setAttribute('viewBox','0 0 24 24')
   const path=document.createElementNS(ico.namespaceURI,'path')
   path.setAttribute('d','M6 18 3 21V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5H6ZM7 9h10M7 13h6')
   ico.append(path);link.append(ico);document.querySelector('#portal .home-welcome')?.append(link)
  }
  if(admin()&&allowed('cms')){const link=btn('Public Website Manager (CMS)',()=>import('./manager.js?v=28u7').then(m=>m.openManager()),'tile action-row');link.id='websiteManager320';cmsShortcut(link);document.querySelector('#portal .home-welcome')?.append(link);}
 }
 installReportCSS20();const report=$('insReportLinks');report.replaceChildren();
 if(can('cards','print')&&uid&&uid!=='DEVELOPER'&&typeof location!=='undefined'){
  report.append(btn('My ID card · Print / Save PDF',async()=>{const card=await call('staffCard322');card.schoolInfo.logoUrl||=logoFor();await window.printStudentIDCard(card)},'ghost'))
 }
 if(can('wa_docs','create')&&allowed('communication')&&typeof location!=='undefined'){
  const send322=async(kind,id,caption,email22=false)=>{
   const args={email22,mode:'reports',part:'docs',request:crypto.randomUUID(),ids:['U.'+id],kind,text:caption,month:kind==='ATTENDANCE'?$('report').elements.month.value:monthNow()}
   try{reportFeedback20(await call('communication',{...args,direct:true}))}
   catch(e){reportFeedback20(e.message,true)}
  }
  if(can('reports','print'))report.append(btn('Email monthly report',()=>send322('ATTENDANCE',$('reportUser').value||uid,'Monthly attendance report',true),'ghost'))
  if(can('cards','print')&&uid!=='DEVELOPER')report.append(btn('Email my ID card',()=>send322('ID_CARD',uid,'School ID card',true),'ghost'))
  if(can('reports','print'))report.append(btn('Get on WhatsApp · Monthly report',()=>send322('ATTENDANCE',$('reportUser').value||uid,'Monthly attendance report'),'ghost'))
  if(can('cards','print')&&uid!=='DEVELOPER')report.append(btn('Get my ID on WhatsApp',()=>send322('ID_CARD',uid,'School ID card'),'ghost'))
 }
 if(admin()&&can('wa_docs','create')&&allowed('communication'))report.append(btn('Send to WhatsApp',()=>import('./communication.js?v=r24').then(m=>m.openCenter(body=>call('communication',body),'docs')),'ghost'))
 if(allowed('reports')&&allowed('payslip')&&!admin())report.append(btn('My payslips',slipPicker,'ghost'));
  if(allowed('mail'))report.append(btn('Email delivery reports',()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'mail'})),'ghost'));if(allowed('salary')||allowed('payroll')||allowed('performance'))report.append(btn('Employee reports',()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'employee'})),'ghost'));if(allowed('analytics'))report.append(btn('Analytical reports',()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'analytics'})),'ghost'));
 if(allowed('exam')&&(allowed('exam_reports')||allowed('exam_marksheet')))report.append(btn('Examination documents',()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'exam'})),'ghost'));
 compactReports23(report)
 if(admin()&&allowed('performance')&&!recognitionLoaded){recognitionLoaded=true;const home=$('insHomeRecognition'),epoch=accessEpoch;home.hidden=false;let pending=false,started=false;
 const valid=()=>epoch===accessEpoch&&admin()&&allowed('performance');
 const loadHome=async()=>{if(!valid()||pending)return;pending=true;started=true;recognitionLoader=null;clearTimeout(recognitionTimer);home.replaceChildren(N('h3','Best Employees of the Month'),N('p','Calculating verified performance…'));try{const d=await api('institution',{op:'performance',month:monthNow()},{fresh:true,silent:true});if(!valid())return;home.replaceChildren(N('h3','Best Employees of the Month'),staffComparison(d,true),btn('Refresh leaderboard',loadHome,'ghost'));}catch(e){if(valid())home.replaceChildren(N('h3','Best Employees of the Month'),N('p',e.message),btn('Retry leaderboard',loadHome,'ghost'));}finally{pending=false;}};
 recognitionLoader=()=>{if(!started&&valid()&&active==='home'&&!document.hidden)loadHome();};home.replaceChildren(N('h3','Best Employees of the Month'),btn('Load leaderboard',loadHome,'ghost'));scheduleRecognition();
 }else if(!admin()||!allowed('performance')){recognitionLoader=null;clearTimeout(recognitionTimer);$('insHomeRecognition').hidden=true;}
});
function scheduleRecognition(){clearTimeout(recognitionTimer);if(syncReady&&recognitionLoader&&active==='home'&&!document.hidden)recognitionTimer=setTimeout(()=>{if(syncReady&&active==='home')recognitionLoader?.();},2500);}
addEventListener('syncstate',e=>{syncReady=e.detail.state==='ready';scheduleRecognition();});
addEventListener('sectionchange',e=>{const changed=active!==e.detail;active=e.detail;scheduleRecognition();open(active,changed&&['studio','desk'].includes(active));});
document.querySelectorAll('[data-ins-refresh]').forEach(b=>b.onclick=()=>open(b.dataset.insRefresh,true));

function compactReports23(report){
 const commands=Array.from(report.children).filter(x=>x.tagName==='BUTTON'&&!x.hidden)
 if(!commands.length)return
 const select=N('select'),run=N('button','Open'),group=N('div')
 select.setAttribute('aria-label','Choose a report or delivery action')
 select.append(new Option('Choose a report or action…',''))
 commands.forEach((b,i)=>select.append(new Option(b.textContent.trim(),String(i))))
 select.append(new Option('Class & school attendance','attendance'))
 run.type='button';run.disabled=true;group.className='reportPicker23'
 group.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px;width:100%;min-width:0'
 select.style.cssText='min-width:0;width:100%;max-width:100%;font-size:16px;height:48px;text-overflow:ellipsis'
 select.onchange=()=>{run.disabled=!select.value}
 run.onclick=()=>{
  if(select.value==='attendance'){
   const el=document.getElementById('report')?.previousElementSibling
   if(el?.tagName==='DETAILS'){el.open=true;el.scrollIntoView({block:'start'})}
   return
  }
  const target=commands[Number(select.value)]
  if(target&&!target.disabled)target.click()
 }
 group.append(select,run)
 const hidden=N('div');hidden.hidden=true;hidden.style.setProperty('display','none','important')
 hidden.append(...commands);report.prepend(group);report.append(hidden)
}
async function templates23(){
 const rows=await call('formats23')
 const d=N('dialog'),section=N('section'),title=N('h2','Email and WhatsApp templates'),pick=N('select'),body=N('textarea'),hint=N('p'),preview=N('p')
 d.className='access22 ins-dialog';pick.setAttribute('aria-label','Notification event')
 body.setAttribute('aria-label','Shared message');body.rows=6;body.maxLength=600
 rows.forEach((r,i)=>pick.append(new Option(r.event.replaceAll('_',' '),i)))
 const choose=()=>{body.value=rows[pick.value].body;body.oninput();hint.textContent=''}
 body.oninput=()=>preview.textContent=body.value.replace('{{message}}','[Current message, code or PDF caption]')
 pick.onchange=choose;choose()
 const save=btn('Save for both channels',async()=>{
  const r=rows[pick.value]
  try{
   const data=await call('formats23',{event:r.event,body:body.value,version:r.version})
   Object.assign(r,data.find(x=>x.event===r.event))
   hint.textContent='Saved for future messages.'
  }catch(e){hint.textContent=e.message}
 })
 section.append(pick,N('p','Use {{message}} once to keep the original text. For ID card, group, exam admit, marksheet, payslip and attendance PDF captions you can also replace the entire text. It contains the existing alert, code or document caption. Edit automatic message details in Communication Center → Message templates.'),body,preview,btn('Use standard wording',()=>{body.value='{{message}}';body.oninput()}),save,hint)
 const h=N('header');h.append(title,btn('Close',()=>d.close()))
 d.append(h,section);d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}

// Staff notifications. Mounted after the existing access listener creates waCenter.
let inbox23
function mountInbox23(e){
 const {userId,permissions}=e.detail,home=document.getElementById('appHeader')||document.querySelector('#portal .home-welcome')
 const signature=JSON.stringify([userId,permissions])
 if(inbox23?.signature===signature&&inbox23.group.isConnected){
  const wa=document.getElementById('waCenter')
  if(wa)inbox23.group.append(wa)
  return
 }
 inbox23?.destroy()
 if(!home||!userId||permissions?.displayOnly||document.documentElement.hasAttribute('data-registered-pc'))return
 try{if(sessionStorage.getItem('supportView323'))return}catch{}
 const node=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el}
 const button=(text,fn)=>{const b=node('button',text);b.type='button';b.addEventListener('click',fn);return b}
 const group=node('div'),dot=node('span'),dialog=node('dialog'),list=node('section'),message=node('p')
 group.id='inboxTools23';dialog.id='inbox23';dialog.setAttribute('aria-labelledby','inboxTitle23')
 const bell=button('',()=>{dialog.showModal();render();sync()})
 bell.id='bell23';bell.setAttribute('aria-haspopup','dialog');bell.title='Notifications'
 bell.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 10a6 6 0 0 1 12 0c0 5 2.4 5 2.4 7H3.6C3.6 15 6 15 6 10ZM10 20a2.5 2.5 0 0 0 4 0M12 2v2"/></svg>'
 dot.hidden=true;dot.setAttribute('aria-hidden','true');bell.append(dot)
 const wa=document.getElementById('waCenter')
 if(wa)group.append(wa)
 group.prepend(bell);bell.classList.add('nav-icon');home.append(group);home.classList.add('withInbox23')
 const style=node('style',`
 #inboxTools23{display:flex!important;flex:0 0 auto!important;align-items:center;order:100!important;gap:10px;margin-inline-start:auto}
 html body #portal #inboxTools23 #bell23{width:48px!important;height:48px!important;min-width:48px!important;flex:none!important;order:98;position:relative!important;display:grid!important;place-items:center!important;border-radius:50%!important;padding:0!important;overflow:visible!important;color:inherit!important;background:var(--card,transparent)!important}
 html body #inboxTools23 #bell23::before,html body #inboxTools23 #bell23::after{content:none!important}
 html body #inboxTools23 #bell23 svg{margin:0!important;stroke:currentColor!important;fill:none!important;position:static!important}
 html body #inboxTools23 #bell23 span:not([hidden]){position:absolute!important;top:-4px;right:-5px;min-width:21px;height:21px;display:grid!important;place-items:center;font:bold 12px/1 system-ui!important;background:#b81c42!important;color:#fff!important;padding:0 4px;border-radius:20px;box-sizing:border-box}
 html body #appHeader #inboxTools23{display:flex!important;align-items:center;flex:0 0 auto;gap:6px;margin:0}
 html body #appHeader #inboxTools23 :is(#waCenter,#bell23){width:44px!important;min-width:44px!important;height:44px!important;min-height:44px!important;display:grid!important;place-items:center!important;padding:0!important;margin:0!important;position:relative!important;inset:auto!important;border-radius:50%!important;color:inherit!important;flex:none!important}
 html body #appHeader #inboxTools23 #waCenter{order:99!important;display:flex!important;align-items:center!important;justify-content:center!important;line-height:0!important;text-indent:0!important;gap:0!important}
 html body #appHeader #inboxTools23 #waCenter>svg{position:absolute!important;inset:0!important;margin:auto!important;transform:none!important;max-width:none!important;flex-shrink:0!important;display:block!important;pointer-events:none}
 html body #appHeader #inboxTools23 svg{width:23px!important;height:23px!important;stroke:currentColor!important;fill:none!important;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
 #appHeader #inboxTools23 #waCenter::before,#appHeader #inboxTools23 #waCenter::after{content:none!important}
 #appHeader.withInbox23{display:flex;align-items:center;max-width:100vw;box-sizing:border-box}
 #appHeader.withInbox23 .app-heading{min-width:0!important;flex:1 1 0%!important;overflow:hidden}
 #appHeader.withInbox23 .app-heading>*{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 @media(max-width:600px){
 html body #appHeader.withInbox23{width:100%!important;max-width:100vw!important;min-width:0!important;left:0!important;right:0!important;display:flex!important;flex-flow:row nowrap!important;align-items:center!important;gap:4px!important;padding-inline:6px!important;box-sizing:border-box!important}
 html body #appHeader.withInbox23 #inboxTools23{gap:4px}
 html body #appHeader.withInbox23 :is(#menu,#backPage,#syncButton):not([hidden]),html body #appHeader.withInbox23 #inboxTools23 :is(#waCenter,#bell23){flex:none!important;min-width:38px!important;width:38px!important;padding:0!important;margin:0!important}
 html body #appHeader.withInbox23 .app-logo{width:28px!important;height:28px!important}
 }
 @media(max-width:360px){html body #appHeader.withInbox23 .app-logo{display:none!important}}
 #inbox23{--paper:#fff;--ink:#16243b;--tint:#eaf2ff;--accent:#164eac}
 html[data-appearance=dark] html body #appHeader #inboxTools23{display:flex!important;align-items:center;flex:0 0 auto;gap:6px;margin:0}
 html body #appHeader #inboxTools23 :is(#waCenter,#bell23){width:44px!important;min-width:44px!important;height:44px!important;min-height:44px!important;display:grid!important;place-items:center!important;padding:0!important;margin:0!important;position:relative!important;inset:auto!important;border-radius:50%!important;color:inherit!important;flex:none!important}
 html body #appHeader #inboxTools23 #waCenter{order:99!important}
 html body #appHeader #inboxTools23 svg{width:23px!important;height:23px!important;stroke:currentColor!important;fill:none!important;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
 #appHeader #inboxTools23 #waCenter::before,#appHeader #inboxTools23 #waCenter::after{content:none!important}
 #appHeader.withInbox23{display:flex;align-items:center;max-width:100vw;box-sizing:border-box}
 #appHeader.withInbox23 .app-heading{min-width:0!important;flex:1 1 0%!important;overflow:hidden}
 #appHeader.withInbox23 .app-heading>*{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 @media(max-width:600px){
 html body #appHeader.withInbox23{width:100%!important;max-width:100vw!important;min-width:0!important;left:0!important;right:0!important;display:flex!important;flex-flow:row nowrap!important;align-items:center!important;gap:4px!important;padding-inline:6px!important;box-sizing:border-box!important}
 html body #appHeader.withInbox23 #inboxTools23{gap:4px}
 html body #appHeader.withInbox23 :is(#menu,#backPage,#syncButton):not([hidden]),html body #appHeader.withInbox23 #inboxTools23 :is(#waCenter,#bell23){flex:none!important;min-width:38px!important;width:38px!important;padding:0!important;margin:0!important}
 html body #appHeader.withInbox23 .app-logo{width:28px!important;height:28px!important}
 }
 @media(max-width:360px){html body #appHeader.withInbox23 .app-logo{display:none!important}}
 #inbox23{--paper:#212936;--ink:#f3f6ff;--tint:#293c55;--accent:#a7caff}
 html body #inbox23[open]{display:flex!important;flex-direction:column;gap:10px;background:var(--paper)!important;color:var(--ink)!important;width:min(94vw,480px)!important;max-height:85vh;max-height:85dvh;overflow:hidden!important;padding:16px!important;box-sizing:border-box;border:none;border-radius:22px;margin:auto}
 #inbox23::backdrop{background:#06162c66}
 #inbox23 :is(header,nav){display:flex;gap:8px;align-items:center;flex-wrap:wrap}
 #inbox23 h2{font-size:21px;margin:0 auto 0 0}
 #inbox23 section{overflow-y:auto;overscroll-behavior:contain;min-height:0}
 html body #inbox23 button{font-size:14px!important;min-height:42px;padding:8px 12px!important;color:var(--accent)!important;background:var(--tint)!important;border-radius:14px!important}
 #inbox23 button:focus-visible{outline:3px solid var(--accent)}
 #inbox23 article{padding:14px;margin:0 0 10px;overflow-wrap:anywhere;border:1px solid #8999ac66;border-radius:16px}
 #inbox23 article.new{background:var(--tint)!important;border-inline-start:4px solid var(--accent)}
 html body #inbox23 :is(h2,p,strong,small){color:var(--ink)!important;margin-block:4px;display:block;line-height:1.45}
 #inbox23 article button{margin:5px 6px 0 0}
 @media(prefers-reduced-motion:no-preference){#inbox23[open],#bell23 span:not([hidden]){animation:inboxRise23 .18s ease-out}@keyframes inboxRise23{from{opacity:.4;transform:translateY(5px)}}}
 `)
 const title=node('h2','Notifications'),head=node('header'),actions=node('nav')
 title.id='inboxTitle23';head.append(title,button('Close',()=>dialog.close()))
 const refresh=button('Refresh',()=>sync()),all=button('Mark all read',()=>sync(items.filter(x=>!x.read).map(x=>x.id)))
 message.setAttribute('role','status')
 actions.append(refresh,all)
 if(admin()&&can('wa_templates','update')&&can('wa_templates','finalize'))actions.append(button('Shared templates',async()=>{try{await templates23()}catch(e){message.textContent=e.message}}))
 if(window.GurukulNative?.enableInboxBadge)actions.append(button('Enable app badge',()=>window.GurukulNative.enableInboxBadge()))
 dialog.append(head,actions,message,list);document.body.append(style,dialog)
 let timer,busy=false,dead=false,items=[],error='',last=0,limit=30,queued=new Set()
 const badge=n=>{
  dot.hidden=!n;dot.textContent=n>99?'99+':String(n)
  bell.setAttribute('aria-label','Notifications, '+n+' unread')
  try{window.GurukulNative?.inboxBadge?.(n)}catch{}
  try{Promise.resolve(n?navigator.setAppBadge?.(n):navigator.clearAppBadge?.()).catch(()=>{})}catch{}
 }
 function render(){
  if(!dialog.open)return
  const count=items.filter(x=>!x.read).length
  refresh.disabled=busy;all.disabled=!count||busy
  message.textContent=error||(busy?'Updating…':items.length?count+' unread · '+items.length+' total':'No notifications right now.')
  const pos=list.scrollTop,frag=document.createDocumentFragment()
  for(const x of items.slice(0,limit)){
   const row=node('article');if(!x.read)row.className='new'
   const date=new Date(x.when)
   const when=Number.isNaN(+date)?'':date.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})
   row.append(node('small',[x.read?'Read':'Unread',x.kind,when].filter(Boolean).join(' · ')),node('strong',x.title),node('p',x.body))
   const target=['review22','waCenter'].includes(x.target)?document.getElementById(x.target):null
   const tab=['mine','desk','employee'].includes(x.target)&&document.querySelector('[data-tab="'+x.target+'"]:not([hidden])')
   if(target||tab)row.append(button(x.target==='review22'?'Review registrations':'Open',()=>{
    dialog.close()
    if(!x.read)sync([x.id])
    if(target)target.click()
    else dispatchEvent(new CustomEvent('portalnavigate',{detail:x.target}))
   }))
   if(!x.read)row.append(button('Mark read',()=>sync([x.id])))
   frag.append(row)
  }
  if(items.length>limit)frag.append(button('Show more',()=>{limit+=30;render()}))
  list.replaceChildren(frag);list.scrollTop=pos
 }
 function schedule(delay=120000){clearTimeout(timer);if(!dead&&!document.hidden)timer=setTimeout(()=>sync(),delay)}
 async function sync(ids=[]){
  if(dead)return
  ids.forEach(id=>queued.add(id))
  if(busy||document.hidden)return
  busy=true;error='';clearTimeout(timer)
  const read=[...queued].slice(0,800);read.forEach(id=>queued.delete(id))
  message.textContent='Updating…';refresh.disabled=all.disabled=true
  try{
   const body={op:'bell23',account:userId,...(read.length?{read}:{})}
   const data=await platformCall('request',['institution',JSON.stringify(body)],45000)
   if(dead)return
   if(!Array.isArray(data?.items))throw Error()
   items=data.items;last=Date.now();badge(data.unread)
  }catch{
   if(dead)return
   queued.clear();items=[];badge(0);error='Could not update notifications. Tap Refresh to retry.'
  }finally{
   busy=false
   if(!dead){render();schedule(queued.size?50:120000)}
  }
 }
 const changed=()=>schedule(650)
 const visible=()=>{if(document.hidden)clearTimeout(timer);else schedule(Date.now()-last>30000?200:30000)}
 const listeners={signedout:destroy,applicationreceived:changed,reviewchanged23:changed,online:changed,pageshow:visible,focus:visible}
 function destroy(){
  if(dead)return
  dead=true;clearTimeout(timer);badge(0);dialog.close();dialog.remove();style.remove()
  const wa=group.querySelector('#waCenter');if(wa&&wa.isConnected)home.append(wa)
  home.classList.remove("withInbox23");group.remove();items=[];inbox23=null
  document.removeEventListener('visibilitychange',visible)
  for(const [k,v] of Object.entries(listeners))window.removeEventListener(k,v)
 }
 inbox23={signature,group,destroy}
 for(const [k,v] of Object.entries(listeners))window.addEventListener(k,v)
 document.addEventListener('visibilitychange',visible)
 dialog.addEventListener('close',()=>{list.replaceChildren();limit=30})
 bell.setAttribute('aria-label','Notifications');schedule(900)
}
addEventListener('institutionaccess',mountInbox23)
