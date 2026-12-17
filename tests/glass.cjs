// DOM-event and theme preference contract (no real browser or rendering).
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..'),native=path.join(root,'../android/app/src/main/assets/gurukul');
for(const dir of [root,native]){
 const events={},store=new Map([['gurukul.appearance','dark']]),pickers=[{},{}],doc={documentElement:{dataset:{}},querySelectorAll:()=>pickers,addEventListener:(k,f)=>events[k]=f};
 pickers.forEach(x=>x.addEventListener=(k,f)=>x[k]=f);
 vm.runInNewContext(fs.readFileSync(path.join(dir,'js/appearance.js'),'utf8'),{document:doc,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}});
 assert.equal(doc.documentElement.dataset.appearance,'dark');events.DOMContentLoaded();assert.equal(pickers[0].value,'dark');
 pickers[0].value='light';pickers[0].change();assert.equal(pickers[1].value,'light');assert.equal(store.get('gurukul.appearance'),'light');
 pickers[1].value='system';pickers[1].change();assert.equal(doc.documentElement.dataset.appearance,undefined);assert.equal(pickers[0].value,'system');
 const html=fs.readFileSync(path.join(dir,'index.html'),'utf8'),css=fs.readFileSync(path.join(dir,'css/glass.css'),'utf8');
 assert.ok(html.includes('id="glassModulesOpen"')&&html.includes('id="glassProfileOpen"'));assert.match(css,/@media screen\s*\{/);assert.ok(!css.includes('@media print'));assert.match(css,/prefers-reduced-motion/);assert.match(css,/prefers-reduced-transparency/);assert.match(css,/safe-area-inset-bottom/);assert.match(css,/@supports/);
 const listeners={},nodes=new Map();function element(id){if(!nodes.has(id))nodes.set(id,{dataset:{},textContent:'',hidden:false,showModal(){this.open=true;},close(){this.open=false;},click(){this.clicked=true;}});return nodes.get(id);}
 const mine=element('mine'),cls=element('class'),home=element('home'),reports=element('reports');for(const n of [mine,cls,home,reports])n.dataset.tab=[...nodes].find(x=>x[1]===n)[0];
 const mock={document:{getElementById:element,querySelector:q=>q.includes('=mine')?mine:cls,querySelectorAll:()=>[home,mine,cls,reports].filter(x=>!x.hidden)},addEventListener:(k,f)=>listeners[k]=f,requestHealth:()=>[]};
 vm.runInNewContext(fs.readFileSync(path.join(dir,'js/glass.js'),'utf8').replace(/^import[^\n]+\n/,''),mock);
 listeners.navigationaccess({detail:{home:true,mine:true,class:true,reports:true}});assert.equal(mine.hidden,false);assert.equal(cls.hidden,true);
 listeners.sectionchange({detail:'class'});assert.equal(mine.hidden,true);assert.equal(cls.hidden,false);
 listeners.navigationaccess({detail:{home:true,mine:false,class:false,reports:false}});assert.equal(mine.hidden,true);assert.equal(cls.hidden,true);
 listeners.institutionaccess({detail:{role:'TEACHER',permissions:{modules:{settings:true}}}});assert.equal(element('glassHealth').hidden,true);
 listeners.institutionaccess({detail:{role:'ADMIN',permissions:{modules:{settings:true}}}});assert.equal(element('glassHealth').hidden,false);
 element('glassProfileOpen').onclick();assert.ok(element('m-glass-profile').open);element('glassProfileLogout').onclick();assert.ok(element('logout').clicked);
}
console.log('PASS Web and Android appearance persistence, system reset, role-aware capsule, profile actions, admin-only local diagnostics, screen-only fallbacks (synthetic DOM)');
