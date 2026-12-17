'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const web=path.resolve(__dirname,'..'),native=path.resolve(web,'../android/app/src/main/assets/gurukul');
function fixture(){
 const nodes=[],elements=[],events={},storage=new Map(),nativeStore=new Map(),prefCalls=[];
 class Element{
  constructor(text='',value){this.nodeType=1;this.dataset={};this.attrs={};this.children=[];this.listeners={};this.value=value??text;this.textContent=text;elements.push(this);}
  set textContent(v){this.children=[{nodeType:3,nodeValue:String(v),parentElement:this,get textContent(){return this.nodeValue;}}];}
  get textContent(){return this.children.map(x=>x.nodeValue).join('');}
  get firstChild(){return this.children[0];}get childNodes(){return this.children;}
  closest(){return null;}hasAttribute(k){return k in this.attrs;}
  getAttribute(k){return this.attrs[k]??null;}setAttribute(k,v){this.attrs[k]=String(v);}
  addEventListener(k,fn){this.listeners[k]=fn;}
 }
 const label=new Element('Attendance'),opt=new Element('Present','Present'),picker=new Element('','en'),effectPicker=new Element('','auto'),field=new Element('');field.value='Name'; field.attrs.placeholder='Search';
 const body={},document={body,documentElement:{dataset:{},lang:'en'},createTreeWalker(){const list=elements.flatMap(e=>e.childNodes);let idx=0;return {nextNode:()=>list[idx++]||null};},
 querySelectorAll(q){if(q==='option:not([value])')return [opt];if(q==='[data-language-picker]')return [picker];if(q==='[data-effects-picker]')return [effectPicker];return elements.filter(x=>Object.keys(x.attrs).length);},
 addEventListener(k,fn,opts){events[k]={fn,opts};}};
 let clock=10000;
 const ctx=vm.createContext({document,NodeFilter:{SHOW_TEXT:4},Option:Element,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts?.detail;}},dispatchEvent(){},
 window:{GurukulNative:{uiPreference:k=>nativeStore.get(k),setUiPreference:(k,v)=>{prefCalls.push([k,v]);nativeStore.set(k,v);return true;}}},Date:{now:()=>clock},setTimeout});
 return {ctx,label,opt,picker,effectPicker,field,events,storage,nativeStore,Element,prefCalls,clock:x=>clock=x};
}
for(const root of [web,native]){
 const f=fixture();const run=name=>vm.runInContext(fs.readFileSync(path.join(root,'js',name),'utf8'),f.ctx);
 run('preferences.js');run('i18n.js');const i=f.ctx.GurukulI18n;
 assert.equal(f.opt.value,'Present');assert.equal(f.label.textContent,'Attendance');
 const data=new f.Element('Present'),dynamic=new f.Element(''),formOption=i.option('Absent','Absent');i.text(dynamic,'Student registration');
 f.picker.value='hi';f.picker.listeners.change();
 assert.equal(f.label.textContent,'उपस्थिति');assert.equal(f.opt.textContent,'उपस्थित');assert.equal(f.opt.value,'Present');assert.equal(f.field.value,'Name');
 assert.equal(f.field.getAttribute('placeholder'),'खोजें');assert.equal(data.textContent,'Present','record added after init must remain untouched');
 assert.equal(dynamic.textContent,'विद्यार्थी पंजीकरण');assert.equal(formOption.textContent,'अनुपस्थित');assert.equal(formOption.value,'Absent');
 assert.equal(i.source(f.label),'Attendance');assert.equal(f.ctx.document.documentElement.lang,'hi');
 i.setLanguage('en');assert.equal(f.opt.textContent,'Present');assert.equal(f.field.getAttribute('placeholder'),'Search');assert.equal(dynamic.textContent,'Student registration');
 assert.equal(f.ctx.GurukulPreferences.set('token','secret'),false);
 if(root===native){assert.equal(f.prefCalls.some(x=>x[0]==='language'&&x[1]==='hi'),true);assert.equal(f.storage.size,0);}
 else assert.equal(f.storage.get('gurukul.language'),'en');
 run('interaction.js');const m=f.ctx.GurukulMotion;
 assert.equal(f.events.scroll.opts.passive,true);assert.equal(f.events.scroll.opts.capture,true);
 f.events.scroll.fn();assert.equal(m.isScrolling(),true);f.clock(10901);assert.equal(m.isScrolling(),false);
 f.effectPicker.value='reduced';f.effectPicker.listeners.change();assert.equal(m.getEffects(),'reduced');
 assert.equal(f.ctx.document.documentElement.dataset.effects,'reduced');
}
console.log('PASS bilingual display round trip, canonical option values and user inputs unchanged, new records unmodified, native preference allowlist and passive scroll/idle detection (both clients)');
