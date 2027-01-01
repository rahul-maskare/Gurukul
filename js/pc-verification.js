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
}
export async function pcFetch(body,signal){
 const login=body.action==='login',end=body.action==='logout'
 if(!login&&!end&&!sid)throw Error('Sign in on the registered school PC first.')
 const session=sid
 if(login||end)sid=''
 try{
  const r=await fetch(url,{method:'POST',mode:'cors',credentials:'include',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({session,request:body}),signal,keepalive:end})
  const result=await r.json()
  if(login&&result.ok&&r.ok){
   if(!/^[0-9a-f]{64}$/.test(result.session))throw Error()
   sid=result.session
  }
  return {ok:r.ok,json:async()=>result}
 }catch(e){
  if(e.name==='AbortError')throw e
  throw Error('PC connection unconfirmed. Check school LAN, local network permission and Office certificate. Check attendance before retrying.')
 }
}
