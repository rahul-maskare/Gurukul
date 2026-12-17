import {api} from './api.js?v=3.8.1';
import {logout} from './web.js?v=3.8.1';
const $=id=>document.getElementById(id),tr=globalThis.GurukulI18n;
const text=(el,v)=>tr?tr.text(el,v):(el.textContent=v,el);
function n(tag,value,cls=''){const e=document.createElement(tag);if(value!==undefined)text(e,String(value));if(cls)e.className=cls;return e;}
const zone='Asia/Kolkata',day=()=>{const v=Object.fromEntries(new Intl.DateTimeFormat('en-IN',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));return v.year+'-'+v.month+'-'+v.day;},clockFmt=new Intl.DateTimeFormat('en-IN',{timeZone:zone,hour:'numeric',minute:'2-digit',second:'2-digit'}),dateFmt=new Intl.DateTimeFormat('en-IN',{timeZone:zone,weekday:'long',day:'numeric',month:'long',year:'numeric'});
const metrics=[['Present','Present','present'],['Absent','Absent','absent'],['Leave / half-day','leave','leave'],['Not marked','Pending','pending'],['Holiday / weekly off','off','off'],['Conflict','Conflict','conflict']];
export function displayValues(c){return {Present:c.Present||0,Absent:c.Absent||0,leave:(c.Leave||0)+(c['Half-Day']||0)+(c['Comp-off']||0),Pending:c.Pending||0,off:(c.Holiday||0)+(c['Week Off']||0),Conflict:c.Conflict||0};}
export function displayPage(groups,index,size){const pages=Math.max(1,Math.ceil(groups.length/size)),page=((index%pages)+pages)%pages;return {page,pages,items:groups.slice(page*size,page*size+size)};}
let access=null,active=false,epoch=0,busy=false,data=null,verifiedAt=0,page=0,refreshTimer,clockTimer,pageTimer,wake=null,wakeRequest=false;
const content=$('tvContent'),notice=$('tvStatus'),panel=$('ins-tv');
function clearData(){data=null;verifiedAt=0;content.hidden=true;$('tvOverview').replaceChildren();$('tvClasses').replaceChildren();$('tvVerified').textContent='';}
function state(label,kind='normal'){text(notice,label);notice.dataset.kind=kind;}
function card(title,total,c){
 const root=n('article',undefined,'tv-category'),heading=n('div',undefined,'tv-category-head'),big=n('div',undefined,'tv-total');
 heading.append(n('h2',title),big);big.append(n('strong',total),n('small','Total'));root.append(heading);
 const v=displayValues(c),row=n('div',undefined,'tv-metrics');
 for(const [label,key,cls] of metrics){const cell=n('div',undefined,'tv-metric '+cls);cell.append(n('strong',v[key]),n('span',label));row.append(cell);}root.append(row);
 return root;
}
function pageSize(){const w=panel.clientWidth,h=panel.clientHeight;return w>=1200&&h>=650?8:w>=740&&h>=480?6:w>=530?4:2;}
function renderClasses(){
 if(!data)return;const view=displayPage(data.groups,page,pageSize());page=view.page;$('tvPage').textContent=view.pages>1?(view.page+1)+' / '+view.pages:'';
 const out=$('tvClasses');out.replaceChildren();
 if(!view.items.length){out.append(n('p','No class attendance in your authorized scope','tv-empty'));return;}
 for(const g of view.items){const tile=n('article',undefined,'tv-class'),header=n('div',undefined,'tv-class-head'),v=displayValues(g);const name=n('h3');name.textContent=g.name;header.append(name,n('b',g.people));tile.append(header);
 const rail=n('div',undefined,'tv-rail');for(const [label,key,cls] of metrics){const span=n('span',undefined,cls);span.style.flexGrow=String(v[key]);span.style.display=v[key]?'block':'none';rail.append(span);}tile.append(rail);
 const list=n('div',undefined,'tv-class-stats');for(const [label,key,cls] of metrics){if(key==='off'&&!v.off||key==='Conflict'&&!v.Conflict)continue;const metric=n('span',undefined,cls);metric.append(n('b',v[key]),n('small',label));list.append(metric);}tile.append(list);out.append(tile);}
}
function render(){
 const c=data.counts,b=data.breakdown; $('tvOverview').replaceChildren(card('Students',c.students,b.students),card('Teachers',c.teachers,b.teachers),card('Employees',c.employees,b.employees));renderClasses();
 $('tvVerified').textContent='Last verified: '+data.date+' · '+data.time+' IST';content.hidden=false;
}
const numeric=(v,k)=>typeof v?.[k]==='number'&&Number.isFinite(v[k])&&v[k]>=0;
const countKeys=['Present','Absent','Leave','Half-Day','Comp-off','Holiday','Week Off','Pending','Conflict','late'];
const validCounts=v=>countKeys.every(k=>numeric(v,k));
function valid(d){return d&&typeof d.date==='string'&&typeof d.time==='string'&&validCounts(d.counts)&&['students','teachers','employees'].every(k=>numeric(d.counts,k)&&validCounts(d.breakdown?.[k]))&&Array.isArray(d.groups)&&d.groups.every(g=>typeof g.name==='string'&&numeric(g,'people')&&validCounts(g));}
function clock(){
 const date=new Date();$('tvClock').textContent=clockFmt.format(date);$('tvDate').textContent=dateFmt.format(date);
 if(data&&(Date.now()-verifiedAt>120000||data.date!==day())){clearData();state('Waiting for confirmed current-day attendance','warning');}
}
async function refresh(){
 if(!active||busy||document.hidden||!access)return;
 if(access.modules?.tv_display!==true){clearData();state('Waiting for admin to enable TV access','warning');return;}
 const current=epoch;busy=true;$('tvRefresh').disabled=true;state(data?'Refreshing…':'Loading…');
 try{const d=await api('institution',{op:'tvSummary'},{fresh:true,silent:true});if(!active||current!==epoch)return;if(!valid(d))throw Error('Invalid display response');
  if(d.date!==day()){clearData();state('Waiting for confirmed current-day attendance','warning');return;}
  data=d;verifiedAt=Date.now();render();state('Live · Refreshes every minute','live');
 }catch(e){if(!active||current!==epoch)return;
  // Access errors clear the previous counts immediately. Network errors retain
  // only recently confirmed same-day aggregate data, visibly marked stale.
  const msg=String(e?.message||'');const denied=/permission|not released|display.only|session expired|unauthor|unknown institutional/i.test(msg);
  if(denied||!data||Date.now()-verifiedAt>120000||data.date!==day())clearData();
  state(denied?'TV access unavailable — contact administrator':data?'Connection interrupted · Last verified data':'Unable to refresh · Retrying automatically','warning');
 }finally{busy=false;$('tvRefresh').disabled=false;if(active&&current!==epoch)queueMicrotask(refresh);}
}
async function holdScreen(){
 if(!active||document.hidden)return;
 if(!wake&&!wakeRequest&&navigator.wakeLock){wakeRequest=true;try{const lock=await navigator.wakeLock.request('screen');if(!active||document.hidden)await lock.release();else{wake=lock;lock.addEventListener('release',()=>{if(wake===lock)wake=null;});}}catch{}finally{wakeRequest=false;}}
}
function stop(){
 active=false;epoch++;clearInterval(refreshTimer);clearInterval(clockTimer);clearInterval(pageTimer);clearData();document.documentElement.classList.remove('tv-mode');
 if(wake){wake.release().catch(()=>{});wake=null;}
 if(document.fullscreenElement===panel)document.exitFullscreen?.().catch(()=>{});
}
function start(){if(active)return;active=true;epoch++;page=0;document.documentElement.classList.add('tv-mode');clock();holdScreen();refresh();
 clockTimer=setInterval(clock,1000);refreshTimer=setInterval(refresh,60000);pageTimer=setInterval(()=>{if(!document.hidden&&data){page++;renderClasses();}},14000);
}
addEventListener('institutionaccess',e=>{const old=JSON.stringify(access);access=e.detail.permissions||{};const dedicated=access.displayOnly===true;
 document.documentElement.dataset.tvDedicated=String(dedicated);$('tvExit').hidden=dedicated;
 if(active&&old!==JSON.stringify(access)){epoch++;clearData();refresh();}
 if(!panel.hidden)start();
});
addEventListener('sectionchange',e=>{if(e.detail==='tv')start();else if(active)stop();});
document.addEventListener('visibilitychange',()=>{if(active&&!document.hidden){clock();holdScreen();refresh();}});
window.addEventListener('resize',()=>{if(active&&data)renderClasses();},{passive:true});
$('tvRefresh').onclick=refresh;
$('tvFullscreen').hidden=!panel.requestFullscreen;
$('tvFullscreen').onclick=async()=>{try{if(document.fullscreenElement===panel)await document.exitFullscreen();else await panel.requestFullscreen();}catch{state('Full screen is not supported. The display already fits the browser window.','warning');}};
$('tvExit').onclick=()=>{if(access?.displayOnly!==true)dispatchEvent(new CustomEvent('portalnavigate',{detail:'home'}));};
$('tvLogout').onclick=()=>{stop();logout();};
