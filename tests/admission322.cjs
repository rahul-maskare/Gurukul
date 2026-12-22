// Real public route with enrolled-photo, linked staff and guardian channels.
const fs=require('node:fs')
const test=fs.readFileSync(__dirname+'/communication.cjs','utf8').split('eval(fixture+')[0]
eval(test+`
fixture=fixture.replace("const notice={","run(\\\"const savedFmt=fmt_;fmt_=(p,d)=>p==='HH:mm'?'09:42':savedFmt(p,d);const originInfo=schoolInfo_;schoolInfo_=()=>({...originInfo(),logoUrl:fixture.photo});centralStudentPhoto_=()=>fixture.photo;const teacher=users_().find(x=>x.UserID==='T1');teacher.Phone='9987654321';save_(USERS,HEAD[USERS],teacher)\\\");ok(comm('verify','contacts',{user:'T1',phone:'+919987654321',proof:'test-only',yes:true}));const notice={")
eval(fixture+"\\n const messages=JSON.parse(run(\\\"JSON.stringify(waRows_('Queue'))\\\"));const staff=messages.find(j=>j.event==='REVIEW_NEEDED'),letter=messages.find(j=>j.event==='ADMISSION_APPROVED'),identity=messages.find(j=>j.event==='STUDENT_ID_READY');assert.equal(staff.cid,'U.T1');assert.equal(identity.dep,letter.id);assert.equal(identity.phone,letter.phone);assert(identity.doc);assert.equal(messages.filter(j=>j.event==='ADMISSION_SUBMITTED').length,1);console.log('PASS teacher notification, student ID document dependency and enrollment')")
`)
