// node shot.cjs WxH out y y y ...
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const [,,sz,out,...ys]=process.argv,[w,h]=sz.split('x').map(Number),m=w<700;
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:w,height:h},hasTouch:m,isMobile:m,deviceScaleFactor:m?2:1});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',c=>c.type()==='error'&&console.log(c.text()));
await p.goto(process.env.U||'http://localhost:8810/b/index.html');await p.waitForTimeout(4000);
for(const y of ys){await p.evaluate(y=>scrollTo(0,y*innerHeight),+y);await p.waitForTimeout(+y>1&&+y<2.4?6000:3200);await p.screenshot({path:`${out}-${y}.png`})}
await b.close()})()
