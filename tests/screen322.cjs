const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=path.join(__dirname,'../backend'),read=name=>fs.readFileSync(path.join(dir,name),'utf8')
let root='https://school.github.io/ERP/Gurukul/'
const clock=name=>({getHandlerFunction:()=>name,getEventType:()=>1})
let triggers=['dailyJob','academicExamAutomationJob','prepareYear','institutionalDailyJob','unrelated'].map(clock)
const ctx=vm.createContext({
 PropertiesService:{getScriptProperties:()=>({getProperty:()=>root})},
 HtmlService:{createHtmlOutputFromFile:n=>({getContent:()=>read(n+'.html')}),createHtmlOutput:html=>({html,addMetaTag(){return this},setTitle(){return this}})},
 ContentService:{MimeType:{JSON:1},createTextOutput:s=>({setMimeType:()=>JSON.parse(s)})},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 ScriptApp:{getProjectTriggers:()=>triggers,EventType:{CLOCK:1},deleteTrigger:t=>triggers=triggers.filter(x=>x!==t),newTrigger:name=>({timeBased(){return this},everyDays(){return this},atHour(){return this},onMonthDay(){return this},everyHours(){return this},create(){triggers.push(clock(name))}})}
})
const files=fs.readdirSync(dir).filter(n=>n.endsWith('.gs'))
vm.runInContext(files.map(read).join('\n'),ctx)
assert.deepEqual(Object.keys(ctx).filter(k=>typeof ctx[k]==='function'&&!k.endsWith('_')).sort(),['doGet','doPost'])
assert(ctx.doGet({}).html.includes('<base href="'+root+'">'))
assert(ctx.doGet({parameter:{page:'admissions',lang:'hi'}}).html.includes('data-form="admissions"'))
assert(ctx.doGet({parameter:{page:'donate'}}).html.includes('data-form="donate"'))
assert(!ctx.doGet({parameter:{page:'<svg>'}}).html.includes('data-form='))
root='https://school.github.io.attacker.example/'
assert(!ctx.doGet({}).html.includes('<base'))
assert.equal(ctx.doPost({postData:{contents:JSON.stringify({action:'institution',op:'cms'})}}).ok,false)
assert.equal(ctx.migrateStandardTimers322_().length,4)
assert.equal(ctx.migrateStandardTimers322_().length,0)
assert.equal(triggers.length,5); assert(triggers.some(t=>t.getHandlerFunction()==='unrelated'))
console.log('PASS screen routes, host validation, RPC surface, plaintext rejection and repeat-safe standard timer migration')
