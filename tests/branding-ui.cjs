const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
(async()=>{
 for(const source of ['../js/branding.js','../../android/app/src/main/assets/gurukul/js/branding.js']){
  const element=(tag='DIV')=>({tagName:tag,textContent:'',hidden:false,src:'',removeAttribute(k){delete this[k];}});
  const titles=[element(),element()],welcome=element(),img=element('IMG'),favicon=element('LINK'),org=element(),dise=element(),brandField={},branchField={};
  let lang='en';const listeners={};
  const ctx=vm.createContext({URL,addEventListener:(k,fn)=>listeners[k]=fn,GurukulI18n:{getLanguage:()=>lang},document:{title:'',baseURI:'https://example.invalid/',querySelectorAll:s=>({'[data-school-name]':titles,'[data-school-welcome]':[welcome],'[data-school-logo]':[img,favicon]}[s]||[]),getElementById:k=>({org,schoolDise:dise,config:{elements:{ID_CARD_MOTTO:brandField,BRANCH_NAME:branchField}}}[k])}});
  const mod=new vm.SourceTextModule(fs.readFileSync(path.resolve(__dirname,source),'utf8'),{context:ctx});await mod.link(()=>{});await mod.evaluate();
  const {applyBrand,ORIGINAL_BRAND,logoFor}=mod.namespace;
  applyBrand(ORIGINAL_BRAND);assert.equal(titles[0].textContent,'Gurukul School Devtola');assert.match(img.src,/assets\/logo.webp$/);assert.equal(welcome.textContent,'Welcome to Gurukul');assert.equal(branchField.readOnly,false);
  const custom={...ORIGINAL_BRAND,name:'New Academy',shortName:'New Academy',custom:true,dise:'',logoUrl:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1F8AAAAASUVORK5CYII=',branch:'North'};
  applyBrand(custom);assert.equal(ctx.document.title,'New Academy');assert.equal(org.textContent,'New Academy');assert.equal(dise.textContent,'—');assert.equal(branchField.readOnly,true);assert.equal(img.src,custom.logoUrl);assert.equal(favicon.href,custom.logoUrl);assert.equal(welcome.textContent,'Welcome to New Academy');
  branchField.value='unsaved';applyBrand(custom);assert.equal(branchField.value,'unsaved');lang='hi';listeners.gurukulLanguage();assert.equal(welcome.textContent,'New Academy में आपका स्वागत है');assert.equal(branchField.value,'unsaved');
  applyBrand({...custom,logoUrl:'javascript:alert(1)'});assert.equal(img.hidden,true);assert.equal(favicon.href,undefined);assert.equal(logoFor({custom:true,logoUrl:'data:image/svg+xml;base64,a'}),'');
  applyBrand(ORIGINAL_BRAND);assert.equal(img.hidden,false);assert.match(img.src,/assets\/logo.webp$/);
 }
 console.log('PASS Web/Android branding UI state, default logo, custom name and logo, favicon, blank UDISE, Hindi, unsafe image rejection, unchanged snapshot preserves inputs, restore defaults.');
})().catch(e=>{console.error(e);process.exitCode=1;});
