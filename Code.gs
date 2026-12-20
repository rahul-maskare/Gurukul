// This tiny HTML-only project must be separate from the private data project.
// Use your actual GitHub Pages site root, including the repository name.
const PUBLIC_ROOT = 'https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/';
function doGet(e){
 if(!/^https:\/\/[a-z0-9-]+\.github\.io\/(?:[\w.-]+\/)?$/i.test(PUBLIC_ROOT)||PUBLIC_ROOT.includes('YOUR-USERNAME'))throw Error('Configure the public GitHub Pages address');
 const p=e?.parameter||{},lang=p.lang==='hi'?'hi':'en',page=['admissions','donate'].includes(p.page)?p.page:'staff';
 const html=page==='staff'?HtmlService.createHtmlOutputFromFile('Staff').getContent().replace('<head>','<head><base href="'+PUBLIC_ROOT+'">'):
 '<!doctype html><html lang="'+lang+'"><head><base href="'+PUBLIC_ROOT+'"><link rel="stylesheet" href="css/school.css"></head><body data-form="'+page+'"><main style="text-align:center;margin:16vh 0" id="message">Loading…</main><script type="module" src="js/site.js"></script></body></html>';
 return HtmlService.createHtmlOutput(html).addMetaTag('viewport','width=device-width, initial-scale=1, viewport-fit=cover').setTitle('Gurukul School');
}
