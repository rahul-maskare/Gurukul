// Local verification; never connects to the live school database.
'use strict';
const {spawnSync}=require('node:child_process');
const jobs=['studio319','arrival318','desk-print','school-desk','verify','workflow','integration','security','navigation','boot','session-start','automation','static','web-frontend','exam-v3','exam-print','geofence-promotion','attendance-access','exam-selectors','exam-selectors-backend','exam-choice-dom','sync-backend','smart-workflows','institutional','rankings','developer-provision','developer-hierarchy','branding','branding-ui','tv-dashboard','tv-choice-dom','scroll-report','glass','navigation-gesture','liquid-ui','liquid-dom','language-motion','transport','workflow-314','workflow-314-dom','report-scopes-3141','organization-setup-315'];
let failed=0;for(const job of jobs){
 const args=['--experimental-vm-modules','tests/'+job+'.cjs',...(job==='transport'?['--forge']:[])];
 console.log('\n> node '+args.join(' '));const r=spawnSync(process.execPath,args,{cwd:__dirname,stdio:'inherit'});if(r.error||r.status!==0){failed++;console.error('FAILED',job,r.error?.message||r.status);}
}
if(process.argv.includes('--browser')){for(const job of ['exam-browser','attendance-browser','workflow-314-browser']){console.log('\n> Real Chromium '+job+' (requires Playwright + Chromium)');const r=spawnSync(process.execPath,['tests/'+job+'.cjs'],{cwd:__dirname,stdio:'inherit'});if(r.error||r.status!==0)failed++;}}
if(failed){console.error(failed+' verification suite(s) failed or blocked');process.exitCode=1;}else console.log('\nAll selected local verification suites passed. This is not live production or device verification.');
