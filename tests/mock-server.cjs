/** Local, synthetic fixture. Never connects to the school deployment. Uses actual backend route/business functions. */
const fs=require('fs'),path=require('path'),vm=require('vm'),http=require('http'),crypto=require('crypto');
const root=path.resolve(__dirname,'..');const assets=fs.existsSync(path.join(root,'website'))?path.join(root,'website'):root;
// Load the current synthetic Apps Script environment. Older tests use the pre-private helper names.
const {call,login,inspect,context,store}=require('./fixture322.cjs')
vm.runInContext('const hash=hash_,users=users_,perms=perms_,academicExamAutomationJob=academicExamAutomationJob_,currentSession=currentSession_,studentAdmission=studentAdmission_,institutionalDailyJob=institutionalDailyJob_',context)
for(const k of ['save','rows','fmt'])Object.defineProperty(context,k,{get:()=>vm.runInContext(k+'_',context),set:value=>{context.__next=value;vm.runInContext(k+'_=__next',context)}})
module.exports={call,login,inspect,context,store};
if(require.main===module){
 const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
  if(url.pathname==='/__test_api'&&req.method==='POST'){
   let raw='';for await(const c of req)raw+=c;
   try{send(call(JSON.parse(raw)))}catch(e){send({ok:false,error:e.message},500)}return;
  }
  if(url.pathname==='/__test_login'){send(login(url.searchParams.get('id')));return;}
  if(url.pathname==='/__test_inspect'){send(inspect());return;}
  const rel=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));const file=path.resolve(assets,rel);
  if(!file.startsWith(assets+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end('Not found');return;}
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'}[path.extname(file)]||'application/octet-stream';
  res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store'});res.end(fs.readFileSync(file));
 });
 server.listen(Number(process.env.GURUKUL_TEST_PORT||8765),'127.0.0.1',()=>console.log('Synthetic server ready'));
}
