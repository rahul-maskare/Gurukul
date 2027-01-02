// Local JPEG editor. Only the flattened result is returned.
export async function maskRegistrationImage(src){
 const img=new Image()
 img.src=src
 await img.decode()
 const d=document.createElement('dialog'),c=document.createElement('canvas')
 d.style.cssText='width:min(94vw,760px);max-height:94dvh;overflow:auto;padding:16px;box-sizing:border-box'
 const note=document.createElement('p')
 note.textContent='Mask Aadhaar · Drag across the first eight digits and any QR code. Repeat for each area. Check the whole image before confirming. पहले 8 अंक और QR कोड छिपाएँ।'
 c.width=img.naturalWidth;c.height=img.naturalHeight
 c.style.cssText='display:block;max-width:100%;max-height:58dvh;width:auto;height:auto;touch-action:none;cursor:crosshair;margin:auto'
 const ctx=c.getContext('2d')
 const reset=()=>ctx.drawImage(img,0,0)
 reset()
 d.append(note,c)
 const result=await new Promise(resolve=>{
  const add=(title,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=fn;d.append(b)}
  let start=null,output=null
  function point(e){
   const r=c.getBoundingClientRect()
   return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]
  }
  c.onpointerdown=e=>{if(e.isPrimary){start=point(e);c.setPointerCapture(e.pointerId)}}
  c.onpointercancel=()=>{start=null}
  c.onpointerup=e=>{
   if(!start||!e.isPrimary)return
   const [x,y]=point(e),[a,b]=start;start=null
   ctx.fillStyle='#000'
   ctx.fillRect(Math.min(a,x)-2,Math.min(b,y)-2,Math.abs(a-x)+4,Math.abs(b-y)+4)
  }
  add('Reset',reset)
  add('Cancel',()=>d.close())
  add('I confirm this copy is masked',()=>{
   for(const q of [.92,.83,.72,.6,.5]){
    const s=c.toDataURL('image/jpeg',q)
    if(s.length<=350000){output=s;d.close();return}
   }
   note.textContent='Choose a smaller image. Cancel to return.'
  })
  d.onclose=()=>{d.remove();resolve(output)}
  document.body.append(d);d.showModal()
 })
 if(!result)throw Error('Upload cancelled. Nothing submitted.')
 return result
}
