// the Silhouettes land at four hours, without its sky and sun: node lands.cjs
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader']});
for(const time of ['dawn','day','dusk','night']){const p=await b.newPage({viewport:{width:1920,height:1200}});p.on('pageerror',e=>console.log(e.message));await p.goto('http://localhost:8802/rig.html?seed=5');await p.waitForFunction('window.ready');
await p.evaluate(t=>mount('silhouette',{time:t,season:'autumn',u:.5}),time);
const u=await p.evaluate(async()=>{const L=await import('/app/src/themes/silhouette/land.js'),c=document.createElement('canvas');c.width=1920;c.height=1200;const g=c.getContext('2d'),k=1920/e.W;g.scale(k,k);
 const s={W:e.W,H:e.H,P:e.pal,land:e.land,season:e.look.season,seed:e.seed,sun:[-9e3,-9e3,1],fog:0,snowy:e.snowy,bank:x=>e.bankY(x),ground:x=>e.groundY(x),tree:e.tree,ledge:0};L.paintLand(g,s);L.paintNear(g,s);return [c.toDataURL('image/webp',.86),JSON.stringify(e.pal),e.seed]});
fs.writeFileSync(`/home/user/d/raw/land-${time}.webp`,Buffer.from(u[0].split(',')[1],'base64'));console.log(time,u[1],u[2]);await p.close()}await b.close()})()
