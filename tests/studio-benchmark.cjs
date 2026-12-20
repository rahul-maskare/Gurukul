'use strict';
const vm=require('node:vm'),{call,login,context}=require('./mock-server.cjs');
const run=s=>vm.runInContext(s,context);
run("insWrite_('Module_Registry',{id:'terminal',enabled:true});for(let i=0;i<1000;i++)fixtureUser('Z'+i,'Example Student '+i,'STUDENT','Class 5')");
const token=login('ADMIN').data.token,queries=['Z842','Example','कक्षा ५','Exampel','Z999'],elapsed=[];
for(let i=0;i<30;i++){
 const started=performance.now();
 const result=call({action:'institution',op:'findRecords',token,text:queries[i%queries.length]});
 if(!result.ok||result.data.items.length>30)throw Error(result.error||'Page over limit');
 elapsed.push(performance.now()-started);
}
elapsed.sort((a,b)=>a-b);
console.log('30 local searches, 1003 synthetic student rows, no network or Sheets I/O. Median ms',((elapsed[14]+elapsed[15])/2).toFixed(1),'p95 ms',elapsed[28].toFixed(1));
