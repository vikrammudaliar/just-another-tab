const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const fs=require('fs'),crypto=require('crypto'),path=require('path'),os=require('os'),cp=require('child_process');
const [,,dir,th,N]=process.argv;const id=[...crypto.createHash('sha256').update(path.resolve(dir)).digest('hex').slice(0,32)].map(c=>'abcdefghijklmnop'[parseInt(c,16)]).join('');
(async()=>{const prof=fs.mkdtempSync(os.tmpdir()+'/prof-');
const ctx=await chromium.launchPersistentContext(prof,{channel:'chromium',headless:true,viewport:{width:1440,height:900},args:['--disable-extensions-except='+path.resolve(dir),'--load-extension='+path.resolve(dir),'--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const mem=()=>{const o={n:0,page:0,gpu:0};for(const l of cp.execSync('ps -eo rss,args').toString().split('\n')){if(!l.includes(prof))continue;const mb=parseInt(l.trim())/1024;if(/--extension-process/.test(l)){o.n++;o.page+=mb}else if(/type=gpu/.test(l))o.gpu+=mb}return `procs ${o.n} page ${o.page|0} gpu ${o.gpu|0}`};
const pages=[];const vis=(p,h)=>p.evaluate(h=>{Object.defineProperty(document,'hidden',{get:()=>h,configurable:true});Object.defineProperty(document,'visibilityState',{get:()=>h?'hidden':'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'))},h);
const out=[];
for(let i=0;i<+N;i++){const p=await ctx.newPage();await p.addInitScript(()=>{window.__l=[];addEventListener('webglcontextlost',()=>__l.push('lost'),true);addEventListener('webglcontextrestored',()=>__l.push('back'),true)});
 await p.goto('chrome-extension://'+id+'/newtab.html?time=day&wx=clear&season=summer&theme='+th);await p.waitForFunction(()=>document.body?.dataset.painted,null,{timeout:60000});await p.waitForTimeout(400);await vis(p,true);pages.push(p);if([0,4,9,N-1].includes(i))out.push((i+1)+' tabs: '+mem())}
await pages[0].waitForTimeout(1000);
out.push('events '+(await Promise.all(pages.map(p=>p.evaluate(()=>__l.join('+')||'-')))).join(' '));
await vis(pages[0],false);await pages[0].waitForTimeout(3000);out.push('tab1 after return '+await pages[0].evaluate(()=>__l.join('+')||'-'));await pages[0].screenshot({path:'n/tab1-'+th+'.jpg',type:'jpeg',quality:50});
console.log(th+'\n  '+out.join('\n  '));await ctx.close()})().catch(e=>console.log(th,'FAIL',e.message.slice(0,300)));
