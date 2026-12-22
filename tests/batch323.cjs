// Measure writes through the production range API with fake Sheets.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const {context}=require('./fixture322.cjs')
const run=s=>vm.runInContext(s,context)
run(`const base323=sheet_;let ops323=0,records323=[]
sheet_=(n,h)=>{
 const s=base323(n,h),range=s.getRange
 s.getRange=(...args)=>{
 const g=range(...args)
 g.setValues=v=>{if(n.startsWith('Students@')){ops323++;records323.push(...v)};return g}
 return g}
 return s}
 const staff323=users_().find(x=>x.UserID==='T1')
 for(let i=0;i<30;i++)fixtureUser('R'+i,'Synthetic','STUDENT','Class 5')
 requestRows=new Map()
 attendanceProof_=()=>({mode:'fixture',distance:null})`)
const code=fs.readFileSync(__dirname+'/../backend/Code.gs','utf8')
run(code.slice(code.indexOf('function save_('),code.indexOf('const SCHOOL_NAME')))
run("mark_(staff323,{cls:'Class 5',marks:Array.from({length:30},(_,i)=>({id:'R'+i,status:'Present'}))})")
assert.equal(run('records323.length'),30)
assert.equal(run('new Set(records323.map(r=>r[3])).size'),30)
console.log('30 distinct attendance records, range writes:',run('ops323'))
assert.equal(run('ops323'),Number(process.argv[2]||1))
