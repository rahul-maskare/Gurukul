import {canRollCall} from './attendance-access.js?v=2026.12.22';
const TABS=['home','mine','class','reports','office','exam','analytics','tv','employee','permissions','developer','mail','live','desk','studio','operations'];
export const TAB_LABELS={home:'Home',mine:'My attendance',class:'Student attendance',reports:'Reports',office:'Administration',exam:'Exam Management',analytics:'Analytical Dashboard',tv:'TV Analytical Dashboard',employee:'Employee services',permissions:'Module & Permission Management',developer:'Developer Control',mail:'Bulk Email Studio',live:'Live stream',studio:'Intelligence & services',desk:'School notices & admissions',operations:'Operations & Setup'};
// Shared tab access model; role/permissions remain enforced by Apps Script.
export function allowedTabs(role,p={}){
 const admin=role==='ADMIN'||role==='DEVELOPER'&&p.institution?.developer===true,allow=k=>admin||p['deny_'+k]!==true;
 const mine=!['','ADMIN','DEVELOPER','STUDENT','PARENT'].includes(role);
 const base={home:true,mine,class:canRollCall(admin?'ADMIN':role,p),reports:!!role&&role!=='STUDENT'&&allow('report')&&(role!=='PARENT'||p.can_print_all_reports===true),office:admin,exam:admin||(['TEACHER','EMPLOYEE'].includes(role)&&p.deny_exam!==true&&p.examGrant?.enabled===true&&Array.isArray(p.examGrant.actions)&&p.examGrant.actions.length>0&&(!p.examGrant.from||Date.now()>=Date.parse(p.examGrant.from))&&(!p.examGrant.until||Date.now()<=Date.parse(p.examGrant.until)))};
 const a=p.institution;if(!a)return base;const m=a.modules||{};
 if(a.displayOnly===true)return {home:false,mine:false,class:false,reports:false,office:false,exam:false,analytics:false,tv:true,employee:false,permissions:false,developer:false,mail:false,live:false,desk:false,operations:false};
 return {...base,...(a.labels?{studio:Object.keys(a.labels).some(k=>m[k])}:{}),mine:base.mine&&!!m.attendance,class:base.class&&!!m.attendance,reports:base.reports&&!!m.reports,exam:base.exam&&!!m.exam&&Object.keys(m).some(k=>k.startsWith('exam_')&&m[k]),office:base.office&&['users','settings','classes','attendance','admission','students'].some(k=>m[k]),analytics:!!m.analytics,tv:!!m.tv_display,employee:!!(m.payroll||m.salary||(!admin&&m.resignation)||m.performance||m.tasks),permissions:admin&&!!m.permissions,developer:a.developer===true,mail:admin&&!!m.mail,live:!!m.live,desk:!!(m.notices||m.admission_call||m.public_results),operations:admin&&!!m.operations};

}
export function createNavigation(){
 let access={home:true},current='home',history=[];
 const permitted=name=>TABS.includes(name)&&access[name]===true;
 return {
  current:()=>current,
  setAccess(next){access={...next,home:next.home!==false};history=history.filter(permitted);if(!permitted(current)){current=access.home?'home':'tv';history=[];}return current;},
  go(name){if(!permitted(name)||name===current)return false;if(name==='home')history=[];else {history.push(current);if(history.length>12)history.shift();}current=name;return true;},
  back(){if(current==='home'||access.home===false)return false;while(history.length){const prev=history.pop();if(permitted(prev)&&prev!==current){current=prev;return true;}}current='home';return true;}
 };
}
function pendingClass(rosters){
 return Object.entries(rosters||{}).map(([cls,students])=>({cls,total:Array.isArray(students)?students.length:0,pending:Array.isArray(students)?students.filter(s=>!s.status).length:0})).filter(v=>v.pending>0).sort((a,b)=>b.pending-a.pending||a.cls.localeCompare(b.cls))[0];
}
export function sameSchoolDay(last,now=Date.now()){
 if(!last)return false;
 const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});
 return fmt.format(new Date(last))===fmt.format(new Date(now));
}
// Pure local recommendations; no automatic check-in, checkout, or changes to records.
export function nextAction({role,permissions={},attendance,rosters={},admission=false,manage=false,dayCurrent=true,shiftEnd='',now=Date.now()}){
 const t=allowedTabs(role,permissions),allow=k=>role==='ADMIN'||permissions['deny_'+k]!==true;
 const cls=dayCurrent&&t.class&&pendingClass(rosters);
 const end=/^(\d{2}):(\d{2})$/.exec(String(shiftEnd));
 let beforeEnd=false;
 if(end){const clock=Object.fromEntries(new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now)).map(p=>[p.type,p.value]));beforeEnd=Number(clock.hour)*60+Number(clock.minute)<Number(end[1])*60+Number(end[2])-15;}
 const classAdvice=()=>({title:cls.cls+' roll call',detail:cls.pending+' of '+cls.total+' students still unmarked in the last synced roster.',label:'Open roll call',tab:'class',cls:cls.cls});
 if(dayCurrent&&t.mine&&attendance){
  const checked=!!attendance['In Time'],ended=!!attendance['Out Time'],leave=!checked&&['Absent','Comp-off','Half-Day','Leave'].includes(attendance.Mode);
  if(!ended&&!leave&&!checked&&allow('checkin'))return {title:'Mark your attendance',detail:'Check in when you arrive at school.',label:'Open attendance',tab:'mine'};
  if(!ended&&!leave&&checked&&cls&&beforeEnd)return classAdvice();
  if(!ended&&!leave&&checked&&allow('checkout'))return {title:'You are checked in',detail:'Check out when your work is finished.',label:'Open attendance',tab:'mine'};
  if(!ended&&!leave&&!checked&&allow('leave'))return {title:'Attendance not marked',detail:'Review the available attendance or leave options.',label:'View options',tab:'mine'};
 }
 if(cls)return classAdvice();
 if(dayCurrent&&t.class&&Object.keys(rosters).length&&Object.values(rosters).some(r=>Array.isArray(r)&&r.length))return {title:'All students marked',detail:'No unmarked students in the last synced roster.',label:'Review classes',tab:'class'};
 if(manage)return {title:'Manage student records',detail:'Open profiles or print student ID cards.',label:'Student information',tile:'studentManageTile'};
 if(admission)return {title:'Student admission',detail:'Register a new student.',label:'Registration',tile:'admissionTile'};
 if(t.reports)return {title:'Attendance reports',detail:'View the monthly or yearly attendance records.',label:'View reports',tab:'reports'};
 if(t.mine)return {title:'Review your attendance',detail:'Open today’s attendance status.',label:'Open attendance',tab:'mine'};
 return null;
}
