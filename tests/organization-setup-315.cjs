'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const setup=fs.readFileSync(path.join(__dirname,'../backend/OrganizationSetup.gs'),'utf8');
let entries=new Map(),events=[],triggers=['customJob'],admin=false,developer=false,transport=true,academic=false,institutional=false,bind=true,locked=false;
const book=id=>({getId:()=>id,getSheetByName:name=>name==='Users'||name==='Credentials'||name==='Academic_V3_Sessions'&&academic||name==='Module_Registry'&&institutional?{}:null});
const props={getProperty:k=>entries.get(k)||null,setProperty:(k,v)=>entries.set(k,v),deleteProperty:k=>entries.delete(k)};
const ctx=vm.createContext({console:{log(){}},props:()=>props,SpreadsheetApp:{getActiveSpreadsheet:()=>bind?book('school'):null,openById:book,flush(){assert(locked);}},systemBook_:null,
 gurukulTransportConfig_:()=>{if(!transport)throw Error('Transport not configured');return {seed:'seed',publicKey:{n:'n',e:'AQAB'},privatePem:'private'};},gurukulBytes_:(s,n)=>Array(n).fill(255),gurukulForge_:()=>({pki:{privateKeyFromPem:()=>({n:{toString:()=> 'ff'.repeat(256)},e:{toString:()=> '65537'}})}}),
 insDeveloper_:()=>developer,insDeveloperSetupSecret_:()=>{assert(entries.has('GURUKUL_DEVELOPER_SETUP_SECRET'));events.push('credential');},
 LockService:{getScriptLock:()=>({waitLock(){assert(!locked);locked=true;},releaseLock(){assert(locked);locked=false;}})},
 initialSetup(){assert(locked);events.push('base');if(!admin){admin=true;events.push('admin created');}entries.set('TOKEN_SECRET','test');for(const id of ['Directory','Credentials','Exams'])entries.set('DB_'+id,id);},
 users:()=>admin?[{Role:'ADMIN',Active:'TRUE',PasswordHash:'test-hash'}]:[],initializeAcademicExamV3:()=>{events.push('academic');academic=true;},initializeInstitutionalV4:()=>{events.push('institutional');institutional=true;},provisionGurukulDeveloper:()=>{events.push('developer created');developer=true;entries.delete('GURUKUL_DEVELOPER_SETUP_SECRET');},
 ScriptApp:{getProjectTriggers:()=>triggers.map(n=>({getHandlerFunction:()=>n})),newTrigger:n=>{const b={timeBased:()=>b,everyDays:()=>b,atHour:()=>b,onMonthDay:()=>b,create:()=>triggers.push(n)};return b;}},
 installAcademicExamAutomation:()=>{if(!triggers.includes('academicExamAutomationJob'))triggers.push('academicExamAutomationJob');},installInstitutionalAutomation:()=>{if(!triggers.includes('institutionalDailyJob'))triggers.push('institutionalDailyJob');},
 INS_TABLES:['Module_Registry'],EX3_TABLES:['Sessions'],ex3Tab_:n=>'Exams|Academic_V3_'+n,DBS:{Directory:[0,0,false],Credentials:[0,0,false],Exams:[0,0,false]},fmt:()=>2026});
vm.runInContext(setup,ctx);
const run=()=>vm.runInContext('setupNewOrganization()',ctx);
entries.set('SYSTEM_SPREADSHEET_ID','wrong');assert.throws(run,/database identity/);assert(!admin);entries.delete('SYSTEM_SPREADSHEET_ID');
transport=false;assert.throws(run,/encrypted transport/);assert(!admin);transport=true;assert.throws(run,/developer credential preflight/);assert(!admin);
entries.set('GURUKUL_DEVELOPER_SETUP_SECRET','unique test password');const result=run();assert.equal(result.ready,true);assert.equal(entries.get('SYSTEM_SPREADSHEET_ID'),'school');assert(!entries.has('GURUKUL_DEVELOPER_SETUP_SECRET'));assert.deepEqual(events,['credential','base','admin created','academic','institutional','developer created']);assert(!locked);
bind=false;assert.equal(run().ready,true);assert.equal(events.filter(x=>x==='admin created').length,1);assert.equal(events.filter(x=>x==='developer created').length,1);assert.equal(triggers.length,5);assert(triggers.includes('customJob'));assert(!locked);
entries.delete('DB_Exams');assert.equal(vm.runInContext('checkOrganizationSetup()',ctx).ready,false);
console.log('PASS fresh setup preflight before writes, mismatched spreadsheet rejection, standalone pinned database, safe rerun, existing accounts and unrelated triggers retained, missing reference diagnostic.');
