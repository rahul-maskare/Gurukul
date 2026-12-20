const assert=require('node:assert/strict'),vm=require('node:vm'),{call,login,context}=require('./fixture322.cjs');
const run=x=>vm.runInContext(x,context),admin=login('ADMIN').data.token,t=login('T1').data.token;
const ok=q=>{const x=call(q);assert(x.ok,x.error);return x.data;};
const route=(token,op,v={})=>({action:'institution',token,op,...v});
const denied=q=>assert.equal(call(q).ok,false);
run(require('fs').readFileSync(__dirname+'/../backend/WebsiteValidation.gs','utf8'));
run("testProperties.set('GURUKUL_DEVELOPER_HASH',hash_('FixtureDeveloperSecret2026','dead1234'));fixtureUser('TST320','Himanshu Test','STUDENT','Class 6')");
const dev=ok({action:'login',userId:'DEVELOPER',password:'FixtureDeveloperSecret2026',sessionOnly:true}).token;
const cms=(mode,data={})=>route(admin,'cms',{mode,pages:true,...data});
const pub=(mode,data={})=>({action:'publicCMS',mode,pages:true,data});
function release(ids,enabled){
 const plan=ok(route(dev,'releasePlan',{ids,enabled})),body={ids,enabled,confirm:true,revision:plan.revision};
 denied(route(admin,'publishChoice',body));ok(route(dev,'publishChoice',body));denied(route(dev,'publishChoice',body));
}
denied(cms('edit'));release(['cms','admission_call','portraits','ocr'],true);
denied({...cms('edit'),token:t});denied({action:'publicCMS',mode:'config'});
assert(ok(cms('edit')).canSave);
const doc=require('./site-seed.json');doc.classes=['Class 5'];doc.donation.enabled=true;doc.donation.upiId='test@example';
denied(pub('edit'));denied(pub('donations'));denied(pub('publish',{doc}));
denied(cms('publish',{doc:{...doc,brand:{...doc.brand,logoUrl:'javascript:alert(1)'}}}));
denied(cms('publish',{doc:{...doc,classes:['Unknown']}}));
const hidden=structuredClone(doc);hidden.donation.enabled=false;hidden.donation.accountNumber='never-visible';hidden.sections.find(x=>x.kind==='contact').enabled=false;
hidden.notices.push({id:crypto.randomUUID(),enabled:true,title:{en:'scheduled private',hi:''},summary:{en:'',hi:''},category:'notice',source:{en:'',hi:''},url:'',imageUrl:'',start:'2030-01-01',end:'',pin:false,rating:4});
const first=ok(cms('publish',{doc:hidden}));let pubDoc=ok(pub('config')).doc;
assert(!JSON.stringify(pubDoc).includes('never-visible'));assert(!pubDoc.sections.some(x=>x.kind==='contact'));assert.equal(pubDoc.notices.length,0);
doc.revision=first.revision;
const {revision}=ok(cms('publish',{doc}));denied(cms('publish',{doc}));
const site=ok(pub('config'));assert.deepEqual(site.doc.sections,doc.sections);
const pledge={revision,request:crypto.randomUUID(),name:'Sample',phone:'0123456789',amount:40,utr:'ABC'};
ok(pub('pledge',pledge));ok(pub('pledge',pledge));denied(pub('pledge',{...pledge,request:crypto.randomUUID()}));
assert.equal(ok(cms('donations')).length,1);ok(cms('confirm',{id:pledge.request,confirm:true}));
const id='012345679',q={revision,cls:'Class 5',session:site.session,samagra:id,request:crypto.randomUUID(),photo:'',consent:true,student:{childId:id,name:'Synthetic',fatherName:'One',motherName:'Two',dob:'2018-01-01',mobile:'0123456789'}};
denied(pub('apply',{...q,cls:'Class 6'}));ok(pub('apply',q));ok(pub('apply',q));
const status=()=>ok(cms('admissions'))[0].status;
assert.equal(status(),'PENDING_VERIFICATION');
const review=()=>({id,revision:ok(route(admin,'applicationDetail',{id})).revision,confirm:true});
denied(route(admin,'approveApplication',review()));ok(route(admin,'verifyPhysical',review()));assert.equal(status(),'VERIFIED');
ok(route(admin,'approveApplication',review()));assert.equal(status(),'APPROVED');
const result=ok(route(admin,'findRecords',{text:'I want class 6 Himanshu photo'}));assert.equal(result.profile.studentId,'TST320');
release(['cms'],false);assert.equal(ok(pub('config')),null);denied(cms('edit'));
console.log('PASS website publication, scope, stale edit, duplicate pledge, verification, enrollment, Class 6 search, revocation');
denied(route(admin,'findRecords',{text:'Delete Himanshu'}))
denied(route(admin,'guide',{mode:'ocr',image:'bad',confirm:true}))
release(['assistant'],true)
run("testProperties.set('GURUKUL_AI_API_KEY','fixture');testProperties.set('GURUKUL_AI_MODEL','fixture')")
let sent
context.UrlFetchApp={fetch:(url,args)=>{sent=JSON.parse(args.payload);return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({output:[{content:[{type:'output_text',text:'Test answer'}]}]})}}}
function guide(input){
 context.fixtureInput=route(admin,'guide',{...input,confirm:true})
 const job=run('runRoute(fixtureInput)');assert(job.ok,job.error);assert.equal(job.data().text,'Test answer')
 assert.equal(sent.store,false);assert(!JSON.stringify(sent).includes('Himanshu'));assert(!sent.tools)
}
guide({mode:'chat',question:'What is an adjective?'})
guide({mode:'ocr',image:'data:image/jpeg;base64,/9j/AA=='})
assert.equal(sent.input[0].content[1].type,'input_image')
release(['terminal'],false);denied(route(admin,'findRecords',{text:'TST320'}))
console.log('PASS denied edits, chat and OCR request structure with stub provider, parent removal')
