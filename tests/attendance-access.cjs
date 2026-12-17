const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const m=new vm.SourceTextModule(fs.readFileSync(path.resolve(__dirname,'../js/attendance-access.js'),'utf8'));await m.link(()=>{throw Error('Unexpected import')});await m.evaluate();
 const {canRollCall,canPromote,canRemote,attendanceBody}=m.namespace;
 let count=0;const pass=t=>{count++;console.log('PASS '+t)};
 for(const role of ['TEACHER','EMPLOYEE']){assert.equal(canRollCall(role,{}),false);assert.equal(canRollCall(role,{can_mark_student_attendance:true}),true);assert.equal(canRollCall(role,{can_mark_student_attendance:true,deny_mark:true}),false);assert.equal(canPromote(role,{}),false);assert.equal(canPromote(role,{can_promote_students:true}),true);assert.equal(canPromote(role,{can_promote_students:true,deny_promote:true}),false);}pass('Explicit role-scoped roll-call and promotion visibility');
 for(const role of ['STUDENT','PARENT']){assert.equal(canRollCall(role,{can_mark_student_attendance:true}),false);assert.equal(canPromote(role,{can_promote_students:true}),false);assert.equal(canRemote(role,{MANUAL_REMOTE:true}),false);}pass('Student and parent cannot acquire staff functions');
 let gpsReads=0;const fix={lat:21.82,lng:80.2,accuracy:5,fixAt:Date.now()},locate=async()=>{gpsReads++;return fix;};
 assert.deepEqual(await attendanceBody('TEACHER',{},false,locate),{...fix,remote:false});assert.equal(gpsReads,1);pass('Normal roll call and staff attendance request fresh GPS');
 await assert.rejects(()=>attendanceBody('TEACHER',{},true,locate),/permission/);assert.equal(gpsReads,1);pass('Ungranted remote request prevented before dispatch');
 assert.deepEqual(await attendanceBody('EMPLOYEE',{MANUAL_REMOTE:true},true,locate),{remote:true});assert.equal(gpsReads,1);pass('Explicit authorized remote attendance does not acquire GPS');
 assert.deepEqual(await attendanceBody('ADMIN',{},false,locate),{});assert.equal(gpsReads,1);pass('Administrator roll call bypasses location collection only');
 await assert.rejects(()=>attendanceBody('TEACHER',{},false,async()=>({lat:0,lng:0,accuracy:5})),/fresh GPS/);pass('Missing fix timestamp rejects attendance request');
 console.log(count+' attendance interface policy cases passed');
})().catch(e=>{console.error(e);process.exitCode=1});
