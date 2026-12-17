const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.resolve(__dirname,'../website/js/startup.js'),'utf8');
(async()=>{
 const m=new vm.SourceTextModule(src);await m.link(()=>{throw Error('Unexpected import')});await m.evaluate();
 const create=m.namespace.createSessionRestorer;
 let passed=0;const pass=n=>{passed++;console.log('PASS '+n)};
 function fixture(opts={}){
  let valid=opts.valid!==false,initial=opts.initial||null,network=opts.network||(()=>Promise.resolve({userId:'T1',snapshot:{rosters:{}}}));
  const events=[];
  const resume=create({
   hasSession:()=>valid,logout:()=>{events.push('logout');valid=false},
   consumeInitial:()=>{const u=initial;initial=null;return u;},
   fetchSession:()=>{events.push('fetch');return network();},
   seedSnapshot:()=>events.push('snapshot'),enter:async()=>events.push('enter'),
   ready:()=>events.push('ready'),loading:()=>events.push('loading'),failed:e=>events.push('failed:'+e.message)
  });
  return {resume,events,valid:()=>valid,setValid:v=>valid=v,setNetwork:f=>network=f};
 }
 let f=fixture({initial:{userId:'T1',snapshot:{}}});await f.resume();
 assert.deepEqual(f.events,['loading','snapshot','enter','ready']);pass('Prevalidated initial session enters portal without another server call');
 f=fixture();await f.resume();assert.deepEqual(f.events,['loading','fetch','snapshot','enter','ready']);pass('Page recreation restores saved token before portal opens');
 f=fixture({valid:false});await f.resume();assert.deepEqual(f.events,['logout']);pass('No valid token requires login');
 f=fixture({network:()=>Promise.reject(Error('Offline'))});await f.resume();assert.deepEqual(f.events,['loading','fetch','failed:Offline']);assert.equal(f.valid(),true);pass('Offline restore keeps token and does not open portal');
 f.setNetwork(()=>Promise.resolve({userId:'T1',snapshot:{}}));await f.resume();assert.deepEqual(f.events.slice(-4),['fetch','snapshot','enter','ready']);pass('Retry restores without entering credentials');
 f=fixture();f.setNetwork(()=>{f.setValid(false);return Promise.reject(Error('Session expired'));});await f.resume();assert.equal(f.events.at(-1),'logout');assert.ok(!f.events.includes('enter'));pass('Server invalidation requires login and never exposes portal');
 let finish;f=fixture({network:()=>new Promise(r=>finish=r)});const p=f.resume();await f.resume();assert.equal(f.events.filter(x=>x==='fetch').length,1);finish({snapshot:{}});await p;assert.equal(f.events.filter(x=>x==='enter').length,1);pass('Rapid retry cannot start another restore or dashboard');
 f=fixture({network:()=>Promise.resolve({userId:'T1',role:'TEACHER'})});await f.resume();assert.deepEqual(f.events,['loading','fetch','enter','ready']);pass('Lightweight session without snapshot opens the portal before directory sync');
 console.log(passed+' startup cases passed');
})().catch(e=>{console.error(e);process.exitCode=1});
