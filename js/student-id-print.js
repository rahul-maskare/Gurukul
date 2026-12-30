import { platformCall } from './web.js?v=2026.12.22';
const css="\n    * {\n      box-sizing: border-box;\n      margin: 0;\n      padding: 0;\n    }\n\n    body {\n      font-family: Arial, Helvetica, sans-serif;\n      background: #e5e7eb;\n      padding: 20px;\n      display: flex;\n      flex-direction: column;\n      align-items: center;\n    }\n\n    /* Controls bar (hidden when printing) */\n    .controls {\n      margin-bottom: 20px;\n      display: flex;\n      gap: 12px;\n    }\n\n    .controls button {\n      background: #1d2b64;\n      color: #fff;\n      border: none;\n      padding: 10px 20px;\n      font-size: 14px;\n      font-weight: bold;\n      border-radius: 6px;\n      cursor: pointer;\n    }\n\n    .controls button:hover {\n      background: #2f4392;\n    }\n\n    /* Grid container for A4 printing */\n    .sheet {\n      display: flex;\n      flex-wrap: wrap;\n      gap: 10mm;\n      justify-content: center;\n      max-width: 210mm;\n    }\n\n    /* Standard CR80 Landscape ID Card: 85.6mm x 54mm */\n    .id-card {\n      width: 85.6mm;\n      height: 54mm;\n      background: #ffffff;\n      border-radius: 3mm;\n      border: 1.5px solid #2b2d72;\n      position: relative;\n      overflow: hidden;\n      display: flex;\n      flex-direction: column;\n      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);\n      page-break-inside: avoid;\n      break-inside: avoid;\n      -webkit-print-color-adjust: exact;\n      print-color-adjust: exact;\n    }\n\n    /* Subtle center watermark using the school logo */\n    .watermark{position:absolute;top:56%;left:52%;transform:translate(-50%,-50%);width:34mm;height:34mm;opacity:0.14;filter:blur(0.6px);pointer-events:none;z-index:0;object-fit:contain}\n\n    /* Header Section */\n    .header {\n      position: relative;\n      z-index: 1;\n      display: flex;\n      align-items: center;\n      padding: 2mm 2.5mm 1mm 2.5mm;\n      border-bottom: 1.5px solid #2b2d72;\n      background: linear-gradient(180deg, #eef2ff 0%, #ffffff 100%);\n    }\n\n    .logo {\n      width: 12.5mm;\n      height: 12.5mm;\n      object-fit: contain;\n      border-radius: 50%;\n      margin-right: 2mm;\n      flex-shrink: 0;\n    }\n\n    .school-info {\n      flex: 1;\n      text-align: center;\n    }\n\n    .school-name {\n      font-size: 13pt;\n      font-weight: 900;\n      color: #1c1e33;\n      line-height: 1.05;\n      letter-spacing: 0.3px;\n      text-transform: uppercase;\n    }\n\n    .school-address {\n      font-size: 6.8pt;\n      font-weight: 700;\n      color: #222;\n      margin-top: 0.6mm;\n    }\n\n    .header-meta {\n      display: flex;\n      justify-content: space-between;\n      align-items: center;\n      margin-top: 0.6mm;\n      padding: 0 1mm;\n    }\n\n    .card-title {\n      font-size: 8pt;\n      font-weight: 800;\n      color: #b91c1c;\n      letter-spacing: 0.6px;\n      text-transform: uppercase;\n      margin-left: 10mm;\n    }\n\n    .school-phone {\n      font-size: 6.2pt;\n      font-weight: 700;\n      color: #111;\n    }\n\n    /* Main Body Section */\n    .body {\n      position: relative;\n      z-index: 1;\n      display: flex;\n      flex: 1;\n      padding: 1.5mm 2.5mm 1.5mm 2.5mm;\n      gap: 2.5mm;\n    }\n\n    /* Left Column: Session, Photo, Signature */\n    .left-col {\n      width: 22mm;\n      display: flex;\n      flex-direction: column;\n      align-items: center;\n    }\n\n    .session {\n      font-size: 8.5pt;\n      font-weight: 900;\n      color: #1c1e33;\n      letter-spacing: 0.4px;\n      margin-bottom: 0.8mm;\n    }\n\n    .photo-box {\n      width: 21mm;\n      height: 26mm;\n      border: 1.5px solid #1c1e33;\n      background: #f3f4f6;\n      overflow: hidden;\n      position: relative;\n    }\n\n    .photo-box img.student-photo {\n      width: 100%;\n      height: 100%;\n      object-fit: cover;\n    }\n\n    /* Optional stamp/signature overlapping bottom of photo */\n    .signature-img {\n      position: absolute;\n      bottom: 0;\n      left: 0;\n      width: 100%;\n      height: 6mm;\n      object-fit: contain;\n      pointer-events: none;\n    }\n\n    .sig-label {\n      font-size: 5pt;\n      font-weight: 800;\n      color: #111;\n      text-align: center;\n      margin-top: 0.8mm;\n      line-height: 1.1;\n      text-transform: uppercase;\n    }\n\n    /* Right Column: Name, UDISE, Student Details */\n    .right-col {\n      flex: 1;\n      display: flex;\n      flex-direction: column;\n      justify-content: flex-start;\n    }\n\n    .name-row {\n      display: flex;\n      justify-content: space-between;\n      align-items: flex-start;\n      margin-bottom: 1.2mm;\n    }\n\n    .student-name {\n      font-size: 12.5pt;\n      font-weight: 900;\n      color: #3f4f1c;\n      text-shadow: 0.5px 0.5px 0 #d9f99d;\n      line-height: 1.05;\n      text-transform: uppercase;\n    }\n\n    .udise-box {\n      text-align: right;\n      font-size: 5.5pt;\n      font-weight: 800;\n      color: #111;\n      line-height: 1.2;\n      flex-shrink: 0;\n      margin-left: 1mm;\n    }\n\n    .udise-code {\n      display: block;\n      font-size: 6pt;\n      color: #1c1e33;\n    }\n\n    .details-table {\n      width: 100%;\n      border-collapse: collapse;\n      font-size: 6.8pt;\n      line-height: 1.28;\n      color: #111;\n    }\n\n    .details-table td {\n      vertical-align: top;\n      padding: 0.3mm 0;\n    }\n\n    .details-table td.label {\n      width: 19mm;\n      font-weight: 700;\n      color: #222;\n      white-space: nowrap;\n    }\n\n    .details-table td.colon {\n      width: 2mm;\n      font-weight: 700;\n    }\n\n    .details-table td.value {\n      font-weight: 700;\n      color: #000;\n    }\n\n    .details-table tr.class-row td.value {\n      font-size: 7.5pt;\n      font-weight: 900;\n    }\n\n    \n@page{size:85.6mm 54mm;margin:0}\nbody{padding:0;background:white;display:block}\n.id-card{box-shadow:none;font-family:Arial,sans-serif;break-after:page}\n.id-card:last-child{break-after:auto}\n.header{padding:1mm 2mm;flex:none}\n.school-name{font-size:9.8pt}.header-meta{line-height:1.06}.photo-box{height:24mm}.session{font-size:8pt}.card-title{margin-left:0}\n.school-info,.right-col,.student-name{min-width:0;overflow-wrap:anywhere}\n.logo{width:11mm;height:11mm}\n.body{padding:1mm 2mm;gap:1.5mm}\n.name-row{margin-bottom:.5mm}\n.student-name{font-size:9pt}\n.details-table{table-layout:fixed;font-size:6.8pt}\n.details-table td,.details-table tr.class-row td.value{padding:.12mm 0;font-size:inherit;line-height:1.08}\n.details-table td.label{width:18mm}\n.details-table td.colon{width:2mm}\n.details-table td.value{overflow-wrap:anywhere}\n";

const escapeText=v=>String(v||'—').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function fields(obj){
 return Object.fromEntries(Object.entries(obj).map(([key,value])=>{
  if(key.endsWith('Url')){
   if(!value)return [key,''];
   const url=new URL(value,globalThis.document?.baseURI||'https://localhost/');
   if(url.protocol!=='https:'&&!(url.protocol==='http:'&&url.origin===globalThis.location?.origin)&&!/^data:image[/](png|jpeg|webp);base64,/i.test(url.href))throw Error('Unsupported card image');
   return [key,escapeText(url.href)];
  }
  return [key,escapeText(value)];
 }));
}
function cardMarkup({schoolInfo,students}){
 const [x,y,w]=JSON.parse(schoolInfo.layout||'[50,104,112]').map(Number);
 const schoolConfig=fields({phone:"",address:"",udiseCode:"",session:"",signatureLabel:"",...schoolInfo});
 const markup=students.map(row=>{
  if(!row.photoUrl||!schoolConfig.logoUrl)throw Error('Set the school logo and portrait before printing');
  const student=fields({fatherName:"",motherName:"",studentClass:"",dob:"",mobile:"",address:"",...row,samagra:row.samagra??row.id,roll:row.roll,apaar:row.apaar,aadhaar:row.aadhaar||''});
  return `<div class="id-card">
        <img src="${schoolConfig.logoUrl}" alt="" class="watermark" />

        <div class="header">
          <img src="${schoolConfig.logoUrl}" alt="Logo" class="logo" />
          <div class="school-info">
            <div class="school-name">${schoolConfig.name}</div>
            <div class="school-address">${schoolConfig.address}</div>
            <div class="header-meta">
              <span class="card-title">Identity Card</span>
              <span class="school-phone">Mob.: ${schoolConfig.phone}</span>
            </div>
          </div>
        </div>

        <div class="body">
          <div class="left-col">
            <div class="session">${schoolConfig.session}</div>
            <div class="photo-box" style="overflow:visible">
              <img src="${student.photoUrl}" alt="${student.name}" class="student-photo" />
              ${schoolConfig.signatureUrl ? `<img src="${schoolConfig.signatureUrl}" alt="" class="signature-img" style="top:${y}%;left:${x}%;width:${w}%;height:auto;max-height:12mm;transform:translate(-50%,-50%);z-index:3" />` : ""}
            </div>
            <div class="sig-label">${schoolConfig.signatureLabel}</div>
          </div>

          <div class="right-col">
            <div class="name-row">
              <div class="student-name">${student.name}</div>
              <div class="udise-box">
                UDISE Code
                <span class="udise-code">${schoolConfig.udiseCode}</span>
              </div>
            </div>

            <table class="details-table">${row.staff?[['Staff ID',student.id],['Role',[student.role,student.department].filter(x=>x&&x!=='—').join(' · ')],["Father's name",student.fatherName||'—'],['Date of birth',student.dob||'—'],['Mobile No.',student.mobile],...(row.aadhaar?[['Aadhaar',student.aadhaar]]:[]),['Address',student.address||'—']].map(([k,v])=>`<tr><td class="label">${k}</td><td class="colon">:</td><td class="value">${v}</td></tr>`).join(''):`<tr><td class="label">Samagra ID</td><td class="colon">:</td><td class="value">${student.samagra}</td></tr><tr><td class="label">Aadhaar</td><td class="colon">:</td><td class="value">${student.aadhaar}</td></tr><tr><td class="label">APAAR ID</td><td class="colon">:</td><td class="value">${student.apaar}</td></tr>
              <tr>
                <td class="label">Father's Name</td>
                <td class="colon">:</td>
                <td class="value">${student.fatherName}</td>
              </tr>
              <tr>
                <td class="label">Mother's Name</td>
                <td class="colon">:</td>
                <td class="value">${student.motherName}</td>
              </tr>
              <tr class="class-row">
                <td class="label">Class</td>
                <td class="colon">:</td>
                <td class="value">${student.studentClass} · Roll ${student.roll}</td>
              </tr>
              <tr>
                <td class="label">Date of Birth</td>
                <td class="colon">:</td>
                <td class="value">${student.dob}</td>
              </tr>
              <tr>
                <td class="label">Mobile No.</td>
                <td class="colon">:</td>
                <td class="value">${student.mobile}</td>
              </tr>
              <tr>
                <td class="label">Address</td>
                <td class="colon">:</td>
                <td class="value">${student.address}</td>
              </tr>
            `}</table>
          </div>
        </div>
      </div>`;
 }).join('');
 return markup
}
window.printStudentIDCard=async function({schoolInfo,students}){
 if(!students?.length||!schoolInfo?.name)throw Error('Missing school or student record');
 const host=document.createElement('div');
 host.style.cssText='position:fixed;left:-1200px;top:0;visibility:hidden;width:500px;font:normal 16px/normal Arial,sans-serif;letter-spacing:normal;text-transform:none';
 const shadow=host.attachShadow({mode:'closed'});
 const markup=cardMarkup({schoolInfo,students})
 shadow.innerHTML='<style>'+css+'</style>'+markup;
 document.body.append(host);
 let timer;
 try{
  await Promise.race([Promise.all([...shadow.querySelectorAll('img')].map(img=>img.decode())),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Image timeout')),10000);})]).catch(()=>{throw Error('Check the school logo, signature and student photo. An image could not load.');});
  for(const card of shadow.querySelectorAll('.id-card')){
   const table=card.querySelector('table'),long=()=>card.scrollHeight>card.clientHeight+1||card.scrollWidth>card.clientWidth+1;
   for(let size=6.6;long()&&size>=5.6;size-=.2)table.style.fontSize=size+'pt';
   if(long())throw Error('Card content is too long to print safely. Review the name and address.');
  }
  return await platformCall('print',['<!doctype html><html><head><meta charset="utf-8"><style>'+css+'</style></head><body>'+[...shadow.querySelectorAll('.id-card')].map(c=>c.outerHTML).join('')+'</body></html>','card'],30000);
 }finally{clearTimeout(timer);host.remove();}
};

window.previewSignature323=(root,schoolInfo)=>{
 const neutral='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
 root.innerHTML='<style>'+css+'.signature-img{pointer-events:auto!important;touch-action:none;cursor:move}.photo-box{background:#ccd5df}.student-photo{opacity:0}</style>'+cardMarkup({schoolInfo:{...schoolInfo,logoUrl:schoolInfo.logoUrl||neutral,signatureLabel:'Principal / Headmaster'},students:[{photoUrl:neutral,name:'ID card preview'}]})
}
