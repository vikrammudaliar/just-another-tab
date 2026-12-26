// films the 90s village, whose engine has tick() instead of step()
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),{spawn}=require('child_process');const every=+process.env.EVERY||0;
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1600,height:1000}});p.on('pageerror',e=>console.log(e.message));const t0=Date.now();
await p.goto('http://localhost:8802/rigx.html?seed=4');await p.waitForFunction('window.ready');await p.evaluate(()=>mount('rangoli',{time:'night',season:'postmonsoon',u:.3}));await p.evaluate(async()=>{await e.signs;e.nextRare=1e9;for(let i=0;i<200;i++)e.tick(1/24)});
const ff=every?null:spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','10','-pix_fmt','yuv420p','raw/w-rangoli.mp4']);
for(let i=0;i<216;i++){await p.evaluate(()=>e.tick(1/24));if(every&&i%every)continue;const u=Buffer.from((await p.evaluate(()=>grab(.93))).split(',')[1],'base64');if(every)require('fs').writeFileSync(`lk/w-rangoli-${i}.jpg`,u);else if(!ff.stdin.write(u))await new Promise(r=>ff.stdin.once('drain',r))}
if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r))}console.log('rangoli',(Date.now()-t0)/1000);await b.close()})()
