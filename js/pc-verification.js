// Preference selects transport only. The server authenticates every request.
const key='gurukul.office.pc1'
const url='https://192.168.1.9:8443/desk'
let preferred=false,sid=''
try{preferred=localStorage.getItem(key)==='yes'}catch{}
export const pcMode=preferred && Boolean(document.getElementById('login'))
export function requirePcSession(){
 if(!pcMode || !sid)throw Error('Sign in on the registered school PC first.')
 return {}
}
if(pcMode)document.documentElement.setAttribute('data-registered-pc','')
export function pcLoginChoice(form){
 if(!form||form.querySelector('[data-office-choice]'))return
 const b=document.createElement('button')
 b.type='button'
 b.dataset.officeChoice='1'
 b.textContent=pcMode?'Use normal login instead':'Use registered school PC'
 b.style.cssText='position:static;grid-column:1/-1;width:100%;white-space:normal;height:auto;min-height:44px'
 b.onclick=()=>{
  if(form.querySelector('[type=submit]')?.disabled)return
  try{
   if(pcMode)localStorage.removeItem(key)
   else localStorage.setItem(key,'yes')
   window.top.location.reload()
  }catch{alert('Allow site storage and reopen Staff Login.')}
 }
 form.append(b)
 if(!pcMode)return
 const test=document.createElement('button'),output=document.createElement('p')
 test.type='button'
 test.textContent='Test PC connection'
 test.style.cssText=b.style.cssText
 output.setAttribute('role','status')
 output.style.cssText='grid-column:1/-1;white-space:normal;overflow-wrap:anywhere'
 test.onclick=async()=>{
  test.disabled=true
  output.textContent='Checking the school server…'
  try{output.textContent=await testConnection()}
  catch(e){output.textContent=e.message}
  finally{test.disabled=false}
 }
 form.append(test,output)
}
const school='https://gurukulschooldevtola.vercel.app'
function portal(){
 
 try{if(window.top.location.origin===school)return window.top}catch{}
 throw Error('PC01 · Open '+school+'/#staff to use the school computer.')
}
async function send(session,request,signal,keepalive=false){
 const page=portal()
 let blocked=false, r
 const policy=e=>{if(e.effectiveDirective==='connect-src'&&String(e.blockedURI).startsWith('https://192.168.1.9'))blocked=true}
 page.addEventListener('securitypolicyviolation',policy)
 try{
  r=await page.fetch(url,{method:'POST',mode:'cors',credentials:'include',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({session,request}),signal,keepalive})
 }catch(e){
  if(e.name==='AbortError')throw e
  let permission
  try{permission=(await page.navigator.permissions.query({name:'local-network-access'})).state}catch{}
  if(blocked)throw Error('PC02 · The website connection policy blocked the school server. Check index.html and hosting headers.')
  if(permission==='denied')throw Error('PC03 · Allow local network access in site settings for the school portal and reload.')
  throw Error('PC04 · No readable connection. Check local network access, certificate selection and school Wi-Fi. See the browser Console for the blocked request.')
 }finally{page.removeEventListener('securitypolicyviolation',policy)}
 let result
 try{result=await r.json()}catch{}
 if(typeof result?.ok!=='boolean')throw Error('PC05 · Unexpected school server reply (HTTP '+r.status+').')
 return {r,result}
}
async function testConnection(){
 const c=new AbortController(), t=setTimeout(()=>c.abort(),15000)
 try{
  // Empty session is rejected by station.mjs before Apps Script is called.
  const {r,result}=await send('',{action:'status'},c.signal)
  if(r.status===403&&result.error==='Session expired. Sign in again.')return 'PC OK · School server accepted this certificate and website. Sign in to verify staff access.'
  return 'PC06 · Server replied (HTTP '+r.status+'). '+(result.error||'Unexpected response.')
 }catch(e){
  if(e.name==='AbortError')return 'PC07 · Test timed out. Check the school network and certificate prompt.'
  throw e
 }finally{clearTimeout(t)}
}
export async function pcFetch(body,signal){
 const login=body.action==='login',end=body.action==='logout'
 if(!login&&!end&&!sid)throw Error('Sign in on the registered school PC first.')
 const session=sid
 if(login||end)sid=''
 try{
  const {r,result}=await send(session,body,signal,end)
  if(login&&result.ok&&r.ok){
   if(!/^[0-9a-f]{64}$/.test(result.session))throw Error('PC08 · Login reply has no valid PC session. Check the Ubuntu service version.')
   sid=result.session
  }
  return {ok:r.ok,json:async()=>result}
 }catch(e){
  if(['checkin','checkout','mark'].includes(body.action)&&e.name!=='AbortError')throw Error(e.message+' Check attendance records before retrying.')
  throw e
 }
}
