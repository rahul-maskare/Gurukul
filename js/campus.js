export function settings322(api){
 const get=id=>document.getElementById(id),box=get('campusWings')
 if(!box)return
 const data=get('wingJSON'),file=get('sigFile'),signature=get('sigValue'),label=get('sigLabel'),status=get('sigStatus')
 let pending=false,ready=false
 const create=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n}
 const load=async()=>{
  if(pending||ready)return
  pending=true;box.textContent='Reading class list…'
  try{
   const {classes,wings,signature:has}=await api('institution',{op:'wingSetup322'},{fresh:true})
   if(has)label.textContent='Change principal signature'
   const groups=wings.length?wings:['Nursery','Primary','Middle'].map((name,i)=>({name,start:Number(get('config').elements.ROLL_START.value)||1,classes:classes.filter(x=>{
    const s=x.trim().toLowerCase().replace(/^class\s*/,'')
    return [/^(?:nursery|lkg|ukg|kg|pre[- ]?primary)/,/^[1-5](?:st|nd|rd|th)?$/,/^[6-8](?:th)?$/][i].test(s)
   })}))
   box.replaceChildren()
   const rows=[]
   const sync=()=>{
    data.value=JSON.stringify(rows.map(r=>({name:r.name.value.trim(),start:Number(r.start.value),classes:r.list.filter(c=>c.checked).map(c=>c.value)})))
    data.disabled=false
    const used=new Set(rows.flatMap(r=>r.list.filter(c=>c.checked).map(c=>c.value)))
    rows.forEach(r=>r.list.forEach(c=>{c.disabled=!c.checked&&used.has(c.value)}))
   }
   const add=({name='',start=1,classes:selected=[]})=>{
    const panel=create('details'),title=create('summary',name||'New wing'),row={list:[]}
    panel.open=!name;panel.append(title)
    for(const [key,text,type,val] of [['name','Wing','text',name],['start','Starting roll number','number',start]]){
     const l=create('label',text),f=create('input');f.type=type;f.required=true;f.value=val;f.min=1;f.max=999999999;f.maxLength=60;l.append(f);panel.append(l);row[key]=f
    }
    for(const x of classes){
     const l=create('label',x),c=create('input');c.type='checkbox';c.value=x;c.checked=selected.includes(x);l.prepend(c);row.list.push(c);panel.append(l)
    }
    const del=create('button','Remove wing');del.type='button';del.onclick=()=>{if(confirm('Use the school minimum for unassigned classes?')){rows.splice(rows.indexOf(row),1);panel.remove();sync()}}
    panel.append(del);panel.oninput=()=>{title.textContent=row.name.value||'New wing';sync()}
    box.append(panel);rows.push(row)
   }
   groups.forEach(add)
   get('addWing').onclick=()=>{add({});sync()};get('addWing').hidden=false
   sync();if(!wings.length)data.disabled=true
   ready=true
  }catch{box.textContent='Could not read wings. Reopen Settings to retry.'}finally{pending=false}
 }
 new MutationObserver(()=>{if(get('m-config').open)load()}).observe(get('m-config'),{attributes:true,attributeFilter:['open']})
 file.onchange=async()=>{
  const f=file.files[0];signature.disabled=true;status.textContent=''
  if(!f)return
  file.setCustomValidity('Wait for the signature')
  try{
   if(f.size>5000000||!['image/jpeg','image/png'].includes(f.type))throw Error()
   const img=await createImageBitmap(f),canvas=create('canvas')
   for(const width of [440,320,200,140]){
    const scale=Math.min(width/img.width,width*.45/img.height,1)
    canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale))
    const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height)
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height)
    for(let i=0;i<pixels.data.length;i+=4)if(Math.min(...pixels.data.slice(i,i+3))>228)pixels.data[i+3]=0
    ctx.putImageData(pixels,0,0);signature.value=canvas.toDataURL()
    if(signature.value.length<=32000)break
   }
   img.close();if(signature.value.length>32000)throw Error()
   signature.disabled=false;file.setCustomValidity('');label.textContent='Change principal signature'
   const preview=create('img');preview.src=signature.value;preview.style.maxWidth='140px';preview.alt='Signature preview';status.append(preview,' Save settings to apply.')
  }catch{status.textContent='Choose a smaller PNG or JPEG under 5 MB.';file.setCustomValidity(status.textContent)}
 }
}
