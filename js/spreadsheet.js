const decoder=new TextDecoder();
const MAX=12*1024*1024;
function xml(s){const d=new DOMParser().parseFromString(s,'application/xml');if(d.querySelector('parsererror'))throw Error('Invalid XLSX XML');return d;}
function textNodes(node,tag){return [...node.getElementsByTagNameNS('*',tag)].map(x=>x.textContent).join('');}
export function parseDelimited(raw){
 const s=String(raw).replace(/^\uFEFF/,'');const sep=s.split(/\r?\n/,1)[0].includes('\t')?'\t':',';
 const out=[];let row=[],field='',quoted=false;
 for(let i=0;i<s.length;i++){
  const c=s[i];if(quoted){if(c==='"'){if(s[i+1]==='"'){field+='"';i++;}else quoted=false;}else field+=c;}
  else if(c==='"'&&field==='')quoted=true;
  else if(c===sep){row.push(field);field='';}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;row.push(field);out.push(row);row=[];field='';}
  else field+=c;
 }
 if(quoted)throw Error('Unclosed quoted field');if(row.length||field)out.push([...row,field]);return toRecords(out);
}
function toRecords(matrix){
 const rows=matrix.filter(r=>r.some(x=>String(x??'').trim()));if(!rows.length)return [];
 const head=rows.shift().map(x=>String(x??'').trim());if(head.some(x=>!x)||new Set(head.map(x=>x.toLowerCase())).size!==head.length)throw Error('Invalid or duplicate header.');
 return rows.map((r,i)=>{if(r.slice(head.length).some(x=>String(x??'').trim()))throw Error('Extra column on row '+(i+2));return Object.fromEntries(head.map((h,j)=>[h,String(r[j]??'').trim()]));});
}
function zipEntries(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let e=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(d.getUint32(i,true)===0x06054b50){e=i;break;}
 if(e<0)throw Error('Invalid XLSX archive');const count=d.getUint16(e+10,true),out=new Map();let p=d.getUint32(e+16,true),total=0;
 if(count>3000)throw Error('Workbook contains too many files.');
 for(let i=0;i<count;i++){
  if(p+46>bytes.length||d.getUint32(p,true)!==0x02014b50)throw Error('Invalid XLSX directory');
  const flags=d.getUint16(p+8,true),method=d.getUint16(p+10,true),compressed=d.getUint32(p+20,true),size=d.getUint32(p+24,true),nl=d.getUint16(p+28,true),extra=d.getUint16(p+30,true),comment=d.getUint16(p+32,true),local=d.getUint32(p+42,true);
  if(p+46+nl+extra+comment>bytes.length||local+30>bytes.length||d.getUint32(local,true)!==0x04034b50||flags&1)throw Error('Unsupported encrypted or invalid workbook');
  const name=decoder.decode(bytes.slice(p+46,p+46+nl)),start=local+30+d.getUint16(local+26,true)+d.getUint16(local+28,true);
  if(start+compressed>bytes.length||size>MAX||(total+=size)>MAX*3)throw Error('Workbook is too large');
  if(name.startsWith('xl/')&&(name.endsWith('.xml')||name.endsWith('.rels')))out.set(name,{method,size,data:bytes.slice(start,start+compressed)});
  p+=46+nl+extra+comment;
 }
 return async name=>{
  const entry=out.get(name);if(!entry)return null;if(entry.method===0)return decoder.decode(entry.data);
  if(entry.method!==8||typeof DecompressionStream==='undefined')throw Error('Workbook compression unavailable. Save as CSV and retry.');
  const stream=new Blob([entry.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));const reader=stream.getReader();let chunks=[],size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX||size>entry.size){await reader.cancel();throw Error('Workbook expanded beyond limit');}chunks.push(value);}
  return new TextDecoder().decode(await new Blob(chunks).arrayBuffer());
 };
}
export async function readWorkbook(file,strict=false){
 if(file.size>MAX)throw Error('Choose a workbook under 12 MB.');
 if(!/\.xlsx$/i.test(file.name))throw Error('Save legacy .xls as .xlsx or CSV first.');
 const get=zipEntries(new Uint8Array(await file.arrayBuffer()));
 const work=xml(await get('xl/workbook.xml')||''), rel=xml(await get('xl/_rels/workbook.xml.rels')||'');
 const sheet=work.getElementsByTagNameNS('*','sheet')[0];if(!sheet)throw Error('No worksheet');
 const id=sheet.getAttribute('r:id'),target=[...rel.getElementsByTagNameNS('*','Relationship')].find(x=>x.getAttribute('Id')===id)?.getAttribute('Target');
 const path=target?(target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'')):'xl/worksheets/sheet1.xml';
 if(!path.startsWith('xl/')||path.includes('..'))throw Error('Invalid worksheet location');
 const shared=await get('xl/sharedStrings.xml');const strings=shared?[...xml(shared).getElementsByTagNameNS('*','si')].map(n=>textNodes(n,'t')):[];
 const doc=xml(await get(path)||''), rows=[];
 for(const row of doc.getElementsByTagNameNS('*','row')){
  const values=[];for(const cell of row.getElementsByTagNameNS('*','c')){
   const ref=cell.getAttribute('r')||'',letters=ref.match(/^[A-Z]+/)?.[0];if(!letters)continue;let index=0;for(const c of letters)index=index*26+c.charCodeAt(0)-64;index--;if(index>255)throw Error('Too many worksheet columns');
   if(strict&&cell.getElementsByTagNameNS('*','f').length)throw Error('Use values only. Remove formulas.');const type=cell.getAttribute('t');const v=textNodes(cell,'v');
   // IDs should be stored as text. Never evaluate formulas, only the stored value.
   values[index]=type==='s'?strings[Number(v)]??'':type==='inlineStr'?textNodes(cell,'t'):v;
  }
  rows.push(values);if(rows.length>5000)throw Error('Split the workbook into smaller files.');
 }
 return toRecords(rows.map(r=>Array.from({length:r.length},(_,i)=>r[i]??'')));
}
