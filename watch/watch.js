import {request} from '../js/connection.js'
const status=document.querySelector('p'),stage=document.querySelector('#screen'),refresh=document.querySelector('main>button')
const shell=document.getElementById('stage'),tools=shell.querySelector('nav'),full=document.getElementById('full'),turn=document.getElementById('rotate')
const tv=window.parent!==window&&new URLSearchParams(location.search).get('tv')==='1'
if(tv){
 document.querySelector('header a').remove()
 document.querySelector('main').style.cssText='padding-top:12vh;text-align:center'
 document.querySelector('header').style.justifyContent='center'
 full.hidden=turn.hidden=true
}
function fit(active){
 shell.classList.toggle('active',active)
 if(!active)shell.classList.remove('rotated')
 full.textContent=document.fullscreenElement?'Exit full screen':active?'Full screen':'Expand'
}
async function expand(){
 fit(true)
 try{if(!document.fullscreenElement)await shell.requestFullscreen({navigationUI:'hide'})}
 catch{full.textContent='Minimize'}
}
full.onclick=async()=>{
 if(document.fullscreenElement){try{await document.exitFullscreen()}catch{}fit(false)}
 else if(full.textContent==='Minimize')fit(false)
 else await expand()
}
turn.onclick=async()=>{
 if(shell.classList.contains('rotated')){shell.classList.remove('rotated');return}
 await expand()
 try{await screen.orientation.lock(innerWidth>innerHeight?'portrait':'landscape')}
 catch{shell.classList.add('rotated')}
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){screen.orientation?.unlock?.();fit(false)}else fit(true)})
window.addEventListener('orientationchange',()=>shell.classList.remove('rotated'))
document.addEventListener('keydown',e=>{if(!tv&&e.key==='Escape'&&!document.fullscreenElement)fit(false)})
let timer,busy=false,current=''
async function check(){
 if(busy||document.hidden)return
 clearTimeout(timer);busy=refresh.disabled=true
 try{
  const {room}=await request('watch23')
  if(room&&!/^[a-f0-9-]{36}$/.test(room))throw Error()
  if(current!==room){
   stage.replaceChildren();current=room;tools.hidden=tv||!room
   fit(!!room)
   if(!room&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
   if(room){
    const frame=document.createElement('iframe')
    frame.title='School broadcast';frame.allow='autoplay; fullscreen';frame.referrerPolicy='no-referrer'
    frame.src='../live/?v=R22.2#watch='+room;stage.append(frame)
   }
  }
  status.textContent=room?'Live now · Tap the video for sound.':'No public broadcast yet. This page will check automatically.'
 }catch{status.textContent='Connection unavailable. Retrying automatically.'}
 finally{busy=refresh.disabled=false;timer=setTimeout(check,current?30000:tv?8000:18000)}
}
window.addEventListener('online',check);refresh.onclick=check;document.addEventListener('visibilitychange',check);check()
