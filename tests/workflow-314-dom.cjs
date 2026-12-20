'use strict';
// Exercise the actual web and Android renderer code without a browser installation.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
class El{
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.attrs={};this.hidden=false;this.disabled=false;this.checked=false;this._value='';this.textContent='';this.classList={add(){},remove(){},toggle(){}};this.isConnected=true;}
 focus(){} add(o){this.append(o);} prepend(...a){this.children.unshift(...a);} append(...a){for(const x of a)x.parentNode=this;this.children.push(...a);}replaceChildren(...a){this.children=[];this.append(...a);}
 get options(){return this.children.filter(x=>x instanceof Opt);}get selectedOptions(){return this.options.filter(o=>o.selected);}
 get value(){return this.tagName==='select'?this.selectedOptions[0]?.value??this.options[0]?.value??'':this._value;}
 set value(v){if(this.tagName==='select')for(const o of this.options)o.selected=o.value===String(v??'');else this._value=String(v??'');}
 setAttribute(k,v){this.attrs[k]=v;}addEventListener(){}querySelector(q){return this[q]??=new El('div');}
}
class Opt{constructor(text,value){this.text=String(text);this.value=String(value);this.selected=false;}}
const walk=e=>[e,...(e.children||[]).flatMap(walk)],find=(e,t,tag='button')=>walk(e).find(x=>x.tagName===tag&&x.textContent===t),input=(e,t)=>find(e,t,'label')?.children[0];
const base=path.resolve(__dirname,'..'),native=path.join(base,'../android/app/src/main/assets/gurukul');
async function fixture(root){
 const nodes=new Map(),events={},requests=[],sent=[];
 const document={hidden:false,documentElement:new El('html'),getElementById(id){if(!nodes.has(id))nodes.set(id,new El('div'));return nodes.get(id);},createElement:t=>new El(t),querySelectorAll:()=>[],addEventListener:(k,f)=>events[k]=f};
 const catalog=[{id:'exam',name:'Exam Management',enabled:false,stored:false,category:'Academics',parents:[]},{id:'marks',name:'Marks Management',enabled:false,stored:false,category:'Academics',parents:[{id:'exam',name:'Exam Management',enabled:false}]},{id:'exam_marks',name:'Marks entry',enabled:false,stored:false,category:'Academics',parents:[{id:'exam',name:'Exam Management',enabled:false},{id:'marks',name:'Marks Management',enabled:false}]}];
 const backend=async(action,q)=>{requests.push(q);
 if(q.op==='arrivalList')return {today:'2026-12-20',targets:{staff:[['T1','Teacher']],student:[],class:[['A','A']]},rules:[]};
 if(q.op==='reviewItems')return {total:1,open:1,items:[{label:'Teacher',issue:'Unmarked',tab:'office',id:'review1',version:''}]};
 if(['reviewSave','arrivalSave'].includes(q.op))return true;
 if(q.op==='salary')return {person:{name:'Teacher',id:'T1'},month:q.month,history:[],calculation:{half:1,dayDetails:[{date:'01',status:'Half-Day',rate:100,fraction:0.5}],missing:[],earned:50}};
 if(q.op==='releasePlan')return {revision:'plan',selected:[catalog[2]],related:[catalog[0],catalog[1]],changes:catalog.map(x=>({...x,after:true}))};if(q.op==='releaseApply')return {changed:3,catalog:catalog.map(x=>({...x,enabled:true,stored:true}))};if(q.op==='grantBatchPlan')return {target:{name:'Teacher One'},revision:'grant-plan',related:[catalog[0],catalog[1]],changes:[{...catalog[2],actions:['view'],scope:'assigned',enabled:true}]};if(q.op==='grantBatchApply')return {saved:true,changed:1};if(q.op==='developerOverview')return {accounts:[{id:'ADMIN',name:'Test Admin',role:'ADMIN',active:true}],published:3,total:3,blocked:0,loginFailures:0,errors:0,recentLogins:[],serverTime:'test'};if(q.op==='developerPreview')return {person:{id:'ADMIN',name:'Test Admin',role:'ADMIN',active:true},displayOnly:false,modules:[{id:'exam',name:'Exam Management',category:'Academics',actions:['view'],scope:'institution'}],navigationInputs:{institution:{modules:{exam:true,exam_marks:true}}}};throw Error(q.op);};
 const ctx=vm.createContext({AbortController,document,window:{},navigator:{},Option:Opt,Node:El,console,confirm:()=>true,addEventListener:(k,f)=>events[k]=f,dispatchEvent(){},CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail;}},Date,Intl,TextDecoder,TextEncoder,URL,Blob,crypto:crypto.webcrypto,queueMicrotask,setInterval:()=>1,clearInterval(){},setTimeout,clearTimeout,backend});
 const mods=new Map();function load(name){const file=name.split('?')[0].split('/').pop();if(!mods.has(file)){const stub=file==='api.js'?'export const api=backend;':file==='web.js'||file==='native.js'?'export const platformCall=()=>{};export const nativeCall=()=>{};':null;let src=stub??fs.readFileSync(path.join(root,'js',file),'utf8');if(file==='institutional.js')src+='\nexport {N,btn,section,field,fields,table,publicationPanel,quickPermissionPanel,workTools318,salaryView};';mods.set(file,new vm.SourceTextModule(src,{context:ctx,identifier:file}));}return mods.get(file);}
 const inst=load('institutional.js');await inst.link(load);await inst.evaluate();const panel=inst.namespace.publicationPanel(catalog);
 assert(!walk(panel).some(x=>x.textContent==='Marks entry'));const level=input(panel,'Manage release');level.value='sub';level.onchange();const publication=input(panel,'Publication');publication.value='published';publication.onchange();assert(!walk(panel).some(x=>x.textContent==='Marks entry'));publication.value='unpublished';publication.onchange();
 const row=walk(panel).find(x=>x.className==='workflow-choice'&&walk(x).some(y=>y.textContent==='Marks entry'));
 assert(walk(row).some(x=>x.className==='workflow-parent'&&x.textContent.includes('Marks Management')));row.children[0].checked=true;row.children[0].onchange();
 await find(panel,'Review publish').onclick();assert(walk(panel).some(x=>x.textContent==='Required main modules (included automatically)'));await find(panel,'Confirm and publish').onclick();
 assert.equal(requests.at(-1).op,'releaseApply');assert.deepEqual(JSON.parse(JSON.stringify(requests.at(-1).ids)),['exam_marks']);publication.value='published';publication.onchange();assert(walk(panel).some(x=>x.textContent==='Marks entry'));level.value='main';level.onchange();assert(!walk(panel).some(x=>x.textContent==='Marks entry'));assert(walk(panel).some(x=>x.textContent==='Exam Management'));
 const quick=inst.namespace.quickPermissionPanel({users:[{id:'T1',role:'TEACHER'}],modules:catalog.map(x=>({...x,released:true}))},()=> 'T1',async()=>{});quick.setUser('T1',{});const quickRow=walk(quick.root).find(x=>x.className==='workflow-choice'&&walk(x).some(y=>y.textContent==='Marks entry'));quickRow.children[0].checked=true;quickRow.children[0].onchange();await find(quick.root,'Review view grants').onclick();await find(quick.root,'Confirm permissions').onclick();assert.equal(requests.at(-1).op,'grantBatchApply');assert.equal(requests.at(-1).userId,'T1');
 events.institutionaccess({detail:{role:'ADMIN',userId:'DEVELOPER',permissions:{developer:true,modules:{},capabilities:{}}}});const devHome=document.getElementById('developerHome');await find(devHome,'Admin mode').onclick();const account=input(devHome,'Preview account');assert(account);account.value='ADMIN';await account.onchange();assert(walk(devHome).some(x=>x.textContent==='Test Admin · ADMIN'));assert(walk(devHome).some(x=>x.textContent==='Visible portal destinations'));assert.equal(requests.at(-1).op,'developerPreview');
 const tools=new El('div');
 events.institutionaccess({detail:{role:'ADMIN',userId:'ADMIN',permissions:{modules:{arrival_rules:true,clock_review:true},capabilities:{arrival_rules:['view','settings'],clock_review:['view','update']}}}});
 inst.namespace.workTools318(tools,[['arrival_rules','Arrival rules'],['clock_review','Staff time review']]);
 const picker=input(tools,'Choose workflow');picker.value='arrival_rules';await picker.onchange();
 const who=input(tools,'Choose target');who.value='T1';await find(tools,'Save arrival rule').onclick();
 assert(requests.some(q=>q.op==='arrivalSave'&&q.cutoff==='09:00'&&q.target==='T1'));
 picker.value='clock_review';await picker.onchange();await find(tools,'Mark reviewed').onclick();
 assert(requests.some(q=>q.op==='reviewSave'&&q.reviewed&&q.id==='review1'));
 const salaries=new El('div');await inst.namespace.salaryView(salaries,'salary');const current=input(salaries,'Salary month').value;
 await find(salaries,'Previous month salary').onclick();const prior=requests.at(-1);
 assert.equal(prior.op,'salary');assert.equal(new Date(current+'-01').getUTCMonth(),(new Date(prior.month+'-01').getUTCMonth()+1)%12);
 assert(walk(salaries).some(e=>e.textContent==='Half-days'));
 console.log('PASS '+root+' arrival rules, exception review and previous-month salary controls');
 const studio=load('studio.js');await studio.link(load);await studio.evaluate();
 const root319=new El('div'),policyHost=new El('div');
 const labels={terminal:'Intelligence',finance:'Finance',campus:'Facilities',automation:'Briefings',transfer:'Exports'};
 const call319=async(op,data)=>{
  if(op==='policyInfo')return {policy:{plan:'Lifetime',stages:{},core:true,version:1},school:'Test school',effective:[],history:[],metrics:{},accounts:[]};
  if(op==='findRecords')return {items:[{id:'S001',name:'Found',cls:'Class 5',role:'STUDENT',rank:100}],source:'Directory',at:new Date().toISOString(),month:data.month};
  if(op==='ledger')return {types:['Expense'],items:[],students:[],totals:{Expense:0},session:'2026-27'};
  if(op==='caseList')return {types:['Room booking'],items:[],owners:[{id:'ADMIN',name:'Test'}],total:0};
  if(op==='scheduleList')return {state:'Active',time:'09:00',items:[],attempts:1};
  throw Error(op);
 };
 const api319=studio.namespace.studio319({...inst.namespace,uid:'ADMIN',call:call319,allowed:k=>!!labels[k],can:()=>true,access:{labels},schoolDate:()=> '2026-12-16',money:String});
 await api319.controls(policyHost,catalog);assert(find(policyHost,'Preview policy'));
 await api319.mount(root319);
 input(root319,'Search or ask · खोजें').value='S001';await find(root319,'Search').onclick();
 assert(find(root319,'Found · S001 · Class 5'));
 const select319=input(root319,'Choose a service');
 for(const [id,button] of [['finance','Post to ledger'],['automation','Save daily briefing'],['campus','Save record'],['transfer','Validate and preview']]){
  select319.value=id;await select319.onchange();assert(find(root319,button),id+' '+walk(root319).map(e=>e.textContent).join(' '));
 }
 console.log('PASS '+root+' release policy, search, finance, automation, booking and export renderers');
 const mail=load('email.js');await mail.link(load);await mail.evaluate();
 assert.equal(mail.namespace.mergeMail('Hi {{name}}',{name:'Alice'}),'Hi Alice');assert.equal(mail.namespace.normalizeMailRows([{To:'x@example.invalid'},{to:'x@example.invalid'}]).rows.length,1);assert.equal(mail.namespace.parseMailPaste('a@example.invalid\nb@example.invalid').length,2);assert.throws(()=>mail.namespace.parseMailPaste('a@example.invalid,b@example.invalid'),/headers/);const roles=mail.namespace.normalizeMailRows([{Main:'a@example.invalid',Type:'Main',Name:'A'},{Main:'b@example.invalid',Type:'CC'}]);assert.equal(roles.rows[0].cc,'b@example.invalid');
 const host=new El('div');const call=async(op,body)=>{if(op==='mailInfo')return {quota:100,sender:'sender@example.invalid',senderName:'School',aiConfigured:false};if(op==='mailSend'){sent.push(body);return {status:'SENT'};}if(op==='mailHistory')return [{recipient:'a***@example.invalid',status:'SENT',count:1}];throw Error(op);};
 const opts={call,can:()=>true,alive:()=>true,user:()=> 'ADMIN',status:()=>{},platformCall:async()=>{}};
 await mail.namespace.mountEmail(host,opts);
 input(host,'Paste email addresses or CSV with To, Name, CC, BCC headers').value='To,Name\na@example.invalid,Alice\nb@example.invalid,Bob';await find(host,'Use pasted recipients').onclick();
 input(host,'Subject').value='Notice {{name}}';input(host,'Subject').oninput();input(host,'Message (plain text)').value='Dear {{name}}';input(host,'Message (plain text)').oninput();input(host,'Preview individual recipient').value='1';input(host,'Preview individual recipient').onchange();assert(walk(host).some(x=>x.className==='mail-preview'&&x.textContent.includes('Dear Bob')));
 input(host,'I have authorization to contact these recipients').checked=true;input(host,'I have authorization to contact these recipients').onchange();await find(host,'Review and send campaign').onclick();
 assert.equal(sent.length,2);assert.equal(sent[0].subject,'Notice Alice');assert.equal(sent[1].body,'Dear Bob');assert.notEqual(sent[0].id,sent[1].id);
 assert(walk(host).some(x=>x.textContent==='2 / 2 processed · 2 sent · 0 require verification'));await find(host,'Load recent delivery history').onclick();assert(walk(host).some(x=>x.textContent==='a***@example.invalid'));
 const viewOnly=new El('div');await mail.namespace.mountEmail(viewOnly,{...opts,can:a=>a==='view'});assert(!find(viewOnly,'Review and send campaign'));
 console.log('PASS '+(root===base?'Web':'Android')+' renderer: select and preview publication dependencies, confirm selected modules, quick grants, developer account preview, personalized email previews, two synthetic sends, history and view-only controls');
}
(async()=>{await fixture(base);await fixture(native);})().catch(e=>{console.error(e);process.exitCode=1});
