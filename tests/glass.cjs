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
 const listeners={},nodes=new Map(),observers=[];
 function element(id){if(!nodes.has(id))nodes.set(id,{dataset:{},attrs:{},textContent:'',hidden:false,style:{setProperty(k,v){this[k]=v;}},addEventListener(k,f){this[k+'Event']=f;},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},showModal(){this.open=true;observers.forEach(o=>{if(o.node===this)o.fn();});},close(){this.open=false;this.closeEvent?.();observers.forEach(o=>{if(o.node===this)o.fn();});},click(){this.clicked=true;}});return nodes.get(id);}
 const home=element('home'),nav=element('bottomNav');nav.querySelector=()=>home;
 const ids=['home','glassModulesOpen','uxSearchOpen','uxActivityOpen','glassProfileOpen'];
 const mock={document:{getElementById:element},addEventListener:(k,f)=>listeners[k]=f,requestHealth:()=>[],isBusy:()=>false,installNavigationGesture:()=>({cancel(){}}),MutationObserver:class{constructor(fn){this.fn=fn;observers.push(this);}observe(node){this.node=node;}}};
 vm.runInNewContext(fs.readFileSync(path.join(dir,'js/glass.js'),'utf8').replace(/^import[^\n]+\n/gm,''),mock);
 listeners.navigationaccess({detail:{home:true,mine:true,class:true,reports:true}});assert.equal(ids.filter(id=>!element(id).hidden).length,5);assert.equal(nav.style['--liquid-index'],'0');assert.equal(home.attrs['aria-current'],'page');
 listeners.sectionchange({detail:'class'});assert.equal(nav.style['--liquid-index'],'1');assert.equal(element('glassModulesOpen').dataset.active,'true');
 element('m-ux-search').showModal();assert.equal(nav.style['--liquid-index'],'2');element('m-ux-search').close();assert.equal(nav.style['--liquid-index'],'1');
 element('m-ux-activity').showModal();assert.equal(nav.style['--liquid-index'],'3');element('m-ux-activity').close();
 listeners.navigationaccess({detail:{home:false,tv:true}});assert.ok(ids.every(id=>element(id).hidden));
 listeners.navigationaccess({detail:{home:true,mine:false,class:false,reports:false}});assert.ok(ids.every(id=>!element(id).hidden));
 listeners.institutionaccess({detail:{role:'TEACHER',permissions:{modules:{settings:true}}}});assert.equal(element('glassHealth').hidden,true);
 listeners.institutionaccess({detail:{role:'ADMIN',permissions:{modules:{settings:true}}}});assert.equal(element('glassHealth').hidden,false);
 element('glassProfileOpen').onclick();assert.ok(element('m-glass-profile').open);element('glassProfileLogout').onclick();assert.ok(element('logout').clicked);
}
console.log('PASS Web and Android appearance persistence, system reset, five-destination capsule, display-only restriction, profile actions, admin-only local diagnostics, screen-only fallbacks (synthetic DOM)');
