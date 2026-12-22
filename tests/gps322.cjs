const vm=require('vm'),assert=require('node:assert/strict'),fs=require('fs')
const src=fs.readFileSync(__dirname+'/../js/web.js','utf8').split('function locationFix()')[1].split('function template(')[0]
let sent,denied,clear=0
const geo={watchPosition:(ok,bad)=>{sent=ok;denied=bad;return 17},clearWatch:id=>{assert.equal(id,17);clear++}}
const run=()=>vm.runInNewContext('function locationFix()'+src+';locationFix()',{navigator:{geolocation:geo},setTimeout,clearTimeout})
const fix=(accuracy,age=0)=>sent({coords:{latitude:12,longitude:10,accuracy},timestamp:Date.now()-age})
;(async()=>{
 const p=run()
 fix(1,60000);fix(85);fix(12);fix(5)
 assert.equal((await p).accuracy,5)
 const q=run();denied({code:1});await assert.rejects(q,/Allow precise/)
 assert.equal(clear,2)
 console.log('PASS stale GPS ignored, better fix selected, watches cleared, denied location handled')
})()
