const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [w,h] of [[1366,768],[1920,1080]]){const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',c=>c.type()==='error'&&console.log(c.text()));let kb=0;p.on('response',async r=>{try{kb+=(await r.body()).length/1024}catch{}});
await p.goto('http://localhost:8810/b/index.html');await p.waitForTimeout(700);console.log(w,'first view KB',Math.round(kb));await p.waitForTimeout(5000);console.log('after prepare KB',Math.round(kb));
await p.screenshot({path:`/tmp/t${w}-hero.png`});
// frame times through the whole page
const r=await p.evaluate(async()=>{const out=[];const max=document.documentElement.scrollHeight-innerHeight;let last=performance.now(),q=0,bins={};await new Promise(done=>{const t0=last;(function f(t){const d=t-last;last=t;const y=(scrollY/innerHeight).toFixed(0);(bins[y]??=[]).push(d);q=(t-t0)/16000;scrollTo(0,q*max);q<1?requestAnimationFrame(f):done()})(last)});return Object.fromEntries(Object.entries(bins).map(([k,v])=>[k,Math.round(v.reduce((a,b)=>a+b)/v.length)]))});console.log('ms/frame by screen',JSON.stringify(r));
await p.waitForTimeout(2500);await p.screenshot({path:`/tmp/t${w}-end.png`});
await p.evaluate(()=>scrollTo(0,1.6*innerHeight));await p.waitForTimeout(4000);await p.click('#another');await p.waitForTimeout(600);await p.screenshot({path:`/tmp/t${w}-swap.png`});await p.waitForTimeout(6000);await p.screenshot({path:`/tmp/t${w}-glass.png`});
if(w===1366){await p.mouse.move(600,500);await p.mouse.wheel(0,300);await p.waitForTimeout(900);console.log('wheel over live tab moves page to',await p.evaluate(()=>(scrollY/innerHeight).toFixed(2)));
 await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(2500);await p.click('.pin.on [data-cta=hero]');await p.waitForTimeout(700);await p.screenshot({path:'/tmp/t-sheet.png'});await p.keyboard.press('Escape');await p.evaluate(()=>document.querySelector('.skip').focus());await p.keyboard.press('Enter');await p.waitForTimeout(3500);console.log('skip link lands at',await p.evaluate(()=>(scrollY/innerHeight).toFixed(2)),'overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth))}
await p.close()}
const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('RM',e.message));await p.goto('http://localhost:8810/b/index.html');await p.waitForTimeout(3000);for(const y of [0,7]){await p.evaluate(y=>scrollTo(0,y*innerHeight),y);await p.waitForTimeout(1200);await p.screenshot({path:`/tmp/r-${y}.png`})}
await b.close()})()
