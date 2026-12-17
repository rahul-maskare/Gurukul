const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
(async()=>{
const m=new vm.SourceTextModule(fs.readFileSync(path.resolve(__dirname,'../website/js/navigation.js'),'utf8'));await m.link(()=>{throw Error('Unexpected import')});await m.evaluate();
const {allowedTabs,createNavigation,nextAction,sameSchoolDay}=m.namespace;
let count=0;function test(name,f){f();count++;console.log('PASS '+name);}
test('Administrator never receives staff check-in tab',()=>{const a=allowedTabs('ADMIN');assert.equal(a.mine,false);assert.equal(a.class,true);assert.equal(a.office,true);assert.equal(a.reports,true);});
test('Teacher sees roll call, but deny rules remove it from every navigation surface',()=>{assert.equal(allowedTabs('TEACHER',{}).class,true);assert.equal(allowedTabs('TEACHER',{deny_mark:true}).class,false);assert.equal(allowedTabs('TEACHER',{can_mark_student_attendance:false}).class,false);assert.equal(allowedTabs('TEACHER',{}).office,false);});
test('Employee and parent see only allowed sections',()=>{const e=allowedTabs('EMPLOYEE'),p=allowedTabs('PARENT');assert.equal(e.class,false);assert.equal(e.mine,true);assert.equal(e.office,false);assert.equal(p.mine,false);assert.equal(p.reports,false);assert.equal(allowedTabs('PARENT',{can_print_all_reports:true}).reports,true);});
test('Back returns to previous permitted screen',()=>{const n=createNavigation();n.setAccess(allowedTabs('ADMIN'));assert.equal(n.go('office'),true);assert.equal(n.go('reports'),true);assert.equal(n.back(),true);assert.equal(n.current(),'office');assert.equal(n.back(),true);assert.equal(n.current(),'home');assert.equal(n.back(),false);});
test('Navigation refuses unknown or revoked sections',()=>{const n=createNavigation();n.setAccess(allowedTabs('TEACHER'));assert.equal(n.go('office'),false);assert.equal(n.go('unknown'),false);n.go('class');n.setAccess(allowedTabs('TEACHER',{deny_mark:true}));assert.equal(n.current(),'home');assert.equal(n.go('class'),false);});
test('Home resets navigation history',()=>{const n=createNavigation();n.setAccess(allowedTabs('TEACHER'));n.go('mine');n.go('reports');n.go('home');assert.equal(n.back(),false);});
test('Staff start of day points to check-in options only',()=>{const a=nextAction({role:'EMPLOYEE',attendance:{}});assert.equal(a.tab,'mine');assert.equal(a.title,'Mark your attendance');});
test('Checked-in staff gets checkout guidance without executing any write',()=>{const a=nextAction({role:'TEACHER',attendance:{'In Time':'9:00 AM'}});assert.equal(a.title,'You are checked in');assert.equal(a.tab,'mine');});
test('Completed staff attendance prioritizes the largest outstanding class',()=>{const a=nextAction({role:'TEACHER',attendance:{'In Time':'9:00','Out Time':'3:00'},rosters:{A:[{status:''}],B:[{status:''},{status:''},{status:'Present'}]}});assert.equal(a.cls,'B');assert.match(a.detail,/2 of 3/);});
test('Admin pending class is suggested, never personal attendance',()=>{const a=nextAction({role:'ADMIN',attendance:{},rosters:{A:[{status:''}]},manage:true});assert.equal(a.tab,'class');assert.equal(a.cls,'A');});
test('Revoked roll call does not appear in recommendations',()=>{const a=nextAction({role:'TEACHER',permissions:{deny_mark:true},attendance:{'Out Time':'3:00'},rosters:{A:[{status:''}]}});assert.equal(a.tab,'reports');});
test('No authorized feature produces no fabricated recommendation',()=>{assert.equal(nextAction({role:'PARENT'}),null);});
test('School-day boundary uses India time rather than UTC',()=>{assert.equal(sameSchoolDay(Date.parse('2026-12-16T18:29:00Z'),Date.parse('2026-12-16T18:31:00Z')),false);assert.equal(sameSchoolDay(Date.parse('2026-12-16T19:00:00Z'),Date.parse('2026-12-17T10:00:00Z')),true);});
test('Previous-day snapshot cannot produce a daily roll-call recommendation',()=>{const a=nextAction({role:'ADMIN',rosters:{A:[{status:''}]},manage:true,dayCurrent:false});assert.equal(a.tile,'studentManageTile');});
console.log(count+' navigation and recommendation cases passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
