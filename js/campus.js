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
   const setup=await api('institution',{op:'wingSetup322'},{fresh:true})
   const {classes,wings,signature:has}=setup
   setup323(setup,api,create)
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
   status.textContent='Save settings to apply.';get('layout323')?.preview(signature.value)
  }catch{status.textContent='Choose a smaller PNG or JPEG under 5 MB.';file.setCustomValidity(status.textContent)}
 }
}

function setup323(s,api,make){
 const cfg=document.getElementById('config'),panel=make('section')
 for(const [key,label] of Object.entries({SHIFT_START:'Default shift starts',SHIFT_END:'Default shift ends',GRACE_MINS:'Default late allowance (minutes)'})){
  const field=cfg.elements[key];if(field?.parentNode.firstChild?.nodeType===3)field.parentNode.firstChild.textContent=label
 }
 panel.style.cssText='grid-column:1/-1;min-width:0';cfg.prepend(panel)
 const group=(p,title)=>{const d=make('details');d.append(make('summary',title));p.append(d);return d}
 function input(p,label,type,value,name=''){
  const l=make('label',label),f=make('input');f.type=type;f.value=value||'';if(name)f.name=name
  l.append(f);p.append(l);return f
 }
 function button(p,text,fn){
  const b=make('button',text);b.type='button';p.append(b)
  b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){alert(e.message)}finally{b.disabled=false}}
 }
 const shifts=group(panel,'School shifts · timings & staff'),pc=group(panel,'School computers · Certificates')
 pc.append(make('p',s.kiosk?'Server key and device list configured. Test from the registered PC.':'Not set up yet. Run the combined installer on Ubuntu and register each PC certificate.'))
 pc.append(make('p','Register a school PC with the Ubuntu installer. Assign the staff shift here. In Individual User ID permissions choose Attendance method. Staff use their usual password at the school network address. Three different staff in five minutes triggers an alert.'))
 for(const item of s.devices||[]){
  const row=group(pc,item.name+' · '+(item.active?'Active':'Revoked'))
  const name=input(row,'Computer name','text',item.name),enabled=input(row,'Allow school access','checkbox','')
  enabled.checked=item.active
  row.append(make('p','Certificate '+item.id.slice(0,12)))
  button(row,'Save computer',async()=>{
   if(!confirm('Update this computer only?'))return
   await api('institution',{op:'pc26',id:item.id,name:name.value,active:enabled.checked,confirm:true},{fresh:true})
   row.querySelector('summary').textContent=name.value+' · '+(enabled.checked?'Active':'Revoked')
  })
 }
 const session=group(panel,'Academic session dates'),[a,b]=(s.sessions||'').split('|'),start=input(session,'First day','date',a),end=input(session,'Last day','date',b),dates=input(session,'','hidden',s.sessions,'SESSION_RANGE')
 dates.disabled=true
 start.onchange=end.onchange=()=>{
  dates.disabled=false;dates.value=start.value||end.value?start.value+'|'+end.value:''
  const target=cfg.elements.ACADEMIC_SESSION
  if(start.value&&end.value&&target)target.value=start.value.slice(0,4)+'-'+end.value.slice(2,4)
 }
 session.append(make('p','Use consecutive years. Save before entering results. For promotions, choose a source class and select individuals or all eligible students.'))
 const msg=make('p'),list=make('div');shifts.append(msg,list)
 async function load(){
  if(!s.arrival){msg.textContent='Ask Developer to release Arrival rules and enable Manage settings for this administrator.';return}
  msg.textContent='Reading schedules…'
  const d=await api('institution',{op:'arrivalList'},{fresh:true})
  list.replaceChildren();msg.textContent='Each group saves separately. Stop an overlapping schedule before replacing it. Zero grace means 07:01 is half day for a 07:00 start.'
  for(const r of d.rules.filter(x=>x.shift)){
   const sub=group(list,r.shift.name+' · '+r.shift.begin+'–'+r.shift.finish+' · '+r.shift.grace+' min grace')
   sub.append(make('p',r.start+' → '+(r.end||'Ongoing')+' · Full day through '+r.cutoff+' · '+(r.targets||[r.target]).join(', ')))
   button(sub,'Stop schedule',async()=>{if(confirm('Stop this schedule for everyone assigned?')){await api('institution',{op:'arrivalStop',id:r.id,confirm:true});await load()}})
  }
  for(const [label,o,t,e] of [['Morning','06:30','07:00','11:00'],['Second','10:30','11:00','17:00']]){
   const g=group(list,'Assign '+label.toLowerCase()+' shift'),name=input(g,'Shift name','text',label),opens=input(g,'Check-in opens','time',o),begin=input(g,'Classes start','time',t),finish=input(g,'Shift ends','time',e),late=input(g,'Full-day grace (minutes)','number','10'),from=input(g,'Effective from','date',d.today),to=input(g,'Through (optional)','date'),lock=input(g,'Require checkout at shift end or later','checkbox')
   lock.checked=true;late.min=0;late.max=180
   const staff=d.targets.staff.map(([id,title])=>[id,input(g,title,'checkbox')])
   button(g,'Save shift & assign staff',async()=>{
    const targets=staff.filter(([,c])=>c.checked).map(([id])=>id)
    if(!targets.length||!begin.value||late.value==='')throw Error('Select staff, start and grace')
    const [h,m]=begin.value.split(':').map(Number),n=h*60+m+Number(late.value),cutoff=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
    if(!confirm('Assign '+targets.length+' staff? Half day after '+cutoff))return
    await api('institution',{op:'arrivalSave',kind:'staff',targets,target:targets[0],shift:{name:name.value,open:opens.value,begin:begin.value,finish:finish.value,grace:Number(late.value),lock:lock.checked},cutoff,start:from.value,end:to.value,confirm:true})
    await load()
   })
  }
 }
 shifts.ontoggle=()=>{if(shifts.open&&!list.childElementCount)load().catch(e=>msg.textContent=e.message)}
 const area=make('div');area.id='layout323';area.style.cssText='max-width:100%;overflow:auto';document.getElementById('sigStatus').after(area)
 const layout=input(area,'','hidden',s.layout||'[50,104,112]','ID_SIGNATURE_LAYOUT')
 layout.disabled=true
 const host=make('div'),root=host.attachShadow({mode:'open'});area.append(host)
 area.append(make('small','Drag the signature over the portrait or adjust the sliders. Save settings to keep this layout.'))
 const knobs=['Horizontal','Vertical','Signature size'].map((v,i)=>{
  const r=input(area,v,'range',JSON.parse(layout.value)[i]);r.min=[20,65,35][i];r.max=[80,120,145][i];r.value=JSON.parse(layout.value)[i];r.oninput=paint;return r
 })
 function paint(){
  const [x,y,w]=knobs.map(r=>+r.value);layout.value=JSON.stringify([x,y,w]);layout.disabled=false
  const img=root.querySelector('.signature-img')
  if(img)Object.assign(img.style,{top:y+'%',left:x+'%',width:w+'%'})
 }
 button(area,'Reset position',()=>{knobs.forEach((r,i)=>r.value=[50,104,112][i]);paint()})
 area.hidden=true
 area.preview=url=>{
  if(!url||!window.previewSignature323)return
  area.hidden=false;window.previewSignature323(root,{name:s.school,logoUrl:s.logo,signatureUrl:url,layout:layout.value})
  const img=root.querySelector('.signature-img')
  img.onpointerdown=e=>{
   e.preventDefault();img.setPointerCapture(e.pointerId)
   const rect=img.parentElement.getBoundingClientRect(),x=+knobs[0].value,y=+knobs[1].value
   img.onpointermove=m=>{knobs[0].value=x+100*(m.clientX-e.clientX)/rect.width;knobs[1].value=y+100*(m.clientY-e.clientY)/rect.height;paint()}
   img.onlostpointercapture=()=>img.onpointermove=null
  }
 }
 area.preview(document.getElementById('sigValue').value||s.signature)
}
