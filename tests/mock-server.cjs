/** Local, synthetic fixture. Never connects to the school deployment. Uses actual backend route/business functions. */
const fs=require('fs'),path=require('path'),vm=require('vm'),http=require('http'),crypto=require('crypto');
const root=path.resolve(__dirname,'..');const assets=fs.existsSync(path.join(root,'website'))?path.join(root,'website'):root;
const photo='data:image/png;base64,'+fs.readFileSync(path.join(root,'tests/fixture-logo.png')).toString('base64');
const store=new Map(), audits=[], emails=[], fails=new Map();
const clone=x=>JSON.parse(JSON.stringify(x));
const now='2026-12-16';
const source=fs.readFileSync(path.join(root,'backend/Code.gs'),'utf8')
 .replace(/const (fmt|props|users|audit|logError|logLogin) =/g,'let $1 =');
const context=vm.createContext({console,SpreadsheetApp:{flush(){}}, fixture:{store,audits,emails,fails,photo,now,clone},Utilities:{
 getUuid:()=>crypto.randomUUID(),base64Decode:s=>[...Buffer.from(s,'base64')],newBlob:(bytes,mime,name)=>({bytes,mime,name}),computeHmacSha256Signature:(m,k)=>[...crypto.createHmac('sha256',k).update(m).digest()],
 computeDigest:(a,m)=>[...crypto.createHash('sha256').update(m).digest()],DigestAlgorithm:{SHA_256:'SHA'},
 formatDate:(d,t,p)=>String(p)
},CacheService:{getScriptCache:()=>({get:k=>fails.get(k),put:(k,v)=>fails.set(k,v),remove:k=>fails.delete(k)})},Session:{getScriptTimeZone:()=>'Asia/Kolkata',getEffectiveUser:()=>({getEmail:()=>'sender@example.invalid'})},MailApp:{getRemainingDailyQuota:()=>100,sendEmail:(...a)=>emails.push(a)}});
vm.runInContext(source+'\n'+fs.readFileSync(path.join(root,'backend/AcademicExam.gs'),'utf8')+'\n'+fs.readFileSync(path.join(root,'backend/Institutional.gs'),'utf8')+'\n'+fs.readFileSync(path.join(root,'backend/Email.gs'),'utf8')+`
const db=fixture.store;
function table(n){if(!db.has(n))db.set(n,[]);return db.get(n);}
rows=(name,head)=>{const data=fixture.clone(table(name));if(requestRows)requestRows.set(name,data);return data;};
save=(name,head,obj)=>{let list=table(name);let idx=obj._row?list.findIndex(x=>x._row===obj._row):-1;let row={...obj,_row:idx>=0?list[idx]._row:list.length+2};if(idx>=0)list[idx]=fixture.clone(row);else list.push(fixture.clone(row));obj._row=row._row;if(requestRows)requestRows.delete(name);};
users=()=>rows(USERS);
promotionMoveBatch=(students,target)=>{for(const student of students){const updated={...student,Class_Or_Dept:target};save(USERS,HEAD[USERS],updated);student.Class_Or_Dept=target;}};
promotionCompleteBatch=records=>{for(const r of records)save(PROMOTION_TAB,PROMOTION_HEAD,r);};
sheet=(name,head)=>{
 const t=table(name);return {
 getLastRow:()=>t.length+1,getMaxRows:()=>10000,insertRowsAfter:()=>{},
 appendRow:values=>{const r=Object.fromEntries(head.map((k,i)=>[k,values[i]]));save(name,head,r);},
 getRange:(start,col,n,width)=>({setNumberFormat(){return this;},setValues(matrix){for(let i=0;i<matrix.length;i++){const rec=Object.fromEntries(head.map((k,j)=>[k,matrix[i][j]]));const row=start+i;if(row>1)save(name,head,{...rec,...(t.some(x=>x._row===row)?{_row:row}:{})});}return this;},getDisplayValues(){return start===1?[head]:t.slice(start-2,start-2+n).map(r=>head.map(k=>String(r[k]??'')));}})
 };
};
openDb=(kind,year)=>({getSheetByName:tab=>db.has(kind+'@'+year+'|'+tab)?{}:null});

fmt=(p,d)=>{const date=d||new Date('2026-12-16T10:30:00Z');const m=date.getUTCMonth()+1,y=date.getUTCFullYear(),n=date.getUTCDate();return ({
 'yyyy-MM-dd':d?date.toISOString().slice(0,10):fixture.now,'yyyy-MM':y+'-'+String(m).padStart(2,'0'),'yyyy':String(y),'M':String(m),'MMMM':['January','February','March','April','May','June','July','August','September','October','November','December'][m-1],
 'dd-MM-yyyy':String(n).padStart(2,'0')+'-'+String(m).padStart(2,'0')+'-'+y,'EEEE':['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][date.getUTCDay()],
 'H':'11','m':'20','hh:mm a':'11:20 AM','yyyy-MM-dd HH:mm:ss':fixture.now+' 11:20:00'})[p]||fixture.now;};
// Legacy regression scenarios run in a fully entitled staging school under temporary support approval.
const testProperties=new Map([['TOKEN_SECRET','local_test_secret'],['GURUKUL_SCHOOL_POLICY',JSON.stringify({core:false})],['GURUKUL_SUPPORT_UNTIL',new Date(Date.now()+3600000).toISOString()],['GURUKUL_SUPPORT_REASON','Synthetic test suite'],['GURUKUL_SUPPORT_MODULES',Object.keys(INS_MODULES).join(',')]]);
props=()=>({getProperty:k=>testProperties.get(k)||null,setProperty:(k,v)=>testProperties.set(k,v),deleteProperty:k=>testProperties.delete(k)});
audit=(u,act,detail)=>fixture.audits.push({actor:u.UserID,role:insActualRole_(u),action:act,detail});
logError=()=>{};logLogin=()=>{};savePhoto=()=>fixture.photo;privateStudentPhoto=()=> 'TEST_PRIVATE_PHOTO';centralStudentPhoto=(u,p)=>p.PrivatePhotoID?fixture.photo:u.PhotoUrl||'';
const C={ORG_TITLE:'Gurukul School Devtola',BRANCH_NAME:'MAIN CAMPUS',TARGET_LAT:'21.82',TARGET_LNG:'80.2',RADIUS_METERS:'100',SHIFT_START:'10:00',SHIFT_END:'18:30',GRACE_MINS:'15',ACADEMIC_SESSION:'2026-27'};
for(const [Key,Value] of Object.entries(C))save('Config',HEAD.Config,{Key,Value});
for(const Name of ['Class 5','Class 6'])save('Classes|Class_Master',CLASS_HEAD,{ClassID:Name,Name,Active:'TRUE'});
function fixtureUser(id,name,role,cls,p={},active='TRUE'){save(USERS,HEAD[USERS],{UserID:id,FullName:name,Role:role,Class_Or_Dept:cls,Email:'test@example.invalid',Phone:'0123456789',Active:active,Permissions_JSON:JSON.stringify(p),PasswordHash:role==='STUDENT'?'':hash('TestPass123','test'),DeviceID:'',PhotoUrl:''});}
fixtureUser('ADMIN','Test Admin','ADMIN','');
fixtureUser('T1','Test Teacher','TEACHER','Class 5',{can_admit_students:true,can_edit_student_profiles:true,can_print_student_cards:true,can_mark_student_attendance:true});
fixtureUser('T2','Unassigned Teacher','TEACHER','Class 6',{can_mark_student_attendance:true});
fixtureUser('E1','Test Employee','EMPLOYEE','');
fixtureUser('X1','Inactive User','TEACHER','Class 5',{},'FALSE');
fixtureUser('S001','Test Student One','STUDENT','Class 5');
fixtureUser('S002','Test Student Two','STUDENT','Class 5');
fixtureUser('S003','Test Student Three','STUDENT','Class 6');
for(const id of ['S001','S002','S003'])save('Directory|Student_Admission',ADMISSION_FIELDS,{ID:id,Father:'Test Father',Mother:'Test Mother',DOB:'2018-01-01',BloodGroup:'O+',Address:'Test address',PrivatePhotoID:'TEST_PRIVATE_PHOTO'});
save('Students@2026|December',STUDENT,{Date:fixture.now,StudentID:'S001',Class:'Class 5',Status:'Absent',Remarks:'Prior record'});
// Regression fixtures represent an existing institution whose developer explicitly
// published the original modules and whose admin allocated them to fixture staff.
for(const id of Object.keys(INS_MODULES).filter(k=>!INS_NEW.includes(k)))insWrite_('Module_Registry',{id,enabled:true,actor:'DEVELOPER'});
for(const p of users().filter(insStaff_))insWrite_('User_Module_Permissions',{id:p.UserID,modules:Object.fromEntries(Object.keys(INS_MODULES).filter(k=>!INS_NEW.includes(k)).map(k=>[k,{enabled:true,actions:INS_ACTIONS,scope:'assigned',selected:[]}]))});
function runRoute(q){requestRows=new Map();try{return {ok:true,data:route(q)}}catch(e){return {ok:false,error:e.message};}finally{requestRows=null;}}
`,context);
function call(q){context.request=q;return JSON.parse(JSON.stringify(vm.runInContext('runRoute(request)',context)));}
function login(id){return call({action:'login',userId:id,password:'TestPass123',deviceId:'DEVICE-'+id});}
function inspect(){return {tables:Object.fromEntries(store),audits,emails};}
module.exports={call,login,inspect,context,store};
if(require.main===module){
 const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
  if(url.pathname==='/__test_api'&&req.method==='POST'){
   let raw='';for await(const c of req)raw+=c;
   try{send(call(JSON.parse(raw)))}catch(e){send({ok:false,error:e.message},500)}return;
  }
  if(url.pathname==='/__test_login'){send(login(url.searchParams.get('id')));return;}
  if(url.pathname==='/__test_inspect'){send(inspect());return;}
  const rel=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));const file=path.resolve(assets,rel);
  if(!file.startsWith(assets+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end('Not found');return;}
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'}[path.extname(file)]||'application/octet-stream';
  res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store'});res.end(fs.readFileSync(file));
 });
 server.listen(Number(process.env.GURUKUL_TEST_PORT||8765),'127.0.0.1',()=>console.log('Synthetic server ready'));
}
