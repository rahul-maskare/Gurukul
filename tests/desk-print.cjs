const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(name,'utf8');
const source=read('js/admission-form.js');
const defs=source.slice(source.indexOf('export const family'),source.indexOf('function dobWords'));
const print=read('js/admission-print.js').replace(/^import .*$/m,'');
const html=vm.runInNewContext((defs+print).replace(/export /g,'')+
  "admissionHTML({name:'School'}, {},{name:'<script>',currentAddress:{},permanentAddress:{},previousExam:{},aadhaarNo:'012345678901',apaarId:'112345678901'})");
assert.equal(html.split('class="page"').length-1,2);
assert.equal(html.split('<li>').length-1,16);
assert.match(html,/15\. Sambal/);assert(!html.includes('<script>'));
assert(html.includes('012345678901')&&html.includes('112345678901'));
(async()=>{
 for(const base of ['','../android/app/src/main/assets/gurukul/']){
  const shadow={querySelectorAll:()=>[]},window={};
  const document={body:{append(){}},createElement:()=>({style:{},attachShadow:()=>shadow,remove(){}})};
  vm.runInNewContext(read(base+'js/student-id-print.js').replace(/^import .*$/m,''),{window,document,setTimeout,clearTimeout,URL,platformCall(){}});
  await window.printStudentIDCard({schoolInfo:{name:'School',logoUrl:'https://example.org/logo'},students:[{name:'<script>',photoUrl:'https://example.org/photo',aadhaar:'012345678901',apaar:'112345678901'}]});
  const markup=shadow.innerHTML;
  assert(!markup.includes('<script>'));
  for(const item of ['012345678901','112345678901','opacity:0.14','blur(0.6px)','top:56%;left:52%','width:34mm;height:34mm'])assert(markup.includes(item),item);
 }
 console.log('PASS admission document and both ID markup generators, escaping, watermark and full IDs');
})().catch(e=>{console.error(e);process.exitCode=1});
