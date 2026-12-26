const {chromium}=require('/opt/node22/lib/node_modules/playwright'),{spawn}=require('child_process');
const S={cozy:['cozy',{time:'dawn',season:'autumn'},2,4,'',0,7],ink:['ink',{time:'day',season:'sakura'},3,6,'',0,7],mountains:['mountains',{time:'dawn',season:'autumn'},3,6,'',0,7],
 plushday:['plush',{time:'day',season:'autumn'},4,4,"e.animals=[]",0,1],plushnight:['plush',{time:'night',season:'autumn'},4,4,"e.animals=[]",0,1],plush:['plush',{time:'day',season:'autumn'},4,4,"e.animals=e.animals.filter(a=>a.where!=='near'&&a.where!=='post');e.nextRare=1e9",3,8],koi:['koi',{time:'day',season:'summer'},10,8,'e.nextRare=1e9',0,8],tinycity:['tinycity',{time:'day',season:'summer'},4,6,'',0,8],
 silhouette:['silhouette',{time:'dusk',season:'autumn'},5,12,"e.sight('beast',true)",5,8],dotcity:['dotcity',{time:'night',season:'summer'},4,6,'',0,8],
 claynight:['clay',{time:'night',u:.5},3,8,"e.pod=e.pod.filter(a=>a.kin!=='humpback');e.nextLeap=e.nextRare=1e9",0,8],clay:['clay',{time:'dusk',u:.5},3,8,"e.pod=e.pod.filter(a=>a.kin!=='humpback');e.nextLeap=e.nextRare=1e9",0,8]};
const stillOnly=process.argv.includes('--still');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const n of process.argv.slice(2).filter(a=>S[a])){try{const [id,look,seed,pre,act,skip,sec,mid]=S[n],t0=Date.now();const p=await b.newPage({viewport:{width:1600,height:1000}});p.on('pageerror',e=>console.log(n,e.message));
await p.goto('http://localhost:8802/rig.html?seed='+seed);await p.waitForFunction('window.ready');const sz=await p.evaluate(([i,l])=>mount(i,l),[id,look]);
const adv=async s=>{for(let k=Math.round(s*24);k>0;k-=24)await p.evaluate(k=>adv(k,1/24),Math.min(24,k))};
await adv(pre);if(act)await p.evaluate(act);await adv(skip);
if(stillOnly){const u=await p.evaluate(()=>grab(.95));require('fs').writeFileSync(`/home/user/d/raw/${n}.jpg`,Buffer.from(u.split(',')[1],'base64'));console.log(n,sz,Date.now()-t0);await p.close();continue}
const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','8','-pix_fmt','yuv420p','-vf','scale=1600:1000',`/home/user/d/raw/${n}.mp4`]);
const N=Math.round((sec+1)*24);
for(let i=0;i<N;i++){if(mid&&i===mid.f)await p.evaluate(mid.act);const u=await p.evaluate(()=>{adv(1,1/24);return grab(.93)});if(!ff.stdin.write(Buffer.from(u.split(',')[1],'base64')))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(n,sz,N,((Date.now()-t0)/1000).toFixed(0)+'s');await p.close()}catch(e){console.log(n,'FAIL',e.message.slice(0,200))}}
await b.close()})()
