import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const srv=http.createServer((q,s)=>{const f=path.join('/tmp/w/jat',q.url);s.writeHead(200,{'content-type':f.endsWith('html')?'text/html;charset=utf-8':'font/woff2'});s.end(fs.readFileSync(f));}).listen(0);await new Promise(r=>srv.once('listening',r));
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1024,height:1024}});p.on('pageerror',e=>console.log(e.message));await p.goto(`http://localhost:${srv.address().port}/signs.html`);await p.waitForFunction(()=>document.title==='ok');
fs.writeFileSync('/tmp/w/jat/src/themes/rangoli/signs.webp',Buffer.from((await p.evaluate(()=>out())).split(',')[1],'base64'));await p.evaluate(()=>document.body.style.background='#a65');await p.screenshot({path:'/tmp/w/z.jpg',type:'jpeg'});await b.close();srv.close();
