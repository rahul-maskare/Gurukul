'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const roots=[path.resolve(__dirname,'..'),path.resolve(__dirname,'../../android/app/src/main/assets/gurukul')];
(async()=>{
 for(const root of roots){
  const code=fs.readFileSync(path.join(root,'js/navigation-gesture.js'),'utf8'),globalHandlers={};
  const context=vm.createContext({addEventListener:(type,fn)=>globalHandlers[type]=fn});
  const m=new vm.SourceTextModule(code,{context});await m.link(()=>{throw Error('Unexpected import');});await m.evaluate();
  const {navigationGeometry,navigationPreview,installNavigationGesture}=m.namespace;
  assert.equal(navigationPreview([10,20,40],30),1.5);
  assert.equal(navigationPreview([10,20,40],-100),0);
  assert.equal(navigationPreview([10,20,40],1000),2);
  function fixture(vertical=false){
   const handlers={},style={},state={allowed:true,busy:false},selected=[];
   let capture=null;
   const buttons=Array.from({length:5},(_,i)=>({dataset:{active:String(i===0)},hidden:false,disabled:false,getBoundingClientRect:()=>({left:vertical?10:10+80*i,top:vertical?10+58*i:10,width:vertical?160:75,height:54})}));
   const nav={dataset:{},hidden:false,style:{setProperty:(k,v)=>style[k]=v,removeProperty:k=>delete style[k]},addEventListener:(type,fn)=>handlers[type]=fn,
    setPointerCapture:id=>capture=id,hasPointerCapture:id=>capture===id,releasePointerCapture:()=>{capture=null;}};
   const installed=installNavigationGesture(nav,buttons,{canStart:()=>state.allowed&&!state.busy,select:b=>{const i=buttons.indexOf(b);selected.push(i);buttons.forEach((b,j)=>b.dataset.active=String(j===i));}});
   const fire=(type,x,y,extra={})=>{const e={pointerId:1,isPrimary:true,button:0,clientX:x,clientY:y,cancelable:true,target:nav,isTrusted:true,detail:1,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;},...extra};handlers[type]?.(e);return e;};
   return {nav,buttons,style,state,selected,installed,fire,captured:()=>capture};
  }
  let f=fixture();
  assert.equal(navigationGeometry(f.buttons).axis,'x');
  f.fire('pointerdown',48,37);f.fire('pointerup',48,37);
  assert.equal(f.fire('click',48,37).prevented,undefined);assert.equal(f.selected.length,0);
  f.fire('pointerdown',48,37);
  f.fire('pointermove',88,38);
  assert.ok(+f.style['--liquid-preview-index']>0&&+f.style['--liquid-preview-index']<1);
  assert.equal(f.nav.dataset.liquidDragging,'true');
  assert.equal(f.captured(),1);
  f.fire('pointermove',208,39);
  assert.equal(f.buttons[2].dataset.liquidPreview,'true');
  assert.equal(f.selected.length,0);assert.equal(f.buttons[0].dataset.active,'true');
  f.fire('pointerup',208,39);
  assert.deepEqual(f.selected,[2]);assert.equal(f.captured(),null);assert.ok(!('--liquid-preview-index' in f.style));
  assert.ok(f.buttons.every(b=>!b.dataset.liquidPreview));
  assert.ok(f.fire('click',208,39).stopped);assert.equal(f.fire('click',208,39,{detail:0}).stopped,undefined);
  f.fire('pointerdown',208,39);assert.equal(f.fire('click',208,39).stopped,undefined);f.fire('pointerup',208,39);
  // A reverse drag works too, even if the finger finishes outside the capsule.
  f.fire('pointerdown',208,37);f.fire('pointermove',100,37);f.fire('pointerup',-20,37);assert.deepEqual(f.selected,[2,0]);
  // A same-tab drag does not reopen the tab.
  f.fire('pointerdown',48,37);f.fire('pointermove',60,37);f.fire('pointerup',60,37);assert.deepEqual(f.selected,[2,0]);
  // Ordinary vertical motion must never navigate or prevent native scrolling.
  f=fixture();f.fire('pointerdown',48,37);assert.equal(f.fire('pointermove',50,70).prevented,undefined);f.fire('pointerup',50,70);assert.equal(f.selected.length,0);
  // Browser cancellation, permission revocation, busy operations, and viewport changes.
  for(const cancel of [
   f=>f.fire('pointercancel',208,37),
   f=>f.fire('lostpointercapture',208,37),
   f=>{f.state.allowed=false;f.installed.cancel();},
   f=>{f.state.busy=true;},
   f=>globalHandlers.resize(),
   f=>globalHandlers.blur(),
   f=>{f.nav.hidden=true;},
   f=>{f.buttons[2].disabled=true;}
  ]){
   f=fixture();f.fire('pointerdown',48,37);f.fire('pointermove',208,37);cancel(f);f.fire('pointerup',208,37);
   assert.equal(f.selected.length,0);assert.ok(!('--liquid-preview-index' in f.style));assert.equal(f.captured(),null);
  }
  // Non-primary pointers and non-left mouse buttons do not navigate.
  f=fixture();f.fire('pointerdown',48,37,{isPrimary:false});f.fire('pointermove',208,37);f.fire('pointerup',208,37);assert.equal(f.selected.length,0);
  f.fire('pointerdown',48,37,{button:2});f.fire('pointermove',208,37);f.fire('pointerup',208,37);assert.equal(f.selected.length,0);
  f=fixture(true);assert.equal(navigationGeometry(f.buttons).axis,'y');
  f.fire('pointerdown',90,37);f.fire('pointermove',90,95);f.fire('pointerup',90,269);assert.deepEqual(f.selected,[4]);
  const css=fs.readFileSync(path.join(root,'css/liquid.css'),'utf8');
  assert.match(css,/--liquid-preview-index,var\(--liquid-index\)/);
  assert.match(css,/data-liquid-dragging=true/);
  assert.match(css,/touch-action:pan-y pinch-zoom/);
  assert.match(css,/prefers-reduced-motion/);
 }
 assert.equal(fs.readFileSync(path.join(roots[0],'js/navigation-gesture.js'),'utf8'),fs.readFileSync(path.join(roots[1],'js/navigation-gesture.js'),'utf8'));
 const webCSS=fs.readFileSync(path.join(roots[0],'css/web-navigation.css'),'utf8');
 assert.match(webCSS,/translateX\(calc\(var\(--liquid-preview-index,var\(--liquid-index\)\)/);
 assert.match(webCSS,/touch-action:pan-y pinch-zoom/);
 console.log('PASS both clients: continuous drag preview, forward/reverse motion, release-only selection, no duplicate click, tap/keyboard, cancellation, busy and permission guards, side rail, scroll-safe CSS.');
})().catch(e=>{console.error(e);process.exitCode=1;});
