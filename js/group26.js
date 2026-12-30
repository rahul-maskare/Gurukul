export function tableHTML26(r){
 const safe=t=>String(t??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';')
 const row=(v,t)=>'<tr>'+v.map(x=>'<'+t+'>'+safe(x)+'</'+t+'>').join('')+'</tr>'
 return '<!doctype html><html><head><meta charset="utf-8"><style>@page{size:A4 landscape;margin:10mm}body{font:12px system-ui;color:#152733}table{width:100%;border-collapse:collapse}th,td{border:1px solid #899;padding:5px;overflow-wrap:anywhere}th{background:#eff5f3}thead{display:table-header-group}tr{break-inside:avoid}</style></head><body><h2>'+safe(r.org)+' · '+safe(r.title)+'</h2><p>'+safe([r.from,r.to,r.filter].filter(Boolean).join(' – '))+'</p><p>'+safe(r.labels.map((x,i)=>x+' '+r.totals[i]).join(' · '))+'</p><table><thead>'+row(r.head,'th')+'</thead><tbody>'+r.data.map(x=>row(x,'td')).join('')+'</tbody></table><p>'+safe(r.hint)+'</p></body></html>'
}
export function mount26(api,platformCall,getCapabilities=()=>null){
 const form=document.getElementById('report')
 if(!form)return
 const node=(tag,label='')=>{const n=document.createElement(tag);n.textContent=label;return n}
 const frame=node('details'),summary=node('summary','Class & school attendance'),main=node('div'),out=node('div'),msg=node('p')
 frame.className='ins-card no-print';frame.append(summary,main,msg,out);form.before(frame)
 msg.setAttribute('role','status')
 let generation=0,caps={},loading=false,valid=false
 const current=()=>document.documentElement.lang==='hi'?'hi':'en'
 const call=x=>api('institution',{op:'collective26',...x},{fresh:true,silent:true})
 function button(parent,label,fn){
  const b=node('button',label);b.type='button';parent.append(b)
  b.onclick=async()=>{if(b.disabled)return;b.disabled=true;const done=globalThis.gActivity?.();try{await fn()}catch(e){msg.textContent=e.message}finally{done?.();b.disabled=false}}
  return b
 }
 const invalidate=()=>{generation++;out.replaceChildren();msg.textContent=''}
 addEventListener('snapshotrefresh',e=>{
  const next=e.detail.permissions?.institution?.capabilities||{}
  if(JSON.stringify(caps)!==JSON.stringify(next)){caps=next;valid=false;frame.open=false;invalidate();main.replaceChildren()}
 })
 addEventListener('navigationaccess',e=>{if(!e.detail.reports){frame.open=false;invalidate();valid=false;main.replaceChildren()}})
 frame.ontoggle=async()=>{
  if(!frame.open||valid||loading)return
  caps=getCapabilities()||{};loading=true;const endLoad=globalThis.gActivity?.();const nonce=++generation;msg.textContent=''
  try{
   const d=await call({mode:'options'})
   if(nonce!==generation)return
   msg.textContent='';main.replaceChildren()
   if(!d.admin&&!d.classes.length){msg.textContent='No classes assigned. Ask your administrator.';return}
   const fields=node('div');fields.className='ins-fields';main.append(fields)
   const add=(title,type,opts=[])=>{
    const l=node('label',title),x=node(type==='select'?'select':'input')
    if(type!=='select')x.type=type
    for(const [k,v] of opts)x.add(new Option(v,k))
    l.append(x);fields.append(l);x.onchange=invalidate;return x
   }
   const kind=add('Group','select',[['students','Students'],...d.admin?[['TEACHER','Teachers'],['EMPLOYEE','Employees'],['staff','Combined staff']]:[]])
   const choices=node('details'),all=node('input');all.type='checkbox';all.checked=true
   choices.append(node('summary','Classes & sections'));main.append(choices)
   const line=(x,t)=>{const l=node('label');l.append(x,document.createTextNode(' '+t));choices.append(l)}
   line(all,d.admin?'All classes':'All my allotted classes')
   const boxes=d.classes.map(c=>{const x=node('input');x.type='checkbox';x.checked=true;x.value=c;line(x,c);return x})
   choices.onchange=e=>{if(e.target===all)boxes.forEach(x=>x.checked=all.checked);all.checked=boxes.every(x=>x.checked);all.indeterminate=!all.checked&&boxes.some(x=>x.checked);invalidate()}
   kind.onchange=()=>{choices.hidden=kind.value!=='students';invalidate()}
   const period=add('Period','select',[['daily','Daily'],['monthly','Monthly'],['yearly','Yearly'],['session','Academic session'],['range','Custom dates']])
   const from=add('From','date'),to=add('Through','date')
   const filter=add('Status','select',[['','All'],...['Present','Absent','Half-Day','Leave','Comp-off','Holiday','Week Off','Campus Off','Pending','Conflict'].map(x=>[x,x])])
   period.onchange=()=>{
    invalidate();const t=period.value
    from.type=t==='monthly'?'month':t==='yearly'?'number':'date'
    from.value=d.today.slice(0,t==='monthly'?7:t==='yearly'?4:10)
    to.value=d.today;to.parentNode.hidden=!['session','range'].includes(t)
    if(t==='session'&&d.session){const [a,b]=d.session.split('|');from.value=a;to.value=b<d.today?b:d.today}
   }
   period.onchange();valid=true
   button(main,'Show report',async()=>{
    invalidate();const v=generation,a=from.value,t=period.value
    let start=a,end=t==='daily'?a:to.value
    if(t==='monthly'){start=a+'-01';end=new Date(Date.UTC(+a.slice(0,4),+a.slice(5),0)).toISOString().slice(0,10)}
    if(t==='yearly'){start=a+'-01-01';end=a+'-12-31'}
    const query={kind:kind.value,classes:boxes.filter(x=>x.checked).map(x=>x.value),lang:current(),from:start,to:end>d.today?d.today:end,filter:filter.value}
    msg.textContent=''
    const r=await call({...query,mode:'view'})
    if(generation!==v)return
    msg.textContent=r.data.length?r.data.length+' · '+r.title:'No matching records'
    if(!r.data.length)return
    const area=node('div'),table=node('table'),bar=node('div');area.style.cssText='overflow:auto;max-height:55dvh'
    out.append(node('p',r.labels.map((n,i)=>n+' '+r.totals[i]).join(' · ')),bar,area,node('small',r.hint))
    area.append(table);let page=0
    function render(){
     table.replaceChildren()
     for(const [i,row] of [r.head,...r.data.slice(page,page+50)].entries()){
      const tr=table.insertRow()
      for(const val of row)tr.append(node(i?'td':'th',val))
     }
     prev.disabled=!page;next.disabled=page+50>=r.data.length;area.scrollTop=0
    }
    const prev=button(bar,'Previous',()=>{page-=50;render()}),next=button(bar,'Next',()=>{page+=50;render()})
    if(r.data.length<=100){prev.onclick=()=>{page-=50;render()};next.onclick=()=>{page+=50;render()};render()}
    else{
     const step=52
     table.className='window27';table.style.minWidth=r.head.length*145+'px';area.style.overflowAnchor='none';table.setAttribute('aria-rowcount',r.data.length+1)
     const head=table.createTHead().insertRow(),body=table.createTBody()
     for(const title of r.head)head.append(node('th',title))
     let pos=-1,raf=0
     function draw(){
      raf=0
      const start=Math.max(0,Math.floor(area.scrollTop/step)-6)
      if(pos===start)return
      pos=start;body.replaceChildren()
      const space=n=>{if(n>0){const tr=body.insertRow(),td=tr.insertCell();tr.setAttribute('aria-hidden','true');td.colSpan=r.head.length;td.style.cssText='padding:0!important;border:0!important;height:'+step*n+'px!important'}}
      space(start)
      const end=Math.min(r.data.length,start+Math.ceil(area.clientHeight/step)+14)
      for(let i=start;i<end;i++){const tr=body.insertRow();tr.setAttribute('aria-rowindex',i+2)
       for(const val of r.data[i]){const td=node('td',val);td.title=String(val);tr.append(td)}
      }
      space(r.data.length-end);prev.disabled=area.scrollTop===0;next.disabled=area.scrollTop+area.clientHeight>=area.scrollHeight-1
     }
     area.tabIndex=0;area.setAttribute('aria-label',r.title)
     prev.onclick=()=>area.scrollBy(0,-area.clientHeight);next.onclick=()=>area.scrollBy(0,area.clientHeight)
     area.onscroll=()=>{if(!raf)raf=requestAnimationFrame(draw)};draw()
    }
    const fresh=async (mode,email22=false)=>{const x=await call({...query,mode,email22,digest:r.digest});if(v!==generation)throw Error('Filters changed');return x}
    bar.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0'
    if(caps.reports?.includes('print')){
     const hi=current()==='hi'
     // Both platforms select the printer or PDF destination in the system print dialog.
     const print=button(bar,hi?'प्रिंट करें / PDF सहेजें':'Print / Save as PDF',async()=>{
      const report=await fresh('print')
      await platformCall('print',[tableHTML26(report),'attendance'],30000)
     })
     print.style.cssText='flex:0 1 auto;max-width:100%;min-height:44px;white-space:normal'
     bar.prepend(print)
     if(caps.wa_docs?.includes('create'))for(const email22 of [false,true])button(bar,email22?'Email PDF':'Get on WhatsApp',async()=>{try{const v=await fresh('wa',email22);globalThis.gReportFeedback20?.(v)}catch(e){globalThis.gReportFeedback20?.(e.message,true)}})
    }
    if(caps.reports?.includes('export'))button(bar,'Export CSV',async()=>{
     const x=await fresh('export')
     const csv=[x.head,...x.data].map(row=>row.map(z=>'"'+String(z).replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n')
     const a=node('a');a.download='attendance-'+x.from+'-'+x.to+'.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
    })
   })
  }catch(e){msg.textContent=e.message}finally{endLoad?.();loading=false}
 }
}
