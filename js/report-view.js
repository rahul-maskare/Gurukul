// Local report request lifecycle. A cancelled preview does not cancel a server
// write (there is none); late results cannot replace the active selection.
export function createReportView({timeout=45000,onState=()=>{}}={}){
 let current=null,serial=0;
 const valid=t=>current===t&&!t.cancelled;
 const cancel=()=>{
  if(current){const t=current;current=null;t.cancelled=true;t.release?.();onState(false);}
 };
 async function load(work,{preview=true}={}){
  if(current)return null;
  const t={id:++serial,cancelled:false,release:null};current=t;onState(true);
  let timer;
  try{
   const cancelled=new Promise(resolve=>{t.release=()=>resolve(null);});
   const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Report took too long. Please try again.')),preview?timeout:90000);});
   const raw=Promise.resolve().then(()=>valid(t)?work(()=>valid(t)):null);
   const result=await Promise.race([raw,cancelled,deadline]);
   return valid(t)?result:null;
  }catch(e){if(valid(t))throw e;return null;}
  finally{clearTimeout(timer);if(current===t){current=null;t.cancelled=true;onState(false);}}
 }
 return {load,cancel,busy:()=>!!current};
}
// One candidate image load for the entire report, not one per page. A
// single time budget covers all fallback URLs; optional photos never gate preview.
export async function reportPhoto(urls,{budget=3000,makeImage=()=>new Image()}={}){
 const until=Date.now()+budget;
 for(const url of urls.slice(0,4)){
  const remaining=until-Date.now();if(remaining<=0)break;
  const img=makeImage();img.referrerPolicy='no-referrer';img.decoding='async';
  const ok=await new Promise(resolve=>{
   let finished=false;
   const done=v=>{if(finished)return;finished=true;clearTimeout(timer);img.onload=null;img.onerror=null;resolve(v);};
   const timer=setTimeout(()=>done(null),remaining);
   img.onload=()=>done(true);img.onerror=()=>done(false);img.src=url;
  });
  if(ok===null)return null;
  if(ok)return img;
 }
 return null;
}
