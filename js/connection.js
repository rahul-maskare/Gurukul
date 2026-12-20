import {API_URL} from './settings.js'
import {secureRequest} from './secure-transport.js'
export async function request(mode,fields={},staff=false){
 const body=staff?{action:'institution',op:'cms',deviceBound:true,token:sessionStorage.getItem('gurukulTabToken')||localStorage.getItem('token'),deviceId:localStorage.getItem('deviceId')||''}:{action:'publicCMS'}
 if(staff&&!body.token)throw Error('Sign in first')
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(API_URL)&&!/^https:\/\/[a-z0-9.-]+\/school-api$/i.test(API_URL))throw Error('Check deployment settings')
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000)
 let out
 try{out=await secureRequest(API_URL,{...fields,...body,pages:true,mode},controller.signal)}finally{clearTimeout(timer)}
 if(!out.ok)throw Error(staff&&/^(Website changed|Check website field|Enter the title|Use manual titles|Review the list|Public file sharing)/.test(out.error)?out.error:'Request unavailable. Check access and try again.')
 return out.data
}
