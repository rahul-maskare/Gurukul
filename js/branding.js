// School identity is public presentation data, not an authorization decision.
export const ORIGINAL_BRAND=Object.freeze({custom:false,name:'Gurukul School Devtola',shortName:'Gurukul',cardName:'Gurukul School Devtola',branch:'MAIN CAMPUS',dise:'23450120615',motto:'A home of quality & morality',address:'',phone:'',email:'',website:'',loginSubtitle:'गुरुकुल प्राथमिक शाला देवटोला (बालाघाट) • अभ्यास ही गुरु है',logoUrl:''});
let brand=ORIGINAL_BRAND,applied=false;
export function safeLogo(value){return typeof value==='string'&&value.length<=30000&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(value)?value:'';}
export function getBrand(){return brand;}
export function logoFor(b=brand){return b.custom===true?safeLogo(b.logoUrl):new URL('assets/logo.webp',document.baseURI).href;}
export function applyBrand(input,force=false){
 if(!input||typeof input.name!=='string'||!input.name.trim())return;
 const next={...ORIGINAL_BRAND,...input,logoUrl:safeLogo(input.logoUrl)},changed=!applied||JSON.stringify(next)!==JSON.stringify(brand);
 if(!changed&&!force)return;brand=next;applied=true;
 const logo=logoFor(brand);
 document.title=brand.name;
 for(const e of document.querySelectorAll('[data-school-name]'))e.textContent=brand.name;
 for(const e of document.querySelectorAll('[data-school-welcome]'))e.textContent=globalThis.GurukulI18n?.getLanguage()==='hi'?(brand.custom?brand.shortName+' में आपका स्वागत है':'गुरुकुल में आपका स्वागत है'):'Welcome to '+brand.shortName;
 for(const e of document.querySelectorAll('[data-school-subtitle]'))e.textContent=brand.custom&&brand.loginSubtitle?brand.loginSubtitle:(globalThis.GurukulI18n?.t?.('Sign in to your school workspace.')||'Sign in to your school workspace.');
 for(const e of document.querySelectorAll('[data-school-logo]')){
  if(e.tagName==='LINK'){if(logo)e.href=logo;else e.removeAttribute('href');continue;}
  e.alt=brand.name+' logo';e.hidden=!logo;if(logo)e.src=logo;else e.removeAttribute('src');
 }
 const dise=document.getElementById('schoolDise');if(dise)dise.textContent=brand.dise||'—';
 const org=document.getElementById('org');if(org)org.textContent=brand.name;
 const cfg=document.getElementById('config');if(changed&&cfg?.elements){
  for(const key of ['BRANCH_NAME','ID_CARD_MOTTO'])if(cfg.elements[key]){cfg.elements[key].readOnly=brand.custom;cfg.elements[key].value=key==='BRANCH_NAME'?brand.branch:brand.motto;}
 }
}
if(typeof addEventListener==='function'){addEventListener('gurukulLanguage',()=>applyBrand(brand,true));addEventListener('schoolbranding',e=>applyBrand(e.detail));}
export async function logoFromFile(file){
 if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>8*1024*1024)throw Error('Choose a PNG, JPEG or WebP image up to 8 MB');
 const url=URL.createObjectURL(file);
 try{const img=new Image();img.src=url;await img.decode();if(!img.naturalWidth||!img.naturalHeight)throw Error('Invalid image');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw Error('Cannot prepare image');
  for(const max of [192,160,128,96,72,48]){const ratio=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));ctx.drawImage(img,0,0,canvas.width,canvas.height);const png=canvas.toDataURL('image/png');if(safeLogo(png))return png;}
  throw Error('Logo too complex; choose a simpler image');
 }finally{URL.revokeObjectURL(url);}
}
