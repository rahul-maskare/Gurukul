import {API_URL} from './settings.js'
import {secureRequest} from './secure-transport.js'
export async function request(mode,fields={},staff=false){
 const body=staff?{action:'institution',op:'cms',deviceBound:true,token:sessionStorage.getItem('gurukulTabToken')||localStorage.getItem('token'),deviceId:localStorage.getItem('deviceId')||''}:{action:'publicCMS'}
 if(staff&&!body.token)throw Error('Sign in first')
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(API_URL)&&!/^https:\/\/[a-z0-9.-]+\/school-api$/i.test(API_URL))throw Error('Check deployment settings')
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),['apply','pledge'].includes(mode)?120000:45000)
 let out
 try{out=await secureRequest(API_URL,{...fields,...body,pages:true,mode},controller.signal)}catch(e){
  if(controller.signal.aborted)throw Error('Confirmation timed out. Check with the school before submitting again.')
  throw e
 }finally{clearTimeout(timer)}
 if(!staff&&!out?.ok){
  const m=String(out?.error||'')
  const safe=['Website changed or closed. Refresh before submitting.','Website closed','Check class and Samagra ID','Admission call closed','Check class, session and guardian confirmation','Check form details','Check website fields','Too many requests. Try again later.','Invalid JPEG or PNG content','Invalid or oversized photo','Photo storage unavailable. Contact the school. Your application was not saved.','Database confirmation unavailable. Check saved records before retrying.','Check the category and Samagra ID.','Check WhatsApp and APAAR numbers','Invalid IFSC','Server busy. Try again shortly.']
  if(safe.includes(m))throw Error(m)
  if(/^Check (name|fatherName|motherName|dob|mobile|childId|villageCity|schoolName|photo|consent|cls|amount|phone)$/.test(m))throw Error(m.replace(/([a-z])([A-Z])/g,'$1 $2'))
  if(m==='Cannot register twice. Contact the school.')throw Error('Please ask the school to check the application before submitting again.')
  if(['apply','pledge'].includes(mode))throw Error('Submission unconfirmed. Please ask the school to check its records before retrying.')
 }
 if(!out.ok)throw Error(staff&&/^(Website changed|Check website field|Enter the title|Use manual titles|Review the list|Public file sharing)/.test(out.error)?out.error:'Request unavailable. Check access and try again.')
 return out.data
}
