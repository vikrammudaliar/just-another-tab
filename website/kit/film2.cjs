const {chromium}=require('/opt/node22/lib/node_modules/playwright'),{spawn}=require('child_process');
const R='e.nextRare=1e9;e.nextSight=1e9;';
const S={cozy:['cozy',{time:'dusk',season:'autumn',wx:'rain',u:.4},2,7,R,1600,1000],sky:['sky',{time:'night',season:'summer',u:.5,at:Date.parse('2026-07-15T17:30:00Z')},2,6,R,1600,1000],
kn1:['plush',{time:'day',season:'sakura'},4,8,R,700,1000,[300,400]],kn2:['plush',{time:'day',season:'monsoon',wx:'rain'},4,8,R,700,1000,[0,400]],kn3:['plush',{time:'day',season:'autumn'},4,8,R,700,1000,[20,400]],kn4:['plush',{time:'day',season:'winter',wx:'snow'},4,8,R,700,1000,[70,400]],
sand:['sand',{time:'day',season:'summer'},3,4,R,1600,1000],cityd:['tinycity',{time:'day',season:'summer'},4,4,R,1600,1000],cityn:['tinycity',{time:'night',season:'summer'},4,4,R,1600,1000],glass:['glass',{time:'day',season:'autumn'},3,6,R,1600,1000]};
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const n of process.argv.slice(2)){const [id,look,seed,pre,act,w,h,crop]=S[n],t0=Date.now();const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.log(n,e.message));
await p.goto('http://localhost:8802/'+(process.env.RIG||'rig.html')+'?seed='+seed);await p.waitForFunction('window.ready');await p.evaluate(([i,l])=>mount(i,l),[id,look]);await p.evaluate(act);for(let i=0;i<pre;i++)await p.evaluate(()=>adv(24,1/24));
const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','8','-pix_fmt','yuv420p','-vf',crop?`crop=${crop[1]}:1000:${crop[0]}:0`:'null',`/home/user/d/raw/${n}.mp4`]);
for(let i=0;i<9*24;i++){if(n==='glass'&&process.env.POKES)for(const [f,x,y] of JSON.parse(process.env.POKES))if(f===i)await p.evaluate(([x,y])=>e.poke(x,y),[x,y]);const u=await p.evaluate(()=>{adv(1,1/24);return grab(.93)});if(!ff.stdin.write(Buffer.from(u.split(',')[1],'base64')))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(n,((Date.now()-t0)/1000).toFixed(0)+'s');await p.close()}
await b.close()})()
