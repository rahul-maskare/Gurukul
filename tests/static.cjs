const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length,'duplicate IDs');
for(const m of html.matchAll(/data-open="([^"]+)"/g))assert.ok(ids.includes(m[1]),'missing dialog '+m[1]);
console.log('PASS Unique HTML IDs and all dialog targets exist');
const files=fs.readdirSync(path.join(root,'js')).filter(f=>f.endsWith('.js'));
for(const name of files){
 const source=fs.readFileSync(path.join(root,'js',name),'utf8');
 assert.ok(!source.includes('GurukulNative'),'Android bridge leaked');
 for(const match of source.matchAll(/from ['"]\.\/([^'"]+)['"]/g))assert.ok(files.includes(match[1].split("?")[0]),'missing JS dependency '+match[1]);
 if(!['student-id-print.js','result.js','academic-exam-print.js'].includes(name))for(const m of source.matchAll(/\$\(['"]([\w-]+)['"]\)/g))assert.ok(ids.includes(m[1]),name+' missing element '+m[1]);
}
console.log('PASS Module dependencies, platform separation and direct element bindings');
for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g)){const u=m[1];if(!/^(https?:|data:|#)/.test(u))assert.ok(fs.existsSync(path.join(root,u.split("?")[0])),u);}
assert.ok(html.includes('width=device-width,initial-scale=1,viewport-fit=cover"'));assert.ok(!html.includes('user-scalable=no'));
assert.ok(html.includes("https://script.google.com https://script.googleusercontent.com"));
assert.ok(html.includes('assets/logo.webp'));
console.log('PASS Local assets, accessible browser viewport, Apps Script CSP and school identity');
for(const name of ['modern.css','web.css'])assert.ok(fs.readFileSync(path.join(root,'css',name),'utf8').includes('@media screen'));
assert.match(fs.readFileSync(path.join(root,'css/styles.css'),'utf8'),/@media print/);
const web=fs.readFileSync(path.join(root,'js/web.js'),'utf8');assert.match(web,/allow-same-origin allow-modals/);assert.match(web,/w\.print\(\)/);
for(const id of ['login','passwordToggle','backPage','drawer','bottomNav','staff','teacher','admin','studentManageTile','print','studentBulkTemplate'])assert.ok(ids.includes(id),id);
console.log('PASS Responsive theme does not override print styles; private print and core controls present');
