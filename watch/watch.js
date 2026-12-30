import {request} from '../js/connection.js'
const status=document.querySelector('p'),stage=document.querySelector('div'),refresh=document.querySelector('button')
let timer,busy=false,current=''
async function check(){
 if(busy||document.hidden)return
 clearTimeout(timer);busy=refresh.disabled=true
 try{
  const {room}=await request('watch23')
  if(room&&!/^[a-f0-9-]{36}$/.test(room))throw Error()
  if(current!==room){
   stage.replaceChildren();current=room
   if(room){
    const frame=document.createElement('iframe')
    frame.title='School broadcast';frame.allow='autoplay; fullscreen';frame.referrerPolicy='no-referrer'
    frame.src='../live/?v=R22.2#watch='+room;stage.append(frame)
   }
  }
  status.textContent=room?'Live now · Tap the video for sound.':'No public broadcast yet. This page will check automatically.'
 }catch{status.textContent='Connection unavailable. Retrying automatically.'}
 finally{busy=refresh.disabled=false;timer=setTimeout(check,current?30000:18000)}
}
refresh.onclick=check;document.addEventListener('visibilitychange',check);check()
