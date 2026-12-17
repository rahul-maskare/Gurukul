const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=fs.existsSync(path.join(__dirname,'../website/js'))?path.join(__dirname,'../website/js'):path.join(__dirname,'../app/src/main/assets/gurukul/js');
(async()=>{
let n=0;const test=(name,f)=>{f();console.log('PASS '+name);n++;};
const i=new vm.SourceTextModule(fs.readFileSync(path.join(dir,'intelligence.js'),'utf8'));await i.link(()=>{});await i.evaluate();const x=i.namespace;
test('India school date handles midnight boundary',()=>assert.equal(x.schoolDate(new Date('2026-12-16T18:31:00Z')),'2026-12-17'));
test('Admission normalization preserves leading zeros and does not modify photo bytes',()=>{const r=x.normalizeAdmission({phone:' 01234-56789 ',ifsc:'sbin0001234',sssm:'00123',photoData:'data:image/png;base64,ABC'});assert.equal(r.phone,'0123456789');assert.equal(r.ifsc,'SBIN0001234');assert.equal(r.sssm,'00123');assert.equal(r.photoData,'data:image/png;base64,ABC');});
test('Admission guidance catches invalid date, mobile, IFSC, Aadhaar, and admission before birth',()=>{assert.equal(x.admissionAdvice({phone:'123',dob:'2027-01-01',enrollmentDate:'2018-01-01',aadhaar:'12',ifsc:'bad'},'2026-12-17').length,5);assert.equal(x.admissionAdvice({phone:'0123456789',dob:'2018-01-01',enrollmentDate:'2026-12-17'},'2026-12-17').length,0);});
test('Successful bulk rows are removed; only failures remain',()=>{const r=x.bulkOutcome('userId\tname',['01\tOne','02\tTwo'],[{row:1,ok:true},{row:2,ok:false}]);assert.equal(r.saved,1);assert.equal(r.retry,'userId\tname\n02\tTwo');assert.equal(x.bulkOutcome('id',['01'],[{row:1,ok:true}]).retry,'');assert.throws(()=>x.bulkOutcome('id',['01'],[]));});
let resets=0,visible=null,scrolled=0;
const dialog={tagName:'DIALOG',open:true,scrollTop:999,querySelector:q=>q.includes('operation-receipt')?visible:null,prepend:el=>visible=el};
const form={tagName:'FORM',closest:s=>s==='dialog'?dialog:null,reset:()=>resets++};
const document={createElement:()=>({dataset:{},setAttribute(){},scrollIntoView(){scrolled++;},remove(){visible=null}}),getElementById:()=>null};
const f=new vm.SourceTextModule(fs.readFileSync(path.join(dir,'feedback.js'),'utf8'),{context:vm.createContext({document})});await f.link(()=>{});await f.evaluate();const a=f.namespace;
test('Confirmed successful save resets once and displays top-of-dialog receipt',()=>{a.finish(form,'Student registered successfully');assert.equal(resets,1);assert.equal(visible.textContent,'Student registered successfully');assert.equal(dialog.scrollTop,0);assert.equal(scrolled,1);});
test('Error receipt retains entered details, replacing earlier receipt',()=>{a.receipt(form,'Duplicate student','error');assert.equal(resets,1);assert.equal(visible.dataset.kind,'error');assert.equal(visible.textContent,'Duplicate student');});
test('Settings can preserve saved values while showing confirmation',()=>{a.finish(form,'Settings saved',{reset:false});assert.equal(resets,1);assert.equal(visible.textContent,'Settings saved');});
console.log(n+' automation/feedback scenarios passed');
})().catch(e=>{console.error(e);process.exitCode=1});
