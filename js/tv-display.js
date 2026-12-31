import {api} from './api.js?v=2026.12.27r5';
import {logout} from './web.js?v=2026.12.22';
const $=id=>document.getElementById(id),tr=globalThis.GurukulI18n;
const text=(el,v)=>tr?tr.text(el,v):(el.textContent=v,el);
function n(tag,value,cls=''){const e=document.createElement(tag);if(value!==undefined)text(e,String(value));if(cls)e.className=cls;return e;}
const zone='Asia/Kolkata',day=()=>{const v=Object.fromEntries(new Intl.DateTimeFormat('en-IN',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));return v.year+'-'+v.month+'-'+v.day;},clockFmt=new Intl.DateTimeFormat('en-IN',{timeZone:zone,hour:'numeric',minute:'2-digit',second:'2-digit'}),dateFmt=new Intl.DateTimeFormat('en-IN',{timeZone:zone,weekday:'long',day:'numeric',month:'long',year:'numeric'});
const metrics=[['Present','Present','present','P'],['Absent','Absent','absent','A'],['Leave / half-day','leave','leave','L'],['Not marked','Pending','pending','M'],['Holiday / weekly off','off','off','H'],['Conflict','Conflict','conflict','C']];
export function displayValues(c){return {Present:c.Present||0,Absent:c.Absent||0,leave:(c.Leave||0)+(c['Half-Day']||0)+(c['Comp-off']||0),Pending:c.Pending||0,off:(c.Holiday||0)+(c['Week Off']||0),Conflict:c.Conflict||0};}
export function attendanceRate(present,total){return total?Math.round(100*present/total):null;}
export function chartFill(values,total){
 if(!total)return 'linear-gradient(var(--tv-empty),var(--tv-empty))';
 let end=0;return 'conic-gradient('+metrics.filter(([,key])=>values[key]>0).map(([,key,cls])=>{const start=end;end+=100*values[key]/total;return 'var(--tv-'+cls+') '+start+'% '+Math.min(100,end)+'%';}).join(', ')+')';
}
// Every class is rendered at once. Select a grid that maximizes the smaller of
// the text-width and card-height ratios. Tiny displays use a dense representation.
export function gridLayout(count,width,height){
 const n=Math.max(1,count),w=Math.max(1,width),h=Math.max(1,height);let best=null;
 for(let cols=1;cols<=n;cols++){
  const rows=Math.ceil(n/cols),gap=w<800?4:8,cellW=(w-(cols-1)*gap)/cols,cellH=(h-(rows-1)*gap)/rows;
  const score=Math.min(cellW/205,cellH/100);
  if(!best||score>best.score)best={cols,rows,cellW,cellH,score,gap};
 }
 const {cellW,cellH}=best;
 return {...best,density:cellW>=195&&cellH>=105?'normal':cellW>=122&&cellH>=72?'compact':'dense',font:Math.max(7,Math.min(19,cellW/10,cellH/5))};
}
let access=null,active=false,epoch=0,busy=false,data=null,verifiedAt=0,refreshTimer,clockTimer,wake=null,wakeRequest=false;
const content=$('tvContent'),notice=$('tvStatus'),panel=$('ins-tv'),grid=$('tvClasses');
function clearData(){data=null;verifiedAt=0;content.hidden=true;panel.dataset.tvWaiting="true";$('tvOverview').replaceChildren();grid.replaceChildren();$('tvLegend').replaceChildren();$('tvClassCount').textContent='';$('tvVerified').textContent='';$('tvRecognition').textContent='';}
function state(label,kind='normal'){text(notice,label);notice.dataset.kind=kind;}
function ring(v,total){
 const el=n('div',undefined,'tv-ring'),center=n('div',undefined,'tv-ring-center'),rate=attendanceRate(v.Present,total);
 el.style.backgroundImage=chartFill(v,total);el.setAttribute('aria-label',rate===null?'No active people':rate+'% present of active people');
 center.append(n('strong',rate===null?'—':rate+'%'),n('small','Present'));el.append(center);return el;
}
function rail(v){
 const el=n('div',undefined,'tv-rail');el.setAttribute('aria-hidden','true');
 for(const [,key,cls] of metrics){const span=n('span',undefined,cls);span.style.flexGrow=String(v[key]);span.style.display=v[key]?'block':'none';el.append(span);}
 return el;
}
function metricList(v,compact=false){
 const list=n('div',undefined,compact?'tv-class-stats':'tv-metrics');
 for(const [label,key,cls,abbr] of metrics){const item=n('div',undefined,cls);item.setAttribute('title',label+': '+v[key]);item.append(n('b',v[key]),n('small',compact?({leave:'Leave/½',off:'Off',Pending:'Pending'}[key]||label):label));if(compact){item.children[1].dataset.short=abbr;item.children[1].dataset.long=item.children[1].textContent}list.append(item);}
 return list;
}
function card(title,total,c,flow){
 const root=n('article',undefined,'tv-category'),heading=n('div',undefined,'tv-category-head'),big=n('div',undefined,'tv-total');
 heading.append(n('h2',title),big);big.append(n('strong',total),n('small','Active'));root.append(heading);
 const v=displayValues(c),body=n('div',undefined,'tv-card-body');body.append(ring(v,total),metricList(v));root.append(body);
 const details=n('div',undefined,'tv-card-details');details.append(n('span','Late: '+c.late,'tv-late'));
 if(flow){details.append(n('span','Open check-ins: '+flow.open),n('span','Checked out: '+flow.closed));if(flow.missing)details.append(n('span','No check-in time: '+flow.missing));}
 else details.append(n('span','Present / active people'));
 root.append(details);return root;
}
function legend(){
 const host=$('tvLegend');host.replaceChildren();
 for(const [label,,cls,abbr] of metrics){const item=n('span',undefined,'tv-key '+cls),dot=n('i');item.append(dot,n('b',abbr),n('span',label));host.append(item);}
}
function fitClasses(){
 if(!data)return;
 const layout=gridLayout(data.groups.length,grid.clientWidth||panel.clientWidth,grid.clientHeight||Math.max(1,panel.clientHeight*.48));
 grid.style.gridTemplateColumns='repeat('+layout.cols+', minmax(0, 1fr))';grid.style.gridTemplateRows='repeat('+layout.rows+', minmax(0, 1fr))';grid.style.gap=layout.gap+'px';grid.style.fontSize=layout.font+'px';grid.dataset.density=layout.density;
 grid.style.setProperty?.('--tv-fit9',Math.max(7,Math.min(layout.font,layout.cellH/7.55,layout.cellW/12))+'px');
 const condensed=layout.cellH<96||layout.cellW<168
 grid.classList.toggle('tight9',condensed)
 for(const label of grid.querySelectorAll?.('small[data-short]')||[]){
  const value=condensed?label.dataset.short:label.dataset.long
  if(label.textContent!==value)label.textContent=value
 }
}
function renderClasses(){
 grid.replaceChildren();legend();
 $('tvClassCount').textContent=data.groups.length+' '+(data.groups.length===1?'class':'classes')+' · '+(data.scope==='institution'?'Whole institution':'Authorized scope');
 if(!data.groups.length){grid.append(n('p','No class attendance in your authorized scope','tv-empty'));return;}
 for(const g of data.groups){
  const tile=n('article',undefined,'tv-class'),header=n('div',undefined,'tv-class-head'),v=displayValues(g),name=n('h3');
  name.textContent=g.name;name.setAttribute('title',g.name);const rate=attendanceRate(v.Present,g.people),count=n('b',(g.people?v.Present+'/':'')+g.people+' · '+(rate===null?'—':rate+'%'));count.setAttribute('title','Active students: '+g.people+' · Present: '+(rate===null?'not applicable':rate+'%'));
  tile.dataset.state=v.Conflict?'conflict':v.Pending?'pending':'ready';header.append(name,count);tile.append(header,rail(v),metricList(v,true));grid.append(tile);
 }
 fitClasses();
}
let lastSummary;
function render(){
 if(data.branding)dispatchEvent(new CustomEvent('schoolbranding',{detail:data.branding}));
 const c=data.counts,b=data.breakdown,total=c.students+c.teachers+c.employees,f=data.staffFlow;
 content.hidden=false;panel.dataset.tvWaiting="false";$('tvOverview').replaceChildren(card(data.scope==='institution'?'Whole-school total':'Authorized total',total,c,f?{open:f.teachers.open+f.employees.open,closed:f.teachers.closed+f.employees.closed,missing:f.teachers.missing+f.employees.missing}:null),card('Students',c.students,b.students),card('Teachers',c.teachers,b.teachers,f?.teachers),card('Employees',c.employees,b.employees,f?.employees));
 $('tvRecognition').textContent=data.recognition?'Staff best · '+data.recognition.month+' · '+data.recognition.score+'/100 · '+data.recognition.winnerCount+' recipient(s)':'';
 $('tvVerified').textContent='Last verified: '+data.date+' · '+data.time+' IST';renderClasses();
}
const numeric=(v,k)=>typeof v?.[k]==='number'&&Number.isSafeInteger(v[k])&&v[k]>=0;
const countKeys=['Present','Absent','Leave','Half-Day','Comp-off','Holiday','Week Off','Pending','Conflict','late'];
const sum=v=>Object.values(displayValues(v)).reduce((a,b)=>a+b,0);
const validCounts=(v,t)=>countKeys.every(k=>numeric(v,k))&&sum(v)===t&&v.late<=v.Present;
export function valid(d){
 if(!d||typeof d.date!=='string'||typeof d.time!=='string'||!['institution','restricted'].includes(d.scope)||!Array.isArray(d.groups))return false;
 const kinds=['students','teachers','employees'],c=d.counts,b=d.breakdown;
 if(!kinds.every(k=>numeric(c,k)&&validCounts(b?.[k],c[k])))return false;
 if(!validCounts(c,kinds.reduce((a,k)=>a+c[k],0))||!countKeys.every(k=>c[k]===kinds.reduce((a,t)=>a+b[t][k],0)))return false;
 if(!d.groups.every(g=>typeof g.name==='string'&&g.name.trim()&&numeric(g,'people')&&validCounts(g,g.people))||new Set(d.groups.map(g=>g.name)).size!==d.groups.length||d.groups.reduce((a,g)=>a+g.people,0)!==c.students||!countKeys.every(k=>b.students[k]===d.groups.reduce((a,g)=>a+g[k],0)))return false;
 if(d.recognition!=null&&(!/^20\d{2}-\d{2}$/.test(d.recognition.month)||!Number.isFinite(d.recognition.score)||d.recognition.score<0||d.recognition.score>100||!numeric(d.recognition,'winnerCount')||!d.recognition.winnerCount||d.scope!=='institution'))return false;
 return ['teachers','employees'].every(k=>{const f=d.staffFlow?.[k];return ['open','closed','missing'].every(x=>numeric(f,x))&&f.open+f.closed+f.missing===b[k].Present;});
}
function clock(){
 const date=new Date();$('tvClock').textContent=clockFmt.format(date);$('tvDate').textContent=dateFmt.format(date);
 if(data&&(Date.now()-verifiedAt>120000||data.date!==day())){clearData();state('Waiting for confirmed current-day attendance','warning');}
}
async function refresh(){
 if(!active||busy||document.hidden||!access)return;
 if(access.modules?.tv_display!==true){clearData();text($('tvAccessTitle'),'Access unavailable');panel.setAttribute('aria-label','Access unavailable');state('Contact administrator to restore authorized access','warning');return;}
 const endLoad=data?null:globalThis.gActivity?.();const current=epoch;busy=true;$('tvRefresh').disabled=true;state(data?'Refreshing…':'');
 try{const d=await api('institution',{op:'tvSummary'},{fresh:true,silent:true});if(!active||current!==epoch)return;if(!valid(d))throw Error('Invalid display response');
  if(d.date!==day()){clearData();state('Waiting for confirmed current-day attendance','warning');return;}
  text($('tvAccessTitle'),'TV Analytical Dashboard');panel.setAttribute('aria-label','TV Analytical Dashboard');const signature=value=>JSON.stringify({...value,time:undefined});
  const nextSummary=signature(d),changed=!data||lastSummary!==nextSummary;lastSummary=nextSummary;data=d;verifiedAt=Date.now();
  if(changed)render();else $('tvVerified').textContent='Last verified: '+d.date+' · '+d.time+' IST';state('Live · Refreshes every minute','live');
 }catch(e){if(!active||current!==epoch)return;
  // Access errors clear the previous counts immediately. Network errors retain
  // only recently confirmed same-day aggregate data, visibly marked stale.
  const msg=String(e?.message||'');const denied=/permission|not released|display.only|session expired|unauthor|unknown institutional/i.test(msg);
  if(denied||!data||Date.now()-verifiedAt>120000||data.date!==day())clearData();
  if(denied){text($('tvAccessTitle'),'Access unavailable');panel.setAttribute('aria-label','Access unavailable');}
  state(denied?'Access unavailable — contact administrator':data?'Connection interrupted · Last verified data':'Unable to refresh · Retrying automatically','warning');
 }finally{endLoad?.();busy=false;$('tvRefresh').disabled=false;if(active&&current!==epoch)queueMicrotask(refresh);}
}
async function holdScreen(){
 if(!active||document.hidden)return;
 if(!wake&&!wakeRequest&&navigator.wakeLock){wakeRequest=true;try{const lock=await navigator.wakeLock.request('screen');if(!active||document.hidden)await lock.release();else{wake=lock;lock.addEventListener('release',()=>{if(wake===lock)wake=null;});}}catch{}finally{wakeRequest=false;}}
}
function stop(){
 active=false;epoch++;clearInterval(refreshTimer);clearInterval(clockTimer);clearData();document.documentElement.classList.remove('tv-mode');
 if(wake){wake.release().catch(()=>{});wake=null;}
 closeViewer();leaveFull();
}
function start(){if(active)return;active=true;epoch++;document.documentElement.classList.add('tv-mode');clock();holdScreen();refresh();
 clockTimer=setInterval(clock,1000);refreshTimer=setInterval(refresh,60000);
}
addEventListener('institutionaccess',e=>{const old=JSON.stringify(access);access=e.detail.permissions||{};const dedicated=access.displayOnly===true;
 document.documentElement.dataset.tvDedicated=String(dedicated);$('tvExit').hidden=dedicated;
 if(active&&old!==JSON.stringify(access)){epoch++;clearData();refresh();}
 if(!panel.hidden)start();
});
addEventListener('sectionchange',e=>{if(e.detail==='tv')start();else if(active)stop();});
document.addEventListener('visibilitychange',()=>{if(active&&!document.hidden){clock();holdScreen();refresh();}});
window.addEventListener('resize',()=>{if(active&&data)fitClasses();},{passive:true});
if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(active&&data)fitClasses();}).observe(grid);
$('tvRefresh').onclick=refresh;
const fullButton=$('tvFullscreen');
const hostFrame=window.frameElement;
const outer=hostFrame?.ownerDocument;
const fullElement=d=>d&&(d.fullscreenElement||d.webkitFullscreenElement||d.msFullscreenElement);
const owner=()=>fullElement(document)===panel?document:
 outer&&fullElement(outer)===hostFrame?outer:null;
function updateFull(){
 const label=owner()?'Exit full screen':panel.classList.contains('tv-fit')?'Exit fit':'Full screen';
 text(fullButton,label);
 fullButton.setAttribute('aria-pressed',String(!!owner()||panel.classList.contains('tv-fit')));
 fullButton.title=label==='Exit fit'?'Using the full browser area. TV menus are controlled by the browser.':label;
}
async function leaveFull(){
 panel.classList.remove('tv-fit');
 const d=owner();
 if(d)try{await (d.exitFullscreen||d.webkitExitFullscreen||d.msExitFullscreen).call(d);}catch{}
 updateFull();
}
for(const d of [document,outer].filter(Boolean)){
 for(const event of ['fullscreenchange','webkitfullscreenchange','MSFullscreenChange'])
  d.addEventListener(event,updateFull);
 if(d===outer){
  addEventListener('pagehide',()=>d.removeEventListener(event,updateFull));
  addEventListener('pageshow',()=>d.addEventListener(event,updateFull));
 }
}
fullButton.hidden=false;
fullButton.onclick=async()=>{
 if(owner()||panel.classList.contains('tv-fit'))return leaveFull();
 // Ask the outer page to expand its own staff frame before trying the inner panel.
 for(const target of [hostFrame,panel]){
  if(!target)continue;
  const d=target.ownerDocument,enter=target.requestFullscreen||target.webkitRequestFullscreen||target.msRequestFullscreen;
  if(!enter||d.fullscreenEnabled===false)continue;
  try{
   await enter.call(target);
   if(!active)return leaveFull();
   updateFull();return;
  }catch{}
 }
 panel.classList.add('tv-fit');
 updateFull();
};
const liveButton=n('button','Live','ghost');
liveButton.id='tvPublicLive';liveButton.type='button';
liveButton.title='Watch public live stream';
liveButton.setAttribute('aria-label',liveButton.title);
fullButton.after(liveButton);
const style=n('style');
style.textContent=`
html body #portal #ins-tv.tv-fit{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;padding:3px!important}
html body #portal #ins-tv .tv-buttons{width:100%;display:flex!important;gap:4px;justify-content:center}
html body #portal #ins-tv .tv-buttons button{min-width:0!important;min-height:32px!important;width:auto!important;height:auto!important;padding:5px 7px!important;font-size:clamp(12px,1.45vh,22px)!important;white-space:nowrap}
html body #portal #ins-tv .tv-buttons button svg,html body #portal #ins-tv .tv-buttons button::before{display:none!important}
#ins-tv #tvViewer{position:absolute;inset:0;z-index:100;display:block;width:100%;height:100%;background:#101927}
#ins-tv #tvViewer iframe{display:block;border:0;width:100%;height:100%}
html body #portal #ins-tv #tvReturn{position:absolute;top:12px;left:12px;z-index:1;background:#12344d!important;color:#fff!important;border:1px solid #8cd4d4!important;padding:10px 16px!important;width:auto!important}
#ins-tv #tvReturn:focus-visible{outline:3px solid #ffba63!important}
`;
document.head.append(style);
let viewer;
function closeViewer(){
 if(!viewer)return;
 viewer.remove();viewer=null;
 for(const el of panel.children)if(el.hasAttribute('data-tv-inert')){
  el.removeAttribute('inert');el.removeAttribute('data-tv-inert');
 }
 if(active)liveButton.focus();
}
liveButton.onclick=()=>{
 if(viewer||!active)return;
 viewer=n('div');viewer.id='tvViewer';
 const back=n('button','← Dashboard'),frame=n('iframe');
 back.id='tvReturn';back.type='button';back.onclick=closeViewer;
 frame.title='Public school broadcast';frame.allow="autoplay; fullscreen 'none'";
 frame.referrerPolicy='no-referrer';
 frame.src=new URL('../watch/index.html?tv=1',import.meta.url).href;
 for(const el of panel.children)if(!el.hasAttribute('inert')){
  el.setAttribute('inert','');el.setAttribute('data-tv-inert','');
 }
 frame.onload=()=>{
  const doc=frame.contentDocument;
  if(!doc)return;
  const onKey=e=>{if(e.key==='Escape'){e.preventDefault();closeViewer();}};
  doc.addEventListener('keydown',onKey);
  doc.addEventListener('load',e=>{
   if(e.target.tagName==='IFRAME')e.target.contentDocument?.addEventListener('keydown',onKey);
  },true);
 };
 viewer.append(back,frame);panel.append(viewer);back.focus();
};
document.addEventListener('keydown',e=>{
 if(active&&viewer&&(e.key==='Escape'||e.key==='Backspace')){e.preventDefault();closeViewer();}
});
$('tvExit').onclick=()=>{if(access?.displayOnly!==true)dispatchEvent(new CustomEvent('portalnavigate',{detail:'home'}));};
$('tvLogout').onclick=()=>{stop();logout();};
