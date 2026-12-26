// node pg.cjs WxH out y... ; y as timetable; a+N = N screens into the list
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const [,,sz,out,...ys]=process.argv,[w,h]=sz.split('x').map(Number),m=w<700;
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:w,height:h},hasTouch:m,isMobile:m,deviceScaleFactor:m?1.5:1});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,400)));p.on('console',c=>c.type()==='error'&&console.log(c.text()));
await p.goto(process.env.U||'http://localhost:8810/b/index.html');await p.waitForTimeout(4000);let i=0;
for(const y of ys){await p.evaluate(y=>{const vh=innerHeight,L=parseFloat(document.querySelector('#keep').style.top)/vh-43.35;let Y=y[0]=='a'?40.15+ +y.slice(1):+y>40.15?+y+L:+y;scrollTo(0,Y*vh)},y);await p.waitForTimeout(3000);await p.screenshot({path:`${out}-${String(i++).padStart(2,'0')}.png`})}
console.log('overflow',await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight/innerHeight]));await b.close()})()
