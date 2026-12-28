// Presentation only. Actions stay with their original, permission-scoped controllers.
const $=id=>document.getElementById(id)
const paths={
 web:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q4 12 12 22Q20 12 12 2',
 menu:'M4 6h16M4 12h16M4 18h16',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',send:'m3 3 18 9-18 9 4-9zM7 12h13',
 up:'M12 21V4M4 12l8-8 8 8',share:'M5 11H3v10h18V11h-2M12 15V2m-6 6 6-6 6 6',
 analytics:'M3 3v18h18M8 17v-5m5 5V5m5 12V9',mine:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 class:'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v8',
 employee:'M8 9a4 4 0 1 0 0-8 4 4 0 1 0 0 8M1 21v-2a7 7 0 0 1 14 0v2M16 2a4 4 0 0 1 0 8m2 3q5 1 5 8',
 exam:'M8 3H4v18h16V3h-4M8 2h8v4H8zM8 13l3 3 6-6',
 reports:'M5 2h10l4 4v16H5zM9 11h6M9 16h6M14 2v5h5',tv:'M2 4h20v14H2zM8 22h8M12 18v4',
 mail:'M2 5h20v14H2zM2 5l10 8L22 5',developer:'m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
 permissions:'M12 2l9 4v5q0 7-9 11-9-4-9-11V6zM8 12l3 3 5-6',live:'M3 5h12v14H3zM15 10l6-4v12l-6-4',
 office:'M2 21h20M5 21V3h14v18M9 7h1m4 0h1M9 11h1m4 0h1M10 21v-5h4v5',
 studio:'M3 3h18v18H3zM3 9h18M9 9v12',desk:'M3 4h18v13H3zM8 21h8M12 17v4M7 8h10M7 12h6',
 operations:'M3 6h6m4 0h8M3 18h10m4 0h4M9 4h4v4H9zM13 16h4v4h-4z'
}
function icon(key){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path')
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('softIcon')
 path.setAttribute('d',paths[key]||paths.grid);svg.append(path);return svg
}
function button(label,key,fn){
 const b=document.createElement('button')
 b.type='button';b.title=label;b.setAttribute('aria-label',label);b.append(icon(key));b.onclick=fn;return b
}
export function publicTools(main,lang){
 const hi=lang==='hi',bar=document.createElement('nav'),menu=document.createElement('dialog')
 bar.className='softTools no-print';menu.className='softMenu';bar.ariaLabel=hi?'वेबसाइट':'Website'
 const input=document.createElement('input')
 input.type='search';input.placeholder=hi?'अनुभाग खोजें':'Find a section';input.setAttribute('aria-label',input.placeholder)
 menu.append(button(hi?'बंद करें':'Close','up',()=>menu.close()),input)
 const empty=document.createElement('p');empty.hidden=true;empty.textContent=hi?'कोई परिणाम नहीं':'No matching sections'
 const links=[]
 for(const part of main.querySelectorAll('[data-kind]')){
  const title=part.querySelector('h1,h2,h3')?.textContent.trim()
  if(!title||part.hidden)continue
  const b=button(title,'list',()=>{menu.close();part.scrollIntoView({block:'center'})})
  b.append(title);menu.append(b);links.push(b)
 }
 input.oninput=()=>{for(const b of links)b.hidden=!b.title.toLowerCase().includes(input.value.trim().toLowerCase());empty.hidden=links.some(b=>!b.hidden)}
 menu.append(empty)
 if(links.length)bar.append(button(input.placeholder,'list',()=>{menu.showModal();input.focus()}))
 if(navigator.share||navigator.clipboard)bar.append(button(hi?'साझा करें':'Share website','share',async e=>{
  const b=e.currentTarget,url=location.origin+location.pathname
  try{if(navigator.share)return await navigator.share({url});await navigator.clipboard.writeText(url);b.textContent=hi?'कॉपी':'Copied'}
  catch(err){if(err.name==='AbortError')return;b.textContent=hi?'पुनः':'Retry'}
  setTimeout(()=>b.replaceChildren(icon('share')),1800)
 }))
 const mode=button(hi?'रंग बदलें':'Change appearance','night',()=>{
  const root=document.documentElement
  const value=root.dataset.appearance==='dark'?'light':'dark'
  root.dataset.appearance=value
  try{localStorage.setItem('gurukul.appearance',value)}catch{}
 })
 bar.append(mode)
 bar.append(button(hi?'ऊपर':'Back to top','up',()=>window.scrollTo(0,0)))
 const more=button(hi?'वेबसाइट टूल':'Website tools','menu',()=>expand(!bar.classList.contains('openTools')))
 more.className='moreTools'
 function expand(open){
  more.setAttribute('aria-expanded',String(open))
  bar.classList.toggle('openTools',open)
  more.replaceChildren(icon(open?'close':'menu'))
 }
 expand(false)
 bar.append(more)
 bar.addEventListener('click',e=>{if(!more.contains(e.target)&&e.target!==more&&e.target.closest('button')!==more)expand(false)},true)
 bar.addEventListener('keydown',e=>{if(e.key==='Escape'){expand(false);more.focus()}})
 bar.addEventListener('focusout',e=>{if(e.relatedTarget&&!bar.contains(e.relatedTarget))expand(false)})
 main.after(bar,menu)
 const symbols={philosophy:'office',wings:'class',admissions:'exam',notices:'reports',news:'web',gallery:'grid',media:'live',donate:'share',testimonials:'employee',contact:'mail'}
 for(const section of main.querySelectorAll('[data-kind]')){
  const h=section.querySelector('h2'),key=symbols[section.dataset.kind]
  if(h&&key&&!h.querySelector('svg,i,img'))h.dataset.bentoIcon=key
 }
}
export function cmsShortcut(link){
 const title=link.textContent
 link.title=title;link.setAttribute('aria-label',title);link.replaceChildren(icon('web'))
 // Only static files. Never fetch staff data until the editor is opened.
 const warm=()=>{
  if(!link.isConnected||navigator.connection?.saveData||document.hidden||$('softWarm'))return
  const tag=document.createElement('link')
  tag.id='softWarm';tag.rel='modulepreload';tag.href=new URL('../editor.js?v=28u7',import.meta.url);document.head.append(tag)
 }
 if(window.requestIdleCallback)requestIdleCallback(warm);else setTimeout(warm,1200)
}
export function toolIcon(tile, fallback){
 const key=tile.id==='websiteManager320'?'web':tile.dataset.tab||tile.dataset.open?.replace(/^m-/,'')
 const alias={config:'operations',directory:'employee',user:'employee',pupil:'class',reset:'permissions',holiday:'mine',classes:'class',csv:'reports',promote:'class',leave:'mine','manage-users':'employee'}
 return Object.hasOwn(paths,alias[key]||key)?icon(alias[key]||key):fallback
}
function dashboard(){
 const root=$('portal'),home=root.querySelector('[data-panel=home]'),nav=$('bottomNav')
 if(!home||!nav||$('softRail'))return
 const rail=document.createElement('nav'),switcher=document.createElement('div'),command=document.createElement('form')
 rail.id='softRail';rail.className='no-print';rail.ariaLabel=nav.ariaLabel||'Quick navigation'
 // Reparent the single control without cloning its listeners.
 const toggle=$('menu'), slot=document.createComment('compact navigation')
 toggle.before(slot)
 const original=[...toggle.childNodes],wide=matchMedia('(min-width:940px)')
 function layout(){
  const desktop=wide.matches
  if(desktop)rail.prepend(toggle)
  else slot.after(toggle)
  toggle.dataset.mode=desktop?'rail':'drawer'
  toggle.classList.toggle('nav-icon',!desktop)
  toggle.replaceChildren(...(desktop?[icon('menu')]:original))
  toggle.title='Open navigation menu'
  toggle.setAttribute('aria-label',toggle.title)
  toggle.setAttribute('aria-controls','drawer')
  toggle.setAttribute('aria-expanded',String($('drawer').open))
 }
 layout()
 if(wide.addEventListener)wide.addEventListener('change',layout)
 else wide.addListener(layout)
 for(const source of nav.querySelectorAll('button')){
  const text=source.title||source.ariaLabel||source.textContent.trim(),b=button(text,'grid',()=>source.click())
  const label=document.createElement('span');label.textContent=text
  const refresh=()=>{
   b.hidden=source.hidden;b.disabled=source.disabled
   b.dataset.on=source.dataset.active||String(source.getAttribute('aria-current')==='page')
   const pic=$('me')
   b.replaceChildren(source.id==='glassProfileOpen'&&pic&&!pic.hidden&&pic.src?Object.assign(new Image(),{src:pic.src,alt:''}):source.querySelector('svg')?.cloneNode(true)||icon('grid'),label)
  }
  refresh();rail.append(b)
  const observe=new MutationObserver(refresh)
  observe.observe(source,{attributes:true,attributeFilter:['hidden','disabled','data-active','aria-current']})
  if(source.id==='glassProfileOpen'&&$('me'))observe.observe($('me'),{attributes:true,attributeFilter:['src','hidden']})
 }
 switcher.className='softView'
 switcher.setAttribute('role','group')
 switcher.setAttribute('aria-label','Module layout')
 const view=list=>{
  try{localStorage.setItem('gurukul.moduleView',list?'list':'grid')}catch{}
  root.classList.toggle('softList',list)
  Array.from(switcher.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(Boolean(i)===list)))
 }
 switcher.append(button('Grid view','grid',()=>view(false)),button('List view','list',()=>view(true)));
 let listMode=false
 try{listMode=localStorage.getItem('gurukul.moduleView')==='list'}catch{}
 view(listMode)
 home.querySelector('.home-welcome')?.append(switcher)
 home.querySelectorAll('.action-symbol').forEach(el=>{const b=el.closest('button');if(b)el.replaceChildren(icon(b.dataset.tab||b.dataset.open?.slice(2)))})
 command.id='softCommand';command.className='no-print'
 const q=document.createElement('input'),go=button('Search','send',null)
 q.placeholder='Search tools and records…';q.setAttribute('aria-label',q.placeholder);q.type='search';go.type='submit'
 command.append(q,go)
 command.onsubmit=e=>{
  e.preventDefault()
  dispatchEvent(new CustomEvent('bentosearch',{detail:q.value}))
  if($('m-ux-search').open)q.value=''
 }
 root.append(rail);home.append(command)
 addEventListener('navigationaccess',e=>{
  const enabled=e.detail?.home===true
  rail.hidden=command.hidden=!enabled
  document.body.classList.toggle('hasBentoNav',enabled)
 })
}
if(typeof document!=='undefined'){
 const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('../../css/bento.css?v=2026.12.27r5',import.meta.url)
 document.head.append(style)
}

// Shared icon masks leave button text, accessible names and event targets intact.
Object.assign(paths,{
 spark:'M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3ZM19 2v6M16 5h6',
 voice:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6',
 calendar:'M4 5h16v16H4zM8 2v6M16 2v6M4 11h16M8 16h3',
 money:'M5 4h14M5 9h14M9 4a5 5 0 0 1 0 10H6l9 8',
 chat:'M4 3h16v14H10l-6 4zM8 8h8M8 12h5',
 photo:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M15 8h1',
 save:'M4 3h12l5 5v13H3V3zM8 3v6h8V3M7 21v-8h10v8',
 add:'M12 4v16M4 12h16',close:'M5 5l14 14M5 19 19 5',
 download:'M12 2v13M6 9l6 6 6-6M3 15v6h18v-6',print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',
 refresh:'M21 3v6h-6M3 21v-6h6M21 9A9 9 0 0 0 4 8M3 15a9 9 0 0 0 17 1',
 edit:'M3 21l2-6L17 3l4 4-12 12zM14 6l4 4',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 ok:'M3 12l6 6L21 5',key:'M15 4h6v16h-6M2 12h14M10 6l6 6-6 6',
 night:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z',back:'M21 12H3M10 5l-7 7 7 7'
})
const cues=[
 [/^stop$|^clear conversation/i,'close'],[/microphone|^mic$|listen|voice|speak|read aloud|audio/i,'voice'],[/\bai\b|assistant|intelligence|smart/i,'spark'],
 [/photo|gallery|image|ocr|scan/i,'photo'],[/payroll|salary|payslip|fees|payment/i,'money'],
 [/calendar|timetable|date|schedule|holiday|leave/i,'calendar'],[/conversation|chat|message|notice|announcement|reply/i,'chat'],
 [/email|inbox/i,'mail'],[/tools|advanced|preferences|options/i,'operations'],[/next|continue|open/i,'send'],
 [/delete|remove|हटाएँ/i,'trash'],[/cancel|close|बंद/i,'close'],[/sign in|login|log out|लॉगिन/i,'key'],
 [/live stream/i,'live'],[/print|प्रिंट/i,'print'],[/upload|import|अपलोड/i,'up'],[/excel|download|export|डाउनलोड/i,'download'],
 [/save|submit|apply|publish|सहेज|जमा/i,'save'],[/add|new |create|जोड़/i,'add'],[/edit|update|change|बदल/i,'edit'],
 [/mark|approve|check.in|check.out|स्वीकृत/i,'ok'],[/whatsapp|send|share|भेज/i,'send'],[/back|previous|वापस/i,'back'],
 [/retry|refresh|sync|reload/i,'refresh'],[/search|find|filter|खोज/i,'search'],[/setting|config|manage/i,'operations'],
 [/student|class|admission|प्रवेश/i,'class'],[/report|pdf|view|preview/i,'reports'],[/permission|security/i,'permissions'],
 [/attendance|shift|उपस्थिति/i,'mine'],[/employee|staff|teacher|user/i,'employee'],[/exam|marks/i,'exam'],[/dashboard|analytics/i,'analytics']
]
function decorate(root){
 const sel='button,h2,h3,#portal summary,dialog summary'
 for(const el of root.matches(sel)?[root]:root.querySelectorAll(sel)){
  if(el.closest('#bottomNav,#softRail,.softTools,.softView,.tv-class-grid,#uxHomeGroups,[data-kind],.print-only')||el.querySelector('svg,img,i,.action-symbol')||el.matches('.nav-icon,.previewClose,[role=switch]'))continue
  const text=el.textContent.trim()
  if(text.length<2||text.length>74||!/[a-zA-Z\u0900-\u097f]/.test(text))continue
  const key=el.closest('.g-compose')&&el.getAttribute('aria-label')==='Microphone'?'voice':cues.find(([pattern])=>pattern.test(text))?.[1]||(el.closest('#portal,dialog')?'grid':el.tagName==='BUTTON'?null:'grid')
  if(key)el.dataset.bentoIcon=key
  else delete el.dataset.bentoIcon
 }
}
function themeTools(){
 const root=document.documentElement
 if($('portal'))return // Staff appearance controller follows the saved preference.
 const mq=matchMedia('(prefers-color-scheme: dark)')
 const update=()=>{
  let value='system'
  try{value=localStorage.getItem('gurukul.appearance')||value}catch{}
  root.dataset.appearance=['light','dark'].includes(value)?value:mq.matches?'dark':'light'
 }
 update();mq.addEventListener?.('change',update);window.addEventListener('storage',update)
 window.addEventListener('pageshow',update)
}
function installSoft(){
 themeTools()
 const style=document.createElement('style')
 style.textContent='@media screen{'+Object.keys(paths).map(key=>{
  const svg=icon(key)
  for(const [k,v] of Object.entries({xmlns:svg.namespaceURI,stroke:'black','stroke-width':1.9,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'}))svg.setAttribute(k,v)
  return '[data-bento-icon="'+key+'"]{--symbol:url("data:image/svg+xml,'+encodeURIComponent(svg.outerHTML)+'")}'
 }).join('')+'}'
 document.head.append(style)
 if($('portal'))dashboard()
 decorate(document.body)
 new MutationObserver(changes=>{
  const targets=new Set()
  for(const change of changes){
   if(change.target.matches?.('button,h2,h3,summary'))targets.add(change.target)
   for(const node of change.addedNodes)if(node.nodeType===1&&!node.closest('[data-kind]')&&!node.matches('svg,path,option,td,th,img'))targets.add(node)
  }
  for(const node of targets)if(node.isConnected)decorate(node)
 }).observe(document.body,{childList:true,subtree:true})
}
if(typeof document!=='undefined')installSoft()

// Contrast is resolved against the tinted surface and worst-case glass backdrops.
function adaptivePalette(){
 const html=document.documentElement
 const rgb=h=>h.match(/[a-f0-9]{2}/gi).map(x=>parseInt(x,16))
 const mix=(a,b,t)=>a.map((x,i)=>Math.round(x*(1-t)+b[i]*t))
 const lum=c=>c.reduce((s,v,i)=>s+[.2126,.7152,.0722][i]*(v<=10?v/3294.6:((v/255+.055)/1.055)**2.4),.05)
 const ratio=(a,b)=>Math.max(lum(a)/lum(b),lum(b)/lum(a))
 function update(){
  const dark=html.dataset.appearance==='dark',base=rgb(dark?'252931':'eceef1'),end=rgb(dark?'ffffff':'000000')
  for(const [key,hex] of Object.entries({blue:'1167ca',green:'13834e',red:'ce3146',orange:'d95a1b',purple:'8548df',teal:'00837c',indigo:'5255c9',pink:'c22c7c',amber:'bf7500',cyan:'0084ad'})){
   const raw=rgb(hex),wash=mix(base,raw,dark?.19:.09)
   const surfaces=[base,wash,mix(base,end,.12),mix(wash,end,.06)]
   let ink=raw
   for(let step=1;step<=20&&surfaces.some(c=>ratio(c,ink)<4.6);step++)ink=mix(raw,end,step/20)
   html.style.setProperty('--tone-'+key,'rgb('+ink+')')
   html.style.setProperty('--wash-'+key,'rgb('+wash+')')
  }
 }
 update()
 new MutationObserver(update).observe(html,{attributes:true,attributeFilter:['data-appearance']})
 document.addEventListener('visibilitychange',()=>html.classList.toggle('motionPaused',document.hidden))
}
if(typeof document!=='undefined'&&document.getElementById('portal'))adaptivePalette()
