// Local verification; never connects to the live school database.
'use strict';
const {spawnSync}=require('node:child_process');
const jobs=['verify','workflow','integration','security','navigation','boot','session-start','automation','static','web-frontend','exam-v3','exam-print','transport'];
let failed=0;for(const job of jobs){
 const args=['--experimental-vm-modules','tests/'+job+'.cjs',...(job==='transport'?['--forge']:[])];
 console.log('\n> node '+args.join(' '));const r=spawnSync(process.execPath,args,{cwd:__dirname,stdio:'inherit'});if(r.error||r.status!==0){failed++;console.error('FAILED',job,r.error?.message||r.status);}
}
if(process.argv.includes('--browser')){console.log('\n> Real Chromium test (requires Playwright + Chromium)');const r=spawnSync(process.execPath,['tests/exam-browser.cjs'],{cwd:__dirname,stdio:'inherit'});if(r.error||r.status!==0)failed++;}
if(failed){console.error(failed+' verification suite(s) failed or blocked');process.exitCode=1;}else console.log('\nAll selected local verification suites passed. This is not live production or device verification.');
