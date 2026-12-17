/* Actual request gate and report lifecycle on both asset trees, synthetic timers,
   platform I/O and DOM. No live records, network, or physical WebView implied. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const roots=[path.resolve(__dirname,'..'),path.resolve(__dirname,'../../android/app/src/main/assets/gurukul')];
const tick=()=>new Promise(r=>setImmediate(r));
class El {
 constructor(){this.style={};this.children=[];this.inert=false;this.hidden=false;this.disabled=false;this.textContent='';}
 setAttribute(){} append(...nodes){for(const n of nodes){n.remove();this.children.push(n);n.parentNode=this;}}
 remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(x=>x!==this);this.parentNode=null;}}
 replaceChildren(...nodes){for(const n of this.children)n.parentNode=null;this.children=[];this.append(...nodes);}
 querySelectorAll(sel){return sel==='.report-avatar'?this.avatars||[]:[];}
}
async function fixture(root){
 const handlers={},events={},body=new El(),main=new El(),dialog=new El();body.append(main,dialog);let opened=[],observer,apiCalls=[],pending=[];
 const ctx=vm.createContext({console,Date,Intl,setTimeout,clearTimeout,setInterval:()=>0,structuredClone,CustomEvent:class{constructor(type,p){this.type=type;this.detail=p.detail}},dispatchEvent(){},addEventListener(n,f){(events[n]??=[]).push(f)},navigator:{onLine:true},MutationObserver:class{constructor(f){observer=f}observe(){}disconnect(){observer=null}},
 document:{body,hidden:false,getElementById(){return null},querySelectorAll(){return opened},createElement:()=>new El(),addEventListener(n,f){(handlers[n]??=[]).push(f)}},transport(action,body){apiCalls.push({action,body});return new Promise((resolve,reject)=>pending.push({resolve,reject}));}});
 const stubs="export const hasSession=()=>true,isSessionValidated=()=>true,logout=()=>{},nativeCall=(method,args)=>transport(args[0],JSON.parse(args[1])),platformCall=nativeCall;";
 const api=new vm.SourceTextModule(fs.readFileSync(path.join(root,'js/api.js'),'utf8'),{context:ctx});await api.link(()=>new vm.SourceTextModule(stubs,{context:ctx}));await api.evaluate();
 const a=api.namespace;
 function event(n,{key='',interactive=false,trusted=true}={}){let stopped=false,prevented=false;for(const f of handlers[n]||[])f({type:n,key,isTrusted:trusted,target:{closest:()=>interactive?{}:null},stopImmediatePropagation(){stopped=true},preventDefault(){prevented=true}});return {prevented,stopped};}
 a.busy();a.busy();assert.equal(main.inert,false);assert.equal(body.children.filter(e=>e.id==='requestLoading').length,1);
 for(const n of ['pointerdown','pointermove','touchstart','touchmove','wheel','scroll'])assert.equal(event(n).prevented,false,n);
 assert.equal(event('keydown',{key:'PageDown'}).prevented,false);
 for(const n of ['click','submit','beforeinput','change'])assert.deepEqual(event(n),{prevented:true,stopped:true},n);
 assert.equal(event('keydown',{key:'Enter',interactive:true}).prevented,true);
 opened=[dialog];observer();assert.equal(dialog.children.filter(e=>e.id==='requestLoading').length,1);opened=[];observer();assert.equal(dialog.children.length,0);
 a.idle();assert.equal(a.isBusy(),true);a.idle();assert.equal(a.isBusy(),false);assert.equal(event('click').prevented,false);assert.equal(body.children.filter(e=>e.id==='requestLoading').length,0);
 const error=a.api('studentDetail',{userId:'S001'});await tick();pending.shift().reject(Error('Network failure'));await assert.rejects(error,/Network failure/);assert.equal(a.isBusy(),false);
 const report=a.api('report',{userId:'S001'},{silent:true,fresh:true});await tick();assert.equal(a.isBusy(),false);assert.equal(event('click').prevented,false);pending.shift().resolve({days:[]});await report;
 console.log('PASS '+path.basename(root)+': foreground scroll gestures not intercepted; click/write lock, nested cleanup, dialog move, failure recovery, non-blocking report read');
 const before=apiCalls.length;
 const fresh1=a.api('people',{role:'TEACHER'},{fresh:true}),fresh2=a.api('people',{role:'TEACHER'},{fresh:true});
 await tick();assert.equal(apiCalls.length-before,1);assert.equal(pending.length,1);
 pending.shift().resolve({users:[{id:'T1'}],classes:[]});const [one,two]=await Promise.all([fresh1,fresh2]);
 assert.deepEqual(one,two);one.users[0].id='changed';assert.equal(two.users[0].id,'T1');
 const fresh3=a.api('people',{role:'TEACHER'},{fresh:true});await tick();assert.equal(apiCalls.length-before,2);pending.shift().resolve({users:[],classes:[]});await fresh3;
 const first=a.api('people',{role:'TEACHER'},{fresh:true}),different=a.api('people',{role:'EMPLOYEE'},{fresh:true});await tick();assert.equal(pending.length,2);
 pending.shift().resolve({users:[],classes:[]});pending.shift().resolve({users:[],classes:[]});await Promise.all([first,different]);
 console.log('PASS '+path.basename(root)+': two identical fresh reads use one transport; independent copies; later refresh and different filters remain fresh');
 
 const helper=new vm.SourceTextModule(fs.readFileSync(path.join(root,'js/report-view.js'),'utf8'),{context:ctx});await helper.link(()=>{throw Error('unexpected import')});await helper.evaluate();
 const {createReportView,reportPhoto}=helper.namespace;
 const states=[],view=createReportView({timeout:30,onState:s=>states.push(s)});
 let late,paint=0;const old=view.load(async valid=>{await new Promise(r=>late=r);if(valid())paint++;return 'old';});await tick();assert.equal(view.busy(),true);assert.equal(await view.load(()=>{throw Error('duplicate') }),null);
 view.cancel();assert.equal(await old,null);assert.equal(view.busy(),false);assert.equal(await view.load(()=>42),42);late();await tick();assert.equal(paint,0);
 await assert.rejects(view.load(()=>new Promise(()=>{})),/too long/);assert.equal(view.busy(),false);
 await assert.rejects(view.load(()=>Promise.reject(Error('Server denied'))),/denied/);assert.equal(view.busy(),false);assert.equal(await view.load(()=>7),7);assert.equal(states.at(-1),false);
 let loaded=0;const image=await reportPhoto(['bad','good','unused'],{budget:100,makeImage:()=>({set src(v){loaded++;queueMicrotask(()=>{if(v==='bad')this.onerror?.();else this.onload?.();});}})});assert(image);assert.equal(loaded,2);
 loaded=0;const missing=await reportPhoto(['hang','unused'],{budget:15,makeImage:()=>({set src(v){loaded++;}})});assert.equal(missing,null);assert.equal(loaded,1);
 console.log('PASS '+path.basename(root)+': report duplicate guard, cancel, stale late-response rejection, timeout, failure recovery, one photo selection with total timeout');
 // Confirm actual view integrates the controller and no longer waits for optional preview photos.
 const app=fs.readFileSync(path.join(root,'js/app.js'),'utf8'),css=fs.readFileSync(path.join(root,'css/styles.css'),'utf8');
 assert.match(app,/api\('report', request,\{fresh:true,silent:!official\}\)/);
 assert.match(app,/if\(official\)await photo/);assert.match(app,/officialPrint:true/);assert.match(app,/revision!==reportRevision\|\|key!==reportKey\(\)/);
 assert.match(css,/#requestLoading\{position:fixed!important[^\n]+pointer-events:none!important/);
 assert.match(css,/#requestLoading\{position:fixed!important;inset:50% auto auto 50%!important;transform:translate\(-50%,-50%\)/);
 assert.match(css,/#reportLoading\{position:fixed;inset:50% auto auto 50%;transform:translate\(-50%,-50%\)[^\n]+pointer-events:none/);
 assert.match(css,/#reportLoading #reportCancel\{pointer-events:auto/);
 assert.match(app,/\$\('reportLoading'\)\.hidden=!loading\|\|printingReport/);
 assert.match(fs.readFileSync(path.join(root,'index.html'),'utf8'),/id="reportLoading" hidden/);
 console.log('PASS '+path.basename(root)+': centered single foreground/report panels retain scroll pass-through and report cancellation');
 assert.match(css,/#sheet\{overflow:visible;max-width:100%;touch-action:pan-y\}/);
}
const watchdog=setTimeout(()=>{console.error('Test timed out');process.exit(1)},10000);
(async()=>{for(const root of roots)await fixture(root);console.log('Scroll/report recovery verification passed (VM contract, not physical rendering).');})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>clearTimeout(watchdog));
