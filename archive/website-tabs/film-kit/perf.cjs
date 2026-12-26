const {chromium}=require('/opt/node22/lib/node_modules/playwright');const url=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const run=async(live)=>{const p=await b.newPage({viewport:{width:1440,height:900}});const c=await p.context().newCDPSession(p);await c.send('Performance.enable');await c.send('Network.enable');let bytes=0,req=0;c.on('Network.loadingFinished',e=>{bytes+=e.encodedDataLength;req++});
if(!live)await p.route('**/kit/app/tab.html*',r=>r.abort());
await p.addInitScript(()=>{window.LT=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>LT.push(e.duration))).observe({type:'longtask',buffered:true});window.G=()=>{window.g=[];let l=performance.now();const f=t=>{g.push(t-l);l=t;if(window.g)requestAnimationFrame(f)};requestAnimationFrame(f)}});
const M=async()=>Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
await c.send('Emulation.setCPUThrottlingRate',{rate:live?1:4});
await p.goto(url);await p.waitForTimeout(live?6000:4000);const o={live,loadKB:Math.round(bytes/1024),req,heapMB:Math.round((await M()).JSHeapUsedSize/1e6),loadLong:await p.evaluate(()=>LT.map(Math.round))};
const step=async(n,f)=>{const a=await M();await p.evaluate(()=>{LT.length=0;G()});await f();const z=await M(),r=await p.evaluate(()=>{const q=g;window.g=null;q.sort((a,b)=>a-b);return{frames:q.length,p95:Math.round(q[Math.floor(q.length*.95)]),max:Math.round(q.at(-1)),long:LT.map(Math.round)}});o[n]={...r,layouts:z.LayoutCount-a.LayoutCount,layoutMs:Math.round((z.LayoutDuration-a.LayoutDuration)*1e3),styleMs:Math.round((z.RecalcStyleDuration-a.RecalcStyleDuration)*1e3),scriptMs:Math.round((z.ScriptDuration-a.ScriptDuration)*1e3),taskMs:Math.round((z.TaskDuration-a.TaskDuration)*1e3)}};
const at=id=>p.evaluate(id=>{document.documentElement.style.scrollBehavior='auto';const a=document.getElementById(id).previousElementSibling.previousElementSibling;scrollTo(0,a.getBoundingClientRect().top+scrollY)},id);
await step('switch',async()=>{for(let i=0;i<2;i++){await p.click('#another');await p.waitForTimeout(1000)}});
await p.mouse.move(700,500);await step('scroll',async()=>{for(let i=0;i<40;i++){await p.mouse.wheel(0,130);await p.waitForTimeout(40)}});
if(!live){await at('sky');await p.waitForTimeout(800);await step('slices',async()=>{for(let i=0;i<24;i++){await p.mouse.move(40+i*58,700);await p.waitForTimeout(70)}});
}
console.log(JSON.stringify(o).replace(/"(switch|scroll|slices|verbs)"/g,'\n  $1'));await p.close()};
await run(false);if(process.argv[3])await run(true);await b.close()})()
