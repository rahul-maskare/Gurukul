const HEAD = {
  Config: ['Key','Value'],
  'Users_&_Roles': ['UserID','FullName','Role','Class_Or_Dept','Email','Phone','PasswordHash','PhotoUrl','DeviceID','Permissions_JSON','Active'],
  Holidays: ['Date','Type','Note'],
  Audit_Log: ['Timestamp','ActorID','Role','Action','Details'],
  Intelligence_Alerts: ['Timestamp','UserID','AlertType','Severity','Description','Resolved']
};
const STAFF = ['Date','Day','UserID','Name','Role','In Time','Out Time','Total Hours','Mode','Remarks','Verified Distance (m)'];
// A web-app execution may not have an active spreadsheet, even for a bound script.
let systemBook_;
const ss_ = () => {
  if(systemBook_)return systemBook_;
  const id=props_().getProperty('SYSTEM_SPREADSHEET_ID');
  const book=id?SpreadsheetApp.openById(id):SpreadsheetApp.getActiveSpreadsheet();
  if(!book)throw Error('System spreadsheet is not configured. Run setupNewOrganization_ in the script editor.');
  return systemBook_=book;
};
const props_ = () => PropertiesService.getScriptProperties();
const fmt_ = (p, d) => Utilities.formatDate(d || new Date(), Session.getScriptTimeZone(), p);
const safe_ = v => String(v == null ? '' : v).slice(0, 300).replace(/^([=+\-@])/, "'$1");

const USERS = 'Users_&_Roles', ROOT_FOLDER = 'Gurukul Attendance System';
const DIR = ['UserID','FullName','Role','Class_Or_Dept','Email','Phone','PhotoUrl','Permissions_JSON','Active','Gender'];
function gender324_(value){
 if(!['','Female','Male','Other','Prefer not to say'].includes(value))throw Error('Choose a listed gender option');
 return value;
}
const CRED = ['UserID','PasswordHash','DeviceID'];
const ALLOT = ['Class','TeacherID','TeacherName','Role','Subject','Active'];
const WORK = ['WorkID','Date','UserID','Name','Task','Due','Status','AssignedBy'];
const RESULT = ['Exam','Class','Subject','StudentID','StudentName','Marks','MaxMarks','EnteredBy'];
// Every database is its own Google Sheet file in its own Drive folder: [folder, file name, one file per year]
const DBS = {
  Exams: ['Examinations', 'Exam Management', false], Directory: ['Directory', 'Directory', false], Credentials: ['Credentials', 'Credentials', false], Classes: ['Classes', 'Class Management', false],
  Staff: ['Staff Attendance', 'Staff Attendance {y}', true], Students: ['Student Attendance', 'Student Attendance {y}', true],

};
const BOOKS = {};
function folder_(name) {
  const rootId = props_().getProperty('FOLDER_ROOT'), root = rootId ? DriveApp.getFolderById(rootId) : DriveApp.createFolder(typeof INSTALLATION_DEFAULT_BRAND!=='undefined'?INSTALLATION_DEFAULT_BRAND.name+' Attendance System':ROOT_FOLDER);
  if (!rootId) props_().setProperty('FOLDER_ROOT', root.getId());
  const id = props_().getProperty('FOLDER_' + name);
  if (id) return DriveApp.getFolderById(id);
  const sub = root.createFolder(name);
  props_().setProperty('FOLDER_' + name, sub.getId());
  return sub;
}
function openDb_(key, year) {
  const id = key + (year ? '_' + year : '');
  if (BOOKS[id]) return BOOKS[id];
  const saved = props_().getProperty('DB_' + id);
  if (saved) return BOOKS[id] = SpreadsheetApp.openById(saved);
  const book = SpreadsheetApp.create(DBS[key][1].replace('{y}', year));
  DriveApp.getFileById(book.getId()).moveTo(folder_(DBS[key][0]));
  props_().setProperty('DB_' + id, book.getId());
  return BOOKS[id] = book;
}
// 'Staff@2027|January' means the Staff Attendance 2027 file, tab January. A plain name is a tab in this System sheet.
function locate_(name) {
  if (!name.includes('|')) return [ss_(), name, false];
  const [db, tab] = name.split('|'), [key, year] = db.split('@');
  return [openDb_(key, year), tab, !!year];
}
const monthTab_ = (kind, d) => kind + '@' + fmt_('yyyy', d) + '|' + fmt_('MMMM', d);
function tidy_(book, tab, yearly) {
  const blank = book.getSheetByName('Sheet1');
  if (blank && book.getSheets().length > 1) book.deleteSheet(blank);
  if (!yearly) return;
  const index = book.getSheetByName('Index') || book.insertSheet('Index');
  if (!index.getLastRow()) { index.appendRow(['Tab', 'Created']); index.getRange(1, 1, 1, 2).setFontWeight('bold'); }
  index.appendRow([tab, fmt_('dd-MM-yyyy')]);
}
function sheet_(name, head) {
  const key=':sheet:'+name;
  if(requestRows?.has(key))return requestRows.get(key);
  const [book, tab, yearly] = locate_(name);
  let s = book.getSheetByName(tab);
  if (!s) {
    s = book.insertSheet(tab);
    if(head.length>s.getMaxColumns())s.insertColumnsAfter(s.getMaxColumns(),head.length-s.getMaxColumns());
    s.getRange(1, 1, s.getMaxRows(), head.length).setNumberFormat('@');
    s.appendRow(head);
    s.getRange(1, 1, 1, head.length).setFontWeight('bold');
    s.setFrozenRows(1);
    if (name.includes('|')) tidy_(book, tab, yearly);
  }
  if(name==='Directory|Users'&&head===DIR&&!requestRows?.has('validated-dir324')){
    const n=s.getLastColumn();
    if(n<DIR.length-1||s.getRange(1,1,1,Math.min(n,DIR.length)).getDisplayValues()[0].some((v,i)=>v!==DIR[i]))throw Error('Check Directory Users column order and Gender heading before continuing');
    if(n===DIR.length-1){
      if(s.getMaxColumns()<DIR.length)s.insertColumnsAfter(n,1);
      s.getRange(1,DIR.length,1,1).setValues([['Gender']]);
    }
    requestRows?.set('validated-dir324',[]);
  }
  if(name==='Directory|Student_Admission'){const n=s.getLastColumn();if(n<head.length){if(s.getMaxColumns()<head.length)s.insertColumnsAfter(s.getMaxColumns(),head.length-s.getMaxColumns());s.getRange(1,n+1,1,head.length-n).setValues([head.slice(n)]);}}
  requestRows?.set(key,s);
  return s;
}
function appendRows_(name, head, matrix) {
  if (!matrix.length) return;
  if(requestRows){requestRows.delete(name);if(name==='Config')requestRows.delete(':resolvedConfig');if([USERS,'Directory|Users','Credentials|Credentials'].includes(name))requestRows.delete(USERS);}
  const s = sheet_(name, head), start = s.getLastRow() + 1, end = start + matrix.length - 1;
  if (end > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), end - s.getMaxRows() + 100);
  s.getRange(start, 1, matrix.length, head.length).setNumberFormat('@').setValues(matrix.map(r => r.map(safe_)));
}
let requestRows = null;
function rows_(name, head) {
  if(requestRows && requestRows.has(name)) return requestRows.get(name).map(r=>({...r}));
  if (name === USERS) {
    const cred = Object.fromEntries(rows_('Credentials|Credentials', CRED).map(c => [c.UserID, c]));
    const merged=rows_('Directory|Users', DIR).map(d => { const c = cred[d.UserID] || {}; return Object.assign({}, c, d, { _crow: c._row }); });
    if(requestRows)requestRows.set(name,merged);return merged.map(r=>({...r}));
  }
  const v = sheet_(name, head || HEAD[name]).getDataRange().getDisplayValues();
  const h = v.shift();
  const result=v.map((r,i)=>{const item={_row:i+2};for(let j=0;j<h.length;j++)item[h[j]]=r[j];return item;});
  if(requestRows) requestRows.set(name,result); return result.map(r=>({...r}));
}
function save_(name, head, obj) {
  if(requestRows){requestRows.delete(name);if(name==='Config')requestRows.delete(':resolvedConfig');if([USERS,'Directory|Users','Credentials|Credentials'].includes(name))requestRows.delete(USERS);}
  if (name === USERS) {
    save_('Directory|Users', DIR, obj);
    const c = Object.assign({}, obj, { _row: obj._crow });
    if(obj.Role!=='STUDENT'||obj._crow) { if(obj.Role==='STUDENT'){c.PasswordHash='';c.DeviceID='';c.Permissions_JSON='{}';} save_('Credentials|Credentials', CRED, c); }
    obj._crow = c._row;
    return;
  }
  if (/^(Staff|Students)@/.test(name)) { obj={...obj,Name:'',StudentName:'',Day:''}; }
  const s = sheet_(name, head), line = [head.map(k => name==='Config'&&k==='Value'&&['ID_CARD_SIGNATURE_URL','ROLL_WINGS'].includes(obj.Key)&&/^(?:data:image\/png;base64,|https:\/\/|\[)/.test(obj.Value)?String(obj.Value):k === "AdmissionExtra_JSON" ? (obj[k] ? JSON.stringify(JSON.parse(obj[k])) : "") : k === "Permissions_JSON" ? String(obj[k] || "{}") : safe_(obj[k]))];
  const row = obj._row || s.getLastRow() + 1;
  if (row > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 500);
  s.getRange(row, 1, 1, head.length).setNumberFormat('@').setValues(line);
  obj._row = row;
}
const SCHOOL_NAME = 'Gurukul School Devtola';
// Branding is installation-local, stored in the existing Config sheet. Old
// installations retain their original school appearance until explicitly changed.
function brandingFromConfig_(c){
 const base={custom:false,name:SCHOOL_NAME,shortName:'Gurukul',cardName:SCHOOL_NAME,branch:c.BRANCH_NAME||'MAIN CAMPUS',dise:'23450120615',motto:c.ID_CARD_MOTTO||'A home of quality & morality',address:'',phone:'',email:'',website:'',loginSubtitle:'गुरुकुल प्राथमिक शाला देवटोला (बालाघाट) • अभ्यास ही गुरु है',logoUrl:''};
 const fallback=typeof INSTALLATION_DEFAULT_BRAND!=='undefined'?validateBrand_(INSTALLATION_DEFAULT_BRAND):base;
 if(!c.BRAND_PROFILE_JSON)return fallback;
 let b;try{b=JSON.parse(c.BRAND_PROFILE_JSON);}catch(_){throw Error('School branding configuration is invalid');}
 if(b.custom!==true)return fallback;
 return validateBrand_(b);
}
function validateBrand_(b){
 if(!b||typeof b!=='object'||Array.isArray(b))throw Error('Invalid school profile');
 function field(key,max,required=false){
  if(b[key]!=null&&typeof b[key]!=='string')throw Error('Check '+key);
  const v=String(b[key]??'').trim();
  if(v.length>max||(required&&!v)||/[\u0000-\u001f\u007f]/.test(v))throw Error('Check '+key);
  return v;
 }
 const name=field('name',100,true),shortName=field('shortName',40,true),cardName=field('cardName',80,true),
 branch=field('branch',80,true),dise=field('dise',20),motto=field('motto',100),address=field('address',200),
 phone=field('phone',40),email=field('email',120),website=field('website',200),loginSubtitle=field('loginSubtitle',150);
 if(dise&&!/^[0-9]{11}$/.test(dise))throw Error('Enter an 11-digit UDISE code or leave it blank');
 if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Enter a valid public school email');
 if(website&&!/^https:\/\/[^\s<>]+$/i.test(website))throw Error('Use an HTTPS school website');
 // Only small raster PNG images produced by the upload control; no SVG/HTML,
 // tracking URLs or arbitrary embedded content. JSON fits in one Sheets cell.
 const logoUrl=field('logoUrl',30000);
 if(logoUrl){
  if(!/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(logoUrl))throw Error('Upload a supported PNG school logo');
  const encoded=logoUrl.split(',')[1],alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',bytes=[];
  if(encoded.length<44||encoded.length%4!==0)throw Error('Invalid logo encoding');
  for(let i=0;i<32;i+=4){const x=alphabet.indexOf(encoded[i])*262144+alphabet.indexOf(encoded[i+1])*4096+alphabet.indexOf(encoded[i+2])*64+alphabet.indexOf(encoded[i+3]);bytes.push((x>>>16)&255,(x>>>8)&255,x&255);}
  const dim=i=>bytes[i]*16777216+bytes[i+1]*65536+bytes[i+2]*256+bytes[i+3];
  if(bytes.slice(12,16).join(',')!=='73,72,68,82'||dim(16)<1||dim(16)>192||dim(20)<1||dim(20)>192)throw Error('Choose a school logo using the image upload control');
 }
 return {custom:true,name,shortName,cardName,branch,dise,motto,address,phone,email,website,loginSubtitle,logoUrl};
}
function config_(){
 if(requestRows?.has('Config')&&requestRows.has(':resolvedConfig'))return {...requestRows.get(':resolvedConfig')};
 const c=Object.fromEntries(rows_('Config').map(r=>[r.Key,r.Value])),b=brandingFromConfig_(c);
 delete c.BRAND_PROFILE_JSON;
 const result={...c,BRAND_PROFILE:b,ORG_TITLE:b.name,ID_CARD_NAME:b.cardName,DISE_CODE:b.dise,BRANCH_NAME:b.branch,ID_CARD_MOTTO:b.motto};requestRows?.set(':resolvedConfig',result);return {...result};
}
function publicBrand_(){return config_().BRAND_PROFILE;}
function schoolInfo_(c=config_()){const b=c.BRAND_PROFILE;return {name:b.name,branch:b.branch,dise:b.dise,address:b.address,phone:b.phone,email:b.email,website:b.website,custom:b.custom,logoUrl:b.logoUrl};}
function saveBrand_(u,q){
 if(!insIsDeveloper_(u))throw Error('Developer only');
 if(q.confirm!==true)throw Error('Confirm school branding change');
 const b=q.useDefault===true?{custom:false}:validateBrand_(q.brand);
 const encoded=JSON.stringify(b),all=rows_('Config'),existing=all.find(r=>r.Key==='BRAND_PROFILE_JSON'),s=sheet_('Config',HEAD.Config),row=existing?existing._row:s.getLastRow()+1;
 if(encoded.length>44000)throw Error('School logo is too large');
 if(row>s.getMaxRows())s.insertRowsAfter(s.getMaxRows(),100);
 // Unlike ordinary short-text configuration cells, this one is bounded JSON.
 // A leading JSON object brace cannot be interpreted as a spreadsheet formula.
 s.getRange(row,1,1,2).setNumberFormat('@').setValues([['BRAND_PROFILE_JSON',encoded]]);
 if(requestRows){requestRows.delete('Config');requestRows.delete(':resolvedConfig')}
 audit_(u,'SCHOOL_BRANDING',b.custom?'Updated school identity: '+b.name:'Restored installation default identity');
 return publicBrand_();
}
const users_ = () => rows_('Users_&_Roles');
const audit_ = (u, action, d) => sheet_('Audit_Log', HEAD.Audit_Log).appendRow([new Date(), u.UserID, insActualRole_(u), action, safe_(d)]);

const hex_ = b => b.map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('');
const hmac_ = m => hex_(Utilities.computeHmacSha256Signature(m, props_().getProperty('TOKEN_SECRET')));
function hash_(pass, salt) {
  salt = salt || Utilities.getUuid().slice(0, 8);
  let h = pass;
  for (let i = 0; i < 200; i++) h = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + h));
  return salt + ':' + h;
}

function initialSetup_() {
  Object.keys(HEAD).filter(n => n !== USERS).forEach(n => sheet_(n, HEAD[n]));
  setupFolders_();
  if (!props_().getProperty('TOKEN_SECRET')) props_().setProperty('TOKEN_SECRET', Utilities.getUuid() + Utilities.getUuid());
  if (!rows_('Config').length) Object.entries({
    ORG_TITLE: typeof INSTALLATION_DEFAULT_BRAND!=='undefined'?INSTALLATION_DEFAULT_BRAND.name:SCHOOL_NAME, BRANCH_NAME: typeof INSTALLATION_DEFAULT_BRAND!=='undefined'?INSTALLATION_DEFAULT_BRAND.branch:'MAIN CAMPUS',
    TARGET_LAT: typeof INSTALLATION_DEFAULT_BRAND!=='undefined'?'':'21.8260367', TARGET_LNG: typeof INSTALLATION_DEFAULT_BRAND!=='undefined'?'':'80.2019227', RADIUS_METERS: '10',
    SHIFT_START: '10:00', SHIFT_END: '18:30', GRACE_MINS: '15'
  }).forEach(([Key, Value]) => save_('Config', HEAD.Config, { Key, Value }));
  if (!users_().length) {
    const pass = Utilities.getUuid().slice(0, 12);
    save_('Users_&_Roles', HEAD['Users_&_Roles'], { UserID: 'ADMIN', FullName: 'Administrator', Role: 'ADMIN', PasswordHash: hash_(pass), Permissions_JSON: '{}', Active: 'TRUE' });
    Logger.log('Admin password (shown once): ' + pass);
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock(), received=Date.now();
  let secured=null,locked=false,q=null,waitMs=0,routeMs=0,ok=false;
  try {
    const raw=e?.postData?.contents;
    if(typeof raw!=='string'||raw.length>5500000)throw Error('Invalid request');
    const envelope=JSON.parse(raw);
    if(!envelope||typeof envelope!=='object'||Array.isArray(envelope)||typeof envelope.action!=='string')throw Error('Invalid request');
    if(raw.length>2800000&&envelope.action!=='waGateway')throw Error('Invalid request');
    if(envelope.action==='schoolKiosk')return kiosk322_(envelope);
    if(envelope.action==='waProjectV1')return waProjectEndpoint_(envelope);
    if(envelope.action==='waGateway')return waEndpoint_(envelope);
    if(envelope.action==='secureKey')return json_(gurukulPublicKey_());
    // Authenticate/decrypt outside the database lock. Do NOT seal a response before
    // winning the replay reservation: two responses under the same GCM nonce are unsafe.
    let opened=null;
    if(envelope.action==='secure'){
      const transport=gurukulTransportConfig_();
      if(envelope.v===1&&envelope.kid!==transport.kid)return json_({ok:false,code:'KEY_CHANGED'});
      if(Number.isSafeInteger(envelope.ts)&&(envelope.ts<received-120000||envelope.ts>received+30000))return json_({ok:false,code:'CLOCK_SKEW'});
      opened=gurukulOpen_(envelope,false,transport);
    }
    else throw Error('Encrypted transport required');
    q=opened?opened.body:envelope;
    const waiting=Date.now();
    try { lock.waitLock(q.action==='bootstrap'?5000:18000);locked=true; }
    catch(_) {
      // Generic pre-execution transport signal, NOT an authenticated business response.
      // It contains no private data and must never imply success or justify write replay.
      return json_({ok:false,code:'TRANSPORT_BUSY',error:'Server busy. Try again shortly.'});
    }
    waitMs=Date.now()-waiting;
    requestRows=new Map();
    if(opened){opened.reserve();secured=opened;}
    let response;
    const started=Date.now();
    try {
      if((q.action==='schoolPublic'||q.action==='publicCMS'||q.action==='institution'&&q.op==='cms')&&!opened)throw Error('Encrypted connection required');
      const result=route_(q);
      response={ok:true,data:result};
    } catch(err) {
      response={ok:false,error:String(err.message||'Request failed')};
    } finally {
      routeMs=Date.now()-started;
      // Sheets can buffer writes; flush before making data visible to the next request.
      // Even nominal reads can initialize missing sheets in the existing architecture.
      try{SpreadsheetApp.flush();}catch(_){response={ok:false,error:'Database confirmation unavailable. Check saved records before retrying.'};}
      requestRows=null;
      lock.releaseLock();locked=false;
    }
    if(response.ok&&q.action==='institution'&&q.op==='guide'&&typeof response.data==='function'){
      try{response={ok:true,data:response.data()};}catch(_){response={ok:false,error:'Guidance unavailable. Use school search instead.'};}
    }
    ok=response.ok===true;
    if(secured){const seal=secured.seal;secured=null;return json_(seal(response));}
    return json_(response);
  } catch (err) {
    // No encrypted response on a failed replay reservation or invalid envelope.
    return json_({ok:false,error:GURUKUL_TRANSPORT_ERROR_});
  } finally {
    if(locked){requestRows=null;lock.releaseLock();}
    if(q)console.log(JSON.stringify({action:String(q.action).slice(0,40),ms:Date.now()-received,waitMs,routeMs,ok}));
  }
}
const json_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

function route_(q) {
  if(q.action==='publicCMS')return website320_(null,q);
  if(q.action==='schoolPublic')return schoolPublic_(q);
  if (q.action === 'branding') return q.withProtection===true?{...publicBrand_(),protection:insProtection_(),bulletins:deskFeed_(),portalUrl:props_().getProperty('PUBLIC_PORTAL_URL')||''}:publicBrand_(); // Public school identity only; no directory or settings.
  if (q.action === 'login') return login_(q);
  const [exp, id, sig, version, extra] = String(q.token || '').split('.');
  if(!id||!sig||!Number.isFinite(Number(exp))||Number(exp)<Date.now()||extra!==undefined||(version!==undefined&&version!=='v2'))throw Error('Session expired. Log in again.');
  let u = id==='DEVELOPER'?insDeveloper_():users_().find(x => encodeURIComponent(x.UserID).replace(/\./g, '%2E') === id && x.Active === 'TRUE');
  if (!u || !staff319_(u) || !u.PasswordHash || !Number.isFinite(Number(exp)) || Number(exp) < Date.now() || extra!==undefined || (version!==undefined&&version!=='v2') || sig !== sign_(exp + '.' + id+(version==='v2'?'.v2':''), u)) throw Error('Session expired. Log in again.');
  if((version==='v2'||q.deviceBound===true)&&['TEACHER','EMPLOYEE'].includes(u.Role)&&(!u.DeviceID||String(q.deviceId||'')!==String(u.DeviceID)))throw Error('Session expired. Registered device does not match.');
  u=insEffectiveActor_(u);
  if(q.supportView323){
   if(!insIsDeveloper_(u)||!support319_())throw Error('Active developer support window required')
   const target=users_().find(x=>x.UserID===q.supportView323&&staff319_(x)&&x.Active==='TRUE'&&x.UserID!=='DEVELOPER')
   if(!target||insDisplayOnly_(target))throw Error('Choose a staff account')
   if(!['session','bootstrap','status','roster','studentList','report','admissionClasses'].includes(q.action)&&!(q.action==='institution'&&['access','pendingCount'].includes(q.op)))throw Error('Read-only support view. Return to Developer to make changes.')
   audit_(u,'SUPPORT_VIEW',target.UserID+' '+q.action)
   u={...insEffectiveActor_(target),SupportView323:true}
  }
  const admin = () => { if (u.Role !== 'ADMIN') throw Error('Admin only'); };
  guard319_(u,q);
  if(q.action==='admitStudent'&&q.edit!==true){requireAdmission_(u);q={...q,userId:admissionIdentity_(q)};}
  insGateRoute_(u,q);
  enforceAction_(u,q);
  if (u.Role === 'ADMIN' && ['status','checkin','checkout','leave'].includes(q.action)) throw Error('Administrator accounts are management only. Use a separate staff ID.');
  switch (q.action) {
    case 'institution': return insRoute_(u,q);
    case 'exam': return ex3Route_(u,q);
    case 'import': admin(); return importUsers_(u, q);
    case 'people': return insDirectory_(u,people_(u));
    case 'bootstrap': insObserveActivity_(u);return bootstrap_(u,q);
    case 'classManage': admin(); return manageClass_(u,q);
    case 'override': admin(); return override_(u, q);
    case 'attendanceGet': admin(); return attendanceGet_(u,q);
    case 'studentAdminUpdate': admin(); return studentAdminUpdate_(u,q);
    case 'roster': return roster_(u, q);
    case 'promote': return promoteClass_(u,q);
    case 'mark': return mark_(u, q);
    case 'session': return q.sessionOnly===true?session_(u,q):{...session_(u,q), snapshot:bootstrap_(u)};
    case 'status': return attendanceView324_(u);
    case 'checkin': return checkin_(u, q);
    case 'checkout': return checkout_(u,q);
    case 'leave': return leave_(u, q);
    case 'report': return q.type === 'yearly' ? yearlyReport_(u,q) : report_(u, q);
    case 'studentList': return studentList_(u);
    case 'studentDetail': return studentDetail_(u,q);
    case 'studentCard': return studentCard_(u,q);
    case 'staffPhoto': return staffPhoto_(u,q);
    case 'studentPatch': return studentPatch_(u,q);
    case 'studentBulk': admin(); return studentBulk_(u,q);
    case 'admissionGet': admin(); return admissionGet_(u,q);
    case 'admissionClasses': requireAdmission_(u); return activeClasses_();
    case 'admitStudent': requireAdmission_(u); if(q.edit!==true&&insRelease_().admission_call)return staffAdmission319_(u,q);return admitStudent_(u,q);
    case 'saveUser': admin(); return saveUser_(u, q);
    case 'perms': admin(); return permissions_(u, q);
    case 'resetDevice': admin(); return resetDevice_(u, q);
    case 'holiday': admin(); return saveHoliday_(u,q);
    case 'config': admin(); return setConfig_(u, q);
  }
  throw Error('Unknown action');
}

function login_(q) {
  const typed=String(q.userId||'').trim(),compact=typed.replace(/\s/g,'');
  if(!compact||compact.length>300)throw Error('Enter a user ID');
  const ids=compact==='DEVELOPER'?[]:users_().filter(x=>x.Active==='TRUE'&&x.UserID.replace(/\s/g,'')===compact);
  q.userId=ids.length===1?ids[0].UserID:ids.length?typed:compact;
  const key = 'fail_' + q.userId, cache = CacheService.getScriptCache(), fails = Number(cache.get(key) || 0);
  if (fails >= 5) throw Error('Too many attempts. Wait 15 minutes.');
  let u = q.userId==='DEVELOPER'?insDeveloper_():users_().find(x => x.UserID === q.userId && x.Active === 'TRUE');
  if (!u || !staff319_(u) || !u.PasswordHash || hash_(String(q.password), u.PasswordHash.split(':')[0]) !== u.PasswordHash) {
    cache.put(key, String(fails + 1), 900);
    logLogin_(q.userId, 'FAIL', 'wrong id or password');
    throw Error('Wrong ID or password');
  }
  if (u.Role === 'EMPLOYEE' || u.Role === 'TEACHER') {
    if (!q.deviceId) throw Error('Device ID missing');
    if (!u.DeviceID) { u.DeviceID = q.deviceId; save_('Users_&_Roles', HEAD['Users_&_Roles'], u); }
    else if (u.DeviceID !== q.deviceId) throw Error('This account is locked to another device. Ask Admin to reset it.');
  }
  cache.remove(key);
  logLogin_(q.userId, 'OK', '');
  u=insEffectiveActor_(u);
  return q.sessionOnly===true?session_(u,q):{...session_(u,q), snapshot:bootstrap_(u)};
}
const sign_ = (body, u) => hmac_([body, u.PasswordHash, u.DeviceID].join('|'));
function clientConfig_(u){const c=config_(),keys=['BRAND_PROFILE','ORG_TITLE','ID_CARD_NAME','BRANCH_NAME','DISE_CODE','ID_CARD_MOTTO','ACADEMIC_SESSION','SHIFT_START','SHIFT_END','GRACE_MINS'];if(insDisplayOnly_(u))return Object.fromEntries(['ORG_TITLE','BRANCH_NAME','BRAND_PROFILE'].filter(k=>Object.prototype.hasOwnProperty.call(c,k)).map(k=>[k,c[k]]));if(u.Role==='ADMIN'&&insAllowed_(u,'settings'))keys.push('ROLL_START','TARGET_LAT','TARGET_LNG','RADIUS_METERS');if(insAllowed_(u,'cards')&&(u.Role==='ADMIN'||(canPrintStudent_(u)&&!perms_(u).deny_studentCard)))keys.push('ID_CARD_SIGNATURE_URL');return Object.fromEntries(keys.filter(k=>Object.prototype.hasOwnProperty.call(c,k)).map(k=>[k,c[k]]));}
function session_(u,q={}) {
  insObserveActivity_(u);
  const body = (Date.now() + (insIsDeveloper_(u)?2*3600000:30*86400000)) + '.' + encodeURIComponent(u.UserID).replace(/\./g, '%2E');
  const c = clientConfig_(u), bound=q.deviceBound===true&&['TEACHER','EMPLOYEE'].includes(u.Role);
  return { token: u.SupportView323?q.token:body + '.' + sign_(body+(bound?'.v2':''), u)+(bound?'.v2':''), userId: u.UserID, name: u.FullName, role: u.Role, accountRole:insActualRole_(u), org: c.ORG_TITLE, branch: c.BRANCH_NAME, config: c, perms: insClientPerms_(u), photo: u.SupportView323||insDisplayOnly_(u)?'':staffPhotoValue_(u), academicSession: currentSession_(), attendance: ['ADMIN','DEVELOPER','STUDENT','PARENT'].includes(u.Role)||!insAllowed_(u,'attendance')?null:attendanceView324_(u) };
}

// Only scoped directory and current attendance metadata; no sensitive profiles or image blobs.
function bootstrap_(u,q={}){
 const p=insClientPerms_(u), admin=u.Role==='ADMIN', directory=insDisplayOnly_(u)?{users:[],classes:[]}:insDirectory_(u,people_(u)), c=clientConfig_(u),m=p.institution.modules;
 const out={directory,role:u.Role,accountRole:insActualRole_(u),permissions:p,config:c,academicSession:currentSession_(),attendance:['ADMIN','DEVELOPER','STUDENT','PARENT'].includes(u.Role)||!m.attendance?null:attendanceView324_(u),admissionClasses:[],studentList:[],rosters:Object.create(null)};
 if(m.admission&&(admin||(p.can_admit_students===true&&!p.deny_admitStudent&&!p.deny_admissionClasses)))out.admissionClasses=activeClasses_();
 if((m.students&&insAllowed_(u,'students','view')||m.cards&&insAllowed_(u,'cards','print'))&&(admin||((canEditStudent_(u)||canPrintStudent_(u))&&!perms_(u).deny_studentList)))out.studentList=studentList_(u);
 if(m.attendance&&insAllowed_(u,'attendance','view')&&canRollCall_(u)){
   const allowed=attendanceClasses_(u), groups=Object.create(null), todayDate=fmt_('yyyy-MM-dd');
   for(const cls of allowed)groups[cls]=[];
   for(const student of users_())if(student.Role==='STUDENT'&&student.Active==='TRUE'&&Object.prototype.hasOwnProperty.call(groups,student.Class_Or_Dept))groups[student.Class_Or_Dept].push(student);
   const done=attendanceIndex_(todayDate);
   for(const cls of allowed)out.rosters[cls]=rosterEntries_(groups[cls],done,todayDate);
 }
 // The server always rebuilds the authenticated scope from current sheet data.
 // Only the encrypted response is reduced when the scoped data is identical.
 if(q.syncVersion===1){
   if(q.withBadge323&&insAllowed_(u,'admission_call','finalize')&&insAllowed_(u,'admission','create')){
    try{out.pending323=route319_(u,{op:'pendingCount'})}catch{}
   }
   const revision=hmac_(JSON.stringify([u.UserID,fmt_('yyyy-MM-dd'),out]));
   if(q.knownRevision===revision)return {notModified:true,syncRevision:revision};
   out.syncRevision=revision;
 }
 return out;
}
function attendanceView324_(u, row=today_(u).row) {
 const rule=arrival318_(u,row.Date);
 if(!rule?.shift)return row;
 const s=rule.shift;
 const remind=u.Role==='TEACHER'&&!row['In Time']&&!row.Mode&&mins_(fmt_('hh:mm a'))>=minute318_(s.begin)+30&&mins_(fmt_('hh:mm a'))<minute318_(s.finish)&&fmt_('u')!=='7'&&!rows_('Holidays').some(x=>x.Date===row.Date);
 return {...row,shiftSummary:(remind?'Check in or record leave or absence · ':'')+s.name+' · '+s.begin+'–'+s.finish+' · Check-in from '+s.open+' · '+s.grace+' min grace · Half day after '+rule.cutoff+(s.lock?' · Checkout from '+s.finish:'')};
}
function today_(u) {
  const date = fmt_('yyyy-MM-dd'), tab = monthTab_('Staff', new Date());
  const row = rows_(tab, STAFF).find(r => r.Date === date && r.UserID === u.UserID);
  return { tab, row: row || { Date: date, Day: fmt_('EEEE'), UserID: u.UserID, Name: u.FullName, Role: u.Role } };
}
function distance_(a, b, c, d) {
  const r = x => x * Math.PI / 180;
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}
// One server-side location policy for staff check-in/out and student roll call.
function attendanceProof_(u,q,allowAdmin=false){
  if(allowAdmin&&u.Role==='ADMIN')return {mode:'Admin',distance:null};
  if(['ADMIN','STUDENT','PARENT'].includes(u.Role))throw Error('Attendance is restricted to eligible staff');
  const p=perms_(u);
  if(q.remote===true){
    if(p.MANUAL_REMOTE!==true)throw Error('Remote attendance permission required');
    return {mode:'Remote',distance:null};
  }
  // Both clients attach the original GPS fix epoch on every attendance write.
  const {lat,lng,accuracy,fixAt}=q;
  if(![lat,lng,accuracy].every(Number.isFinite)||lat < -90||lat > 90||lng < -180||lng > 180||accuracy<0)throw Error('Invalid or missing location. Enable GPS and retry.');
  if(q.mock===true)throw Error('Mock location is not allowed');
  if(!Number.isFinite(fixAt)||Date.now()-fixAt>120000||fixAt-Date.now()>30000)throw Error('Location expired. Obtain a fresh GPS fix.');
  const c=config_(),raw=[c.TARGET_LAT,c.TARGET_LNG,c.RADIUS_METERS];
  if(raw.some(v=>v==null||String(v).trim()===''))throw Error('Invalid school geofence configuration. Contact admin.');
  const [targetLat,targetLng,radius]=raw.map(Number);
  if(![targetLat,targetLng,radius].every(Number.isFinite)||Math.abs(targetLat)>90||Math.abs(targetLng)>180||radius<=0)throw Error('Invalid school geofence configuration. Contact admin.');
  const d=distance_(lat,lng,targetLat,targetLng);
  if(!Number.isFinite(d)||d>radius||accuracy>150||d+accuracy>radius)throw Error('Outside geofence or insufficient GPS accuracy: '+Math.round(d)+' m away, accuracy '+Math.round(accuracy)+' m. Move inside the school area and retry.');
  return {mode:'Geofence',distance:Math.round(d)};
}
function attendanceAudit_(proof){return proof.mode+(proof.distance===null?'':' ('+proof.distance+' m)');}
function checkin_(u, q,station) {
  if (['ADMIN','STUDENT','PARENT'].includes(u.Role)) throw Error('Personal attendance is restricted to eligible staff');
  const c=config_(),t=today_(u);
  if(t.row['In Time']||t.row['Out Time'])throw Error('Already checked in today');
  if(['Absent','Comp-off','Half-Day','Leave'].includes(t.row.Mode))throw Error('Leave already recorded. Ask admin to correct attendance.');
  const proof=station||attendanceProof_(u,q);
  const [h,m]=c.SHIFT_START.split(':').map(Number);
  const late=Number(fmt_('H'))*60+Number(fmt_('m'))>h*60+m+Number(c.GRACE_MINS);
  Object.assign(t.row,{'In Time':fmt_('hh:mm a'),Mode:proof.mode,Remarks:late?'Present (Late)':'Present','Verified Distance (m)':proof.distance===null?'':proof.distance});
  const rule=arrival318_(u,t.row.Date);
  if(rule)t.row.Remarks='Present';
  if(rule?.shift){
   const at=mins_(t.row['In Time']), shift=rule.shift;
   if(at<minute318_(shift.open)||at>=minute318_(shift.finish))throw Error('Check in from '+shift.open+' until before '+shift.finish+' for '+shift.name);
   if(at>minute318_(shift.begin)+shift.grace)t.row.Remarks='Present (Late)';
  }
  if(rule&&mins_(t.row['In Time'])>minute318_(rule.cutoff)){
   t.row.Mode='Half-Day';t.row.Remarks='Arrival cutoff '+rule.cutoff+' (Late) · '+proof.mode+' · '+rule.id;
  }
  if(rule?.shift)t.row.Remarks+=' · '+rule.shift.name+' · Shift end '+rule.shift.finish+(rule.shift.lock?' required':'');
  save_(t.tab,STAFF,t.row);
  waSafe_(()=>staffEvent322_('CHECK_IN',u,{status:timedHalf318_(t.row)?'Half day':'Present'},t.row.Date));
  audit_(u,'CHECK_IN',t.row.Date+' '+attendanceAudit_(proof));return {message:(timedHalf318_(t.row)?'Half-Day · ':'')+'Checked in at '+t.row['In Time']+' ('+proof.mode+')',attendance:attendanceView324_(u,t.row)};
}
const mins_ = s => { const [, h, m, p] = s.match(/(\d+):(\d+) (\w+)/); return (h % 12 + (p === 'PM' ? 12 : 0)) * 60 + Number(m); };
function checkout_(u,q={},station) {
  if (['ADMIN','STUDENT','PARENT'].includes(u.Role)) throw Error('Personal attendance is disabled for this role');
  const t = today_(u), r = t.row;
  if (!r['In Time'] || r['Out Time']) throw Error('No open check-in today');
  if (['Absent','Comp-off','Leave'].includes(r.Mode)) throw Error('Leave is already recorded');
  const proof=station||attendanceProof_(u,q);
  const bound=String(r.Remarks||'').match(/ · Shift end (\d{2}:\d{2}) required$/);
  if(bound&&insRelease_().arrival_rules&&mins_(fmt_('hh:mm a'))<minute318_(bound[1]))throw Error('Checkout opens at '+bound[1]+'. Contact the administrator for an early departure.');
  r['Out Time'] = fmt_('hh:mm a');
  if(mins_(r['Out Time'])<mins_(r['In Time']))throw Error('Checkout precedes check-in; ask admin to correct attendance');
  r['Total Hours'] = ((mins_(r['Out Time']) - mins_(r['In Time'])) / 60).toFixed(2);
  save_(t.tab, STAFF, r);
  waSafe_(()=>staffEvent322_('CHECK_OUT',u,{hours:r['Total Hours']},r.Date));
  audit_(u,'CHECK_OUT',r.Date+' '+attendanceAudit_(proof)); return {message:'Checked out at '+r['Out Time']+' ('+proof.mode+')',attendance:r};
}
function leave_(u, q) {
  if (u.Role === 'ADMIN') throw Error('Administrator attendance is disabled');
  if (['STUDENT','PARENT'].includes(u.Role)) throw Error('Not available for this role');
  if (!['Absent','Comp-off','Half-Day'].includes(q.type) || !String(q.reason || '').trim()) throw Error('Choose a type and give a reason');
  const t = today_(u);
  if(t.row['In Time']||t.row['Out Time']) throw Error('Attendance already started. Ask admin for corrections.');
  if(['Absent','Comp-off','Half-Day','Leave'].includes(t.row.Mode)) throw Error('Leave already recorded today');
  Object.assign(t.row, { Mode: q.type, Remarks: q.type + ': ' + q.reason });
  save_(t.tab, STAFF, t.row);
  users_().filter(x => x.Role === 'ADMIN' && x.Email).forEach(a => {try{MailApp.sendEmail(a.Email, 'Leave: ' + u.FullName, q.type + ' - ' + q.reason);}catch(e){logError_('leave email',e);}});
  waSafe_(()=>staffEvent322_('LEAVE_RECORDED',u,{status:q.type},t.row.Date));
  audit_(u,'LEAVE',t.row.Date); return {message:'Leave recorded',attendance:attendanceView324_(u,t.row)};
}
function report_(u, q) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(q.month)) throw Error('Choose a month');
  const id = q.userId || u.UserID;
  const who = users_().find(x => x.UserID === id);
  if (!who) throw Error('User not found');
  if (['ADMIN','PARENT'].includes(who.Role)) throw Error('Attendance is disabled for this role');
  const student = who.Role === 'STUDENT';
  const scope=insReportScope_(u);if(!scope.target(who))throw Error('Report outside authorized scope');
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(q.month||'')))throw Error('Choose a valid month');
  const [y, m] = q.month.split('-').map(Number), c = config_(), hol = rows_('Holidays');
  if (y < 2020 || y > Number(fmt_('yyyy')) + 1) throw Error('Choose a valid year');
  const first = new Date(y, m - 1, 1, 12);
  const recs = student ? rows_(monthTab_('Students', first), STUDENT).filter(r => r.StudentID === id && scope.record(r)) : rows_(monthTab_('Staff', first), STAFF).filter(r => r.UserID === id);
  const sum = { total: new Date(y, m, 0).getDate(), Present: 0, Absent: 0, Holiday: 0, 'Week Off': 0, 'Comp-off': 0, Leave: 0, 'Half-Day':0 };
  const recByDate=new Map(),holidayByDate=new Map(hol.map(h=>[h.Date,h]));for(const r of recs)if(!recByDate.has(r.Date))recByDate.set(r.Date,r);
  const days = [];
  for (let n = 1; n <= sum.total; n++) {
    const d = new Date(y, m - 1, n, 12), iso = fmt_('yyyy-MM-dd', d);
    if (iso > fmt_('yyyy-MM-dd')) break;
    const r = recByDate.get(iso) || {}, h = holidayByDate.get(iso);
    const off = h ? h.Type : d.getDay() === 0 ? 'Week Off' : '';
    let status = '';
    if (r.Status) status = r.Status;
    else if (['Comp-off','Absent','Half-Day','Leave'].includes(r.Mode)) status = r.Mode;
    else if (r['In Time']) status = 'Present';
    else if (off) status = off;
    // Missing attendance remains unmarked, not a fabricated absence.
    if (status in sum) sum[status]++;
    days.push({ date: fmt_('dd-MM-yyyy', d), day: fmt_('EEEE', d), status, in: r['In Time'] || '', out: r['Out Time'] || '', remarks: student ? [status, r.Remarks].filter(Boolean).join(': ') : r.Remarks || status });
  }
  sum.total=days.length;
  const marked = sum.Present + sum.Absent + sum.Leave + sum['Half-Day'];
  return { student, percent: marked ? Math.round(100 * (sum.Present+sum['Half-Day']/2) / marked) : null, org: c.ORG_TITLE, branch: c.BRANCH_NAME, branding: c.BRAND_PROFILE, name: who.FullName, profile:{email:who.Email,phone:who.Phone,photo:q.skipPhoto?'':student?centralStudentPhoto_(who,studentAdmission_(who.UserID,currentSession_())):staffPhotoValue_(who),role:who.Role}, days, sum };
}
function requireAdmission_(u) {
  if (u.Role !== 'ADMIN' && (perms_(u).can_admit_students !== true || perms_(u).deny_admitStudent === true)) throw Error('Admission permission required');
}
const ADMISSION_FIELDS = ['ID','AcademicSession','SchoolName','DISE','Class','StudentName','Father','Mother','Phone','DOB','Samagra','IFSC','BankAccount','Enrollment','EnrollmentDate','Roll','PEN','APAAR','Address','Caste','UpdatedBy','UpdatedAt','Aadhaar','Health','CasteCertificate','DomicileCertificate','PrivatePhotoID','BloodGroup','Category','AdmissionExtra_JSON'];
// Stable student identity, independent of academic session. Legacy rows remain readable.
function admissionStudentId_(r){try{const k=JSON.parse(r.ID);return Array.isArray(k)?String(k[1]):String(r.ID);}catch(e){return String(r.ID||'');}}
function studentAdmission_(id,session){const list=rows_('Directory|Student_Admission',ADMISSION_FIELDS).filter(r=>admissionStudentId_(r)===id);return list.find(r=>r.ID===id)||list.sort((a,b)=>String(b.AcademicSession).localeCompare(String(a.AcademicSession))||String(b.UpdatedAt).localeCompare(String(a.UpdatedAt)))[0]||{};}
function saveStudentAdmission_(id,prior,profile,actor){
 const next={...profile,_row:prior._row,ID:id,AcademicSession:'',SchoolName:'',DISE:'',Class:'',StudentName:'',Phone:'',UpdatedBy:actor,UpdatedAt:fmt_('yyyy-MM-dd HH:mm:ss')};
 if(prior.ID===id && ADMISSION_FIELDS.filter(k=>!['UpdatedBy','UpdatedAt'].includes(k)).every(k=>String(prior[k]||'')===String(next[k]||'')))return;
 save_('Directory|Student_Admission',ADMISSION_FIELDS,next);
}
function admissionGet_(u,q){requireAdmission_(u);if(u.Role!=='ADMIN'&&perms_(u).can_edit_student_profiles!==true)throw Error('Student edit permission required');const s=users_().find(r=>r.UserID===q.userId&&r.Role==='STUDENT');if(!s)throw Error('Student not found');if(u.Role!=='ADMIN'&&!classes_(u).includes(s.Class_Or_Dept))throw Error('Not assigned to this class');return {profile:{...studentAdmission_(s.UserID,currentSession_()),StudentName:s.FullName,Phone:s.Phone,Class:s.Class_Or_Dept,AcademicSession:currentSession_()},id:s.UserID,name:s.FullName,classes:s.Class_Or_Dept,email:s.Email,phone:s.Phone};}
const ADMISSION_MAP={father:'Father',mother:'Mother',dob:'DOB',sssm:'Samagra',ifsc:'IFSC',bank:'BankAccount',enrollment:'Enrollment',enrollmentDate:'EnrollmentDate',roll:'Roll',pen:'PEN',apaar:'APAAR',address:'Address',category:'Category',caste:'Caste',aadhaar:'Aadhaar',health:'Health',casteCertificate:'CasteCertificate',domicileCertificate:'DomicileCertificate',bloodGroup:'BloodGroup'};
function admissionValues_(q,old,now){
 const out={...old};
 for(const [k,v] of Object.entries(ADMISSION_MAP)) if(q[k]!==undefined){const x=String(q[k]).trim();if(x.length>300)throw Error('Field too long: '+k);out[v]=x;}
 for(const k of ['Father','Mother','DOB'])if(!out[k])throw Error(k+' required');
 for(const k of ['DOB','EnrollmentDate'])if(out[k]){const d=new Date(out[k]+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(out[k])||!Number.isFinite(+d)||d.toISOString().slice(0,10)!==out[k]||out[k]>now)throw Error('Invalid '+k);}
 if(out.EnrollmentDate&&out.EnrollmentDate<out.DOB)throw Error('Admission date precedes birth');
 if(!/^\d{10}$/.test(String(q.phone||'').trim()))throw Error('Enter a 10-digit parent mobile number');
 if(out.IFSC&&!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(out.IFSC.toUpperCase()))throw Error('Invalid IFSC');
 if(out.IFSC)out.IFSC=out.IFSC.toUpperCase();
 if(out.Aadhaar&&!/^\d{12}$/.test(out.Aadhaar))throw Error('Aadhaar must contain 12 digits');
 if(out.BloodGroup&&!/^(A|B|AB|O)[+-]$/.test(out.BloodGroup))throw Error('Invalid blood group');
 return out;
}
function admissionIdentity_(q){
 const id=String(q.sssm||'').trim();
 if(!/^\d{9}$/.test(id))throw Error('Enter the 9-digit individual Samagra ID');
 if(q.userId&&String(q.userId).trim()!==id)throw Error('Student ID must match Samagra ID');
 return id;
}
function nextStudentRoll_(records,cls){
 if(cls&&config_().ROLL_WINGS){const roll=wingNext_(records,cls,config_());if(roll)return roll;}
 const start=Number(config_().ROLL_START||1);
 const roll=records.reduce((n,r)=>/^\d+$/.test(r.Roll)?Math.max(n,Number(r.Roll)+1):n,start);
 if(!Number.isSafeInteger(roll)||roll<1)throw Error('Review roll number settings');
 return String(roll);
}
function admitStudent_(a,q,approved=null) {
  if(q.edit!==true)q={...q,userId:admissionIdentity_(q)};
  requireAdmission_(a);
  const id=String(q.userId||'').trim(), name=String(q.name||'').trim(), cl=String(q.classes||'').trim();
  if(!id || id.toUpperCase()==='DEVELOPER' || safe_(id)!==id || !name || !activeClasses_().includes(cl)) throw Error('Valid student ID, name and class required');
  const old=users_().find(x=>x.UserID===id);
  if(old && old.Role!=='STUDENT') throw Error('ID belongs to a staff account');
  if(old && q.edit!==true) throw Error('Student ID already registered');
  if(!old && q.edit===true) throw Error('Student not found');
  if(!String(q.phone||'').trim()) throw Error('Parent mobile number required');
  if(old && a.Role!=='ADMIN' && (!classes_(a).includes(old.Class_Or_Dept)||!classes_(a).includes(cl)||perms_(a).can_edit_student_profiles!==true)) throw Error('Student edit permission required');

  const session=currentSession_(), prior=studentAdmission_(id,session), key=id;
  const profile=admissionValues_(q,prior,fmt_('yyyy-MM-dd'));
  const records=rows_('Directory|Student_Admission',ADMISSION_FIELDS);
  if(!old){
   const pending=insGet_('Admission_Requests',id);
   if(pending&&pending.status!=='ENROLLED'&&!approved)throw Error('Review the existing application first');
   profile.Roll=nextStudentRoll_(records,cl);
   if(approved){profile.PrivatePhotoID=approved.photo||'';profile.AdmissionExtra_JSON=JSON.stringify(approved.extra);}
  }
  else {
   if(prior.Samagra&&profile.Samagra!==prior.Samagra)throw Error('Samagra ID is permanent');
   if(!prior.Samagra&&profile.Samagra)admissionIdentity_({sssm:profile.Samagra});
   profile.Roll=prior.Roll||nextStudentRoll_(records,cl);
  }
  if(profile.Samagra&&users_().some(x=>x.UserID===profile.Samagra&&x.UserID!==id))throw Error('Samagra ID already in use');
  for(const k of ['Samagra','PEN','APAAR','Enrollment','Aadhaar'])if(profile[k]&&records.some(r=>r[k]===profile[k]&&admissionStudentId_(r)!==id))throw Error(k+' already registered to another student');
  const u=old||{UserID:id};if(q.gender!==undefined)u.Gender=gender324_(q.gender);
  Object.assign(u,{FullName:name,Role:'STUDENT',Class_Or_Dept:cl,Email:q.email===undefined?u.Email:q.email,Phone:q.phone===undefined?u.Phone:q.phone,Active:u.Active||'TRUE',PasswordHash:'',DeviceID:'',Permissions_JSON:'{}'});
  if(a.Role!=='ADMIN'&&q.edit)throw Error('Use selective profile update');
  if(q.photoData) profile.PrivatePhotoID=privateStudentPhoto_(profile.Samagra||id,q.photoData);
  saveStudentAdmission_(id,prior,profile,a.UserID);
  save_(USERS,HEAD[USERS],u); audit_(a,old?'STUDENT_UPDATE':'STUDENT_ADMISSION',id); return old?'Student updated successfully':'Student registered successfully';
}
function saveUser_(a, q) {
  const id=String(q.userId||'').trim(), mode=q.mode, existing=users_().find(x=>x.UserID===id);
  if(mode==='create'&&(/\s/.test(id)||users_().some(x=>x.UserID.replace(/\s/g,'')===id)))throw Error('Choose a unique ID without spaces')
  if(!id||id.toUpperCase()==='DEVELOPER'||safe_(id)!==id) throw Error('Invalid or reserved user ID');
  if(existing&&existing.Role==='SUPER_ADMIN')throw Error('Use the school owner console');
  if(existing&&existing.Role==='STUDENT') throw Error('Use Student Admission Form');
  if(mode==='create') {
    if(existing) throw Error('User ID already registered');
    if(!String(q.name||'').trim()||!['ADMIN','TEACHER','EMPLOYEE'].includes(q.role)) throw Error('Name and valid staff role required');
    if(String(q.password||'').length<8) throw Error('Password needs 8+ characters');
  } else if(mode!=='update'||!existing) throw Error('Select an existing user or register a new one');
  if(!insIsDeveloper_(a)&&!super319_(a)&&((existing?.Role==='ADMIN'&&id!==a.UserID)||q.role==='ADMIN'&&id!==a.UserID))throw Error('Only Developer can manage other administrator accounts');
  const u=existing||{UserID:id,Permissions_JSON:'{}',Active:'TRUE'};
  const task=mode==='create'?'create':q.task;
  if(!['create','details','password','photo','assignment','active'].includes(task)) throw Error('Invalid update option');
  if(task==='create'||task==='details') {if(!String(q.name||'').trim())throw Error('Name required');if(q.gender!==undefined)u.Gender=gender324_(q.gender);u.FullName=String(q.name).trim();u.Email=String(q.email||'');u.Phone=String(q.phone||'');}
  if(task==='create'||task==='assignment') {if(!['ADMIN','TEACHER','EMPLOYEE'].includes(q.role))throw Error('Invalid role');if(id===a.UserID&&q.role!=='ADMIN')throw Error('Cannot remove your own admin role');const cl=String(q.classes||'').split(',').map(x=>x.trim()).filter(Boolean);if(cl.some(c=>!activeClasses_().includes(c)))throw Error('Choose configured classes');u.Role=q.role;u.Class_Or_Dept=cl.join(',');}
  if(task==='create'||task==='password'){if(String(q.password||'').length<8)throw Error('Password needs 8+ characters');u.PasswordHash=hash_(q.password);}
  if(task==='photo'&&!q.photoData)throw Error('Choose a photograph');
  if((task==='create'||task==='photo')&&q.photoData)u.PhotoUrl=savePhoto_(id,q.photoData);
  if(task==='active'){if(!['TRUE','FALSE'].includes(q.active))throw Error('Invalid status');if(id===a.UserID&&q.active==='FALSE')throw Error('Cannot deactivate your own account');u.Active=q.active;}
  let profile=null
  if(['details','create'].includes(task)&&(q.staffDob||q.staffAddress||q.staffAadhaar)){
   const prev=insGet_('Staff_Profiles',id)
   const dob=q.staffDob||prev?.dob||'',address=String(q.staffAddress||prev?.address||'').trim(),aadhaar=String(q.staffAadhaar||prev?.aadhaar||'').replace(/\s/g,'')
   if(dob&&(insDate_(dob,'Birth date')>fmt_('yyyy-MM-dd'))||address.length>160||aadhaar&&!/^\d{12}$/.test(aadhaar))throw Error('Check birth date, address and 12 digit Aadhaar')
   profile={...prev,id,dob,address,aadhaar}
  }
  const tv=task==='create'&&q.tvOnly==='on'
  if(tv){
   if(u.Role!=='EMPLOYEE'||!insAllowed_(a,'permissions','settings')||!insAllowed_(a,'tv_display')||!insRelease_().tv_display)throw Error('Select Employee and enable TV dashboard and permission management')
   if(insGet_('User_Module_Permissions',id))throw Error('Review existing permissions first')
   insWrite_('User_Module_Permissions',{id,actor:a.UserID,modules:{tv_display:{enabled:true,actions:['view'],scope:'institution',selected:[],displayOnly:true}}})
  }
  save_('Users_&_Roles',HEAD['Users_&_Roles'],u);if(profile)insWrite_('Staff_Profiles',profile);audit_(a,'SAVE_USER',id+' '+task);return mode==='create'?'User registered':'User updated';
}
function resetDevice_(a, q) {
  const u = users_().find(x => x.UserID === q.userId);
  if (!u) throw Error('User not found');
  if(['ADMIN','SUPER_ADMIN'].includes(u.Role)&&!insIsDeveloper_(a))throw Error('Only Developer can reset administrators');
  u.DeviceID = '';
  save_('Users_&_Roles', HEAD['Users_&_Roles'], u);
  audit_(a, 'RESET_DEVICE', q.userId);
  return 'Device reset';
}
function setConfig_(a, q) {
  const time = /^([01]\d|2[0-3]):[0-5]\d$/, within = (v, lo, hi) => v.trim() !== '' && Number(v) >= lo && Number(v) <= hi;
  const rules = { ROLL_WINGS:v=>wingCheck_(v), ROLL_START:v=>/^[1-9]\d{0,8}$/.test(v), ID_CARD_NAME:v=>v.trim()&&v.length<=80, ID_CARD_MOTTO:v=>v.length<=100, ID_CARD_LOGO_URL:v=>!v||(/^https:\/\//i.test(v)&&v.length<=300), ID_SIGNATURE_LAYOUT:v=>{const a=JSON.parse(v);return v.length<80&&Array.isArray(a)&&a.length===3&&a.every((n,i)=>Number.isInteger(n)&&n>=[20,65,35][i]&&n<=[80,120,145][i])}, SESSION_RANGE:v=>sessionRange323_(v), ID_CARD_SIGNATURE_URL:v=>!v||(/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/.test(v)&&v.length<=32000)||(/^https:\/\//i.test(v)&&v.length<=300), ORG_TITLE: v => v.trim(), BRANCH_NAME: v => v.trim(), TARGET_LAT: v => within(v, -90, 90), TARGET_LNG: v => within(v, -180, 180),
    RADIUS_METERS: v => within(v, 1, 100000), SHIFT_START: v => time.test(v), SHIFT_END: v => time.test(v), GRACE_MINS: v => within(v, 0, 600), LEAVE_CALENDAR_ID: v => v.length < 200, ACADEMIC_SESSION: v => /^\d{4}-\d{2}$/.test(v) };
  const customBrand=config_().BRAND_PROFILE.custom;
  const keys = Object.keys(rules).filter(k => q[k] !== undefined && !['ORG_TITLE','ID_CARD_NAME','ID_CARD_LOGO_URL'].includes(k) && !(customBrand&&['BRANCH_NAME','ID_CARD_MOTTO'].includes(k)));
  keys.forEach(k => { if (!rules[k](String(q[k]))) throw Error('Check the value of ' + k); });
  const all = rows_('Config');
  keys.filter(Key=>String(all.find(r=>r.Key===Key)?.Value??'')!==String(q[Key])).forEach(Key => save_('Config', HEAD.Config, { _row: (all.find(r => r.Key === Key) || {})._row, Key, Value: q[Key] }));
  audit_(a, 'CONFIG', keys.map(k => k==='ID_CARD_SIGNATURE_URL'||k==='ROLL_WINGS'?k:k+'='+q[k]).join(', '));
  return 'Settings saved';
}

const STUDENT = ['Date','Day','Class','StudentID','StudentName','Status','MarkedBy_Teacher','Remarks'];
const classes_ = u => [...new Set(String(u.Class_Or_Dept || '').split(',').map(x => x.trim()).filter(Boolean).concat(u.Role==='TEACHER'?activeTemporary_().filter(r=>r.TeacherID===u.UserID).map(r=>r.Class):[]))];
function canRollCall_(u){
 if(u.Role==='ADMIN')return true;
 const p=perms_(u);
 return ['TEACHER','EMPLOYEE'].includes(u.Role)&&p.can_mark_student_attendance===true&&!p.deny_roster&&!p.deny_mark;
}
function attendanceClasses_(u){return u.Role==='ADMIN'?activeClasses_():activeClasses_().filter(c=>classes_(u).includes(c));}
function classList_(u, cls) {
  if(!canRollCall_(u))throw Error('Student attendance permission required');
  if(!attendanceClasses_(u).includes(cls))throw Error('You are not assigned to this class');
  return users_().filter(x => x.Role === 'STUDENT' && x.Active === 'TRUE' && x.Class_Or_Dept === cls);
}
function attendanceIndex_(date){
 const index=new Map();
 for(const row of rows_(monthTab_('Students',new Date()),STUDENT))if(row.Date===date&&!index.has(row.StudentID))index.set(row.StudentID,row);
 return index;
}
function rosterEntries_(list,done,date=fmt_('yyyy-MM-dd')){
 return list.map(s=>{const r=done.get(s.UserID)||{};const rule=arrival318_(s,date);
 return {id:s.UserID,name:s.FullName,photo:legacyPhoto_(s.PhotoUrl),status:r.Status||'',remarks:r.Remarks||'',...(rule?{cutoff:rule.cutoff}:{})};});
}
function roster_(u,q){
 return rosterEntries_(classList_(u,q.cls),attendanceIndex_(fmt_('yyyy-MM-dd')));
}
function mark_(u, q, stationProof) {
  const list = classList_(u, q.cls), date = fmt_('yyyy-MM-dd'), tab = monthTab_('Students', new Date());
  const done = rows_(tab, STUDENT).filter(r => r.Date === date);
  let saved = 0, failed = 0;
  const byId=new Map(list.map(s=>[s.UserID,s])),prior=new Map(done.map(r=>[r.StudentID,r]));
  if(!Array.isArray(q.marks)||!q.marks.length||new Set(q.marks.map(m=>m?.id)).size!==q.marks.length)throw Error('Invalid or duplicate attendance entries');
  const proof=stationProof||attendanceProof_(u,q,true),now=mins_(fmt_('hh:mm a'));
  // Validate the entire class before saving a row or sending a notification.
  const entries=q.marks.map(m=>{
    const s=byId.get(m?.id);
    if(!s||!['Present','Absent','Leave','Half-Day'].includes(m.status)||m.remarks!=null&&(typeof m.remarks!=='string'||m.remarks.length>300))throw Error('Invalid or duplicate attendance entries');
    const rule=arrival318_(s,date),old=prior.get(s.UserID);
    if(m.status==='Half-Day'&&old?.Status==='Half-Day'&&!m.arrival){
     const evidence=String(old.Remarks||'').match(/^Arrived [0-9:]+ · cutoff [0-9:]+ · /)?.[0]||'';
     return {...m,remarks:evidence&&!String(m.remarks||'').startsWith(evidence)?evidence+(m.remarks||''):m.remarks};
    }
    if(m.status==='Half-Day'||m.arrival){
     if(!rule||!['Present','Half-Day'].includes(m.status))throw Error('Reload class attendance. Arrival rule is unavailable.');
     const time=minute318_(m.arrival);
     if(time>now)throw Error('Student arrival cannot be in the future');
     const half=time>minute318_(rule.cutoff);
     if(m.status==='Half-Day'&&!half)throw Error('Arrival is within the full-day window. Select Present.');
     return {...m,status:half?'Half-Day':'Present',remarks:('Arrived '+m.arrival+' · cutoff '+rule.cutoff+' · '+(m.remarks||'')).slice(0,300)};
    }
    return m;
  });
  const changed=entries.filter(m=>{const old=prior.get(m.id)||{};return old.Status!==m.status||String(old.Remarks||'')!==String(m.remarks||'')})
  const fresh=changed.filter(m=>!prior.has(m.id))
  if(fresh.length>1)appendRows_(tab,STUDENT,fresh.map(m=>{
   const row={Date:date,Class:q.cls,StudentID:m.id,Status:m.status,MarkedBy_Teacher:u.UserID,Remarks:m.remarks||''}
   return STUDENT.map(k=>row[k]||'')
  }))
  changed.forEach(m => {
    const s=byId.get(m.id),old=prior.get(m.id)||{};
    if(old.Status===m.status && String(old.Remarks||'')===String(m.remarks||''))return;
    const alert = m.status === 'Absent' && old.Status !== 'Absent' && s.Email;
    if(old._row||fresh.length<=1)save_(tab, STUDENT, { _row: old._row, Date: date, Day: fmt_('EEEE'), Class: old.Class || q.cls, StudentID: m.id, StudentName: '', Status: m.status, MarkedBy_Teacher: u.UserID, Remarks: m.remarks });
    saved++;
    if(old.Status!==m.status)waSafe_(()=>waAttendance_(s,date,m.status));
    if (alert) try { MailApp.sendEmail(s.Email, 'Absence: ' + s.FullName, s.FullName + ' was marked absent on ' + fmt_('dd-MM-yyyy') + '.'); } catch (e) { failed++; }
  });
  audit_(u, 'ROLL_CALL', q.cls + ' ' + saved+' '+attendanceAudit_(proof));
  return saved + ' students saved ('+proof.mode+')' + (failed ? ', ' + failed + ' parent emails failed' : '');
}
const CLASS_HEAD=['ClassID','Name','Active'];
function classRecords_(){const key='Classes|Class_Master';let list=rows_(key,CLASS_HEAD);if(!list.length){[1,2,3,4,5,6,7,8].forEach(n=>save_(key,CLASS_HEAD,{ClassID:Utilities.getUuid(),Name:'Class '+n,Active:'TRUE'}));list=rows_(key,CLASS_HEAD);}return list;}
function activeClasses_(){return classRecords_().filter(r=>r.Active==='TRUE').map(r=>r.Name);}
function manageClass_(u,q){const list=classRecords_(),name=String(q.name||'').trim(),old=list.find(r=>r.Name===q.oldName&&r.Active==='TRUE');if(!['add','update','delete'].includes(q.operation))throw Error('Invalid operation');if(q.operation!=='delete'&&(!name||name.length>80||name.includes(',')||safe_(name)!==name))throw Error('Invalid class name');if(q.operation!=='delete'&&list.some(r=>r!==old&&r.Name.toLowerCase()===name.toLowerCase()))throw Error('Class name already exists');if(q.operation==='add'){save_('Classes|Class_Master',CLASS_HEAD,{ClassID:Utilities.getUuid(),Name:name,Active:'TRUE'});}else{if(!old)throw Error('Class not found');if(q.operation==='update'&&name!==old.Name){if(classLinked_(old.Name))throw Error('Linked class rename requires historical migration');old.Name=name;save_('Classes|Class_Master',CLASS_HEAD,old);}if(q.operation==='delete'){if(classLinked_(old.Name))throw Error('Class has linked records');old.Active='FALSE';save_('Classes|Class_Master',CLASS_HEAD,old);}}audit_(u,'CLASS_'+q.operation.toUpperCase(),name||q.oldName);return activeClasses_();}

const cls_ = v => /^\d$/.test(String(v).trim()) ? 'Class ' + String(v).trim() : String(v).trim();
function people_(u) {
  const admin = u.Role === 'ADMIN', own = classes_(u), report=insReportScope_(u);
  const list=[],reportUserIds=[];for(const x of users_()){const authorized=report.target(x);if(authorized)reportUserIds.push(x.UserID);if(admin||(x.Active==='TRUE'&&(authorized||x.UserID===u.UserID||(x.Role==='STUDENT'&&own.includes(x.Class_Or_Dept)))))list.push(x);}
  return { reportUserIds, users: list.map(x => ({ id: x.UserID, name: x.FullName, role: x.Role, classes: x.Class_Or_Dept, ...(admin ? {gender:x.Gender||'',email:x.Email,phone:x.Phone,photo:legacyPhoto_(x.PhotoUrl),hasPhoto:!!x.PhotoUrl}:{}), on: x.Active === 'TRUE' })), classes: admin ? activeClasses_() : activeClasses_().filter(c=>own.includes(c)) };
}
function importUsers_(a, q) {
  const all = users_(), skipped = [], created = [];
  let saved = 0;
  (q.rows || []).slice(0, 25).forEach(s => {
    const id = String(s.userid || s.studentid || s.id || '').trim(), role = String(s.role || 'EMPLOYEE').trim().toUpperCase();
    const staffDept = !['STUDENT', 'TEACHER'].includes(role), cl = String(s.classes || s.class || '').split(',').map(x => staffDept ? x.trim() : cls_(x)).filter(Boolean);
    const old = all.find(x => x.UserID === id), pass = String(s.password || '');
    if (!id || id.toUpperCase()==='DEVELOPER' || safe_(id) !== id || !s.fullname || !['TEACHER','EMPLOYEE'].includes(role) || (old && old.Role !== role) ||
        (!staffDept && cl.some(c => !activeClasses_().includes(c))) || (role === 'STUDENT' && cl.length !== 1) || (pass && pass.length < 8)) return skipped.push(id || '(no ID)');
    const u = old || { UserID: id, Role: role, Permissions_JSON: '{}' };
    Object.assign(u, { FullName: s.fullname, Class_Or_Dept: cl.join(',') || u.Class_Or_Dept, Email: s.email || s.parentemail || u.Email, Phone: s.phone || s.parentphone || u.Phone, PhotoUrl: u.PhotoUrl||'', Active: 'TRUE' });
    let secret = pass;
    if (!old && !secret) { secret = Utilities.getUuid().slice(0, 8); created.push({ id, name: s.fullname, password: secret }); }
    if (secret) u.PasswordHash = hash_(secret);
    save_('Users_&_Roles', HEAD['Users_&_Roles'], u);
    if (!old) all.push(u);
    saved++;
  });
  audit_(a, 'IMPORT', saved + ' users');
  return { saved, skipped, created };
}
function override_(a, q) {
  const who = users_().find(x => x.UserID === q.userId);
  if (!who) throw Error('User not found');
  if (['ADMIN','PARENT'].includes(who.Role)) throw Error('Attendance is disabled for this role');
  if (!validDate_(q.date)) throw Error('Choose a valid date');
  for(const key of ['in','out'])if(q[key]&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(q[key]))throw Error('Invalid time');
  if(q.reason!==undefined&&!String(q.reason).trim())throw Error('Correction reason required');
  if (q.date > fmt_('yyyy-MM-dd') && (q.in || q.out || ['Present','Half-Day'].includes(q.status))) throw Error('Cannot mark attendance in the future');
  const [y, m, n] = q.date.split('-').map(Number), d = new Date(y, m - 1, n, 12);
  const student = who.Role === 'STUDENT', head = student ? STUDENT : STAFF;
  const tab = monthTab_(student ? 'Students' : 'Staff', d);
  const r = rows_(tab, head).find(x => x.Date === q.date && x[student ? 'StudentID' : 'UserID'] === who.UserID) || { Date: q.date, Day: fmt_('EEEE', d) };
  const before = JSON.stringify(r);
  if (student) {
    if (!['Present','Absent','Leave'].includes(q.status)&&!(q.status==='Half-Day'&&(r.Status==='Half-Day'||arrival318_(who,q.date)))) throw Error('Choose a valid status for this student');
    Object.assign(r, { Class: r.Class || who.Class_Or_Dept, StudentID: who.UserID, StudentName: who.FullName, Status: q.status, MarkedBy_Teacher: a.UserID, Remarks: q.remarks || r.Remarks });
  } else {
    const t = v => { if (!v) return ''; const [h, mi] = v.split(':').map(Number); return String(h % 12 || 12).padStart(2, '0') + ':' + String(mi).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
    Object.assign(r, { UserID: who.UserID, Name: who.FullName, Role: who.Role });
    if (!['','Present','Absent','Comp-off','Half-Day'].includes(q.status||'')) throw Error('Choose a valid staff status');
    if (q.status === 'Absent' || q.status === 'Comp-off') Object.assign(r, { 'In Time': '', 'Out Time': '', 'Total Hours': '', Mode: q.status, Remarks: q.remarks || q.status });
    else {
      const rule=arrival318_(who,q.date);
      if(rule&&!q.in&&!r['In Time'])throw Error('Enter the actual arrival time for this rule');
      const c = config_(), fill = q.status === 'Present' && !r['In Time'] && !q.in;
      r['In Time'] = t(q.in || (fill ? c.SHIFT_START : '')) || r['In Time'] || '';
      r['Out Time'] = t(q.out || (fill && q.date < fmt_('yyyy-MM-dd') ? c.SHIFT_END : '')) || r['Out Time'] || '';
      if (!r['In Time']) throw Error('Enter an In Time');
      const hours = r['Out Time'] ? (mins_(r['Out Time']) - mins_(r['In Time'])) / 60 : null;
      if (hours !== null && hours < 0) throw Error('Out Time is before In Time');
      r['Total Hours'] = hours === null ? '' : hours.toFixed(2);
      r.Mode = q.status === 'Half-Day' ? 'Half-Day' : 'Manual';
      r.Remarks = q.remarks || q.status || 'Present';
      if(rule&&mins_(r['In Time'])>minute318_(rule.cutoff)){
       r.Mode='Half-Day';r.Remarks='Arrival cutoff '+rule.cutoff+' (Late) · Manual · '+rule.id+' · '+r.Remarks;
      }else if(!rule&&timedHalf318_(JSON.parse(before))&&!q.in&&q.status!=='Present'){
       r.Mode='Half-Day';r.Remarks=JSON.parse(before).Remarks;
      }
    }
  }
  save_(tab, head, r);
  audit_(a, 'OVERRIDE', who.UserID + ' ' + q.date + ' reason: ' + String(q.reason||q.remarks||'legacy correction').slice(0,100));
  audit_(a,'OVERRIDE_BEFORE',who.UserID+' '+q.date+' '+before);
  audit_(a,'OVERRIDE_AFTER',who.UserID+' '+q.date+' '+JSON.stringify(r));
  return 'Attendance updated';
}

const PERMS = ['can_admit_students','can_mark_student_attendance','can_edit_student_profiles','can_view_sensitive_students','can_print_student_cards','can_print_all_reports','MANUAL_REMOTE','can_promote_students'];
const perms_ = u => { try { const p = JSON.parse(u.Permissions_JSON || '{}'); if (!p || typeof p !== 'object' || Array.isArray(p)) throw Error(); return p; } catch(e) { throw Error('Invalid permissions. Contact administrator.'); } };
const ACTION_RULES = ["studentList","studentDetail","studentPatch","studentCard","admissionClasses", "admissionGet", "admitStudent", "checkin", "checkout", "classManage", "config", "holiday", "import", "leave", "mark", "override", "people", "perms", "promote", "report", "resetDevice", "roster", "saveUser", "session", "status"];

function enforceAction_(u,q) {
 if(u.Role === 'ADMIN') return;
 const p=perms_(u), action=q.action;
 if(!['session','status','people'].includes(action) && p['deny_'+action] === true) throw Error('Permission denied: '+action);
}

const NOTES = ['Timestamp','Sender','TargetAudience','Title','Message','Channel','Status'];
function permissions_(a, q) {
  const u = users_().find(x => x.UserID === q.userId);
  if (!u) throw Error('User not found');
  if (u.Role === 'STUDENT') throw Error('Students have no login permissions');
  if (q.load) return Object.fromEntries(Object.entries(perms_(u)).filter(([key])=>insLegacyPermissionVisible_(a,key)));
  if (u.Role === "ADMIN") throw Error("Administrator permissions cannot be restricted here");
  const p = perms_(u);
  PERMS.forEach(k => {if(!insLegacyPermissionVisible_(a,k))return;if(k==='can_promote_students'&&!(q.positivePermissions===true&&q.access&&typeof q.access[k]==='boolean')&&!Object.prototype.hasOwnProperty.call(q,k))return;p[k]=q[k]==='on'||(q.positivePermissions===true&&q.access?.[k]===true);});
  if(q.positivePermissions===true && q.access && typeof q.access==='object'){
    ACTION_RULES.forEach(k=>{const key='allow_'+k;if(!insLegacyPermissionVisible_(a,key))return;if(typeof q.access[key]!=='boolean')return;if(q.access[key])delete p['deny_'+k];else p['deny_'+k]=true;});
  }else{ACTION_RULES.forEach(k => { const key='deny_'+k;if(!insLegacyPermissionVisible_(a,key))return; if(k==='promote'&&!Object.prototype.hasOwnProperty.call(q,key))return;if(q[key]==='on') p[key]=true; else delete p[key]; });}
  // Infrastructure access must not prevent users from loading their own session/status.
  delete p.deny_session; delete p.deny_status; delete p.deny_people;
  u.Permissions_JSON = JSON.stringify(p);
  save_('Users_&_Roles', HEAD['Users_&_Roles'], u);
  audit_(a, 'PERMISSIONS', q.userId + ' updated');
  Object.keys(p).forEach(k => audit_(a,'PERMISSION_RULE',q.userId+' '+k+'='+p[k]));
  return 'Permissions saved';
}
const RECIP = ['Timestamp','Title','UserID','Name','Role','Channels'];
// New staff photos use a private folder, never public Drive sharing.
function legacyPhoto_(v){const url=String(v||'');return /^https:\/\//i.test(url)?url:'';}
function staffPhotoValue_(u){
 const ref=String(u.PhotoUrl||'');
 if(!ref.startsWith('private:'))return legacyPhoto_(ref);
 try{const b=DriveApp.getFileById(ref.slice(8)).getBlob(),type=b.getContentType();if(!['image/jpeg','image/png'].includes(type))return '';return 'data:'+type+';base64,'+Utilities.base64Encode(b.getBytes());}catch(e){return '';}
}
function savePhoto_(id,dataUrl){return 'private:'+privateMediaPhoto_(id,dataUrl,'PRIVATE_STAFF_PHOTOS','Gurukul private staff photos');}
function staffPhoto_(a,q){
 if(a.Role!=='ADMIN'&&a.UserID!==q.userId)throw Error('Photo access denied');
 const u=users_().find(r=>r.UserID===q.userId&&r.Role!=='STUDENT');if(!u)throw Error('User not found');
 return {photo:staffPhotoValue_(u)};
}

function setupFolders_() {
  const y = Number(fmt_('yyyy'));
  Object.keys(DBS).forEach(k => openDb_(k, DBS[k][2] ? y : null));
  [['Directory|Users', DIR], ['Credentials|Credentials', CRED], ['Classes|Allotments', ALLOT]].forEach(([n, h]) => sheet_(n, h));
  try { DriveApp.getFileById(ss_().getId()).moveTo(folder_('System')); } catch (e) {}
}
// Run once after deploying this version, before initialSetup(): moves old users and attendance tabs into the new files.
function migrate_() {
  const out = [], old = ss_().getSheetByName(USERS);
  if (old && !rows_('Directory|Users', DIR).length) {
    const v = old.getDataRange().getDisplayValues(), h = v.shift();
    const list = v.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]]))).filter(r => r.UserID);
    appendRows_('Directory|Users', DIR, list.map(r => DIR.map(k => r[k])));
    appendRows_('Credentials|Credentials', CRED, list.map(r => CRED.map(k => r[k])));
    out.push(list.length + ' users moved. Delete the old Users_&_Roles tab after you check them.');
  }
  Object.keys(props_().getProperties()).forEach(k => {
    const m = /^BOOK_(\d{4})$/.exec(k);
    if (!m) return;
    SpreadsheetApp.openById(props_().getProperty(k)).getSheets().forEach(sh => {
      const t = /^(Staff|Students)_(\w+)$/.exec(sh.getName());
      if (!t) return;
      const dest = openDb_(t[1], m[1]);
      if (dest.getSheetByName(t[2])) return;
      sh.copyTo(dest).setName(t[2]);
      tidy_(dest, t[2], true);
      out.push(t[1] + ' ' + t[2] + ' ' + m[1] + ' copied');
    });
  });
  return out.join('\n') || 'Nothing to move';
}
function installTriggers_() {
  ScriptApp.getProjectTriggers().filter(t=>['dailyJob_','prepareYear_'].includes(t.getHandlerFunction())).forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('dailyJob_').timeBased().everyDays(1).atHour(6).create();
  ScriptApp.newTrigger('prepareYear_').timeBased().onMonthDay(25).atHour(2).create();
}
function syncLeavesJob_() {
  if(!insRelease_().attendance)return;
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { if (!planReadOnly319_()&&config_().LEAVE_CALENDAR_ID) syncLeaves_(); } finally { lock.releaseLock(); }
}
function prepareYear_() {
  if (fmt_('M') === '12') ['Staff', 'Students'].forEach(k => openDb_(k, Number(fmt_('yyyy')) + 1));
}
// Calendar events titled "<UserID> Absent|Comp-off|Half-Day|Leave" (all-day or timed) become attendance rows.
function syncLeaves_() {
  const id = config_().LEAVE_CALENDAR_ID;
  if (!id) throw Error('Set LEAVE_CALENDAR_ID in Settings first');
  const cal = CalendarApp.getCalendarById(id);
  if (!cal) throw Error('Calendar not found. Share it with the account that owns this script.');
  const from = new Date(), to = new Date(), all = users_().filter(x => x.Active === 'TRUE');
  from.setDate(from.getDate() - 30);
  to.setDate(to.getDate() + 60);
  let count = 0;
  cal.getEvents(from, to).forEach(ev => {
    const m = /^\s*(\S+)\s+(Absent|Comp-off|Half-Day|Leave)\b/i.exec(ev.getTitle());
    const u = m && all.find(x => x.UserID.toLowerCase() === m[1].toLowerCase());
    if (!u) return;
    const type = ['Absent', 'Comp-off', 'Half-Day'].find(t => t.toLowerCase() === m[2].toLowerCase()) || 'Absent';
    const allDay = ev.isAllDayEvent(), start = allDay ? ev.getAllDayStartDate() : ev.getStartTime();
    const end = allDay ? ev.getAllDayEndDate() : new Date(start.getTime() + 1);
    for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) count += leaveRow_(u, d, type, ev.getDescription() || ev.getTitle());
  });
  return count + ' leave days updated from the calendar';
}
function leaveRow_(u, d, type, note) {
  if (u.Role === 'ADMIN') return 0;
  d = new Date(d.getTime() + 12 * 3600000);
  const iso = fmt_('yyyy-MM-dd', d), student = u.Role === 'STUDENT', head = student ? STUDENT : STAFF, tab = monthTab_(student ? 'Students' : 'Staff', d);
  const r = rows_(tab, head).find(x => x.Date === iso && x[student ? 'StudentID' : 'UserID'] === u.UserID) || { Date: iso, Day: fmt_('EEEE', d) };
  if (student ? ['Present','Half-Day','Leave'].includes(r.Status) : r['In Time'] || r.Mode === type) return 0;
  if (student) Object.assign(r, { Class: r.Class || u.Class_Or_Dept, StudentID: u.UserID, StudentName: u.FullName, Status: 'Leave', MarkedBy_Teacher: 'CALENDAR', Remarks: note });
  else Object.assign(r, { UserID: u.UserID, Name: u.FullName, Role: u.Role, Mode: type, Remarks: type + ': ' + note });
  save_(tab, head, r);
  return 1;
}
// Core roles, logging and academic session
const ROLES = ['ADMIN','PRINCIPAL','VICE_PRINCIPAL','HR','ACCOUNTANT','LIBRARIAN','TRANSPORT','SECURITY','RECEPTIONIST','AUDITOR','TEACHER','EMPLOYEE','STUDENT','PARENT'];
const ERRH = ['Timestamp', 'Where', 'Message'], LOGH = ['Timestamp', 'UserID', 'Result', 'Reason'];
const logError_ = (where, e) => { try { sheet_('Error_Log', ERRH).appendRow([new Date(), where, safe_(e && e.message || e)]); } catch (x) {} };
const logLogin_ = (id, result, why) => { try { sheet_('Login_Log', LOGH).appendRow([new Date(), safe_(id), result, why]); } catch (x) {} };
function currentSession_() {
  const span=config_().SESSION_RANGE;
  if(span&&sessionRange323_(span)){const [a,b]=span.split('|'),d=fmt_('yyyy-MM-dd');if(a<=d&&d<=b)return a.slice(0,4)+'-'+b.slice(2,4)}
  const y = Number(fmt_('yyyy')), start = Number(fmt_('M')) >= 4 ? y : y - 1;
  return config_().ACADEMIC_SESSION || start + '-' + String(start + 1).slice(2);
}
function backup_(kind, by) {
  const dir = folder_('Backups').createFolder(kind + ' ' + fmt_('yyyy-MM-dd HHmm'));
  const ids = Object.entries(props_().getProperties()).filter(([k]) => /^DB_/.test(k)).map(([, v]) => v).concat(ss_().getId());
  ids.forEach(id => { const f = DriveApp.getFileById(id); f.makeCopy(f.getName(), dir); });
  props_().setProperty('LAST_BACKUP', new Date().toISOString());
  return ids.length + ' files copied to Backups/' + dir.getName();
}
function dailyJob_() {
  const lock = LockService.getScriptLock(), log = [], sys = { UserID: 'SYSTEM', Role: 'ADMIN', Permissions_JSON: '{}' };
  lock.waitLock(30000);
  try {
    if (!planReadOnly319_()&&insRelease_().attendance&&config_().LEAVE_CALENDAR_ID) log.push(syncLeaves_());
    log.push('daily ' + backup_('Daily'));
    if (fmt_('u') === '7') log.push('weekly ' + backup_('Weekly'));
    if (fmt_('d') === '1') log.push('monthly ' + backup_('Monthly'));
    expireBackups322_();
    audit_(sys, 'DAILY_JOB', log.join('; '));
  } catch (e) { logError_('dailyJob_', e); } finally { lock.releaseLock(); }
}
function health_() {
  return { session: currentSession_(), databases: Object.keys(props_().getProperties()).filter(k => /^DB_/.test(k)).length,
    errors: rows_('Error_Log', ERRH).length, failedLogins: rows_('Login_Log', LOGH).filter(r => r.Result === 'FAIL').length, lastBackup: props_().getProperty('LAST_BACKUP') || 'never' };
}

function yearlyReport_(u,q){const y=String(q.month);if(!/^\d{4}$/.test(y)||Number(y)<2020||Number(y)>Number(fmt_('yyyy')))throw Error('Choose a valid year');const reports=Array.from({length:12},(_,i)=>y+'-'+String(i+1).padStart(2,'0')).filter(m=>m<=fmt_('yyyy-MM')).map((month,i)=>report_(u,{...q,month,type:'monthly',skipPhoto:i!==0}));const out={...reports[0],days:reports.flatMap(r=>r.days),sum:{}};Object.keys(reports[0].sum).forEach(k=>out.sum[k]=reports.reduce((n,r)=>n+r.sum[k],0));const n=out.sum.Present+out.sum.Absent+out.sum.Leave;out.percent=n?Math.round(100*out.sum.Present/n):null;return out;}

function classLinked_(name){return true; /* Protect historical class names and archived records. */ }

const TEMP_ALLOT=['AssignmentID','Class','TeacherID','TeacherName','Role','Subject','Active','StartDate','EndDate','Reason','AssignedBy'];
function requireGrant_(u,key){if(u.Role!=='ADMIN'&&!perms_(u)[key])throw Error('Permission denied: '+key);}
function temporaryRows_(){return rows_('Classes|Temporary_Allotments',TEMP_ALLOT);}
function activeTemporary_(date){date=date||fmt_('yyyy-MM-dd');return temporaryRows_().filter(r=>r.Active==='TRUE'&&r.StartDate<=date&&date<=r.EndDate);}
function temporaryRevoke_(u,q){requireGrant_(u,'can_manage_teachers');const r=temporaryRows_().find(r=>r.AssignmentID===q.id&&r.Active==='TRUE');if(!r)throw Error('Assignment not found');r.Active='FALSE';save_('Classes|Temporary_Allotments',TEMP_ALLOT,r);audit_(u,'TEMP_REVOKE',q.id);return 'Temporary assignment revoked';}
function privateStudentPhoto_(id,data){return privateMediaPhoto_(id,data,'PRIVATE_STUDENT_PHOTOS','Gurukul private student photos');}
function privateMediaPhoto_(id,data,key,folderName){
 const m=/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(String(data));
 if(!m||data.length>400000)throw Error('Invalid or oversized photo');
 let fid=props_().getProperty(key);let dir=fid?DriveApp.getFolderById(fid):DriveApp.createFolder(folderName);
 if(!fid)props_().setProperty(key,dir.getId());
 if(dir.getSharingAccess()!==DriveApp.Access.PRIVATE||dir.getEditors().length||dir.getViewers().length)throw Error('Photo folder must be private');
 const f=dir.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]),'image/'+m[1],id));return f.getId();
}
function canEditStudent_(a){return a.Role==='ADMIN'||(a.Role==='TEACHER'&&perms_(a).can_edit_student_profiles===true);}
function canPrintStudent_(a){return a.Role==='ADMIN'||perms_(a).can_print_student_cards===true;}
function studentScope_(a,id,mode){if(!(mode==='print'?canPrintStudent_(a):mode==='list'?(canEditStudent_(a)||canPrintStudent_(a)):canEditStudent_(a)))throw Error('Student permission required');const own=classes_(a);const list=users_().filter(x=>x.Role==='STUDENT'&&(a.Role==='ADMIN'||(x.Active==='TRUE'&&own.includes(x.Class_Or_Dept))));if(!id)return list;const u=list.find(x=>x.UserID===id);if(!u)throw Error('Student outside assigned classes');return u;}
function centralStudentPhoto_(u,p){if(p.PrivatePhotoID){const b=DriveApp.getFileById(p.PrivatePhotoID).getBlob();return 'data:'+b.getContentType()+';base64,'+Utilities.base64Encode(b.getBytes());}return u.PhotoUrl||'';}
function studentCard_(a,q){
 if(!q.userId)throw Error('Select student');
 const u=studentScope_(a,q.userId,'print'),session=currentSession_(),p=studentAdmission_(u.UserID,session),c=config_(),b=schoolInfo_(c);
 const schoolInfo={name:c.ID_CARD_NAME||b.name,address:b.address,phone:b.phone,session,udiseCode:b.dise,logoUrl:b.logoUrl||'',layout:c.ID_SIGNATURE_LAYOUT,signatureUrl:c.ID_CARD_SIGNATURE_URL||'',signatureLabel:'Principal / Headmaster'};
 const student={id:p.Samagra||u.UserID,samagra:p.Samagra||'',roll:p.Roll||'',apaar:p.APAAR||'',aadhaar:p.Aadhaar||'',name:u.FullName,fatherName:p.Father||'',motherName:p.Mother||'',studentClass:u.Class_Or_Dept,dob:p.DOB||'',mobile:u.Phone||'',address:p.Address||'',photoUrl:centralStudentPhoto_(u,p)};
 if(q.format==='card317'){
  if((student.aadhaar||student.apaar)&&a.Role!=='ADMIN'&&perms_(a).can_view_sensitive_students!==true)throw Error('Sensitive student data permission required to print full IDs');
  return {schoolInfo,students:[student]};
 }
 if(q.format==='card316')return {schoolInfo,students:[{...student,aadhaar:student.aadhaar?'XXXX XXXX '+student.aadhaar.slice(-4):''}]};
 return {data:{name:u.FullName,phone:u.Phone,father:p.Father||'',dob:p.DOB||'',bloodGroup:p.BloodGroup||'',address:p.Address||''},photo:student.photoUrl};
}
function studentList_(a){return studentScope_(a,null,'list').map(x=>({id:x.UserID,name:x.FullName,cls:x.Class_Or_Dept}));}
function studentDetail_(a,q){const u=studentScope_(a,q.userId),p=studentAdmission_(u.UserID,currentSession_());const sensitive=a.Role==='ADMIN'||perms_(a).can_view_sensitive_students===true;const data={gender:u.Gender||'',name:u.FullName,phone:u.Phone,email:u.Email,classes:u.Class_Or_Dept,active:u.Active==='TRUE'};for(const [k,v] of Object.entries(ADMISSION_MAP))if(sensitive||!['aadhaar','health','bank','ifsc','category','caste','casteCertificate','domicileCertificate'].includes(k))data[k]=p[v]||'';let photo='';photo=centralStudentPhoto_(u,p);return {data,photo,sensitive,cardAllowed:canPrintStudent_(a)&&(a.Role==='ADMIN'||!perms_(a).deny_studentCard)};}
function studentPatch_(a,q){const u=studentScope_(a,q.userId),session=currentSession_(),prior=studentAdmission_(u.UserID,session),p={...prior},key=u.UserID;const fields={photo:['photoData'],personal:['name','dob','gender','bloodGroup'],contact:['father','mother','phone','email','address'],school:['enrollment','enrollmentDate','roll','sssm','pen','apaar'],sensitive:['aadhaar','health','category','caste','casteCertificate','domicileCertificate','bank','ifsc']};const keys=fields[q.task];if(!keys)throw Error('Invalid update');if(q.task==='sensitive'&&a.Role!=='ADMIN'&&perms_(a).can_view_sensitive_students!==true)throw Error('Sensitive access required');if(q.task==='school'){
 if(q.roll!==undefined&&String(q.roll)!==String(p.Roll||''))throw Error('Roll number is assigned automatically');
 if(q.sssm!==undefined&&String(q.sssm).trim()!==String(p.Samagra||'')){
 if(p.Samagra||a.Role!=='ADMIN')throw Error('Samagra ID is permanent');
 const sid=admissionIdentity_({sssm:q.sssm});
 if(users_().some(x=>x.UserID===sid&&x.UserID!==u.UserID)||rows_('Directory|Student_Admission',ADMISSION_FIELDS).some(x=>x.Samagra===sid&&admissionStudentId_(x)!==u.UserID))throw Error('Samagra ID already registered');
 }
}
if(keys.includes('gender')&&q.gender!==undefined)u.Gender=gender324_(q.gender);const patch={};for(const k of keys)if(Object.prototype.hasOwnProperty.call(q,k))patch[k]=q[k];if(q.task==='photo'){if(!patch.photoData)throw Error('Choose photo');p.PrivatePhotoID=privateStudentPhoto_(p.Samagra||u.UserID,patch.photoData);}else{for(const [k,v] of Object.entries(ADMISSION_MAP))if(k in patch){const value=String(patch[k]).trim();if(value.length>300)throw Error('Field too long');if(k==='bloodGroup'&&value&&!/^(A|B|AB|O)[+-]$/.test(value))throw Error('Invalid blood group');if(k==='aadhaar'&&value&&!/^\d{12}$/.test(value))throw Error('Invalid Aadhaar');if(k==='ifsc'&&value&&!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(value.toUpperCase()))throw Error('Invalid IFSC');if(['dob','enrollmentDate'].includes(k)&&value){const d=new Date(value+'T00:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==value||value>fmt_('yyyy-MM-dd'))throw Error('Invalid date');}p[v]=k==='ifsc'?value.toUpperCase():value;}if(p.DOB&&p.EnrollmentDate&&p.EnrollmentDate<p.DOB)throw Error('Admission date precedes birth');if(['personal','contact'].includes(q.task)){for(const k of ['Father','Mother','DOB'])if(!p[k]&&Object.keys(ADMISSION_MAP).some(x=>ADMISSION_MAP[x]===k&&x in patch))throw Error(k+' required');}if('name' in patch){if(!String(patch.name).trim())throw Error('Name required');u.FullName=String(patch.name).trim();}if('phone' in patch){if(!/^\d{10}$/.test(patch.phone))throw Error('Invalid phone');u.Phone=patch.phone;}if('email' in patch)u.Email=patch.email;for(const k of ['Samagra','PEN','APAAR','Enrollment','Aadhaar'])if(p[k]&&rows_('Directory|Student_Admission',ADMISSION_FIELDS).some(r=>r[k]===p[k]&&admissionStudentId_(r)!==u.UserID))throw Error(k+' already registered');}
 saveStudentAdmission_(u.UserID,prior,p,a.UserID);save_(USERS,HEAD[USERS],u);audit_(a,'STUDENT_PATCH',u.UserID+' '+q.task);return 'Student updated';}
function studentBulk_(a,q){if(a.Role!=='ADMIN')throw Error('Admin only');if(!Array.isArray(q.students)||q.students.length>25||!q.students.length)throw Error('Submit 1–25 students');return q.students.map((r,i)=>{try{admitStudent_(a,{...r,edit:false,photoData:undefined});return {row:i+1,ok:true};}catch(e){return {row:i+1,ok:false,error:e.message};}});}

// Android parity extensions; all retain the existing canonical sheets and API envelope.
function validDate_(value){const v=String(value||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===v;}
function saveHoliday_(a,q){
 if(a.Role!=='ADMIN')throw Error('Admin only');
 if(!validDate_(q.date)||!['Holiday','Week Off'].includes(q.type))throw Error('Choose a valid date and holiday type');
 const old=rows_('Holidays',HEAD.Holidays).filter(r=>r.Date===q.date).pop()||{};
 save_('Holidays',HEAD.Holidays,{_row:old._row,Date:q.date,Type:q.type,Note:q.note||''});audit_(a,'HOLIDAY',q.date);return 'Holiday saved';
}
function attendanceGet_(a,q){
 if(a.Role!=='ADMIN')throw Error('Admin only');
 if(!validDate_(q.date))throw Error('Choose a valid date');
 const who=users_().find(x=>x.UserID===q.userId);if(!who||['ADMIN','PARENT'].includes(who.Role))throw Error('Select an eligible person');
 const student=who.Role==='STUDENT',parts=q.date.split('-').map(Number),d=new Date(parts[0],parts[1]-1,parts[2],12);
 const row=rows_(monthTab_(student?'Students':'Staff',d),student?STUDENT:STAFF).find(r=>r.Date===q.date&&r[student?'StudentID':'UserID']===who.UserID);
 return {student,found:!!row,record:row||{}};
}
function studentAdminUpdate_(a,q){
 if(a.Role!=='ADMIN')throw Error('Admin only');
 const u=users_().find(x=>x.UserID===q.userId&&x.Role==='STUDENT');if(!u)throw Error('Student not found');
 if(!activeClasses_().includes(q.classes)||!['TRUE','FALSE'].includes(q.active)||!String(q.reason||'').trim())throw Error('Choose class, status and reason');
 const old=u.Class_Or_Dept+' '+u.Active;
 u.Class_Or_Dept=q.classes;u.Active=q.active;save_(USERS,HEAD[USERS],u);audit_(a,'STUDENT_CLASS_STATUS',u.UserID+' '+old+' -> '+q.classes+' '+q.active+'; '+String(q.reason).slice(0,100));
 return 'Student class/status updated';
}

// Controlled current-class promotion. Historical attendance and examination
// enrollment/result records are never modified. One promotion per student
// per configured school academic session, with a resumable operation receipt.
const PROMOTION_TAB='Classes|Promotion_History';
const PROMOTION_HEAD=['OperationID','AcademicSession','StudentID','FromClassID','ToClassID','ActorID','Status','Reason','UpdatedAt','BatchHash'];
function canPromote_(u){
 if(u.Role==='ADMIN')return true;
 const p=perms_(u);
 return ['TEACHER','EMPLOYEE'].includes(u.Role)&&p.can_promote_students===true&&!p.deny_promote;
}
function promotionSources_(u,active){
 if(u.Role==='ADMIN')return active;
 // Temporary teaching coverage is not authorization for permanent promotion.
 const assigned=String(u.Class_Or_Dept||'').split(',').map(v=>v.trim()).filter(Boolean);
 return active.filter(c=>assigned.includes(c.Name));
}
function promotionWriteRanges_(name,head,records,first,last){
 if(!records.length)return;
 const ordered=records.slice().sort((a,b)=>a._row-b._row);
 if(ordered.some((r,i)=>!Number.isInteger(r._row)||r._row<2||i&&ordered[i-1]._row===r._row))throw Error('Invalid canonical row mapping');
 const sh=sheet_(name,head),existing=sh.getRange(1,1,1,head.length).getDisplayValues()[0];
 if(head.some((k,i)=>existing[i]!==k))throw Error('Unexpected database headers; contact administrator');
 if(ordered[ordered.length-1]._row>sh.getLastRow())throw Error('Canonical row no longer exists');
 if(requestRows){requestRows.delete(name);if(name==='Config')requestRows.delete(':resolvedConfig');if([USERS,'Directory|Users','Credentials|Credentials'].includes(name))requestRows.delete(USERS);}
 for(let i=0;i<ordered.length;){
  let j=i+1;while(j<ordered.length&&ordered[j]._row===ordered[j-1]._row+1)j++;
  const matrix=ordered.slice(i,j).map(r=>head.slice(first,last+1).map(k=>safe_(r[k])));
  sh.getRange(ordered[i]._row,first+1,matrix.length,last-first+1).setNumberFormat('@').setValues(matrix);
  i=j;
 }
}
function promotionMoveBatch_(students,target){
 const updates=students.map(x=>({...x,Class_Or_Dept:target}));
 const col=DIR.indexOf('Class_Or_Dept');
 promotionWriteRanges_('Directory|Users',DIR,updates,col,col);
 if(updates.length)SpreadsheetApp.flush();
 for(const student of students)student.Class_Or_Dept=target;
}
function promotionCompleteBatch_(records){
 promotionWriteRanges_(PROMOTION_TAB,PROMOTION_HEAD,records,PROMOTION_HEAD.indexOf('Status'),PROMOTION_HEAD.indexOf('UpdatedAt'));
 if(records.length)SpreadsheetApp.flush();
}
function promoteClass_(u,q){
 if(!canPromote_(u))throw Error('Class promotion permission required');
 const active=classRecords_().filter(c=>c.Active==='TRUE'),sources=promotionSources_(u,active),session=currentSession_();
 const fullHistory=rows_(PROMOTION_TAB,PROMOTION_HEAD),history=fullHistory.filter(r=>r.AcademicSession===session);
 const sourceIds=new Set(sources.map(c=>c.ClassID)),byClass=new Map(active.map(c=>[c.ClassID,c.Name]));
 const myOps=new Map();
 for(const r of history)if(r.ActorID===u.UserID&&sourceIds.has(r.FromClassID)){
  if(!myOps.has(r.OperationID))myOps.set(r.OperationID,[]);myOps.get(r.OperationID).push(r);
 }
 const summary=(id,batch)=>{const h=batch[0],complete=batch.filter(r=>r.Status==='COMPLETE').length;
  return {id,label:(byClass.get(h.FromClassID)||h.FromClassID)+' → '+(byClass.get(h.ToClassID)||h.ToClassID),total:batch.length,complete,pending:batch.length-complete,updatedAt:batch.reduce((v,r)=>String(r.UpdatedAt)>v?String(r.UpdatedAt):v,'')};};
 const pendingOps=[...myOps].filter(([,batch])=>batch.some(r=>r.Status==='PENDING')).map(([id])=>id);
 if(q.mode==='status'){const batch=myOps.get(q.operationId);if(!batch)throw Error('Promotion receipt not found for this user and session');return summary(q.operationId,batch);}
 if(q.mode==='meta'){
  const counts=new Map(),previous=new Set(history.map(r=>r.StudentID));
  // Show headcounts only for authorized source classes (and destination counts
  // are not exposed until an authorized source/destination preview).
  for(const student of users_())if(student.Role==='STUDENT'&&student.Active==='TRUE'){const old=counts.get(student.Class_Or_Dept)||{total:0,eligible:0};old.total++;if(!previous.has(student.UserID))old.eligible++;counts.set(student.Class_Or_Dept,old);}
  return {session,sources:sources.map(c=>({id:c.ClassID,name:c.Name,...(counts.get(c.Name)||{total:0,eligible:0})})),targets:active.map(c=>({id:c.ClassID,name:c.Name})),limit:100,pending:pendingOps.map(id=>summary(id,myOps.get(id))),recent:[...myOps].reverse().slice(0,12).map(([id,batch])=>summary(id,batch))};
 }
 if(q.mode==='resume'){
  if(!pendingOps.includes(q.operationId))throw Error('No pending promotion receipt for this user and session');
  const batch=history.filter(r=>r.OperationID===q.operationId),h=batch[0],ids=batch.map(r=>r.StudentID);
  const hash=hmac_(JSON.stringify([u.UserID,session,h.FromClassID,h.ToClassID,h.Reason,[...ids].sort()]));
  if(batch.some(r=>r.ActorID!==u.UserID||r.BatchHash!==hash))throw Error('Incomplete receipt reservation. Contact administrator for reconciliation.');
  return {session,fromClassId:h.FromClassID,toClassId:h.ToClassID,studentIds:ids,operationId:q.operationId,reason:h.Reason,confirm:true,confirmOccupied:true};
 }
 if(!['preview','commit'].includes(q.mode))throw Error('Invalid promotion operation');
 const from=sources.find(c=>c.ClassID===q.fromClassId),to=active.find(c=>c.ClassID===q.toClassId);
 if(!from)throw Error('Source class is not assigned or active');
 if(!to||to.ClassID===from.ClassID)throw Error('Choose a different active destination class');
 const students=users_().filter(s=>s.Role==='STUDENT'&&s.Active==='TRUE');
 const previous=new Map(history.map(r=>[r.StudentID,r])),byStudent=new Map(students.map(s=>[s.UserID,s]));
 const targetCount=students.filter(s=>s.Class_Or_Dept===to.Name).length;
 if(q.mode==='preview')return {session,from:from.Name,to:to.Name,targetCount,students:students.filter(s=>s.Class_Or_Dept===from.Name).map(s=>({id:s.UserID,name:s.FullName,eligible:!previous.has(s.UserID),status:previous.get(s.UserID)?.Status||''}))};
 if(q.confirm!==true||q.session!==session)throw Error('Confirm the current academic session and review the promotion');
 const reason=String(q.reason||'').trim();
 if(!reason||reason.length>200||safe_(reason)!==reason)throw Error('Enter a valid promotion reason (maximum 200 characters; start with text)');
 const op=String(q.operationId||'');
 if(!/^[A-Za-z0-9_-]{12,80}$/.test(op))throw Error('Invalid promotion receipt');
 const ids=q.studentIds;
 if(!Array.isArray(ids)||!ids.length||ids.length>100||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!id||id.length>150))throw Error('Select 1–100 unique students');
 const batchHash=hmac_(JSON.stringify([u.UserID,session,from.ClassID,to.ClassID,reason,[...ids].sort()]));
 const sameOp=fullHistory.filter(r=>r.OperationID===op);
 if(sameOp.some(r=>r.ActorID!==u.UserID||r.AcademicSession!==session||r.FromClassID!==from.ClassID||r.ToClassID!==to.ClassID||r.Reason!==reason||r.BatchHash!==batchHash||!ids.includes(r.StudentID)))throw Error('Promotion receipt belongs to a different operation');
 // Validate the entire selection before the first write. Replays can resume
 // only the same actor, session, from/to and selected students.
 const plan=ids.map(id=>{
  const h=previous.get(id),student=byStudent.get(id);
  if(!student)throw Error('Student is inactive or not found: '+id);
  if(h){
   if(h.OperationID!==op||h.ActorID!==u.UserID||h.FromClassID!==from.ClassID||h.ToClassID!==to.ClassID)throw Error('Student already has a promotion record this session: '+id);
   if(!['PENDING','COMPLETE'].includes(h.Status))throw Error('Invalid promotion history; contact administrator');
   if(h.Status==='COMPLETE')return {student,h,done:true};
   if(![from.Name,to.Name].includes(student.Class_Or_Dept))throw Error('Student class changed during promotion; contact administrator: '+id);
  }else if(student.Class_Or_Dept!==from.Name)throw Error('Student no longer belongs to source class: '+id);
  return {student,h,done:false};
 });
 const resumedInTarget=plan.filter(x=>x.h&&x.student.Class_Or_Dept===to.Name).length;
 if(plan.some(x=>!x.done)&&targetCount>resumedInTarget&&q.confirmOccupied!==true)throw Error('Destination already has students. Review and confirm combining classes.');
 let moved=0,replayed=0;
 try{
  // Reserve the entire validated receipt in one range write, before moving
  // anyone. A new login can recover the same selection from pending history.
  const pending=plan.filter(x=>!x.h).map(x=>({OperationID:op,AcademicSession:session,StudentID:x.student.UserID,FromClassID:from.ClassID,ToClassID:to.ClassID,ActorID:u.UserID,Status:'PENDING',Reason:reason,UpdatedAt:fmt_('yyyy-MM-dd HH:mm:ss'),BatchHash:batchHash}));
  if(pending.length)appendRows_(PROMOTION_TAB,PROMOTION_HEAD,pending.map(r=>PROMOTION_HEAD.map(k=>r[k])));
  const reserved=new Map(rows_(PROMOTION_TAB,PROMOTION_HEAD).filter(r=>r.OperationID===op).map(r=>[r.StudentID,r]));
  const moving=[],completing=[];
  for(const item of plan){
   if(item.done){replayed++;continue;}
   const student=item.student,h=reserved.get(student.UserID);
   if(!h||h.BatchHash!==batchHash)throw Error('Promotion receipt reservation missing');
   if(student.Class_Or_Dept===from.Name)moving.push(student);else replayed++;
   completing.push({...h,Status:'COMPLETE',UpdatedAt:fmt_('yyyy-MM-dd HH:mm:ss')});
  }
  // Reservation is authoritative and resumable. Flush moves before recording
  // completion, so a partial failure cannot mark an unmoved student complete.
  if(pending.length)SpreadsheetApp.flush();
  promotionMoveBatch_(moving,to.Name);
  promotionCompleteBatch_(completing);
  moved=moving.length;
  // Detailed per-student history already contains actor/session/reason/receipt.
  // Keep a single audited batch event instead of one Drive/Sheets call per pupil.
 }catch(e){logError_('class promotion '+op,e);throw Error('Promotion interrupted. '+moved+' student(s) confirmed in this request. Keep the same selection and receipt and retry; contact administrator if needed.');}
 audit_(u,'CLASS_PROMOTION',from.Name+' -> '+to.Name+' '+session+' '+op+' moved '+moved+' replayed '+replayed);
 return {operationId:op,session,moved,replayed,remaining:students.filter(s=>s.Class_Or_Dept===from.Name).length,message:moved+' student(s) promoted'+(replayed?', '+replayed+' already completed':'')};
}


// One school deployment. GET serves only presentation markup. POST validates requests.
function doGet(e) {
  const root=String(props_().getProperty('GURUKUL_PAGES_ROOT')||'').trim().replace(/\/+$/,'')+'/';
  if(!/^https:\/\/[a-z0-9-]+\.github\.io\/(?:[a-z0-9_-][a-z0-9._-]*\/)*$/i.test(root))
    return HtmlService.createHtmlOutput('Set GURUKUL_PAGES_ROOT to the HTTPS GitHub Pages directory containing index.html.');
  const p=e?.parameter||{},lang=p.lang==='hi'?'hi':'en';
  const page=p.page==='admissions'||p.page==='donate'?p.page:'staff';
  const base='<base href="'+root+'">';
  const html=page==='staff'
    ?HtmlService.createHtmlOutputFromFile('Staff').getContent().replace('<head>','<head>'+base)
    :'<!doctype html><html lang="'+lang+'"><head>'+base+'<link rel="stylesheet" href="css/school.css"></head><body data-form="'+page+'"><main style="text-align:center;margin:16vh 0" id="message">Loading…</main><script type="module" src="js/site.js"></script></body></html>';
  return HtmlService.createHtmlOutput(html).addMetaTag('viewport','width=device-width, initial-scale=1, viewport-fit=cover').setTitle('Gurukul School');
}
