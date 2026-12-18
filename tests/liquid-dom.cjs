// Component-level DOM events with a deliberately small synthetic DOM.
// Does not assert pixels, native touch handling or browser layout.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),native=path.resolve(root,'../android/app/src/main/assets/gurukul');
class Elem{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.handlers={};this.dataset={};this.hidden=false;this.disabled=false;this.required=false;this.multiple=false;this.isConnected=true;this.style={setProperty(k,v){this[k]=v;}};this.classList={add(){},remove(){}};this.nodeType=1;this.clientWidth=300;this.offsetWidth=90;this.offsetLeft=0;this.scrollLeft=0;this.selectedIndex=0;}
 setAttribute(k,v){this.attrs[k]=String(v)}getAttribute(k){return this.attrs[k]??null}removeAttribute(k){delete this.attrs[k]}hasAttribute(k){return k in this.attrs}
 get childElementCount(){return this.children.length}
 append(...args){for(const x of args){this.children.push(x);x.parent=this;}}
 prepend(x){this.children.unshift(x);x.parent=this;}
 remove(){this.parent.children=this.parent.children.filter(x=>x!==this);this.isConnected=false;}
 insertAdjacentElement(_,e){this.parent.append(e);}
 closest(){return null;}
 addEventListener(k,fn){(this.handlers[k]||=[]).push(fn);}
 removeEventListener(k,fn){this.handlers[k]=(this.handlers[k]||[]).filter(x=>x!==fn);}
 dispatchEvent(e){for(const f of this.handlers[e.type]||[])f(e);return true;}
 focus(){this.focused=true;}
 matches(){return false;}
 querySelector(){return null;}
 querySelectorAll(){return [];}
}
const event=(type,props={})=>({type,preventDefault(){this.prevented=true;},...props});
(async()=>{
 for(const dir of [root,native]){
  const body=new Elem('body'),select=new Elem('select');select.options=[{value:'',textContent:'All'},{value:'Present',textContent:'Present'},{value:'Absent',textContent:'Absent'}];body.append(select);
  let changes=0;select.addEventListener('change',()=>changes++);
  const observations=[];const ctx=vm.createContext({document:{body,createElement:t=>new Elem(t),getElementById:id=>id==='rollFilter'?select:null,querySelectorAll:()=>[],addEventListener(){}},addEventListener(){},queueMicrotask:fn=>fn(),MutationObserver:class{constructor(fn){this.fn=fn;observations.push(this)}observe(node){this.node=node}disconnect(){this.node=null}},Event:class{constructor(type,props){Object.assign(this,{type},props)}},Date});
  const m=new vm.SourceTextModule(fs.readFileSync(path.join(dir,'js/liquid-ui.js'),'utf8'),{context:ctx});await m.link(()=>{throw Error('Unexpected import')});await m.evaluate();
  const wrapper=body.children[1],track=wrapper.children[0],buttons=track.children.slice(1);
  assert.equal(buttons.length,3);assert.equal(select.getAttribute('aria-hidden'),'true');assert.equal(buttons[0].getAttribute('aria-checked'),'true');
  buttons[1].dispatchEvent(event('click'));assert.equal(select.selectedIndex,1);assert.equal(changes,1);assert.equal(track.style['--segment-index'],'1');
  buttons[1].dispatchEvent(event('click'));assert.equal(changes,1);
  buttons[1].dispatchEvent(event('keydown',{key:'ArrowRight'}));assert.equal(select.selectedIndex,2);assert.equal(changes,2);assert.equal(buttons[2].focused,true);
  track.dispatchEvent(event('pointerdown',{button:0,pointerId:1,clientX:200,clientY:20}));track.dispatchEvent(event('pointerup',{pointerId:1,clientX:150,clientY:120}));assert.equal(changes,2);
  track.dispatchEvent(event('pointerdown',{button:0,pointerId:2,clientX:200,clientY:20}));track.dispatchEvent(event('pointerup',{pointerId:2,clientX:100,clientY:22}));assert.equal(select.selectedIndex,1);assert.equal(changes,3);
  select.disabled=true;for(const o of observations.filter(o=>o.node===select))o.fn();assert.ok(buttons.every(b=>b.disabled));
  buttons[0].dispatchEvent(event('keydown',{key:'Home'}));assert.equal(changes,3);
  select.disabled=false;select.selectedIndex=0;select.dispatchEvent(event('change'));assert.equal(buttons[0].getAttribute('aria-checked'),'true');
  select.hidden=true;for(const o of observations.filter(o=>o.node===select))o.fn();assert.equal(wrapper.hidden,true);
 }
 console.log('PASS actual segmented component DOM initialization, one change per selection, no duplicate change, keyboard selection, drag, vertical scroll protection, disabled and hidden state synchronization (synthetic DOM; both clients)');
})().catch(e=>{console.error(e);process.exitCode=1;});
