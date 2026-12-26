const {chromium}=require('/opt/node22/lib/node_modules/playwright');const crypto=require('crypto'),path=require('path'),fs=require('fs'),os=require('os');
const [,,dir,list,shot]=process.argv;const id=[...crypto.createHash('sha256').update(path.resolve(dir)).digest('hex').slice(0,32)].map(c=>'abcdefghijklmnop'[parseInt(c,16)]).join('');
(async()=>{const ctx=await chromium.launchPersistentContext(fs.mkdtempSync(os.tmpdir()+'/prof-'),{channel:'chromium',headless:true,viewport:{width:1280,height:800},deviceScaleFactor:2,args:['--disable-extensions-except='+path.resolve(dir),'--load-extension='+path.resolve(dir),'--enable-unsafe-swiftshader','--use-angle=swiftshader']});
for(const t of list.split(',')){const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{for(const C of [WebGL2RenderingContext,WebGLRenderingContext]){const g=C.prototype.getParameter;C.prototype.getParameter=function(x){return x===37446?'ANGLE (Apple, Apple M2)':g.call(this,x)}}
  const b=new EventTarget();b.charging=true;b.dischargingTime=Infinity;window.__bat=b;navigator.getBattery=async()=>b});
 await p.goto('chrome-extension://'+id+'/newtab.html?wx=clear&season=summer&time=day&theme='+t);
 await p.waitForFunction(()=>window.__tabReady&&document.querySelector('.scene.shown'),null,{timeout:70000});
 const r=await p.evaluate(async()=>{const e=document.querySelector('.scene')._live,w=ms=>new Promise(r=>setTimeout(r,ms));let n=0;
  if(e){e.render=()=>{n++};if(e.lens&&typeof e.lens==='object'&&'baked' in e.lens)Object.defineProperty(e.lens,'fresh',{get:()=>null,set(){}});}
  const look=async()=>{await w(400);let last=0;const a=n,t=performance.now();const iv=setInterval(()=>dispatchEvent(new PointerEvent('pointermove',{clientX:300+Math.random()*50,clientY:500,bubbles:true})),300);await w(1500);clearInterval(iv);const c=document.querySelector('canvas.live');return ((n-a)/((performance.now()-t)/1000)).toFixed(0)+'fps '+(c?c.width+'x'+c.height:'painted')+' '+document.body.className.replace('ready','').trim()};
  const pick=v=>document.querySelector('.seg[data-key=move] button[data-v='+v+']').click(),hint=()=>document.querySelector('[data-move-hint]').textContent.slice(0,40);
  document.querySelector('.gear').click();const o={full:await look()};__bat.charging=false;__bat.dispatchEvent(new Event('chargingchange'));o.unplugged=await look()+' | '+hint();__bat.charging=true;__bat.dispatchEvent(new Event('chargingchange'));o.plugged=await look();pick('gentle');o.gentle=await look()+' | '+hint();pick('still');o.still=await look()+' | '+hint();pick('full');o.back=await look();return o});
 console.log(t,JSON.stringify(r),errs.join());
 if(shot){await p.evaluate(()=>document.querySelector('[data-move-hint]').scrollIntoView({block:'center'}));await p.waitForTimeout(800);await p.screenshot({path:'n/g-panel.jpg',type:'jpeg',quality:70,timeout:60000})}
 await p.close()}await ctx.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,300));process.exit(1)});
