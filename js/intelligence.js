/* Local, deterministic school workflow assistance. No external AI or pupil data transmission. */
export function schoolDate(now=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
 return parts.year+'-'+parts.month+'-'+parts.day;
}
export function normalizeAdmission(data){
 const o={...data};
 for(const key of Object.keys(o))if(typeof o[key]==='string'&&key!=='photoData')o[key]=o[key].trim();
 if(o.phone&&/^[\d\s-]+$/.test(o.phone))o.phone=o.phone.replace(/[\s-]/g,'');
 if(o.ifsc)o.ifsc=o.ifsc.toUpperCase();
 if(o.bloodGroup)o.bloodGroup=o.bloodGroup.toUpperCase();
 return o;
}
export function admissionAdvice(data,today=schoolDate()){
 const q=normalizeAdmission(data),issues=[];
 if(q.phone&&!/^\d{10}$/.test(q.phone))issues.push('Enter a 10-digit parent mobile.');
 if(q.dob&&q.dob>today)issues.push('Birth date cannot be in the future.');
 if(q.enrollmentDate&&q.enrollmentDate>today)issues.push('Admission date cannot be in the future.');
 if(q.dob&&q.enrollmentDate&&q.enrollmentDate<q.dob)issues.push('Admission cannot precede birth.');
 if(q.aadhaar&&!/^\d{12}$/.test(q.aadhaar))issues.push('Aadhaar must contain 12 digits.');
 if(q.ifsc&&!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(q.ifsc))issues.push('Check the IFSC format.');
 return issues;
}
export function bulkOutcome(header,lines,result){
 if(!Array.isArray(result)||result.length!==lines.length||result.some((r,i)=>r.row!==i+1||typeof r.ok!=='boolean'))throw Error('Unexpected bulk response. Check records before resubmitting.');
 const failures=result.filter(r=>!r.ok),failedLines=failures.map(r=>lines[r.row-1]);
 return {saved:result.length-failures.length,failed:failures.length,retry:failedLines.length?[header,...failedLines].join('\n'):'',message:(result.length-failures.length)+' registered successfully'+(failures.length?'; '+failures.length+' need correction. Only failed rows remain.':'.')};
}
