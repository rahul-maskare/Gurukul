const HEAD = {
  Config: ['Key','Value'],
  'Users_&_Roles': ['UserID','FullName','Role','Class_Or_Dept','Email','Phone','PasswordHash','PhotoUrl','DeviceID','Permissions_JSON','Active'],
  Holidays: ['Date','Type','Note'],
  Audit_Log: ['Timestamp','ActorID','Role','Action','Details'],
  Intelligence_Alerts: ['Timestamp','UserID','AlertType','Severity','Description','Resolved']
};
const STAFF = ['Date','Day','UserID','Name','Role','In Time','Out Time','Total Hours','Mode','Remarks','Verified Distance (m)'];
const ss = () => SpreadsheetApp.getActiveSpreadsheet();
const props = () => PropertiesService.getScriptProperties();
const fmt = (p, d) => Utilities.formatDate(d || new Date(), Session.getScriptTimeZone(), p);
const safe = v => String(v == null ? '' : v).slice(0, 300).replace(/^([=+\-@])/, "'$1");

const USERS = 'Users_&_Roles', ROOT_FOLDER = 'Gurukul Attendance System';
const DIR = ['UserID','FullName','Role','Class_Or_Dept','Email','Phone','PhotoUrl','Permissions_JSON','Active'];
const CRED = ['UserID','PasswordHash','DeviceID'];
const ALLOT = ['Class','TeacherID','TeacherName','Role','Subject','Active'];
const WORK = ['WorkID','Date','UserID','Name','Task','Due','Status','AssignedBy'];
const RESULT = ['Exam','Class','Subject','StudentID','StudentName','Marks','MaxMarks','EnteredBy'];
// Every database is its own Google Sheet file in its own Drive folder: [folder, file name, one file per year]
const DBS = {
  Directory: ['Directory', 'Directory', false], Credentials: ['Credentials', 'Credentials', false], Classes: ['Classes', 'Class Management', false],
  Staff: ['Staff Attendance', 'Staff Attendance {y}', true], Students: ['Student Attendance', 'Student Attendance {y}', true],
  Results: ['Results', 'Results {y}', true], Exams: ['Exams', 'Gurukul Exams', false]
};
const BOOKS = {};
function folder(name) {
  const rootId = props().getProperty('FOLDER_ROOT'), root = rootId ? DriveApp.getFolderById(rootId) : DriveApp.createFolder(ROOT_FOLDER);
  if (!rootId) props().setProperty('FOLDER_ROOT', root.getId());
  const id = props().getProperty('FOLDER_' + name);
  if (id) return DriveApp.getFolderById(id);
  const sub = root.createFolder(name);
  props().setProperty('FOLDER_' + name, sub.getId());
  return sub;
}
function openDb(key, year) {
  const id = key + (year ? '_' + year : '');
  if (BOOKS[id]) return BOOKS[id];
  const saved = props().getProperty('DB_' + id);
  if (saved) return BOOKS[id] = SpreadsheetApp.openById(saved);
  const book = SpreadsheetApp.create(DBS[key][1].replace('{y}', year));
  DriveApp.getFileById(book.getId()).moveTo(folder(DBS[key][0]));
  props().setProperty('DB_' + id, book.getId());
  return BOOKS[id] = book;
}
// 'Staff@2027|January' means the Staff Attendance 2027 file, tab January. A plain name is a tab in this System sheet.
function locate(name) {
  if (!name.includes('|')) return [ss(), name, false];
  const [db, tab] = name.split('|'), [key, year] = db.split('@');
  return [openDb(key, year), tab, !!year];
}
const monthTab = (kind, d) => kind + '@' + fmt('yyyy', d) + '|' + fmt('MMMM', d);
function tidy(book, tab, yearly) {
  const blank = book.getSheetByName('Sheet1');
  if (blank && book.getSheets().length > 1) book.deleteSheet(blank);
  if (!yearly) return;
  const index = book.getSheetByName('Index') || book.insertSheet('Index');
  if (!index.getLastRow()) { index.appendRow(['Tab', 'Created']); index.getRange(1, 1, 1, 2).setFontWeight('bold'); }
  index.appendRow([tab, fmt('dd-MM-yyyy')]);
}
function sheet(name, head) {
  const [book, tab, yearly] = locate(name);
  let s = book.getSheetByName(tab);
  if (!s) {
    s = book.insertSheet(tab);
    s.getRange(1, 1, s.getMaxRows(), head.length).setNumberFormat('@');
    s.appendRow(head);
    s.getRange(1, 1, 1, head.length).setFontWeight('bold');
    s.setFrozenRows(1);
    if (name.includes('|')) tidy(book, tab, yearly);
  }
  return s;
}
function appendRows(name, head, matrix) {
  if (!matrix.length) return;
  if(requestRows){requestRows.delete(name);requestRows.delete(USERS);}
  const s = sheet(name, head), start = s.getLastRow() + 1, end = start + matrix.length - 1;
  if (end > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), end - s.getMaxRows() + 100);
  s.getRange(start, 1, matrix.length, head.length).setNumberFormat('@').setValues(matrix.map(r => r.map(safe)));
}
let requestRows = null;
function rows(name, head) {
  if(requestRows && requestRows.has(name)) return requestRows.get(name).map(r=>({...r}));
  if (name === USERS) {
    const cred = Object.fromEntries(rows('Credentials|Credentials', CRED).map(c => [c.UserID, c]));
    return rows('Directory|Users', DIR).map(d => { const c = cred[d.UserID] || {}; return Object.assign({}, c, d, { _crow: c._row }); });
  }
  const v = sheet(name, head || HEAD[name]).getDataRange().getDisplayValues();
  const h = v.shift();
  const result=v.map((r, i) => Object.assign({ _row: i + 2 }, ...h.map((k, j) => ({ [k]: r[j] }))));
  if(requestRows) requestRows.set(name,result); return result.map(r=>({...r}));
}
function save(name, head, obj) {
  if(requestRows){requestRows.delete(name);requestRows.delete(USERS);}
  if (name === USERS) {
    save('Directory|Users', DIR, obj);
    const c = Object.assign({}, obj, { _row: obj._crow });
    if(obj.Role!=='STUDENT'||obj._crow) { if(obj.Role==='STUDENT'){c.PasswordHash='';c.DeviceID='';c.Permissions_JSON='{}';} save('Credentials|Credentials', CRED, c); }
    obj._crow = c._row;
    return;
  }
  const s = sheet(name, head), line = [head.map(k => k === "Permissions_JSON" ? String(obj[k] || "{}") : safe(obj[k]))];
  const row = obj._row || s.getLastRow() + 1;
  if (row > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 500);
  s.getRange(row, 1, 1, head.length).setNumberFormat('@').setValues(line);
  obj._row = row;
}
const config = () => Object.fromEntries(rows('Config').map(r => [r.Key, r.Value]));
const users = () => rows('Users_&_Roles');
const audit = (u, action, d) => sheet('Audit_Log', HEAD.Audit_Log).appendRow([new Date(), u.UserID, u.Role, action, safe(d)]);

const hex = b => b.map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('');
const hmac = m => hex(Utilities.computeHmacSha256Signature(m, props().getProperty('TOKEN_SECRET')));
function hash(pass, salt) {
  salt = salt || Utilities.getUuid().slice(0, 8);
  let h = pass;
  for (let i = 0; i < 200; i++) h = hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + h));
  return salt + ':' + h;
}

function initialSetup() {
  Object.keys(HEAD).filter(n => n !== USERS).forEach(n => sheet(n, HEAD[n]));
  setupFolders();
  if (!props().getProperty('TOKEN_SECRET')) props().setProperty('TOKEN_SECRET', Utilities.getUuid() + Utilities.getUuid());
  if (!rows('Config').length) Object.entries({
    ORG_TITLE: 'ORGANIZATION / SCHOOL ATTENDANCE SHEET', BRANCH_NAME: 'MAIN CAMPUS',
    TARGET_LAT: '21.8260367', TARGET_LNG: '80.2019227', RADIUS_METERS: '10',
    SHIFT_START: '10:00', SHIFT_END: '18:30', GRACE_MINS: '15'
  }).forEach(([Key, Value]) => save('Config', HEAD.Config, { Key, Value }));
  if (!users().length) {
    const pass = Utilities.getUuid().slice(0, 12);
    save('Users_&_Roles', HEAD['Users_&_Roles'], { UserID: 'ADMIN', FullName: 'Administrator', Role: 'ADMIN', PasswordHash: hash(pass), Permissions_JSON: '{}', Active: 'TRUE' });
    Logger.log('Admin password (shown once): ' + pass);
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    requestRows = new Map();
    const q = JSON.parse(e.postData.contents);
    return json({ ok: true, data: route(q) });
  } catch (err) {
    return json({ ok: false, error: err.message });
  } finally { requestRows=null; lock.releaseLock(); }
}
const json = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

function route(q) {
  if (q.action === 'login') return login(q);
  const [exp, id, sig] = String(q.token || '').split('.');
  const u = users().find(x => encodeURIComponent(x.UserID).replace(/\./g, '%2E') === id && x.Active === 'TRUE');
  if (!u || u.Role === 'STUDENT' || !u.PasswordHash || !Number.isFinite(Number(exp)) || Number(exp) < Date.now() || sig !== sign(exp + '.' + id, u)) throw Error('Session expired. Log in again.');
  const admin = () => { if (u.Role !== 'ADMIN') throw Error('Admin only'); };
  enforceAction(u,q);
  switch (q.action) {
    case 'adminMarksOverview': admin(); return adminMarksOverview(q);
    case 'marksAssignments': initializeExaminations(); return xcontexts(u);
    case 'resultClasses': return xresultClasses(u);
    case 'resultStudents': return xresultStudents(u,q);
    case 'resultClassPreview': return xclassPreview(u,q);
    case 'resultClassSave': return xdetailsSave(u,xresultArgs(u,q));
    case 'resultClassWorkflow': return xworkflow(u,xresultArgs(u,q));
    case 'resultClassPrint': return xprint(u,xresultArgs(u,q));
    case 'marksList': return xlist(u,q);
    case 'marksSave': return xsave(u,q);
    case 'resultPreview': return xpreview(u,q);
    case 'resultWorkflow': return xworkflow(u,q);
    case 'resultPrint': return xprint(u,q);
    case 'resultDetailsSave': return xdetailsSave(u,q);
    case 'import': admin(); return importUsers(u, q);
    case 'people': return people(u);
    case 'classSubjects': requireGrant(u,'can_manage_class_subjects'); initializeExaminations(); return classSubjects(q.cls);
    case 'subjectManage': requireGrant(u,'can_manage_class_subjects'); initializeExaminations(); return manageSubject(u,q);
    case 'classManage': admin(); return manageClass(u,q);
    case 'allot': requireGrant(u,'can_manage_teachers'); initializeExaminations(); return allot(u, q);
    case 'removeAllot': requireGrant(u,'can_manage_teachers'); return removeAllot(u, q);
    case 'teacherManagement': return teacherManagement(u);
    case 'temporaryAssign': return temporaryAssign(u,q);
    case 'temporaryRevoke': return temporaryRevoke(u,q);
    case 'allotments': return allotments(u);
    case 'assignWork': admin(); return assignWork(u, q);
    case 'works': return works(u);
    case 'finishWork': return finishWork(u, q);
    case 'syncLeaves': admin(); return syncLeaves();
    case 'sessionSwitch': admin(); setConfig(u, { ACADEMIC_SESSION: q.session }); return 'Academic session is now ' + q.session;
    case 'backupNow': admin(); return backup(q.kind === 'Weekly' ? 'Weekly' : 'Manual', u.UserID);
    case 'health': admin(); return health();
    case 'sent': return sent(u);
    case 'emailUser': admin(); return emailUser(u, q);
    case 'override': admin(); return override(u, q);
    case 'roster': return roster(u, q);
    case 'mark': return mark(u, q);
    case 'promote': admin(); return promote(u, q);
    case 'session': return session(u);
    case 'status': return today(u).row;
    case 'checkin': return checkin(u, q);
    case 'checkout': return checkout(u);
    case 'leave': return leave(u, q);
    case 'report': return q.type === 'yearly' ? yearlyReport(u,q) : report(u, q);
    case 'admissionGet': return admissionGet(u,q);
    case 'admissionClasses': requireAdmission(u); return activeClasses();
    case 'admitStudent': requireAdmission(u); return admitStudent(u,q);
    case 'saveUser': admin(); return saveUser(u, q);
    case 'perms': admin(); return permissions(u, q);
    case 'send': return send(u, q);
    case 'news': return news(u);
    case 'resetDevice': admin(); return resetDevice(u, q);
    case 'holiday': admin(); save('Holidays', HEAD.Holidays, { Date: q.date, Type: q.type, Note: q.note }); audit(u, 'HOLIDAY', q.date); return 'Holiday saved';
    case 'config': admin(); return setConfig(u, q);
  }
  throw Error('Unknown action');
}

function login(q) {
  const key = 'fail_' + q.userId, cache = CacheService.getScriptCache(), fails = Number(cache.get(key) || 0);
  if (fails >= 5) throw Error('Too many attempts. Wait 15 minutes.');
  const u = users().find(x => x.UserID === q.userId && x.Active === 'TRUE');
  if (!u || u.Role === 'STUDENT' || !u.PasswordHash || hash(String(q.password), u.PasswordHash.split(':')[0]) !== u.PasswordHash) {
    cache.put(key, String(fails + 1), 900);
    logLogin(q.userId, 'FAIL', 'wrong id or password');
    throw Error('Wrong ID or password');
  }
  if (u.Role === 'EMPLOYEE' || u.Role === 'TEACHER') {
    if (!q.deviceId) throw Error('Device ID missing');
    if (!u.DeviceID) { u.DeviceID = q.deviceId; save('Users_&_Roles', HEAD['Users_&_Roles'], u); }
    else if (u.DeviceID !== q.deviceId) throw Error('This account is locked to another device. Ask Admin to reset it.');
  }
  cache.remove(key);
  logLogin(q.userId, 'OK', '');
  return session(u);
}
const sign = (body, u) => hmac([body, u.PasswordHash, u.DeviceID].join('|'));
function session(u) {
  const body = (Date.now() + 30 * 86400000) + '.' + encodeURIComponent(u.UserID).replace(/\./g, '%2E');
  const c = config();
  return { token: body + '.' + sign(body, u), userId: u.UserID, name: u.FullName, role: u.Role, org: c.ORG_TITLE, branch: c.BRANCH_NAME, config: c, perms: perms(u), photo: u.PhotoUrl, academicSession: currentSession() };
}

function today(u) {
  const date = fmt('yyyy-MM-dd'), tab = monthTab('Staff', new Date());
  const row = rows(tab, STAFF).find(r => r.Date === date && r.UserID === u.UserID);
  return { tab, row: row || { Date: date, Day: fmt('EEEE'), UserID: u.UserID, Name: u.FullName, Role: u.Role } };
}
function distance(a, b, c, d) {
  const r = x => x * Math.PI / 180;
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}
function checkin(u, q) {
  if (['STUDENT', 'PARENT'].includes(u.Role)) throw Error('Students and parents do not check in');
  const c = config(), t = today(u), admin = u.Role === 'ADMIN', remote = admin || perms(u).MANUAL_REMOTE === true;
  if (t.row['In Time']) throw Error('Already checked in today');
  const located = [q.lat, q.lng, q.accuracy].every(Number.isFinite);
  if (!admin && !located) throw Error('Location missing');
  const d = located ? distance(q.lat, q.lng, Number(c.TARGET_LAT), Number(c.TARGET_LNG)) : NaN;
  if (!remote && (q.accuracy > 150 || d > Number(c.RADIUS_METERS)))
    throw Error('Outside geofence: ' + Math.round(d) + ' m away, GPS accuracy ' + Math.round(q.accuracy) + ' m');
  const [h, m] = c.SHIFT_START.split(':').map(Number);
  const late = Number(fmt('H')) * 60 + Number(fmt('m')) > h * 60 + m + Number(c.GRACE_MINS);
  Object.assign(t.row, { 'In Time': fmt('hh:mm a'), Mode: remote ? 'Remote' : 'Geofence', Remarks: late ? 'Present (Late)' : 'Present', 'Verified Distance (m)': located ? Math.round(d) : '' });
  save(t.tab, STAFF, t.row);
  return 'Checked in at ' + t.row['In Time'];
}
const mins = s => { const [, h, m, p] = s.match(/(\d+):(\d+) (\w+)/); return (h % 12 + (p === 'PM' ? 12 : 0)) * 60 + Number(m); };
function checkout(u) {
  const t = today(u), r = t.row;
  if (!r['In Time'] || r['Out Time']) throw Error('No open check-in today');
  r['Out Time'] = fmt('hh:mm a');
  r['Total Hours'] = ((mins(r['Out Time']) - mins(r['In Time'])) / 60).toFixed(2);
  save(t.tab, STAFF, r);
  return 'Checked out at ' + r['Out Time'];
}
function leave(u, q) {
  if (u.Role === 'STUDENT') throw Error('Not available for students');
  if (!['Absent','Comp-off','Half-Day'].includes(q.type) || !String(q.reason || '').trim()) throw Error('Choose a type and give a reason');
  const t = today(u);
  Object.assign(t.row, { Mode: q.type, Remarks: q.type + ': ' + q.reason });
  save(t.tab, STAFF, t.row);
  users().filter(x => x.Role === 'ADMIN' && x.Email).forEach(a => MailApp.sendEmail(a.Email, 'Leave: ' + u.FullName, q.type + ' - ' + q.reason));
  return 'Leave recorded';
}
function report(u, q) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(q.month)) throw Error('Choose a month');
  const id = q.userId || u.UserID;
  const who = users().find(x => x.UserID === id);
  if (!who) throw Error('User not found');
  const student = who.Role === 'STUDENT';
  if (id !== u.UserID && u.Role !== 'ADMIN' && !perms(u).can_print_all_reports && !(student && u.Role === 'TEACHER' && classes(u).includes(who.Class_Or_Dept))) throw Error('Not allowed');
  const [y, m] = q.month.split('-').map(Number), c = config(), hol = rows('Holidays');
  if (y < 2020 || y > Number(fmt('yyyy')) + 1) throw Error('Choose a valid year');
  const first = new Date(y, m - 1, 1, 12);
  const recs = student ? rows(monthTab('Students', first), STUDENT).filter(r => r.StudentID === id) : rows(monthTab('Staff', first), STAFF).filter(r => r.UserID === id);
  const sum = { total: new Date(y, m, 0).getDate(), Present: 0, Absent: 0, Holiday: 0, 'Week Off': 0, 'Comp-off': 0, Leave: 0 };
  const days = [];
  for (let n = 1; n <= sum.total; n++) {
    const d = new Date(y, m - 1, n, 12), iso = fmt('yyyy-MM-dd', d);
    if (iso > fmt('yyyy-MM-dd')) break;
    const r = recs.find(x => x.Date === iso) || {}, h = hol.filter(x => x.Date === iso).pop();
    const off = h ? h.Type : d.getDay() === 0 ? 'Week Off' : '';
    let status = '';
    if (r.Status) status = r.Status;
    else if (r.Mode === 'Comp-off' || r.Mode === 'Absent') status = r.Mode;
    else if (r['In Time']) status = 'Present';
    else if (off) status = off;
    else if (!student && iso < fmt('yyyy-MM-dd')) status = 'Absent';
    if (status in sum) sum[status]++;
    days.push({ date: fmt('dd-MM-yyyy', d), day: fmt('EEEE', d), status, in: r['In Time'] || '', out: r['Out Time'] || '', remarks: student ? [status, r.Remarks].filter(Boolean).join(': ') : r.Remarks || status });
  }
  sum.total=days.length;
  const marked = sum.Present + sum.Absent + sum.Leave;
  return { student, percent: marked ? Math.round(100 * sum.Present / marked) : null, org: c.ORG_TITLE, branch: c.BRANCH_NAME, name: who.FullName, profile:{email:who.Email,phone:who.Phone,photo:who.PhotoUrl,role:who.Role}, days, sum };
}
function requireAdmission(u) {
  if (u.Role !== 'ADMIN' && (perms(u).can_admit_students !== true || perms(u).deny_admitStudent === true)) throw Error('Admission permission required');
}
const ADMISSION_FIELDS = ['ID','AcademicSession','SchoolName','DISE','Class','StudentName','Father','Mother','Phone','DOB','Samagra','IFSC','BankAccount','Enrollment','EnrollmentDate','Roll','PEN','APAAR','Address','Caste','UpdatedBy','UpdatedAt'];
function studentAdmission(id,session){const list=rows('Directory|Student_Admission',ADMISSION_FIELDS);return list.find(r=>r.ID===JSON.stringify([session,id]))||list.filter(r=>{try{return JSON.parse(r.ID)[1]===id;}catch(e){return false;}}).sort((a,b)=>String(b.AcademicSession).localeCompare(String(a.AcademicSession)))[0]||{};}
function admissionGet(u,q){requireAdmission(u);if(u.Role!=='ADMIN'&&perms(u).can_edit_student_profiles!==true)throw Error('Student edit permission required');const s=users().find(r=>r.UserID===q.userId&&r.Role==='STUDENT');if(!s)throw Error('Student not found');return {profile:studentAdmission(s.UserID,currentSession()),id:s.UserID,name:s.FullName,classes:s.Class_Or_Dept,email:s.Email,phone:s.Phone};}
function admissionProfile(a,q,id,cl,name,old) {
  const session=currentSession(), key=JSON.stringify([session,id]);
  const prior=studentAdmission(id,session); const same=prior.ID===key; if(!same) delete prior._row;
  const r=Object.assign({},prior,{ID:key,AcademicSession:session,SchoolName:'GURUKUL PRIMARY SCHOOL DEVTOLA',DISE:'23450120615',Class:cl,StudentName:name,UpdatedBy:a.UserID,UpdatedAt:fmt('yyyy-MM-dd HH:mm:ss')});
  const map={Father:'father',Mother:'mother',Phone:'phone',DOB:'dob',Samagra:'sssm',IFSC:'ifsc',BankAccount:'bank',Enrollment:'enrollment',EnrollmentDate:'enrollmentDate',Roll:'roll',PEN:'pen',APAAR:'apaar',Address:'address',Caste:'caste'};
  for(const [k,v] of Object.entries(map)) if(q[v]!==undefined) r[k]=String(q[v]).trim();
  for(const k of ['Father','Mother','Phone','DOB']) if(!r[k]) throw Error(k+' required');
  if(!/^\d{10}$/.test(r.Phone)) throw Error('Enter 10 digit mobile number');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(r.DOB)||!Number.isFinite(Date.parse(r.DOB))||r.DOB>fmt('yyyy-MM-dd')) throw Error('Invalid date of birth');
  if(r.Samagra&&!/^\d{9}$/.test(r.Samagra)) throw Error('Invalid Samagra ID');
  if(r.IFSC&&!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(r.IFSC.toUpperCase())) throw Error('Invalid IFSC');
  if(r.BankAccount&&!/^\d{6,20}$/.test(r.BankAccount)) throw Error('Invalid bank account');
  if(r.PEN&&!/^\d+$/.test(r.PEN)) throw Error('Invalid PEN');
  if(r.APAAR&&!/^\d{12}$/.test(r.APAAR)) throw Error('Invalid APAAR');
  r.IFSC=(r.IFSC||'').toUpperCase();
  return r;
}
function admitStudent(a,q) {
  requireAdmission(a);
  const id=String(q.userId||'').trim(), name=String(q.name||'').trim(), cl=String(q.classes||'').trim();
  if(!id || safe(id)!==id || !name || !activeClasses().includes(cl)) throw Error('Valid student ID, name and class required');
  const old=users().find(x=>x.UserID===id);
  if(old && old.Role!=='STUDENT') throw Error('ID belongs to a staff account');
  if(old && a.Role!=='ADMIN' && perms(a).can_edit_student_profiles!==true) throw Error('Student edit permission required');
  const profile=admissionProfile(a,q,id,cl,name,old);
  const u=old||{UserID:id};
  Object.assign(u,{FullName:name,Role:'STUDENT',Class_Or_Dept:cl,Email:q.email===undefined?u.Email:q.email,Phone:q.phone===undefined?u.Phone:q.phone,Active:u.Active||'TRUE',PasswordHash:'',DeviceID:'',Permissions_JSON:'{}'});
  if(q.photoData) u.PhotoUrl=savePhoto(id,q.photoData);
  save(USERS,HEAD[USERS],u); save('Directory|Student_Admission',ADMISSION_FIELDS,profile); audit(a,old?'STUDENT_UPDATE':'STUDENT_ADMISSION',id); return old?'Student updated':'Student admitted';
}
function saveUser(a, q) {
  if(q.role==='STUDENT'||users().some(x=>x.UserID===q.userId&&x.Role==='STUDENT')) throw Error('Use Student Admission');
  if (!q.userId || !q.name || !ROLES.includes(q.role)) throw Error('ID, name and role are required');
  if (safe(q.userId) !== q.userId) throw Error('Invalid ID');
  const cl = String(q.classes || '').split(',').map(x => x.trim()).filter(Boolean), exists = users().find(x => x.UserID === q.userId);
  if (['STUDENT','TEACHER'].includes(q.role) && cl.some(c => !activeClasses().includes(c))) throw Error('Choose a configured class');
  if (q.role === 'STUDENT' && (cl.length > 1 || (!cl.length && !exists))) throw Error('Choose one class for a student');
  const u = exists || { UserID: q.userId, Permissions_JSON: '{}' };
  if (!u._row && String(q.password || '').length < 8) throw Error('Password needs 8+ characters');
  Object.assign(u, { FullName: q.name, Role: q.role, Email: q.email === undefined ? u.Email : q.email, Phone: q.phone === undefined ? u.Phone : q.phone, Class_Or_Dept: String(q.classes || '').trim() || u.Class_Or_Dept, PhotoUrl: q.photo || u.PhotoUrl, Active: q.userId === a.UserID ? 'TRUE' : q.active || u.Active || 'TRUE' });
  if (q.password) { if(String(q.password).length<8)throw Error('Password needs 8+ characters'); u.PasswordHash = hash(q.password); }
  if (q.photoData) u.PhotoUrl = savePhoto(q.userId, q.photoData);
  save('Users_&_Roles', HEAD['Users_&_Roles'], u);
  audit(a, 'SAVE_USER', q.userId);
  return 'User saved';
}
function resetDevice(a, q) {
  const u = users().find(x => x.UserID === q.userId);
  if (!u) throw Error('User not found');
  u.DeviceID = '';
  save('Users_&_Roles', HEAD['Users_&_Roles'], u);
  audit(a, 'RESET_DEVICE', q.userId);
  return 'Device reset';
}
function setConfig(a, q) {
  const time = /^([01]\d|2[0-3]):[0-5]\d$/, within = (v, lo, hi) => v.trim() !== '' && Number(v) >= lo && Number(v) <= hi;
  const rules = { ORG_TITLE: v => v.trim(), BRANCH_NAME: v => v.trim(), TARGET_LAT: v => within(v, -90, 90), TARGET_LNG: v => within(v, -180, 180),
    RADIUS_METERS: v => within(v, 1, 100000), SHIFT_START: v => time.test(v), SHIFT_END: v => time.test(v), GRACE_MINS: v => within(v, 0, 600), LEAVE_CALENDAR_ID: v => v.length < 200, ACADEMIC_SESSION: v => /^\d{4}-\d{2}$/.test(v) };
  const keys = Object.keys(rules).filter(k => q[k] !== undefined);
  keys.forEach(k => { if (!rules[k](String(q[k]))) throw Error('Check the value of ' + k); });
  const all = rows('Config');
  keys.forEach(Key => save('Config', HEAD.Config, { _row: (all.find(r => r.Key === Key) || {})._row, Key, Value: q[Key] }));
  audit(a, 'CONFIG', keys.map(k => k + '=' + q[k]).join(', '));
  return 'Settings saved';
}

const STUDENT = ['Date','Day','Class','StudentID','StudentName','Status','MarkedBy_Teacher','Remarks'];
const classes = u => [...new Set(String(u.Class_Or_Dept || '').split(',').map(x => x.trim()).filter(Boolean).concat(u.Role==='TEACHER'?activeTemporary().filter(r=>r.TeacherID===u.UserID).map(r=>r.Class):[]))];
function classList(u, cls) {
  const allowed = u.Role === 'ADMIN' || (u.Role === 'TEACHER' && classes(u).includes(cls) && JSON.parse(u.Permissions_JSON || '{}').can_mark_student_attendance !== false);
  if (!allowed) throw Error('You are not assigned to this class');
  return users().filter(x => x.Role === 'STUDENT' && x.Active === 'TRUE' && x.Class_Or_Dept === cls);
}
function roster(u, q) {
  const list = classList(u, q.cls), date = fmt('yyyy-MM-dd');
  const done = rows(monthTab('Students', new Date()), STUDENT).filter(r => r.Date === date);
  return list.map(s => {
    const r = done.find(x => x.StudentID === s.UserID) || {};
    return { id: s.UserID, name: s.FullName, photo: s.PhotoUrl, status: r.Status || '', remarks: r.Remarks || '' };
  });
}
function mark(u, q) {
  const list = classList(u, q.cls), date = fmt('yyyy-MM-dd'), tab = monthTab('Students', new Date());
  const done = rows(tab, STUDENT).filter(r => r.Date === date);
  let saved = 0, failed = 0;
  (q.marks || []).forEach(m => {
    const s = list.find(x => x.UserID === m.id);
    if (!s || !['Present','Absent','Leave'].includes(m.status)) return;
    const old = done.find(x => x.StudentID === m.id) || {};
    const alert = m.status === 'Absent' && old.Status !== 'Absent' && s.Email;
    save(tab, STUDENT, { _row: old._row, Date: date, Day: fmt('EEEE'), Class: q.cls, StudentID: m.id, StudentName: '', Status: m.status, MarkedBy_Teacher: u.UserID, Remarks: m.remarks });
    saved++;
    if (alert) try { MailApp.sendEmail(s.Email, 'Absence: ' + s.FullName, s.FullName + ' was marked absent on ' + fmt('dd-MM-yyyy') + '.'); } catch (e) { failed++; }
  });
  audit(u, 'ROLL_CALL', q.cls + ' ' + saved);
  return saved + ' students saved' + (failed ? ', ' + failed + ' parent emails failed' : '');
}
function promote(a, q) {
  const from = String(q.from || '').trim(), to = String(q.to || '').trim();
  const all = users().filter(x => x.Role === 'STUDENT' && x.Active === 'TRUE');
  if (!from || !to || from === to) throw Error('Enter two different classes');
  if (all.some(x => x.Class_Or_Dept === to)) throw Error(to + ' still has students. Promote that class first.');
  const move = all.filter(x => x.Class_Or_Dept === from);
  move.forEach(s => { s.Class_Or_Dept = to; save('Users_&_Roles', HEAD['Users_&_Roles'], s); });
  audit(a, 'PROMOTE', from + ' > ' + to);
  return move.length + ' students moved to ' + to;
}

const CLASS_HEAD=['ClassID','Name','Active'];
function classRecords(){const key='Classes|Class_Master';let list=rows(key,CLASS_HEAD);if(!list.length){[1,2,3,4,5,6,7,8].forEach(n=>save(key,CLASS_HEAD,{ClassID:Utilities.getUuid(),Name:'Class '+n,Active:'TRUE'}));list=rows(key,CLASS_HEAD);}return list;}
function activeClasses(){return classRecords().filter(r=>r.Active==='TRUE').map(r=>r.Name);}
function manageClass(u,q){const list=classRecords(),name=String(q.name||'').trim(),old=list.find(r=>r.Name===q.oldName&&r.Active==='TRUE');if(!['add','update','delete'].includes(q.operation))throw Error('Invalid operation');if(q.operation!=='delete'&&(!name||name.length>80||name.includes(',')||safe(name)!==name))throw Error('Invalid class name');if(q.operation!=='delete'&&list.some(r=>r!==old&&r.Name.toLowerCase()===name.toLowerCase()))throw Error('Class name already exists');if(q.operation==='add'){save('Classes|Class_Master',CLASS_HEAD,{ClassID:Utilities.getUuid(),Name:name,Active:'TRUE'});}else{if(!old)throw Error('Class not found');if(q.operation==='update'&&name!==old.Name){if(classLinked(old.Name))throw Error('Linked class rename requires historical migration');old.Name=name;save('Classes|Class_Master',CLASS_HEAD,old);}if(q.operation==='delete'){if(classLinked(old.Name))throw Error('Class has linked records');old.Active='FALSE';save('Classes|Class_Master',CLASS_HEAD,old);}}audit(u,'CLASS_'+q.operation.toUpperCase(),name||q.oldName);return activeClasses();}

const cls = v => /^\d$/.test(String(v).trim()) ? 'Class ' + String(v).trim() : String(v).trim();
function people(u) {
  const admin = u.Role === 'ADMIN', own = classes(u), everyone = admin || perms(u).can_print_all_reports;
  const list = users().filter(x => admin || (x.Active === 'TRUE' && (everyone || (x.Role === 'STUDENT' && own.includes(x.Class_Or_Dept)))));
  return { users: list.map(x => ({ id: x.UserID, name: x.FullName, role: x.Role, classes: x.Class_Or_Dept, ...(admin ? {email:x.Email,phone:x.Phone,photo:x.PhotoUrl}:{}), on: x.Active === 'TRUE' })), classes: admin ? activeClasses() : own };
}
function importUsers(a, q) {
  const all = users(), skipped = [], created = [];
  let saved = 0;
  (q.rows || []).slice(0, 25).forEach(s => {
    const id = String(s.userid || s.studentid || s.id || '').trim(), role = String(s.role || 'EMPLOYEE').trim().toUpperCase();
    const staffDept = !['STUDENT', 'TEACHER'].includes(role), cl = String(s.classes || s.class || '').split(',').map(x => staffDept ? x.trim() : cls(x)).filter(Boolean);
    const old = all.find(x => x.UserID === id), pass = String(s.password || '');
    if (!id || safe(id) !== id || !s.fullname || !ROLES.includes(role) || ['ADMIN','STUDENT'].includes(role) || (old && old.Role !== role) ||
        (!staffDept && cl.some(c => !activeClasses().includes(c))) || (role === 'STUDENT' && cl.length !== 1) || (pass && pass.length < 8)) return skipped.push(id || '(no ID)');
    const u = old || { UserID: id, Role: role, Permissions_JSON: '{}' };
    Object.assign(u, { FullName: s.fullname, Class_Or_Dept: cl.join(',') || u.Class_Or_Dept, Email: s.email || s.parentemail || u.Email, Phone: s.phone || s.parentphone || u.Phone, PhotoUrl: s.photourl || u.PhotoUrl, Active: 'TRUE' });
    let secret = pass;
    if (!old && !secret) { secret = Utilities.getUuid().slice(0, 8); created.push({ id, name: s.fullname, password: secret }); }
    if (secret) u.PasswordHash = hash(secret);
    save('Users_&_Roles', HEAD['Users_&_Roles'], u);
    if (!old) all.push(u);
    saved++;
  });
  audit(a, 'IMPORT', saved + ' users');
  return { saved, skipped, created };
}
function override(a, q) {
  const who = users().find(x => x.UserID === q.userId);
  if (!who) throw Error('User not found');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(q.date)) throw Error('Choose a date');
  if (q.date > fmt('yyyy-MM-dd') && (q.in || q.out || q.status === 'Present')) throw Error('Cannot mark attendance in the future');
  const [y, m, n] = q.date.split('-').map(Number), d = new Date(y, m - 1, n, 12);
  const student = who.Role === 'STUDENT', head = student ? STUDENT : STAFF;
  const tab = monthTab(student ? 'Students' : 'Staff', d);
  const r = rows(tab, head).find(x => x.Date === q.date && x[student ? 'StudentID' : 'UserID'] === who.UserID) || { Date: q.date, Day: fmt('EEEE', d) };
  const before = JSON.stringify(r);
  if (student) {
    if (!['Present','Absent','Leave'].includes(q.status)) throw Error('For students choose Present, Absent or Leave');
    Object.assign(r, { Class: r.Class || who.Class_Or_Dept, StudentID: who.UserID, StudentName: who.FullName, Status: q.status, MarkedBy_Teacher: a.UserID, Remarks: q.remarks || r.Remarks });
  } else {
    const t = v => { if (!v) return ''; const [h, mi] = v.split(':').map(Number); return String(h % 12 || 12).padStart(2, '0') + ':' + String(mi).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
    Object.assign(r, { UserID: who.UserID, Name: who.FullName, Role: who.Role });
    if (q.status === 'Leave') throw Error('For staff use Absent, Comp-off or Half-Day');
    if (q.status === 'Absent' || q.status === 'Comp-off') Object.assign(r, { 'In Time': '', 'Out Time': '', 'Total Hours': '', Mode: q.status, Remarks: q.remarks || q.status });
    else {
      const c = config(), fill = q.status === 'Present' && !r['In Time'] && !q.in;
      r['In Time'] = t(q.in || (fill ? c.SHIFT_START : '')) || r['In Time'] || '';
      r['Out Time'] = t(q.out || (fill && q.date < fmt('yyyy-MM-dd') ? c.SHIFT_END : '')) || r['Out Time'] || '';
      if (!r['In Time']) throw Error('Enter an In Time');
      const hours = r['Out Time'] ? (mins(r['Out Time']) - mins(r['In Time'])) / 60 : null;
      if (hours !== null && hours < 0) throw Error('Out Time is before In Time');
      r['Total Hours'] = hours === null ? '' : hours.toFixed(2);
      r.Mode = q.status === 'Half-Day' ? 'Half-Day' : 'Manual';
      r.Remarks = q.remarks || q.status || 'Present';
    }
  }
  save(tab, head, r);
  audit(a, 'OVERRIDE', who.UserID + ' ' + q.date + ' before: ' + before);
  return 'Attendance updated';
}

const PERMS = ['can_update_student_marks','can_manage_class_subjects','can_manage_teachers','can_admit_students','can_mark_student_attendance','can_edit_student_profiles','can_send_notifications','can_print_all_reports','MANUAL_REMOTE'];
const perms = u => { try { const p = JSON.parse(u.Permissions_JSON || '{}'); if (!p || typeof p !== 'object' || Array.isArray(p)) throw Error(); return p; } catch(e) { throw Error('Invalid permissions. Contact administrator.'); } };
const ACTION_RULES = ["classSubjects","subjectManage","teacherManagement","temporaryAssign","temporaryRevoke","admitStudent","status", "checkin", "checkout", "roster", "mark", "override", "report", "leave", "marksAssignments", "marksList", "marksSave", "resultClasses", "resultStudents", "resultClassPreview", "resultClassSave", "resultClassWorkflow", "resultClassPrint", "people", "saveUser", "import", "classManage", "allot", "removeAllot", "allotments", "promote", "resetDevice", "send", "sent", "news", "emailUser", "assignWork", "works", "finishWork", "holiday", "sessionSwitch", "backupNow", "health", "syncLeaves", "config"];
const ACTION_ALIASES = {"resultPreview": "resultClassPreview", "resultDetailsSave": "resultClassSave", "resultWorkflow": "resultClassWorkflow", "resultPrint": "resultClassPrint"};
function enforceAction(u,q) {
 if(u.Role === 'ADMIN') return;
 const p=perms(u), action=ACTION_ALIASES[q.action] || q.action;
 if(p['deny_'+action] === true) throw Error('Permission denied: '+action);
 if(action==='marksSave' && p.can_update_student_marks!==true) throw Error('Student marks update permission required');
 if(action==='marksSave' && p[q.draft===true?'deny_marksDraft':'deny_marksFinal']===true) throw Error('Marks permission denied');
 if(action==='resultClassWorkflow' && p['deny_result_'+q.step]===true) throw Error('Result permission denied');
}

const NOTES = ['Timestamp','Sender','TargetAudience','Title','Message','Channel','Status'];
function ownStudent(u, q) {
  const old = users().find(x => x.UserID === q.userId);
  if (u.Role !== 'TEACHER' || !perms(u).can_edit_student_profiles || q.role !== 'STUDENT' || !classes(u).includes(String(q.classes || '').trim()) ||
      (old && (old.Role !== 'STUDENT' || !classes(u).includes(old.Class_Or_Dept)))) throw Error('Not allowed');
}
function permissions(a, q) {
  const u = users().find(x => x.UserID === q.userId);
  if (!u) throw Error('User not found');
  if (u.Role === 'STUDENT') throw Error('Students have no login permissions');
  if (q.load) return perms(u);
  if (u.Role === "ADMIN") throw Error("Administrator permissions cannot be restricted here");
  const p = perms(u);
  PERMS.forEach(k => p[k] = q[k] === 'on');
  ACTION_RULES.concat(['marksDraft','marksFinal','result_review','result_approve','result_publish']).forEach(k => { const key='deny_'+k; if(q[key]==='on') p[key]=true; else delete p[key]; });
  u.Permissions_JSON = JSON.stringify(p);
  save('Users_&_Roles', HEAD['Users_&_Roles'], u);
  audit(a, 'PERMISSIONS', q.userId + ' updated');
  Object.keys(p).forEach(k => audit(a,'PERMISSION_RULE',q.userId+' '+k+'='+p[k]));
  return 'Permissions saved';
}
function reaches(target, u) {
  const [kind, value] = [target.split(':')[0], target.slice(target.indexOf(':') + 1)];
  return kind === 'ALL' || kind === u.Role || (kind === 'CLASS' && u.Role === 'STUDENT' && u.Class_Or_Dept === value) || (kind === 'USER' && u.UserID === value);
}
const RECIP = ['Timestamp','Title','UserID','Name','Role','Channels'];
function send(u, q) {
  const value = String(q.value || '').trim(), app = q.app === 'on', mail = q.email === 'on';
  const target = q.audience === 'CLASS' || q.audience === 'USER' ? q.audience + ':' + value : q.audience;
  if (!app && !mail) throw Error('Choose In app, Email or both');
  if (u.Role !== 'ADMIN' && !(perms(u).can_send_notifications && q.audience === 'CLASS' && classes(u).includes(value)))
    throw Error('Not allowed. Staff can send only to their assigned classes.');
  if (!String(q.title || '').trim() || !String(q.message || '').trim()) throw Error('Enter a title and message');
  const to = users().filter(x => x.Active === 'TRUE' && reaches(target, x));
  if (!to.length) throw Error('No users match that audience');
  const withMail = to.filter(x => x.Email), canMail = mail && withMail.length <= MailApp.getRemainingDailyQuota(), done = new Set();
  if (canMail) withMail.forEach(x => { try { MailApp.sendEmail(x.Email, q.title, q.message); done.add(x.UserID); } catch (e) {} });
  const ts = fmt('dd-MM-yyyy HH:mm:ss'), channel = [app && 'App', mail && 'Email'].filter(Boolean).join('+');
  const status = (app ? 'In app. ' : '') + (mail ? (canMail ? 'Emailed ' + done.size + ' of ' + to.length : 'Email skipped (daily limit)') : '');
  save('Notifications_Log', NOTES, { Timestamp: ts, Sender: u.UserID, TargetAudience: target, Title: q.title, Message: q.message, Channel: channel, Status: status });
  appendRows('Announcement_Recipients', RECIP, to.map(x => [ts, q.title, x.UserID, x.FullName, x.Role, [app && 'App', done.has(x.UserID) && 'Email', mail && !done.has(x.UserID) && 'Email not sent'].filter(Boolean).join('+')]));
  return 'Sent to ' + to.length + ' people. ' + status;
}
function sent(u) {
  const mine = rows('Notifications_Log', NOTES).filter(n => u.Role === 'ADMIN' || n.Sender === u.UserID).slice(-15).reverse();
  const rec = rows('Announcement_Recipients', RECIP);
  return mine.map(n => ({ when: n.Timestamp, title: n.Title, audience: n.TargetAudience, channel: n.Channel, status: n.Status,
    to: rec.filter(r => r.Timestamp === n.Timestamp && r.Title === n.Title).map(r => r.Name + ' (' + r.Channels + ')') }));
}
function news(u) {
  return rows('Notifications_Log', NOTES).filter(n => /App/.test(n.Channel) && reaches(n.TargetAudience, u)).slice(-10).reverse()
    .map(n => ({ when: n.Timestamp, title: n.Title, message: n.Message }));
}

function savePhoto(id, dataUrl) {
  const m = String(dataUrl).length < 450000 && /^data:image\/(jpeg|png);base64,([A-Za-z0-9+\/=]+)$/.exec(dataUrl);
  if (!m) throw Error('Photo must be a JPEG or PNG under about 300 KB');
  const dir = folder('Photos');
  const file = dir.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), 'image/' + m[1], id + (m[1] === 'png' ? '.png' : '.jpg')));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w300';
}
function emailUser(a, q) {
  const u = users().find(x => x.UserID === q.userId);
  if (!u) throw Error('User not found');
  if (!u.Email) throw Error('This user has no email address');
  if (q.info !== 'on' && q.attendance !== 'on') throw Error('Choose what to send');
  const c = config(), body = [c.BRANCH_NAME, ''];
  const att = [];
  if (q.attendance === 'on') {
    const r = report(a, { month: q.month, userId: u.UserID });
    att.push('Attendance ' + q.month + ' for ' + r.name);
    r.days.forEach(d => att.push([d.date, d.day, d.in, d.out, d.remarks].filter(Boolean).join('  ')));
    att.push('', Object.entries(r.sum).map(([k, v]) => k + ' = ' + v).join(', '));
  }
  if (q.info === 'on') {
    if(u.Role==='STUDENT') throw Error('Students have no login credentials');
    const pass = Utilities.getUuid().slice(0, 10);
    u.PasswordHash = hash(pass);
    u.DeviceID = '';
    save('Users_&_Roles', HEAD['Users_&_Roles'], u);
    body.push('Login details', 'User ID: ' + u.UserID, 'Name: ' + u.FullName, 'Role: ' + u.Role, 'Class or department: ' + u.Class_Or_Dept, 'New password: ' + pass, 'Please log in and keep this private.', '');
  }
  MailApp.sendEmail(u.Email, c.BRANCH_NAME + ': your details', body.concat(att).join('\n'));
  audit(a, 'EMAIL_USER', u.UserID + ' info=' + (q.info === 'on') + ' attendance=' + (q.attendance === 'on'));
  return 'Email sent to ' + u.Email;
}

function setupFolders() {
  const y = Number(fmt('yyyy'));
  Object.keys(DBS).forEach(k => openDb(k, DBS[k][2] ? y : null));
  [['Directory|Users', DIR], ['Credentials|Credentials', CRED], ['Classes|Allotments', ALLOT], ['Classes|Work', WORK],
   ['Results@' + y + '|Marks', RESULT]].forEach(([n, h]) => sheet(n, h));
  try { DriveApp.getFileById(ss().getId()).moveTo(folder('System')); } catch (e) {}
}
// Run once after deploying this version, before initialSetup(): moves old users and attendance tabs into the new files.
function migrate() {
  const out = [], old = ss().getSheetByName(USERS);
  if (old && !rows('Directory|Users', DIR).length) {
    const v = old.getDataRange().getDisplayValues(), h = v.shift();
    const list = v.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]]))).filter(r => r.UserID);
    appendRows('Directory|Users', DIR, list.map(r => DIR.map(k => r[k])));
    appendRows('Credentials|Credentials', CRED, list.map(r => CRED.map(k => r[k])));
    out.push(list.length + ' users moved. Delete the old Users_&_Roles tab after you check them.');
  }
  Object.keys(props().getProperties()).forEach(k => {
    const m = /^BOOK_(\d{4})$/.exec(k);
    if (!m) return;
    SpreadsheetApp.openById(props().getProperty(k)).getSheets().forEach(sh => {
      const t = /^(Staff|Students)_(\w+)$/.exec(sh.getName());
      if (!t) return;
      const dest = openDb(t[1], m[1]);
      if (dest.getSheetByName(t[2])) return;
      sh.copyTo(dest).setName(t[2]);
      tidy(dest, t[2], true);
      out.push(t[1] + ' ' + t[2] + ' ' + m[1] + ' copied');
    });
  });
  return out.join('\n') || 'Nothing to move';
}
function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('dailyJob').timeBased().everyDays(1).atHour(6).create();
  ScriptApp.newTrigger('prepareYear').timeBased().onMonthDay(25).atHour(2).create();
}
function syncLeavesJob() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { if (config().LEAVE_CALENDAR_ID) syncLeaves(); } finally { lock.releaseLock(); }
}
function prepareYear() {
  if (fmt('M') === '12') ['Staff', 'Students', 'Results'].forEach(k => openDb(k, Number(fmt('yyyy')) + 1));
}
// Calendar events titled "<UserID> Absent|Comp-off|Half-Day|Leave" (all-day or timed) become attendance rows.
function syncLeaves() {
  const id = config().LEAVE_CALENDAR_ID;
  if (!id) throw Error('Set LEAVE_CALENDAR_ID in Settings first');
  const cal = CalendarApp.getCalendarById(id);
  if (!cal) throw Error('Calendar not found. Share it with the account that owns this script.');
  const from = new Date(), to = new Date(), all = users().filter(x => x.Active === 'TRUE');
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
    for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) count += leaveRow(u, d, type, ev.getDescription() || ev.getTitle());
  });
  return count + ' leave days updated from the calendar';
}
function leaveRow(u, d, type, note) {
  if (u.Role === 'ADMIN') return 0;
  d = new Date(d.getTime() + 12 * 3600000);
  const iso = fmt('yyyy-MM-dd', d), student = u.Role === 'STUDENT', head = student ? STUDENT : STAFF, tab = monthTab(student ? 'Students' : 'Staff', d);
  const r = rows(tab, head).find(x => x.Date === iso && x[student ? 'StudentID' : 'UserID'] === u.UserID) || { Date: iso, Day: fmt('EEEE', d) };
  if (student ? r.Status === 'Present' || r.Status === 'Leave' : r['In Time'] || r.Mode === type) return 0;
  if (student) Object.assign(r, { Class: r.Class || u.Class_Or_Dept, StudentID: u.UserID, StudentName: u.FullName, Status: 'Leave', MarkedBy_Teacher: 'CALENDAR', Remarks: note });
  else Object.assign(r, { UserID: u.UserID, Name: u.FullName, Role: u.Role, Mode: type, Remarks: type + ': ' + note });
  save(tab, head, r);
  return 1;
}
function allot(a, q) {
  const t = users().find(x => x.UserID === q.teacherId && x.Role === 'TEACHER' && x.Active==='TRUE');
  if (!t || !activeClasses().includes(q.cls) || !['Class Teacher', 'Subject Teacher'].includes(q.role)) throw Error('Choose a teacher, a configured class and a role');
  const subject = q.role==='Class Teacher'?'':String(q.subject || '').trim(), all = rows('Classes|Allotments', ALLOT);
  if(subject && !classSubjects(q.cls).some(s=>s.Active==='TRUE' && [s.SubjectID,s.SubjectNameHindi,s.SubjectNameEnglish].some(v=>String(v).toLowerCase()===subject.toLowerCase()))) throw Error('Subject not configured for class');
  if(q.role==='Subject Teacher'&&!subject)throw Error('Choose subject');
  const other = q.role === 'Class Teacher' && all.find(r => r.Class === q.cls && r.Role === 'Class Teacher' && r.Active === 'TRUE' && r.TeacherID !== t.UserID);
  if (other) throw Error(q.cls + ' already has a class teacher: ' + other.TeacherName);
  const old = all.find(r => r.Class === q.cls && r.TeacherID === t.UserID && r.Subject === subject);
  save('Classes|Allotments', ALLOT, { _row: old && old._row, Class: q.cls, TeacherID: t.UserID, TeacherName: t.FullName, Role: q.role, Subject: subject, Active: 'TRUE' });
  if (!String(t.Class_Or_Dept||'').split(',').map(x=>x.trim()).includes(q.cls)) { t.Class_Or_Dept = String(t.Class_Or_Dept||'').split(',').map(x=>x.trim()).filter(Boolean).concat(q.cls).join(','); save(USERS, HEAD[USERS], t); }
  audit(a, 'ALLOT', t.UserID + ' ' + q.cls + ' ' + q.role + ' ' + subject);
  return t.FullName + ' is now ' + q.role + ' for ' + q.cls;
}
function removeAllot(a, q) {
  const hit = rows('Classes|Allotments', ALLOT).filter(r => r.Class === q.cls && r.TeacherID === q.teacherId && r.Active === 'TRUE');
  if (!hit.length) throw Error('No active allotment found');
  hit.forEach(r => save('Classes|Allotments', ALLOT, Object.assign(r, { Active: 'FALSE' })));
  const t = users().find(x => x.UserID === q.teacherId);
  if (t) { t.Class_Or_Dept = String(t.Class_Or_Dept||'').split(',').map(x=>x.trim()).filter(c => c && c !== q.cls).join(','); save(USERS, HEAD[USERS], t); }
  audit(a, 'REMOVE_ALLOT', q.teacherId + ' ' + q.cls);
  return 'Allotment removed';
}
function allotments(u) {
  return effectiveAllotments().filter(r => r.Active === 'TRUE' && (u.Role === 'ADMIN' || r.TeacherID === u.UserID))
    .map(r => ({ cls: r.Class, teacherId: r.TeacherID, teacher: r.TeacherName, role: r.Role, subject: r.Subject }));
}
function assignWork(a, q) {
  const u = users().find(x => x.UserID === q.userId && x.Active === 'TRUE');
  if (!u || !String(q.task || '').trim()) throw Error('Choose a person and describe the work');
  if (q.due && !/^\d{4}-\d{2}-\d{2}$/.test(q.due)) throw Error('Check the due date');
  save('Classes|Work', WORK, { WorkID: 'W' + Date.now(), Date: fmt('yyyy-MM-dd'), UserID: u.UserID, Name: u.FullName, Task: q.task, Due: q.due, Status: 'Open', AssignedBy: a.UserID });
  audit(a, 'ASSIGN_WORK', u.UserID + ' ' + q.task);
  return 'Work assigned to ' + u.FullName;
}
function works(u) {
  return rows('Classes|Work', WORK).filter(r => u.Role === 'ADMIN' || r.UserID === u.UserID).slice(-100).reverse()
    .map(r => ({ id: r.WorkID, date: r.Date, name: r.Name, task: r.Task, due: r.Due, status: r.Status }));
}
function finishWork(u, q) {
  const r = rows('Classes|Work', WORK).find(x => x.WorkID === q.id);
  if (!r || (u.Role !== 'ADMIN' && r.UserID !== u.UserID)) throw Error('Work item not found');
  r.Status = 'Done';
  save('Classes|Work', WORK, r);
  return 'Marked done';
}

// Core roles, logging and academic session
const ROLES = ['ADMIN','PRINCIPAL','VICE_PRINCIPAL','HR','ACCOUNTANT','LIBRARIAN','TRANSPORT','SECURITY','RECEPTIONIST','AUDITOR','TEACHER','EMPLOYEE','STUDENT','PARENT'];
const ERRH = ['Timestamp', 'Where', 'Message'], LOGH = ['Timestamp', 'UserID', 'Result', 'Reason'];
const logError = (where, e) => { try { sheet('Error_Log', ERRH).appendRow([new Date(), where, safe(e && e.message || e)]); } catch (x) {} };
const logLogin = (id, result, why) => { try { sheet('Login_Log', LOGH).appendRow([new Date(), safe(id), result, why]); } catch (x) {} };
function currentSession() {
  const y = Number(fmt('yyyy')), start = Number(fmt('M')) >= 4 ? y : y - 1;
  return config().ACADEMIC_SESSION || start + '-' + String(start + 1).slice(2);
}
function backup(kind, by) {
  const dir = folder('Backups').createFolder(kind + ' ' + fmt('yyyy-MM-dd HHmm'));
  const ids = Object.entries(props().getProperties()).filter(([k]) => /^DB_/.test(k)).map(([, v]) => v).concat(ss().getId());
  ids.forEach(id => { const f = DriveApp.getFileById(id); f.makeCopy(f.getName(), dir); });
  props().setProperty('LAST_BACKUP', new Date().toISOString());
  return ids.length + ' files copied to Backups/' + dir.getName();
}
function dailyJob() {
  const lock = LockService.getScriptLock(), log = [], sys = { UserID: 'SYSTEM', Role: 'ADMIN', Permissions_JSON: '{}' };
  lock.waitLock(30000);
  try {
    if (config().LEAVE_CALENDAR_ID) log.push(syncLeaves());
    log.push('daily ' + backup('Daily'));
    if (fmt('u') === '7') log.push('weekly ' + backup('Weekly'));
    if (fmt('d') === '1') log.push('monthly ' + backup('Monthly'));
    audit(sys, 'DAILY_JOB', log.join('; '));
  } catch (e) { logError('dailyJob', e); } finally { lock.releaseLock(); }
}
function health() {
  return { session: currentSession(), databases: Object.keys(props().getProperties()).filter(k => /^DB_/.test(k)).length,
    errors: rows('Error_Log', ERRH).length, failedLogins: rows('Login_Log', LOGH).filter(r => r.Result === 'FAIL').length, lastBackup: props().getProperty('LAST_BACKUP') || 'never' };
}

function yearlyReport(u,q){const y=String(q.month);if(!/^\d{4}$/.test(y)||Number(y)<2020||Number(y)>Number(fmt('yyyy')))throw Error('Choose a valid year');const reports=Array.from({length:12},(_,i)=>y+'-'+String(i+1).padStart(2,'0')).filter(m=>m<=fmt('yyyy-MM')).map(month=>report(u,{...q,month,type:'monthly'}));const out={...reports[0],days:reports.flatMap(r=>r.days),sum:{}};Object.keys(reports[0].sum).forEach(k=>out.sum[k]=reports.reduce((n,r)=>n+r.sum[k],0));const n=out.sum.Present+out.sum.Absent+out.sum.Leave;out.percent=n?Math.round(100*out.sum.Present/n):null;return out;}

function classLinked(name){return temporaryRows().some(r=>r.Class===name)|| xr('Subjects').some(r=>r.ClassID===name)||users().some(s=>classes(s).includes(name))||rows('Classes|Allotments',ALLOT).some(r=>r.Class===name)||xr('Student_Marks').some(r=>r.ClassID===name)||rows('Exams|Result_Workflow',XSTATE).some(r=>r.ClassID===name);}

const TEMP_ALLOT=['AssignmentID','Class','TeacherID','TeacherName','Role','Subject','Active','StartDate','EndDate','Reason','AssignedBy'];
function requireGrant(u,key){if(u.Role!=='ADMIN'&&!perms(u)[key])throw Error('Permission denied: '+key);}
function temporaryRows(){return rows('Classes|Temporary_Allotments',TEMP_ALLOT);}
function activeTemporary(date){date=date||fmt('yyyy-MM-dd');return temporaryRows().filter(r=>r.Active==='TRUE'&&r.StartDate<=date&&date<=r.EndDate);}
function effectiveAllotments(){return rows('Classes|Allotments',ALLOT).filter(r=>r.Active==='TRUE').concat(activeTemporary());}
function validAssignmentDate(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===v;}
function teacherManagement(u){if(u.Role!=='ADMIN'&&!perms(u).can_manage_teachers&&!perms(u).can_manage_class_subjects)throw Error('Permission denied');initializeExaminations();return {classes:activeClasses(),subjects:activeClasses().map(cls=>({cls,subjects:classSubjects(cls)})),teachers:(u.Role==='ADMIN'||perms(u).can_manage_teachers)?users().filter(t=>t.Role==='TEACHER'&&t.Active==='TRUE').map(t=>({id:t.UserID,name:t.FullName})):[],assignments:(u.Role==='ADMIN'||perms(u).can_manage_teachers)?rows('Classes|Allotments',ALLOT).filter(r=>r.Active==='TRUE').concat(temporaryRows()):[]};}
function temporaryAssign(u,q){requireGrant(u,'can_manage_teachers');initializeExaminations();const t=users().find(t=>t.UserID===q.teacherId&&t.Role==='TEACHER'&&t.Active==='TRUE');if(!t||!activeClasses().includes(q.cls)||!['Class Teacher','Subject Teacher'].includes(q.role))throw Error('Invalid teacher, class or role');const start=String(q.start||''),end=String(q.end||''),reason=String(q.reason||'').trim();if(!validAssignmentDate(start)||!validAssignmentDate(end)||start>end||end<fmt('yyyy-MM-dd')||!reason)throw Error('Valid date range and reason required');const subject=q.role==='Class Teacher'?'':String(q.subject||'');if(q.role==='Subject Teacher'&&!classSubjects(q.cls).some(s=>s.SubjectID===subject&&s.Active==='TRUE'))throw Error('Choose configured subject');if(temporaryRows().some(r=>r.Active==='TRUE'&&r.Class===q.cls&&r.Role===q.role&&r.Subject===subject&&r.StartDate<=end&&start<=r.EndDate))throw Error('Overlapping temporary assignment');save('Classes|Temporary_Allotments',TEMP_ALLOT,{AssignmentID:Utilities.getUuid(),Class:q.cls,TeacherID:t.UserID,TeacherName:t.FullName,Role:q.role,Subject:subject,Active:'TRUE',StartDate:start,EndDate:end,Reason:reason,AssignedBy:u.UserID});audit(u,'TEMP_ASSIGN',t.UserID+' '+q.cls+' '+start+' '+end);return 'Temporary assignment saved';}
function temporaryRevoke(u,q){requireGrant(u,'can_manage_teachers');const r=temporaryRows().find(r=>r.AssignmentID===q.id&&r.Active==='TRUE');if(!r)throw Error('Assignment not found');r.Active='FALSE';save('Classes|Temporary_Allotments',TEMP_ALLOT,r);audit(u,'TEMP_REVOKE',q.id);return 'Temporary assignment revoked';}
