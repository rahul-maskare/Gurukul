const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');const root=path.join(__dirname,'..');const ctx=vm.createContext({console});vm.runInContext(fs.readFileSync(path.join(root,'backend/Code.gs'),'utf8'),ctx);let n=0;function test(name,code){vm.runInContext(code,ctx);console.log('PASS '+name);n++;}ctx.assert=assert;
test('valid admission and leading zero identifiers',`var q={father:'Father',mother:'Mother',dob:'2018-01-01',phone:'0123456789',sssm:'00123',ifsc:'sbin0001234'};var v=admissionValues(q,{},'2026-12-16');assert.equal(v.Samagra,'00123');assert.equal(v.IFSC,'SBIN0001234')`);
test('invalid dates rejected',`assert.throws(()=>admissionValues({...q,dob:'2020-02-30'}, {},'2026-12-16'));assert.throws(()=>admissionValues({...q,dob:'2027-01-01'}, {},'2026-12-16'))`);
test('invalid phone and IFSC rejected',`assert.throws(()=>admissionValues({...q,phone:'123'}, {},'2026-12-16'));assert.throws(()=>admissionValues({...q,ifsc:'wrong'}, {},'2026-12-16'))`);
test('existing fields preserved',`assert.equal(admissionValues({phone:q.phone},v,'2026-12-16').Father,'Father')`);
test('leave after check-in rejected',`today=()=>({row:{'In Time':'09:00 AM'}});assert.throws(()=>leave({Role:'TEACHER'},{type:'Absent',reason:'test'}),/already started/)`);
test('duplicate leave rejected',`today=()=>({row:{Mode:'Absent'}});assert.throws(()=>leave({Role:'TEACHER'},{type:'Absent',reason:'test'}),/already recorded/)`);
test('admin personal attendance rejected',`assert.throws(()=>leave({Role:'ADMIN'},{}));assert.throws(()=>checkout({Role:'ADMIN'}));assert.throws(()=>checkin({Role:'ADMIN'},{}))`);
console.log(n+' targeted tests passed');
