/* Gurukul Bulk Email Studio. Uses the existing authenticated institutional route,
 * developer publication, admin module grants and the central request lock.
 * Never add another doGet/doPost or expose direct sending endpoints. */
const MAIL_MAX_BYTES_=700000;
const MAIL_TYPES_={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',txt:'text/plain',csv:'text/csv',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
const MAIL_DRAFTS_={
 announcement:{subject:'School announcement',body:'Dear {{name}},\n\nPlease note the following school announcement: [details].\n\nThank you,\nSchool Office'},
 meeting:{subject:'Meeting invitation',body:'Dear {{name}},\n\nYou are invited to a meeting on [date] at [time]. Please confirm your availability.\n\nRegards,\nSchool Office'},
 reminder:{subject:'School reminder',body:'Dear {{name}},\n\nThis is a friendly reminder regarding [topic]. Please complete the required action by [date].\n\nThank you,\nSchool Office'},
 event:{subject:'Upcoming school event',body:'Dear {{name}},\n\nWe invite you to our upcoming [event] on [date] at [venue]. More details: [details].\n\nRegards,\nSchool Office'}
};
function mailAddress_(v){
 const a=String(v??'').trim();
 if(a.length>254||! /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?)+$/i.test(a)||a.split('@')[0].length>64||a.startsWith('.')||a.includes('..')||a.split('@')[0].endsWith('.'))throw Error('Invalid email address');
 return a;
}
function mailList_(v){if(v==null||v==='')return [];if(typeof v!=='string'||v.length>4000||/[\r\n]/.test(v))throw Error('Invalid CC/BCC list');return v.split(/[;,]/).map(x=>x.trim()).filter(Boolean).map(mailAddress_);}
function mailValue_(v,max,label){if(typeof v!=='string'||!v.trim()||v.length>max||/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(v))throw Error('Enter valid '+label);return v.trim();}
function mailId_(x){if(typeof x!=='string'||! /^[A-Za-z0-9][A-Za-z0-9_-]{15,79}$/.test(x))throw Error('Invalid delivery identifier');return x;}
function mailEscape_(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function mailAttachments_(files){
 if(files==null)return [];
 if(!Array.isArray(files)||files.length>5)throw Error('Choose up to five attachments');
 let total=0;
 return files.map(f=>{
  const name=mailValue_(f?.name,100,'attachment filename'),ext=name.split('.').pop().toLowerCase(),mime=MAIL_TYPES_[ext];
  if(!mime||/[\\/:\r\n]/.test(name)||typeof f.data!=='string'||f.data.length>Math.ceil(MAIL_MAX_BYTES_/3)*4||f.data.length%4!==0||! /^[A-Za-z0-9+/]+={0,2}$/.test(f.data))throw Error('Unsupported or invalid attachment');
  const bytes=Utilities.base64Decode(f.data);total+=bytes.length;
  if(!bytes.length||total>MAIL_MAX_BYTES_)throw Error('Attachments must total at most 700 KB');
  return Utilities.newBlob(bytes,mime,name);
 });
}
function mailMasked_(address){const [local,domain]=address.split('@');return local.slice(0,1)+'***@'+domain;}
function mailLogRecord_(id){
 // Exact lookup avoids scanning an ever-growing delivery history in production.
 const sh=sheet_('Email_Delivery_Log',INS_HEAD);
 if(sh.getLastRow()<2)return null;
 const range=sh.getRange(2,1,sh.getLastRow()-1,1);
 if(typeof range.createTextFinder!=='function')return insGet_('Email_Delivery_Log',id);
 const matches=range.createTextFinder(id).matchEntireCell(true).matchCase(true).findAll();
 if(matches.length>1)throw Error('Duplicate delivery identifier; contact developer');
 if(!matches.length)return null;
 const row=matches[0].getRow(),values=sh.getRange(row,1,1,3).getDisplayValues()[0],r=JSON.parse(values[2]);
 if(r.id!==id)throw Error('Delivery record integrity error');return {...r,_row:row};
}
function mailHistory_(u,q){
 const campaign=q.campaign?mailId_(q.campaign):null;
 // Bounded most-recent delivery log. Full current batch export also exists in the client.
 const sh=sheet_('Email_Delivery_Log',INS_HEAD),n=Math.min(500,Math.max(0,sh.getLastRow()-1));
 if(!n)return [];
 return sh.getRange(sh.getLastRow()-n+1,1,n,3).getDisplayValues().map(row=>{const r=JSON.parse(row[2]);return r;}).filter(r=>(insIsDeveloper_(u)||r.actor===u.UserID)&&(!campaign||r.campaign===campaign)).reverse().slice(0,150).map(mailPublic_);
}
function mailPublic_(r){return {id:r.id,campaign:r.campaign,recipient:r.recipient,count:r.count,status:r.status==='RESERVED'?'UNKNOWN':r.status,createdAt:r.createdAt,updatedAt:r.updatedAt};}
function mailSend_(u,q){
 insNeedAdmin_(u);insRequire_(u,'mail','create');
 if(q.confirm!==true||q.authorizedRecipients!==true)throw Error('Confirm the reviewed message and authorized recipients before sending');
 const id=mailId_(q.id),campaign=mailId_(q.campaign),to=mailAddress_(q.to),cc=mailList_(q.cc),bcc=mailList_(q.bcc),addresses=[to,...cc,...bcc],count=addresses.length;
 if(count>20||new Set(addresses.map(a=>a.toLowerCase())).size!==count)throw Error('Use unique addresses, maximum 20 per message including CC/BCC');
 const subject=mailValue_(q.subject,200,'subject'),body=mailValue_(q.body,12000,'message'),name=mailValue_(q.senderName||config_().ORG_TITLE||'School Office',100,'sender name');
 if(/[\r\n]/.test(subject+name)||/\{\{[^{}]+\}\}/.test(subject+body))throw Error('Check subject, sender and unresolved merge fields');
 const blobs=mailAttachments_(q.attachments),fingerprint=hmac_(JSON.stringify([u.UserID,campaign,to,cc,bcc,subject,body,name,q.attachments||[]]));
 const old=mailLogRecord_(id);
 if(old){if(old.actor!==u.UserID||old.fingerprint!==fingerprint)throw Error('Delivery identifier is already in use');return mailPublic_(old);}
 if(MailApp.getRemainingDailyQuota()<count)throw Error('Remaining daily recipient quota is insufficient');
 // Write and flush the reservation before the external side effect. If delivery
 // succeeds but confirmation fails, subsequent requests never resend this ID.
 const record={id,campaign,actor:u.UserID,recipient:mailMasked_(to),count,fingerprint,status:'RESERVED',createdAt:insNow_()};
 insWrite_('Email_Delivery_Log',record);SpreadsheetApp.flush();
 const options={to,subject,body,htmlBody:'<div style="font-family:Arial,sans-serif;line-height:1.55">'+mailEscape_(body).replace(/\n/g,'<br>')+'</div>',name};
 if(cc.length)options.cc=cc.join(',');if(bcc.length)options.bcc=bcc.join(',');if(blobs.length)options.attachments=blobs;
 let state='SENT';try{MailApp.sendEmail(options);}catch(_){state='UNKNOWN';}
 const saved=mailLogRecord_(id);if(!saved)throw Error('Delivery confirmation unavailable; check Sent Mail before any retry');
 const final=insWrite_('Email_Delivery_Log',{...saved,status:state});SpreadsheetApp.flush();audit_(u,'BULK_EMAIL_DELIVERY',id+' '+state+' '+count+' recipients');
 return mailPublic_(final);
}
function mailDraft_(u,q){
 insRequire_(u,'mail','create');if(!Object.prototype.hasOwnProperty.call(MAIL_DRAFTS_,q.template))throw Error('Select a draft template');
 const draft=MAIL_DRAFTS_[q.template];if(q.useAI!==true)return {...draft,source:'Template'};
 if(q.confirmExternal!==true)throw Error('Confirm external AI drafting');
 const key=props_().getProperty('GURUKUL_AI_API_KEY'),model=props_().getProperty('GURUKUL_AI_MODEL');if(!key||!model)throw Error('AI drafting is not configured; use the included templates');
 const c=CacheService.getScriptCache(),rate='mail_draft_'+hmac_(u.UserID).slice(0,24);if(c.get(rate))throw Error('Wait 30 seconds before requesting another draft');c.put(rate,'1',30);
 // Only a fixed category and language go to the external provider. No names,
 // email addresses, attachment content, school records or entered message text.
 const lang=q.language==='hi'?'Hindi':'English';
 try{
  const res=UrlFetchApp.fetch('https://api.openai.com/v1/responses',{method:'post',contentType:'application/json',headers:{Authorization:'Bearer '+key},payload:JSON.stringify({model,store:false,max_output_tokens:600,instructions:'Write one generic school email body, in '+lang+'. Use {{name}} for the greeting and square bracket placeholders for unknown dates and details. Do not invent facts. Return only the plain text body.',input:'Template category: '+q.template}),muteHttpExceptions:true});
  if(res.getResponseCode()!==200)throw Error('AI request failed');
  const out=JSON.parse(res.getContentText()),body=(out.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n').trim();
  if(!body||body.length>12000)throw Error('Draft unavailable');return {subject:draft.subject,body,source:'AI draft · review before sending'};
 }catch(_){throw Error('AI drafting unavailable. Choose a standard template or try again later.');}
}
function mailRoute_(u,q){
 insNeedAdmin_(u);insRequire_(u,'mail');
 switch(q.op){
 case 'mailInfo':return {quota:MailApp.getRemainingDailyQuota(),sender:Session.getEffectiveUser().getEmail()||'Connected Apps Script sender',senderName:config_().ORG_TITLE||'School Office',aiConfigured:!!(props_().getProperty('GURUKUL_AI_API_KEY')&&props_().getProperty('GURUKUL_AI_MODEL')),maxBytes:MAIL_MAX_BYTES_,templates:Object.keys(MAIL_DRAFTS_)};
 case 'mailContacts':{insRequire_(u,'mail','create');const all=users_().filter(x=>x.Active==='TRUE'),out=[];for(const p of all){try{out.push({...insPerson_(p),email:mailAddress_(p.Email)});}catch(_){}}return {contacts:out,missing:all.length-out.length};}
 case 'mailSend':return mailSend_(u,q);
 case 'mailHistory':return mailHistory_(u,q);
 case 'mailDraft':return mailDraft_(u,q);
 default:throw Error('Unknown email operation');
 }
}
