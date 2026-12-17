// Shared web/Android selection rules. All records and authorization still come from Apps Script.
export const options=(values)=>[...new Set(values.map(String))].map(value=>({value,label:value}));
export const range=(min,max,step=1)=>Array.from({length:Math.max(0,Math.floor((max-min)/step+1e-8)+1)},(_,i)=>String(Number((min+i*step).toFixed(4))));
export const TT_TYPES=['CLASS','EXAM','TEACHER','EMPLOYEE_DUTY','PRACTICAL','INVIGILATION','SUBSTITUTE','EXTRA_CLASS','SPECIAL_EVENT','CUSTOM'];
export const EXAM_TYPES=['Unit Test','Monthly Test','Quarterly','Half Yearly','Annual','Practical','Oral','Supplementary','Term','Custom'];
export const COMPONENT_NAMES=['Written','Theory','Practical','Oral','Internal Assessment','Project','Notebook','Activity'];
export const ASSESSMENT_NAMES=['regularity','punctuality','cleanliness','discipline','cooperation','environmentSensitivity','leadership','truthfulness','honesty','attitude','literary','cultural','scientific','creative','sportsYogaRedCross','handwriting','communication','homework','moralValues'];
export const GRADE_NAMES=['A+','A','B+','B','C+','C','D','E','F','Outstanding','Very Good','Good','Satisfactory','Needs Improvement'];
export const REMARKS=['Excellent','Very good','Good','Satisfactory','Needs improvement','Consistent progress','Requires further practice'];
export const REASONS=['Academic year-end update','School timetable change','Administrative correction','Incorrect previous entry','School policy update','Examination rescheduled','Examination cancelled','Staff responsibility changed','Permission review','Data verification'];
export const ACTION_GROUPS={
 'Dashboard':['dashboard.view'],'Examination':['exam.view','exam.create','exam.update'],'Syllabus & question papers':['syllabus.view','syllabus.manage','paper.view','paper.manage'],
 'Timetable & duties':['timetable.view','timetable.manage','timetable.publish','timetable.print'],'Examination attendance':['examAttendance.view','examAttendance.enter'],'Marks':['marks.view','marks.enter'],
 'Co-scholastic':['assessment.view','assessment.enter'],'Results':['result.view','result.publish','annual.view'],'Printing & reports':['marksheet.print','admit.print','report.export','report.print'],'Seating':['seating.view','seating.manage']
};
export const ACTION_LABELS={
 'dashboard.view':'View dashboard','exam.view':'View examinations','exam.create':'Create examinations','exam.update':'Update examinations','syllabus.view':'View syllabus','syllabus.manage':'Manage syllabus','paper.view':'View released private papers','paper.manage':'Manage private papers','timetable.view':'View timetables','timetable.manage':'Create / revise timetable','timetable.publish':'Publish timetable','timetable.print':'Print timetable','examAttendance.view':'View exam attendance','examAttendance.enter':'Record exam attendance','marks.view':'View saved marks','marks.enter':'Enter and lock marks','assessment.view':'View assessments','assessment.enter':'Finalize assessments','result.view':'View results','result.publish':'Publish complete results','annual.view':'View annual results','marksheet.print':'Print published marksheets','admit.print':'Print admit cards','report.export':'Export authorized reports','report.print':'Print authorized reports','seating.view':'View seating','seating.manage':'Allocate seats'
};
const teacherOnly=new Set(['marks.enter','marks.view','assessment.enter','assessment.view','result.publish','result.view','marksheet.print','annual.view','paper.view','paper.manage']);
export function allowedActions(roles,server){
 if(!roles.length)return [];
 const all=Object.values(ACTION_GROUPS).flat();
 return all.filter(a=>roles.every(role=>server?.[role]?server[role].includes(a):role==='TEACHER'||role==='EMPLOYEE'&&!teacherOnly.has(a)));
}
export function scopedSections(meta,sessionId,classId){
 if(Array.isArray(meta.sectionOptions))return [...new Set(meta.sectionOptions.filter(x=>(!sessionId||x.sessionId===sessionId)&&(!classId||x.classId===classId)).map(x=>x.section))].sort();
 return [...new Set(meta.sections||[])].sort();
}
export function markOptions(max,decimals,limit=201){
 const factor=10**decimals,steps=Math.floor(max*factor+1e-8);
 return Number.isFinite(steps)&&steps>=0&&steps+1<=limit?range(0,steps/factor,1/factor):null;
}
export function validateAnnual(mode,ids,weights,best){
 if(!ids.length||new Set(ids).size!==ids.length)throw Error('Select at least one unique examination.');
 if(mode==='FINAL'&&ids.length!==1)throw Error('Select exactly one final examination.');
 if(mode==='BEST'&&(!Number.isInteger(Number(best))||Number(best)<1||Number(best)>ids.length))throw Error('Best-of count must match the selected examinations.');
 if(mode==='WEIGHTED'){
  const ns=ids.map(id=>Number(weights[id]));
  if(ns.some(x=>!Number.isFinite(x)||x<=0||x>100)||Math.abs(ns.reduce((a,b)=>a+b,0)-100)>1e-7)throw Error('Select positive weights totalling exactly 100%.');
 }
 return ids.map(id=>({id,weight:mode==='WEIGHTED'?Number(weights[id]):0}));
}
export function validateBands(bands){
 const ordered=[...bands].sort((a,b)=>Number(a.min)-Number(b.min));
 if(!ordered.length||Number(ordered[0].min)!==0||ordered.some(x=>x.min===''||!Number.isFinite(Number(x.min))||Number(x.min)<0||Number(x.min)>100||!x.grade)||new Set(ordered.map(x=>Number(x.min))).size!==ordered.length||new Set(ordered.map(x=>x.grade)).size!==ordered.length)throw Error('Use unique grades and minimum percentages beginning at 0%.');
 return ordered;
}
// Metadata only (no student marks, rosters, publications, permission lists or papers).
export function createMetaLoader(fetch,ttl=45000,clock=()=>Date.now()){
 let cached=null,at=0,pending=null,epoch=0;
 return {invalidate(){epoch++;cached=null;at=0;pending=null;},load(force=false){
  if(!force&&cached&&clock()-at<ttl)return Promise.resolve(cached);
  if(pending)return pending;
  let version=epoch;const work=Promise.resolve().then(fetch).then(data=>{if(version!==epoch)throw Error('Exam access changed. Reload the workspace.');cached=data;at=clock();return data;});
  pending=work.finally(()=>{if(version===epoch)pending=null;});return pending;
 }};
}
