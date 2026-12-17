/* Run locally with Node.js 20+; never connects to live school data. */
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=__dirname,js=path.join(root,'website/js');
function run(args,opt={}){const r=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit',...opt});if(r.status!==0)process.exit(r.status||1);}
for(const file of fs.readdirSync(js).filter(x=>x.endsWith('.js')))run(['--input-type=module','--check'],{input:fs.readFileSync(path.join(js,file)),stdio:['pipe','inherit','inherit']});
run(['--check'],{input:fs.readFileSync(path.join(root,'backend/Code.gs')),stdio:['pipe','inherit','inherit']});
console.log('PASS JavaScript and Apps Script syntax');
for(const name of ['static','boot','security','automation','verify','workflow','integration','navigation','session-start','web-frontend'])run(['--experimental-vm-modules','tests/'+name+'.cjs']);
console.log('ALL LOCAL CHECKS PASSED. Live Apps Script and physical browser printing remain deployment acceptance checks.');
