// Exercise actual selector and TV renderer against a lightweight DOM. No live school records.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
class El {
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.attrs={};this.hidden=false;this.disabled=false;this.checked=false;this._value='';this.textContent='';this.classList={add(){},remove(){},toggle(){}};this.clientWidth=1920;this.clientHeight=1080;}
 append(...a){this.children.push(...a);}replaceChildren(...a){this.children=[];this.append(...a);}
 get options(){return this.children.filter(c=>c instanceof Opt);}get selectedOptions(){return this.options.filter(o=>o.selected);}
 get value(){return this.tagName==='select'?this.selectedOptions[0]?.value??'':this._value;}
 set value(v){if(this.tagName==='select')for(const o of this.options)o.selected=o.value===String(v??'');else this._value=String(v??'');}
 setAttribute(k,v){this.attrs[k]=v;}addEventListener(){}querySelector(q){return this[q]??=new El('div');}
}
class Opt{constructor(text,value){this.text=String(text);this.value=String(value);this.selected=false;}}
const base=path.resolve(__dirname,'..'),native=path.join(base,'../android/app/src/main/assets/gurukul');
function walk(e){return [e,...(e.children||[]).flatMap(walk)];}
const find=(e,t)=>walk(e).find(x=>x.tagName==='label'&&x.textContent===t)?.children[0];
const flush=()=>new Promise(r=>setImmediate(r));
async function fixture(root){
 const nodes=new Map(),events={},requests=[],pending=new Map(),document={hidden:false,documentElement:new El('html'),getElementById(id){if(!nodes.has(id))nodes.set(id,new El('div'));return nodes.get(id);},createElement:t=>new El(t),querySelectorAll:()=>[],addEventListener:(k,f)=>events[k]=f};
 const who=[{id:'TV1',name:'Display A',role:'EMPLOYEE',active:true},{id:'T2',name:'Teacher B',role:'TEACHER',active:true}],targets=[{id:'S1',name:'Student A',role:'STUDENT',active:true},{id:'S2',name:'Student B',role:'STUDENT',active:true}];
 let deny=false,networkFail=false,logoutCount=0;const fmt=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});const parts=Object.fromEntries(fmt.formatToParts(new Date()).map(p=>[p.type,p.value]));const state={Present:2,Absent:1,Pending:1,Leave:1,'Half-Day':1,'Comp-off':0,Holiday:0,'Week Off':0,Conflict:0,late:0};
 const empty=Object.fromEntries(Object.keys(state).map(k=>[k,0])),students=Object.fromEntries(Object.entries(state).map(([k,v])=>[k,v*18])),teachers={...empty,Present:1},employees={...empty,Pending:1},counts=Object.fromEntries(Object.keys(state).map(k=>[k,students[k]+teachers[k]+employees[k]]));
 const data={date:parts.year+'-'+parts.month+'-'+parts.day,time:'09:00 AM',scope:'institution',counts:{students:108,teachers:1,employees:1,...counts},breakdown:{students,teachers,employees},staffFlow:{teachers:{open:1,closed:0,missing:0},employees:{open:0,closed:0,missing:0}},groups:[...Array.from({length:18},(_,i)=>({name:'Class '+(i+1),people:6,...state})),{name:'Empty class',people:0,...empty}]};
 const backend=async(action,q)=>{requests.push(q);if(q.op==='grantUsers')return {users:who,targets,modules:[{id:'tv_display',name:'TV Analytical Dashboard',isNew:true,released:true}]};if(q.op==='grantGet'){if(requests.some(r=>r.op==='grantSave'))return {tv_display:{enabled:true,scope:'selected',selected:['S1'],actions:['view'],displayOnly:true}};return new Promise(r=>pending.set(q.userId,r));}if(q.op==='grantSave')return {saved:true};if(q.op==='tvSummary'){if(deny)throw Error('TV Analytical Dashboard is not released or permission is denied');if(networkFail)throw Error('Network unavailable');return data;}throw Error(q.op);};
 const ctx=vm.createContext({document,window:{addEventListener(){}},navigator:{},Option:Opt,Node:El,console,confirm:()=>true,addEventListener:(k,f)=>events[k]=f,dispatchEvent(){},CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail;}},Date,Intl,queueMicrotask,setInterval:()=>1,clearInterval(){},setTimeout,clearTimeout,backend,logout:()=>logoutCount++});
 const mods=new Map();function load(name){const file=name.split('?')[0].split('/').pop();if(!mods.has(file)){const stub=file==='api.js'?'export const api=backend;':file==='web.js'||file==='native.js'?'export const platformCall=()=>{};export const nativeCall=()=>{};export const logout=globalThis.logout;':null;let src=stub??fs.readFileSync(path.join(root,'js',file),'utf8');if(file==='institutional.js')src+='\nexport {permissions,selectedUserChoices,chooser};';mods.set(file,new vm.SourceTextModule(src,{context:ctx,identifier:file}));}return mods.get(file);}
 let m=load('institutional.js');await m.link(load);await m.evaluate();await m.namespace.permissions();
 const rootNode=document.getElementById('ins-permissions').querySelector('.ins-content'),person=find(rootNode,'Selected user'),module=find(rootNode,'Module'),scope=find(rootNode,'Data scope');
 assert.equal(person.value,'');assert.equal(module.disabled,true);person.value='TV1';const older=person.onchange();person.value='T2';const newer=person.onchange();pending.get('T2')({});await newer;pending.get('TV1')({tv_display:{enabled:false,scope:'own',actions:[]}});await older;
 module.value='tv_display';module.onchange();assert.equal(module.disabled,false);assert.equal(find(rootNode,'Display-only account').checked,true);assert.equal(scope.value,'institution');
 find(rootNode,'Enable module').checked=true;find(rootNode,'Enable module').onchange();scope.value='selected';scope.onchange();
 const row=walk(rootNode).find(e=>e.className==='ins-choice-row'),checkbox=row.children[0];checkbox.checked=true;checkbox.onchange();const save=walk(rootNode).find(e=>e.tagName==='button'&&e.textContent==='Save individual module permission');await save.onclick();
 const q=requests.find(q=>q.op==='grantSave');assert.equal(q.userId,'T2');assert.equal(q.module,'tv_display');assert.equal(q.displayOnly,true);assert.deepEqual(JSON.parse(JSON.stringify(q.selected)),['S1']);assert.deepEqual(JSON.parse(JSON.stringify(q.actions)),['view']);
 const direct=m.namespace.selectedUserChoices(targets);direct.set(['S2','S1','bad']);assert.deepEqual(JSON.parse(JSON.stringify(direct.v())),['S2','S1']);direct.disable(true);assert.equal(walk(direct.l).find(e=>e.className==='ins-choice-row').children[0].disabled,true);
 console.log('PASS '+root.split('/').at(-1)+' actual permission dropdown, stale user grant rejection, scope checklist IDs, view-only action and disabled controls');
 m=load('tv-display.js');await m.link(load);await m.evaluate();
 const el=id=>document.getElementById(id);
 events.institutionaccess({detail:{permissions:{modules:{tv_display:true},displayOnly:true}}});events.sectionchange({detail:'tv'});await flush();
 assert.equal(el('tvContent').hidden,false);assert.equal(el('tvOverview').children.length,4);assert.equal(el('tvClasses').children.length,19);assert.equal(el('tvExit').hidden,true);assert.match(el('tvClassCount').textContent,/19 classes · Whole institution/);assert.equal(el('tvLegend').children.length,6);assert.equal(el('tvClasses').children.at(-1).children[0].children[1].textContent,'0 · —');
 const v=m.namespace.displayValues(state);assert.equal(v.leave,2);assert.equal(m.namespace.attendanceRate(2,6),33);assert.equal(m.namespace.attendanceRate(0,0),null);assert.match(m.namespace.chartFill(v,6),/^conic-gradient/);assert.match(m.namespace.chartFill(empty,0),/^linear-gradient/);assert(m.namespace.valid(data));assert(!m.namespace.valid({...data,counts:{...data.counts,Present:0}}));assert(!m.namespace.valid({...data,groups:data.groups.slice(1)}));
 for(const [w,h] of [[1860,560],[1240,365],[680,260],[370,320]])for(const count of [1,9,19,30,40]){const g=m.namespace.gridLayout(count,w,h);assert(g.cols*g.rows>=count);assert(g.cellW>0&&g.cellH>0);assert(g.font>=7);}
 data.scope='restricted';await el('tvRefresh').onclick();assert.match(el('tvClassCount').textContent,/Authorized scope/);assert.equal(el('tvOverview').children[0].children[0].children[0].textContent,'Authorized total');assert.equal(el('tvClasses').children.length,19);
 networkFail=true;await el('tvRefresh').onclick();assert.equal(el('tvContent').hidden,false);assert.equal(el('tvStatus').dataset.kind,'warning');assert.match(el('tvStatus').textContent,/Last verified data/);assert.equal(el('tvRefresh').disabled,false);networkFail=false;await el('tvRefresh').onclick();assert.equal(el('tvStatus').dataset.kind,'live');
 deny=true;await el('tvRefresh').onclick();assert.equal(el('tvContent').hidden,true);assert.equal(el('tvOverview').children.length,0);assert.equal(el('tvStatus').dataset.kind,'warning');assert.equal(el('tvExit').hidden,true);
 el('tvLogout').onclick();assert.equal(logoutCount,1);
 console.log('PASS '+root.split('/').at(-1)+' fixed TV aggregate rendering, all-class single screen, mathematical layout, charts, scope, payload integrity, count grouping, permission-denial data clearing, and dedicated sign-out');
}
(async()=>{await fixture(base);await fixture(native);})().catch(e=>{console.error(e);process.exitCode=1;});
