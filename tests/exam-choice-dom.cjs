// Lightweight DOM contract test of the actual renderer functions, with no live API.
// Real Chromium acceptance remains separate.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
class El{
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.style={};this.listeners={};this.hidden=false;this.disabled=false;this._value='';this.textContent='';this.classList={add(){},toggle(){}};}
 setAttribute(k,v){this.attrs[k]=v;}
 append(...xs){this.children.push(...xs);for(const x of xs)if(x&&typeof x==='object')x.parent=this;}
 replaceChildren(...xs){this.children=[];this.append(...xs);}
 get options(){return this.children.filter(x=>x instanceof Opt);}
 get selectedOptions(){return this.options.filter(x=>x.selected);}
 get value(){return this.tagName==='select'?(this.selectedOptions[0]?.value??''):this._value;}
 set value(v){v=String(v??'');if(this.tagName==='select'){for(const o of this.options)o.selected=o.value===v;}else this._value=v;}
 addEventListener(n,f){(this.listeners[n]??=[]).push(f);}
 dispatchEvent(e){for(const f of this.listeners[e.type]||[])f(e);this['on'+e.type]?.(e);}
 checkValidity(){return true;}
 focus(){}
}
class Opt{constructor(text,value){this.text=String(text);this.value=String(value);this.selected=false;}}
const dir=path.resolve(__dirname,'../js'),elements=new Map(),document={getElementById(id){if(!elements.has(id))elements.set(id,new El('div'));return elements.get(id);},createElement(tag){return new El(tag);},addEventListener(){},querySelectorAll(){return [];}};
const ctx=vm.createContext({document,window:{confirm:()=>true},Option:Opt,Event:class{constructor(type){this.type=type;}},Node:El,addEventListener(){},console,Date,Map,Set,Promise,Number,Array,Object,Math,String,Error});
const stubs={'api.js':'export const api=()=>{throw Error("Unexpected API request")};export const withBusy=async f=>f();','web.js':'export const platformCall=()=>{};','spreadsheet.js':'export const parseDelimited=()=>[];export const readWorkbook=()=>[];'};
(async()=>{
 const src=fs.readFileSync(path.join(dir,'academic-exam.js'),'utf8')+'\nexport {checkedDropdown, choiceControl, marksControl, form};';
 const m=new vm.SourceTextModule(src,{context:ctx,identifier:'academic-exam.js'});
 await m.link(spec=>{const file=spec.split('?')[0].split('/').pop();return new vm.SourceTextModule(stubs[file]??fs.readFileSync(path.join(dir,file),'utf8'),{context:ctx});});await m.evaluate();
 const {checkedDropdown,choiceControl,marksControl,form}=m.namespace;
 const eq=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),b);
 const items=[{value:'*',label:'All'},{value:'A',label:'Section A'},{value:'B',label:'Section B'}];
 const multi=checkedDropdown('Section',items,['A'],{exclusiveAll:true});const root=multi.wrap.children[1],panel=root.children[1],list=panel.children[2],rows=list.children;
 eq(multi.native.selectedOptions.map(o=>o.value),['A']);rows[0].children[0].checked=true;rows[0].children[0].onchange();eq(multi.native.selectedOptions.map(o=>o.value),['*']);rows[2].children[0].checked=true;rows[2].children[0].onchange();eq(multi.native.selectedOptions.map(o=>o.value),['B']);console.log('PASS Actual checklist selection: explicit all is exclusive, individual checkboxes mirror selected values');
 const building=checkedDropdown('Students',[{value:'1',label:'One'},{value:'2',label:'Two'},{value:'3',label:'Three'}],[],{max:2});building.wrap.children[1].children[1].children[1].children[0].onclick();eq(building.native.selectedOptions.map(o=>o.value),['1','2']);building.wrap.children[1].children[1].children[1].children[1].onclick();eq(building.native.selectedOptions.map(o=>o.value),[]);console.log('PASS Actual select-visible and clear actions respect maximum batch size');
 const ch=choiceControl({label:'Exam',options:[{value:'Annual',label:'Annual'}],value:'Annual'});assert.equal(ch.select.read(),'Annual');ch.select.write('Custom term');assert.equal(ch.select.read(),'Custom term');assert.equal(ch.wrap.children[1].hidden,false);ch.select.write('Annual');assert.equal(ch.wrap.children[1].hidden,true);console.log('PASS Actual custom option reveals input, switching back clears it');
 const whole=marksControl({max:50,decimals:0},{name:'Test'});whole.set(0);assert.equal(whole.get(),'0');whole.set(50);assert.equal(whole.get(),'50');whole.disable(true);assert.equal(whole.disabled(),true);
 const decimal=marksControl({max:50,decimals:2},{name:'Test'});decimal.set(49.75);assert.equal(decimal.get(),'49.75');assert.equal(decimal.valid(),true);decimal.element.children[0].value='50';assert.equal(decimal.valid(),false);decimal.set('');assert.equal(decimal.get(),'');console.log('PASS Actual whole-mark and split-decimal selections, zero, maximum and invalid fraction checks');
 const c=new El('div');let actual;const f=form(c,[{key:'role',label:'Role',type:'select',value:'TEACHER',options:[{value:'TEACHER',label:'Teacher'}]},{key:'actions',label:'Features',type:'multi',value:['marks.enter'],options:[{value:'marks.enter',label:'Enter marks'}]},{key:'reason',label:'Reason',type:'choice',value:'Review',options:[{value:'Review',label:'Review'}]}],async o=>{actual=o;});f.form.onsubmit({preventDefault(){}});await new Promise(r=>setImmediate(r));eq(actual,{role:'TEACHER',actions:['marks.enter'],reason:'Review'});assert.equal(f.save.disabled,false);console.log('PASS Actual form sends selected values and re-enables submission');
 console.log('5 actual renderer DOM-contract cases passed (not physical browser layout).');
})().catch(e=>{console.error(e);process.exitCode=1});
