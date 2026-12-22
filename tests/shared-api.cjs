// Run after merging the 3.23 source and clients. No outbound calls.
const fs=require('node:fs')
const code=fs.readFileSync(__dirname+'/communication.cjs','utf8').split('const body={request:')[0]
eval(code+"\n"+`
context.Utilities.Charset={UTF_8:'UTF-8'}
context.Utilities.base64Encode=x=>Buffer.from(x).toString('base64')
context.LockService={getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})}
context.ContentService={createTextOutput:t=>({setMimeType:()=>JSON.parse(t)}),MimeType:{JSON:'json'}}
const k=require('node:crypto').randomBytes(32).toString('hex')
context.projectCfg=JSON.stringify({enabled:true,users:[id],owner:'ADMIN',pdf:true,key:k})
run("testProperties.set('WA_PROJECT_office',projectCfg)")
const execute=body=>{context.body323=body;return run('waProjectEndpoint_(body323)')}
let last
global.fetch=async(url,r)=>{
 last=JSON.parse(r.body)
 const response=execute(last)
 return {ok:true,json:async()=>response}
}
const client=require('../../clients/whatsapp.cjs')({WA_URL:'https://script.google.com/macros/s/test/exec',WA_PROJECT:'office',WA_KEY:k})
;(async()=>{
 assert((await client.health()).ok)
 assert.equal(execute(last).code,'REPLAY')
 assert.equal(execute({...last,mac:'A'.repeat(44)}).code,'DENIED')
 assert.equal(execute({...last,project:'other'}).code,'DENIED')
 await assert.rejects(client.send('test','unlisted','Test'),/DENIED/)
 const size=rows().length
 assert.equal((await client.send('test',id,'Hello नमस्ते')).status,'QUEUED')
 await client.send('test',id,'Hello नमस्ते')
 assert.equal(rows().length,size+1)
 await assert.rejects(client.send('test',id,'Another'),/ID_CONFLICT/)
 assert.equal((await client.status('test')).status,'QUEUED')
 await client.send('test2',id,'Attachment',Buffer.from('%PDF-fixture'))
 assert(rows().at(-1).doc)
 const job=claim();assert.equal(job.id,'API.office.test')
 run("testProperties.delete('WA_PROJECT_office')")
 assert.throws(()=>gateway({...job,method:'start'}))
 await assert.rejects(client.health(),/DENIED/)
 console.log('PASS shared API, replay, scope, duplicate, Unicode, conflict, status, stub PDF and revoke before start')
})().catch(e=>{console.error(e);process.exitCode=1})
`+"\n`)")
