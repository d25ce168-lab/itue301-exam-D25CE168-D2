const fs = require('node:fs');
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
fs.mkdirSync('tmp/evidence-viewer',{recursive:true});
function page(file,title,subtitle,text){fs.writeFileSync(`tmp/evidence-viewer/${file}.html`,`<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title><style>body{font-family:system-ui;margin:38px;color:#17324a}h1{font-size:26px;margin:0 0 10px}p{color:#536b7c;font-size:15px}pre{font:15px/1.55 ui-monospace,monospace;background:#f3f6f9;border:1px solid #d7e2ea;border-radius:8px;padding:22px;white-space:pre-wrap}</style><h1>${title}</h1><p>${subtitle}</p><pre>${escape(text)}</pre></html>`);}
page('build','Vite production build - eager and lazy','Verbatim captured stdout | node scripts/measure-bundles.mjs | Node v26.14.0, Vite v6.4.6',fs.readFileSync('evidence/measurements/build-output.txt','utf8').split('Exact byte counts:')[0]);
const log=fs.readFileSync('evidence/measurements/api.log','utf8');
const lines=log.split('\n'); const begin=lines.findIndex(s=>s.includes('[REMINDER] start')); const end=lines.findIndex((s,i)=>i>begin&&s.includes('[REMINDER] done'));
page('reminder','Asynchronous reminder - captured server log','Verbatim server stdout excerpt | API on port 5001 | ISO timestamps are UTC',lines.slice(begin,end+1).join('\n'));
const api=JSON.parse(fs.readFileSync('evidence/measurements/api-results.json'));
page('cache','Postman collection runner - cache samples',api.tool+' | Paired requests after API cache invalidation',JSON.stringify(api.cache,null,2));
