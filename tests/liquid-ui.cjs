const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dirs=[path.resolve(__dirname,'..'),path.resolve(__dirname,'../../android/app/src/main/assets/gurukul')];
(async()=>{
 for(const dir of dirs){
  const code=fs.readFileSync(path.join(dir,'js/liquid-ui.js'),'utf8'),ctx=vm.createContext({});
  const m=new vm.SourceTextModule(code,{context:ctx});await m.link(()=>{throw Error('Unexpected import')});await m.evaluate();
  const {gestureChoice:g,keyboardChoice:k,scopedSearchRecords:search}=m.namespace;
  assert.equal(g(4,0,300,1,3),1);assert.equal(g(80,90,300,1,3),1);assert.equal(g(80,10,300,1,3),2);
  assert.equal(g(-80,5,300,1,3),0);assert.equal(g(300,0,300,2,3),2);assert.equal(g(-350,0,300,0,3),0);
  assert.equal(k('ArrowRight',2,3),0);assert.equal(k('ArrowLeft',0,3),2);assert.equal(k('Home',2,3),0);assert.equal(k('End',0,3),2);
  const snapshot={role:'TEACHER',studentList:[{id:'S001',name:'Student A',cls:'Class 4',phone:'secret'}],directory:{users:[{id:'T1',name:'Staff A',role:'TEACHER',phone:'secret'},{id:'S999',name:'Private student',role:'STUDENT'}]}};
  const match=(q,...v)=>v.join(' ').toLowerCase().includes(q.toLowerCase());
  assert.equal(search(snapshot,'', {students:true,staff:true},match).length,0);
  assert.equal(search(snapshot,'Student',{students:false,staff:true},match).length,0);
  const students=search(snapshot,'Student',{students:true,staff:false},match);assert.equal(students.length,1);assert.equal(students[0].id,'S001');assert.ok(!JSON.stringify(students).includes('secret'));
  assert.equal(search(snapshot,'Staff',{staff:true},match).length,0);
  snapshot.rosters={'Class 4':[{id:'S001',name:'Student A'}]};assert.equal(search(snapshot,'Class 4',{classes:false},match).length,0);assert.equal(search(snapshot,'Class 4',{classes:true},match)[0].kind,'class');assert.equal(search(snapshot,'Class 9',{classes:true},match).length,0);assert.ok(!JSON.stringify(search(snapshot,'Class 4',{classes:true},match)).includes('Student A'));
  snapshot.role='ADMIN';assert.equal(search(snapshot,'Staff',{staff:true},match)[0].id,'T1');assert.equal(search(snapshot,'Private',{staff:true},match).length,0);
  assert.equal(search(snapshot,'Staff',{staff:false},match).length,0);
  const html=fs.readFileSync(path.join(dir,'index.html'),'utf8'),nav=html.match(/<nav id="bottomNav"[\s\S]*?<\/nav>/)[0];
  assert.equal((nav.match(/<button /g)||[]).length,5);assert.ok(nav.includes('uxSearchOpen')&&nav.includes('uxActivityOpen'));
  const css=fs.readFileSync(path.join(dir,'css/liquid.css'),'utf8');assert.match(css,/@media screen\s*\{/);assert.ok(!css.includes('@media print'));assert.equal((css.match(/\{/g)||[]).length,(css.match(/\}/g)||[]).length);
  assert.match(css,/prefers-reduced-motion/);assert.match(css,/prefers-reduced-transparency/);assert.match(css,/html\.tv-mode #uxFab/);assert.match(css,/safe-area-inset-bottom/);
 }
 assert.equal(fs.readFileSync(path.join(dirs[0],'js/liquid-ui.js'),'utf8'),fs.readFileSync(path.join(dirs[1],'js/liquid-ui.js'),'utf8'));
 assert.equal(fs.readFileSync(path.join(dirs[0],'css/liquid.css'),'utf8'),fs.readFileSync(path.join(dirs[1],'css/liquid.css'),'utf8'));
 console.log('PASS segmented tap-direction bounds, vertical-scroll protection, keyboard navigation, scoped search and data minimization, five navigation destinations and reduced-effects CSS (both clients)');
})().catch(e=>{console.error(e);process.exitCode=1;});
