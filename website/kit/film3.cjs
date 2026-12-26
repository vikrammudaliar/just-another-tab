// films Koi pond and Clockwork for the website: node film3.cjs koi2|clock ; acts are [frame, code], 24 frames a second, the first second melts into the last
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),{spawn}=require('child_process');
const R='e.nextRare=1e9;e.nextSight=1e9;',N=+process.env.N||(12+1)*24,every=+process.env.EVERY||0,seed=process.env.SEED||3;
const S={koi2:['koi',{time:'day',season:'summer'},4,R,[[30,'e.pulse(1,760,690)'],[165,'{const f=e.fish.filter(f=>!f.leap&&f.pts[0]>250&&f.pts[0]<1350&&f.pts[1]>560&&f.pts[1]<900).sort((a,b)=>Math.abs(a.pts[0]-800)-Math.abs(b.pts[0]-800))[0];f&&e.leapUp(f)}']]],
clock:['clockwork',{time:'dusk',season:'summer'},3,R+'e.off=new Date(2026,6,10,10,9,24)-Date.now();e.began=e.now();',[[40,'e.touch(e.cast.find(c=>c.kind==="beetle"),.2)'],[110,'e.trains.forEach(t=>t.v+=4);e.swing=1.35'],[165,'e.touch(e.cast.find(c=>c.kind==="octopus"),.8)'],[215,'e.touch(e.cast.find(c=>c.kind==="dragonfly"),.1)']]]};
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const n of process.argv.slice(2)){const [id,look,pre,init,acts]=S[n],t0=Date.now();const k=every?0.5:1,p=await b.newPage({viewport:{width:1600,height:1000}});p.on('pageerror',e=>console.log(n,e.message));
await p.goto('http://localhost:8802/rign.html?seed='+seed);await p.waitForFunction('window.ready');await p.evaluate(([i,l])=>mount(i,l),[id,look]);await p.evaluate(init);
const tick=()=>p.evaluate(()=>{adv(1,1/24);if('off'in e)e.off+=1000/24});for(let i=0;i<pre*24;i++)await tick();
const ff=every?null:spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','8','-pix_fmt','yuv420p',`/home/user/d/raw/${n}.mp4`]);
for(let i=0;i<N;i++){for(const [f,c] of acts)if(f===i)await p.evaluate(c);await tick();if(every&&i%every)continue;const u=Buffer.from((await p.evaluate(()=>grab(.93))).split(',')[1],'base64');if(every)require('fs').writeFileSync(`/home/user/d/lk/${n}-${String(i).padStart(3,'0')}.jpg`,u);else if(!ff.stdin.write(u))await new Promise(r=>ff.stdin.once('drain',r))}
if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r))}console.log(n,((Date.now()-t0)/1000).toFixed(0)+'s');await p.close()}await b.close()})()
