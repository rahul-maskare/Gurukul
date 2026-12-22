// Local, deterministic assistance. No student data is sent to an external AI.
export const TOOL_GROUPS=['Attendance','Student records','Academics','Staff & access','School settings','Analytics','Communication'];
export const EXAM_GROUPS={
 'Overview & setup':['dashboard','sessions','subjects','classes','exams','grading'],
 'Exam preparation':['syllabus','timetable','admit','seating','invigilation'],
 'Assessment & marks':['attendance','marks','assessments','supplementary'],
 'Results & reports':['results','annual','merit','marksheet','reports','intelligence'],
 'Administration':['permissions','automation','history']
};
export function matchesText(query,...values){
 const normalize=v=>String(v??'').normalize('NFKC').toLocaleLowerCase().replace(/[_-]+/g,' ');
 const hay=normalize(values.join(' '));
 return normalize(query).trim().split(/\s+/).filter(Boolean).every(word=>hay.includes(word));
}
export function toolGroup(id,tab,modal){
 if(['mine','class','reports'].includes(tab)||['m-override','m-holiday'].includes(modal))return 'Attendance';
 if(tab==='exam')return 'Academics';
 if(tab==='analytics'||tab==='tv')return 'Analytics';
 if(tab==='employee')return 'Staff & access';
 if(tab==='studio')return 'Analytics';
 if(id==='waCenter'||tab==='mail'||tab==='live'||tab==='desk')return 'Communication';
 if(tab==='permissions'||tab==='developer'||tab==='operations')return 'School settings';
 if(['admissionTile','studentManageTile','studentBulkTile','promotionTile'].includes(id)||['m-pupil','m-promote','m-directory'].includes(modal))return 'Student records';
 if(['m-classes','m-config'].includes(modal))return 'School settings';
 return 'Staff & access';
}
export function examGroups(keys,labels,query=''){
 return Object.entries(EXAM_GROUPS).map(([group,list])=>({group,items:list.filter(k=>keys.includes(k)&&matchesText(query,labels[k]||k,k,group)).map(k=>({id:k,label:labels[k]||k}))})).filter(g=>g.items.length);
}
const cmp=(a,b)=>String(a??'').localeCompare(String(b??''),'en-IN',{numeric:true,sensitivity:'base'});
export function recordChoices(records,{query='',role='',scope='',status='',sort='name'}={}){
 const result=records.filter(r=>(!role||String(r.role||'').toUpperCase()===role)&&(!scope||String(r.classes||r.cls||r.classOrDept||'').split(',').map(v=>v.trim()).includes(scope))&&(!status||(status==='active')===(r.on===true))&&matchesText(query,r.id,r.name,r.role,r.classes,r.cls,r.classOrDept,r.email,r.phone));
 const key=r=>sort==='id'?r.id:sort==='class'?r.classes||r.cls||r.classOrDept:r.name;
 return result.sort((a,b)=>cmp(key(a),key(b))||cmp(a.id,b.id));
}
// Suggest only an unambiguous immediately following grade. No guessing for custom
// class schemes, terminal classes, ambiguous sections or nonconsecutive grades.
export function gradeOf(name){
 const s=String(name||'').trim().toUpperCase().replace(/\s+/g,' ');
 const nursery=/^(NURSERY|LKG|UKG|KG)(?:[ -]+([A-Z]))?$/.exec(s);
 if(nursery)return {grade:({NURSERY:-2,LKG:-1,UKG:0,KG:0})[nursery[1]],section:nursery[2]||''};
 const m=/^(?:(?:CLASS|GRADE|STD|STANDARD)\s*)?(\d{1,2}|XII|XI|IX|VIII|VII|VI|IV|III|II|I|V|X)(?:[ -]*([A-Z]))?$/.exec(s);
 if(!m)return null;
 const n=/^\d+$/.test(m[1])?Number(m[1]):({I:1,II:2,III:3,IV:4,V:5,VI:6,VII:7,VIII:8,IX:9,X:10,XI:11,XII:12})[m[1]];
 return n>=1&&n<=12?{grade:n,section:m[2]||''}:null;
}
export function nextClass(source,targets){
 const from=gradeOf(source?.name);if(!from)return null;
 const next=targets.filter(c=>c.id!==source.id).filter(c=>{const g=gradeOf(c.name);return g&&g.grade===from.grade+1&&g.section===from.section;});
 return next.length===1?next[0]:null;
}
export function visiblePromotion(students,query,status){return students.filter(s=>(!status||status==='eligible'&&s.eligible||status==='pending'&&s.status==='PENDING'||status==='complete'&&s.status==='COMPLETE')&&matchesText(query,s.name,s.id));}
