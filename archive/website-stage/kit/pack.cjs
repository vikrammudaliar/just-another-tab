// packs a built site into fewer files, for the private preview: node pack3.cjs <built site> <empty out>
// The new tab is split, so a visitor fetches only the scenes they open.
const es=require(process.env.ESBUILD||'esbuild'),fs=require('fs'),path=require('path');const [,,S,O]=process.argv,kit=path.resolve(S,'kit/app');
fs.cpSync(S,O,{recursive:true});
const urls={name:'urls',setup(b){b.onLoad({filter:/kit\/app\/src\/.*\.js$/},a=>({contents:fs.readFileSync(a.path,'utf8').replaceAll('import.meta.url',`new URL('${path.relative(kit,a.path)}',document.baseURI)`),loader:'js'}))}};
(async()=>{const o={bundle:true,format:'esm',target:'es2022',legalComments:'none',minifyWhitespace:true};
await es.build({...o,splitting:true,entryPoints:{tab:path.join(kit,'src/tab.js')},outdir:path.join(O,'kit/app/js'),chunkNames:'[name]-[hash]',plugins:[urls]});
await es.build({...o,minifyWhitespace:false,entryPoints:[path.join(S,'js/main.js')],outfile:path.join(O,'js/main.js'),allowOverwrite:true,plugins:[urls]});
for(const f of fs.readdirSync(path.join(O,'kit/app/src'),{recursive:true})){if(/\.(js|txt|md)$/.test(f))fs.rmSync(path.join(O,'kit/app/src',f))}
for(const f of ['js/config.js','js/creatures.js','js/scenes.js','kit/app/newtab.html','kit/app/icons/icon-16.png','kit/app/icons/icon-48.png','kit/app/icons/icon-128.png'])fs.rmSync(path.join(O,f));
for(const d of ['fonts','kit/app/fonts'])for(const f of fs.readdirSync(path.join(O,d)))if(/\.txt$/.test(f)&&f!=='OFL.txt')fs.rmSync(path.join(O,d,f));
const t=path.join(O,'kit/app/tab.html');fs.writeFileSync(t,fs.readFileSync(t,'utf8').replace('src/tab.js','js/tab.js'));
})()
