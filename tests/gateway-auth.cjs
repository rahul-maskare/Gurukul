const assert=require('node:assert/strict'),vm=require('node:vm'),crypto=require('node:crypto'),{context}=require('./fixture322.cjs')
const run=s=>vm.runInContext(s,context)
context.secret=crypto.randomBytes(32).toString('hex')
context.Utilities.Charset={UTF_8:'UTF-8'}
context.Utilities.base64Encode=x=>Buffer.from(x).toString('base64')
context.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})}
context.ContentService={createTextOutput:t=>({setMimeType:()=>JSON.parse(t)}),MimeType:{JSON:'json'}}
run("testProperties.set('WA_SECRET',secret);waGateway_=q=>q.method")
function make(ts){
 const payload=JSON.stringify({method:'poll',ts})
 const mac=crypto.createHmac('sha256',context.secret).update(payload).digest('base64')
 return {payload,mac}
}
const valid=make(Date.now())
const call=env=>{context.env=env;return run('waEndpoint_(env)')}
assert.throws(()=>call({...valid,mac:'bad'}))
assert.throws(()=>call(make(Date.now()-130000)))
assert.equal(call(valid).data,'poll')
assert.throws(()=>call(valid))
console.log('PASS signed envelope interoperability, rejection of invalid, stale and repeated requests')
