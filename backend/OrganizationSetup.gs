/* Editor-only, resumable fresh-organization setup. Not registered as an API action.
 * Never copy another organization's Script Properties, database IDs or credentials. */
function setupSystemBook_(){
 const p=props(),bound=SpreadsheetApp.getActiveSpreadsheet(),specified=p.getProperty('SYSTEM_SPREADSHEET_ID');
 if(!bound&&!specified)throw Error('Set SYSTEM_SPREADSHEET_ID to the NEW blank Google Sheet ID (or use Extensions > Apps Script inside that sheet).');
 if(bound&&specified&&bound.getId()!==specified)throw Error('The configured spreadsheet ID does not match the bound spreadsheet. Stop and check the new organization.');
 const book=bound||SpreadsheetApp.openById(specified);
 if(!specified)p.setProperty('SYSTEM_SPREADSHEET_ID',book.getId());
 systemBook_=book;return book;
}
function setupTransportCheck_(){
 const c=gurukulTransportConfig_();
 if(gurukulBytes_(c.seed,32).length!==32||gurukulBytes_(c.publicKey.n,256).length!==256||c.publicKey.e!=='AQAB')throw Error('Invalid transport configuration. Generate a new school-specific key using create_transport_config.cjs.');
 // Confirm the private key belongs to the public key installed in this project.
 const f=gurukulForge_(),privateKey=f.pki.privateKeyFromPem(c.privatePem),publicHex=gurukulBytes_(c.publicKey.n,256).map(v=>v.toString(16).padStart(2,'0')).join('').replace(/^0+/,'');
 if(privateKey.n.toString(16)!==publicHex||privateKey.e.toString(10)!=='65537')throw Error('Transport key pair does not match. Recreate the new organization configuration.');
 if(props().getProperty('GURUKUL_TRANSPORT_ALLOW_PLAINTEXT')==='true')throw Error('Remove GURUKUL_TRANSPORT_ALLOW_PLAINTEXT before setup.');
}
function setupBaseTriggers_(){
 const exists=new Set(ScriptApp.getProjectTriggers().map(t=>t.getHandlerFunction()));
 if(!exists.has('dailyJob'))ScriptApp.newTrigger('dailyJob').timeBased().everyDays(1).atHour(6).create();
 if(!exists.has('prepareYear'))ScriptApp.newTrigger('prepareYear').timeBased().onMonthDay(25).atHour(2).create();
}
function setupNewOrganization(){
 let stage='database identity';
 try{
  setupSystemBook_();
  stage='encrypted transport';setupTransportCheck_();
  stage='developer credential preflight';
  if(!insDeveloper_()){
   if(!props().getProperty('GURUKUL_DEVELOPER_SETUP_SECRET'))throw Error('Set the temporary GURUKUL_DEVELOPER_SETUP_SECRET Script Property or provision the developer using the offline setup tool first.');
   insDeveloperSetupSecret_(); // validates the existing secret, no dialog or log output
  }
  stage='central database and ADMIN account';
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{initialSetup();if(!users().some(u=>u.Role==='ADMIN'&&u.Active==='TRUE'&&u.PasswordHash))throw Error('No active administrator. Review the existing central user and credential records.');SpreadsheetApp.flush();}finally{lock.releaseLock();}
  stage='academic tables';initializeAcademicExamV3();
  stage='institutional tables';initializeInstitutionalV4();
  stage='developer account';if(!insDeveloper_())provisionGurukulDeveloper();
  else if(props().getProperty('GURUKUL_DEVELOPER_SETUP_SECRET'))props().deleteProperty('GURUKUL_DEVELOPER_SETUP_SECRET');
  stage='automation triggers';setupBaseTriggers_();installAcademicExamAutomation();installInstitutionalAutomation();
  stage='complete';console.log('Organization setup ready. Deploy a new web-app version and use the correct /exec URL. Review school geofence and publish modules before real use.');
  return checkOrganizationSetup();
 }catch(e){const message=String(e?.message||'Setup interrupted');throw Error('Setup stopped at '+stage+': '+message+' Correct this stage and run setupNewOrganization again; existing accounts and records are not reset.');}
}
// Safe editor-only diagnostics. These inspect configuration instead of creating tables.
function checkOrganizationSetup(){
 const p=props(),bound=SpreadsheetApp.getActiveSpreadsheet(),id=p.getProperty('SYSTEM_SPREADSHEET_ID');
 const result={systemSpreadsheetConfigured:!!id,boundSpreadsheetMatches:!bound||!id||bound.getId()===id,transportConfigured:false,tokenSecretConfigured:!!p.getProperty('TOKEN_SECRET'),developerProvisioned:!!insDeveloper_(),databaseReferences:{},institutionalTables:[],academicTables:[],adminPresent:false,triggers:[],issues:[]};
 try{setupTransportCheck_();result.transportConfigured=true;}catch(_){result.issues.push('Transport configuration missing or invalid');}
 if(!id)result.issues.push('Run setupNewOrganization to pin the system spreadsheet.');
 if(!result.boundSpreadsheetMatches)result.issues.push('System spreadsheet does not match the bound spreadsheet.');
 if(id&&result.boundSpreadsheetMatches)try{const book=SpreadsheetApp.openById(id);result.institutionalTables=INS_TABLES.filter(t=>!!book.getSheetByName(t));if(result.institutionalTables.length!==INS_TABLES.length)result.issues.push('Institutional tables are not all initialized');}catch(_){result.issues.push('System spreadsheet cannot be opened');}
 const year=Number(fmt('yyyy'));for(const key of Object.keys(DBS)){const ref=p.getProperty('DB_'+key+(DBS[key][2]?'_'+year:''));result.databaseReferences[key]=false;if(!ref){result.issues.push('Missing database reference: '+key);continue;}
 try{const book=SpreadsheetApp.openById(ref);result.databaseReferences[key]=true;if(key==='Exams'){result.academicTables=EX3_TABLES.filter(t=>!!book.getSheetByName(ex3Tab_(t).split('|')[1]));if(result.academicTables.length!==EX3_TABLES.length)result.issues.push('Academic tables are not all initialized');}
 if(key==='Directory'||key==='Credentials'){const sh=book.getSheetByName(key==='Directory'?'Users':'Credentials');if(!sh)throw Error('Missing master table');}
 }catch(_){result.databaseReferences[key]=false;result.issues.push('Cannot open database or master table: '+key);}}
 if(result.databaseReferences.Directory&&result.databaseReferences.Credentials)try{result.adminPresent=users().some(u=>u.Role==='ADMIN'&&u.Active==='TRUE'&&!!u.PasswordHash);}catch(_){}
 if(!result.adminPresent)result.issues.push('No active administrator credential found');
 if(!result.tokenSecretConfigured)result.issues.push('Initial setup not complete');
 if(!result.developerProvisioned)result.issues.push('Developer account not provisioned');
 try{result.triggers=ScriptApp.getProjectTriggers().map(t=>t.getHandlerFunction());for(const name of ['dailyJob','prepareYear','academicExamAutomationJob','institutionalDailyJob'])if(result.triggers.filter(t=>t===name).length!==1)result.issues.push('Missing or duplicate automation trigger: '+name);}catch(_){result.issues.push('Could not inspect trigger configuration');}
 result.ready=result.issues.length===0;console.log(JSON.stringify(result));return result;
}
