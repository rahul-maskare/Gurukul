/* Editor-only, resumable fresh-organization setup. Not registered as an API action.
 * Never copy another organization's Script Properties, database IDs or credentials. */
function setupSystemBook_(){
 const p=props_(),bound=SpreadsheetApp.getActiveSpreadsheet(),specified=p.getProperty('SYSTEM_SPREADSHEET_ID');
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
 if(props_().getProperty('GURUKUL_TRANSPORT_ALLOW_PLAINTEXT')==='true')throw Error('Remove GURUKUL_TRANSPORT_ALLOW_PLAINTEXT before setup.');
}
function setupBaseTriggers_(){
 const exists=new Set(ScriptApp.getProjectTriggers().map(t=>t.getHandlerFunction()));
 if(!exists.has('dailyJob_'))ScriptApp.newTrigger('dailyJob_').timeBased().everyDays(1).atHour(6).create();
 if(!exists.has('prepareYear_'))ScriptApp.newTrigger('prepareYear_').timeBased().onMonthDay(25).atHour(2).create();
}
function setupNewOrganization_(){
 let stage='database identity';
 try{
  setupSystemBook_();
  stage='encrypted transport';setupTransportCheck_();
  stage='developer credential preflight';
  if(!insDeveloper_()){
   if(!props_().getProperty('GURUKUL_DEVELOPER_SETUP_SECRET'))throw Error('Set the temporary GURUKUL_DEVELOPER_SETUP_SECRET Script Property or provision the developer using the offline setup tool first.');
   insDeveloperSetupSecret_(); // validates the existing secret, no dialog or log output
  }
  stage='central database and ADMIN account';
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{initialSetup_();if(!users_().some(u=>u.Role==='ADMIN'&&u.Active==='TRUE'&&u.PasswordHash))throw Error('No active administrator. Review the existing central user and credential records.');SpreadsheetApp.flush();}finally{lock.releaseLock();}
  stage='academic tables';initializeAcademicExamV3_();
  stage='institutional tables';initializeInstitutionalV4_();
  stage='developer account';if(!insDeveloper_())provisionGurukulDeveloper_();
  else if(props_().getProperty('GURUKUL_DEVELOPER_SETUP_SECRET'))props_().deleteProperty('GURUKUL_DEVELOPER_SETUP_SECRET');
  stage='automation triggers';setupBaseTriggers_();installAcademicExamAutomation_();installInstitutionalAutomation_();
  stage='complete';console.log('Organization setup ready. Deploy a new web-app version and use the correct /exec URL. Review school geofence and publish modules before real use.');
  return checkOrganizationSetup_();
 }catch(e){const message=String(e?.message||'Setup interrupted');throw Error('Setup stopped at '+stage+': '+message+' Correct this stage and run setupNewOrganization_ again; existing accounts and records are not reset.');}
}
// Safe editor-only diagnostics. These inspect configuration instead of creating tables.
function checkOrganizationSetup_(){
 const p=props_(),bound=SpreadsheetApp.getActiveSpreadsheet(),id=p.getProperty('SYSTEM_SPREADSHEET_ID');
 const result={systemSpreadsheetConfigured:!!id,boundSpreadsheetMatches:!bound||!id||bound.getId()===id,transportConfigured:false,tokenSecretConfigured:!!p.getProperty('TOKEN_SECRET'),developerProvisioned:!!insDeveloper_(),databaseReferences:{},institutionalTables:[],academicTables:[],adminPresent:false,triggers:[],issues:[]};
 try{setupTransportCheck_();result.transportConfigured=true;}catch(_){result.issues.push('Transport configuration missing or invalid');}
 if(!id)result.issues.push('Run setupNewOrganization_ to pin the system spreadsheet.');
 if(!result.boundSpreadsheetMatches)result.issues.push('System spreadsheet does not match the bound spreadsheet.');
 if(id&&result.boundSpreadsheetMatches)try{const book=SpreadsheetApp.openById(id);result.institutionalTables=INS_TABLES.filter(t=>!!book.getSheetByName(t));if(result.institutionalTables.length!==INS_TABLES.length)result.issues.push('Institutional tables are not all initialized');}catch(_){result.issues.push('System spreadsheet cannot be opened');}
 const year=Number(fmt_('yyyy'));for(const key of Object.keys(DBS)){const ref=p.getProperty('DB_'+key+(DBS[key][2]?'_'+year:''));result.databaseReferences[key]=false;if(!ref){result.issues.push('Missing database reference: '+key);continue;}
 try{const book=SpreadsheetApp.openById(ref);result.databaseReferences[key]=true;if(key==='Exams'){result.academicTables=EX3_TABLES.filter(t=>!!book.getSheetByName(ex3Tab_(t).split('|')[1]));if(result.academicTables.length!==EX3_TABLES.length)result.issues.push('Academic tables are not all initialized');}
 if(key==='Directory'||key==='Credentials'){const sh=book.getSheetByName(key==='Directory'?'Users':'Credentials');if(!sh)throw Error('Missing master table');}
 }catch(_){result.databaseReferences[key]=false;result.issues.push('Cannot open database or master table: '+key);}}
 if(result.databaseReferences.Directory&&result.databaseReferences.Credentials)try{result.adminPresent=users_().some(u=>u.Role==='ADMIN'&&u.Active==='TRUE'&&!!u.PasswordHash);}catch(_){}
 if(!result.adminPresent)result.issues.push('No active administrator credential found');
 if(!result.tokenSecretConfigured)result.issues.push('Initial setup not complete');
 if(!result.developerProvisioned)result.issues.push('Developer account not provisioned');
 try{result.triggers=ScriptApp.getProjectTriggers().map(t=>t.getHandlerFunction());for(const name of ['dailyJob_','prepareYear_','academicExamAutomationJob_','institutionalDailyJob_'])if(result.triggers.filter(t=>t===name).length!==1)result.issues.push('Missing or duplicate automation trigger: '+name);}catch(_){result.issues.push('Could not inspect trigger configuration');}
 result.ready=result.issues.length===0;console.log(JSON.stringify(result));return result;
}

// Editor-only opt-in migration of existing default timers. Custom schedules
// must be moved manually because Apps Script cannot read back their frequency.
function migrateStandardTimers322_(){
 const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{
  const existing=ScriptApp.getProjectTriggers();
  const defaults={
   dailyJob:b=>b.everyDays(1).atHour(6),
   prepareYear:b=>b.onMonthDay(25).atHour(2),
   academicExamAutomationJob:b=>b.everyHours(1),
   institutionalDailyJob:b=>b.everyDays(1).atHour(4)
  };
  const work=[];
  for(const name of Object.keys(defaults)){
   const from=existing.filter(t=>t.getHandlerFunction()===name);
   if(!from.length)continue;
   const to=existing.filter(t=>t.getHandlerFunction()===name+'_');
   if(from.length!==1||to.length>1||from.concat(to).some(t=>t.getEventType()!==ScriptApp.EventType.CLOCK))throw Error('Review custom triggers manually for '+name);
   work.push({name,old:from[0],ready:!!to.length});
  }
  for(const x of work){
   if(!x.ready)defaults[x.name](ScriptApp.newTrigger(x.name+'_').timeBased()).create();
   ScriptApp.deleteTrigger(x.old);
  }
  const result=work.map(x=>x.name+'_');console.log('Moved '+result.length+' standard timers. '+result.join(', '));return result;
 }finally{lock.releaseLock();}
}
