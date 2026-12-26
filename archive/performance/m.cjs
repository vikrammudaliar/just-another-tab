// node m.js <extdir> <mode> <themes,> <out>   mode: run|weak|still|nogl|hidden
const {chromium}=require('/'+require('child_process').execSync('npm root -g').toString().trim().slice(1)+'/playwright');
const fs=require('fs'),crypto=require('crypto'),path=require('path'),os=require('os');
const [,,dir,mode,list,out,q='&time=day&wx=clear&season=summer']=process.argv;
const id=[...crypto.createHash('sha256').update(path.resolve(dir)).digest('hex').slice(0,32)].map(c=>'abcdefghijklmnop'[parseInt(c,16)]).join('');
(async()=>{
 const args=['--disable-extensions-except='+path.resolve(dir),'--load-extension='+path.resolve(dir),'--hide-scrollbars'];
 if(mode==='nogl')args.push('--disable-3d-apis'); else args.push('--enable-unsafe-swiftshader','--use-angle=swiftshader');
 const prof=fs.mkdtempSync(os.tmpdir()+'/prof-');
 const ctx=await chromium.launchPersistentContext(prof,{channel:'chromium',headless:true,args,viewport:{width:1440,height:900},reducedMotion:mode==='still'?'reduce':'no-preference'});
 const br=await ctx.browser()?.newBrowserCDPSession?.().catch(()=>null);
 const res=[];
 const proc=async cdp=>{const o={};const sh=require('child_process').execSync('ps -eo pid,rss,args').toString().split('\n').filter(l=>l.includes(prof));
  for(const l of sh){const m=l.trim().match(/^(\d+)\s+(\d+)\s+(.*)/);if(!m)continue;const t=(m[3].match(/--type=([\w-]+)/)||[])[1]||'browser';const ext=/--extension-process/.test(m[3]);const k=t==='renderer'?(ext?'page':'otherpage'):t;
   let s;try{s=fs.readFileSync('/proc/'+m[1]+'/stat','utf8').split(') ')[1].split(' ')}catch{continue}
   o[k]=o[k]||{cpu:0,mb:0};o[k].cpu+=(+s[11]+ +s[12])/100;o[k].mb+=m[2]/1024}return o};
 for(const th of list.split(',')){
  const r={theme:th,mode};
  try{
  const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>m.type()==='error'&&errs.push(m.text()));
  await page.addInitScript(()=>{window.__f=0;window.__d=0;window.__gaps=[];const R=requestAnimationFrame;let last=0;
   window.requestAnimationFrame=cb=>R(t=>{const a=performance.now();cb(t);window.__f++;window.__d+=performance.now()-a});
   window.__req=0;
   new MutationObserver(()=>{if(!window.__clock&&document.querySelector('.time')?.textContent)window.__clock=performance.now();if(!window.__paint&&document.body?.dataset.painted)window.__paint=performance.now()}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-painted']})});
  const cdp=await ctx.newCDPSession(page);await cdp.send('Performance.enable');
  if(mode==='weak')await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  const url='chrome-extension://'+id+'/newtab.html?theme='+th+q;
  const load=async()=>{await page.goto(url);await page.waitForFunction(()=>window.__paint,null,{timeout:60000});return page.evaluate(()=>({clock:Math.round(__clock),paint:Math.round(__paint)}))};
  r.cold=await load();await page.waitForTimeout(1800);r.warm=await load();
  await page.waitForTimeout(mode==='nogl'||mode==='still'?800:4500);
  const met=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  const a=await met(),pa=await proc(),t0=Date.now();const f0=await page.evaluate(()=>[__f,__d]);
  await page.waitForTimeout(mode==='nogl'||mode==='still'?2000:4500);
  const b=await met(),pb=await proc(),dt=(Date.now()-t0)/1000,f1=await page.evaluate(()=>[__f,__d]);
  r.main=+(100*(b.TaskDuration-a.TaskDuration)/dt).toFixed(1);r.script=+(100*(b.ScriptDuration-a.ScriptDuration)/dt).toFixed(1);
  r.raf=+((f1[0]-f0[0])/dt).toFixed(1);r.heap=+(b.JSHeapUsedSize/1e6).toFixed(0);
  for(const k in pb)r[k]=[Math.round(100*(pb[k].cpu-(pa[k]?.cpu||0))/dt),Math.round(pb[k].mb)];
  r.dom=await page.evaluate(()=>({canv:[...document.querySelectorAll('canvas')].map(c=>c.className+':'+c.width+'x'+c.height),still:!!document.querySelector('.live-still'),imgs:document.querySelectorAll('#stage img').length,anim:document.getAnimations().filter(a=>a.playState==='running').length}));
  r.errs=errs.slice(0,3);
  if(mode==='nogl'||mode==='still')await page.screenshot({path:out+'-'+th+'.jpg',type:'jpeg',quality:60});
  if(mode==='run'){await page.evaluate(()=>{Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});Object.defineProperty(document,'visibilityState',{get:()=>'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await page.waitForTimeout(500);
   const h=await page.evaluate(()=>__f),c=await met(),t1=Date.now();await page.waitForTimeout(2000);const d=await met();r.hid={frames:await page.evaluate(()=>__f)-h,main:+(100*(d.TaskDuration-c.TaskDuration)/((Date.now()-t1)/1000)).toFixed(1),anim:await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length)}}

  await page.close();
  }catch(e){r.fail=e.message.slice(0,200)}
  res.push(r);console.log(JSON.stringify(r));fs.writeFileSync(out+'.json',JSON.stringify(res));
 }
 await ctx.close();
})();
