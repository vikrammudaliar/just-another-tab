const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const fs=require('fs'),crypto=require('crypto'),path=require('path'),os=require('os');
const [,,dir,list,mode]=process.argv;const id=[...crypto.createHash('sha256').update(path.resolve(dir)).digest('hex').slice(0,32)].map(c=>'abcdefghijklmnop'[parseInt(c,16)]).join('');
(async()=>{const prof=fs.mkdtempSync(os.tmpdir()+'/prof-');
const ctx=await chromium.launchPersistentContext(prof,{channel:'chromium',headless:true,viewport:{width:1440,height:900},args:['--disable-extensions-except='+path.resolve(dir),'--load-extension='+path.resolve(dir),'--enable-unsafe-swiftshader','--use-angle=swiftshader']});
for(const th of list.split(',')){const p=await ctx.newPage();const cdp=await ctx.newCDPSession(p);
 await p.addInitScript(()=>{window.__f=0;const R=requestAnimationFrame;window.requestAnimationFrame=cb=>R(t=>{cb(t);window.__f++})});
 if(mode==='prof'){await cdp.send('Profiler.enable');await cdp.send('Profiler.start')}
 await p.goto('chrome-extension://'+id+'/newtab.html?time=day&wx=clear&season=summer&theme='+th);await p.waitForFunction(()=>document.body?.dataset.painted,null,{timeout:60000});
 if(mode==='prof'){const show=async tag=>{const {profile:q}=await cdp.send('Profiler.stop');const self={};const n=new Map(q.nodes.map(x=>[x.id,x]));q.samples.forEach((s,i)=>{const c=n.get(s).callFrame,k=c.functionName+' '+c.url.split('/').slice(-2).join('/')+':'+c.lineNumber;self[k]=(self[k]||0)+q.timeDeltas[i]/1000});console.log(th,tag,Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,7).map(([k,v])=>k+' '+v.toFixed(0)+'ms').join(' | '))};
  await show('open');await cdp.send('Profiler.start');await p.waitForTimeout(3000);await show('run3s')}
 else{const o=[];for(let i=0;i<4;i++){const a=await p.evaluate(()=>__f);await p.waitForTimeout(8000);o.push(await p.evaluate(a=>((__f-a)/8).toFixed(1)+'raf/s '+(q=>q?q.width+'x'+q.height:'none')(document.querySelector('canvas.live')),a))}console.log(th,o.join(' ; '))}
 await p.close()}
await ctx.close()})().catch(e=>console.log('FAIL',e.message.slice(0,300)));
