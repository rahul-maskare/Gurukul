const {context}=require('./fixture322.cjs'),vm=require('node:vm'),assert=require('node:assert/strict')
const removed=[]
const iterator=xs=>({hasNext:()=>!!xs.length,next:()=>xs.shift()})
const item=(name,age,extra=false)=>({getName:()=>name,getDateCreated:()=>new Date(Date.now()-age*86400000),getFolders:()=>iterator([]),getFiles:()=>iterator([{getMimeType:()=>extra?'other':'sheet',getDateCreated:()=>new Date(Date.now()-age*86400000)}]),setTrashed:b=>removed.push(name)})
context.MimeType={GOOGLE_SHEETS:'sheet'}
context.back={getFolders:()=>iterator([item('Daily 2023-04-12 0413',62),item('Weekly 2025-01-02 0010',3),item('Monthly 2024-01-01 0000',70,true),item('Other backup',600)])}
vm.runInContext('folder_=()=>back;expireBackups322_()',context)
assert.deepEqual(removed,['Daily 2023-04-12 0413'])
console.log('PASS old generated backup trashed in fixture, recent and mixed-content folders untouched')
