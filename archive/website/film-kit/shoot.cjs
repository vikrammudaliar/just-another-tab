// node shoot.cjs name... : films takes at 1600x900, 24 frames a second, straight into ffmpeg
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),{spawn}=require('child_process'),fs=require('fs');
const S={ // scene, look, seed, seconds before the action, action, seconds to skip after it, seconds kept (+1 to melt the end into the start)
 leap:['clay',{time:'dusk',u:.5},3,8,"{e.nextLeap=99;e.nextRare=1e9;const w=e.pod.find(a=>a.kin==='humpback');Object.assign(w,{x:e.W*.58,y:e.deep(.35),ty:e.deep(.35),dir:1,yaw:-.25,vx:0,vy:0,act:null,tx:e.W*.95});w.wait=99;window.W1=w}",0,10,{f:30,act:"e.leap(W1);W1.flare=.6"}],
 golden:['clay',{time:'night',u:.4},5,8,"e.nextLeap=99;e.sight('golden')",9,11],
 stag:['silhouette',{time:'dusk',season:'autumn'},5,12,"e.sight('beast',true)",5,10],
 dragon:['plush',{time:'day',season:'autumn'},4,6,"e.sight('dragon')",7,10],
 skywhale:['plush',{time:'night',season:'winter'},3,6,"e.sight('skywhale')",13,10],
 koidragon:['koi',{time:'night',season:'summer'},10,5,"e.sight('dragon')",5,8],
 tornado:['sand',{time:'day',season:'summer'},7,1,"e.sight('tornado')",9.5,7],
};
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const n of process.argv.slice(2)){const [id,look,seed,pre,act,skip,sec,mid]=S[n],t0=Date.now();const p=await b.newPage({viewport:{width:1600,height:900}});p.on('pageerror',e=>console.log(n,e.message));
await p.goto('http://localhost:8802/rig.html?seed='+seed);await p.waitForFunction('window.ready');await p.evaluate(([i,l])=>mount(i,l),[id,look]);
const adv=async s=>{for(let k=Math.round(s*24);k>0;k-=24)await p.evaluate(k=>adv(k,1/24),Math.min(24,k))};
await adv(pre);await p.evaluate(act);await adv(skip);
const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','8','-pix_fmt','yuv420p',`out/${n}-raw.mp4`]);
const N=Math.round((sec+1)*24);
for(let i=0;i<N;i++){if(mid&&i===mid.f)await p.evaluate(mid.act);const u=await p.evaluate(()=>{adv(1,1/24);return grab(.93)});if(!ff.stdin.write(Buffer.from(u.split(',')[1],'base64')))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(n,N,'frames',((Date.now()-t0)/1000).toFixed(0)+'s');await p.close()}
await b.close()})()
