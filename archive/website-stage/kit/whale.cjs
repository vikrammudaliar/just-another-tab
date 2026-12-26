// a whale of light on black, leaping right across the frame. node whale.cjs [--still]
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),{spawn}=require('child_process');const still=process.argv.includes('--still');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1600,height:1000}});p.on('pageerror',e=>console.log(e.message));
await p.goto('http://localhost:8802/rig.html?seed=3');await p.waitForFunction('window.ready');await p.evaluate(()=>mount('clay',{time:'dusk',u:.5}));
await p.evaluate(()=>{const a=e.pod.find(a=>a.kin==='humpback');window.A=a;e.pod=[a];e.nextLeap=e.nextRare=1e9;e.born=e.t-30;a.show=e.t-30;
 const L={...e.L};e.cam.backdrop({yH:e.yH,milky:0,cloud:0,night:1,top:[0,0,0],mid:[0,0,0],low:[0,0,0],sea:[0,0,0],deep:[0,0,0],glow:[0,0,0],dust:[0,0,0],sun:[800,0,0,0]},{nv:0,np:0});
 e.live=()=>{};a.L=820;a.yaw=-.32;a.roll=0;a.pitch=.9;a.arch=0;a.power=1.4;a.spread=0;e.yH=760;
 a.act={x0:60,y0:1180,y1:1240,D:1500,top:380,dur:5.2,t:0,up:false,down:false,dir:1};a.dir=1;
 window.go=()=>{if(a.act)e.leaping(a,1/24);a.phase+=1/24*1.6;e.t+=1/24;const G=420*e.size;for(const d of e.drops){d.px=d.x;d.py=d.y;d.t+=1/24;d.vy+=d.g/24;d.x+=d.vx/24;d.y+=d.vy/24}e.drops=e.drops.filter(d=>d.t<d.life&&d.y<e.yH+30);
  const pen=e.pen;pen.clear();if(a.act)e.beast(a);for(const d of e.drops){if(d.px==null)continue;const k=1-d.t/d.life,c=L[d.col];pen.dash(d.x-d.vx*.035,d.y-d.vy*.035,d.x,d.y,1.4*e.fine,c,0,k*1.1)}
  e.cam.expose(pen,Math.exp(-(1/24)/.24),{yH:5000,t:e.t,rough:0,shafts:0,flash:0,fog:0,tide:0,fogCol:[0,0,0],shaftCol:[0,0,0],tideCol:[0,0,0],sun:[800,0,0,0],ptr:[0,0,0]});return c.toDataURL('image/jpeg',.93)}});
const N=156,fs=require('fs');let ff;if(!still)ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','8','-pix_fmt','yuv420p','/home/user/d/raw/whale.mp4']);
for(let i=0;i<N;i++){const u=Buffer.from((await p.evaluate(()=>go())).split(',')[1],'base64');if(still){if(i%22===20)fs.writeFileSync(`/tmp/wh${i}.jpg`,u)}else if(!ff.stdin.write(u))await new Promise(r=>ff.stdin.once('drain',r))}
if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r))}await b.close()})()
