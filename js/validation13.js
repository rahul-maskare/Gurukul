// Keep format checks identical in both registration clients and Apps Script.
function profileIssue13_(key,value,today){
 const k=key.split('.').pop(),v=String(value??'').trim()
 if(!v)return 'Complete this field.'
 if(/[<>\u0000-\u0008\u000b-\u001f]/.test(v))return 'Remove control characters and angle brackets.'
 if(['name','fatherName','motherName','grandfatherName','father','mother'].includes(k)&&!/^\p{L}[\p{L}\p{M}\p{Zs}.'’\u200c\u200d-]*$/u.test(v))return 'Use letters and name punctuation only.'
 if(['mobile','phone','whatsappNo'].includes(k)&&!(/^[6-9]\d{9}$/.test(v)&&! /^(\d)\1+$/.test(v)))return 'Enter a 10-digit Indian mobile number starting with 6–9.'
 if(k==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))return 'Check the email address.'
 if(['dob','staffDob'].includes(k)&&(!/^\d{4}-\d{2}-\d{2}$/.test(v)||v<'1900-01-01'||v>=today||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v))return 'Enter a valid birth date before today.'
 const size={childId:9,sssm:9,familyId:8,apaarId:12,apaar:12,studentPenId:11,pen:11}[k]
 if(typeof size==='number'&&(!/^\d+$/.test(v)||v.length!==size||/^0+$/.test(v)))return 'Enter '+size+' digits.'
 if(['aadhaar','staffAadhaar','aadhaarNo'].includes(k)){
  if(!/^[2-9]\d{11}$/.test(v))return 'Enter 12 Aadhaar digits starting with 2–9.'
  // Verhoeff check digit detects typing errors. It does not establish identity.
  const p=['0123456789','1576283094','5803796142','8916043527','9453126870','4286573901','2793806415','7046913258']
  let c=0
  for(let i=0;i<12;i++){
   const a=+p[i%8][v[11-i]]
   c=((c%5+(c<5?1:-1)*(a%5)+5)%5)+((c<5)!==(a<5)?5:0)
  }
  if(c)return 'Check the Aadhaar digits. The check digit does not match.'
 }
 if(['ifscCode','ifsc'].includes(k)&&!/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(v))return 'Enter a valid 11-character IFSC.'
 if(['bank','bankAccountNo'].includes(k)&&(!/^\d{6,20}$/.test(v)||/^0+$/.test(v)))return 'Enter a 6–20 digit account number.'
 if(['annualFamilyIncome','percentage','marksObtained'].includes(k)&&(!/^\d{1,12}(\.\d{1,2})?$/.test(v)||k==='percentage'&&Number(v)>100))return 'Enter a non-negative number with up to two decimals. Percentage cannot exceed 100.'
 if(['address','staffAddress','houseNoLocality'].includes(k)&&v.length<(k==='houseNoLocality'?2:5))return 'Please enter a complete address.'
 if(['villageCity','tehsil','post','district','occupation','schoolName','bankName','birthPlace','birthState','caste','dobInWords'].includes(k)&&!/[\p{L}]/u.test(v))return 'Enter a description using letters.'
 return ''
}

export {profileIssue13_}

export async function checkPhoto15(file){
 const jpg=/\.jpe?g$/i.test(file.name)&&file.type==='image/jpeg'
 const png=/\.png$/i.test(file.name)&&file.type==='image/png'
 if(!(jpg||png)||file.size>6000000||file.size<16)throw Error('Choose a valid JPG, JPEG or PNG photograph up to 6 MB.')
 const bytes=new Uint8Array(await file.slice(0,8).arrayBuffer())
 if(!(jpg?[255,216,255]:[137,80,78,71,13,10,26,10]).every((v,i)=>bytes[i]===v))throw Error('Photograph content does not match its file type.')
}
