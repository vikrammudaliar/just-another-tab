// node shoot-sky.cjs part parts : the opening whale for every season and hour, sky/<season>-<hour>.mp4 (dawn shows the dusk film: the same light)
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),{spawn,execFileSync}=require('child_process'),fs=require('fs');
const S=['winter','plum','sakura','summer','autumn','cool','spring','hot','monsoon','postmonsoon'],H=['dusk','night','day'],[part,parts]=process.argv.slice(2).map(Number);
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const J=H.flatMap(h=>S.map(s=>[s,h])).filter((_,i)=>i%parts===part);
for(const [s,h] of J){const n=`${s}-${h}`,t0=Date.now();if(fs.existsSync(`sky/${n}.mp4`))continue;const p=await b.newPage({viewport:{width:1600,height:900}});p.on('pageerror',e=>console.log(n,e.message));
await p.goto('http://localhost:8802/rig.html?seed=3');await p.waitForFunction('window.ready');await p.evaluate(l=>mount('clay',l),{time:h,season:s,u:.5});
for(let k=0;k<8;k++)await p.evaluate(()=>adv(24,1/24));
await p.evaluate(()=>{e.nextLeap=99;e.nextRare=1e9;const w=e.pod.find(a=>a.kin==='humpback');Object.assign(w,{x:e.W*.58,y:e.deep(.35),ty:e.deep(.35),dir:1,yaw:-.25,vx:0,vy:0,act:null,tx:e.W*.95});w.wait=99;window.W1=w});
const raw=`out/sky-${n}.mp4`,ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','8','-pix_fmt','yuv420p',raw]);
for(let i=0;i<264;i++){if(i===30)await p.evaluate(()=>{e.leap(W1);W1.flare=.6});const u=await p.evaluate(()=>{adv(1,1/24);return grab(.93)});if(!ff.stdin.write(Buffer.from(u.split(',')[1],'base64')))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await p.close();
execFileSync('ffmpeg',['-loglevel','error','-y','-i',raw,'-filter_complex','[0]split[a][b];[a]trim=0:10,setpts=PTS-STARTPTS[m];[b]trim=0:0.03,setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=1.1,trim=0:1,setpts=PTS-STARTPTS[h];[m][h]xfade=transition=fade:duration=1:offset=9,format=yuv420p','-an','-c:v','libx264','-preset','slow','-crf','24','-movflags','+faststart',`sky/${n}.tmp.mp4`]);
execFileSync('ffmpeg',['-loglevel','error','-y','-i',`sky/${n}.tmp.mp4`,'-frames:v','1','-q:v','5',`sky/${n}.jpg`]);fs.renameSync(`sky/${n}.tmp.mp4`,`sky/${n}.mp4`);fs.unlinkSync(raw);
console.log(n,((Date.now()-t0)/1000).toFixed(0)+'s',(fs.statSync(`sky/${n}.mp4`).size/1048576).toFixed(1)+'MB')}
await b.close()})()
