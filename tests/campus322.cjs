const src=require('fs').readFileSync(__dirname+'/shift324.cjs','utf8').split('run("const orig=')[0]
eval(src+`
const crypto=require('node:crypto')
context.secret=crypto.randomBytes(32).toString('hex')
context.Utilities.Charset={UTF_8:'UTF-8'}
context.Utilities.base64Encode=x=>Buffer.from(x).toString('base64')
context.LockService={getScriptLock:()=>({waitLock(){},tryLock(){return true},releaseLock(){}})}
context.ContentService={createTextOutput:t=>({setMimeType:()=>JSON.parse(t)}),MimeType:{JSON:'json'}}
const device='a'.repeat(64)
context.device=device
run("testProperties.set('KIOSK_SECRET',secret);testProperties.set('KIOSK_DEVICES',JSON.stringify([device]));const prev=fmt_;let clock='07:20';fmt_=(p,d)=>p==='HH:mm'?clock:p==='hh:mm a'?clock+' AM':prev(p,d)")
let seq=Date.now()
function envelope(id='T1',action='checkin',terminal=device){
 const payload=JSON.stringify({device:terminal,id,action,ts:++seq})
 return {payload,mac:crypto.createHmac('sha256',context.secret).update(payload).digest('base64')}
}
function post(env){context.env=env;return run('kiosk322_(env)')}
assert.throws(()=>post(envelope()))
run("clock='09:02'")
assert.throws(()=>post(envelope('ADMIN')))
assert.throws(()=>post(envelope('T1','checkin','b'.repeat(64))))
assert.throws(()=>post({...envelope(),mac:'invalid'}))
denied({token:t,action:'checkin',station:{mode:'School PC'}})
const first=envelope()
assert.match(post(first).message,/Half-Day/)
assert.throws(()=>post(first))
assert.throws(()=>post(envelope()))
assert.throws(()=>post(envelope('T1','checkout')))
const settings=ok(route(admin,'wingSetup322'))
denied(route(t,'wingSetup322'))
assert(settings.classes.includes('Class 5'))
const wing={name:'Primary',classes:['Class 5'],start:81}
denied({action:'config',token:admin,ROLL_WINGS:JSON.stringify([wing,wing])})
ok({action:'config',token:admin,ROLL_WINGS:JSON.stringify([wing])})
assert.equal(run("nextStudentRoll_([{Roll:'81'},{Roll:'300'}],'Class 5')"),'82')
assert.equal(run("nextStudentRoll_([{Roll:'81',ID:'S001'},{Roll:'86',ID:'S002'}],'Class 5')"),'87')
const staff=ok(route(t,'staffCard322',{userId:'T2'}))
assert.equal(staff.students[0].id,'T1')
console.log('PASS kiosk timing, signed check-in, replay, unauthorized device, forged GPS bypass rejection, wing minima and staff card scope')
`)
// Also exercise the production Sheets serializer, which the business fixture replaces.
{
 const vm=require('node:vm'),fs=require('fs'),assert=require('node:assert/strict')
 const c=vm.createContext({lines:[]})
 vm.runInContext(fs.readFileSync(__dirname+'/../backend/Code.gs','utf8')+"\nsheet_=()=>({getLastRow:()=>1,getMaxRows:()=>10,getRange:()=>({setNumberFormat(){return this},setValues(m){lines.push(m[0][1])}})})",c)
 for(const [Key,Value] of [['ROLL_WINGS',JSON.stringify(Array(100).fill('Class 1'))],['ID_CARD_SIGNATURE_URL','data:image/png;base64,'+'a'.repeat(10000)],['OTHER','=123']]){
 c.obj={Key,Value};vm.runInContext("save_('Config',HEAD.Config,obj)",c)
 assert.equal(c.lines.at(-1),Key==='OTHER'?"'=123":Value)
 }
 console.log('PASS signature and wings preserved without changing formula escape')
}
