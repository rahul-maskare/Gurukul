import {getBrand,applyBrand,logoFor,logoFromFile,safeLogo} from './branding.js?v=3.13.0';
import {api} from './api.js?v=3.13.0';
import {platformCall} from './web.js?v=3.13.0';
import {schoolDate} from './intelligence.js?v=3.10';
import {matchesText} from './organization.js?v=3.10';
const tr=globalThis.GurukulI18n;const uiOption=(t,v)=>tr?tr.option(t,v):new Option(t,v);
const $=id=>document.getElementById(id),N=(tag,text='',cls='')=>{const e=document.createElement(tag);if(text!==''&&text!=null){if(tr&&['h1','h2','h3','h4','button','label','th','small'].includes(tag))tr.text(e,text);else e.textContent=String(text);}if(cls)e.className=cls;return e;};
const monthNow=()=>schoolDate().slice(0,7),money=x=>x==null?'Not available':new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(x),val=x=>x==null?'Not available':String(x);
let access={},role='',uid='',active='home',loaded=new Set(),opening=new Set(),recognitionLoaded=false;
const allowed=k=>access.modules?.[k]===true,can=(k,a)=>allowed(k)&&(access.capabilities?.[k]||[]).includes(a),admin=()=>role==='ADMIN',call=(op,body={})=>api('institution',{op,...body},{fresh:true});
const panel=k=>$('ins-'+k),host=k=>panel(k).querySelector('.ins-content'),status=(k,t,error=false)=>{const e=panel(k).querySelector('.ins-status');e.textContent=t;e.classList.toggle('error',error);};
const btn=(text,fn,cls='')=>{const b=N('button',text,cls);b.type='button';b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await fn();}catch(e){if(panel(active))status(active,e.message,true);else $('msg').textContent=e.message;}finally{b.disabled=false;}};return b;};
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
function selectedUserChoices(list){
 const all=sortedPeople(list),known=new Set(all.map(p=>p.id)),chosen=new Set(),wrap=N('div','','ins-scope-picker'),details=N('details','','ins-choice-dropdown'),summary=N('summary','Choose selected users'),search=field('Find selected users','search'),roleFilter=field('Role','select','',[['','All roles'],...new Set(all.map(p=>p.role).filter(Boolean))]),rows=N('div','','ins-choice-rows'),note=N('small'),clear=btn('Clear selection',()=>{chosen.clear();render();},'ghost');
 let locked=false,timer;function render(){summary.textContent='Choose selected users · '+chosen.size;const items=all.filter(p=>(!roleFilter.v()||p.role===roleFilter.v())&&matchesText(search.v(),p.name,p.id,p.role,p.department));const visible=items.slice(0,80);rows.replaceChildren();
 for(const p of visible){const l=N('label','','ins-choice-row'),box=N('input');box.type='checkbox';box.checked=chosen.has(p.id);box.disabled=locked;box.onchange=()=>{if(box.checked&&chosen.size>=100){box.checked=false;note.textContent='Maximum 100 selected users';return;}if(box.checked)chosen.add(p.id);else chosen.delete(p.id);summary.textContent='Choose selected users · '+chosen.size;};l.append(box,N('span',personLabel(p)));rows.append(l);}
 note.textContent=!items.length?'No matching users':items.length>80?'Showing 80 of '+items.length+' · narrow your search':items.length+' available';clear.disabled=locked;search.e.disabled=locked;roleFilter.e.disabled=locked;}
 search.e.oninput=()=>{clearTimeout(timer);timer=setTimeout(render,120);};roleFilter.e.onchange=render;details.append(summary,search.l,roleFilter.l,rows,note,clear);wrap.append(details);render();
 return {l:wrap,v:()=>[...chosen],set(values){chosen.clear();for(const id of values||[])if(known.has(id)&&chosen.size<100)chosen.add(id);render();},disable(value){locked=value;render();}};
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
 const root=host('analytics');root.replaceChildren();const options=await call('analyticsOptions');
 const clock=N('div','','ins-live-clock'),filters=section('Attendance overview'),period=field('Reporting period','select','Today',['Today','Yesterday','This Week','This Month','Previous Month','This Quarter','This Year','Academic Year','Custom Date Range']),start=field('From','date',schoolDate()),end=field('To','date',schoolDate()),kind=field('Role','select','',[['','All roles'],['STUDENT','Students'],['TEACHER','Teachers'],['EMPLOYEE','Employees'],...[...new Set(options.people.map(p=>p.role))].filter(r=>!['STUDENT','TEACHER','EMPLOYEE'].includes(r)).map(r=>[r,r])]),department=field('Class / department','select','',[['','All classes / departments']]),who=chooser('Person (optional)',options.people);
 fields(filters,[period,start,end,kind,department,who]);period.e.onchange=()=>choosePeriod(period.v(),start,end);
 const result=N('div','','ins-results'),academicResult=N('div'),alertResult=N('div');
 const params=()=>({start:start.v(),end:end.v(),role:kind.v(),department:department.v(),userId:who.v()});
 async function load(){
  status('analytics','Loading authorized attendance…');const d=await call('attendanceAnalytics',params());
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
async function developer(){
 const root=host('developer');root.replaceChildren(N('p','Developer has full administrative powers. Only published modules are visible to ordinary users; the Developer can configure and preview unpublished modules.'));
 const setup=N('details','','ins-card'),summaryBrand=N('summary','Institution branding & delivery'),identityHost=N('div');setup.append(summaryBrand,identityHost);root.append(setup);
 let identityLoaded=false,identityLoading=false;
 setup.addEventListener('toggle',async()=>{if(!setup.open||identityLoaded||identityLoading)return;identityLoading=true;identityHost.replaceChildren(N('p','Loading institution settings…'));try{identityHost.replaceChildren(...await brandingPanel());identityLoaded=true;}catch(e){identityHost.replaceChildren(N('p',e.message),btn('Retry loading branding',()=>{setup.open=false;setTimeout(()=>{setup.open=true;},0);},'ghost'));}finally{identityLoading=false;}});
 
 const list=await call('releaseList'),card=section('Module publication');
 const summary=N('p',list.filter(r=>r.enabled).length+' of '+list.length+' modules published');
 const controls=N('div','','ins-actions');
 for(const [label,enabled] of [['Publish all modules',true],['Unpublish all modules',false]]){
  controls.append(btn(label,async()=>{
   if(!confirm(enabled?'Publish every listed module for administrators? Staff still need individual grants.':'Unpublish every module? Administrators and staff will lose module access, but existing records and grants remain saved.'))return;
   await call('releaseBulk',{enabled,confirm:true});await developer();
  },enabled?'':'danger'));
 }
 controls.append(btn('Manage administrator & staff permissions',()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'permissions'})),'ghost'),btn('Manage school administration',()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'office'})),'ghost'));
 card.append(summary,controls);
 for(const r of list){const row=N('div','','ins-release-row'),label=N('div');label.append(N('b',r.name),N('small',r.enabled?'Published':r.stored?'Waiting for parent publication':'Unpublished'));const f=field(r.stored?'Published':'Unpublished','checkbox',r.stored);f.e.onchange=async()=>{const next=f.e.checked;if(!confirm((next?'Publish ':'Unpublish ')+r.name+' for the institution?')){f.e.checked=!next;return;}f.e.disabled=true;try{await call('releaseSave',{module:r.id,enabled:next,confirm:true});status('developer','Publication updated; protected requests enforce it immediately');await developer();}catch(e){f.e.checked=!next;status('developer',e.message,true);}finally{f.e.disabled=false;}};row.append(label,f.l);card.append(row);}
 root.append(card);status('developer','Publication registry loaded');
}
async function permissions(){
 const root=host('permissions');root.replaceChildren();const data=await call('grantUsers'),c=section('Individual User ID permissions');
 const search=field('Find user','search'),roles=field('Role','select','',[['','All roles'],...new Set(data.users.map(p=>p.role))]),accountStatus=field('Status','select','',[['','All statuses'],['active','Active'],['inactive','Inactive']]),person=field('Selected user','select','',[['','Choose registered account']]),target=selectedUserChoices(data.targets),module=field('Module','select','',[['','Choose module'],...data.modules.map(x=>[x.id,x.name+(access.developer&&!x.released?' · Unpublished':'')])]),enabled=field('Enable module','checkbox',false),scope=field('Data scope','select','own',[['own','Own data'],['assigned','Assigned classes / existing scope'],['department','Assigned department'],['selected','Selected users'],['institution','Institution-wide']]),dedicated=field('Display-only account','checkbox',true),advice=N('p','','ins-note');
 fields(c,[search,roles,accountStatus,person,module,enabled,scope,dedicated]);c.append(advice,target.l);const actions=['view','create','update','delete','print','export','finalize','settings'].map(x=>[x,field(x[0].toUpperCase()+x.slice(1),'checkbox',x==='view')]);fields(c,actions.map(x=>x[1]));
 let grants={},loadedUser='',request=0,saving=false;
 const ready=()=>!!person.v()&&loadedUser===person.v()&&!!module.v()&&!saving;
 const readOnly=['payroll','salary','resignation','performance','analytics'];
 const targetAdmin=()=>data.users.find(p=>p.id===person.v())?.role==='ADMIN';
 function syncControls(){
   const m=data.modules.find(x=>x.id===module.v()),r=ready(),tv=m?.id==='tv_display';
   module.e.disabled=!person.v()||loadedUser!==person.v()||saving;enabled.e.disabled=!r;scope.e.disabled=!r||targetAdmin()||!m?.isNew;dedicated.l.hidden=!tv||targetAdmin();dedicated.e.disabled=!r||targetAdmin();target.l.hidden=targetAdmin()||scope.v()!=='selected'||!m?.isNew;target.disable(!r);
   for(const [a,f] of actions)f.e.disabled=!r||!m?.actions?.includes(a)||tv&&a!=='view'||!targetAdmin()&&m?.isNew&&readOnly.includes(m.id)&&!['view','print','export'].includes(a);
   save.disabled=!can('permissions','settings')||!r||!access.developer&&!m?.released&&enabled.v();advice.textContent=tv?'Display-only accounts open the TV dashboard automatically. Other school modules remain blocked, even if TV access is disabled. Clear Display-only account deliberately to restore ordinary permissions. New TV grants default to Institution-wide for all classes and attendance totals. Existing restricted scopes are preserved; choose Institution-wide for the full school.':m&&!m.released?'Unpublished. Grants are saved but users cannot use it until publication.':!r?'Choose a registered user and module.':'Checked actions are granted only within the chosen scope.';
 }
 function update(){
   const g=grants[module.v()],m=data.modules.find(x=>x.id===module.v()),tv=m?.id==='tv_display';enabled.e.checked=g?g.enabled:!!m&&targetAdmin();scope.e.value=targetAdmin()?'institution':g?.scope||(tv?'institution':m?.isNew?'own':'assigned');dedicated.e.checked=tv&&!targetAdmin()&&(g?.displayOnly??true);target.set(g?.selected||[]);
   for(const [a,f] of actions)f.e.checked=tv?a==='view':g?g.actions.includes(a):!!m&&(targetAdmin()?m.actions?.includes(a):a==='view');
   syncControls();
 }
 function refreshPeople(){
   if(saving)return;const keep=person.v(),list=sortedPeople(data.users).filter(p=>(!roles.v()||p.role===roles.v())&&(!accountStatus.v()||(accountStatus.v()==='active')===p.active)&&matchesText(search.v(),p.id,p.name,p.role,p.department));
   person.e.replaceChildren(uiOption('Choose registered account',''),...list.map(p=>new Option(personLabel(p),p.id)));person.e.value=list.some(p=>p.id===keep)?keep:'';
   if(person.v()!==keep)loadUser();
 }
 async function loadUser(){
   const id=person.v(),version=++request;grants={};loadedUser='';module.e.value='';update();if(!id)return;
   status('permissions','Loading permissions…');
   try{const result=await call('grantGet',{userId:id});if(version!==request||person.v()!==id)return;grants=result;loadedUser=id;update();status('permissions','Choose a user and module');}
   catch(e){if(version===request){loadedUser='';update();status('permissions',e.message,true);}}
 }
 const save=btn('Save individual module permission',async()=>{
   if(!ready())throw Error('Choose a registered user and module');
   if(scope.v()==='selected'&&!target.v().length)throw Error('Choose at least one selected user');
   const tv=module.v()==='tv_display',body={userId:person.v(),module:module.v(),enabled:enabled.v(),scope:scope.v(),selected:scope.v()==='selected'?target.v():[],actions:actions.filter(([,f])=>f.v()&&!f.e.disabled).map(([k])=>k),...(tv?{displayOnly:dedicated.v()}:{})};
   if(tv&&body.displayOnly&&!confirm('Set this account to dedicated display-only access? All other module operations will be blocked.'))return;
   if(tv&&!body.displayOnly&&grants.tv_display?.displayOnly&&!confirm('Remove the dedicated display restriction? The account may regain its existing ordinary permissions.'))return;
   clearTimeout(timer);saving=true;person.e.disabled=roles.e.disabled=accountStatus.e.disabled=search.e.disabled=true;syncControls();
   try{await call('grantSave',body);grants=await call('grantGet',{userId:body.userId});status('permissions','Permission saved. Backend access applies immediately.');}
   finally{saving=false;person.e.disabled=roles.e.disabled=accountStatus.e.disabled=search.e.disabled=false;update();setTimeout(syncControls,0);}
 });
 let timer;search.e.oninput=()=>{clearTimeout(timer);timer=setTimeout(refreshPeople,120);};roles.e.onchange=accountStatus.e.onchange=refreshPeople;person.e.onchange=loadUser;module.e.onchange=update;scope.e.onchange=syncControls;enabled.e.onchange=syncControls;refreshPeople();update();if(can('permissions','settings'))c.append(save);
 const original=section('Existing action permissions');if(can('permissions','settings')&&['attendance','admission','students','cards','reports','classes'].some(allowed))original.append(btn('Configure available action permissions',()=>{$('m-perms').showModal();},'ghost'));if(allowed('exam')&&allowed('exam_permissions'))original.append(btn('Exam permission settings',()=>{dispatchEvent(new CustomEvent('portalnavigate',{detail:'exam'}));},'ghost'));root.append(c);if(original.querySelector('button'))root.append(original);status('permissions','Choose a user and module');
}
function salaryRows(d){const f=d.final,c=d.calculation;return [['Employee',d.person.name+' · '+d.person.id],['Salary month',d.month],['Status',f?'Finalized':'Provisional'],['Assigned monthly salary',money(c?.monthlySalary??f?.summary?.monthlySalary)],['Verified earnings',money(f?.summary?.earned??c?.earned)],['Estimated month-end salary',f?'Finalized':money(c?.estimated)],['Payable days',f?.summary?.payableDays??c?.payableDays],['Attendance deductions',money(f?.summary?.attendanceDeductions??c?.attendanceDeductions)],['Fixed deductions',money(f?.summary?.fixedDeductions??c?.fixedDeductions)],['Overtime',money(f?.summary?.overtime??c?.overtime)],['Net finalized',money(f?.net)],['Paid',money(f?.paid)],['Payment date',f?.paymentDate||'Not recorded'],['Payment status',f?(f.paid>=f.net?'Paid':f.paid>0?'Partially paid':'Unpaid'):'Not finalized'],['Balance',f?money(f.net-f.paid):'Not finalized'],['Previous month finalized',money(d.previous?.net)],['Previous payment',money(d.previous?.paid)],['Pending attendance / verification',c?.pending??0]];}
async function salaryView(root,mode,personList=[]){
 const c=section(mode==='payroll'?'Payroll overview & finalization':'My Salary & Salary History'),month=field('Salary month','month',monthNow()),date=field('Earned up to (optional)','date'),person=personList.length?chooser('Employee',personList):null,detail=N('div'),version=field('Finalized version (optional)','select','',[['','Latest version']]);if(person)person.e.value=personList.some(x=>x.id===uid)?uid:personList.length===1?personList[0].id:'';
 fields(c,person?[person,month,date,version]:[month,date,version]);month.e.onchange=()=>version.e.replaceChildren(uiOption('Latest version',''));if(person)person.e.onchange=()=>version.e.replaceChildren(uiOption('Latest version',''));
 let current=null;
 const load=async()=>{if(person&&!person.v())throw Error('Choose an authorized employee');const body={month:month.v(),asOf:date.v()||undefined,version:version.v()||undefined,...person?{userId:person.v()}:{}};current=await call(mode==='payroll'?'payrollDetail':'salary',body);const vkeep=version.v();version.e.replaceChildren(uiOption('Latest version',''),...current.history.filter(x=>x.month===month.v()).map(x=>new Option('Version '+x.version,String(x.version))));version.e.value=vkeep;detail.replaceChildren(table(['Salary details','Value'],salaryRows(current)));if(current.calculation?.missing.length)detail.append(table(['Date','Pending verification'],current.calculation.missing.map(x=>[x.date,x.reason])));if(current.history.length)detail.append(table(['Month','Net','Paid','Version'],current.history.map(x=>[x.month,money(x.net),money(x.paid),x.version])));if(current.final&&can(mode==='payroll'?'payroll':'salary','print'))detail.append(btn('Print finalized salary slip',async()=>{const data=await call(mode==='payroll'?'payrollPrint':'salaryPrint',body);await printDoc('Salary slip',data.school,salaryRows(data));}));if(mode==='payroll'&&admin()&&can('payroll','finalize')&&!version.v())adminPayActions(detail,current,load);};
 c.append(btn('Load salary',load),detail);
 if(mode==='payroll'&&admin()){const list=N('div');c.append(btn('View monthly payroll list',async()=>{const d=await call('payrollOverview',{month:month.v()});list.replaceChildren(table(['Employee','Status','Net / estimate','Paid','Pending','Open'],d.data.map(x=>[x.person.name,x.status,money(x.net),money(x.paid),x.pending,btn('Open',async()=>{person.e.value=x.person.id;await load();},'ghost')])),N('p',d.data.length+' of '+d.total+' employees shown.'));}),list);}
 root.append(c);
}
function adminPayActions(root,d,reload){
 const f=d.final,c=section(f?'Finalized payroll · authorized revision / payment':'Finalize payroll'),reason=field('Reason','text'),bonus=field('Bonus','number',0),arrears=field('Arrears','number',0),advance=field('Advance adjustment','number',0),extra=field('Authorized extra deduction','number',0);fields(c,[reason,bonus,arrears,advance,extra]);
 c.append(btn(f?'Create new payroll revision':'Finalize closed month',async()=>{if(!confirm('Finalize payroll with verified source records and these adjustments?'))return;await call('payrollFinalize',{userId:d.person.id,month:d.month,reason:reason.v(),bonus:bonus.v(),arrears:arrears.v(),advance:advance.v(),extraDeduction:extra.v(),confirm:true,revise:!!f,expectedVersion:f?.version||0});await reload();status('employee','Payroll saved; finalized versions retained');}));
 if(f){const amount=field('Payment amount','number',0),ref=field('Unique payment reference','text'),date=field('Payment date','date',schoolDate());fields(c,[amount,ref,date]);c.append(btn('Record payment already made',async()=>{if(!confirm('Record payment? No money will be transferred.'))return;await call('payment',{userId:d.person.id,month:d.month,expectedVersion:f.version,amount:amount.v(),receipt:ref.v(),date:date.v(),confirm:true});await reload();status('employee','Payment recorded');}));}
 root.append(c);
}
async function payrollConfig(root,data){
 const c=section('Payroll policies'),name=field('Policy name'),method=field('Calculation method','select','working',['working','calendar','fixed']),effective=field('Effective date','date',schoolDate().slice(0,7)+'-01'),fixed=field('Fixed payable days','number',30),half=field('Half-day payable fraction','number',0.5),hours=field('Required working hours','number',8.5),leave=field('Recorded Leave paid','checkbox',true),comp=field('Comp-off paid','checkbox',true),off=field('Holiday / week off paid (calendar/fixed)','checkbox',true),late=field('Late deduction per day','number',0),ot=field('Overtime hourly rate','number',0);
 fields(c,[name,method,effective,fixed,half,hours,leave,comp,off,late,ot]);c.append(btn('Save new policy version',async()=>{await call('policySave',{name:name.v(),method:method.v(),effective:effective.v(),fixedDays:fixed.v(),halfFraction:half.v(),requiredHours:hours.v(),leavePaid:leave.v(),compPaid:comp.v(),offPaid:off.v(),lateDeduction:late.v(),overtimeRate:ot.v()});await employee();}));
 const s=section('Effective-dated salary structure'),person=chooser('Employee',data.people),policy=field('Payroll policy','select','',[['','Choose payroll policy'],...data.policies.map(p=>[p.id,p.name+' · '+p.effective])]),date=field('Effective date','date',schoolDate().slice(0,7)+'-01'),basic=field('Monthly basic salary','number',0),allowance=field('Monthly allowances','number',0),deduction=field('Monthly fixed deductions','number',0);fields(s,[person,policy,date,basic,allowance,deduction]);s.append(btn('Save salary structure',async()=>{await call('structureSave',{userId:person.v(),policyId:policy.v(),effective:date.v(),basic:basic.v(),allowance:allowance.v(),fixedDeduction:deduction.v()});status('employee','Effective-dated structure saved');}));root.append(c,s);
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
 const root=host('employee');root.replaceChildren();if(admin()&&can('payroll','settings')){const d=await call('payrollConfig');await salaryView(root,'payroll',d.people);await payrollConfig(root,d);}
 else if(allowed('payroll'))await salaryView(root,'payroll',await call('payrollTargets'));if(allowed('salary'))await salaryView(root,'salary',await call('salaryTargets'));if(!admin()&&allowed('resignation'))await resignation(root);if(allowed('tasks'))await responsibilities(root);if(allowed('performance'))await performance(root);
 status('employee','Choose an authorized employee service');
}
function tickSchoolClock(){if(document.hidden||active!=='analytics')return;const c=host('analytics').querySelector('[data-school-clock]');if(c)c.textContent='School time · '+new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date())+' IST (device clock)';}
setInterval(tickSchoolClock,15000);
const routes={analytics,developer,permissions,employee};
async function open(tab,force=false){if(!routes[tab]||!panel(tab)||panel(tab).hidden||opening.has(tab)||loaded.has(tab)&&!force)return;opening.add(tab);status(tab,'Loading…');try{await routes[tab]();loaded.add(tab);}catch(e){status(tab,e.message+' — use Refresh to retry.',true);}finally{opening.delete(tab);}}
addEventListener('institutionaccess',e=>{
 const old=JSON.stringify(access);access=e.detail.permissions||{};role=e.detail.role;uid=e.detail.userId;if(old!==JSON.stringify(access)){loaded.clear();for(const k of Object.keys(routes))host(k).replaceChildren();recognitionLoaded=false;}
 const report=$('insReportLinks');report.replaceChildren();if(allowed('salary')||allowed('payroll')||allowed('performance'))report.append(btn('Employee reports',()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'employee'})),'ghost'));if(allowed('analytics'))report.append(btn('Analytical reports',()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'analytics'})),'ghost'));
 if(allowed('exam')&&(allowed('exam_reports')||allowed('exam_marksheet')))report.append(btn('Examination documents',()=>dispatchEvent(new CustomEvent('portalnavigate',{detail:'exam'})),'ghost'));
 if(admin()&&allowed('performance')&&!recognitionLoaded){recognitionLoaded=true;const home=$('insHomeRecognition');home.hidden=false;const loadHome=async()=>{const d=await api('institution',{op:'performance',month:monthNow()},{fresh:true,silent:true});if(!admin()||!allowed('performance'))return;home.replaceChildren(N('h3','Best Employees of the Month'),staffComparison(d,true));home.append(btn('Refresh leaderboard',loadHome,'ghost'));};home.replaceChildren(N('h3','Best Employees of the Month'),N('p','Calculating verified performance…'));setTimeout(()=>loadHome().catch(e=>{home.replaceChildren(N('h3','Best Employees of the Month'),N('p',e.message),btn('Retry leaderboard',loadHome));}),800);}else if(!admin()||!allowed('performance'))$('insHomeRecognition').hidden=true;
});
addEventListener('sectionchange',e=>{active=e.detail;open(active);});
document.querySelectorAll('[data-ins-refresh]').forEach(b=>b.onclick=()=>open(b.dataset.insRefresh,true));
