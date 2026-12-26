const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs');
(async()=>{const s=fs.readFileSync('web/js/main.js','utf8');const W=[...s.matchAll(/\['(\w+)', '[\w ]+', '(dawn|day|dusk|night)', '(\w+)', '#/g)].map(m=>[m[1],m[2],m[3]]);console.log(W.length);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});fs.mkdirSync('stand',{recursive:true});
for(const [t,time,se] of W){const p=await b.newPage({viewport:{width:1440,height:848}});await p.goto(`http://localhost:8804/kit/app/tab.html?theme=${t}&time=${time}&season=${se}&clear`);await p.waitForTimeout(5000);await p.addStyleTag({content:'#app,#app *{visibility:hidden!important}'});await p.waitForTimeout(700);await p.screenshot({path:`stand/${t}.png`});await p.close()}
await b.close()})()
