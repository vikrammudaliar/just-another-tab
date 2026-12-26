const {chromium}=require('/opt/node22/lib/node_modules/playwright'),{spawn}=require('child_process');
const J={ // scene, look, seed, seconds before, crop w:h:x:y, pokes [frame,x,y]
 pomegranate:['glass',{time:'day',season:'autumn'},6,10,'800:600:760:300',[[14,1120,690],[76,1317,700]]],
 sheep:['plush',{time:'day',season:'autumn'},4,6,'800:600:480:270',[[12,1131,665],[62,627,650],[100,896,680]]],
 paint:['tinycity',{time:'day',season:'summer'},3,3,'800:600:40:0',[[10,175,85],[26,300,160],[44,420,40],[62,560,60],[80,60,40],[98,150,160]]],
 koi:['koi',{time:'day',season:'summer'},10,5,'800:600:800:260',[[10,'f',4],[60,'f',5],[90,1100,480]]],
 peacock:['silhouette',{time:'day',season:'monsoon'},21,14,'800:600:120:300',[[12,430,640]]],
};
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
await Promise.all(Object.entries(J).map(async([n,[id,look,seed,pre,crop,P]])=>{const t0=Date.now(),p=await b.newPage({viewport:{width:1600,height:900}});p.on('pageerror',e=>console.log(n,e.message));
await p.goto('http://localhost:8802/rig.html?seed='+seed);await p.waitForFunction('window.ready');await p.evaluate(([i,l])=>mount(i,l),[id,look]);for(let k=0;k<pre;k++)await p.evaluate(()=>adv(24,1/24));
const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','24','-i','-','-vf','crop='+crop,'-c:v','libx264','-preset','slow','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart',`out/${n}.mp4`]);
for(let i=0;i<156;i++){for(const [f,x,y] of P)if(f===i)await p.evaluate(([x,y])=>{if(x==='f')e.leapUp(e.fish[y]);else (e.poke?e.poke(x,y):e.pulse(1,x,y))},[x,y]);
const u=await p.evaluate(()=>{adv(1,1/24);return grab(.92)});if(!ff.stdin.write(Buffer.from(u.split(',')[1],'base64')))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(n,((Date.now()-t0)/1000).toFixed(0)+'s');await p.close()}));await b.close()})()
